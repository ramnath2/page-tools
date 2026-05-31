# Page Tools — Chrome Extension

A Manifest V3 Chrome extension for reading and collecting content from the web.

## Features

- **Text highlighter** — select text, highlight it, and save with an optional note
- **Save selected text** — store quotes in folders
- **Screenshot capture** — save a PNG of the visible tab
- **Folder library** — create, rename, edit items, and delete folders
- **Search** — find saved items across all folders
- **Export** — download a folder as JSON (full backup) or Markdown (readable notes)
- **Per-site default folder** — pin a folder for each website
- **Dark mode & readability mode** — quick display tweaks

## Load in Chrome (development)

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this folder
5. Reload tabs after extension updates

## Publish to Chrome Web Store

See **[CHROME_STORE_GUIDE.md](./CHROME_STORE_GUIDE.md)** for the full publishing guide and **[GITHUB_PAGES_SETUP.md](./GITHUB_PAGES_SETUP.md)** to host the privacy policy.

Screenshot captions: **[store/SCREENSHOT_CAPTIONS.md](./store/SCREENSHOT_CAPTIONS.md)**

Quick steps:

1. Register at the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) ($5 one-time)
2. Host `store/privacy-policy.html` and update the contact email
3. Create the upload zip:

```powershell
.\scripts\package-for-store.ps1
```

4. Upload `dist/page-tools-v1.2.0.zip` in the dashboard
5. Add icon, screenshots, descriptions, and privacy policy URL
6. Submit for review

## Project structure

```text
chrome-extension/
├── manifest.json
├── background/service-worker.js
├── lib/storage.js
├── lib/export.js
├── content/
├── popup/
├── sidepanel/
├── icons/
├── store/privacy-policy.html
├── scripts/package-for-store.ps1
└── CHROME_STORE_GUIDE.md
```

## Notes

- Tools do not run on restricted pages (`chrome://`, Chrome Web Store, etc.)
- Screenshots are stored locally and can use significant disk space
- Use **Export JSON** for full backups including screenshot image data
