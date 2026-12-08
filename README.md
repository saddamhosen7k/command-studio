# Command Studio

Story Command Studio is a browser-based workspace for organizing stories into scenes, managing character references and continuity locks, generating ChatGPT commands, and storing generated prompts.

## Current hosting edition

- Static single-page app for GitHub Pages.
- Browser Local Storage autosave.
- JSON backup and restore, including Character Library profiles.
- No server runtime, API key, or external AI API call is required.
- Google Sheets synchronization is intentionally disabled until its Apps Script backend is safely configured.

## Development

```bash
npm install
npm run dev
```

Build the static site:

```bash
npm run build
```

The production output is written to `dist/`.

## Data safety

Your draft is stored in this browser. Download a JSON backup before clearing browser data or moving to another device. The public repository does not contain the private spreadsheet ID or owner credentials.
