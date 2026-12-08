# สหกรณ์แมว · School Co-op V2

ธีม SillyTavern โทนร้านเครื่องเขียนญี่ปุ่น: กระดาษครีม ลายตารางสีชาเขียว ป้ายร้านเล็ก ๆ และแมวเฝ้าเคาน์เตอร์ตัวเดิม พร้อมพื้นที่อ่านแชตที่โปร่งขึ้น

## เริ่มใช้

1. ดาวน์โหลด [School-Coop-V2-Portable.json](school-coop/dist/School-Coop-V2-Portable.json) — รวมภาพและฟอนต์ไว้ในไฟล์เดียว ถ้าดูผ่าน GitHub ให้กด **Download raw file**
2. ใน SillyTavern เปิด **User Settings → UI Theme** แล้วกดไอคอน **Import a theme file**
3. เลือก JSON ที่ดาวน์โหลด จากนั้นเลือก **สหกรณ์แมว · School Co-op V2 · Portable** ในรายชื่อธีม

ธีมใช้งานได้ทันทีโดยไม่ต้องติดตั้ง extension เพิ่ม และเปลี่ยนกลับไปใช้ธีมเดิมได้จากรายชื่อธีม

| ไฟล์ | เหมาะกับ |
| --- | --- |
| [Portable JSON](school-coop/dist/School-Coop-V2-Portable.json) | นำเข้าไฟล์เดียว ภาพและฟอนต์ไม่ต้องโหลดจาก GitHub |
| [Linked JSON](school-coop/dist/School-Coop-V2.json) | ไฟล์ธีมเล็กกว่า โหลดภาพและฟอนต์จาก revision ที่ตรึงไว้ |
| [คู่มือและโครงสร้างซอร์ส](school-coop/README.md) | การปรับแต่ง สร้างธีมใหม่ และติดตั้งเพื่อนร้านสหกรณ์ |

## สิ่งที่เปลี่ยนใน V2

- ข้อความผู้ใช้เป็นหน้าสมุด ส่วนข้อความตัวละครเป็นใบเสร็จจากร้านสหกรณ์
- ขนาดฟอนต์เริ่มต้นกลับมาเป็น `1.0` และใช้ Bai Jamjuree สำหรับการอ่านภาษาไทย
- แยกแถบเครื่องเขียน ช่องพิมพ์ แผงตั้งค่า และรูปแบบมือถือเป็น CSS ที่แก้ไขง่าย
- มือถือเริ่มด้วยช่องพิมพ์เต็มแถว ปรับกลับเป็นแถวเดียวได้จากการตั้งค่า Compact input area
- ยังคงให้ SillyTavern ควบคุมปุ่มส่ง/หยุด ปุ่มแก้ไข และปุ่มเปลี่ยนคำตอบตามสถานะจริง
- รองรับการลดการเคลื่อนไหวตามการตั้งค่า SillyTavern และระบบปฏิบัติการ
- มี **School Co-op Companion** ให้ติดตั้งเพิ่ม: สถานะร้าน บัตรสะสมตราจากข้อความที่ส่งจริง และโหมดอ่านสบาย

### เพื่อนร้านสหกรณ์ (เสริม)

ใน **Extensions → Install extension** ใช้ URL:

```text
https://github.com/Ze4llaboizeng/my-theme
```

สำหรับเวอร์ชัน V2 ที่อยู่ใน branch ให้กรอก **Branch or tag name (optional)** เป็น `feat/school-coop-v2` แล้วติดตั้ง หลังรีเฟรชหน้า เปิด **เพื่อนร้านสหกรณ์** ในแผง Extensions ได้เลย [อ่านรายละเอียด](school-coop/README.md#เพื่อนร้านสหกรณ์-school-co-op-companion)

## ลองหน้าตาก่อนนำเข้า

ดาวน์โหลด [พรีวิวไฟล์เดียว](school-coop/preview/School-Coop-V2-Preview.html) แล้วเปิดด้วยเบราว์เซอร์ หรือเปิดพรีวิวจากซอร์สตามขั้นตอนด้านล่าง

จากราก repo รัน:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

เปิด [พรีวิวในเครื่อง](http://localhost:8000/school-coop/preview/) แล้วลองจอมือถือ สถานะกำลังตอบ และโหมดอ่านได้ พรีวิวใช้บทสนทนาจำลองและ CSS ธีมจริง ไม่เชื่อมต่อ AI และไม่ใช่หน้า SillyTavern ที่ติดตั้งใช้งานจริง [รายละเอียดและขอบเขตพรีวิว](school-coop/preview/README.md)

## พัฒนา

ใช้ Node.js 18 ขึ้นไป ไม่ต้องติดตั้ง dependency:

```bash
npm run build
npm run check
npm test
```

แก้ไฟล์ใน `school-coop/components/` และ `school-coop/theme.config.json` แล้ว build ใหม่ ไม่แก้ generated JSON โดยตรง

ไฟล์ภาพและฟอนต์เดิมใน `school-coop/` ยังคงอยู่ที่ path เดิม เพื่อให้ธีมรุ่นก่อนใช้งานต่อได้ ฟอนต์ Bai Jamjuree อยู่ภายใต้ [SIL Open Font License 1.1](school-coop/BaiJamjuree-OFL.txt)
