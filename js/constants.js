/**
 * CONSTANTS & CONFIGURATION
 * Khách sạn 26 cột & cấu hình chuẩn hóa
 */

const PROVINCES_63 = [
  { name: "An Giang", aliases: ["an giang", "long xuyên", "châu đốc"] },
  { name: "Bà Rịa - Vũng Tàu", aliases: ["bà rịa", "ba ria", "vũng tàu", "vung tau", "côn đảo"] },
  { name: "Bắc Giang", aliases: ["bắc giang", "bac giang"] },
  { name: "Bắc Kạn", aliases: ["bắc kạn", "bac kan", "bắc cạn", "bac can"] },
  { name: "Bạc Liêu", aliases: ["bạc liêu", "bac lieu"] },
  { name: "Bắc Ninh", aliases: ["bắc ninh", "bac ninh", "từ sơn"] },
  { name: "Bến Tre", aliases: ["bến tre", "ben tre"] },
  { name: "Bình Định", aliases: ["bình định", "binh dinh", "quy nhơn", "quy nhon", "an nhơn"] },
  { name: "Bình Dương", aliases: ["bình dương", "binh duong", "thủ dầu một", "dĩ an", "thuận an"] },
  { name: "Bình Phước", aliases: ["bình phước", "binh phuoc", "đồng xoài"] },
  { name: "Bình Thuận", aliases: ["bình thuận", "binh thuan", "phan thiết", "phan thiet", "mũi né", "mui ne"] },
  { name: "Cà Mau", aliases: ["cà mau", "ca mau"] },
  { name: "Cần Thơ", aliases: ["cần thơ", "can tho", "ninh kiều"] },
  { name: "Cao Bằng", aliases: ["cao bằng", "cao bang"] },
  { name: "Đà Nẵng", aliases: ["đà nẵng", "da nang", "ngũ hành sơn", "sơn trà", "hải châu"] },
  { name: "Đắk Lắk", aliases: ["đắk lắk", "dak lak", "đắc lắc", "dac lac", "buôn ma thuột", "buon ma thuot"] },
  { name: "Đắk Nông", aliases: ["đắk nông", "dak nong", "đắc nông", "dac nong", "gia nghĩa"] },
  { name: "Điện Biên", aliases: ["điện biên", "dien bien", "mường thanh"] },
  { name: "Đồng Nai", aliases: ["đồng nai", "dong nai", "biên hòa", "bien hoa", "long khánh"] },
  { name: "Đồng Tháp", aliases: ["đồng tháp", "dong thap", "cao lãnh", "sa đéc", "sa dec"] },
  { name: "Gia Lai", aliases: ["gia lai", "pleiku"] },
  { name: "Hà Giang", aliases: ["hà giang", "ha giang", "đồng văn"] },
  { name: "Hà Nam", aliases: ["hà nam", "ha nam", "phủ lý"] },
  { name: "Hà Nội", aliases: ["hà nội", "ha noi", "hanoi", "hoàn kiếm", "cầu giấy", "ba đình", "đống đa", "tây hồ"] },
  { name: "Hà Tĩnh", aliases: ["hà tĩnh", "ha tinh"] },
  { name: "Hải Dương", aliases: ["hải dương", "hai duong", "chí linh"] },
  { name: "Hải Phòng", aliases: ["hải phòng", "hai phong", "đồ sơn", "cát bà"] },
  { name: "Hậu Giang", aliases: ["hậu giang", "hau giang", "vị thanh"] },
  { name: "Hòa Bình", aliases: ["hòa bình", "hoa binh", "mai châu"] },
  { name: "Hưng Yên", aliases: ["hưng yên", "hung yen"] },
  { name: "Khánh Hòa", aliases: ["khánh hòa", "khanh hoa", "nha trang", "cam ranh"] },
  { name: "Kiên Giang", aliases: ["kiên giang", "kien giang", "phú quốc", "phu quoc", "rạch giá", "hà tiên"] },
  { name: "Kon Tum", aliases: ["kon tum", "kontum", "măng đen"] },
  { name: "Lai Châu", aliases: ["lai châu", "lai chau"] },
  { name: "Lâm Đồng", aliases: ["lâm đồng", "lam dong", "đà lạt", "da lat", "bảo lộc", "bao loc"] },
  { name: "Lạng Sơn", aliases: ["lạng sơn", "lang son"] },
  { name: "Lào Cai", aliases: ["lào cai", "lao cai", "sa pa", "sapa"] },
  { name: "Long An", aliases: ["long an", "tân an"] },
  { name: "Nam Định", aliases: ["nam định", "nam dinh"] },
  { name: "Nghệ An", aliases: ["nghệ an", "nghe an", "vinh", "cửa lò"] },
  { name: "Ninh Bình", aliases: ["ninh bình", "ninh binh", "tam cốc", "tràng an"] },
  { name: "Ninh Thuận", aliases: ["ninh thuận", "ninh thuan", "phan rang"] },
  { name: "Phú Thọ", aliases: ["phú thọ", "phu tho", "việt trì"] },
  { name: "Phú Yên", aliases: ["phú yên", "phu yen", "tuy hòa", "tuy hoa", "sông cầu"] },
  { name: "Quảng Bình", aliases: ["quảng bình", "quang binh", "đồng hới", "dong hoi", "phong nha"] },
  { name: "Quảng Nam", aliases: ["quảng nam", "quang nam", "hội an", "hoi an", "tam kỳ"] },
  { name: "Quảng Ngãi", aliases: ["quảng ngãi", "quang ngai", "lý sơn"] },
  { name: "Quảng Ninh", aliases: ["quảng ninh", "quang ninh", "hạ long", "ha long", "cẩm phả", "uông bí", "móng cái"] },
  { name: "Quảng Trị", aliases: ["quảng trị", "quang tri", "đông hà"] },
  { name: "Sóc Trăng", aliases: ["sóc trăng", "soc trang"] },
  { name: "Sơn La", aliases: ["sơn la", "son la", "mộc châu", "moc chau"] },
  { name: "Tây Ninh", aliases: ["tây ninh", "tay ninh"] },
  { name: "Thái Bình", aliases: ["thái bình", "thai binh"] },
  { name: "Thái Nguyên", aliases: ["thái nguyên", "thai nguyen", "sông công"] },
  { name: "Thanh Hóa", aliases: ["thanh hóa", "thanh hoa", "sầm sơn", "sam son"] },
  { name: "Thừa Thiên Huế", aliases: ["thừa thiên huế", "thừa thiên - huế", "thua thien hue", "huế", "hue"] },
  { name: "Tiền Giang", aliases: ["tiền giang", "tien giang", "mỹ tho"] },
  { name: "Trà Vinh", aliases: ["trà vinh", "tra vinh"] },
  { name: "Tuyên Quang", aliases: ["tuyên quang", "tuyen quang"] },
  { name: "Vĩnh Long", aliases: ["vĩnh long", "vinh long"] },
  { name: "Vĩnh Phúc", aliases: ["vĩnh phúc", "vinh phuc", "vĩnh yên", "tam đảo"] },
  { name: "Yên Bái", aliases: ["yên bái", "yen bai", "mù căng chải"] },
  { name: "TP. Hồ Chí Minh", aliases: ["hồ chí minh", "ho chi minh", "tp.hcm", "tphcm", "sài gòn", "sai gon", "hcm", "quận 1", "quận 3", "thủ đức"] }
];

// 26 CANONICAL COLUMNS
const SCHEMA_26 = [
  { id: 0,  key: 'hotel_name',   name: 'Tên khách sạn',               group: 'base',  badge: 'Cơ bản',  type: 'text',  width: '250px' },
  { id: 1,  key: 'email_addr',   name: 'Email:',                     group: 'base',  badge: 'Cơ bản',  type: 'email', width: '200px' },
  { id: 2,  key: 'phone',        name: 'Phone',                      group: 'base',  badge: 'Cơ bản',  type: 'phone', width: '130px' },
  { id: 3,  key: 'category',     name: 'CategoryName',               group: 'base',  badge: 'Cơ bản',  type: 'cat',   width: '160px' },
  { id: 4,  key: 'notes',        name: 'Ghi chú',                    group: 'base',  badge: 'Cơ bản',  type: 'text',  width: '200px' },
  { id: 5,  key: 'contact_date', name: 'Ngày tương tác',              group: 'base',  badge: 'Cơ bản',  type: 'date',  width: '130px' },
  { id: 6,  key: 'staff_name',   name: 'Tên nv gọi',                 group: 'base',  badge: 'Cơ bản',  type: 'staff', width: '150px' },

  { id: 7,  key: 'mail_mark',    name: 'Email',                      group: 'email', badge: 'Email',   type: 'mark',  width: '80px' },
  { id: 8,  key: 'mail_send',    name: 'Gửi email',                  group: 'email', badge: 'Email',   type: 'date',  width: '120px' },
  { id: 9,  key: 'mail_rem1',    name: 'Nhắc L1',                    group: 'email', badge: 'Email',   type: 'date',  width: '120px' },
  { id: 10, key: 'mail_rem2',    name: 'Nhắc lần 2',                 group: 'email', badge: 'Email',   type: 'date',  width: '120px' },
  { id: 11, key: 'mail_quote',   name: 'Ngày nhận Báo giá, Hợp đồng', group: 'email', badge: 'Email',   type: 'date',  width: '160px' },
  { id: 12, key: 'mail_up_ncc',  name: 'Ngày up TT NCC',             group: 'email', badge: 'Email',   type: 'date',  width: '130px' },
  { id: 13, key: 'mail_ai_read', name: 'Đọc AI',                     group: 'email', badge: 'Email',   type: 'ai-r',  width: '100px' },
  { id: 14, key: 'mail_ai_chk',  name: 'Kiểm tra dữ liệu AI',        group: 'email', badge: 'Email',   type: 'ai-c',  width: '120px' },

  { id: 15, key: 'zalo_mark',    name: 'Zalo',                       group: 'zalo',  badge: 'Zalo',    type: 'mark',  width: '80px' },
  { id: 16, key: 'zalo_send',    name: 'Gửi Zalo',                   group: 'zalo',  badge: 'Zalo',    type: 'date',  width: '120px' },
  { id: 17, key: 'zalo_rem1',    name: 'Nhắc L1',                    group: 'zalo',  badge: 'Zalo',    type: 'date',  width: '120px' },
  { id: 18, key: 'zalo_rem2',    name: 'Nhắc lần 2',                 group: 'zalo',  badge: 'Zalo',    type: 'date',  width: '120px' },
  { id: 19, key: 'zalo_quote',   name: 'Ngày nhận Báo giá, Hợp đồng', group: 'zalo',  badge: 'Zalo',    type: 'date',  width: '160px' },
  { id: 20, key: 'zalo_up_ncc',  name: 'Ngày up TT NCC',             group: 'zalo',  badge: 'Zalo',    type: 'date',  width: '130px' },
  { id: 21, key: 'zalo_ai_read', name: 'Đọc AI',                     group: 'zalo',  badge: 'Zalo',    type: 'ai-r',  width: '100px' },
  { id: 22, key: 'zalo_ai_chk',  name: 'Kiểm tra dữ liệu AI',        group: 'zalo',  badge: 'Zalo',    type: 'ai-c',  width: '120px' },

  { id: 23, key: 'other',        name: 'Khác',                       group: 'extra', badge: 'Khác',    type: 'text',  width: '180px' },
  { id: 24, key: 'address',      name: 'Address',                    group: 'extra', badge: 'Địa chỉ', type: 'text',  width: '240px' },
  { id: 25, key: 'url',          name: 'Url',                        group: 'extra', badge: 'Maps',    type: 'url',   width: '110px' }
];

// CẤU TRÚC 28 CỘT CHUẨN DÀNH RIÊNG CHO TAB NHÀ HÀNG (THÊM 2 CỘT: PHƯỜNG XÃ & TỈNH THÀNH)
const SCHEMA_28_RESTAURANT = [
  { id: 0,  key: 'restaurant_name', name: 'Tên nhà hàng',               group: 'base',  badge: 'Cơ bản',  type: 'text',  width: '250px' },
  { id: 1,  key: 'email_addr',      name: 'Email:',                     group: 'base',  badge: 'Cơ bản',  type: 'email', width: '200px' },
  { id: 2,  key: 'phone',           name: 'Phone',                      group: 'base',  badge: 'Cơ bản',  type: 'phone', width: '130px' },
  { id: 3,  key: 'category',        name: 'CategoryName',               group: 'base',  badge: 'Cơ bản',  type: 'cat',   width: '160px' },
  { id: 4,  key: 'notes',           name: 'Ghi chú',                    group: 'base',  badge: 'Cơ bản',  type: 'text',  width: '200px' },
  { id: 5,  key: 'contact_date',    name: 'Ngày tương tác',              group: 'base',  badge: 'Cơ bản',  type: 'date',  width: '130px' },
  { id: 6,  key: 'staff_name',      name: 'Tên nv gọi',                 group: 'base',  badge: 'Cơ bản',  type: 'staff', width: '150px' },

  { id: 7,  key: 'mail_mark',       name: 'Email',                      group: 'email', badge: 'Email',   type: 'mark',  width: '80px' },
  { id: 8,  key: 'mail_send',       name: 'Gửi email',                  group: 'email', badge: 'Email',   type: 'date',  width: '120px' },
  { id: 9,  key: 'mail_rem1',       name: 'Nhắc L1',                    group: 'email', badge: 'Email',   type: 'date',  width: '120px' },
  { id: 10, key: 'mail_rem2',       name: 'Nhắc lần 2',                 group: 'email', badge: 'Email',   type: 'date',  width: '120px' },
  { id: 11, key: 'mail_quote',      name: 'Ngày nhận Báo giá, Hợp đồng', group: 'email', badge: 'Email',   type: 'date',  width: '160px' },
  { id: 12, key: 'mail_up_ncc',     name: 'Ngày up TT NCC',             group: 'email', badge: 'Email',   type: 'date',  width: '130px' },
  { id: 13, key: 'mail_ai_read',    name: 'Đọc AI',                     group: 'email', badge: 'Email',   type: 'ai-r',  width: '100px' },
  { id: 14, key: 'mail_ai_chk',     name: 'Kiểm tra dữ liệu AI',        group: 'email', badge: 'Email',   type: 'ai-c',  width: '120px' },

  { id: 15, key: 'zalo_mark',       name: 'Zalo',                       group: 'zalo',  badge: 'Zalo',    type: 'mark',  width: '80px' },
  { id: 16, key: 'zalo_send',       name: 'Gửi Zalo',                   group: 'zalo',  badge: 'Zalo',    type: 'date',  width: '120px' },
  { id: 17, key: 'zalo_rem1',       name: 'Nhắc L1',                    group: 'zalo',  badge: 'Zalo',    type: 'date',  width: '120px' },
  { id: 18, key: 'zalo_rem2',       name: 'Nhắc lần 2',                 group: 'zalo',  badge: 'Zalo',    type: 'date',  width: '120px' },
  { id: 19, key: 'zalo_quote',      name: 'Ngày nhận Báo giá, Hợp đồng', group: 'zalo',  badge: 'Zalo',    type: 'date',  width: '160px' },
  { id: 20, key: 'zalo_up_ncc',     name: 'Ngày up TT NCC',             group: 'zalo',  badge: 'Zalo',    type: 'date',  width: '130px' },
  { id: 21, key: 'zalo_ai_read',    name: 'Đọc AI',                     group: 'zalo',  badge: 'Zalo',    type: 'ai-r',  width: '100px' },
  { id: 22, key: 'zalo_ai_chk',     name: 'Kiểm tra dữ liệu AI',        group: 'zalo',  badge: 'Zalo',    type: 'ai-c',  width: '120px' },

  { id: 23, key: 'other',           name: 'Khác',                       group: 'extra', badge: 'Khác',    type: 'text',  width: '180px' },
  { id: 24, key: 'address',         name: 'Address',                    group: 'extra', badge: 'Địa chỉ', type: 'text',  width: '240px' },
  { id: 25, key: 'ward',            name: 'Phường xã',                  group: 'extra', badge: 'Địa chỉ', type: 'text',  width: '180px' },
  { id: 26, key: 'province',        name: 'Tỉnh thành',                 group: 'extra', badge: 'Địa chỉ', type: 'text',  width: '160px' },
  { id: 27, key: 'url',             name: 'Url',                        group: 'extra', badge: 'Maps',    type: 'url',   width: '110px' }
];

const EXPORT_HEADERS = SCHEMA_26.map(col => col.name);
const EXPORT_HEADERS_RESTAURANT = SCHEMA_28_RESTAURANT.map(col => col.name);

function getActiveSchema() {
  if (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant') {
    return SCHEMA_28_RESTAURANT;
  }
  return SCHEMA_26;
}

function getActiveExportHeaders() {
  if (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant') {
    return EXPORT_HEADERS_RESTAURANT;
  }
  return EXPORT_HEADERS;
}

// 2 CỘT NHÓM LỊCH SỬ LỌC (CHỈ TỒN TẠI TRONG POPUP LỊCH SỬ LỌC, ĐƯỢC GHIM CỐ ĐỊNH TRONG HIỂN THỊ CHỦ ĐỘNG)
function getHistoryExtraColumns(isRes) {
  const baseCount = isRes ? 28 : 26;
  return [
    { id: baseCount,     key: 'history_quote',  name: 'Nhận HĐ báo giá', group: 'history', badge: 'Lịch sử', type: 'text', width: '130px', historyOnly: true },
    { id: baseCount + 1, key: 'history_reason', name: 'Nguyên nhân',     group: 'history', badge: 'Lịch sử', type: 'text', width: '200px', historyOnly: true }
  ];
}

// SCHEMA ĐẦY ĐỦ CHO HIỂN THỊ CHỦ ĐỘNG & COPY LỊCH SỬ LỌC (30 CỘT NHÀ HÀNG / 28 CỘT KHÁCH SẠN)
function getActiveDisplayFullSchema(wsType) {
  const isRes = (wsType !== undefined)
    ? (wsType === 'restaurant')
    : (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const mainSchema = isRes ? SCHEMA_28_RESTAURANT : SCHEMA_26;
  return [...mainSchema, ...getHistoryExtraColumns(isRes)];
}

// CÁC CỘT ĐƯỢC GHIM CỐ ĐỊNH LUÔN MỞ TRONG HIỂN THỊ CHỦ ĐỘNG (CỘT 0 + 2 CỘT LỊCH SỬ LỌC)
function getLockedDisplayColIds(wsType) {
  const isRes = (wsType !== undefined)
    ? (wsType === 'restaurant')
    : (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const baseCount = isRes ? 28 : 26;
  return [0, baseCount, baseCount + 1];
}

function ensureLockedDisplayCols(colSet, wsType) {
  const isRes = (wsType !== undefined)
    ? (wsType === 'restaurant')
    : (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const totalCols = isRes ? 30 : 28;
  const result = (colSet instanceof Set) ? colSet : new Set(Array.isArray(colSet) ? colSet : []);
  for (const id of Array.from(result)) {
    if (typeof id !== 'number' || id < 0 || id >= totalCols) {
      result.delete(id);
    }
  }
  getLockedDisplayColIds(isRes ? 'restaurant' : 'hotel').forEach(id => result.add(id));
  return result;
}


// CẤU HÌNH PHÂN TRANG
let pageSize = 50;
try {
  const savedPageSize = localStorage.getItem('preferred_page_size');
  if (savedPageSize === 'all') {
    pageSize = 999999;
  } else if (savedPageSize) {
    const parsedSize = parseInt(savedPageSize, 10);
    if (!isNaN(parsedSize) && parsedSize > 0) pageSize = parsedSize;
  }
} catch (e) {}

// CẤU HÌNH INDEXEDDB LƯU TRỮ
const DB_NAME = 'Hotel26DataDB';
const DB_VERSION = 1;
const STORE_NAME = 'hotel_items';

// BỘ BẢO VỆ THỤ ĐỘNG TỐI CAO (PASSIVE PROTECTION SYSTEM)
// Mặc định 4 cột gốc: 5 (Ngày tương tác), 11 (Ngày nhận Báo giá, Hợp đồng Email), 16 (Gửi Zalo), 19 (Ngày nhận Báo giá, Hợp đồng Zalo)
const DEFAULT_PASSIVE_PROTECT_IDS = [5, 11, 16, 19];

let activePassiveProtectColIds = new Set(DEFAULT_PASSIVE_PROTECT_IDS);

// Khôi phục từ localStorage nếu đã lưu cấu hình trước đó
try {
  const savedProtectIds = localStorage.getItem('active_passive_protect_col_ids');
  if (savedProtectIds) {
    const parsed = JSON.parse(savedProtectIds);
    if (Array.isArray(parsed) && parsed.length >= 0) {
      activePassiveProtectColIds = new Set(parsed.map(Number));
    }
  }
} catch (e) {
  console.warn('Lỗi khi đọc active_passive_protect_col_ids từ localStorage:', e);
}

function getActivePassiveProtectConfig() {
  return SCHEMA_26.filter(col => activePassiveProtectColIds.has(col.id));
}

let PASSIVE_PROTECT_CONFIG = getActivePassiveProtectConfig();

function refreshPassiveProtectConfig() {
  PASSIVE_PROTECT_CONFIG = getActivePassiveProtectConfig();
}

function isAllPassiveProtectDisabled() {
  if (typeof activePassiveProtectColIds === 'undefined' || !activePassiveProtectColIds) return false;
  return activePassiveProtectColIds.size === 0;
}
