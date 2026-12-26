const express = require('express');
const crypto = require('crypto');
const path = require('path');
const db = require('./db/database');

const app = express();
const PORT = 3000;

app.use(express.json());
// เสิร์ฟไฟล์หน้าเว็บในโฟลเดอร์ public เช่น index.html
app.use(express.static(path.join(__dirname, 'public')));

// ---------- คำสั่ง SQL ที่ใช้บ่อย ----------
// ไม่ดึง staff_key ออกไปให้ลูกค้าเด็ดขาด
const getShops = db.prepare(`
  SELECT id, name, accepts_cash, accepts_transfer, is_accepting, pause_note, reopen_at
  FROM shops
  ORDER BY id
`);

const getShop = db.prepare(`
  SELECT id, name, accepts_cash, accepts_transfer, is_accepting, pause_note, reopen_at
  FROM shops
  WHERE id = ?
`);

const getMenu = db.prepare(`
  SELECT id, name, price, is_available
  FROM menu_items
  WHERE shop_id = ?
  ORDER BY id
`);

const getMenuItemForShop = db.prepare(`
  SELECT id, name, price, is_available
  FROM menu_items
  WHERE id = ? AND shop_id = ?
`);

const getOpenSession = db.prepare(`
  SELECT id
  FROM shop_sessions
  WHERE shop_id = ? AND closed_at IS NULL
`);

const insertOrder = db.prepare(`
  INSERT INTO orders (shop_id, session_id, access_token, status, total)
  VALUES (?, ?, ?, 'pending_payment', ?)
`);

const insertOrderItem = db.prepare(`
  INSERT INTO order_items (order_id, menu_item_id, item_name, unit_price, quantity)
  VALUES (?, ?, ?, ?, ?)
`);

const getOrder = db.prepare(`
  SELECT id, shop_id, session_id, queue_no, status, payment_method, total
  FROM orders
  WHERE id = ?
`);

const getOrderToken = db.prepare(`
  SELECT access_token
  FROM orders
  WHERE id = ?
`);

const getOrderItems = db.prepare(`
  SELECT item_name, unit_price, quantity
  FROM order_items
  WHERE order_id = ?
`);

const getNextQueueNo = db.prepare(`
  SELECT COALESCE(MAX(queue_no), 0) + 1 AS next
  FROM orders
  WHERE session_id = ?
`);

const setPaid = db.prepare(`
  UPDATE orders
  SET status = 'waiting', payment_method = ?, queue_no = ?
  WHERE id = ?
`);

// ยกเลิกได้เฉพาะตอนยังไม่จ่ายเงิน (WHERE ช่วยกันกรณีจ่ายไปแล้วพร้อมกัน)
const cancelPending = db.prepare(`
  UPDATE orders
  SET status = 'cancelled'
  WHERE id = ? AND status = 'pending_payment'
`);

// ---------- ตัวช่วยจัดการ error ----------
class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function fail(status, message) {
  throw new ApiError(status, message);
}

function sendError(res, err) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: 'เกิดข้อผิดพลาดในเซิร์ฟเวอร์' });
}

function getOrderDetail(orderId) {
  const order = getOrder.get(orderId);
  const items = getOrderItems.all(orderId);
  return { ...order, items };
}

// ตรวจว่าโทเคนตรงกับออเดอร์ ถ้าไม่ตรงตอบ 404 เหมือนไม่มีออเดอร์นี้
function assertOrderToken(orderId, token) {
  const row = getOrderToken.get(orderId);
  if (!row || typeof token !== 'string' || token !== row.access_token) {
    fail(404, 'ไม่พบออเดอร์นี้');
  }
}

// ---------- สร้างออเดอร์ ----------
// ทำในทรานแซกชันเดียว ราคาคำนวณจากฐานข้อมูลที่เซิร์ฟเวอร์เท่านั้น
const createOrder = db.transaction((shopId, items) => {
  const shop = getShop.get(shopId);
  if (!shop) fail(404, 'ไม่พบร้านนี้');

  const session = getOpenSession.get(shopId);
  if (!session) fail(409, 'ร้านนี้ปิดรับออเดอร์อยู่');
  if (shop.is_accepting !== 1) fail(409, shop.pause_note || 'ร้านนี้หยุดรับออเดอร์ชั่วคราว');

  let total = 0;
  const lines = items.map((line) => {
    const menu = getMenuItemForShop.get(line.menu_item_id, shopId);
    if (!menu) fail(400, `ไม่พบเมนู id ${line.menu_item_id} ในร้านนี้`);
    if (menu.is_available !== 1) fail(400, `เมนู "${menu.name}" หมดแล้ว`);

    total += menu.price * line.quantity;
    return { menu, quantity: line.quantity };
  });

  const accessToken = crypto.randomBytes(16).toString('hex');
  const orderId = insertOrder.run(shopId, session.id, accessToken, total).lastInsertRowid;

  for (const { menu, quantity } of lines) {
    insertOrderItem.run(orderId, menu.id, menu.name, menu.price, quantity);
  }

  return orderId;
});

// ---------- ยืนยันการจ่ายเงินและออกคิว ----------
// TODO ขั้นถัดไป: ต้องตรวจ staff_key ก่อนทำงานส่วนนี้
const confirmPayment = db.transaction((orderId, paymentMethod) => {
  const order = getOrder.get(orderId);
  if (!order) fail(404, 'ไม่พบออเดอร์นี้');

  if (order.status !== 'pending_payment') {
    fail(409, 'ออเดอร์นี้ยืนยันการจ่ายเงินไปแล้วหรือถูกยกเลิก');
  }

  const shop = getShop.get(order.shop_id);
  if (paymentMethod === 'cash' && shop.accepts_cash !== 1) {
    fail(400, 'ร้านนี้ไม่รับเงินสด');
  }
  if (paymentMethod === 'transfer' && shop.accepts_transfer !== 1) {
    fail(400, 'ร้านนี้ไม่รับโอน');
  }

  const queueNo = getNextQueueNo.get(order.session_id).next;
  setPaid.run(paymentMethod, queueNo, orderId);

  return orderId;
});

// ---------- API ----------

// รายชื่อร้านทั้งหมด (สำหรับหน้าลูกค้า)
app.get('/api/shops', (req, res) => {
  res.json(getShops.all());
});

// เมนูของร้านหนึ่งร้าน
app.get('/api/shops/:id/menu', (req, res) => {
  try {
    const shopId = Number(req.params.id);
    if (!Number.isInteger(shopId)) fail(400, 'shop id ไม่ถูกต้อง');

    const shop = getShop.get(shopId);
    if (!shop) fail(404, 'ไม่พบร้านนี้');

    res.json({ shop, menu: getMenu.all(shopId) });
  } catch (err) {
    sendError(res, err);
  }
});

// สร้างออเดอร์ใหม่ ตอบกลับพร้อม access_token ให้ลูกค้าเก็บไว้
app.post('/api/orders', (req, res) => {
  try {
    const { shop_id, items } = req.body ?? {};

    const shopId = Number(shop_id);
    if (!Number.isInteger(shopId)) fail(400, 'shop_id ไม่ถูกต้อง');

    if (!Array.isArray(items) || items.length === 0) {
      fail(400, 'ต้องมีรายการอาหารอย่างน้อย 1 รายการ');
    }

    for (const line of items) {
      if (!Number.isInteger(line?.menu_item_id)) fail(400, 'menu_item_id ไม่ถูกต้อง');
      if (!Number.isInteger(line?.quantity) || line.quantity < 1 || line.quantity > 50) {
        fail(400, 'จำนวนต้องเป็นจำนวนเต็ม 1 ถึง 50');
      }
    }

    const orderId = createOrder(shopId, items);
    const { access_token } = getOrderToken.get(orderId);
    res.status(201).json({ ...getOrderDetail(orderId), access_token });
  } catch (err) {
    sendError(res, err);
  }
});

// ดูสถานะออเดอร์ (ลูกค้าต้องส่ง token ที่ได้ตอนสั่ง)
app.get('/api/orders/:id', (req, res) => {
  try {
    const orderId = Number(req.params.id);
    if (!Number.isInteger(orderId)) fail(400, 'order id ไม่ถูกต้อง');

    assertOrderToken(orderId, req.query.token);
    res.json(getOrderDetail(orderId));
  } catch (err) {
    sendError(res, err);
  }
});

// ลูกค้ายกเลิกออเดอร์ของตัวเอง (ได้เฉพาะตอนยังไม่จ่ายเงิน)
app.post('/api/orders/:id/cancel', (req, res) => {
  try {
    const orderId = Number(req.params.id);
    if (!Number.isInteger(orderId)) fail(400, 'order id ไม่ถูกต้อง');

    assertOrderToken(orderId, req.body?.token);

    const result = cancelPending.run(orderId);
    if (result.changes === 0) {
      fail(409, 'ยกเลิกได้เฉพาะออเดอร์ที่ยังไม่จ่ายเงิน');
    }

    res.json(getOrderDetail(orderId));
  } catch (err) {
    sendError(res, err);
  }
});

// พนักงานยืนยันการจ่ายเงิน แล้วออกเลขคิวให้อัตโนมัติ
// TODO ขั้นถัดไป: ต้องล็อกด้วย staff_key
app.post('/api/orders/:id/confirm-payment', (req, res) => {
  try {
    const orderId = Number(req.params.id);
    if (!Number.isInteger(orderId)) fail(400, 'order id ไม่ถูกต้อง');

    const { payment_method } = req.body ?? {};
    if (payment_method !== 'cash' && payment_method !== 'transfer') {
      fail(400, 'payment_method ต้องเป็น cash หรือ transfer');
    }

    confirmPayment(orderId, payment_method);
    res.json(getOrderDetail(orderId));
  } catch (err) {
    sendError(res, err);
  }
});

app.listen(PORT, () => {
  console.log(`เปิดเซิร์ฟเวอร์แล้วที่ http://localhost:${PORT}`);
});