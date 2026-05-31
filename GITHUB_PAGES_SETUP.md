# GitHub Pages setup

Host the Page Tools landing page and privacy policy for the Chrome Web Store listing.

## What is included

The `docs/` folder contains:

| File | URL after publish |
|------|-------------------|
| `docs/index.html` | `https://YOUR_USERNAME.github.io/page-tools/` |
| `docs/privacy-policy.html` | `https://YOUR_USERNAME.github.io/page-tools/privacy-policy.html` |

Use the **privacy policy URL** in the Chrome Web Store dashboard.

---

## Step 1 — Create a GitHub repository

1. Sign in at [github.com](https://github.com)
2. Click **New repository**
3. Settings:
   - **Name:** `page-tools` (or any name — update URLs below if different)
   - **Public**
   - Do **not** add README, .gitignore, or license (we already have files locally)
4. Click **Create repository**

---

## Step 2 — Push this project to GitHub

Open PowerShell in the extension folder and run:

```powershell
cd C:\Users\Ritwin\chrome-extension

git add .
git commit -m "Initial commit: Page Tools extension with GitHub Pages docs"

git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/page-tools.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username (e.g. `Ramnath` → your actual GitHub handle).

If Git asks for credentials, sign in with a [Personal Access Token](https://github.com/settings/tokens) (classic, `repo` scope) instead of a password.

---

## Step 3 — Enable GitHub Pages

1. Open your repo on GitHub → **Settings** → **Pages**
2. Under **Build and deployment**:
   - **Source:** Deploy from a branch
   - **Branch:** `main`
   - **Folder:** `/docs`
3. Click **Save**
4. Wait 1–3 minutes for the site to build

Your site will be live at:

```text
https://YOUR_USERNAME.github.io/page-tools/
```

Privacy policy (paste this in Chrome Web Store):

```text
https://YOUR_USERNAME.github.io/page-tools/privacy-policy.html
```

---

## Step 4 — Verify

1. Open the privacy policy URL in a browser — confirm it loads
2. Check that the contact email shows **ramnath25@gmail.com**
3. Paste the privacy policy URL into the Chrome Web Store listing

---

## Updating the site later

After editing files in `docs/`:

```powershell
cd C:\Users\Ritwin\chrome-extension
git add docs/
git commit -m "Update GitHub Pages content"
git push
```

GitHub Pages redeploys automatically within a few minutes.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| 404 on Pages URL | Confirm **Pages** source is `main` + `/docs` |
| Icon missing on landing page | Ensure `docs/icon128.png` exists and was pushed |
| Wrong privacy URL | Must be the full `.../privacy-policy.html` path |
| Repo name differs | URL becomes `https://USERNAME.github.io/REPO_NAME/` |

---

## Optional — custom domain

In **Settings → Pages → Custom domain**, you can add a domain like `pagetools.example.com` and configure DNS with your registrar.

For the Chrome Web Store, the free `github.io` URL is perfectly fine.
