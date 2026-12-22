const app = document.querySelector("#app");
const emailNode = document.querySelector("#account-email");
const state = { email: "", profiles: [], warnings: [], departments: [], mode: "list" };

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed (" + response.status + ").");
  return data;
}

function statusPill(status, label) {
  const value = status === "published" ? "published" : "draft";
  return '<span class="pill ' + value + '">' + escapeHtml(label || value) + ": " + value + "</span>";
}

function renderList(filter = "") {
  state.mode = "list";
  const profiles = state.profiles.filter(profile =>
    (profile.name + " " + profile.slug + " " + profile.role).toLowerCase().includes(filter.toLowerCase())
  );
  app.innerHTML = `
    <div class="page-heading">
      <div><p class="section-kicker">01 / PEOPLE &amp; PROFILES</p><h1>Members<span class="muted">.</span></h1><p>Manage the people behind the work. Every change becomes a reviewable GitHub pull request before it can reach the live website or public API.</p></div>
      <button class="button" id="new-member"><span class="plus">+</span> New member</button>
    </div>
    <div class="stats-grid">
      <article class="stat-card"><span class="tiny-label">EDITABLE PROFILES</span><strong class="stat-value">${state.profiles.length}</strong><span class="stat-note">Readable Markdown profiles</span></article>
      <article class="stat-card"><span class="tiny-label">WEBSITE PUBLISHED</span><strong class="stat-value">${state.profiles.filter(p => p.siteStatus === "published").length}</strong><span class="stat-note">Visible in the public directory</span></article>
      <article class="stat-card"><span class="tiny-label">PUBLIC API PUBLISHED</span><strong class="stat-value">${state.profiles.filter(p => p.apiStatus === "published").length}</strong><span class="stat-note">Synced to Cloudflare D1</span></article>
    </div>
    <section class="directory-panel" id="members">
      <div class="panel-head"><div><h2>Collective directory</h2><p>Source: GitHub / src / members</p></div><div class="toolbar"><input class="control search" id="member-search" type="search" placeholder="Search members…" aria-label="Search members"><span class="tiny-label">${profiles.length} SHOWN</span></div></div>
      <div class="member-list">
        ${profiles.length ? profiles.map((profile, index) => `
          <article class="member-row">
            <div class="avatar">${profile.portrait ? '<img src="' + escapeHtml(profile.portrait) + '" alt="" loading="lazy">' : ""}</div>
            <div class="member-name"><strong>${escapeHtml(profile.name)}</strong><small>${escapeHtml(profile.slug)}</small></div>
            <div class="member-role">${escapeHtml(profile.role || "Role not specified")}</div>
            <div class="pill-set">${statusPill(profile.siteStatus, "Website")}${statusPill(profile.apiStatus, "API")}</div>
            <button class="button secondary row-action" data-edit="${escapeHtml(profile.slug)}">Edit ↗</button>
          </article>`).join("") : '<div class="empty-state">No matching editable profiles.</div>'}
      </div>
    </section>
    ${state.warnings.length ? `
      <section class="warning-panel">
        <h3>Profiles kept outside the editor</h3>
        <p>${state.warnings.length} Markdown file(s) could not be safely parsed. They have not been modified. ${state.warnings.map(w => escapeHtml(w.file)).join(", ")}. This is intentional for unfinished profiles; repair them separately only when ready.</p>
      </section>` : ""}
    <section class="workflow-note" id="workflow">
      <p class="section-kicker">HOW PUBLISHING WORKS</p>
      <div><h3>Nothing goes live immediately.</h3><p>Saving creates a GitHub branch and pull request. Review the proposed Markdown, confirm the member has approved the information and portrait, then merge. GitHub Actions builds the website and synchronizes profiles marked for the public API.</p></div>
    </section>
  `;
  document.querySelector("#new-member").addEventListener("click", () => renderForm(null));
  document.querySelector("#member-search").addEventListener("input", event => renderList(event.target.value));
  app.querySelectorAll("[data-edit]").forEach(button => {
    button.addEventListener("click", () => {
      const profile = state.profiles.find(item => item.slug === button.dataset.edit);
      if (profile) renderForm(profile);
    });
  });
}

function creditRow(credit = {}) {
  return `
    <div class="credit-row">
      <input class="text-input" name="credit-project" placeholder="Project title" value="${escapeHtml(credit.project || "")}" aria-label="Credit project">
      <input class="text-input" name="credit-role" placeholder="Role" value="${escapeHtml(credit.role || "")}" aria-label="Credit role">
      <input class="text-input" name="credit-year" placeholder="Year" inputmode="numeric" value="${escapeHtml(credit.year || "")}" aria-label="Credit year">
      <input class="text-input" name="credit-url" placeholder="Project URL (optional)" value="${escapeHtml(credit.url || "")}" aria-label="Credit URL">
      <button type="button" class="credit-remove" aria-label="Remove credit">×</button>
    </div>`;
}

function renderForm(profile) {
  state.mode = profile ? "edit" : "create";
  const data = profile?.data || {};
  const selected = new Set(profile?.departmentSlugs || []);
  const departments = state.departments.map(department => `
    <label class="check-item"><input type="checkbox" name="department" value="${escapeHtml(department.slug)}" ${selected.has(department.slug) ? "checked" : ""}><span>${escapeHtml(department.name)}</span></label>`
  ).join("");
  const credits = Array.isArray(data.credits) ? data.credits : [];
  app.innerHTML = `
    <div class="page-heading">
      <div><p class="section-kicker">01 / PEOPLE &amp; PROFILES</p><h1>${profile ? "Edit member" : "New member"}<span class="muted">.</span></h1><p>Complete the profile details. Your submission will create a GitHub pull request for review; it will not publish automatically.</p></div>
      <button class="button quiet" id="back-to-members">← Back to members</button>
    </div>
    <form class="form-shell" id="member-form">
      <div class="form-top"><div><p class="tiny-label">${profile ? "PROFILE / " + escapeHtml(profile.slug) : "NEW COLLECTIVE PROFILE"}</p><h2>${profile ? escapeHtml(profile.name) : "Create a profile"}</h2></div><span class="pill draft">PULL REQUEST REQUIRED</span></div>
      <div class="form-body">
        <div id="form-alert"></div>
        <section class="form-section">
          <div class="form-section-head"><div><h3>Identity</h3><p>Public-facing name and primary practice.</p></div><span class="tiny-label">01 / 05</span></div>
          <div class="form-grid">
            <label class="form-field"><span class="field-label">PUBLIC NAME *</span><input class="text-input" name="name" required maxlength="100" value="${escapeHtml(profile?.name || "")}" placeholder="Full name"></label>
            <label class="form-field"><span class="field-label">PRIMARY ROLE *</span><input class="text-input" name="role" required maxlength="140" value="${escapeHtml(profile?.role || "")}" placeholder="Director / Cinematographer"></label>
            <label class="form-field"><span class="field-label">PROFILE SLUG *</span><input class="text-input" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxlength="64" value="${escapeHtml(profile?.slug || "")}" ${profile ? "readonly" : ""} placeholder="first-last"><span class="field-help">Lowercase URL identifier. Locked when editing an existing member.</span></label>
            <label class="form-field"><span class="field-label">DISPLAY ORDER</span><input class="text-input" name="order" type="number" min="0" max="100000" value="${escapeHtml(profile?.order ?? 999)}"><span class="field-help">Smaller numbers appear earlier in the directory.</span></label>
            <label class="form-field full"><span class="field-label">SHORT DESCRIPTION</span><input class="text-input" name="description" maxlength="300" value="${escapeHtml(profile?.description || "")}" placeholder="A concise introduction to this creative's practice."></label>
          </div>
        </section>
        <section class="form-section">
          <div class="form-section-head"><div><h3>Biography</h3><p>Use plain text. Separate paragraphs with a blank line.</p></div><span class="tiny-label">02 / 05</span></div>
          <label class="form-field"><span class="field-label">PUBLIC BIOGRAPHY *</span><textarea class="text-area" name="bio" required maxlength="12000" placeholder="Write an approved biography of at least 20 characters…">${escapeHtml(profile?.bio || "")}</textarea><span class="field-help">Only include information the member has agreed to publish. HTML is not accepted.</span></label>
        </section>
        <section class="form-section">
          <div class="form-section-head"><div><h3>Departments</h3><p>Select the creative practices this member contributes to.</p></div><span class="tiny-label">03 / 05</span></div>
          <div class="check-grid">${departments}</div>
        </section>
        <section class="form-section">
          <div class="form-section-head"><div><h3>Portrait &amp; links</h3><p>Use a portrait already uploaded to the website repository.</p></div><span class="tiny-label">04 / 05</span></div>
          <div class="form-grid">
            <label class="form-field full"><span class="field-label">PORTRAIT PATH</span><input class="text-input" name="portrait" value="${escapeHtml(profile?.data?.portrait || "/assets/images/member-placeholder.svg")}" placeholder="/assets/images/members/name-portrait.webp"><span class="field-help">Upload the approved image to src/assets/images/members/ separately before merging the profile PR.</span></label>
            <label class="form-field full"><span class="field-label">PORTRAIT DESCRIPTION</span><input class="text-input" name="portraitAlt" value="${escapeHtml(data.portraitAlt || "")}" maxlength="300" placeholder="A factual description of the portrait."></label>
            <label class="form-field"><span class="field-label">LOCATION (OPTIONAL)</span><input class="text-input" name="location" value="${escapeHtml(data.location || "")}" maxlength="120" placeholder="City / Country"></label>
            <label class="form-field"><span class="field-label">WEBSITE (HTTPS)</span><input class="text-input" name="website" type="url" value="${escapeHtml(data.website || "")}" placeholder="https://…"></label>
            <label class="form-field"><span class="field-label">INSTAGRAM (HTTPS)</span><input class="text-input" name="instagram" type="url" value="${escapeHtml(data.instagram || "")}" placeholder="https://instagram.com/…"></label>
            <label class="form-field"><span class="field-label">VIMEO (HTTPS)</span><input class="text-input" name="vimeo" type="url" value="${escapeHtml(data.vimeo || "")}" placeholder="https://vimeo.com/…"></label>
          </div>
        </section>
        <section class="form-section">
          <div class="form-section-head"><div><h3>Selected credits</h3><p>Optional projects and the member's role on each one.</p></div><span class="tiny-label">05 / 05</span></div>
          <div class="credits-list" id="credits-list">${credits.length ? credits.map(creditRow).join("") : ""}</div>
          <button type="button" class="button secondary" id="add-credit" style="margin-top:10px">+ Add credit</button>
        </section>
        <section class="form-section">
          <div class="form-section-head"><div><h3>Publication settings</h3><p>New profiles default to draft in both places.</p></div></div>
          <div class="status-grid">
            <div class="status-box"><p>PUBLIC WEBSITE</p><select class="select-input" name="siteStatus"><option value="draft" ${(profile?.siteStatus || "draft") === "draft" ? "selected" : ""}>Draft — hidden from directory</option><option value="published" ${profile?.siteStatus === "published" ? "selected" : ""}>Published — visible on website</option></select><small>Website drafts stay out of the Collective and Departments pages. Legacy profiles without a status remain visible.</small></div>
            <div class="status-box"><p>PUBLIC MEMBERS API</p><select class="select-input" name="apiStatus"><option value="draft" ${(profile?.apiStatus || "draft") === "draft" ? "selected" : ""}>Draft — not synced to D1</option><option value="published" ${profile?.apiStatus === "published" ? "selected" : ""}>Published — sync to public API</option></select><small>Published API profiles are synchronized after the pull request is merged.</small></div>
          </div>
        </section>
      </div>
      <div class="form-actions"><p>Submitting creates a branch and review pull request. Nothing is merged for you.</p><div><button type="button" class="button secondary" id="cancel-form">Cancel</button><button type="submit" class="button" id="submit-form">${profile ? "Create update PR ↗" : "Create member PR ↗"}</button></div></div>
    </form>
  `;
  document.querySelector("#back-to-members").addEventListener("click", () => renderList());
  document.querySelector("#cancel-form").addEventListener("click", () => renderList());
  document.querySelector("#add-credit").addEventListener("click", () => {
    document.querySelector("#credits-list").insertAdjacentHTML("beforeend", creditRow());
  });
  document.querySelector("#credits-list").addEventListener("click", event => {
    const remove = event.target.closest(".credit-remove");
    if (remove) remove.closest(".credit-row").remove();
  });
  const nameInput = document.querySelector('[name="name"]');
  const slugInput = document.querySelector('[name="slug"]');
  if (!profile) nameInput.addEventListener("input", () => {
    if (!slugInput.dataset.touched) {
      slugInput.value = nameInput.value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    }
  });
  slugInput.addEventListener("input", () => { slugInput.dataset.touched = "1"; });

  document.querySelector("#member-form").addEventListener("submit", async event => {
    event.preventDefault();
    const button = document.querySelector("#submit-form");
    const alert = document.querySelector("#form-alert");
    button.disabled = true;
    button.textContent = "Creating pull request…";
    alert.innerHTML = "";
    const form = event.currentTarget;
    const value = name => form.elements.namedItem(name)?.value ?? "";
    const credits = [...form.querySelectorAll(".credit-row")].map(row => ({
      project: row.querySelector('[name="credit-project"]').value,
      role: row.querySelector('[name="credit-role"]').value,
      year: row.querySelector('[name="credit-year"]').value,
      url: row.querySelector('[name="credit-url"]').value
    })).filter(item => item.project.trim() || item.role.trim());
    const profileValue = {
      slug: value("slug"),
      name: value("name"),
      role: value("role"),
      description: value("description"),
      bio: value("bio"),
      portrait: value("portrait"),
      portraitAlt: value("portraitAlt"),
      location: value("location"),
      website: value("website"),
      instagram: value("instagram"),
      vimeo: value("vimeo"),
      order: value("order"),
      departmentSlugs: [...form.querySelectorAll('[name="department"]:checked')].map(input => input.value),
      credits,
      siteStatus: value("siteStatus"),
      apiStatus: value("apiStatus")
    };
    try {
      const result = await api("/api/proposals", {
        method: "POST",
        body: JSON.stringify({ mode: profile ? "update" : "create", profile: profileValue })
      });
      showSuccess(result);
    } catch (error) {
      alert.innerHTML = '<div class="alert">' + escapeHtml(error.message) + "</div>";
      button.disabled = false;
      button.textContent = profile ? "Create update PR ↗" : "Create member PR ↗";
    }
  });
}

function showSuccess(result) {
  app.innerHTML = `
    <section class="success-panel">
      <div class="success-mark">✓</div>
      <p class="section-kicker">PROPOSAL CREATED / #${escapeHtml(result.number)}</p>
      <h1>Ready for review<span class="muted">.</span></h1>
      <p>Your profile change has been committed to a separate GitHub branch and a pull request has been opened. It is not live yet.</p>
      <div class="success-actions">
        <a class="button" href="${escapeHtml(result.url)}" target="_blank" rel="noopener noreferrer">Review pull request ↗</a>
        <button class="button secondary" id="return-members">Back to members</button>
      </div>
    </section>
  `;
  document.querySelector("#return-members").addEventListener("click", refresh);
}

async function refresh() {
  app.innerHTML = '<div class="loading-state"><span class="loader"></span><p>Loading member records from GitHub…</p></div>';
  try {
    const [session, members, departments] = await Promise.all([
      api("/api/session"),
      api("/api/members"),
      api("/api/departments")
    ]);
    state.email = session.email;
    state.profiles = members.profiles || [];
    state.warnings = members.warnings || [];
    state.departments = departments.departments || [];
    emailNode.textContent = state.email;
    renderList();
  } catch (error) {
    emailNode.textContent = "Access verification required";
    app.innerHTML = '<section class="success-panel"><p class="section-kicker">PRIVATE WORKSPACE</p><h1>Unable to open admin<span class="muted">.</span></h1><p>' + escapeHtml(error.message) + '</p><p>Check that you are signed in through Cloudflare Access and that your account is listed as an administrator.</p><button class="button secondary" id="retry">Try again</button></section>';
    document.querySelector("#retry").addEventListener("click", refresh);
  }
}

refresh();
