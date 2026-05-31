# Chrome Web Store publishing guide

Step-by-step guide to publish **Page Tools** on the [Chrome Web Store](https://chrome.google.com/webstore).

---

## Before you start

You need:

- A Google account
- A **one-time $5 USD** developer registration fee
- Store assets: icon, screenshots, descriptions, privacy policy URL
- A `.zip` of the extension (see [Package the extension](#package-the-extension))

---

## Step 1 — Register as a Chrome Web Store developer

1. Open the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
2. Sign in with your Google account
3. Pay the **$5 one-time registration fee**
4. Accept the developer agreement

---

## Step 2 — Prepare store listing assets

### Required

| Asset | Requirement |
|-------|-------------|
| **Extension package** | `.zip` file (see packaging below) |
| **Name** | Page Tools (or your final name, max 75 chars) |
| **Short description** | Max 132 characters |
| **Detailed description** | Explain features clearly |
| **Category** | e.g. Productivity |
| **Language** | English (or your target language) |
| **Icon** | 128×128 PNG — use `icons/icon128.png` |
| **Screenshots** | At least 1, recommended 3–5 (1280×800 or 640×400) |
| **Privacy policy URL** | Required because the extension uses storage permissions |

### Suggested copy

**Short description (132 chars max):**

```text
Highlight text, save notes, capture screenshots, and organize everything in folders. All data stays on your device.
```

**Detailed description:**

```text
Page Tools helps you collect and organize content while browsing.

Features:
• Highlight text on any page and save it with notes
• Save selected text into custom folders
• Capture screenshots of the visible tab
• Search across all saved items
• Export folders as JSON or Markdown
• Set a default folder per website
• Dark mode and readability mode for easier reading

Your data is stored locally in your browser. Nothing is sent to external servers.

Open the popup to save or capture. Open the library side panel to manage folders, edit items, export, or delete.
```

---

## Step 3 — Host a privacy policy

Chrome requires a **public privacy policy URL** for extensions that handle user data (including local storage).

**GitHub Pages (recommended):** follow **[GITHUB_PAGES_SETUP.md](./GITHUB_PAGES_SETUP.md)** — the `docs/` folder is already prepared.

After publishing, your privacy policy URL will be:

```text
https://YOUR_GITHUB_USERNAME.github.io/page-tools/privacy-policy.html
```

Paste this URL into the **Privacy policy** field in the developer dashboard.

Alternative hosts: Google Sites, Netlify, or your own website — use `store/privacy-policy.html` as the source.

---

## Step 4 — Package the extension

From PowerShell:

```powershell
cd C:\Users\Ritwin\chrome-extension
.\scripts\package-for-store.ps1
```

This creates:

```text
C:\Users\Ritwin\chrome-extension\dist\page-tools-v1.2.0.zip
```

### What to include in the zip

- `manifest.json`
- `background/`, `content/`, `popup/`, `sidepanel/`, `lib/`, `icons/`

### What to exclude

- `.git/`
- `README.md`, `CHROME_STORE_GUIDE.md`
- `store/`, `scripts/`, `dist/`
- `.gitignore`

**Do not** include a private key (`.pem`) in the zip unless you are updating an existing published extension and intentionally packaging for your own records.

---

## Step 5 — Upload to the developer dashboard

1. Go to [Developer Dashboard](https://chrome.google.com/webstore/devconsole)
2. Click **New item**
3. Upload `dist/page-tools-v1.2.0.zip`
4. Wait for upload validation (checks manifest, permissions, etc.)

If validation fails, read the error message — common issues:

- Missing icon paths
- Invalid manifest JSON
- Disallowed permissions

---

## Step 6 — Complete the store listing

Fill in every required field:

### Store listing tab

- **Product name:** Page Tools
- **Summary:** short description (132 chars)
- **Description:** detailed description
- **Category:** Productivity
- **Icon:** upload 128×128 PNG
- **Screenshots:** capture from a real browser session
- **Privacy policy:** your hosted URL

### How to capture good screenshots

See **[store/SCREENSHOT_CAPTIONS.md](./store/SCREENSHOT_CAPTIONS.md)** for ready-made captions and shot-by-shot guidance.

Quick steps:

1. Load the extension unpacked in Chrome
2. Visit a normal website (e.g. Wikipedia)
3. Select text and show the highlight toolbar
4. Open the popup and side panel library
5. Use Windows **Win + Shift + S** or Chrome full-page capture
6. Resize/crop to **1280×800** if needed

---

## Step 7 — Privacy practices form

Google asks how your extension handles data. For Page Tools, typical answers:

| Question | Answer |
|----------|--------|
| Does your extension collect user data? | **No personal data transmitted off-device** |
| Is data stored locally? | **Yes** — highlights, notes, screenshots in Chrome local storage |
| Is data encrypted in transit? | **N/A** — no remote transmission |
| Is data sold? | **No** |
| Purpose | App functionality only |

Be accurate. If you later add sync or analytics, update this form and your privacy policy.

---

## Step 8 — Permission justification

Reviewers may ask why each permission is needed:

| Permission | Justification |
|------------|---------------|
| `activeTab` | Read page title/URL, apply highlights, capture screenshot on user action |
| `storage` | Save folders, notes, and settings locally |
| `unlimitedStorage` | Store screenshots without low quota limits |
| `scripting` | Inject content scripts for highlights and page tools |
| `sidePanel` | Show the library UI in Chrome's side panel |
| `<all_urls>` (content scripts) | Allow highlighting and tools on websites the user visits |

---

## Step 9 — Submit for review

1. Set **Visibility** — Public or Unlisted
2. Choose **regions** (usually all regions)
3. Click **Submit for review**

Review typically takes **1–3 business days**, sometimes longer for first-time developers.

---

## Step 10 — After approval

- Your extension gets a public store URL
- Share the link with users
- Monitor **Reviews** and **Support** in the dashboard

### Updating a published extension

1. Bump `"version"` in `manifest.json` (e.g. `1.2.0` → `1.2.1`)
2. Run `.\scripts\package-for-store.ps1` again
3. In the dashboard, open your item → **Package** → upload new zip
4. Submit updated listing for review

---

## Checklist before submit

- [ ] Version bumped in `manifest.json`
- [ ] Extension tested locally (load unpacked)
- [ ] Privacy policy hosted and URL added
- [ ] Contact email updated in privacy policy
- [ ] Store icon and screenshots ready
- [ ] Zip created without `.git` or dev files
- [ ] Short + detailed descriptions written
- [ ] Permission justifications ready

---

## Optional — branded icon

Replace `icons/icon128.png` (and 16/48) with a polished design before publishing. The current icons are placeholders.

Tools you can use:

- [Figma](https://figma.com)
- [Canva](https://canva.com)
- Any 128×128 PNG exporter

---

## Need help?

- [Chrome Web Store developer documentation](https://developer.chrome.com/docs/webstore)
- [Manifest V3 overview](https://developer.chrome.com/docs/extensions/mv3/intro/)
- [Program policies](https://developer.chrome.com/docs/webstore/program-policies)

Good luck with your publish.
