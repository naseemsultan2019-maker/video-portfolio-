# Nash Sultan — video portfolio

Static portfolio for GitHub Pages: [naseemsultan2019-maker.github.io/video-portfolio-](https://naseemsultan2019-maker.github.io/video-portfolio-/). There is no backend and no public edit mode. Visitors all see the same videos, from [`videos.json`](videos.json).

Preview locally with a small server (opening the file directly will not load the video list):

```bash
python3 -m http.server 8765
```

Then open `http://localhost:8765`.

## How to add a video

1. Open `videos.json`.
2. Copy one object inside the `videos` array.
3. Paste it where you want it to appear. Order in the file is order on the page.
4. Fill in the fields and save. Commit and push to `main` so GitHub Pages updates.

```json
{
  "title": "Summer offer reel",
  "description": "One or two sentences on what the piece is.",
  "category": "Product Reels & Ads",
  "tools": ["Higgsfield", "Final Cut Pro"],
  "url": "https://drive.google.com/file/d/FILE_ID/view?usp=sharing",
  "orientation": "vertical",
  "thumbnail": "",
  "showreel": false,
  "placeholder": false
}
```

| Field | What to put |
| --- | --- |
| `title` | Name of the piece. |
| `description` | A short line for the card. |
| `category` | One of the names below, spelled the same way. |
| `tools` | A list of tools, or `[]`. |
| `url` | A Google Drive share link, a YouTube or Vimeo link, or the path of an MP4 in this repository, such as `videos/my-piece.mp4`. |
| `orientation` | `vertical` for 9:16, `horizontal` for 16:9. |
| `thumbnail` | Optional image path, such as `thumbs/my-piece.jpg`, or a full image URL. Leave `""` and the page draws a title card in the category colour. |
| `showreel` | `true` on the one film that the hero's Play showreel button opens. Leave it `true` on only one entry. |
| `placeholder` | `false` for real work. Entries with `true` stay in this file and are not shown on the site. Set this to `false` when the link is real. |

Categories (each has its own colour on the timeline, the filters, and the cards; the colours live at the top of `main.js`):

- `Product Reels & Ads`
- `Brand & Culture Films`
- `Training & Explainers`
- `Trailers & Cinematic`
- `AI Twins & Talking Avatars`
- `Claymation & Stylized`
- `Occasion Films`

A category only shows on the page once it has at least one real piece.

A normal Google Drive share link (`/view` or `?usp=sharing`) is enough. The page turns it into a `/preview` embed. YouTube and Vimeo links play in the same window. An MP4 in the `videos` folder plays there too, in the browser's own player. Other links open in a new tab.

Vertical films keep a 9:16 frame. They are not stretched into a widescreen box.

Contact links live in the `contact` object at the top of `videos.json`. Leave `upwork` or `linkedin` as `""` until you have the real URL. Empty values are not shown.

## What still needs a real value

These stay in `videos.json` and are hidden on the site until you fill them in:

- `contact.upwork` — your Upwork profile URL. The link appears once this is a real URL.
- `contact.linkedin` — your LinkedIn profile URL. The link appears once this is a real URL.
- Seven sample videos whose titles start with `PLACEHOLDER —` (product reels and ads, AI twins, claymation, trailers). They are skipped while `placeholder` is `true`. Replace the title, description, tools, and `url`, then set `placeholder` to `false`. Delete a slot you do not need.

Already filled from the previous site. Change them in `videos.json` if they are out of date, and update the same email in `index.html` (the contact link and the page metadata):

- Email: `naseemsultan2019@gmail.com`
- Phone: `+63 924 113 1580`
- X: [@nashpeppers4](https://x.com/nashpeppers4)

The 12 films that were saved in the old page source are already in `videos.json` (brand reels, training videos, and two occasion films). Orientations were taken from each file's preview frame. `Top From Home – Reel` had no preview frame, so it is marked `vertical` because it is a short-form reel. Change `orientation` if a frame looks wrong.

The old public edit button stored changes only in that browser, under the localStorage key `pgVideoPortfolioDataV2`. Those browser-only edits were not in the repository, so they are not on this page. Paste any missing links into `videos.json`.
