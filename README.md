# Command Studio

Story Command Studio is a browser-based workspace for organizing stories into scenes, managing character references and continuity locks, generating ChatGPT commands, and storing generated prompts.

## Hosting and offline use

- Static single-page app; no AI-generation API or server runtime is required.
- GitHub Pages deployment uses the `/command-studio/` base path.
- The production build generates a versioned service worker and precaches the complete app shell and bundled assets.
- After opening the deployed site once while online, let it finish loading and then reload it once. The app can then be launched from the browser's installed-app shortcut while offline.
- In Chrome or Edge, use the browser's Install app option to install Command Studio as a PWA. Installation requires the first visit to happen over HTTPS while online.
- The app's project data is saved in this browser's Local Storage; Character Library profiles are saved in IndexedDB. Both work offline after the app has loaded.
- ChatGPT, Google Sheets synchronization, and other external websites still require an internet connection. Google Sheets sync is not connected in this edition.
- Data is local to the current browser profile and device. Download a JSON backup before clearing browser data, reinstalling the browser, or moving to another device.

## Development

```bash
npm install
npm run dev
```

Build the static offline-ready site:

```bash
npm run build
```

The production output is written to `dist/`. Deploy the complete contents of that directory under the configured `/command-studio/` base path; keep `sw.js` at the site root for the app scope.

## Data safety

Your draft is stored in this browser. Download a JSON backup before clearing browser data or moving to another device. The repository does not contain private spreadsheet IDs, API secrets, or owner passwords.
