#!/usr/bin/env python3
"""Smoke-test the generated theme against a local native-DOM fixture.

Requires Python Playwright and Chromium. This does not connect to a real
SillyTavern account, change user data, or issue model/API requests.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = Path(os.environ.get("COOP_BROWSER_OUTPUT", str(ROOT.parent / "research" / "preview")))
CHROMIUM = os.environ.get("COOP_CHROMIUM")


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_bounds(page, label):
    errors = page.evaluate("""() => {
        const errors=[];
        const width=innerWidth;
        if(document.documentElement.scrollWidth>width+1) errors.push('page overflow');
        for(const selector of ['#sheld','#top-settings-holder','#send_textarea','#coop-companion',
            '#chat .mes:not(.smallSysMes) .mes_block','#chat .mes_text',
            '#chat .extraMesButtons.visible > div','#chat .mes_edit_buttons > div']) {
            for(const element of document.querySelectorAll(selector)) {
                if(!element.checkVisibility()) continue;
                const rect=element.getBoundingClientRect();
                if(rect.left < -1 || rect.right > width+1) errors.push(selector+' horizontal bounds '+rect.left+'..'+rect.right);
            }
        }
        return errors;
    }""")
    assert not errors, f"{label}: {errors}"


def assert_hidden(page, selector):
    for node in page.locator(selector).all():
        assert not node.is_visible(), f"Native hidden element became visible: {selector}"


def run():
    if not (ROOT / "school-coop/theme.css").exists():
        raise SystemExit("Build the theme first: node school-coop/build.mjs")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    if not Path(os.environ.get("TMPDIR", "/tmp")).is_dir():
        os.environ["TMPDIR"] = str(OUTPUT)
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/school-coop/preview/surface.html"
    results = []
    try:
        with sync_playwright() as playwright:
            launch_options = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage"]}
            if CHROMIUM:
                launch_options["executable_path"] = CHROMIUM
            browser = playwright.chromium.launch(**launch_options)
            for width, height in [(1440, 1000), (390, 844), (320, 740)]:
                page = browser.new_page(viewport={"width": width, "height": height},
                    device_scale_factor=1, reduced_motion="reduce")
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
                page.goto(url, wait_until="networkidle")
                page.wait_for_function("document.documentElement.dataset.previewReady === 'true'")
                page.evaluate("document.fonts.ready")
                page.locator("#coop-companion").wait_for(state="visible")
                check_bounds(page, f"{width}: idle")
                assert_hidden(page, ".mes_edit_buttons,.mes_prompt,#mes_stop,#mes_continue,#mes_impersonate,#file_form_input,.mes [hidden]")
                assert page.locator("#send_but").is_visible(), "Send control should be visible in idle fixture"
                font_size = page.locator('.mes[is_system="false"] .mes_text').first.evaluate("el=>parseFloat(getComputedStyle(el).fontSize)")
                assert font_size >= 16, f"Thai message font too small: {font_size}px"
                image_failures = page.locator('.avatar img').evaluate_all("nodes=>nodes.filter(n=>!n.complete || !n.naturalWidth).length")
                assert image_failures == 0, "Preview avatar asset failed to load"
                page.screenshot(path=str(OUTPUT / f"school-coop-v2-{width}.png"))

                # Respect the native lifecycle: no forced display on stop/send.
                page.evaluate("previewAPI.setStatus('generating')")
                page.wait_for_function("document.querySelector('#coop-companion').dataset.state === 'working'")
                assert_hidden(page, "#send_but")
                assert page.locator("#mes_stop").is_visible(), "Stop control should be visible during generation"
                motion = page.locator(".coop-shop-status").evaluate("el=>getComputedStyle(el,'::before').animationName")
                assert motion == "none", f"Reduced motion ignored: {motion}"
                check_bounds(page, f"{width}: generating")
                page.evaluate("previewAPI.setStatus('offline')")
                page.wait_for_function("document.querySelector('#coop-companion').dataset.state === 'offline'")
                assert_hidden(page, "#mes_stop,#send_but")
                page.evaluate("previewAPI.setStatus('idle')")

                # The real companion handles focus and duplicate MESSAGE_SENT events.
                page.locator("#coop-focus-toggle").click()
                assert page.locator('body').evaluate("el=>el.classList.contains('coop-focus')")
                check_bounds(page, f"{width}: focus")
                page.locator("#coop-focus-toggle").click()
                page.locator("#send_textarea").fill("สมุดเล่มนี้ ขอเก็บไว้เขียนเรื่องดี ๆ ค่ะ 🌿")
                page.locator("#send_but").click()
                page.wait_for_function("document.querySelector('#coop-member-total').textContent.includes('1')")
                page.evaluate("previewAPI.eventSource.emit(previewAPI.eventTypes.MESSAGE_SENT, previewAPI.context.chat.length-1)")
                assert page.locator("#coop-member-total").inner_text().startswith("1"), "Duplicate event awarded another stamp"

                # Test expanded native actions and editing at the smallest width.
                first = page.locator('.mes[is_system="false"]').first
                first.locator('.extraMesButtonsHint').click()
                assert first.locator('.extraMesButtons').is_visible()
                check_bounds(page, f"{width}: expanded actions")
                first.locator('.mes_edit').click()
                assert first.locator('.edit_textarea').is_visible()
                assert first.locator('.mes_edit_buttons').is_visible()
                assert_hidden(page, '.mes[mesid="1"] .mes_text')
                check_bounds(page, f"{width}: editing")
                first.locator('.edit_textarea').fill('ทดสอบแก้ไขข้อความภาษาไทย แบบที่มีสระและวรรณยุกต์ครบถ้วน')
                first.locator('.mes_edit_done').click()
                assert 'ทดสอบแก้ไข' in first.locator('.mes_text').inner_text()
                assert_hidden(page, '.mes[mesid="1"] .mes_edit_buttons')

                # Rich text must stay within the paper while pre can scroll locally.
                page.evaluate("previewAPI.setStress(true)")
                stress = page.locator('.fixture-stress').last
                stress.locator('summary').click()
                check_bounds(page, f"{width}: rich text")
                code = stress.locator('pre').evaluate("el=>({client:el.clientWidth,scroll:el.scrollWidth,overflow:getComputedStyle(el).overflowX})")
                if width < 500:
                    assert code['scroll'] > code['client'], "Long code sample should scroll locally on mobile"
                    assert code['overflow'] in ['auto', 'scroll'], f"Code is clipped instead of scrollable: {code}"
                assert_hidden(page, '.fixture-stress [hidden]')
                page.screenshot(path=str(OUTPUT / f"school-coop-v2-stress-{width}.png"))

                # Native-style fields keep readonly/disabled semantics, keyboard focus.
                page.locator('#options_button').click()
                assert page.locator('#fixture-readonly').get_attribute('readonly') is not None
                assert page.locator('#fixture-disabled').is_disabled()
                page.locator('#fixture-readonly').focus()
                outline = page.locator('#fixture-readonly').evaluate("el=>({style:getComputedStyle(el).outlineStyle,width:parseFloat(getComputedStyle(el).outlineWidth)})")
                assert outline['style'] != 'none' and outline['width'] >= 2, f"Keyboard focus is not visible: {outline}"
                check_bounds(page, f"{width}: settings")
                page.locator('#close-settings').click()

                # Native avatar/metadata preferences and enlarged text are concrete
                # risks for the mobile full-width text treatment.
                page.evaluate("document.body.classList.add('hideChatAvatars','no-timer','no-tokenCount','no-mesIDDisplay')")
                assert_hidden(page, '.mesAvatarWrapper .avatar,.mes_timer,.tokenCounterDisplay,.mesIDDisplay')
                check_bounds(page, f"{width}: hidden avatars")
                page.evaluate("document.body.classList.remove('hideChatAvatars','no-timer','no-tokenCount','no-mesIDDisplay');document.documentElement.style.setProperty('--fontScale','1.25')")
                check_bounds(page, f"{width}: enlarged text")
                page.evaluate("document.documentElement.style.removeProperty('--fontScale')")

                # Exercise the actual companion module lifecycle, not a second
                # implementation of it inside this test.
                page.evaluate("previewAPI.companion.onActivate();previewAPI.companion.onActivate()")
                page.evaluate("previewAPI.eventSource.emit(previewAPI.eventTypes.MESSAGE_SENT,4)")
                assert page.locator('#coop-member-total').inner_text().startswith('1')
                page.evaluate("previewAPI.companion.onDisable()")
                assert page.locator('#coop-companion').count() == 0
                assert not page.locator('body').evaluate("el=>el.classList.contains('coop-focus')")
                page.evaluate("previewAPI.companion.onEnable()")
                page.locator('#coop-companion').wait_for(state='visible')
                assert page.locator('#coop-member-total').inner_text().startswith('1')
                page.evaluate("document.documentElement.style.setProperty('--coop-theme-active','0');previewAPI.eventSource.emit(previewAPI.eventTypes.SETTINGS_UPDATED)")
                page.locator('#coop-companion').wait_for(state='hidden')
                assert not page.locator('body').evaluate("el=>el.classList.contains('coop-focus')")
                page.evaluate("document.documentElement.style.removeProperty('--coop-theme-active');previewAPI.eventSource.emit(previewAPI.eventTypes.SETTINGS_UPDATED)")
                page.locator('#coop-companion').wait_for(state='visible')
                assert not errors, f"Browser errors at {width}px: {errors}"
                results.append({"viewport": f"{width}x{height}", "passed": True,
                    "message_font_px": font_size, "checks": ["bounds", "native-hidden-controls", "generating", "offline", "reduced-motion", "focus", "stamp-deduplication", "expanded-actions", "editing", "rich-text", "readonly-disabled", "keyboard-focus", "hidden-avatars", "enlarged-text", "companion-lifecycle", "theme-deactivation"]})
                page.close()
            browser.close()
    finally:
        server.shutdown()
    report = {"fixture": "SillyTavern native DOM structure + minimal host scaffold; not a live ST server", "results": results}
    (OUTPUT / "browser-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    print(f"Screenshots: {OUTPUT}")


if __name__ == "__main__":
    run()
