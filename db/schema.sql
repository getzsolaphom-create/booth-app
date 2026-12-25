-- ร้านค้า
CREATE TABLE IF NOT EXISTS shops (
  id               INTEGER PRIMARY KEY,
  name             TEXT NOT NULL UNIQUE,
  accepts_cash     INTEGER NOT NULL DEFAULT 1,   -- 1 = รับเงินสด, 0 = ไม่รับ
  accepts_transfer INTEGER NOT NULL DEFAULT 1    -- 1 = รับโอน/QR, 0 = ไม่รับ
);

-- เมนู (ราคาเป็นกีบ จำนวนเต็ม)
CREATE TABLE IF NOT EXISTS menu_items (
  id           INTEGER PRIMARY KEY,
  shop_id      INTEGER NOT NULL REFERENCES shops(id),
  name         TEXT NOT NULL UNIQUE,
  price        INTEGER NOT NULL CHECK (price >= 0),
  is_available INTEGER NOT NULL DEFAULT 1        -- 1 = มีขาย, 0 = หมด
);

-- ออเดอร์ (ยังไม่มีคิวจนกว่าจะจ่ายเงิน)
CREATE TABLE IF NOT EXISTS orders (
  id             INTEGER PRIMARY KEY,
  shop_id        INTEGER NOT NULL REFERENCES shops(id),
  queue_date     TEXT NOT NULL,                  -- วันที่ของร้าน เช่น 2026-12-25
  queue_no       INTEGER,                        -- เป็น NULL จนกว่าจะจ่ายเงิน
  status         TEXT NOT NULL DEFAULT 'pending_payment',
                                                 -- pending_payment, waiting, preparing, ready, picked_up
  payment_method TEXT,                           -- 'cash' หรือ 'transfer'
  total          INTEGER NOT NULL DEFAULT 0 CHECK (total >= 0),
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (shop_id, queue_date, queue_no)         -- คิวไม่ซ้ำในร้านและวันเดียวกัน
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