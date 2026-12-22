# Adding someone to the Sector 09 collective

The Collective directory and each member's profile page are generated automatically from Markdown files. You do not need to edit the Collective page template when someone joins.

## 1. Prepare the portrait

1. Choose a portrait the member has agreed to publish.
2. Crop it as a vertical portrait (4:5 works well). JPG or WebP is recommended.
3. Give it a short lowercase filename based on the profile slug, for example `alex-rivera-portrait.jpg`.
4. Upload it to `src/assets/images/members/`.

## 2. Create the profile file

1. Copy `templates/member-template.md`.
2. In `src/members/`, create a new file named after the slug, for example `alex-rivera.md`.
3. Paste the template contents and replace every example value.
4. Keep the front matter between the two `---` lines.
5. Write the biography underneath the second `---`.

A slug is a short lowercase URL-safe identifier. Use `alex-rivera`, not a full sentence or a name with spaces.

## 3. Fill in the profile fields

- `slug`: unique lowercase identifier; should match the filename.
- `siteStatus`: controls visibility on the static website. Use `draft` while preparing the profile and `published` only after the member approves the public profile. New templates default to `draft`. Existing legacy profiles without this field remain visible until explicitly changed.
- `apiStatus`: controls synchronization to the public Cloudflare Members API. Keep it `draft` while the profile is being prepared; change it to `published` only after the profile is approved for public API display. If the field is missing, the sync treats the profile as a draft.
- `name`: public display name approved by the member.
- `role`: a concise main role, such as `Director & Writer`.
- `portrait`: path beginning `/assets/images/members/`.
- `portraitAlt`: a brief factual description of the image.
- `location`: optional; publish only with permission.
- `disciplines`: the labels displayed on the profile and directory card.
- `departmentSlugs`: department identifiers used to connect the profile to the Departments page.
- `website`, `instagram`, `vimeo`: optional full URLs; leave as empty strings when unused.
- `credits`: optional list of selected project, role and year entries.
- `order`: smaller numbers appear earlier in the directory.

## 4. Connect the person to departments

Use the department's `slug`, not its display name. Existing slugs are listed in `src/_data/departments.json`, for example `direction`, `cinematography`, `production-design`, `sound`, `editing`, `writing`, and `photography`.

A member can belong to multiple departments. Add the matching slugs under `departmentSlugs` and the display labels under `disciplines`.

## 5. Review and publish

Commit both the new portrait image and Markdown profile to a feature branch and open a pull request to `main`. Review the profile, portrait permission, credits and publication states before merging. GitHub Actions rebuilds the site after merge. A profile with `siteStatus: published` appears in the Collective directory and gets its own page at `/collective/<slug>/`.

The separate Cloudflare sync only imports profiles with `apiStatus: published`. It updates existing D1 records by slug, refreshes department/credit links, and hides records that are no longer published. Draft profiles are not imported into the public Members API.

**Publication behavior:** `siteStatus: draft` keeps a new member out of the public Collective directory, Departments page and generated member page. `apiStatus: draft` keeps that member out of the public Cloudflare Members API. These two statuses are independent. For older profiles without `siteStatus`, the site preserves their existing visibility until the field is explicitly set.

## Privacy and credits

Only publish names, biographies, portraits, locations and links with the member's approval. Confirm credit wording and project permissions before publishing. Do not add private contact details or personal information.
