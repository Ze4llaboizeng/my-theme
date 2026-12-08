# คู่มือ School Co-op V2

ธีมนี้ใช้ภาพจาก School Co-op เดิม แต่จัดพื้นที่แชตใหม่ให้เหมาะกับการอ่าน: หน้าสมุดสำหรับผู้ใช้ ใบเสร็จสำหรับตัวละคร และโต๊ะเครื่องเขียนสำหรับช่องพิมพ์

## นำเข้าธีม

เลือกดาวน์โหลดไฟล์ใดไฟล์หนึ่ง:

| รุ่น | ไฟล์ | การโหลดภาพและฟอนต์ |
| --- | --- | --- |
| Portable — แนะนำ | [School-Coop-V2-Portable.json](dist/School-Coop-V2-Portable.json) | อยู่ใน JSON แล้ว ใช้ได้โดยไม่พึ่ง GitHub หลังดาวน์โหลด |
| Linked | [School-Coop-V2.json](dist/School-Coop-V2.json) | โหลด asset จาก GitHub revision ที่ระบุไว้ใน CSS |

1. ถ้าเปิดไฟล์บน GitHub ให้กด **Download raw file** เพื่อบันทึก JSON
2. ใน SillyTavern ไปที่ **User Settings → UI Theme**
3. กดไอคอนที่มีคำอธิบาย **Import a theme file** แล้วเลือก JSON
4. เลือก **สหกรณ์แมว · School Co-op V2** หรือ **สหกรณ์แมว · School Co-op V2 · Portable** ตามรุ่นที่นำเข้า

ชื่อของทั้งสองรุ่นต่างกัน จึงเก็บพร้อมกันได้ และไม่ชนกับชื่อธีม Linked รุ่นเดิม หากนำเข้า V2 ชื่อเดิมซ้ำ SillyTavern จะปฏิเสธชื่อซ้ำ: ใช้ธีมที่มีอยู่ หรือเปลี่ยนค่า `name` ใน JSON เป็นชื่อใหม่ก่อนนำเข้า

ธีมทำงานได้โดยไม่ติดตั้ง companion ป้ายประดับใน CSS เป็นส่วนตกแต่ง ส่วนตราสะสมและสถานะร้านที่เปลี่ยนได้อยู่ใน companion

ค่าเริ่มต้นมือถือให้ช่องพิมพ์อยู่เต็มแถวและย้ายปุ่มไปแถวถัดไป (`compact_input_area: false`) เพื่อมีพื้นที่พิมพ์ภาษาไทย ถ้าชอบช่องพิมพ์แถวเดียว ให้เปิด **Compact input area** ใน User Settings ธีมจะเคารพการตั้งค่านี้

## เพื่อนร้านสหกรณ์ (School Co-op Companion)

ส่วนเสริมนี้เพิ่มแถบเล็กเหนือแชต โดยทำงานเมื่อใช้ธีม School Co-op V2 และเปิดเพื่อนร้านสหกรณ์อยู่

### ติดตั้งจาก repo

1. เปิด **Extensions → Install extension**
2. ใส่ URL `https://github.com/Ze4llaboizeng/my-theme`
3. ใส่ **Branch or tag name (optional)** เป็น `feat/school-coop-v2` สำหรับ V2 ใน branch นี้ อย่าใช้ URL รูปแบบ `/tree/feat/...`
4. กด **Install** หรือ **Install just for me** ตามหน้าจอของคุณ แล้วรีเฟรช SillyTavern
5. ในแผง Extensions เปิดหัวข้อ **เพื่อนร้านสหกรณ์** เพื่อเปลี่ยน **เปิดเพื่อนร้านสหกรณ์** และ **โหมดอ่านสบาย**

เมื่อ V2 รวมเข้า branch หลักแล้ว สามารถใช้ URL เดิมโดยเว้นช่อง branch ว่างได้

### ติดตั้งด้วยไฟล์

สำหรับรุ่น SillyTavern ที่ไม่มีช่องเลือก branch ให้ดาวน์โหลด ZIP ของ branch `feat/school-coop-v2` แล้วแตกทั้ง repo ลงในโฟลเดอร์ extension เช่น:

```text
SillyTavern/
  data/default-user/extensions/my-theme/
    manifest.json
    school-coop/
      extension/
      cat-counter.webp
      ...
```

`default-user` คือโฟลเดอร์ของบัญชีตัวอย่าง ให้ใช้โฟลเดอร์บัญชีที่กำลังใช้งานจริง วาง `manifest.json` ที่รากของโฟลเดอร์ `my-theme` เพียงชั้นเดียว แล้วรีสตาร์ตหรือรีเฟรช SillyTavern ตามขั้นตอนติดตั้ง extension ของรุ่นนั้น

### ตราสะสมนับอะไร

- ได้ 1 ตราจากข้อความผู้ใช้ใหม่ที่ส่งขณะเปิด companion และใช้ธีม V2
- คำสั่งของ SillyTavern ที่สร้างข้อความผู้ใช้และปล่อยเหตุการณ์ `MESSAGE_SENT` เดียวกันก็นับเป็นข้อความใหม่
- ไม่ย้อนหลังให้ข้อความเก่า และไม่นับการโหลดแชต แก้ข้อความ เปลี่ยนคำตอบ หรือสร้างคำตอบใหม่เป็นตราเพิ่ม
- จำนวนตราถูกบันทึกในการตั้งค่าของบัญชี SillyTavern จึงคงอยู่เมื่อรีเฟรชและเปลี่ยนแชตในบัญชีนั้น
- ใช้สถานะการเชื่อมต่อและการสร้างคำตอบของ SillyTavern ไม่เรียกโมเดลหรือส่งข้อความแทนผู้ใช้

ตราเป็นรายละเอียดของธีม ไม่มีมูลค่าหรือผลต่อการสร้างคำตอบ โหมดอ่านสบายช่วยลดส่วนตกแต่งขณะอ่านแชตยาว

## ปรับหน้าตาและ build

ไฟล์ต้นฉบับหลัก:

| ไฟล์ | ใช้แก้ |
| --- | --- |
| `theme.config.json` | ชื่อธีม สีพื้นฐานและการตั้งค่า appearance ที่นำเข้า SillyTavern |
| `components/00-tokens.css` | สี ฟอนต์ ระยะ และ URL ภาพ |
| `components/10-foundation.css` | พื้นหลังและพื้นฐานของหน้าแชต |
| `components/20-toolbar.css` | แถบเครื่องเขียนด้านบน |
| `components/30-messages.css` | หน้าสมุด ใบเสร็จ รูปสมาชิก และข้อความ |
| `components/40-composer.css` | ช่องพิมพ์และปุ่มส่ง |
| `components/50-panels.css` | แผงตั้งค่า ป็อปอัป และช่องกรอก |
| `components/60-responsive.css` | หน้าจอแคบและมือถือ |
| `components/70-motion.css` | การเคลื่อนไหวและ reduced motion |
| `extension/` | companion เสริม แยกจากธีม JSON |

จากราก repo ใช้ Node.js 18 ขึ้นไป:

```bash
npm run build
npm run check
npm test
```

ไม่ต้องรัน `npm install` การ build อ่านไฟล์ในเครื่องเท่านั้น และสร้างผลลัพธ์สามไฟล์:

- `school-coop/theme.css` — CSS รวมสำหรับตรวจและปรับแต่ง
- `school-coop/dist/School-Coop-V2.json` — JSON แบบ linked
- `school-coop/dist/School-Coop-V2-Portable.json` — JSON รวม asset

`npm run check` คำนวณผลลัพธ์ที่ควรได้แล้วเปรียบเทียบกับไฟล์ที่มีอยู่ หากไฟล์หายหรือล้าสมัยจะออกด้วยสถานะผิดพลาด โดยไม่เขียนไฟล์หรือสร้างโฟลเดอร์ใหม่ การ build ซ้ำจาก source เดิมให้ bytes เดิม

ใน CSS ใช้ `__ASSET_BASE__/ชื่อไฟล์` สำหรับ asset ที่ build รองรับ ได้แก่ `notebook-wall.webp`, `cat-counter.webp`, `stationery-icons.webp` และ `BaiJamjuree-Regular.woff2` รุ่น linked ใช้ commit `72f9f19efc6d5e4a67d6cd31e29b8a426f561c80` เพื่อให้ภาพไม่เปลี่ยนตาม branch ส่วนรุ่น portable แปลงเป็น data URL จาก bytes ของไฟล์ที่อยู่ใน repo

ถ้าตั้งใจเปลี่ยนภาพในอนาคต ต้องอัปเดต commit ที่ตรึงไว้ใน `build.mjs` เป็น commit ที่มีภาพชุดใหม่ด้วย แล้ว build ทั้งสองรุ่นใหม่ให้ใช้ภาพชุดเดียวกัน

## ขอบเขตความเข้ากันได้

ธีมใช้ selector ของ SillyTavern release ที่ตรวจจาก source และคงโครง `.mesAvatarWrapper` / `.mes_block` ของระบบไว้ ไม่ใช้ `display: contents` เพื่อย้ายลูกของข้อความ และไม่บังคับ `display: ... !important` ให้ปุ่มส่ง/หยุดหรือองค์ประกอบที่ระบบซ่อน

ไฟล์ theme JSON ไม่มี JavaScript และไม่มี CSS `@import` ส่วน companion เป็น JavaScript extension ที่ติดตั้งแยก รองรับการลดการเคลื่อนไหวทั้ง `body.reduced-motion` ของ SillyTavern และ `prefers-reduced-motion` ของระบบ

ส่วนเสริมอื่นที่เปลี่ยนโครงหน้าแชตหรือ CSS อาจทำให้ผลลัพธ์ต่างจากภาพตัวอย่างได้ หากพบปัญหา ให้ลองเปลี่ยนกลับไปธีมเดิมและปิด companion เพื่อแยกว่ามาจากส่วนใด

มี[หน้าพรีวิวด้วยบทสนทนาจำลอง](preview/README.md)สำหรับตรวจหน้าตาและทดสอบปุ่มใน DOM fixture ดาวน์โหลด [พรีวิวไฟล์เดียว](preview/School-Coop-V2-Preview.html) เพื่อเปิดด้วยเบราว์เซอร์ หรือจากราก repo รัน `python3 -m http.server 8000 --bind 127.0.0.1` แล้วเปิด `http://localhost:8000/school-coop/preview/` การทดสอบ fixture ไม่เท่ากับการทดสอบกับ SillyTavern และ extension ทั้งหมดที่ติดตั้งอยู่บนเครื่องจริง

แหล่งอ้างอิงสำหรับผู้พัฒนา: [SillyTavern extension guide](https://docs.sillytavern.app/for-contributors/writing-extensions/), [theme import code](https://github.com/SillyTavern/SillyTavern/blob/release/public/scripts/power-user.js), [native UI markup](https://github.com/SillyTavern/SillyTavern/blob/release/public/index.html)

## งานภาพและฟอนต์

เก็บภาพ `notebook-wall.webp`, `cat-counter.webp`, `stationery-icons.webp` และฟอนต์ไว้ที่ path เดิม จึงไม่ทำให้ลิงก์ของธีมเก่าเสีย

ฟอนต์ Bai Jamjuree ใช้ [SIL Open Font License 1.1](BaiJamjuree-OFL.txt) Portable JSON ฝังข้อความ license ฉบับเต็มไว้ใน CSS แล้ว โปรดเก็บไฟล์ license นี้ไว้ด้วยเมื่อแจกจ่ายชุดธีมและซอร์ส
