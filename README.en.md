<div align="center">
  <img src="mark.png" width="104" alt="VILE chrome emblem">
  <h1>VILE</h1>
  <p>A desktop workspace for web development on Windows</p>
  <p><a href="README.md">Русский</a> · <strong>English</strong> · <a href="README.ja.md">日本語</a></p>
  <p><a href="https://github.com/spookytake/VILE/releases/latest">Download for Windows x64</a> · <a href="docs/guide.en.md">User guide</a> · <a href="#run-from-source">Run from source</a></p>
</div>

![VILE home screen in the Violet theme](docs/home.png)

Run a local site, preview it at three widths, and compare it with a design mockup. VILE lets you turn the differences into a task for a coding agent, then use your time log to write a daily report.

The interface supports Russian, English, and Japanese. Choose between Violet and [Crimson](docs/crimson.png).

## Try it in a minute

1. Download [VILE 1.0.0 for Windows x64](https://github.com/spookytake/VILE/releases/download/v1.0.0/VILE-Setup-1.0.0.exe). The installer is unsigned. The [release notes](https://github.com/spookytake/VILE/releases/tag/v1.0.0) include its SHA-256 checksum.
2. Open **Responsive** and select **ORBIT / DEMO**. Scroll in one viewport and watch the other two follow.
3. Open the same demo in **Inspector** and select **Difference**. Pink pixels show where the two versions differ.

The demo runs locally without an account, API key, or server.

## Tools

| Section | What you can do |
| --- | --- |
| Projects | Start development servers, read logs, and preview local sites |
| Responsive | Sync scrolling across three Chromium viewports and export PNGs |
| Inspector | Compare a reference with a screenshot using a slider, overlay, or pixel difference map |
| Audit | Run 12 page checks, export a report, and optionally ask ECHO to review it |
| Assets | Batch-compress images, convert to WebP or AVIF, optimize SVGs, extract colors, and generate font CSS |
| Vault | Organize prompts, snippets, instructions, and notes with tags |
| Tasks and Tracker | Track time by task, keep Mini VILE on top, and prepare daily reports |
| ECHO | Chat through Groq, read Markdown responses, and copy code blocks |
| AI Hub | Run Codex CLI and Claude Code in terminal tabs, launch Cursor, and create local Git checkpoints |

| Responsive preview | Pixel difference map |
| --- | --- |
| ![Responsive](docs/responsive.png) | ![Inspector](docs/difference.png) |
| **Assets** | **Audit** |
| ![Image compression](docs/assets.png) | ![Page audit](docs/audit.png) |

## Run from source

You’ll need Windows x64, Node.js 24, npm, and Git.

~~~powershell
git clone https://github.com/spookytake/VILE.git
cd VILE
npm ci
npm start
~~~

Run `npm run dist` to create the installer in `dist`. After the build, run `./verify.ps1` in PowerShell to test the packaged app. The integration checks require separate installations of Git, Codex CLI, and Claude Code.

## Data and limitations

- VILE stores settings and chat history locally in SQLite. Electron’s `safeStorage` encrypts your Groq key. Chat messages remain in plain text.
- ECHO sends your text and selected images to Groq. External CLI tools have their own data policies.
- Only run scripts from trusted folders. Git checkpoints include tracked files. Back up new, untracked files separately.
- Previews use Chromium. Test on real devices to check Safari behavior and touch interactions.

## Built with

Electron · React · TypeScript · Three.js · SQLite · Sharp · SVGO · xterm.js · node-pty

See [third-party](third-party/) for third-party license notices. The project has not yet selected a license for VILE’s original code.
