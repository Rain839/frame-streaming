# FRAME — Streaming Website Prototype

A responsive, front-end streaming service prototype.

## Run it
Open `index.html` in a modern browser, or publish the folder using GitHub Pages.

## Included
- Responsive cinematic dark interface with restrained Liquid Glass surfaces
- One playable sample title: Big Buck Bunny
- Demo sign-in and logout using browser localStorage
- My List saved in browser localStorage
- Search for the available title
- Details modal and video player modal

## Important prototype limitations
- Authentication is a local demo only. It does not create real accounts or securely authenticate users.
- Watchlist data is stored only in the current browser on the current device.
- The sample video is streamed from Google's public sample-video bucket; it is not hosted in this repository.
- Big Buck Bunny is a Blender Foundation short film distributed under Creative Commons Attribution 3.0. See https://peach.blender.org/ for film and licensing information.
- Poster and background imagery are remote Unsplash images. Internet access is required for remote assets.
- This is not production-ready video hosting. A production version needs a backend, secure authentication, access controls, and licensed/owned video delivery.

## Publish with GitHub Pages
1. Create a GitHub repository.
2. Upload `index.html`, `styles.css`, `app.js`, and `README.md` to the repository root.
3. In repository Settings, open Pages.
4. Choose Deploy from a branch, select `main` and `/ (root)`, then Save.
5. Wait for GitHub Pages to publish the site and open the URL shown there.
