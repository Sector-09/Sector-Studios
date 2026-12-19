# Adding a Journal entry

1. Copy `templates/journal-entry-template.md`.
2. Create a new Markdown file in `src/notes/`, using a short lowercase filename such as `behind-the-frame.md`.
3. Paste the template, then edit the title, date, category and excerpt.
4. If using a cover image, upload it to `src/assets/images/journal/` and set the `cover` field to its `/assets/images/journal/...` path. Leave `cover` empty if no image is needed.
5. Write the entry under the second `---` using Markdown.
6. Commit the Markdown file and any image to `main`.

The entry will appear automatically in the Journal listing and receive its own page at `/journal/<filename>/`.
