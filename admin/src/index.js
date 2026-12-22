import { createRemoteJWKSet, jwtVerify } from "jose";
import {
  normalizeProfile,
  parseMemberMarkdown,
  serializeMemberMarkdown,
  summarizeMember
} from "./profile.js";

const GITHUB_API = "https://api.github.com";
const GITHUB_API_VERSION = "2022-11-28";
let cachedJwks;
let cachedJwksUrl;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer"
    }
  });
}

function configuration(env) {
  const required = ["TEAM_DOMAIN", "POLICY_AUD", "ADMIN_EMAILS", "GITHUB_OWNER", "GITHUB_REPO", "GITHUB_BASE_BRANCH"];
  const missing = required.filter(key => !env[key] || String(env[key]).startsWith("SET_"));
  if (!env.GITHUB_TOKEN) missing.push("GITHUB_TOKEN");
  if (missing.length) throw new Error("Admin setup is incomplete: " + [...new Set(missing)].join(", "));
  const team = new URL(env.TEAM_DOMAIN);
  if (team.protocol !== "https:" || !team.hostname.endsWith(".cloudflareaccess.com") || team.pathname !== "/") {
    throw new Error("TEAM_DOMAIN must be your https://<team>.cloudflareaccess.com address.");
  }
  if (!String(env.POLICY_AUD).trim()) throw new Error("POLICY_AUD is required.");
  return {
    teamDomain: team.origin,
    allowedEmails: new Set(String(env.ADMIN_EMAILS).split(",").map(x => x.trim().toLowerCase()).filter(Boolean))
  };
}

async function authenticate(request, env) {
  const settings = configuration(env);
  if (!settings.allowedEmails.size) throw new Error("At least one administrator email must be configured.");

  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return { ok: false, status: 401, message: "Sign in through Cloudflare Access to continue." };

  try {
    const jwksUrl = settings.teamDomain + "/cdn-cgi/access/certs";
    if (!cachedJwks || cachedJwksUrl !== jwksUrl) {
      cachedJwks = createRemoteJWKSet(new URL(jwksUrl));
      cachedJwksUrl = jwksUrl;
    }
    const { payload } = await jwtVerify(token, cachedJwks, {
      issuer: settings.teamDomain,
      audience: env.POLICY_AUD,
      algorithms: ["RS256"]
    });
    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    if (!email || !settings.allowedEmails.has(email)) {
      return { ok: false, status: 403, message: "Your signed-in account is not authorized for Sector 09 administration." };
    }
    return { ok: true, email };
  } catch (error) {
    console.warn("Cloudflare Access token validation failed:", error?.code || error?.name || "unknown");
    return { ok: false, status: 403, message: "Your Access session could not be verified. Sign in again." };
  }
}

function repoPath(env, path, ref) {
  const safePath = path.split("/").map(encodeURIComponent).join("/");
  return `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/${safePath}?ref=${encodeURIComponent(ref)}`;
}

async function githubRequest(env, path, options = {}) {
  const response = await fetch(GITHUB_API + path, {
    ...options,
    headers: {
      "Accept": "application/vnd.github+json",
      "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
      "X-GitHub-Api-Version": GITHUB_API_VERSION,
      "User-Agent": "Sector09Admin/1.0",
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const raw = await response.text();
  let data = null;
  if (raw) {
    try { data = JSON.parse(raw); } catch { data = null; }
  }
  if (!response.ok) {
    const error = new Error(response.status === 401
      ? "GitHub rejected the configured token. Check that it is active and has access to this repository."
      : response.status === 404
        ? "The requested GitHub profile or branch was not found."
        : response.status === 409 || response.status === 422
          ? "GitHub could not apply this change. The profile may have changed or a matching pull request may already exist."
          : "GitHub request failed with HTTP " + response.status + ".");
    error.status = response.status;
    throw error;
  }
  return data;
}

function decodeBase64(value) {
  const normalized = String(value || "").replace(/\s/g, "");
  const binary = atob(normalized);
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function encodeBase64(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

async function readGitHubFile(env, path, ref) {
  const file = await githubRequest(env, repoPath(env, path, ref));
  if (file.type !== "file" || file.encoding !== "base64") {
    throw new Error("GitHub did not return a readable Markdown file.");
  }
  return { sha: file.sha, content: decodeBase64(file.content) };
}

async function readDepartments(env) {
  const file = await readGitHubFile(env, "src/_data/departments.json", env.GITHUB_BASE_BRANCH);
  const data = JSON.parse(file.content);
  if (!Array.isArray(data)) throw new Error("Department data is not a valid list.");
  return data.filter(item => item && typeof item.slug === "string" && typeof item.name === "string");
}

async function listMembers(env) {
  const entries = await githubRequest(
    env,
    `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/src/members?ref=${encodeURIComponent(env.GITHUB_BASE_BRANCH)}`
  );
  if (!Array.isArray(entries)) throw new Error("GitHub did not return the member directory.");

  const files = entries.filter(item =>
    item.type === "file" && item.name.endsWith(".md") && item.name.toLowerCase() !== "readme.md"
  );
  const profiles = [];
  const warnings = [];

  for (const entry of files) {
    try {
      const file = await readGitHubFile(env, "src/members/" + entry.name, env.GITHUB_BASE_BRANCH);
      const summary = summarizeMember(entry.name, file.content);
      profiles.push({
        ...summary,
        siteStatus: summary.siteStatus,
        apiStatus: summary.apiStatus
      });
    } catch (error) {
      warnings.push({
        file: entry.name,
        message: "This unfinished profile could not be parsed safely and has been left unchanged."
      });
    }
  }

  profiles.sort((a, b) => a.name.localeCompare(b.name));
  return { profiles, warnings };
}

async function createProposal(env, request) {
  let input;
  try { input = await request.json(); } catch { throw new Error("The request body must be valid JSON."); }
  const mode = input?.mode;
  if (mode !== "create" && mode !== "update") throw new Error("Choose whether to create or update a profile.");

  const departments = await readDepartments(env);
  const profile = normalizeProfile(input.profile, departments);
  const baseBranch = env.GITHUB_BASE_BRANCH;
  const path = "src/members/" + profile.slug + ".md";
  let existing = null;

  try {
    existing = await readGitHubFile(env, path, baseBranch);
  } catch (error) {
    if (error.status !== 404) throw error;
  }

  if (mode === "create" && existing) {
    const error = new Error("A profile with this slug already exists. Choose a different slug.");
    error.status = 409;
    throw error;
  }
  if (mode === "update" && !existing) {
    const error = new Error("That profile no longer exists on the main branch. Refresh the dashboard.");
    error.status = 404;
    throw error;
  }

  const markdown = serializeMemberMarkdown(existing?.content || null, profile, mode);
  const baseRef = await githubRequest(
    env,
    `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/git/ref/heads/${encodeURIComponent(baseBranch)}`
  );
  const branchName = `admin/member-${profile.slug}-${crypto.randomUUID().slice(0, 8)}`;
  await githubRequest(env, `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/git/refs`, {
    method: "POST",
    body: JSON.stringify({
      ref: "refs/heads/" + branchName,
      sha: baseRef.object.sha
    })
  });

  const commitMessage = mode === "create"
    ? "Add member profile: " + profile.name
    : "Update member profile: " + profile.name;

  await githubRequest(env, repoPath(env, path, branchName).split("?")[0], {
    method: "PUT",
    body: JSON.stringify({
      message: commitMessage,
      content: encodeBase64(markdown),
      branch: branchName,
      ...(existing ? { sha: existing.sha } : {})
    })
  });

  const statusSummary = [
    "Website: " + profile.siteStatus,
    "Public API: " + profile.apiStatus
  ].join("\n");

  const pullRequest = await githubRequest(env, `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/pulls`, {
    method: "POST",
    body: JSON.stringify({
      title: commitMessage,
      head: branchName,
      base: baseBranch,
      body: [
        "## Member profile proposal",
        "",
        mode === "create" ? "Proposes a new collective member profile." : "Proposes an update to an existing collective member profile.",
        "",
        "- **Member:** " + profile.name,
        "- **Slug:** `" + profile.slug + "`",
        "- **" + statusSummary.split("\n").join("**\n- **") + "**",
        "",
        "This pull request was created by the private Sector 09 Admin dashboard.",
        "Review the profile and confirm member approval before merging. The website build and member-to-D1 sync run through their existing GitHub Actions workflows after merge."
      ].join("\n")
    })
  });

  return {
    ok: true,
    number: pullRequest.number,
    url: pullRequest.html_url,
    title: pullRequest.title,
    branch: branchName
  };
}

async function requestBodyExceedsLimit(request, limitBytes) {
  const body = request.clone().body;
  if (!body) return false;

  const reader = body.getReader();
  let bytesRead = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return false;
      bytesRead += value.byteLength;
      if (bytesRead > limitBytes) {
        await reader.cancel();
        return true;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

async function handleApi(request, env, email) {
  const url = new URL(request.url);

  if (request.method === "GET" && url.pathname === "/api/session") {
    return json({ ok: true, email });
  }

  if (request.method === "GET" && url.pathname === "/api/members") {
    const result = await listMembers(env);
    return json({ ok: true, count: result.profiles.length, ...result });
  }

  if (request.method === "GET" && url.pathname === "/api/departments") {
    const departments = await readDepartments(env);
    return json({ ok: true, departments });
  }

  if (request.method === "POST" && url.pathname === "/api/proposals") {
    const result = await createProposal(env, request);
    return json(result, 201);
  }

  return json({ error: "Not found" }, 404);
}

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  headers.set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("Cache-Control", "no-store");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export default {
  async fetch(request, env) {
    let identity;
    try {
      identity = await authenticate(request, env);
    } catch (error) {
      console.error("Admin configuration error:", error.message);
      return json({ error: "The private admin application is not configured yet." }, 503);
    }

    if (!identity.ok) return json({ error: identity.message }, identity.status);

    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      if (request.method !== "GET" && request.method !== "POST") {
        return json({ error: "Method not allowed" }, 405);
      }
      if (request.method === "POST") {
        const origin = request.headers.get("Origin");
        if (origin !== url.origin) {
          return json({ error: "Cross-origin requests are not allowed." }, 403);
        }
        const contentType = request.headers.get("Content-Type") || "";
        if (!contentType.toLowerCase().startsWith("application/json")) {
          return json({ error: "Admin profile submissions must use application/json." }, 415);
        }
        const declaredLength = Number(request.headers.get("Content-Length") || 0);
        if (declaredLength > 60000 || await requestBodyExceedsLimit(request, 60000)) {
          return json({ error: "The profile submission is too large." }, 413);
        }
      }
      try {
        return await handleApi(request, env, identity.email);
      } catch (error) {
        console.error("Admin API operation failed:", error.message);
        return json({ error: error.message || "The request could not be completed." }, error.status && error.status >= 400 && error.status < 600 ? error.status : 400);
      }
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return json({ error: "Method not allowed" }, 405);
    }

    if (!env.ASSETS) return json({ error: "Admin dashboard assets are not configured." }, 503);
    const response = await env.ASSETS.fetch(request);
    return withSecurityHeaders(response);
  }
};
