# VILE 1.0.0 · User guide

[Русский](guide.md) · **English** · [日本語](guide.ja.md)　/　[README](../README.en.md)

## Get started

VILE runs on Windows 10 and 11 x64. Download [VILE-Setup-1.0.0.exe](https://github.com/spookytake/VILE/releases/download/v1.0.0/VILE-Setup-1.0.0.exe) from [GitHub Releases](https://github.com/spookytake/VILE/releases/tag/v1.0.0). The installer is unsigned.

On first launch, choose your language, theme, and shift length. You can change them later in **Settings**.

Press **Ctrl+K**, type part of a section name, and press **Enter** to open it. **Esc** closes the search or exits focus mode.

## Run and inspect a site

### Projects

Save a URL or select a local folder. For JavaScript projects, VILE looks for a `dev` or `start` script in `package.json`. Install the project’s dependencies separately and make sure its package manager is on your `PATH`. Only run code from trusted folders.

When the server prints a local URL with a port number, select that address to open the preview.

### Responsive

Enter a URL and set the viewport dimensions. Enable **Scroll** to synchronize scrolling across the three previews. Click a device icon to view that device alone. Click it again to return to all three.

**PNG** saves the visible viewports at their configured sizes. The previews use Chromium, so check Safari-specific behavior and touch interactions on real devices.

### Inspector

1. Load a reference image into **A**.
2. Load a screenshot into **B**, or enter the page URL, set the viewport dimensions, and click **Capture B**. VILE captures the visible portion of the page.
3. Choose **Split**, **Overlay**, or **Difference**. If the images have different dimensions, VILE aligns their top-left corners without stretching them.
4. Adjust **RGB threshold** to ignore small color differences. A pixel is highlighted if the difference in any RGB channel exceeds the threshold.
5. Click **PNG** to save the difference map.

### Audit

**Run audit** checks one page at the three viewport sizes configured in **Responsive**. The 12 checks flag potential issues for you to review. VILE does not crawl external links.

To request a second opinion, choose **AI audit**. Review and edit the report before sending it to Groq. Enable **Include three screenshots** only if you want to send the images too.

## Manage files and reusable material

### Assets

Drag files into the window or click **Add files**. The limits are 32 MB per file and 128 MB per batch. **Export all** creates copies and preserves your originals.

- For images, select an output format and adjust the available quality and width controls.
- For fonts, VILE exports CSS. Place the original font files alongside the CSS file so the generated URLs work.
- **Favicon × 6** exports six PNG sizes.

### Vault

Save text or code, assign tags, and search by title, tags, or content. **Prompt builder** combines the task, stack, constraints, and verification steps into an editable prompt. Sending it to ECHO is optional.

Use the export button to back up entries as JSON. Import skips exact duplicates.

## Track your work

In **Tasks**, click the play button beside a task. Switching tasks assigns subsequent time to the new task. **The timer keeps counting after VILE closes.** Pause it or select **Finish shift** in **Tracker** to stop it.

- The entire shift counts toward the local calendar date on which it ends. The clock in the main window’s footer shows Moscow time.
- Open **Mini VILE** from **Tracker** to keep the timer above other windows.
- Choose **Daily report** to edit the summary, copy it, or save it as a TXT file.

## Use AI tools

### ECHO AI

Enter your Groq API key in **Settings → ECHO / Groq**. Press **Enter** to send a message or **Shift+Enter** to insert a line break. A request includes up to 19 recent messages. Model access and usage limits depend on your provider account.

### AI Hub

Select the project folder. Install Codex CLI, Claude Code, Cursor, and Git separately as needed. An agent may ask you to sign in on first launch.

**Context** previews the project’s top-level files and directories. VILE filters names that commonly indicate secrets, but sensitive information can still appear. Review the draft, choose **Copy brief**, and paste it into the intended agent session.

To save a Git checkpoint, select the repository root and click **Checkpoint**. The repository must already have an initial commit. Checkpoints live under `refs/vile` and include tracked files only. Save untracked files separately. **Diff** compares the working tree with the selected checkpoint without restoring files.

Closing VILE stops its terminal sessions and the development servers it manages.

## Local data and privacy

A standard installation stores its database at `%APPDATA%\VILE\studio.db`. Versions using the same profile share this database. A preview launched with a separate `--user-data-dir` has a separate profile. The installer does not migrate preview data automatically.

Settings and ECHO history are unencrypted in SQLite. Electron’s `safeStorage` protects the Groq key for the current Windows user. Keep the database private. Obtain permission before sending client material to external services.

Save anything you need before quitting. Temporary drafts, audit results, the conversion queue, Inspector images, and terminal tabs are discarded when the app closes.

## Build and test

Install Node.js 24 and npm. Open PowerShell in the extracted source folder and run these commands in order.

~~~powershell
npm ci
npm start
~~~

Run `npm run dist` to build the installer in `dist`. The build uses the local Electron package installed by npm and downloads build tools as needed. It targets Windows x64 using prebuilt Sharp and node-pty binaries.

After building, run `./verify.ps1` in PowerShell. Tests open separate windows with temporary profiles in sibling folders. The Git and CLI checks require the corresponding commands on your `PATH`. Tests simulate Groq responses.

For a quick layout check across all sections and languages, run `npm run build` followed by `node release.cjs`.
