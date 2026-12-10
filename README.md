# Warframe Daily & Weekly Task Checklist

A responsive, zero-dependency static web application for tracking Warframe **Daily**, **Weekly**, and **Other / Rotating** tasks. Built with plain HTML, CSS, and vanilla JavaScript so it can be hosted directly from the repository root on GitHub Pages.

## Features

- **Dark Warframe Sci-Fi Theme:** Charcoal/navy surface palette with Orokin gold and Void cyan accents, responsive across desktop and mobile.
- **Three Collapsible Sections:**
  - **Daily Tasks** (with collapsible **World Syndicate Standing** subtasks for all 10 open-world/hub syndicates)
  - **Weekly Tasks**
  - **Other / Rotating Tasks**
- **Live UTC Timers:** Real-time UTC clock plus live countdowns to the **Next Daily Reset (00:00 UTC)** and **Next Weekly Reset (Monday 00:00 UTC)**.
- **Progress Tracking:** Per-section completion counters and progress bars.
- **Hide / Unhide Tasks:** Per-task (and per-subtask) eye toggle to hide tasks you don't track, paired with a **Show Hidden Tasks** header switch.
- **Persistent & Automatic Resets:**
  - Progress, hidden task preferences, collapsed states, and last-reset timestamps are stored in `localStorage`.
  - Automatically resets Daily and Weekly tasks on page load (and via a 60-second background check) whenever a UTC reset boundary passes.
  - Manual **Reset Daily** and **Reset Weekly** buttons with a confirmation prompt.

## Files

- `index.html` — Page structure, timers, controls, and confirmation modal
- `styles.css` — Responsive dark sci-fi styling and custom controls
- `app.js` — Task definitions, `localStorage` persistence, UTC reset logic, and UI rendering
- `README.md` — Project overview and GitHub Pages deployment guide

## Local Preview

Since there is no build step, open `index.html` directly in your browser or serve the folder locally:

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080`.

## Deploying to GitHub Pages

1. Push `index.html`, `styles.css`, `app.js`, and `README.md` to your GitHub repository (e.g. on the `main` branch).
2. In your GitHub repository, go to **Settings** → **Pages**.
3. Under **Build and deployment** → **Source**, select **Deploy from a branch**.
4. Under **Branch**, select `main` (or your default branch) and **`/ (root)`**, then click **Save**.
5. After a minute or two, GitHub Pages will publish your checklist at `https://<your-username>.github.io/<your-repo>/`.
