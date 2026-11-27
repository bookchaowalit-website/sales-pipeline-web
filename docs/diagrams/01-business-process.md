# 01 — Business process (As-Is / To-Be)

sales-pipeline-web (Deal Desk) คือโต๊ะติดตามดีลแบบเดโมสำหรับคนขายรายเดียวหรือผู้เยี่ยมชมพอร์ตโฟลิโอ ใช้ดีลตัวอย่าง 4 รายการที่แก้ได้เฉพาะ stage, next action และ blocker โดยเก็บใน localStorage ของเบราว์เซอร์ ไม่มี CRM, API, อีเมล หรือการพยากรณ์รายได้

Last reviewed: 2026-11-28 · commit `c997ea5`

## As-Is (จากโค้ดวันนี้)

```mermaid
flowchart TD
  V["ผู้เยี่ยมชมเปิดหน้าแรก"] --> RENDER["เรนเดอร์แรกใช้ SEED 4 ดีลจาก lib/deals.ts เสมอ เพื่อให้ server กับ client ตรงกัน"]
  RENDER --> LOAD{"หลัง mount: อ่าน localStorage sales-pipeline-deals-v1 ได้และ parse ผ่าน?"}
  LOAD -->|ได้| RESTORE["parseDeals: คืนเฉพาะ stage, next, blocker ตาม id ของ SEED ค่าอื่นแก้ไม่ได้"]
  LOAD -->|ไม่ได้/ไม่มี| KEEP["ใช้ SEED ต่อ"]
  RESTORE --> DESK
  KEEP --> DESK["Deal Desk: มูลค่ารวมและจำนวนต่อ stage Listen/Shape/Propose/Close, กรองตาม stage"]
  DESK --> SELECT["เลือกดีล: ดู next action และ blocker"]
  SELECT --> NOTE["บันทึก next action หรือ blocker: cleanNote ตัด zero-width, จำกัด 160 ตัว, ข้อความว่างไม่เปลี่ยนอะไร"]
  SELECT --> MOVE["เลื่อน stage ไปข้างหน้า/ถอยหลัง ทีละขั้น"]
  NOTE --> PERSIST["useStoredState เขียน localStorage ทุกครั้งที่ state เปลี่ยน"]
  MOVE --> PERSIST
  PERSIST -->|storage เต็ม/ถูกบล็อก| MEMONLY["ทำงานต่อในหน่วยความจำ ไม่แจ้งผู้ใช้ [ต้องยืนยัน]"]
  DESK --> RESET["Reset sample data: คืน SEED + toast Undo; นับ 6 วินาทีใหม่เมื่อโฟกัสออกจาก toast (ไม่ปิดขณะ toast มีโฟกัส), Escape ปิดได้"]
  RESET -->|Undo| BACK["คืนรายการก่อน reset"]
  RESET -->|แก้ข้อมูล หมดเวลา หรือ Escape| LOST["หน้าต่าง Undo ปิด ข้อมูลเดิมหายถาวร"]
  DESK -.-> SENTRY["error เท่านั้นส่ง Sentry เมื่อมี NEXT_PUBLIC_SENTRY_DSN, scrubEvent ลบ request/user/breadcrumbs/extra, ตัด query/fragment ในข้อความ error และ URL (ข้อมูลอื่นในข้อความ error ยังส่งได้)"]
  CI["push/PR เข้า main: CI กลาง + security scan (ตรวจอย่างเดียว ไม่มี job deploy)"]
  DEPLOY["push เข้า main: Vercel Git integration deploy (ไม่ทราบว่ารอ CI หรือไม่) [ต้องยืนยัน]"] --> V
```

Sources: `app/page.tsx`, `lib/deals.ts`, `lib/use-stored-state.ts`, `lib/site.ts`, `app/robots.ts`, `app/sitemap.ts`, `lib/sentry.ts`, `instrumentation.ts`, `.github/workflows/ci.yml`, `PRODUCT.md`, `docs/UPGRADE-PLAN.md`

## To-Be (docs/UPGRADE-PLAN.md backlog)

```mermaid
flowchart TD
  V["ผู้เยี่ยมชมเปิดหน้าแรก"] --> RENDER["เรนเดอร์แรกใช้ SEED 4 ดีล"]
  RENDER --> LOAD{"หลัง mount: อ่าน localStorage ได้?"}
  LOAD -->|ได้| RESTORE["คืนดีล รวมดีลที่ผู้ใช้เพิ่มเอง"]
  LOAD -->|ไม่ได้| KEEP["ใช้ SEED ต่อ"]
  RESTORE --> DESK
  KEEP --> DESK["Deal Desk: มูลค่ารวมและจำนวนต่อ stage, กรองตาม stage"]
  DESK --> ADDEDIT["เพิ่ม/แก้ดีล: company, contact, value (P1)"]
  DESK --> SELECT["เลือกดีล: next action, blocker และ age จริง"]
  SELECT --> NOTE["บันทึก next action หรือ blocker (คงจากพฤติกรรมเดิม)"]
  NOTE --> PERSIST
  SELECT --> MOVE["เลื่อน stage ไปข้างหน้า/ถอยหลัง"]
  MOVE --> STAMP["บันทึกวันที่เข้า stage เพื่อคำนวณ age (P2)"]
  ADDEDIT --> PERSIST["เขียน localStorage"]
  STAMP --> PERSIST
  DESK --> RESET["Reset sample data + Undo"]
  DESK -.-> SENTRY["error เท่านั้นส่ง Sentry"]
```

Sources: `docs/UPGRADE-PLAN.md` (Backlog: P1 add/edit deals, P2 age from a stored stage-entered date)

## Gap

| ID | As-Is → To-Be | Status | Owner | Evidence |
|---|---|---|---|---|
| G1 | ดีลมีแค่ 4 รายการตายตัว เพิ่ม/ลบ/แก้ company, contact, value ไม่ได้ → เพิ่มและแก้ดีลได้ | todo | claude | `docs/UPGRADE-PLAN.md` Backlog P1; `lib/deals.ts` (parseDeals คืนเฉพาะ id ของ SEED) |
| G2 | age เป็นข้อความตายตัวใน SEED (เช่น 3d) → คำนวณจากวันที่เข้า stage ที่เก็บไว้ | todo | claude | `docs/UPGRADE-PLAN.md` Backlog P2; `lib/deals.ts` (`age: string`) |

## Open questions

- `docs/UPGRADE-PLAN.md` ยังมีรายการ P2 เรื่อง Playwright smoke test (select → record → advance → reload): เป็นงานด้านการทดสอบ ไม่เปลี่ยนภาพ process จึงไม่อยู่ในตาราง Gap
- สถานะ deploy จริงของ Vercel ยืนยันจากโค้ดไม่ได้ [ต้องยืนยัน]
- การเขียน localStorage ล้มเหลว (เต็ม/ถูกบล็อก) ไม่มีข้อความแจ้งผู้ใช้ตามโค้ด `lib/use-stored-state.ts` แต่ยังไม่ได้ตรวจกับหน้าจอจริง [ต้องยืนยัน]
