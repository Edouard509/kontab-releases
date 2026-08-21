# Task: Publish Kontab to GitHub with automatic multi-platform releases + a download website

You (Claude Code, running locally with GitHub access) are picking up a finished Electron app called **Kontab** — a bookkeeping/invoicing desktop app. Everything is already built and tested; your job is purely DevOps: get it onto GitHub so it builds installers automatically and serves a public download page. Do not modify the application source code.

Work through these steps in order. Stop and tell the user if any step fails — don't guess past an error.

## 1. Create the GitHub repository

If this folder isn't already a git repo:

```bash
git init
git add -A
git commit -m "Initial commit: Kontab v1.0.0"
```

Create a **public** repo (must be public for GitHub Pages + release downloads to work without auth) and push:

```bash
gh repo create kontab-releases --public --source=. --remote=origin --push
```

(If the user wants a different repo name, use that instead — just keep it consistent with step 2-3 below.)

## 2. Fill in the real owner/repo in the download page

The landing page (`docs/index.html`) has placeholder `__OWNER__` and `__REPO__` strings in every download link. Replace them with the actual GitHub username and repo name you just used:

```bash
OWNER=$(gh repo view --json owner -q .owner.login)
REPO=$(gh repo view --json name -q .name)
sed -i "s/__OWNER__/$OWNER/g; s/__REPO__/$REPO/g" docs/index.html
git add docs/index.html
git commit -m "Fill in repo links on download page"
git push
```

(On macOS, `sed -i` needs a backup suffix: `sed -i '' "s/__OWNER__/$OWNER/g; s/__REPO__/$REPO/g" docs/index.html` — check `uname` first if unsure.)

## 3. Enable GitHub Pages, serving from /docs on main

```bash
gh api -X POST "repos/$OWNER/$REPO/pages" -f "source[branch]=main" -f "source[path]=/docs" 2>&1 || true
```

If that API call fails (some gh versions/permissions), do it manually instead: open the repo on github.com → **Settings → Pages** → under "Build and deployment" set Source = "Deploy from a branch", Branch = `main`, folder = `/docs` → Save.

The site will be live at `https://$OWNER.github.io/$REPO/` within a minute or two.

## 4. Tag and push to trigger the automated build

There's already a GitHub Actions workflow at `.github/workflows/release.yml` that builds native installers on Windows, macOS, and Linux runners and attaches them to a GitHub Release whenever a tag starting with `v` is pushed. Trigger it:

```bash
git tag v1.0.0
git push origin v1.0.0
```

## 5. Watch the build and verify

```bash
gh run watch
```

This takes roughly 5-10 minutes (three platforms building in parallel). When it's done, verify:

```bash
gh release view v1.0.0
```

You should see exactly these four assets attached:
- `Kontab-Setup-win-x64.exe`
- `Kontab-mac-x64.zip`
- `Kontab-mac-arm64.zip`
- `Kontab-linux-x86_64.AppImage`

If a job failed, run `gh run view --log-failed` to see why and report it back rather than trying to silently patch around it.

## 6. Confirm the download page works

Fetch `https://$OWNER.github.io/$REPO/` and check that:
- The page loads and shows the Kontab landing page (Creole headline "Kontabilite ak fakti pou biznis ou")
- The primary download button and the four platform cards point to `github.com/$OWNER/$REPO/releases/latest/download/...` URLs (not `__OWNER__`/`__REPO__` placeholders)

## 7. Report back to the user

Give them:
- The website URL: `https://$OWNER.github.io/$REPO/`
- The repo URL: `https://github.com/$OWNER/$REPO`
- Confirmation that all 4 installers are live and downloadable

## Notes for future releases

To ship a new version later: bump `"version"` in `package.json`, commit, tag with the new version (e.g. `git tag v1.1.0 && git push origin v1.1.0`), and the same workflow rebuilds and republishes automatically. The download page's links never need to change — they always point at "latest release," and the artifact filenames are fixed (no version number in them) by design.

## What NOT to do

- Don't hand-edit files under `src/` — that's the application itself, already built and tested.
- Don't try to build the installers locally and upload them manually — the whole point of the GitHub Actions workflow is that Windows/macOS/Linux binaries need to be built on their native OS, which your local machine can't do for all three at once. Let the CI do it.
- Don't make the repo private — release asset downloads and GitHub Pages both need it public (or the user needs GitHub Pro/Team for private Pages, which is unnecessary complexity here).
