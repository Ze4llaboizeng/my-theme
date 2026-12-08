# School Co-op V2 preview

Open `index.html` through a local HTTP server, for example from the repository root:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/school-coop/preview/`.

For a single offline file, open `School-Coop-V2-Preview.html` directly. Rebuild it after theme or preview changes with `node school-coop/preview/build-preview.mjs` (run the theme build first). It contains the same fixture, actual portable stylesheet, image/font bytes and companion code; nothing is loaded from the network.

This is a local **DOM fixture**, not a running SillyTavern installation. It contains a fictional Thai conversation, a small host layout scaffold, the actual generated theme stylesheet, and the actual optional companion extension running against an in-memory context. It sends no prompts or model requests and does not change a real chat or account. All image and font files are loaded locally from this repository.

The message, reasoning, toolbar, composer and action-container structure follows the official [SillyTavern release index](https://github.com/SillyTavern/SillyTavern/blob/release/public/index.html), checked on 2026-12-08. Native `.displayNone`, `[hidden]`, inline stop-button visibility and message editing conventions are preserved. `fixture.css` is a deliberately small host scaffold; it is not the full SillyTavern CSS cascade, so this preview cannot prove compatibility with every installed extension or host version.

The outer page has full-width, 390px and 320px viewport choices, connected/generating/offline states, reading focus, and a rich-text stress message. The native-looking composer appends a user test message and exercises the companion's real `MESSAGE_SENT` handler. It never generates an AI reply.

Browser checks target `surface.html` directly so their viewport measurements exclude the outer preview controls. They cover overflow, native hidden controls, expanded actions, editing, readable Thai text, code/table containment, connection/generation states and keyboard focus.

```bash
python3 school-coop/tests/browser-smoke.py
```

Requires Python Playwright and Chromium. Install with `python3 -m playwright install chromium`, or set `COOP_CHROMIUM` to an existing Chromium executable. If no executable is supplied, the script uses Playwright's installed Chromium. Screenshots and the test report are written outside the repository by default; set `COOP_BROWSER_OUTPUT` to choose another output directory.

## Verification status for this delivery

The theme build/check and 13 Node tests passed. The preview controller and bundled companion JavaScript passed syntax checks. The single-file preview was inspected programmatically to confirm that its font, images, styles and module code are embedded; it has no external resource requests.

The browser smoke suite is supplied, but **browser layout checks and screenshots were not completed in this workspace**: the Chromium executable was unavailable, the official browser download was blocked by network policy, and the available Browser surface rejected `data:` navigation. The preview is a reviewable deliverable, not evidence that a live SillyTavern session was tested. Open the offline HTML in a normal browser, or run the smoke suite on a machine with Chromium installed.
