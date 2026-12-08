/** Pure companion state. No chat text, prompts, or DOM are modified here. */
export const MODULE_KEY = 'schoolCoopV2';
export const MAX_RECENT_KEYS = 2048;

export function normalizeSettings(value) {
    const source = value && typeof value === 'object' ? value : {};
    return {
        version: 1,
        enabled: source.enabled !== false,
        focus: source.focus === true,
        total: Number.isSafeInteger(source.total) && source.total >= 0 ? source.total : 0,
        recentKeys: Array.isArray(source.recentKeys)
            ? [...new Set(source.recentKeys.filter(key => typeof key === 'string' && /^[a-f0-9]{16}$/.test(key)))].slice(-MAX_RECENT_KEYS)
            : [],
    };
}

/** An opaque, non-cryptographic identifier; not a security primitive. */
function fingerprint(value) {
    let first = 0x811c9dc5;
    let second = 0x9e3779b9;
    for (let index = 0; index < value.length; index += 1) {
        const code = value.charCodeAt(index);
        first = Math.imul(first ^ code, 0x01000193);
        second = Math.imul(second ^ code, 0x85ebca6b);
    }
    return (first >>> 0).toString(16).padStart(8, '0') + (second >>> 0).toString(16).padStart(8, '0');
}

/**
 * Native MESSAGE_SENT carries a message index. Do not call this on render/load.
 * Use stable character avatar/group ID, chat ID, timestamp, and message index.
 * Message text and character/chat names are never stored in settings.
 */
export function sentMessageKey(context, messageIndex) {
    if (!Number.isInteger(messageIndex) || messageIndex < 0) return null;
    const message = context?.chat?.[messageIndex];
    if (!message || message.is_user !== true || message.is_system === true) return null;
    if (typeof message.send_date !== 'string' || !message.send_date) return null;
    const chatId = context.getCurrentChatId?.() ?? context.chatId;
    if (chatId === undefined || chatId === null || chatId === '') return null;
    const owner = context.groupId !== undefined && context.groupId !== null && context.groupId !== ''
        ? `group:${context.groupId}`
        : `character:${context.characters?.[context.characterId]?.avatar ?? ''}`;
    return fingerprint(JSON.stringify([owner, chatId, message.send_date, messageIndex]));
}

/** Returns true only when the supplied real send earns a new stamp. */
export function awardStamp(settings, key, { themeActive = false } = {}) {
    if (!themeActive || !settings.enabled || !key || settings.recentKeys.includes(key)) return false;
    if (settings.total >= Number.MAX_SAFE_INTEGER) return false;
    settings.total += 1;
    settings.recentKeys.push(key);
    if (settings.recentKeys.length > MAX_RECENT_KEYS) {
        settings.recentKeys.splice(0, settings.recentKeys.length - MAX_RECENT_KEYS);
    }
    return true;
}

export function membership(total) {
    const tiers = [
        { minimum: 0, label: 'สมาชิกใหม่' },
        { minimum: 10, label: 'ลูกค้าประจำ' },
        { minimum: 30, label: 'นักสะสมเครื่องเขียน' },
        { minimum: 75, label: 'สมาชิกกิตติมศักดิ์' },
    ];
    const tier = [...tiers].reverse().find(item => total >= item.minimum) ?? tiers[0];
    const next = tiers.find(item => item.minimum > total);
    return {
        label: tier.label,
        filled: total > 0 ? ((total - 1) % 5) + 1 : 0,
        untilNext: next ? next.minimum - total : 0,
        nextLabel: next?.label ?? '',
    };
}

export function shopStatus(onlineStatus, generating) {
    if (!onlineStatus || onlineStatus === 'no_connection') {
        return { state: 'offline', text: 'พักร้าน · ยังไม่ได้เชื่อมต่อ API' };
    }
    if (generating) return { state: 'working', text: 'น้องแมวกำลังจดรายการ…' };
    return { state: 'ready', text: 'เปิดร้าน · พร้อมรับข้อความ' };
}
