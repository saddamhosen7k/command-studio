# Story Command Studio — implementation status

## Implemented

- [x] Text-only ChatGPT Command Builder; no in-app AI, image or video generation API.
- [x] Per-scene Command, full story context, previous ending memory and continuity locks.
- [x] Text-only Character Library with persistent REF-ID and bulk import/update.
- [x] Bengali/English Scene/Screen/Part heading splitter.
- [x] ChatGPT response parser for reference assets, image prompt, video/audio prompt and scene memory.
- [x] Scene-specific Fill: only empty fields of the active Scene are filled; existing text and other Scenes remain unchanged.
- [x] Strict 5,000-character video prompt limit and 500-character Scene Memory limit.
- [x] Versioned JSON Backup/Restore, including legacy backup compatibility.
- [x] Owner-only manual single-scene Save and full Project Save/Load through Google Sheets.
- [x] Apps Script writes are locked and long Command fields are chunked below the Google Sheets cell limit.

## Remaining external verification

- [ ] Run lint, TypeScript typecheck, Vitest suite and production build in an environment with dependencies installed.
- [ ] Verify Apps Script authorization, quotas and the actual destination spreadsheet.
- [ ] Configure `GOOGLE_SHEETS_WEBAPP_URL`, `SHEETS_API_SECRET`, `SESSION_SECRET` and `SHEETS_OWNER_PASSWORD` in the Cloudflare server runtime if Cloud Save/Load is needed.
- [ ] Verify the deployed Cloudflare version separately.

## Compatibility

The browser storage key and JSON backup identifier remain unchanged so existing local drafts and backups stay compatible. The first seven columns of the legacy `Scenes` sheet remain intact; full project data continues to use `Projects`, `Screens` and `CommandParts`. No `STORY_PROMPT_API` service binding is required.
