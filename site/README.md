# Deskbreaker landing page

This is a static site. Serve `index.html`, `style.css`, `stamp.js` and
`icon.png` together. For deployment, include the notarized ZIP referenced by
the download link and the optional `gameplay.webm` clip. Keep generated
downloads out of Git.

The download link and visible version are refreshed together from the latest
stable GitHub release when it has an uploaded Apple-silicon ZIP. Update the
static link and version in `index.html` at each release as the offline fallback.
