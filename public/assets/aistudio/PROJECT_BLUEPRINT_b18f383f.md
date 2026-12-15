# PROJECT_BLUEPRINT.md

## ระบบส่งรายงานและประเมินสมาชิกกลุ่ม

-   **ชื่อโครงการ:** ระบบส่งรายงานและประเมินสมาชิกกลุ่ม
-   **เวอร์ชัน:** 1.0 (MVP)
-   **สถานะ:** Blueprint --- ออกแบบแล้ว; ยังไม่เริ่มพัฒนา
-   **แพลตฟอร์มเป้าหมาย:** Google AI Studio Build Mode
-   **ภาษา UI:** ภาษาไทย
-   **รูปแบบวันที่:** พ.ศ.
-   **แนวทาง UI:** เรียบง่าย ทันสมัย Mobile-first รองรับมือถือและเดสก์ท็อป

------------------------------------------------------------------------

## 1. Goal and MVP

สร้าง Web Application สำหรับจัดการรายวิชา กลุ่มนักศึกษา การส่งรายงาน PDF
การประเมินเพื่อนร่วมกลุ่ม การตรวจและให้คะแนนโดยอาจารย์ และการส่งออกผลคะแนนเป็น
Excel

### เป้าหมาย Version 1

1.  อาจารย์หลายคนใช้งานระบบเดียวกันได้
    โดยแต่ละคนจัดการเฉพาะรายวิชาและข้อมูลที่ตนได้รับสิทธิ์
2.  อาจารย์สร้างรายวิชา เพิ่มนักศึกษา และจัดกลุ่ม
3.  อาจารย์สร้างงาน กำหนดวันและเวลาสิ้นสุดการส่ง และคะแนนเต็ม
4.  ตัวแทนกลุ่มส่ง PDF หนึ่งไฟล์ต่อกลุ่ม พร้อมคำอธิบาย
5.  สมาชิกทุกคนประเมินสมาชิกคนอื่นในกลุ่ม ยกเว้นตนเอง ด้วยคะแนน 0--100%
6.  ระบบหาค่าเฉลี่ยผลประเมินของสมาชิกแต่ละคน
7.  อาจารย์ตรวจรายงาน ให้คะแนนกลุ่ม และเลือกเวลาเปิดเผยคะแนน
8.  ระบบคำนวณคะแนนรายบุคคลและส่งออก Excel

### Out of Scope ใน V1

-   แจ้งเตือนผ่าน LINE
-   แจ้งเตือนอีเมลอัตโนมัติ
-   AI ตรวจรายงาน
-   ระบบอุทธรณ์คะแนน
-   วิเคราะห์พฤติกรรมสมาชิก
-   แอป Native สำหรับ Android/iOS

------------------------------------------------------------------------

## 2. Users and Security

### บทบาท

-   **Teacher:** สร้างและจัดการรายวิชาที่ตนได้รับสิทธิ์ จัดการนักศึกษาและกลุ่ม สร้างงาน
    ตรวจรายงาน ให้คะแนน และส่งออกผลคะแนน
-   **Student:** ดูรายวิชา/กลุ่ม/งานที่ตนเกี่ยวข้อง ส่งรายงานในฐานะตัวแทนกลุ่ม
    ประเมินเพื่อน และดูคะแนนของตนเมื่ออาจารย์เปิดเผย

### Security Level

**Level 2 --- Team/Internal**

-   ใช้ Google Sign-In ผ่าน Firebase Authentication
-   จำกัดผู้ใช้ด้วย email allowlist ที่อาจารย์/ผู้ดูแลระบบกำหนด
-   มีบทบาท Teacher และ Student
-   บังคับสิทธิ์ด้วย Firestore Security Rules และการตรวจสอบฝั่งเซิร์ฟเวอร์/Apps
    Script ตามความเหมาะสม ไม่พึ่งการซ่อน UI
-   นักศึกษาอ่านข้อมูลคะแนนของตนเองได้เมื่อเปิดเผยแล้วเท่านั้น
-   นักศึกษาไม่สามารถแก้คะแนนอาจารย์หรือข้อมูลสิทธิ์ของตนเอง
-   ห้ามเก็บ Secret/API keys ใน Frontend หรือ Firestore
-   PDF ต้องไม่เปิดเป็นสาธารณะ

**ข้อกำหนดที่ยังต้องกำหนด:** วิธีมอบหมายบทบาท Teacher/Student คนแรก และหน้าจัดการ
allowlist/ผู้ใช้ที่ได้รับอนุญาต ต้องออกแบบใน Module 2 ก่อนเปิดใช้งานจริง

------------------------------------------------------------------------

## 3. Workflow and States

### Workflow หลัก

1.  Teacher สร้างรายวิชา
2.  Teacher เพิ่มนักศึกษา
3.  Teacher จัดกลุ่มและกำหนดสมาชิก รวมถึงตัวแทนกลุ่ม
4.  Teacher สร้างงาน กำหนดรายละเอียด วัน/เวลาสิ้นสุด และคะแนนเต็ม
5.  ตัวแทนกลุ่มส่ง PDF พร้อมคำอธิบาย
6.  สมาชิกทุกคนส่งผลประเมินเพื่อนในกลุ่ม ยกเว้นตนเอง
7.  Teacher ตรวจ PDF และกรอกคะแนนกลุ่มที่ได้รับ
8.  ระบบคำนวณค่าเฉลี่ยการประเมินและคะแนนรายบุคคล
9.  Teacher เปิดเผยคะแนน
10. Teacher ส่งออกผลคะแนนเป็น Excel

### สถานะงานที่เสนอ

-   Draft --- ยังไม่เผยแพร่ให้นักศึกษา
-   Open --- เปิดรับงาน
-   Closed --- หมดเวลารับงาน
-   Published --- เปิดเผยคะแนนแล้ว

### สถานะการส่งงาน

-   Not submitted
-   Submitted on time
-   Submitted late

### สถานะการประเมิน

-   Pending
-   Submitted
-   Complete --- สมาชิกทุกคนในกลุ่มส่งการประเมินครบแล้ว

การส่งหลัง deadline อนุญาตให้ทำได้ แต่ต้องระบุสถานะ Late อย่างชัดเจน เวลาส่งใช้
timestamp จากระบบ ไม่ใช้เวลาที่ผู้ใช้กรอกเอง

------------------------------------------------------------------------

## 4. Business Rules and Validation

### รายวิชาและกลุ่ม

-   รองรับหลายรายวิชาและอาจารย์หลายคน
-   นักศึกษาหนึ่งคนอยู่ได้เพียงหนึ่งกลุ่มต่อหนึ่งงาน/การจัดกลุ่มของรายวิชานั้น
-   อาจารย์เป็นผู้สร้างกลุ่มและกำหนดสมาชิก
-   กำหนดตัวแทนกลุ่มหนึ่งคนเป็นผู้ส่งรายงาน
-   ตรวจสอบรหัสนักศึกษาและการเป็นสมาชิกกลุ่มก่อนบันทึก

### การส่งรายงาน

-   หนึ่งกลุ่มส่งหนึ่งไฟล์ต่อหนึ่งงาน
-   รับเฉพาะ PDF
-   ตรวจสอบชนิดไฟล์และขนาดไฟล์ทั้งฝั่ง UI และฝั่ง Apps Script
-   บันทึกผู้ส่ง วันเวลา และคำอธิบาย
-   การส่งซ้ำ/แทนที่ไฟล์ต้องเป็นไปตามนโยบายที่กำหนดในหน้าจอและบันทึกเวลาล่าสุดอย่างชัดเจน;
    ค่าเริ่มต้นของ V1 คืออนุญาตให้ตัวแทนส่งฉบับแก้ไขได้จนกว่าจะปิดรับ และเก็บข้อมูลฉบับล่าสุด
-   ไม่ใช้ Base64 เก็บไฟล์ PDF ใน Firestore

### การประเมินเพื่อน

-   สมาชิกทุกคนประเมินสมาชิกคนอื่นในกลุ่ม ยกเว้นตนเอง
-   คะแนนเป็นตัวเลข 0--100
-   ผู้ประเมินหนึ่งคนประเมินผู้ถูกประเมินหนึ่งคนได้หนึ่งรายการต่องาน
-   ป้องกันการประเมินตนเองและการส่งซ้ำด้วยการตรวจสอบฝั่งฐานข้อมูล/กฎความปลอดภัย
-   ล็อกการแก้ไขหลังยืนยันส่ง
-   ค่าเฉลี่ยของผู้ถูกประเมิน = ผลรวมคะแนนที่ได้รับจากสมาชิกคนอื่น ÷
    จำนวนผู้ประเมินที่ส่งแล้ว
-   ถือว่าผลประเมินสมบูรณ์เมื่อผู้ประเมินที่ต้องส่งทุกคนส่งครบ
-   หากยังไม่ครบ ห้ามแสดงคะแนนสุดท้ายรายบุคคลว่าเป็นผลสมบูรณ์

### การให้คะแนน

-   Teacher กำหนดคะแนนเต็มและคะแนนกลุ่มที่ได้รับ
-   คะแนนกลุ่มที่ได้รับต้องไม่ติดลบและไม่เกินคะแนนเต็ม
-   คะแนนรายบุคคล = คะแนนกลุ่มที่ได้รับ × ค่าเฉลี่ยเปอร์เซ็นต์ ÷ 100
-   คะแนนที่คำนวณต้องไม่เกินคะแนนเต็ม
-   เก็บค่าจริงในฐานข้อมูล ไม่ปัดเศษระหว่างคำนวณ; การแสดงผลและ Excel
    กำหนดรูปแบบทศนิยมอย่างสม่ำเสมอ
-   นักศึกษาเห็นคะแนนของตนเองเมื่อ Teacher เปิดเผยคะแนนแล้วเท่านั้น
-   Teacher เป็นผู้ควบคุมการเปิดเผยคะแนน

### Export Excel

คอลัมน์หลัก: 1. เลขที่ 2. รหัสนักศึกษา 3. ชื่อ-สกุล 4. กลุ่ม 5. % ประเมิน 6. คะแนนที่ได้

ควรมีข้อมูลรายวิชา/งาน/คะแนนเต็มเป็นหัวรายงานหรือ metadata
เพื่อป้องกันความสับสนระหว่างไฟล์ส่งออก

------------------------------------------------------------------------

## 5. Data Model (Firestore --- proposed)

ออกแบบแบบ collection ระดับบน หลีกเลี่ยงการซ้อนข้อมูลลึก และกำหนด
owner/relationship fields เพื่อรองรับการตรวจสิทธิ์

### `users`

-   `uid`: string (Firebase Auth UID)
-   `email`: string
-   `displayName`: string
-   `role`: `teacher | student`
-   `studentId`: string, optional
-   `isActive`: boolean
-   `createdAt`, `updatedAt`: timestamp

### `courses`

-   `courseId`
-   `name`, `courseCode`
-   `term`, `academicYear`
-   `teacherIds`: array of UID
-   `createdBy`: UID
-   `createdAt`, `updatedAt`

### `enrollments`

-   `enrollmentId`
-   `courseId`
-   `studentUid`
-   `studentId`
-   `studentNumber`
-   `fullName`
-   `createdAt`

### `groups`

-   `groupId`
-   `courseId`
-   `name`
-   `memberUids`: array of UID
-   `leaderUid`: UID
-   `createdBy`
-   `createdAt`, `updatedAt`

### `assignments`

-   `assignmentId`
-   `courseId`
-   `title`, `description`
-   `deadlineAt`: timestamp
-   `maxGroupScore`: number
-   `status`: `draft | open | closed | published`
-   `createdBy`
-   `createdAt`, `updatedAt`

### `submissions`

-   `submissionId`
-   `assignmentId`
-   `courseId`
-   `groupId`
-   `submittedByUid`
-   `submittedAt`
-   `isLate`: boolean
-   `description`
-   `driveFileId`
-   `fileName`, `mimeType`, `fileSize`
-   `updatedAt`

### `peerEvaluations`

-   `evaluationId`
-   `assignmentId`
-   `courseId`
-   `groupId`
-   `evaluatorUid`
-   `evaluateeUid`
-   `scorePercent`: number (0--100)
-   `submittedAt`
-   `isLocked`: boolean

### `groupGrades`

-   `gradeId`
-   `assignmentId`
-   `courseId`
-   `groupId`
-   `maxScore`
-   `awardedScore`
-   `gradedByUid`
-   `gradedAt`
-   `isPublished`
-   `publishedAt`

### `studentResults` (optional materialized result)

-   `resultId`
-   `assignmentId`
-   `courseId`
-   `groupId`
-   `studentUid`
-   `averagePeerPercent`
-   `individualScore`
-   `isComplete`
-   `calculatedAt`

**หมายเหตุ:** โครงสร้างนี้เป็นแบบร่าง ต้องตรวจสอบ query ที่ต้องใช้และ Firestore
Security Rules ก่อนลงมือ Module 3 เป็นต้นไป ห้ามเปลี่ยนชื่อ collection/field
หลังอนุมัติ Blueprint โดยไม่ขออนุมัติผู้ใช้

------------------------------------------------------------------------

## 6. Authentication, Authorization and Rules

-   Firebase Authentication ใช้ Google provider
-   ตรวจ email allowlist ก่อนอนุญาตเข้าใช้งาน
-   บทบาทต้องกำหนดโดยผู้มีสิทธิ์ ไม่รับ role จากค่าที่ผู้ใช้แก้เอง
-   Firestore Rules ตรวจ UID, role, course assignment, group membership
    และ ownership
-   การให้คะแนนและเปิดเผยคะแนนทำได้เฉพาะ Teacher ที่มีสิทธิ์ในรายวิชานั้น
-   นักศึกษาอ่านข้อมูลกลุ่ม/งานที่เกี่ยวข้องได้ตามสิทธิ์
-   การประเมินต้องตรวจว่า evaluator และ evaluatee เป็นสมาชิกกลุ่มเดียวกัน และ
    evaluator ไม่ใช่ evaluatee
-   การเปลี่ยนสถานะหรือคะแนนที่สำคัญต้องตรวจฝั่ง trusted environment ด้วยเมื่อจำเป็น
-   ทดสอบ Rules ด้วยกรณีอนุญาตและปฏิเสธก่อน Deploy จริง

------------------------------------------------------------------------

## 7. Firebase and File Strategy

### Firebase

-   ใช้ Firebase Spark plan เป็นค่าเริ่มต้น
-   Firestore สำหรับข้อมูลแอป
-   Firebase Authentication สำหรับ Google Sign-In
-   Firebase Hosting สำหรับเผยแพร่เว็บ
-   ห้ามเพิ่ม Cloud Functions, Cloud Run, Cloud Storage หรือบริการที่ต้องเปิด
    Billing โดยไม่ได้รับอนุมัติ

### Firestore Location --- ต้องยืนยันก่อนสร้างฐานข้อมูล

-   **ข้อเสนอ:** `asia-southeast1 (Singapore)`
-   **สถานะ:** Proposed / Pending user confirmation
-   ตำแหน่ง Firestore เปลี่ยนภายหลังได้ยาก จึงห้ามสร้าง production database
    จนกว่าผู้ใช้ยืนยัน

### PDF Storage

-   ข้อเสนอ: Google Drive ของอาจารย์เป็นพื้นที่เก็บไฟล์กลาง
-   ใช้ Google Apps Script Web App เป็นตัวกลาง
-   Client ส่ง POST ด้วย `Content-Type: text/plain` และรับ JSON response
-   Secret อยู่ใน Apps Script Properties เท่านั้น
-   Apps Script ตรวจ input, MIME type, file size, ปริมาณคำขอ และ Firebase
    ID token ก่อนทำรายการใน Level 2
-   Firestore เก็บเฉพาะ Drive file ID และ metadata
-   ไม่เปิดไฟล์ PDF เป็น public; การดู/ดาวน์โหลดต้องผ่านการตรวจสิทธิ์
-   ตรวจสอบโควตา Apps Script และนโยบายการแชร์ Drive ก่อนใช้งานจริง
-   หากแนวทาง Drive ต้องใช้สิทธิ์หรือข้อจำกัดที่ทำไม่ได้ตามแผน
    ให้หยุดและเสนอทางเลือกก่อนใช้บริการที่มีค่าใช้จ่าย

------------------------------------------------------------------------

## 8. Integrations and AI

### Integrations

-   Google Sign-In ผ่าน Firebase Authentication
-   Google Drive ผ่าน Apps Script สำหรับ PDF
-   Excel export จากข้อมูลที่ผู้ใช้มีสิทธิ์เข้าถึง

### AI

-   ไม่มีฟีเจอร์ AI ภายในแอปใน Version 1
-   ไม่ต้องใช้ Gemini API key ใน Frontend

------------------------------------------------------------------------

## 9. UI / UX

-   ภาษาไทย
-   ใช้ฟอนต์ Sarabun หรือ Noto Sans Thai
-   วันที่แสดงเป็น พ.ศ. โดยเก็บ timestamp มาตรฐานในฐานข้อมูล
-   Mobile-first และ responsive
-   เมนูแยกตามบทบาท
-   เน้นตาราง/รายการที่อ่านง่ายและการทำงานตรงไปตรงมา
-   หลีกเลี่ยงการ์ด กล่อง และเมนูซ้อนที่ไม่จำเป็น
-   มี Loading, Empty, Error และ Success states
-   แสดงสถานะงานและสถานะส่งงานให้เข้าใจง่าย

------------------------------------------------------------------------

## 10. Deployment

1.  สร้างและทดสอบแอปใน Google AI Studio Build Mode
2.  ตั้งค่า Firebase project และ Authentication
3.  ยืนยัน Firestore location ก่อนสร้างฐานข้อมูล
4.  สร้าง Firestore collections และ Rules ตาม Blueprint
5.  ตั้งค่า Apps Script และ Script Properties สำหรับ Drive integration
6.  ทดสอบด้วยบัญชี Teacher และ Student แยกกัน
7.  ทดสอบการส่ง PDF, การประเมิน, การคำนวณ และ Excel export
8.  Deploy ผ่าน Firebase Hosting
9.  ตรวจสอบสิทธิ์และข้อมูลจริงก่อนเปิดให้ใช้งาน

------------------------------------------------------------------------

## 11. Milestone Plan (7 Modules)

  -----------------------------------------------------------------------
  Module                  Scope                   Exit criteria
  ----------------------- ----------------------- -----------------------
  1                       Foundation & UI         โครงสร้างแอป,
                                                  routing/layout,
                                                  หน้าจอหลักแบบ responsive
                                                  และ mock data เท่านั้น

  2                       Login & Security        Google Sign-In,
                                                  allowlist, role-based
                                                  access และทดสอบสิทธิ์

  3                       Course & Group          รายวิชา นักศึกษา
                          Management              enrollment กลุ่ม
                                                  และตัวแทนกลุ่ม

  4                       Assignment & PDF        สร้างงาน deadline, Apps
                          Submission              Script/Drive upload
                                                  และสถานะส่ง

  5                       Peer Evaluation         ประเมินเพื่อน
                                                  ตรวจความครบถ้วน ล็อก
                                                  และค่าเฉลี่ย

  6                       Grading & Excel Export  คะแนนกลุ่ม คะแนนรายบุคคล
                                                  การเปิดเผย และ Excel

  7                       Final QA & Deployment   ตรวจ regression, rules,
                                                  responsive, secret
                                                  exposure และ deploy
  -----------------------------------------------------------------------

### กติกาการทำงาน

-   ทำทีละ Module และใช้ Prompt ครั้งละหนึ่งชุด
-   ก่อนทุก Module ให้ผู้ใช้บันทึก AI Studio checkpoint หรือ GitHub sync
-   ทุก Prompt สำหรับโปรเจกต์ที่มีอยู่ต้องขึ้นต้นว่า
    `Modify the existing project. Do not create a new project.`
-   แก้เฉพาะส่วนที่จำเป็น ห้าม rewrite โค้ดที่ไม่เกี่ยวข้อง
-   ห้ามเปลี่ยน framework, collection, field, route, auth หรือ hosting
    โดยไม่ขออนุมัติ
-   หลังแต่ละ Module ผู้ใช้ต้องทดสอบก่อนเริ่ม Module ถัดไป
-   ระบุสถานะเป็น Designed / Implemented / Tested / Verified;
    ถ้ายังไม่ได้ทดสอบให้ใช้ "Implemented but not yet verified."
-   หลัง Module ที่ผ่านการทดสอบ ให้อัปเดต `PROJECT_STATUS.md`

------------------------------------------------------------------------

## 12. Decisions Log

  ------------------------------------------------------------------------------
  Decision                Agreed value                   Status
  ----------------------- ------------------------------ -----------------------
  Group submission        หนึ่งกลุ่มส่งหนึ่ง PDF                Agreed

  Peer evaluation         ทุกคนประเมินเพื่อน ยกเว้นตนเอง      Agreed

  Evaluation score        0--100%,                       Agreed
                          ใช้ค่าเฉลี่ยจากผู้ประเมินที่ต้องส่ง       

  Group grading           Teacher                        Agreed
                          กรอกคะแนนเต็มและคะแนนที่กลุ่มได้รับ   

  Individual score        คะแนนกลุ่มที่ได้ × ค่าเฉลี่ยเปอร์เซ็นต์ ÷ Agreed
                          100                            

  Late submission         อนุญาตให้ส่งหลัง deadline และระบุ   Agreed
                          Late                           

  Score visibility        Teacher เป็นผู้เลือกเวลาเปิดเผย     Agreed

  User roles              Teacher และ Student            Agreed

  Security                Level 2, Google Sign-In และ    Agreed
                          email allowlist                

  Multi-teacher           รองรับอาจารย์หลายคนในระบบเดียว    Agreed

  Email type              Gmail ทั่วไปได้                   Agreed

  Date display            พ.ศ.                           Agreed

  Firestore location      เสนอ asia-southeast1           Pending confirmation
                          (Singapore)                    

  PDF storage             Google Drive + Apps Script     Proposed; verify
                                                         permissions/quotas
  ------------------------------------------------------------------------------

------------------------------------------------------------------------

## 13. Module 1 Prompt

นำ Prompt นี้ไปใช้ใน **Google AI Studio → Build → New App**.

``` text
WHERE TO USE
Google AI Studio → Build → New App.

OBJECTIVE
Create the foundation and Thai-language responsive UI for a web application named
"ระบบส่งรายงานและประเมินสมาชิกกลุ่ม" (Group Report Submission and Peer Evaluation).

CONTEXT
This is Module 1 of a 7-module project.
The application will later support two roles: Teacher and Student.
The approved project stack is React + TypeScript, Firebase Authentication,
Cloud Firestore, Firebase Hosting, and Google Apps Script for Google Drive
integration. Do not implement backend integrations in this module.

SCOPE
Build only the frontend foundation and navigation shell.
Use mock data only. Do not connect Firebase or Google Drive yet.
Do not implement real authentication, database writes, file uploads,
peer evaluation submission, grading calculations, or Excel export.

UI AND ROUTING
1. Create a clean, modern, minimalist Thai-language interface.
2. Use a Thai font such as Sarabun or Noto Sans Thai.
3. Make the layout mobile-first and responsive on desktop.
4. Display dates in the Buddhist Era (B.E.) format when mock dates are shown.
5. Create separate visual areas for Teacher and Student experiences.
6. Add a simple role-preview switch for development only, clearly marked
   "ตัวอย่างหน้าจอ (ข้อมูลจำลอง)". It must not be presented as real login
   or security.
7. Teacher navigation:
   - ภาพรวม
   - รายวิชา
   - กลุ่มนักศึกษา
   - งานที่มอบหมาย
   - ตรวจรายงานและคะแนน
8. Student navigation:
   - หน้าหลัก
   - งานของฉัน
   - กลุ่มของฉัน
   - ประเมินเพื่อน
   - ผลคะแนน
9. Create these placeholder pages with realistic mock content:
   - Teacher dashboard
   - Student dashboard
   - Course list
   - Group list
   - Assignment list
   - Submission/grading overview
   - Student assignment overview
   - Peer evaluation overview
   - Student result overview
10. Use simple tables or lists where appropriate. Avoid excessive cards,
    nested panels, decorative charts, and unnecessary text.
11. Show clear empty states for pages with no mock records.
12. Provide a consistent page header, navigation, spacing, typography,
    and responsive mobile navigation.

FUNCTIONALITY
- Navigation links must work between the placeholder pages.
- The development-only role preview switch must change the visible navigation
  and dashboard between Teacher and Student mock views.
- Use local mock data only.
- Do not persist mock data to a backend.
- Do not imply that any real student data, score, submission, or authentication
  has been saved.

DATA AND ARCHITECTURE
- Use React and TypeScript.
- Keep components modular and readable.
- Keep mock data separate from presentation components.
- Use clear, consistent component and route names.
- Do not add unnecessary dependencies.
- Do not create Firebase configuration or placeholder secrets.
- Do not implement Firestore collections in this module.

VALIDATION
- Ensure all routes render without errors.
- Ensure navigation works on desktop and mobile.
- Ensure the role preview switch works.
- Ensure Thai text is readable and does not overflow.
- Ensure tables and lists remain usable on narrow screens.
- Ensure all buttons and links have meaningful behavior; do not add inert
  buttons that look functional.

SECURITY
- This module uses mock data only.
- Clearly label the role preview as a development-only simulation.
- Do not treat frontend role switching as authentication or authorization.
- Do not include API keys, credentials, or secrets.

LOADING / EMPTY / ERROR / SUCCESS STATES
- Add appropriate empty states to mock list pages.
- Use simple loading or error presentation only where a page needs it.
- Do not simulate successful backend operations.

PRESERVE
- Keep the project limited to the approved React + TypeScript foundation.
- Keep the UI Thai-first and B.E.-date-ready.
- Keep the structure ready for Firebase integration in Module 2.
- Do not rename or restructure unrelated files after creating the foundation.

OUT OF SCOPE
- Firebase Authentication
- Firestore
- Firestore Security Rules
- Google Drive
- Apps Script
- Real PDF upload
- Real peer evaluation
- Real grading and score calculation
- Excel export
- Email or LINE notifications
- AI features

DEFINITION OF DONE
- The app starts successfully in AI Studio preview.
- Teacher and Student mock views are navigable.
- All listed placeholder pages render.
- Responsive layout works at mobile and desktop widths.
- The UI is consistently in Thai and uses a Thai font.
- No real backend or authentication is falsely implied.
- No unrelated code has been rewritten.

After implementation, summarize:
1. Files/components/routes created.
2. How to preview the app.
3. Any known limitations.
4. Confirmation that only mock data is used.
Do not begin Module 2.
```

### How to test --- Module 1

1.  เปิด Preview ใน Google AI Studio
2.  ทดลองเปลี่ยนมุมมอง Teacher / Student
3.  คลิกเมนูทุกหน้า ตรวจว่าหน้าเปลี่ยนถูกต้อง
4.  เปิดหน้าจอขนาดมือถือและตรวจเมนู
5.  ตรวจว่าภาษาไทยและวันที่ พ.ศ. แสดงผลอ่านง่าย
6.  หากมีข้อผิดพลาด ให้คัดลอกข้อความ error หรือส่งภาพ Console มาให้ตรวจ

**จบ Blueprint และ Prompt Module 1**
