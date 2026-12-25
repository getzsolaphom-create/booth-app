// ข้อมูลตัวอย่าง 10 ร้าน ร้านละ 5 เมนู ชื่อเมนูไม่ซ้ำกัน
// ราคาเป็นกีบ (LAK)
const SHOPS = [
  {
    name: 'ร้านลาบ',
    accepts_cash: 1,
    accepts_transfer: 1,
    menus: [
      { name: 'ລາບໄກ່', price: 20000 },
      { name: 'ລາບຫມູ', price: 25000 },
      { name: 'ລາບງົວ', price: 30000 },
      { name: 'ລາບປາ', price: 25000 },
      { name: 'ລາບເປັດ', price: 28000 },
    ],
  },
  {
    name: 'ร้านตำ',
    accepts_cash: 1,
    accepts_transfer: 0,
    menus: [
      { name: 'ຕຳໝາກຫຸ່ງ', price: 15000 },
      { name: 'ຕຳໄທ', price: 18000 },
      { name: 'ຕຳປູ', price: 20000 },
      { name: 'ຕຳຖົ່ວ', price: 15000 },
      { name: 'ຕຳປາແດກ', price: 18000 },
    ],
  },
  {
    name: 'ร้านข้าวปุ้น',
    accepts_cash: 1,
    accepts_transfer: 1,
    menus: [
      { name: 'ຂ້າວປຸ້ນນ້ຳຢາ', price: 15000 },
      { name: 'ຂ້າວປຸ້ນນ້ຳເຜັດ', price: 15000 },
      { name: 'ຂ້າວປຸ້ນນ້ຳງົວ', price: 20000 },
      { name: 'ຂ້າວປຸ້ນນ້ຳປາ', price: 18000 },
      { name: 'ຂ້າວປຸ້ນແຄບ', price: 10000 },
    ],
  },
  {
    name: 'ร้านเข้าจี่',
    accepts_cash: 1,
    accepts_transfer: 1,
    menus: [
      { name: 'ເຂົ້າຈີ່ໄຂ່', price: 10000 },
      { name: 'ເຂົ້າຈີ່ໝູ', price: 15000 },
      { name: 'ເຂົ້າຈີ່ປາກະປອງ', price: 15000 },
      { name: 'ເຂົ້າຈີ່ຜັກ', price: 8000 },
      { name: 'ເຂົ້າຈີ່ໄກ່', price: 12000 },
    ],
  },
  {
    name: 'ร้านเฝີ',
    accepts_cash: 0,
    accepts_transfer: 1,
    menus: [
      { name: 'ເຝີຫມູ', price: 18000 },
      { name: 'ເຝີໄກ່', price: 18000 },
      { name: 'ເຝີງົວ', price: 22000 },
      { name: 'ເຝີຜັກ', price: 12000 },
      { name: 'ເຝີໄຂ່', price: 15000 },
    ],
  },
  {
    name: 'ร้านกาแฟ',
    accepts_cash: 1,
    accepts_transfer: 1,
    menus: [
      { name: 'ກາເຟລາວເຢັນ', price: 15000 },
      { name: 'ກາເຟລາວຮ້ອນ', price: 12000 },
      { name: 'ຊາມະນາວ', price: 10000 },
      { name: 'ນ້ຳໝາກໄມ້ປັ່ນ', price: 18000 },
      { name: 'ນ້ຳເປົ່າ', price: 5000 },
    ],
  },
  {
    name: 'ร้านขนม',
    accepts_cash: 1,
    accepts_transfer: 0,
    menus: [
      { name: 'ຂົນມຄົກ', price: 10000 },
      { name: 'ຂົນມເບື້ອງ', price: 8000 },
      { name: 'ຂົນມຈີບ', price: 10000 },
      { name: 'ຂົນມປັງ', price: 12000 },
      { name: 'ຂົນມກ້ວຍແຂກ', price: 8000 },
    ],
  },
  {
    name: 'ร้านหมูปิ้ง',
    accepts_cash: 1,
    accepts_transfer: 1,
    menus: [
      { name: 'ຫມູປີ້ງ', price: 15000 },
      { name: 'ໄກ່ປີ້ງ', price: 20000 },
      { name: 'ປີກໄກ່ປີ້ງ', price: 15000 },
      { name: 'ໄສ້ກອກ', price: 15000 },
      { name: 'ປາປີ້ງ', price: 25000 },
    ],
  },
  {
    name: 'ร้านแกง',
    accepts_cash: 1,
    accepts_transfer: 1,
    menus: [
      { name: 'ແກງອ່ອມໄກ່', price: 20000 },
      { name: 'ແກງໜໍ່ໄມ້', price: 15000 },
      { name: 'ແກງເຜັດປາ', price: 22000 },
      { name: 'ຕົ້ມຈືດຫມູ', price: 18000 },
      { name: 'ແກງຜັກລວກ', price: 12000 },
    ],
  },
  {
    name: 'ร้านเค้ก',
    accepts_cash: 0,
    accepts_transfer: 1,
    menus: [
      { name: 'ເຄ້ກຊັອກໂກແລັດ', price: 35000 },
      { name: 'ເຄ້ກວານິລາ', price: 30000 },
      { name: 'ຄຸກກີ້ຊັອກໂກແລັດ', price: 10000 },
      { name: 'ບຣາວນີ່', price: 15000 },
      { name: 'ຊູຄຣີມ', price: 12000 },
    ],
  },
];

module.exports = SHOPS;