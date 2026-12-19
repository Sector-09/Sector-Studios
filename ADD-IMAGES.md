# Adding images to Sector 09

The site uses local image files in `src/assets/images/`. Upload the original image file to the right folder, then reference it with a path that begins `/assets/images/`.

## Member portraits

- Folder: `src/assets/images/members/`
- Suggested crop: vertical 4:5 portrait
- Suggested format: JPG or WebP
- Example filename: `alex-rivera-portrait.jpg`
- Profile field: `portrait: "/assets/images/members/alex-rivera-portrait.jpg"`

## Film artwork and stills

- Folder: `src/assets/images/` (existing project image files are here)
- Poster artwork: portrait orientation, ideally 2:3
- Hero / film still: wide landscape, ideally 16:9 or wider
- Gallery stills: use consistent image dimensions where possible
- Reference the files in the relevant project Markdown front matter (`poster`, `hero`, and `gallery`).

## Journal covers

- Folder: `src/assets/images/journal/`
- Suggested crop: landscape 3:2 or 16:9
- Reference field in a journal entry: `cover: "/assets/images/journal/entry-cover.jpg"`

## Good image practices

- Use descriptive, lowercase filenames with hyphens.
- Prefer JPG or WebP for photographs and PNG for graphics that need transparency.
- Resize very large camera originals before uploading. A web image around 1600–2400 pixels on the long edge is usually sufficient for most page imagery.
- Compress photographs so pages remain quick to load; avoid uploading multi-megabyte originals where a smaller export looks the same on screen.
- Write meaningful alt text that describes the image. Do not put essential information only inside an image.
- Get permission before publishing portraits, behind-the-scenes images or photographs featuring collaborators.
