const crypto = require('crypto');
const db = require('./database');
const SHOPS = require('./sample-data');

// ถ้ามีร้านอยู่แล้ว ไม่ใส่ซ้ำ
const count = db.prepare('SELECT COUNT(*) AS c FROM shops').get().c;
if (count > 0) {
  console.log('มีข้อมูลอยู่แล้ว ข้ามการใส่ข้อมูลทดสอบ');
  db.close();
  process.exit(0);
}

const insertShop = db.prepare(`
  INSERT INTO shops (name, accepts_cash, accepts_transfer, staff_key)
  VALUES (?, ?, ?, ?)
`);

const insertMenu = db.prepare(`
  INSERT INTO menu_items (shop_id, name, price)
  VALUES (?, ?, ?)
`);

const openSession = db.prepare(`
  INSERT INTO shop_sessions (shop_id)
  VALUES (?)
`);

// ใส่ทุกอย่างในครั้งเดียว ถ้าผิดพลาดกลางคันจะไม่มีข้อมูลค้างครึ่ง ๆ กลาง ๆ
const seedAll = db.transaction(() => {
  const keys = [];

  for (const shop of SHOPS) {
    // รหัสสุ่มยาว 12 ตัวอักษร ใช้ในลิงก์ได้ทันที
    const staffKey = crypto.randomBytes(9).toString('base64url');

    const result = insertShop.run(shop.name, shop.accepts_cash, shop.accepts_transfer, staffKey);
    const shopId = result.lastInsertRowid;

    for (const menu of shop.menus) {
      insertMenu.run(shopId, menu.name, menu.price);
    }

    // เปิดรอบขายแรกให้ร้านนี้ (ทำครั้งเดียวต่อร้าน อยู่นอกลูปเมนู)
    openSession.run(shopId);

    keys.push({ id: shopId, name: shop.name, staffKey });
  }

  return keys;
});

const keys = seedAll();

console.log('ลิงก์หน้าพนักงานของแต่ละร้าน (เก็บไว้ ห้ามส่งให้ลูกค้า):');
for (const k of keys) {
  console.log(`${k.id} ${k.name}: http://localhost:3000/staff/${k.staffKey}`);
}

const shopTotal = db.prepare('SELECT COUNT(*) AS c FROM shops').get().c;
const menuTotal = db.prepare('SELECT COUNT(*) AS c FROM menu_items').get().c;
const sessionTotal = db.prepare('SELECT COUNT(*) AS c FROM shop_sessions WHERE closed_at IS NULL').get().c;
console.log(`ใส่ข้อมูลเรียบร้อย: ${shopTotal} ร้าน, ${menuTotal} เมนู, ${sessionTotal} รอบที่เปิดอยู่`);

db.close();