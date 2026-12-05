# FRAME — Sunshine Through the Rain prototype

A responsive, front-end streaming-service-style fan prototype featuring the 2026 Chinese drama *Sunshine Through the Rain* (今天是太阳雨).

## Features
- Cinematic Liquid Glass UI in both dark and light themes
- Small theme toggle; preference is saved in browser localStorage
- Drama feature panel, lead-character cards, 24 episode directory cards
- Episode directory supports in-page YouTube embeds for authorized videos; video IDs are configured in `app.js`\n- Episodes without a configured video ID show a setup message rather than playing a placeholder
- Demo sign-in/logout and My List using localStorage
- Episode search and responsive mobile layout

## Add your own authorized videos
1. Upload a video you created or have permission to distribute to your YouTube channel.
2. In YouTube Studio, make sure embedding is allowed for that video.
3. Copy the 11-character video ID from its URL. For example, in `https://www.youtube.com/watch?v=VIDEO_ID`, copy the value after `v=`.
4. Open `app.js` and add the ID to the matching entry in `EPISODE_VIDEOS`, for example: `1: "YOUR_VIDEO_ID"`.
5. Commit the change and refresh the FRAME site. Selecting that episode opens the responsive YouTube player inside FRAME.

Do not put full YouTube URLs in `EPISODE_VIDEOS`; use only the 11-character video ID. Empty entries remain disabled until you add a video. YouTube controls playback and may show its own branding, ads, or related content.

## Important notes
- This is an unofficial fan-made educational prototype and is not affiliated with Netflix, Mango TV, the production companies, or cast.
- FRAME embeds YouTube-hosted videos; it does not download or store video files. Only configure videos you own or have explicit permission to distribute. Do not add copyrighted episodes without authorization.
- Watch the series through an authorized service, such as the [Netflix Philippines listing](https://www.netflix.com/ph/title/83112494), subject to regional availability.
- The rating shown in the interface is an approximate third-party-reported MyDramaList score. Scores can change; open the linked MyDramaList page for the current value. If the MDL page does not load, the displayed figure should be treated as a dated reference, not an official rating.
- Promotional images are remote images found online; image availability and rights remain with their respective owners. Replace with licensed press assets or your own permitted images for a public/commercial project.
- Demo login is not real authentication. No account is created, and the watchlist/theme are stored only in the current browser.
- GitHub Pages is for the website's static files, not episode-video storage. GitHub recommends a 1 GB source repository and published site limit, and has a soft bandwidth limit of 100 GB/month. See [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

## Publish
This repository can be published with GitHub Pages using branch `main` and folder `/ (root)` in Settings → Pages.
