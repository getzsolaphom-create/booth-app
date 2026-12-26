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
  INSERT INTO shops (name, accepts_cash, accepts_transfer)
  VALUES (?, ?, ?)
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
  for (const shop of SHOPS) {
    const result = insertShop.run(shop.name, shop.accepts_cash, shop.accepts_transfer);
    const shopId = result.lastInsertRowid;

    for (const menu of shop.menus) {
      insertMenu.run(shopId, menu.name, menu.price);
    }

    // เปิดรอบขายแรกให้ร้านนี้ (ทำครั้งเดียวต่อร้าน อยู่นอกลูปเมนู)
    openSession.run(shopId);
  }
});

seedAll();

const shopTotal = db.prepare('SELECT COUNT(*) AS c FROM shops').get().c;
const menuTotal = db.prepare('SELECT COUNT(*) AS c FROM menu_items').get().c;
const sessionTotal = db.prepare('SELECT COUNT(*) AS c FROM shop_sessions WHERE closed_at IS NULL').get().c;
console.log(`ใส่ข้อมูลเรียบร้อย: ${shopTotal} ร้าน, ${menuTotal} เมนู, ${sessionTotal} รอบที่เปิดอยู่`);

db.close();