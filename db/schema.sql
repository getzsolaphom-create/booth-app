-- ร้านค้า
CREATE TABLE IF NOT EXISTS shops (
  id               INTEGER PRIMARY KEY,
  name             TEXT NOT NULL UNIQUE,
  accepts_cash     INTEGER NOT NULL DEFAULT 1 CHECK (accepts_cash IN (0, 1)),
  accepts_transfer INTEGER NOT NULL DEFAULT 1 CHECK (accepts_transfer IN (0, 1)),
  staff_key        TEXT NOT NULL UNIQUE,        -- รหัสสุ่มสำหรับลิงก์หน้าพนักงาน /staff/<staff_key>
  is_accepting     INTEGER NOT NULL DEFAULT 1 CHECK (is_accepting IN (0, 1)), -- 1 = รับออเดอร์, 0 = หยุดชั่วคราว
  pause_note       TEXT,                        -- ข้อความที่แสดงให้ลูกค้าตอนหยุดรับ เช่น "ไปซื้อของเพิ่ม"
  reopen_at        TEXT                         -- เวลาที่คาดว่าจะเปิดอีกครั้ง (UTC) ระบบไม่เปิดเองอัตโนมัติ
);

-- เมนู (ราคาเป็นกีบ จำนวนเต็ม)
CREATE TABLE IF NOT EXISTS menu_items (
  id           INTEGER PRIMARY KEY,
  shop_id      INTEGER NOT NULL REFERENCES shops(id),
  name         TEXT NOT NULL UNIQUE,
  price        INTEGER NOT NULL CHECK (price >= 0),
  is_available INTEGER NOT NULL DEFAULT 1 CHECK (is_available IN (0, 1)) -- 1 = มีขาย, 0 = หมด
);

-- รอบขายของแต่ละร้าน (เปิดได้ครั้งละ 1 รอบต่อร้าน)
CREATE TABLE IF NOT EXISTS shop_sessions (
  id           INTEGER PRIMARY KEY,
  shop_id      INTEGER NOT NULL REFERENCES shops(id),
  opened_at    TEXT NOT NULL DEFAULT (datetime('now')),
  closed_at    TEXT,                             -- NULL = รอบนี้ยังเปิดอยู่
  total_orders INTEGER,
  total_amount INTEGER CHECK (total_amount IS NULL OR total_amount >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS one_open_session_per_shop
  ON shop_sessions (shop_id) WHERE closed_at IS NULL;

-- ออเดอร์ (ยังไม่มีคิวจนกว่าจะจ่ายเงิน)
CREATE TABLE IF NOT EXISTS orders (
  id             INTEGER PRIMARY KEY,
  shop_id        INTEGER NOT NULL REFERENCES shops(id),
  session_id     INTEGER NOT NULL REFERENCES shop_sessions(id),
  access_token   TEXT NOT NULL UNIQUE,          -- โทเคนสุ่มสำหรับลูกค้าดูและยกเลิกออเดอร์ของตัวเอง
  queue_no       INTEGER,                       -- NULL จนกว่าจะจ่ายเงิน
  status         TEXT NOT NULL DEFAULT 'pending_payment'
                 CHECK (status IN ('pending_payment', 'waiting', 'preparing', 'ready', 'picked_up', 'cancelled')),
  payment_method TEXT CHECK (payment_method IS NULL OR payment_method IN ('cash', 'transfer')),
  total          INTEGER NOT NULL DEFAULT 0 CHECK (total >= 0),
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (session_id, queue_no)                 -- คิวไม่ซ้ำในรอบเดียวกัน
);

-- รายการในออเดอร์ (เก็บชื่อและราคาไว้ตอนสั่ง เพื่อให้ประวัติไม่เปลี่ยน)
CREATE TABLE IF NOT EXISTS order_items (
  id           INTEGER PRIMARY KEY,
  order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id INTEGER NOT NULL REFERENCES menu_items(id),
  item_name    TEXT NOT NULL,
  unit_price   INTEGER NOT NULL CHECK (unit_price >= 0),
  quantity     INTEGER NOT NULL CHECK (quantity > 0)
);