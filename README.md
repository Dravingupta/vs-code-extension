# Project Pitcher (VS Code Extension)

Project Pitcher is a VS Code extension that helps teams quickly craft presentation collateral for a project (poster, slides, pitch, abstract, FAQs) and run live Q&A with an LLM (Gemini or compatible endpoint). Everything runs inside the extension process—no external server required.

## Quick Start

1. Install dependencies  
   `npm run install:all`

2. Build webview bundle and compile extension  
   `npm run build:webview && npm run build:extension`

3. Launch the Extension Development Host  
   - Run `npm run vscode:debug`, or  
   - In VS Code, press `F5` with this folder open.  
   The command palette entry is **Project Pitcher: Open**.

4. Set your Gemini API key  
   - Open Command Palette → `Project Pitcher: Set API Key`  
   - The key is stored securely using VS Code `SecretStorage` and never written to disk.

5. Open the dashboard  
   - Command Palette → `Project Pitcher: Open`

## Features

- Form fields: Project Title, Short Description, optional GitHub URL, Audience (Hackathon/Conference/Interview)
- Generate: Poster, Slides, Pitch, Abstract, FAQs; preview with status/error indicators
- Play pitch via Web Speech API (in the webview)
- Live Q&A modal with copy answer and demo suggestion
- Save/Load projects via VS Code `globalState`
- Export JSON, print-to-PDF (uses `window.print()`)
- Example projects: load via `Project Pitcher: Import Examples`
- Mock mode: set `projectPitcher.mockMode` setting to return canned responses without calling Gemini (useful for demos/offline)

## Security Notes

- API key is stored in VS Code `SecretStorage`; never committed or logged.
- Direct calls from the extension expose the key to the local machine. For production or shared environments, prefer routing through a local/proxy service that adds auth, rate limiting, and monitoring.
- Do **not** embed keys in settings or code. Always use the `Set API Key` command.

## LLM Endpoint (Groq)

- The extension now calls Groq directly from the extension process using the model `llama3.1-70b-versatile`.
- Set your Groq API key via Command Palette → `Project Pitcher: Set API Key` (stored in SecretStorage).
- Mock mode is available (`projectPitcher.mockMode`) to return canned responses without calling Groq.

## Development

- Build webview: `npm run build:webview`
- Build extension: `npm run build:extension`
- Watch mode: `npm run watch`
- Run tests: `npm test --prefix extension`

## Demo Script (short)

1. Open Command Palette → `Project Pitcher: Open`
2. Enter a project title/description (or load examples)
3. Click **Generate Poster**; show poster preview
4. Click **Generate Pitch**; press Play (Web Speech API)
5. Open **Live Q&A** modal; ask a question; copy answer
6. Export JSON or Print to PDF

## Testing without a Real Key

- Toggle `projectPitcher.mockMode` setting (default `false`).  
- In mock mode, the extension returns canned responses and skips network calls—ideal for offline demos.

## Repository Layout

- `extension/` — VS Code extension source
  - `src/extension.ts` — activation, commands, webview wiring
  - `src/gemini.ts` — LLM adapter (Gemini-compatible), caching
  - `src/prompts.ts` — prompt templates
  - `src/types.ts` — shared types
  - `src/utils/hash.ts` — hashing helper
  - `src/webview/` — React + Tailwind webview
  - `test/` — Jest tests (e.g., prompts)
- `.vscode/launch.json` — debug config

## Contributing

Pull requests welcome. Please avoid committing any secrets. Use mock mode for demos and add tests for prompt or helper changes.
# Project Pitcher — VS Code Extension & Gemini Proxy Server

Project Pitcher helps you rapidly prep presentation material for a project: poster copy, six-slide bullets, a 60-second pitch, an abstract, FAQs, and a Live Q&A experience that asks an LLM (Gemini proxy) for contextual answers. The Gemini/OpenAI API key **never lives in the extension**; it is only used by the optional companion Node/Express backend.

## Quick Start

### Prereqs
- Node 18+
- VS Code

### Install deps
```bash
npm install
```
This installs both the extension and the server via the root scripts.

### Run the backend locally
```bash
cp server/.env.example server/.env   # fill GEMINI_KEY + PORT=4000 (default)
npm run start:server
```
The server listens on `http://localhost:4000` (configurable via `PORT`).

### Run the extension (Extension Development Host)
1. In VS Code, open this repo.
2. Set setting `projectPitcher.serverUrl` to `http://localhost:4000`.
3. Run the **Launch Extension** configuration (or `npm run build:extension` then press F5).
4. In the command palette, run `Project Pitcher: Open Dashboard` (`projectPitcher.open`).

### Build scripts
- `npm run build:extension` – builds the webview (React + Tailwind via esbuild) and compiles extension TS.
- `npm run build:server` – compiles the server TS to `dist`.
- `npm run watch` – concurrently watches extension and server.
- `npm run start:server` – runs the TS-node-dev server.

### Testing
Example Jest test for a server utility:
```bash
cd server
npm test
```

## Repository Layout
- `extension/` – VS Code extension (TypeScript) with webview React UI.
- `server/` – Express backend proxy to Gemini (TypeScript).
- `examples/` – sample projects preloaded into extension storage on first run.
- `demoScript.md` – short demo flow for judges.

## Security Model
- Your Gemini key is only read by the backend (`process.env.GEMINI_KEY`) and never shipped to the extension/webview.
- The extension calls a configurable backend URL (`projectPitcher.serverUrl`). If unset, the UI shows setup instructions.
- Keep keys off client machines; if you must test without a key, the server falls back to safe stub content.

## How Prompts Work
Prompt templates live in `server/lib/prompts.ts`:
- `posterSlidesPrompt` – asks for poster + 6 slide bullets JSON.
- `pitchPrompt` – 60-second plain-text pitch.
- `faqPrompt` – 10 judge Q&A items as JSON with difficulty levels.
- `liveQAPrompt` – contextual answer + one-line demo suggestion.

**Safety**: LLM outputs are unverified. The UI shows a reminder: “Answers are generated by an LLM — verify critical claims.”

## Local Dev Notes
- Rebuild the webview after UI changes: `cd extension && npm run build:webview`.
- Tailwind CSS is compiled via `tailwindcss` CLI; JS via `esbuild`.
- Saved projects are stored in `vscode.Memento` (global state). Two starter projects are loaded on first run from `extension/examples/sample-projects.json`.
- Export uses `window.print()` (save as PDF) or JSON download from the webview.

## Publishing (manual)
1. `npm run build:extension`
2. From `extension/`, `npm run package` (uses `vsce`, optional).
3. Upload the produced `.vsix` to your VS Code marketplace account.

## Demo Script (short)
See `demoScript.md` for a 60–90s judge walkthrough.

## Troubleshooting
- “Backend not configured” in UI: set `projectPitcher.serverUrl` to your server URL and restart the dashboard.
- 401/403 from Gemini: ensure `GEMINI_KEY` is set and valid.
- Styling missing: rerun `npm run build:webview`.



thanks for reading


