# School Co-op Companion

The V2 theme works by itself. This optional extension adds a compact shop and member strip above the scrolling chat, real API/generation status, persistent stamps, and a reading-focus toggle.

## Installation

In SillyTavern, open **Extensions → Install extension**, enter `https://github.com/Ze4llaboizeng/my-theme`, and use the separate **Branch or tag name (optional)** field when installing a development branch. The repository root contains the manifest; do not supply a GitHub `/tree/` URL or the `school-coop` subdirectory. Reload when SillyTavern asks.

Import and select the School Co-op V2 theme. The companion appears only when its CSS sets `--coop-theme-active: 1`. In Extensions, the **เพื่อนร้านสหกรณ์** panel provides **เปิดเพื่อนร้านสหกรณ์** and **โหมดอ่านสบาย** switches. The **อ่านสบาย** button on the strip is the same focus setting; **กลับหน้าร้าน** restores the decorated view. Disabling the companion restores the theme's static header.

## What stamps mean

- One native `MESSAGE_SENT` event for a new user message earns one stamp while the theme and companion are enabled. User-message slash commands that emit this same native event also count.
- Loading history, assistant replies, swipes, regenerations, continuations, and edits do not earn stamps. Existing messages are not backfilled. Deleting an already-counted message does not remove its stamp.
- Totals and preferences are saved in the current SillyTavern account's `extensionSettings.schoolCoopV2` through the native `saveSettingsDebounced` API. They survive chat changes and reloads and follow the account's settings, subject to normal server saving.
- A bounded ledger of the latest 2,048 opaque send identifiers prevents repeated event delivery from counting twice. It uses the stable character avatar/group ID, chat ID, original timestamp, and message index; neither message text nor raw chat names are stored in the ledger. This is recent-event replay protection, not a cryptographic audit log. Concurrent tabs use SillyTavern's ordinary settings saving and are not an atomic shared counter.
- The five paw marks show the current row of stamps; the printed total is cumulative. Decorative membership levels start at 0, 10, 30, and 75 stamps. They do not unlock model features or change generation.

## Lifecycle and compatibility

The entry point uses `SillyTavern.getContext()`, with `eventTypes` and legacy `event_types` fallback. It registers once, handles repeated activation safely, and removes event listeners, observers, mounted UI, and focus classes on disable. Preferences and earned totals remain saved.

Status reads `onlineStatus` and native `body[data-generating="true"]`; disconnected and generating labels are not decorative simulations. Observers are restricted to the `data-generating` attribute on `body` and the content of `#custom-style`, so changing theme immediately hides the strip. Chat content is not observed or modified. No model requests, external API calls, prompt injection, chat rewrites, or polling are used. Native account-settings saving still writes to your own SillyTavern server.

The status pulse respects both `prefers-reduced-motion: reduce` and SillyTavern's `body.reduced-motion`. Controls use real buttons/checkboxes and preserve keyboard focus. The strip is inserted before `#chat` inside `#sheld`; it does not replace or rebind native send, stop, editing, or swipe controls.

Current official source was checked on 2026-12-08. The included fixture is provided for runtime validation with the actual extension and a mocked public context. Browser and live SillyTavern validation were not completed for this delivery.

## Validation

Run `node --test school-coop/extension/tests/state.test.mjs` from the repository root. These dependency-free tests cover idempotent counting across saved-state reload, account-state validation, ignored event cases, independent chat/group scopes, bounds, membership milestones, and real status transitions.

API references: [official extension guide](https://docs.sillytavern.app/for-contributors/writing-extensions/), [public context](https://github.com/SillyTavern/SillyTavern/blob/release/public/scripts/st-context.js), [event definitions](https://github.com/SillyTavern/SillyTavern/blob/release/public/scripts/events.js), and [native generation/send state](https://github.com/SillyTavern/SillyTavern/blob/release/public/script.js).
