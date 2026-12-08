import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSettings, sentMessageKey, awardStamp, membership, shopStatus, MAX_RECENT_KEYS } from '../state.mjs';

function fixture(overrides = {}) {
    return {
        chat: [{ is_user: true, is_system: false, send_date: '2026-12-08T12:00:00.123Z', mes: 'ข้อความที่ไม่ควรบันทึกลงแต้ม' }],
        characterId: 0,
        characters: [{ avatar: 'cat.png' }],
        chatId: 'after-school',
        groupId: null,
        ...overrides,
    };
}

test('only new real user sends earn a stamp, with persistent replay protection', () => {
    const state = normalizeSettings();
    const context = fixture();
    const originalChat = structuredClone(context.chat);
    const key = sentMessageKey(context, 0);
    assert.match(key, /^[a-f0-9]{16}$/);
    assert.equal(awardStamp(state, key, { themeActive: true }), true);
    assert.equal(awardStamp(state, key, { themeActive: true }), false);
    assert.equal(state.total, 1);
    const reloadedState = normalizeSettings(JSON.parse(JSON.stringify(state)));
    assert.equal(awardStamp(reloadedState, sentMessageKey(fixture(), 0), { themeActive: true }), false);
    assert.equal(reloadedState.total, 1);
    assert.deepEqual(context.chat, originalChat);
    assert.equal(JSON.stringify(state).includes(context.chat[0].mes), false);
    assert.equal(JSON.stringify(state).includes(context.chatId), false);
});

test('inactive theme and disabled companion do not award or consume the send key', () => {
    const state = normalizeSettings();
    const key = sentMessageKey(fixture(), 0);
    assert.equal(awardStamp(state, key), false);
    state.enabled = false;
    assert.equal(awardStamp(state, key, { themeActive: true }), false);
    assert.equal(state.total, 0);
    assert.deepEqual(state.recentKeys, []);
    state.enabled = true;
    assert.equal(awardStamp(state, key, { themeActive: true }), true);
});

test('assistant, system, missing-chat, malformed and missing-timestamp events are ignored', () => {
    for (const index of [-1, 1, undefined, '0', NaN]) assert.equal(sentMessageKey(fixture(), index), null);
    for (const message of [
        { is_user: false, send_date: 'date' },
        { is_user: true, is_system: true, send_date: 'date' },
        { is_user: true },
    ]) assert.equal(sentMessageKey(fixture({ chat: [message] }), 0), null);
    assert.equal(sentMessageKey(fixture({ chatId: undefined }), 0), null);
    assert.equal(awardStamp(normalizeSettings(), null, { themeActive: true }), false);
});

test('chat and character or group identity separate independent sends', () => {
    const base = sentMessageKey(fixture(), 0);
    assert.notEqual(base, sentMessageKey(fixture({ chatId: 'another-chat' }), 0));
    assert.notEqual(base, sentMessageKey(fixture({ characters: [{ avatar: 'another.png' }] }), 0));
    assert.notEqual(base, sentMessageKey(fixture({ groupId: 'group-1' }), 0));
    assert.notEqual(sentMessageKey(fixture({ groupId: 'group-1' }), 0), sentMessageKey(fixture({ groupId: 'group-2' }), 0));
    assert.equal(base, sentMessageKey(fixture({ getCurrentChatId: () => 'after-school', chatId: 'stale' }), 0));
});

test('same-millisecond new sends remain distinct while editing does not change a key', () => {
    const context = fixture();
    const firstKey = sentMessageKey(context, 0);
    context.chat[0].mes = 'edited';
    assert.equal(firstKey, sentMessageKey(context, 0));
    context.chat.push({ ...context.chat[0] });
    assert.notEqual(firstKey, sentMessageKey(context, 1));
});

test('settings remain bounded, serializable, and safe after invalid stored data', () => {
    const state = normalizeSettings({ total: -5, focus: 'yes', enabled: false, recentKeys: ['bad', null, '0123456789abcdef', '0123456789abcdef'] });
    assert.deepEqual(state, { version: 1, enabled: false, focus: false, total: 0, recentKeys: ['0123456789abcdef'] });
    assert.equal(normalizeSettings({ total: Infinity }).total, 0);
    const many = normalizeSettings({ total: 9000, recentKeys: Array.from({ length: MAX_RECENT_KEYS + 1 }, (_, i) => i.toString(16).padStart(16, '0')) });
    assert.equal(many.recentKeys.length, MAX_RECENT_KEYS);
    assert.equal(awardStamp(many, 'f123456789abcdef', { themeActive: true }), true);
    assert.equal(many.recentKeys.length, MAX_RECENT_KEYS);
    assert.equal(many.total, 9001);
    const max = normalizeSettings({ total: Number.MAX_SAFE_INTEGER });
    assert.equal(awardStamp(max, 'f123456789abcdef', { themeActive: true }), false);
});

test('membership milestones and five-stamp visual rows use real totals', () => {
    assert.equal(membership(0).filled, 0);
    assert.equal(membership(5).filled, 5);
    assert.equal(membership(6).filled, 1);
    assert.equal(membership(9).untilNext, 1);
    assert.equal(membership(10).label, 'ลูกค้าประจำ');
    assert.equal(membership(30).label, 'นักสะสมเครื่องเขียน');
    assert.equal(membership(75).untilNext, 0);
    assert.equal(membership(75).label, 'สมาชิกกิตติมศักดิ์');
});

test('shop state reflects actual connection and generation values', () => {
    assert.equal(shopStatus('no_connection', false).state, 'offline');
    assert.equal(shopStatus('no_connection', true).state, 'offline');
    assert.equal(shopStatus(undefined, false).state, 'offline');
    assert.equal(shopStatus('model-name', false).state, 'ready');
    assert.equal(shopStatus('model-name', true).state, 'working');
});
