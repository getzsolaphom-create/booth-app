const express = require('express');
const db = require('./db/database');

const app = express();
const PORT = 3000;

// รายชื่อร้านทั้งหมด
app.get('/api/shops', (req, res) => {
  const shops = db.prepare(`
    SELECT id, name, accepts_cash, accepts_transfer
    FROM shops
    ORDER BY id
  `).all();
  res.json(shops);
});

// เมนูของร้านหนึ่งร้าน
app.get('/api/shops/:id/menu', (req, res) => {
  const shopId = Number(req.params.id);
  if (!Number.isInteger(shopId)) {
    return res.status(400).json({ error: 'shop id ไม่ถูกต้อง' });
  }

  const shop = db.prepare('SELECT id, name FROM shops WHERE id = ?').get(shopId);
  if (!shop) {
    return res.status(404).json({ error: 'ไม่พบร้านนี้' });
  }

  const menu = db.prepare(`
    SELECT id, name, price, is_available
    FROM menu_items
    WHERE shop_id = ?
    ORDER BY id
  `).all(shopId);

  res.json({ shop, menu });
});

app.listen(PORT, () => {
  console.log(`เปิดเซิร์ฟเวอร์แล้วที่ http://localhost:${PORT}`);
});