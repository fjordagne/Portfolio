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
- The November 2026 YouTube snapshot showed 102K subscribers, 2,296,298 total channel views, and 1,118 videos. Fjord reported 200K–300K Instagram views per month.
- Upload A and Upload B are separate long-form videos. A supplies the 4.5% impressions CTR; B supplies 251 watch hours and 240 subscribers gained. The 621.1K views and 906 subscribers gained belong to a single Short.
- TikTok publishing and the recent LinkedIn handoff are included as responsibilities. Quantified platform outcomes can be added when comparable data is available.
- The case uses YouTube's privacy-enhanced player for a fixed TrueHacking upload and links to the same video on YouTube. The performance tables are maintained in the portfolio source.
- Recent video cases use titles, covers, and descriptions from the public TrueHacking uploads. Each case lists a metric or moment to review in YouTube Studio.

Keep raw client exports and confidential screenshots outside this repository. Review replacement assets for publication permission and private account or audience details before adding them.

## Creative assets and CV

- `assets/work/` contains the original artwork and smaller WebP previews. The gallery opens the full-resolution originals.
- Manrope and Instrument Serif are hosted locally in `assets/` under their included SIL Open Font Licenses.
- `scripts/scene.js` projects the particle field and artwork planes from 3D coordinates into a Canvas. The camera and scene update with the active chapter, analytics selection, and packaging artwork. Scene playback pauses when the browser tab is hidden and honors the visitor's motion preference.
- `scripts/main.js` connects the chapter navigation, analytics tabs, filmstrip, composition annotations, process steps, and artwork viewer to the page. The written case studies and original artwork links are available before JavaScript is initialized.
- `cv.html` is the updated web CV. Its print stylesheet targets A4. The existing English PDF at `assets/Fjord_Agne_CV_EN.pdf` is a separate downloadable file.
- `qa-ambient.ps1` refers to the previous design and its ambient effects.

## GitHub Pages

The existing GitHub Actions workflow deploys the repository root on pushes to `main`. Both pages retain the beta `noindex, nofollow` meta tag. Review the case wording, source dates, permissions, and current CV PDF before changing that setting.
