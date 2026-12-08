/* Local demo controller. No prompts, model requests, telemetry, or external APIs. */
const listeners = new Map();
const eventSource = {
    on(name, listener) {
        if (!listeners.has(name)) listeners.set(name, new Set());
        listeners.get(name).add(listener);
    },
    removeListener(name, listener) { listeners.get(name)?.delete(listener); },
    async emit(name, ...args) {
        for (const listener of [...(listeners.get(name) || [])]) await listener(...args);
    },
};
const eventTypes = {
    APP_READY: 'app_ready',
    APP_INITIALIZED: 'app_initialized',
    MESSAGE_SENT: 'message_sent',
    CHAT_CHANGED: 'chat_id_changed',
    ONLINE_STATUS_CHANGED: 'online_status_changed',
    SETTINGS_UPDATED: 'settings_updated',
    EXTENSION_SETTINGS_LOADED: 'extension_settings_loaded',
    GENERATION_STARTED: 'generation_started',
    GENERATION_STOPPED: 'generation_stopped',
    GENERATION_ENDED: 'generation_ended',
};
const context = {
    eventSource,
    eventTypes,
    event_types: eventTypes,
    extensionSettings: {},
    saveSettingsDebounced() {},
    saveMetadata() {},
    saveChat() {},
    chat: [],
    chatMetadata: {},
    chatId: 'school-coop-preview',
    getCurrentChatId: () => 'school-coop-preview',
    characterId: 0,
    characters: [{ name: 'มิโกะ', avatar: 'preview-cat.png' }],
    groupId: null,
    onlineStatus: 'connected',
};
window.SillyTavern = { getContext: () => context };
const chat = document.getElementById('chat');
const previewAssets = { wall: '../notebook-wall.webp', counter: '../cat-counter.webp' };
let toastTimer;
let state = 'idle';

function toast(message) {
    const element = document.getElementById('toast-preview');
    element.textContent = message;
    element.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { element.hidden = true; }, 2200);
}

function icon(className, symbol, title, extra = '') {
    return `<div class="${className}" data-fixture-symbol="${symbol}" title="${title}" role="button" tabindex="0" ${extra}></div>`;
}

function addMessage({ user = false, html = '', text, reasoning = '', system = false, time = '15:42', hiddenControls = false, stress = false }) {
    const id = context.chat.length;
    const message = { name: user ? 'ฟงฉา' : 'มิโกะ', is_user: user, is_system: system, mes: text ?? html, send_date: `2026-12-08T${time}:00.000Z`, extra: {} };
    context.chat.push(message);
    const element = document.createElement('div');
    element.className = `mes${system ? ' smallSysMes' : ''}${stress ? ' fixture-stress' : ''}`;
    element.setAttribute('mesid', String(id));
    element.setAttribute('ch_name', message.name);
    element.setAttribute('is_user', String(user));
    element.setAttribute('is_system', String(system));
    element.setAttribute('bookmark_link', '');
    element.innerHTML = `
      <div class="for_checkbox"></div><input type="checkbox" class="del_checkbox" aria-label="เลือกข้อความ">
      <div class="mesAvatarWrapper">
        <div class="avatar"><img src="${user ? previewAssets.wall : previewAssets.counter}" alt="${message.name}"></div>
        <div class="mesIDDisplay">#${id}</div><div class="mes_timer">${user || system ? '' : '2.4s'}</div><div class="tokenCounterDisplay">${user || system ? '' : '128t'}</div>
      </div>
      ${icon('swipe_left fa-solid fa-chevron-left', '‹', 'คำตอบก่อนหน้า', hiddenControls || user || system ? 'hidden' : '')}
      <div class="mes_block">
        <div class="ch_name flex-container justifySpaceBetween">
          <div class="flex-container flex1 alignitemscenter"><div class="flex-container alignItemsBaseline"><span class="name_text">${message.name}</span><i class="mes_ghost fa-solid fa-ghost" title="ซ่อนจาก AI" data-fixture-symbol="♧"></i><small class="timestamp">${time}</small></div></div>
          <div class="mes_buttons">
            ${icon('mes_button extraMesButtonsHint fa-solid fa-ellipsis', '···', 'การทำงานกับข้อความ')}
            <div class="extraMesButtons">
              ${icon('mes_button mes_translate fa-solid fa-language', 'A', 'แปลข้อความ')}
              ${icon('mes_button sd_message_gen fa-solid fa-paintbrush', '✎', 'สร้างภาพ')}
              ${icon('mes_button mes_narrate fa-solid fa-bullhorn', '♫', 'อ่านออกเสียง')}
              ${icon('mes_button mes_prompt fa-solid fa-square-poll-horizontal', '▤', 'พรอมป์ต์', 'style="display:none"')}
              ${icon('mes_button mes_hide fa-solid fa-eye', '◉', 'ซ่อนจากพรอมป์ต์')}
              ${icon('mes_button mes_embed fa-solid fa-paperclip', '⊙', 'แนบไฟล์')}
              ${icon('mes_button mes_create_bookmark fa-solid fa-flag-checkered', '⚑', 'สร้างจุดบันทึก')}
              ${icon('mes_button mes_create_branch fa-solid fa-code-branch', '⑂', 'แยกบทสนทนา')}
              ${icon('mes_button mes_copy fa-solid fa-copy', '⧉', 'คัดลอก')}
            </div>
            ${icon('mes_button mes_bookmark fa-solid fa-flag', '⚑', 'จุดบันทึก')}
            ${icon('mes_button mes_edit fa-solid fa-pencil', '✎', 'แก้ไขข้อความ')}
          </div>
          <div class="mes_edit_buttons">
            ${icon('mes_edit_done menu_button fa-solid fa-check', '✓', 'บันทึก')}
            ${icon('mes_edit_copy menu_button fa-solid fa-copy', '⧉', 'คัดลอก')}
            ${icon('mes_edit_add_reasoning menu_button fa-solid fa-lightbulb', '☼', 'เพิ่มบันทึกร่าง')}
            ${icon('mes_edit_delete menu_button fa-solid fa-trash-can', '⌫', 'ลบ')}
            ${icon('mes_edit_up menu_button fa-solid fa-chevron-up', '↑', 'เลื่อนขึ้น')}
            ${icon('mes_edit_down menu_button fa-solid fa-chevron-down', '↓', 'เลื่อนลง')}
            ${icon('mes_edit_cancel menu_button fa-solid fa-xmark', '×', 'ยกเลิก')}
          </div>
        </div>
        <details class="mes_reasoning_details" data-has-content="${Boolean(reasoning)}">
          <summary class="mes_reasoning_summary flex-container"><div class="mes_reasoning_header_block flex-container"><div class="mes_reasoning_header flex-container"><span class="mes_reasoning_header_title">บันทึกร่าง · 2 วินาที</span><div class="mes_reasoning_arrow fa-solid fa-chevron-up"></div></div></div><div class="mes_reasoning_actions flex-container">${icon('mes_reasoning_copy mes_button fa-solid fa-copy', '⧉', 'คัดลอกร่าง')}</div></summary>
          <div class="mes_reasoning">${reasoning}</div>
        </details>
        <div class="mes_text"></div><div class="mes_media_wrapper"></div><div class="mes_file_wrapper"></div><div class="mes_bias"></div>
      </div>
      <div class="flex-container swipeRightBlock flexFlowColumn flexNoGap">${icon('swipe_right fa-solid fa-chevron-right', '›', 'คำตอบถัดไป', hiddenControls || user || system ? 'hidden' : '')}<div class="swipes-counter" ${hiddenControls || user || system ? 'hidden' : ''}>1 / 2</div></div>`;
    const content = element.querySelector('.mes_text');
    if (text !== undefined) {
        const paragraph = document.createElement('p');
        paragraph.textContent = text;
        content.append(paragraph);
    } else content.innerHTML = html;
    chat.querySelector('.last_mes')?.classList.remove('last_mes');
    element.classList.add('last_mes');
    chat.append(element);
    return { id, element, message };
}

function seedChat() {
    chat.replaceChildren();
    context.chat.length = 0;
    addMessage({ system: true, html: '<p>วันอังคาร · หลังเลิกเรียน · บทสนทนาตัวอย่าง</p>' });
    addMessage({ html: '<p><em>เสียงกระดิ่งหน้าร้านดังขึ้นเบา ๆ มิโกะเงยหน้าจากกองสมุด ก่อนยิ้มแล้วเลื่อนป้าย “เปิดร้าน” ให้ตรง</em></p><p><q>กลับมาแล้วเหรอฟงฉา วันนี้อยากได้เครื่องเขียนชิ้นไหนเป็นพิเศษไหม?</q> สมุดล็อตใหม่เพิ่งมาถึงเลยนะ มีสีชาเขียวด้วย 🌿</p>', time: '15:42' });
    addMessage({ user: true, html: '<p>ขอสมุดที่เขียนแล้วอยากกลับมาเขียนอีกทุกวันค่ะ เอาแบบน่ารัก แต่ไม่แย่งซีนเรื่องที่หนูจะเขียนนะ 😌</p>', time: '15:43' });
    addMessage({ html: '<p><em>มิโกะหยิบสมุดปกผ้าลายตารางมาวางบนเคาน์เตอร์ แล้วแนบที่คั่นหนังสือรูปแมวให้หนึ่งชิ้น</em></p><p><q>งั้นเล่มนี้เลย กระดาษสีครีม เส้นบาง ๆ เปิดหน้าไหนก็สบายตา</q></p><blockquote>เก็บเรื่องเล็ก ๆ ที่ทำให้วันนี้น่าจดจำ<br>หนึ่งหน้า ต่อหนึ่งวันที่เราอยากเก็บไว้ ♡</blockquote><p>ส่วนที่คั่นนี่… ของแถมสำหรับลูกค้าประจำค่ะ</p>', reasoning: 'ตัวอย่างบันทึกร่างสำหรับดูรูปแบบของธีม ส่วนนี้ไม่ได้มาจากการเรียกโมเดล', time: '15:44' });
    chat.scrollTop = 0;
}

async function setStatus(next) {
    state = next;
    const generating = next === 'generating';
    const offline = next === 'offline';
    if (generating) document.body.dataset.generating = 'true';
    else delete document.body.dataset.generating;
    context.onlineStatus = offline ? 'no_connection' : 'connected';
    document.getElementById('send_form').classList.toggle('no-connection', offline);
    document.getElementById('send_but').classList.toggle('displayNone', generating || offline);
    document.getElementById('mes_stop').style.display = generating ? 'flex' : 'none';
    document.getElementById('API-status-top').classList.toggle('fa-plug', !offline);
    document.getElementById('API-status-top').classList.toggle('fa-plug-circle-exclamation', offline);
    document.getElementById('send_textarea').placeholder = offline ? 'ร้านพักชั่วคราว · ตัวอย่างสถานะออฟไลน์' : generating ? 'มิโกะกำลังจดรายการ…' : 'เขียนข้อความถึงมิโกะ…';
    await eventSource.emit(eventTypes.ONLINE_STATUS_CHANGED, context.onlineStatus);
    await eventSource.emit(generating ? eventTypes.GENERATION_STARTED : eventTypes.GENERATION_ENDED, 'normal');
}

async function sendMessage() {
    const input = document.getElementById('send_textarea');
    const value = input.value.trim();
    if (state !== 'idle' || !value) return;
    const { id } = addMessage({ user: true, text: value, time: '15:45' });
    input.value = '';
    await eventSource.emit(eventTypes.MESSAGE_SENT, id);
    chat.scrollTop = chat.scrollHeight;
    toast('ส่งข้อความทดสอบแล้ว · พรีวิวนี้ไม่มี AI ตอบกลับ');
}

function setStress(enabled) {
    for (const element of chat.querySelectorAll('.fixture-stress')) element.remove();
    if (!enabled) return;
    addMessage({
        stress: true,
        hiddenControls: true,
        html: '<h3>จดได้ทั้งเรื่องยาวและรายละเอียดเล็ก ๆ</h3><p>ภาษาไทยต้องมีพื้นที่ให้สระและวรรณยุกต์หายใจ หน้านี้ใช้ทดสอบความสบายตาเมื่ออ่านยาว ๆ รวมถึงประโยคที่ยาวกว่าหน้าจอสมาร์ตโฟน แต่ยังคงอ่านต่อเนื่องได้โดยไม่มีข้อความหลุดออกไปด้านข้าง</p><p><strong>ตัวหนา</strong> · <em>ตัวเอียง</em> · <code>inline_code</code> · <u>ขีดเส้นใต้</u> · 🐈🌿📓</p><pre><code>const stationery = ["สมุดปกลายตารางสีชาเขียว", "ดินสอไม้ลายแมว", "เครื่องเขียนที่ชื่อยาวมากและควรเลื่อนได้เฉพาะในกล่องโค้ด"];</code></pre><table><thead><tr><th>รายการเครื่องเขียน</th><th>รายละเอียดที่ต้องอ่าน</th><th>สี</th><th>จำนวน</th></tr></thead><tbody><tr><td>สมุดปกผ้า</td><td>สมุดบันทึกประจำวันสำหรับความทรงจำเล็ก ๆ</td><td>ชาเขียว</td><td>1 เล่ม</td></tr><tr><td>ที่คั่นแมว</td><td>ชิ้นที่มิโกะแถมให้ลูกค้าประจำ</td><td>ครีม</td><td>1 ชิ้น</td></tr></tbody></table><p>averylongunbrokenstring_without_spaces_012345678901234567890123456789012345678901234567890123456789</p>',
        reasoning: 'บันทึกร่างตัวอย่างแบบยาว: ตรวจว่ากรอบยังอยู่ในหน้ากระดาษเมื่อเปิด ปิด แก้ไข และแสดงปุ่มการทำงานทั้งหมดบนหน้าจอเล็ก',
    });
    chat.scrollTop = chat.scrollHeight;
}

function startEdit(message) {
    if (message.querySelector('.edit_textarea')) return;
    const text = message.querySelector('.mes_text');
    text.hidden = true;
    const textarea = document.createElement('textarea');
    textarea.className = 'edit_textarea text_pole';
    textarea.value = text.innerText || text.textContent;
    textarea.setAttribute('aria-label', 'แก้ไขข้อความทดสอบ');
    text.after(textarea);
    message.querySelector('.mes_buttons').style.display = 'none';
    message.querySelector('.mes_edit_buttons').style.display = 'flex';
    textarea.focus();
}

function finishEdit(message, save) {
    const textarea = message.querySelector('.edit_textarea');
    if (!textarea) return;
    const text = message.querySelector('.mes_text');
    if (save) {
        const p = document.createElement('p');
        p.textContent = textarea.value;
        text.replaceChildren(p);
    }
    textarea.remove();
    text.hidden = false;
    message.querySelector('.mes_buttons').style.display = '';
    message.querySelector('.mes_edit_buttons').style.display = '';
}

document.getElementById('send_but').addEventListener('click', sendMessage);
document.getElementById('mes_stop').addEventListener('click', () => setStatus('idle'));
document.getElementById('send_textarea').addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(); }
});
document.getElementById('options_button').addEventListener('click', () => {
    document.getElementById('user-settings-block').classList.toggle('openDrawer');
});
document.getElementById('close-settings').addEventListener('click', () => document.getElementById('user-settings-block').classList.remove('openDrawer'));
document.getElementById('extensionsMenuButton').addEventListener('click', () => toast('ปุ่มเครื่องมือ · ตัวอย่างสำหรับดูธีม'));
document.querySelectorAll('.drawer-icon').forEach(button => {
    button.addEventListener('click', () => document.getElementById('user-settings-block').classList.toggle('openDrawer'));
});
document.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[role=button]')) { event.preventDefault(); event.target.click(); }
    if (event.key === 'Escape') document.getElementById('user-settings-block').classList.remove('openDrawer');
});
chat.addEventListener('click', event => {
    const target = event.target.closest('[role=button]');
    if (!target) return;
    const message = target.closest('.mes');
    if (target.matches('.extraMesButtonsHint')) message.querySelector('.extraMesButtons').classList.toggle('visible');
    else if (target.matches('.mes_edit')) startEdit(message);
    else if (target.matches('.mes_edit_done')) finishEdit(message, true);
    else if (target.matches('.mes_edit_cancel')) finishEdit(message, false);
    else if (target.matches('.swipe_left,.swipe_right')) {
        const counter = message.querySelector('.swipes-counter');
        counter.textContent = counter.textContent === '1 / 2' ? '2 / 2' : '1 / 2';
        toast('ตัวอย่างปุ่มสลับคำตอบ · ไม่มีการสร้างคำตอบใหม่');
    } else toast(`${target.title} · ปุ่มตัวอย่าง`);
});
window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== window.parent || event.data?.source !== 'school-coop-preview') return;
    if (event.data.action === 'status') setStatus(event.data.value);
    if (event.data.action === 'focus') document.getElementById('coop-focus-toggle')?.click();
    if (event.data.action === 'stress') setStress(Boolean(event.data.value));
});
window.previewAPI = { context, eventSource, eventTypes, setStatus, setStress, seedChat, addMessage, startEdit, finishEdit, sendMessage };
seedChat();
try {
    window.previewAPI.companion = await import('../extension/index.js');
    await eventSource.emit(eventTypes.APP_READY);
    await eventSource.emit(eventTypes.APP_INITIALIZED);
    await eventSource.emit(eventTypes.ONLINE_STATUS_CHANGED, context.onlineStatus);
} catch (error) {
    console.error('Companion preview could not initialize', error);
}
document.documentElement.dataset.previewReady = 'true';
