# SECTOR 09 — Scalable film collective website

This version uses **Eleventy (11ty)** to build a static multi-page website from reusable templates and project records. GitHub Actions builds and publishes the generated site whenever you push to `main`.

## What is scalable about this version?

Each film is a Markdown content file in `src/projects/`. Eleventy uses one shared project template to generate:
- One separate project page and URL for every project.
- One automatically populated Films archive.
- Featured-project cards on the homepage.

To add a film, add one Markdown file and its images. You do **not** need to create an HTML page or manually add an archive card.

## First-time GitHub setup

1. Extract this ZIP on your computer.
2. Replace the contents of your existing repository with the contents of this folder. Keep the folder structure. The repository root must contain `package.json`, `.eleventy.js`, `src/`, and `.github/`.
3. Commit and push the files to the `main` branch.
4. In your GitHub repository, open **Settings → Pages**.
5. Under **Build and deployment → Source**, choose **GitHub Actions** (not "Deploy from a branch").
6. Open the **Actions** tab. The "Build and deploy Sector 09" workflow should run automatically.
7. When it finishes successfully, open Settings → Pages and use the published site link.

The workflow installs Eleventy, builds the site into `_site/`, and deploys that folder to GitHub Pages.

GitHub's official instructions for Actions publishing:
https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## How to add a third project

1. Open `src/projects/`.
2. Copy `project-001.md`.
3. Rename the copy to something descriptive, e.g. `quiet-hours.md`.
4. Edit the front matter at the top of the new file:
   - `slug`: lowercase URL-safe name, e.g. `quiet-hours` (must be unique).
   - `order`: number controlling archive order.
   - `title`, `year`, `format`, `status`, `runtime`, `director`.
   - `logline` and `synopsis`.
   - `poster` and `hero` image paths.
   - `featured: true` if it should appear on the homepage.
   - `history`: the project's development milestones.
   - `credits`: contributor roles and names.
   - `gallery`: optional still images.
   - `trailerEmbed`: optional YouTube privacy-enhanced or Vimeo player embed URL.
   - `watchUrl`: optional link to where the released film can be viewed.
5. Add the images to `src/assets/images/`. Use unique filenames.
6. Commit and push. The next build creates the new detail page and adds it to the archive automatically.

Example URL pattern:
`https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/films/quiet-hours/`

The actual public URL depends on your GitHub username and repository name.

## Project record template

Copy this starter into a new file under `src/projects/`:

```yaml
---
layout: layouts/project.njk
tags:
  - project
permalink: "films/{{ slug }}/index.html"
slug: quiet-hours
order: 3
title: "Quiet Hours"
description: "One-sentence search/social description."
year: "2026"
format: "SHORT FILM"
status: "IN DEVELOPMENT"
runtime: "12 MIN"
director: "Creative Name"
logline: "One sentence that introduces the film."
synopsis: "A concise description of the story and creative intent."
poster: "/assets/images/quiet-hours-poster.jpg"
posterAlt: "A still from Quiet Hours"
hero: "/assets/images/quiet-hours-hero.jpg"
heroAlt: "The Quiet Hours main image"
heroCaption: "SECTOR 09 / ORIGINAL PRODUCTION"
featured: false
releaseLabel: "RELEASE STATUS"
availabilityNote: "Release information will be announced when available."
watchUrl: ""
watchLabel: "WATCH THE FILM"
trailerEmbed: ""
history:
  - date: "2026"
    phase: "Development"
    description: "Concept and writing."
  - date: "2026"
    phase: "Production"
    description: "Principal photography."
credits:
  - role: "Direction"
    name: "Creative Name"
  - role: "Cinematography"
    name: "Creative Name"
  - role: "Production"
    name: "Sector 09"
gallery:
  - image: "/assets/images/quiet-hours-still-01.jpg"
    alt: "Quiet Hours production still"
    caption: "PRODUCTION STILL / 001"
---
Optional additional project note or director's statement.
```

Keep the `layout`, `tags`, and `permalink` lines intact. Each `slug` must be unique. Use quotes around text values, especially if they contain punctuation.

## Photo filenames and folder locations

Put images in **`src/assets/images/`**.

The starter package contains placeholder SVG illustrations. To replace them with photos, either:
- Save your photograph using the existing file's name and `.svg` is not suitable for a photo, so instead update the matching path in the Markdown file to `.jpg` or `.webp`; or
- Keep the SVG placeholder until the photo is ready.

Recommended names:
- `project-001-poster.jpg`
- `project-001-hero.jpg`
- `project-001-still-01.jpg`
- `project-001-still-02.jpg`
- `project-002-poster.jpg`
- `project-002-hero.jpg`
- `project-002-still-01.jpg`
- `project-002-still-02.jpg`

For each new project, use the slug in the image filenames:
- `quiet-hours-poster.jpg`
- `quiet-hours-hero.jpg`
- `quiet-hours-still-01.jpg`

## Where to edit things

| What you want to change | Where |
|---|---|
| Project title, synopsis, year, status, runtime | Its `src/projects/your-project.md` file |
| Project history and milestones | Same project Markdown file, `history` list |
| Film credits | Same project Markdown file, `credits` list |
| Trailer and where to watch | Same project Markdown file, `trailerEmbed` and `watchUrl` |
| Project poster, hero and stills | Image files in `src/assets/images/`, plus paths in its Markdown file |
| Homepage wording and layout | `src/index.njk` |
| Navigation labels and destinations | `src/_data/site.json` |
| Shared header/footer | `src/_includes/partials/` |
| Project page design | `src/_includes/layouts/project.njk` |
| Overall layout and page metadata | `src/_includes/layouts/base.njk` |
| Colors, type, spacing, responsive layout | `src/assets/css/styles.css` |
| Animations and menu behavior | `src/assets/js/site.js` |
| Build and publishing process | `.eleventy.js`, `package.json`, `.github/workflows/deploy.yml` |

### Safe editing rules

- You can freely change the text values in project Markdown records.
- Preserve YAML indentation: nested list items under `history`, `credits`, and `gallery` must stay indented.
- Preserve unique slugs and image paths.
- Avoid renaming CSS classes or moving templates unless you also update the code that refers to them.
- Do not edit files inside `_site/`; it is generated output and will be recreated on every build.
- The source website lives in `src/`.

## Local preview (optional)

Install Node.js 20 or newer, then open a terminal in the repository folder and run:

```bash
npm install
npm run start
```

Eleventy will print a local preview URL (usually `http://localhost:8080`). Stop the preview with Ctrl+C.

To build without the preview server:

```bash
npm run build
```

The generated website appears in `_site/`.

## GitHub Pages URL paths and the Sector 09 custom domain

This package is configured for the Sector 09 custom domain. The build uses `ELEVENTY_PATH_PREFIX: "/"`, so the stylesheet, JavaScript, images, navigation, and project pages are generated from the domain root. For example, the stylesheet is loaded from `/assets/css/styles.css` rather than `/REPOSITORY-NAME/assets/css/styles.css`.

Keep the `ELEVENTY_PATH_PREFIX: "/"` setting in `.github/workflows/deploy.yml` when publishing at your custom domain. The build runs a verification step that fails the deployment if the core CSS or JavaScript files are missing or the homepage points to the wrong asset paths.

If you intentionally move the site to a GitHub Pages project URL without a custom domain, change the path prefix to `/<REPOSITORY-NAME>/` in the workflow and rebuild.

## External media

- For YouTube, use the privacy-enhanced embed URL: `https://www.youtube-nocookie.com/embed/VIDEO_ID`.
- For Vimeo, use its player URL: `https://player.vimeo.com/video/VIDEO_ID`.
- Put the URL in `trailerEmbed`. Leave it blank if no trailer exists.
- Put a direct public viewing link in `watchUrl`; leave it blank to display the availability note.

Only embed or link to media you have permission to publish.

## Before launch

- Replace both sample project records with real project information.
- Replace placeholder SVG artwork with your own photographs when ready.
- Update the contact email in `src/_data/site.json`.
- Check every project link and image.
- Test on desktop and mobile.
- In GitHub Pages Settings, ensure the publishing source is **GitHub Actions**.

## Second-pass interior pages and collective management

The interior pages use data-driven content and can be expanded without changing their layouts:

- **Members:** add a Markdown profile in `src/members/`. Copy `templates/member-template.md` and follow `ADD-A-MEMBER.md`.
- **Portraits:** upload approved member images to `src/assets/images/members/` and reference them from the profile's `portrait` field.
- **Departments:** edit `src/_data/departments.json`. Assign members using each department's `slug` in `departmentSlugs`. See `ADD-A-DEPARTMENT.md`.
- **Journal:** add Markdown entries in `src/notes/`. Copy `templates/journal-entry-template.md` and follow `ADD-A-JOURNAL-ENTRY.md`.
- **Images:** see `ADD-IMAGES.md` for image locations, crops and naming.

Every member profile is automatically published at `/collective/<slug>/`, added to the Collective directory and listed under matching departments. The homepage, root-level custom-domain asset paths and GitHub Actions deployment workflow are preserved.
