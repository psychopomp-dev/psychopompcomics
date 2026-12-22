# Installation

- [Install Docker Engine](https://docs.docker.com/engine/install/)
- [Install Docker Compose](https://docs.docker.com/compose/install/)
- `pnpm install`

# Run

Build and run images (nextjs hot reload proxied by nginx)

- `pnpm doc-dev`

## The Mists Remember

The working title comes from `series.title` in `data/curseOfStrahd.ts`. Keep existing links and image paths if the party chooses another title. Refresh the cover and first-page credit with the new name.

The series lives at `/curse-of-strahd` in Comics. To publish another issue, add its numbered JPEGs and PsychoReader `config.json` in `public/curse-of-strahd/issueN`, put the cover in `images/comics/curse-of-strahd/issueN/cover.jpg`, then append its permanent number, title, imported cover and short teaser to `data/curseOfStrahd.ts`. Use the next number and leave existing URLs intact. The reader route is `/comics/curse-of-strahd/issueN`. Both page and panel links start at zero.

Published issue 1 page images and catalog covers are served by the Psychopomp Comics Spaces CDN. The checkout keeps the original files, while the production container excludes those CDN-backed JPEGs. Reader configs hold the versioned page URLs. Keep legacy image paths working when updating a published issue.

For panels with overlapping balloons, set the optional `fallbackImageUrl` alongside the full-resolution `imageUrl` in the reader config. Export both sizes from the same isolated panel with its own lettering. Upload both under the same versioned release prefix. In the reader, block the full-resolution request and check that the smaller image shows only the selected panel. Verify that delayed responses cannot cover the next panel after navigation. If both files fail, the reader recovers the corresponding page crop. Older configs continue to use page crops.

Keep only finished artwork here. Check each page’s pixel dimensions and each panel’s center and dimensions in reading order. Run `pnpm test-ci` and `pnpm build`, then verify the catalog, series, first and last panels, swipe, fullscreen and a saved panel link on the running site.
