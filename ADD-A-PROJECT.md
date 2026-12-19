# Add another Sector 09 project

This is the repeatable workflow for every new film.

## 1. Create the content file

Inside `src/projects/`, create a new file. Example:

`src/projects/quiet-hours.md`

Copy the project record template from `README.md` or copy one of the two starter project files.

## 2. Give the project a unique slug

For Quiet Hours:

```yaml
slug: quiet-hours
```

That creates the URL:

`/films/quiet-hours/`

Do not reuse a slug already assigned to another project.

## 3. Add the images

Place images in `src/assets/images/`:

- `quiet-hours-poster.jpg`
- `quiet-hours-hero.jpg`
- `quiet-hours-still-01.jpg`

Then update `poster`, `hero`, and `gallery` in the Markdown record.

## 4. Add the project details

Edit the title, synopsis, year, format, status, runtime, director, project history, credits, and release information.

Leave `watchUrl` and `trailerEmbed` blank until you have a public link or a trailer.

## 5. Publish

Commit and push to `main`. GitHub Actions rebuilds the archive and all project pages. You do not edit the Films archive to add a card; it is generated from `src/projects/`.
