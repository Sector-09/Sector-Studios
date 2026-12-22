import { parse, stringify } from "yaml";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_BIO_LENGTH = 12000;

export function splitFrontMatter(markdown) {
  const match = String(markdown).match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) throw new Error("This profile has no valid YAML front matter.");
  return {
    frontMatter: match[1],
    body: String(markdown).slice(match[0].length).trim()
  };
}

export function parseMemberMarkdown(markdown) {
  const { frontMatter, body } = splitFrontMatter(markdown);
  const data = parse(frontMatter, { uniqueKeys: true });
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("The profile front matter must be a YAML object.");
  }
  return { data, bio: body };
}

function text(value, field, max = 500) {
  if (value == null) return "";
  if (typeof value !== "string") throw new Error(field + " must be text.");
  const result = value.trim();
  if (result.length > max) throw new Error(field + " is too long.");
  return result;
}

function httpsUrl(value, field) {
  const result = text(value, field, 500);
  if (!result) return "";
  let parsed;
  try { parsed = new URL(result); } catch { throw new Error(field + " must be a valid https URL."); }
  if (parsed.protocol !== "https:") throw new Error(field + " must start with https://.");
  return result;
}

export function normalizeProfile(input, departments) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Profile information is missing.");
  }

  const slug = text(input.slug, "Slug", 64);
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error("Slug must use lowercase letters, numbers, and single hyphens.");
  }

  const name = text(input.name, "Name", 100);
  const role = text(input.role, "Role", 140);
  const description = text(input.description, "Description", 300);
  const bio = text(input.bio, "Biography", MAX_BIO_LENGTH);
  if (!name) throw new Error("A public display name is required.");
  if (!role) throw new Error("A primary role is required.");
  if (bio.length < 20) throw new Error("Add a biography of at least 20 characters.");

  // Bios are intended as plain editorial text, not executable HTML.
  if (/<\/?[a-z][^>]*>|{{|}}|{%|%}/i.test(bio)) {
    throw new Error("HTML and template syntax are not accepted in biographies. Use plain text and paragraph breaks.");
  }

  const departmentSlugs = Array.isArray(input.departmentSlugs)
    ? [...new Set(input.departmentSlugs.map(x => text(x, "Department", 80)))]
    : [];
  const departmentMap = new Map((departments || []).map(d => [d.slug, d]));
  const unknown = departmentSlugs.filter(x => !departmentMap.has(x));
  if (unknown.length) throw new Error("Unknown department(s): " + unknown.join(", "));

  const siteStatus = input.siteStatus === "published" ? "published" : "draft";
  const apiStatus = input.apiStatus === "published" ? "published" : "draft";
  const order = input.order == null || input.order === "" ? 999 : Number(input.order);
  if (!Number.isInteger(order) || order < 0 || order > 100000) {
    throw new Error("Display order must be a non-negative whole number.");
  }

  const portrait = text(input.portrait || "/assets/images/member-placeholder.svg", "Portrait path", 300);
  if (portrait && (!/^\/assets\/[A-Za-z0-9._/-]+$/.test(portrait) || portrait.split("/").includes(".."))) {
    throw new Error("Portrait must be a safe, site-relative /assets/ path.");
  }

  const creditsInput = input.credits == null ? [] : input.credits;
  if (!Array.isArray(creditsInput) || creditsInput.length > 30) {
    throw new Error("Credits must be a list of no more than 30 projects.");
  }
  const credits = creditsInput.filter(c => c && (String(c.project || "").trim() || String(c.role || "").trim()))
    .map((credit, index) => {
      const project = text(credit.project, "Credit project", 160);
      const creditRole = text(credit.role, "Credit role", 140);
      if (!project || !creditRole) throw new Error("Credit " + (index + 1) + " needs both a project and a role.");
      let year = "";
      if (credit.year != null && String(credit.year).trim() !== "") {
        year = String(credit.year).trim();
        if (!/^\d{4}$/.test(year) || Number(year) < 1888 || Number(year) > 2100) {
          throw new Error("Credit " + (index + 1) + " year must be between 1888 and 2100.");
        }
      }
      const url = httpsUrl(credit.url, "Credit URL");
      const item = { project, role: creditRole };
      if (year) item.year = year;
      if (url) item.url = url;
      return item;
    });

  return {
    slug,
    name,
    description,
    role,
    portrait,
    portraitAlt: text(input.portraitAlt, "Portrait description", 300),
    location: text(input.location, "Location", 120),
    disciplines: departmentSlugs.map(slug => departmentMap.get(slug).name),
    departmentSlugs,
    website: httpsUrl(input.website, "Website"),
    instagram: httpsUrl(input.instagram, "Instagram"),
    vimeo: httpsUrl(input.vimeo, "Vimeo"),
    credits,
    order,
    siteStatus,
    apiStatus,
    bio
  };
}

export function serializeMemberMarkdown(existingMarkdown, profile, mode) {
  let existing = {};
  if (mode === "update") {
    if (!existingMarkdown) throw new Error("The profile to update could not be found.");
    existing = parseMemberMarkdown(existingMarkdown).data;
    if (existing.slug !== profile.slug) throw new Error("Changing a member slug is not supported in this editor.");
  } else {
    existing = {
      layout: "layouts/member.njk",
      tags: ["member"],
      permalink: "/collective/{{ slug }}/index.html"
    };
  }

  const { bio, ...fields } = profile;
  const metadata = {
    ...existing,
    ...fields,
    layout: existing.layout || "layouts/member.njk",
    tags: Array.isArray(existing.tags) ? existing.tags : ["member"],
    permalink: existing.permalink || "/collective/{{ slug }}/index.html"
  };
  const yaml = stringify(metadata, { lineWidth: 0 }).trimEnd();
  return "---\n" + yaml + "\n---\n\n" + bio.trim() + "\n";
}

export function summarizeMember(filename, markdown) {
  const { data, bio } = parseMemberMarkdown(markdown);
  const slug = text(data.slug, "Slug", 64);
  if (!SLUG_PATTERN.test(slug) || slug + ".md" !== filename) {
    throw new Error("The profile slug does not match its filename.");
  }
  return {
    slug,
    name: typeof data.name === "string" ? data.name : slug,
    role: typeof data.role === "string" ? data.role : "",
    description: typeof data.description === "string" ? data.description : "",
    portrait: typeof data.portrait === "string" ? data.portrait : "",
    siteStatus: data.siteStatus === "draft" ? "draft" : "published",
    apiStatus: data.apiStatus === "published" ? "published" : "draft",
    order: Number.isInteger(data.order) ? data.order : 999,
    departmentSlugs: Array.isArray(data.departmentSlugs) ? data.departmentSlugs : [],
    bio,
    data
  };
}
