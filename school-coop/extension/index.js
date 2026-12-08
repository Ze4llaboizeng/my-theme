import { MODULE_KEY, normalizeSettings, sentMessageKey, awardStamp, membership, shopStatus } from './state.mjs';

// Use the supported public context API instead of fragile relative ST imports.
let started = false;
let renderFrame = 0;
let styleObserver = null;
let bodyObserver = null;
let observedStyle = null;
const listeners = [];
const number = new Intl.NumberFormat('th-TH');

function context() {
    return globalThis.SillyTavern?.getContext?.() ?? null;
}

function settings(ctx = context()) {
    if (!ctx?.extensionSettings) return null;
    const result = normalizeSettings(ctx.extensionSettings[MODULE_KEY]);
    ctx.extensionSettings[MODULE_KEY] = result;
    return result;
}

function themeActive() {
    return getComputedStyle(document.documentElement).getPropertyValue('--coop-theme-active').trim() === '1';
}

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function paw() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    for (const [cx, cy, rx, ry, rotation] of [[5, 9, 2.3, 3, -30], [10, 5, 2.3, 3, -8], [16, 5.5, 2.3, 3, 15], [20, 10, 2.1, 2.8, 30]]) {
        const oval = document.createElementNS(svg.namespaceURI, 'ellipse');
        for (const [name, value] of Object.entries({ cx, cy, rx, ry, transform: `rotate(${rotation} ${cx} ${cy})` })) {
            oval.setAttribute(name, value);
        }
        svg.append(oval);
    }
    const pad = document.createElementNS(svg.namespaceURI, 'path');
    pad.setAttribute('d', 'M12 10c-2.3 0-3.1 3-5 4.8C4 18 6 21 9 20.6c2-.3 3-.8 5 0 3.2 1.1 6-1.5 4.1-4.7C16.4 13.2 14.6 10 12 10Z');
    svg.append(pad);
    return svg;
}

function ensureStrip() {
    let strip = document.getElementById('coop-companion');
    if (strip) return strip;
    const chat = document.querySelector('#sheld #chat');
    if (!chat) return null;

    strip = element('section', 'coop-companion');
    strip.id = 'coop-companion';
    strip.hidden = true;
    strip.setAttribute('aria-label', 'ร้านสหกรณ์และบัตรสมาชิก');

    const art = element('div', 'coop-companion-art');
    art.setAttribute('aria-hidden', 'true');
    const brand = element('div', 'coop-brand');
    brand.append(element('span', 'coop-eyebrow', 'SCHOOL CO-OP'));
    brand.append(element('strong', 'coop-store-name', 'สหกรณ์นักเรียน'));
    const status = element('span', 'coop-shop-status');
    status.id = 'coop-shop-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    brand.append(status);

    const member = element('div', 'coop-member');
    member.setAttribute('role', 'group');
    const memberLabel = element('span', 'coop-member-label');
    memberLabel.id = 'coop-member-label';
    const stamps = element('span', 'coop-stamps');
    stamps.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 5; index += 1) {
        const stamp = element('span', 'coop-stamp');
        stamp.append(paw());
        stamps.append(stamp);
    }
    const total = element('span', 'coop-member-total');
    total.id = 'coop-member-total';
    member.append(memberLabel, stamps, total);

    const focus = element('button', 'coop-focus-toggle', 'อ่านสบาย');
    focus.id = 'coop-focus-toggle';
    focus.type = 'button';
    focus.title = 'ลดของตกแต่งเพื่ออ่านแชต';
    focus.setAttribute('aria-pressed', 'false');
    focus.addEventListener('click', () => {
        const prefs = settings();
        if (!prefs) return;
        prefs.focus = !prefs.focus;
        context()?.saveSettingsDebounced?.();
        render();
    });
    strip.append(art, brand, member, focus);
    chat.before(strip);
    return strip;
}

function ensureSettings() {
    if (document.getElementById('coop-settings')) return;
    const host = document.getElementById('extensions_settings2') ?? document.getElementById('extensions_settings');
    if (!host) return;
    const panel = element('details', 'coop-settings');
    panel.id = 'coop-settings';
    panel.append(element('summary', 'coop-settings-title', 'เพื่อนร้านสหกรณ์'));
    for (const [key, title] of [['enabled', 'เปิดเพื่อนร้านสหกรณ์'], ['focus', 'โหมดอ่านสบาย']]) {
        const label = element('label', 'coop-setting');
        const input = element('input');
        input.type = 'checkbox';
        input.id = `coop-setting-${key}`;
        input.addEventListener('change', () => {
            const prefs = settings();
            if (!prefs) return;
            prefs[key] = input.checked;
            context()?.saveSettingsDebounced?.();
            render();
        });
        label.append(input, element('span', '', title));
        panel.append(label);
    }
    panel.append(element('p', 'coop-settings-help', 'สะสม 1 ตราต่อข้อความของคุณที่ส่งใหม่ขณะเปิดธีมนี้ แต้มอยู่กับบัญชี SillyTavern ของคุณ ไม่ได้นับย้อนหลังหรือเพิ่มจากการ swipe'));
    host.append(panel);
}

function watchNativeState() {
    // Observe only two known state surfaces, never chat content or the whole DOM.
    const style = document.getElementById('custom-style');
    if (style && observedStyle !== style) {
        styleObserver?.disconnect();
        styleObserver = new MutationObserver(scheduleRender);
        styleObserver.observe(style, { childList: true, characterData: true, subtree: true });
        observedStyle = style;
    }
    if (!bodyObserver && document.body) {
        bodyObserver = new MutationObserver(scheduleRender);
        bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['data-generating'] });
    }
}

function setText(node, text) {
    if (node && node.textContent !== text) node.textContent = text;
}

function render() {
    if (!started) return;
    const ctx = context();
    const prefs = settings(ctx);
    if (!prefs) return;
    watchNativeState();
    ensureSettings();
    const active = prefs.enabled && themeActive();
    document.body.classList.toggle('coop-focus', active && prefs.focus);
    document.body.classList.toggle('coop-companion-mounted', active);
    for (const key of ['enabled', 'focus']) {
        const input = document.getElementById(`coop-setting-${key}`);
        if (input) input.checked = prefs[key];
    }
    const strip = ensureStrip();
    if (!strip) return;
    strip.hidden = !active;
    if (!active) return;

    const status = shopStatus(ctx.onlineStatus, document.body.dataset.generating === 'true');
    strip.dataset.state = status.state;
    setText(document.getElementById('coop-shop-status'), status.text);
    const level = membership(prefs.total);
    setText(document.getElementById('coop-member-label'), level.label);
    setText(document.getElementById('coop-member-total'), `${number.format(prefs.total)} ตรา`);
    const member = strip.querySelector('.coop-member');
    member.title = level.untilNext ? `อีก ${number.format(level.untilNext)} ตรา เป็น${level.nextLabel}` : 'ขอบคุณที่แวะมาร้านสหกรณ์';
    member.setAttribute('aria-label', `${level.label} · สะสม ${number.format(prefs.total)} ตรา`);
    strip.querySelectorAll('.coop-stamp').forEach((stamp, index) => stamp.classList.toggle('is-filled', index < level.filled));
    const focus = document.getElementById('coop-focus-toggle');
    focus.setAttribute('aria-pressed', String(prefs.focus));
    setText(focus, prefs.focus ? 'กลับหน้าร้าน' : 'อ่านสบาย');
}

function scheduleRender() {
    if (!started || renderFrame) return;
    renderFrame = requestAnimationFrame(() => {
        renderFrame = 0;
        render();
    });
}

function onMessageSent(messageIndex) {
    const ctx = context();
    const prefs = settings(ctx);
    if (!prefs) return;
    const key = sentMessageKey(ctx, messageIndex);
    if (awardStamp(prefs, key, { themeActive: themeActive() })) {
        // Native settings persistence: no separate fetch, chat mutation, or prompt.
        ctx.saveSettingsDebounced?.();
    }
    scheduleRender();
}

function subscribe(source, name, handler) {
    if (!name || !source?.on) return;
    source.on(name, handler);
    listeners.push(() => source.removeListener?.(name, handler));
}

export function onActivate() {
    if (started) return;
    const ctx = context();
    if (!ctx?.eventSource || !ctx?.extensionSettings) return;
    started = true;
    const events = ctx.eventTypes ?? ctx.event_types ?? {};
    subscribe(ctx.eventSource, events.MESSAGE_SENT, onMessageSent);
    for (const event of ['APP_INITIALIZED', 'APP_READY', 'CHAT_CHANGED', 'ONLINE_STATUS_CHANGED', 'SETTINGS_UPDATED', 'EXTENSION_SETTINGS_LOADED']) {
        subscribe(ctx.eventSource, events[event], scheduleRender);
    }
    render();
}

export function onEnable() {
    onActivate();
}

export function onDisable() {
    started = false;
    document.removeEventListener('DOMContentLoaded', onActivate);
    if (renderFrame) cancelAnimationFrame(renderFrame);
    renderFrame = 0;
    listeners.splice(0).forEach(remove => remove());
    styleObserver?.disconnect();
    bodyObserver?.disconnect();
    styleObserver = bodyObserver = observedStyle = null;
    document.getElementById('coop-companion')?.remove();
    document.getElementById('coop-settings')?.remove();
    document.body?.classList.remove('coop-focus', 'coop-companion-mounted');
}

// Older clients ignore manifest hooks. Keep initialization safe and idempotent.
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onActivate, { once: true });
} else {
    onActivate();
}
