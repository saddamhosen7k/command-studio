# Story Command Studio — implementation status

## Implemented

- [x] Static, text-only ChatGPT Command Builder; no in-app AI, image-generation or video-generation API.
- [x] Per-scene story, generated command, reference assets, image prompt, video/audio prompt and ending memory.
- [x] Master Visual Lock, Voice Lock, scene continuity and previous-scene ending context.
- [x] Text-only Character Library with persistent REF-ID, character selection and bulk import/update.
- [x] Duplicate and empty Character REF-ID validation (case-insensitive), plus duplicate internal-ID checks during backup restore.
- [x] Bengali/English Scene, Screen and Part heading splitter.
- [x] ChatGPT response parser for REFERENCE_ASSETS, IMAGE_PROMPT, VIDEO_AUDIO_PROMPT and SCENE_MEMORY, including the legacy VIDEO_PROMPT marker.
- [x] APPLY replaces only sections present in the pasted result, asks for confirmation before overwriting existing content, and leaves absent sections unchanged.
- [x] Video/audio prompt hard limit: 5,000 characters. SCENE_MEMORY has no fixed character limit.
- [x] Versioned JSON Backup/Restore (current version 4), with legacy backup compatibility and validation.
- [x] Clear All clears scenes, locks, pasted ChatGPT result, manual-copy content and visible errors.
- [x] Character import reports rejected blocks and reasons; character deletion reports failures.
- [x] GitHub Actions quality checks: tests, TypeScript typecheck, lint and production build.
- [x] GitHub Pages deployment is gated on successful quality checks.

## Current hosting and data behavior

- [x] Hosted as a static single-page app on GitHub Pages.
- [x] Project draft data is stored in the current browser using Local Storage.
- [x] Character profiles are stored locally in IndexedDB.
- [x] JSON Backup/Restore is available for moving or protecting project and Character Library data.
- [ ] Google Sheets synchronization is not connected in the current GitHub Pages edition.
- [ ] Login and password protection are not implemented.
- [ ] Cross-device cloud synchronization is not available until a secure backend is configured.

## Deferred work

1. Configure and verify Google Apps Script + Google Sheets integration, including authorization, secret handling, quotas and actual Save/Load behavior.
2. Decide and implement the account/login protection model before exposing any cloud data operations.
3. Update this document whenever hosting or data-storage behavior changes.

## Compatibility

- The browser project storage key remains `spm-v1` to preserve existing local drafts.
- JSON Backup/Restore retains compatibility with supported legacy backup versions.
- The public repository must not contain private spreadsheet IDs, API secrets or owner passwords.
