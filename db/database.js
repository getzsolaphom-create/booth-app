const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// เปิดหรือสร้างไฟล์ฐานข้อมูล db/app.db
const db = new Database(path.join(__dirname, 'app.db'));

// ให้ SQLite ตรวจความสัมพันธ์ระหว่างตาราง เช่น เมนูต้องอ้างถึงร้านที่มีอยู่จริง
db.pragma('foreign_keys = ON');

// โหมด WAL ทำให้อ่านและเขียนพร้อมกันได้ดีขึ้น
db.pragma('journal_mode = WAL');

// อ่านไฟล์ schema.sql แล้วสร้างตาราง รันซ้ำได้ ตารางที่มีอยู่แล้วจะไม่ถูกลบ
const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
db.exec(schema);

module.exports = db;