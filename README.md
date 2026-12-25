# Fjord Agne — YouTube Data Analyst portfolio

An English-language portfolio and printable web CV built with HTML, CSS, and vanilla JavaScript. The site is hosted under `/Portfolio/` on GitHub Pages, so links to local pages and assets are relative.

## Preview locally

From the repository root, run:

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173/ for the portfolio and http://127.0.0.1:4173/cv.html for the CV. There is no install or build step.

## Portfolio evidence

- TrueHacking and `@alcyjones` refer to the same client. Fjord joined in January 2025 when the YouTube channel had about 2K subscribers and Instagram received about 4K views per month.
- The [December 25, 2026 channel snapshot](https://socialblade.com/youtube/handle/alcyjones) showed 103K subscribers, 2,367,657 lifetime views and 1,148 videos. Fjord reported 200K–300K monthly Instagram views.
- The YouTube Studio export covers January 1 through December 31, 2025. Use the channel total row for annual figures. The individual video table stops at 500 results. The daily totals measure engaged views. January through June accounted for 173,841 and July through December for 294,933, matching the annual total of 468,774.
- The 2025 news upload earned 11.74% CTR on 35,713 impressions, 3.5 times the channel CTR of 3.37% after rounding. A separate live stream accounted for 1,406 watch hours. The Short with 621.1K views and 906 subscribers is a separate Studio case with its own reporting window. The proposed opening test is an example of the review process.
- TikTok publishing and the recent LinkedIn handoff are included as responsibilities. Quantified platform outcomes can be added when comparable data is available.
- The video feature opens with “A videochamada que custou $25 milhões”. Viewers can switch to “O que são Metadados?”. Each cover links to YouTube and loads the privacy-enhanced player on request. Editorial notes are distinct from the historical results below.

Keep raw client exports and confidential screenshots outside this repository. Review replacement assets for publication permission and private account or audience details before adding them.

## Creative assets and CV

- `assets/work/` contains the original artwork and smaller WebP previews. The gallery opens the full-resolution originals.
- Manrope and Instrument Serif are hosted locally in `assets/` under their included SIL Open Font Licenses.
- `scripts/scene.js` projects the particle field and artwork planes from 3D coordinates into a Canvas. The camera and scene update with the active chapter, analytics selection, and packaging artwork. Scene playback pauses when the browser tab is hidden and honors the visitor's motion preference.
- `scripts/main.js` connects the chapter navigation, analytics tabs, filmstrip, composition annotations, process steps, and artwork viewer to the page. The written case studies and original artwork links are available before JavaScript is initialized.
- `cv.html` is the web CV. The English PDF at `assets/Fjord_Agne_CV_EN.pdf` preserves the original one-page resume layout. Its historical channel figures come from the original reporting period. Update both download links after replacing the PDF.
- `qa-ambient.ps1` refers to the previous design and its ambient effects.

## GitHub Pages

The existing GitHub Actions workflow deploys the repository root on pushes to `main`. Both pages retain the beta `noindex, nofollow` meta tag. Review the case wording, source dates, permissions, and current CV PDF before changing that setting.
