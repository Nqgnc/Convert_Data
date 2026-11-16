/**
 * UTILITY FUNCTIONS & HELPERS
 * Hỗ trợ định dạng, thông báo, giao diện, bảo mật HTML
 */

// HIỂN THỊ TÊN TỆP HIỆN TẠI
function updateCurrentFileNameDisplay(name) {
  currentFileName = name || '';
  const textElem = document.getElementById('currentFileNameText');
  const badgeElem = document.getElementById('currentFileBadge');
  if (textElem) {
    textElem.textContent = currentFileName || '(Chưa nạp tệp)';
  }
  if (badgeElem) {
    badgeElem.title = currentFileName ? `Tệp đang xem xét: ${currentFileName}` : 'Chưa có tệp nào';
  }
}


// ĐỊNH DẠNG SỐ ĐIỆN THOẠI CHUẨN VIỆT NAM (DẤU ' PHÍA TRƯỚC CHO EXCEL)
function formatPhoneNumber(val) {
  if (val === null || val === undefined) return '';
  let str = String(val).trim();
  if (!str) return '';

  if (str.startsWith("'")) {
    str = str.substring(1).trim();
  }
  if (!str) return '';

  // Xử lý chuỗi gồm nhiều số điện thoại ngăn cách bởi dấu | (Ví dụ: '0345286906 | 0833390000)
  if (str.includes('|')) {
    const parts = str.split('|').map(p => {
      let pClean = p.trim();
      if (pClean.startsWith("'")) pClean = pClean.substring(1).trim();
      const formatted = formatSinglePhone(pClean);
      return formatted.startsWith("'") ? formatted.substring(1) : formatted;
    });
    return "'" + parts.join(' | ');
  }

  return formatSinglePhone(str);
}

function formatSinglePhone(str) {
  if (!str) return '';
  let s = str.trim();
  if (s.startsWith("'")) s = s.substring(1).trim();
  if (!s) return '';

  // 1. Chỉ khi có đầu +84 (hoặc (+84), + 84, (+ 84)) thì mới tự động chuyển đổi +84 thành 0
  const plus84Regex = /^\s*(\(\s*\+\s*84\s*\)|\+\s*84)[\s.-]*/i;
  if (plus84Regex.test(s)) {
    let remainder = s.replace(plus84Regex, '');
    let digits = remainder.replace(/[^\d]/g, '');
    if (!digits) return "'" + s;
    if (!digits.startsWith('0')) {
      digits = '0' + digits;
    }
    return "'" + digits;
  }

  // Nếu là số quốc tế khác bắt đầu bằng dấu + (không phải +84), giữ nguyên
  if (s.startsWith('+')) {
    return "'" + s;
  }

  // 2. Không có đầu +84: Lấy toàn bộ chữ số
  let digits = s.replace(/[^\d]/g, '');
  if (!digits) return "'" + s;

  // Nếu đã có số 0 ở đầu (ví dụ '0843883838' hoặc '0912345678') -> giữ nguyên
  if (digits.startsWith('0')) {
    return "'" + digits;
  }

  // Nếu thiếu số 0 ở đầu (9 đến 11 số từ 1-9, ví dụ 843883838 -> 0843883838, 912345678 -> 0912345678, 2438838388 -> 02438838388)
  if (/^[1-9]\d{8,10}$/.test(digits)) {
    digits = '0' + digits;
  }

  return "'" + digits;
}

// DATE FORMATTER

// CHUẨN HÓA ĐỊNH DẠNG NGÀY THÁNG SANG DD/MM/YYYY
function normalizeDateString(val) {
  if (val === null || val === undefined) return '';
  let str = String(val).trim();
  if (!str) return '';

  const cleanNumStr = str.replace(/^['"]|['"]$/g, '').trim();
  if (!isNaN(cleanNumStr) && cleanNumStr !== '' && Number(cleanNumStr) > 20000 && Number(cleanNumStr) < 65000) {
    const num = Number(cleanNumStr);
    const utc_days = Math.floor(num - 25569);
    const date_info = new Date(utc_days * 86400 * 1000);
    const day = String(date_info.getUTCDate()).padStart(2, '0');
    const month = String(date_info.getUTCMonth() + 1).padStart(2, '0');
    const year = date_info.getUTCFullYear();
    return `${day}/${month}/${year}`;
  }

  if (/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/.test(str)) {
    const parts = str.split(/[-/.\s]/);
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    return formatAsDDMMYYYY(new Date(y, m, d));
  }

  if (/^\d{1,2}[-/.]\d{1,2}[-/.]\d{4}/.test(str)) {
    const parts = str.split(/[-/.\s]/);
    let p1 = parseInt(parts[0], 10);
    let p2 = parseInt(parts[1], 10);
    let y = parseInt(parts[2], 10);

    if (p1 > 12) {
      return formatAsDDMMYYYY(new Date(y, p2 - 1, p1));
    } else if (p2 > 12) {
      return formatAsDDMMYYYY(new Date(y, p1 - 1, p2));
    } else {
      return formatAsDDMMYYYY(new Date(y, p2 - 1, p1));
    }
  }

  const parsed = Date.parse(str);
  if (!isNaN(parsed)) {
    return formatAsDDMMYYYY(new Date(parsed));
  }

  return str;
}


function formatAsDDMMYYYY(d) {
  if (!d || isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

// ========================================================
// CHUẨN HÓA CỘT ĐỌC AI (KẾT HỢP: NHẬN KÝ TỰ 'x' HOẶC NGÀY THÁNG NĂM DD/MM/YYYY)
// ========================================================
function normalizeAiReadValue(val) {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();
  if (!str || str === '-' || str === '—' || str === '(trống)') return '';
  
  // 1. Hướng 1: Nhận ký tự 'x' (không phân biệt chữ hoa hay thường)
  if (str.toLowerCase() === 'x' || str === '✓' || str === '✔') {
    return 'x';
  }
  
  // 2. Hướng 2: Nhận theo ngày, tháng, năm (chuẩn hóa sang DD/MM/YYYY)
  const dateStr = normalizeDateString(val);
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    return dateStr;
  }
  
  return str;
}

// TOAST NOTIFICATIONS

// THÔNG BÁO TOAST NỔI BẬT
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icon = type === 'success' ? '✅' : (type === 'error' ? '❌' : (type === 'warning' ? '⚠️' : 'ℹ️'));
  toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}


// CHUYỂN ĐỔI CHẾ ĐỘ SÁNG / TỐI
function toggleTheme() {
  const isDark = document.body.getAttribute('data-theme') === 'dark';
  if (isDark) {
    document.body.removeAttribute('data-theme');
    document.getElementById('themeBtn').textContent = '🌙';
    localStorage.setItem('theme', 'light');
  } else {
    document.body.setAttribute('data-theme', 'dark');
    document.getElementById('themeBtn').textContent = '☀️';
    localStorage.setItem('theme', 'dark');
  }
}


// DỰ PHÒNG SAO CHÉP VÀO CLIPBOARD
function copyUsingTextareaFallback(text, count) {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (successful) {
      showToast(`Đã sao chép thành công ${count} hàng dữ liệu JSON vào Clipboard!`, 'success');
    } else {
      showToast('Không thể tự động sao chép! Trình duyệt chặn quyền truy cập Clipboard.', 'error');
    }
  } catch (err) {
    showToast('Lỗi khi sao chép: ' + err.message, 'error');
  }
}


// BẢO VỆ XSS / ESCAPE HTML
function escapeHtml(text) {
  if (!text) return '';
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return String(text).replace(/[&<>"']/g, m => map[m]);
}


// ========================================================
// TRÍCH XUẤT VÀ SO KHỚP TỈNH THÀNH CHUẨN XÁC TỪ CỘT ADDRESS
// ========================================================
/**
 * Chuyển đổi chuỗi tiếng Việt có dấu thành không dấu (chữ thường)
 * Ví dụ: "Đà Nẵng" -> "da nang", "Việt Nam" -> "viet nam"
 */
function removeVietnameseTones(str) {
  if (!str) return '';
  let s = String(str);
  s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  s = s.replace(/[đĐ]/g, 'd');
  return s.toLowerCase().trim();
}

/**
 * Kiểm tra xem một đoạn văn bản có phải là tên quốc gia Việt Nam hay không
 * Nhận diện: Vietnam, Việt Nam, Viêt Nam, Viet Nam, VN (không phân biệt hoa/thường, có dấu hay không dấu)
 */
function isCountrySegment(part) {
  if (!part) return false;
  const noTones = removeVietnameseTones(part).replace(/[^a-z]/g, '');
  return noTones === 'vietnam' || noTones === 'vn';
}

/**
 * Trích xuất phần Tỉnh/Thành phố từ cột Address:
 * - Cấu trúc chuẩn: [phần phường xã/quận huyện], [phần tỉnh thành], [phần quốc gia (Vietnam/Việt Nam/Viet Nam...)]
 * - Nhận diện quốc gia: có dấu hoặc không dấu ("Viet Nam" = "Việt Nam")
 * - Lọc bỏ mọi số bưu chính zip code (ở đầu, ở cuối hoặc ở giữa: ví dụ "560000 Đà Nẵng" hay "Đà Nẵng 560000")
 * - Hỗ trợ cả chữ hoa, chữ thường (lower) và không dấu ("da nang", "Da Nang" = "Đà Nẵng")
 */
function extractProvinceFromAddress(addressStr) {
  if (!addressStr) return '';
  const str = String(addressStr).trim();
  if (!str) return '';

  const rawParts = str.split(',').map(p => p.trim()).filter(Boolean);
  if (rawParts.length === 0) return '';

  let provinceSegment = '';

  // Nhận diện nếu phần tử cuối cùng là tên quốc gia (Vietnam, Việt Nam, Viêt Nam, Viet Nam, VN...)
  const lastPart = rawParts[rawParts.length - 1];
  const hasCountryAtEnd = isCountrySegment(lastPart);

  if (hasCountryAtEnd) {
    if (rawParts.length >= 2) {
      // Lấy phần tử đứng ngay trước quốc gia
      provinceSegment = rawParts[rawParts.length - 2];
      // Nếu phần tử này chỉ chứa toàn số (mã zip bị tách riêng bằng dấu phẩy: "... Đà Nẵng, 560000, Vietnam")
      if (provinceSegment.replace(/[\d\s]/g, '') === '' && rawParts.length >= 3) {
        provinceSegment = rawParts[rawParts.length - 3];
      }
    } else {
      provinceSegment = rawParts[0];
    }
  } else {
    // Không có tên quốc gia ở cuối: lấy phần tử cuối cùng
    provinceSegment = rawParts[rawParts.length - 1];
    // Nếu phần tử cuối cùng chỉ chứa toàn số: lấy phần tử kế cuối
    if (provinceSegment.replace(/[\d\s]/g, '') === '' && rawParts.length >= 2) {
      provinceSegment = rawParts[rawParts.length - 2];
    }
  }

  // Tự động lọc bỏ số bưu chính dù nằm ở đầu ("560000 Đà Nẵng"), ở cuối ("Đà Nẵng 560000") hay ở giữa
  provinceSegment = provinceSegment.replace(/\d+/g, '').trim();

  // Trường hợp chuỗi địa chỉ không dùng dấu phẩy nhưng có đuôi Vietnam ở cuối
  if (!provinceSegment && hasCountryAtEnd && rawParts.length === 1) {
    provinceSegment = rawParts[0].replace(/\s*(viet\s*nam|việt\s*nam|viêt\s*nam|vietnam|vn)$/i, '').replace(/\d+/g, '').trim();
  }

  return provinceSegment;
}

function normalizeProvinceName(nameStr) {
  if (!nameStr) return '';
  return removeVietnameseTones(nameStr)
    .replace(/^(thanh pho|tinh|tp\.?)\s+/i, '')
    .trim();
}

/**
 * So khớp địa chỉ cột Address với một tỉnh thành được chọn
 * - Chỉ tập trung vào phần tỉnh thành được trích xuất từ cột Address
 * - Tự động nhận diện chữ thường, không dấu (Da Nang = Đà Nẵng, Viet Nam = Việt Nam)
 * - Lọc bỏ số bưu chính ở đầu hoặc cuối
 */
function isAddressMatchingProvince(addressStr, targetProvinceName) {
  if (!addressStr || !targetProvinceName) return false;

  const provinceSegment = extractProvinceFromAddress(addressStr);
  if (!provinceSegment) return false;

  const cleanSegNoTones = normalizeProvinceName(provinceSegment);
  const pDef = (typeof PROVINCES_63 !== 'undefined') ? PROVINCES_63.find(p => p.name === targetProvinceName) : null;
  const targetCleanNoTones = normalizeProvinceName(pDef ? pDef.name : targetProvinceName);

  // 1. So khớp trực tiếp (không phân biệt hoa/thường, không dấu/có dấu)
  if (cleanSegNoTones === targetCleanNoTones || cleanSegNoTones.includes(targetCleanNoTones) || targetCleanNoTones.includes(cleanSegNoTones)) {
    return true;
  }

  // 2. So khớp các tên gọi thông dụng / bí danh đặc thù của các tỉnh thành (không dấu)
  const specialProvinceAliases = {
    "TP. Hồ Chí Minh": ["ho chi minh", "tp.hcm", "tphcm", "sai gon", "hcm"],
    "Bà Rịa - Vũng Tàu": ["ba ria", "vung tau", "ba ria - vung tau"],
    "Thừa Thiên Huế": ["thua thien hue", "hue"],
    "Khánh Hòa": ["khanh hoa", "nha trang"],
    "Kiên Giang": ["kien giang", "phu quoc"],
    "Lâm Đồng": ["lam dong", "da lat"]
  };

  const aliases = specialProvinceAliases[targetProvinceName];
  if (aliases && aliases.some(a => {
    const normA = removeVietnameseTones(a);
    return cleanSegNoTones === normA || cleanSegNoTones.includes(normA);
  })) {
    return true;
  }

  return false;
}

/**
 * TRÍCH XUẤT PHƯỜNG/XÃ VÀ TỈNH/THÀNH TỰ ĐỘNG TỪ CỘT ADDRESS
 * Dành riêng cho bảng 28 cột của tab Nhà hàng.
 * - Tham chiếu cơ sở dữ liệu 34 tỉnh thành sau sáp nhập (VIETNAM_WARDS_34_DATA)
 * - Tỉnh thành: Lọc sạch mã bưu điện (dù đứng trước hay sau), chỉ lấy tên tỉnh thành.
 * - Phường xã: Ghi rõ loại hình ("Phường ...", "Xã ...", "Thị trấn ..."), hỗ trợ tên sáp nhập mới.
 * - Nếu cột Address để trống: Trả về rỗng cả 2 trường.
 */
function extractWardAndProvinceFromAddress(addressStr) {
  if (!addressStr || typeof addressStr !== 'string' || !addressStr.trim()) {
    return { ward: '', province: '' };
  }

  // 1. Trích xuất Tỉnh/Thành chuẩn (loại bỏ mã bưu chính, quốc gia)
  let foundProvince = '';
  const rawProvince = extractProvinceFromAddress(addressStr);
  if (rawProvince) {
    const rawClean = normalizeProvinceName(rawProvince);
    // So khớp với PROVINCES_63
    if (typeof PROVINCES_63 !== 'undefined') {
      const matched = PROVINCES_63.find(p => {
        const pClean = normalizeProvinceName(p.name);
        if (pClean === rawClean || rawClean.includes(pClean) || pClean.includes(rawClean)) return true;
        if (p.aliases && p.aliases.some(a => normalizeProvinceName(a) === rawClean || rawClean.includes(normalizeProvinceName(a)))) return true;
        return false;
      });
      if (matched) foundProvince = matched.name;
    }
    // So khớp với VIETNAM_WARDS_34_DATA nếu chưa tìm thấy
    if (!foundProvince && typeof VIETNAM_WARDS_34_DATA !== 'undefined') {
      for (const pName of Object.keys(VIETNAM_WARDS_34_DATA)) {
        const pDef = VIETNAM_WARDS_34_DATA[pName];
        const pClean = normalizeProvinceName(pName);
        if (pClean === rawClean || rawClean.includes(pClean) || pClean.includes(rawClean)) {
          foundProvince = pName;
          break;
        }
        if (pDef.aliases && pDef.aliases.some(a => normalizeProvinceName(a) === rawClean || rawClean.includes(normalizeProvinceName(a)))) {
          foundProvince = pName;
          break;
        }
      }
    }
    if (!foundProvince) {
      foundProvince = rawProvince.replace(/\d+/g, '').trim();
    }
  }

  // 2. Trích xuất Phường/Xã từ chuỗi địa chỉ
  let foundWard = '';
  const rawParts = addressStr.split(/[,;\n]+/).map(p => p.trim()).filter(Boolean);

  let wardSearchList = [];
  let mergedMap = {};

  const pLookupKey = foundProvince
    ? (typeof VIETNAM_WARDS_34_DATA !== 'undefined' && (VIETNAM_WARDS_34_DATA[foundProvince] ? foundProvince : (VIETNAM_WARDS_34_DATA[foundProvince.replace(/^TP\.?\s+/i, '')] ? foundProvince.replace(/^TP\.?\s+/i, '') : ('TP. ' + foundProvince))))
    : null;

  if (pLookupKey && typeof VIETNAM_WARDS_34_DATA !== 'undefined' && VIETNAM_WARDS_34_DATA[pLookupKey]) {
    const pData = VIETNAM_WARDS_34_DATA[pLookupKey];
    mergedMap = pData.merged_mapping || {};
    if (pData.districts) {
      for (const dName of Object.keys(pData.districts)) {
        wardSearchList.push(...pData.districts[dName]);
      }
    }
  } else if (typeof VIETNAM_WARDS_34_DATA !== 'undefined') {
    // Nếu chưa xác định được tỉnh, tìm trên toàn bộ danh mục 34 tỉnh
    for (const pName of Object.keys(VIETNAM_WARDS_34_DATA)) {
      const pData = VIETNAM_WARDS_34_DATA[pName];
      if (pData.merged_mapping) Object.assign(mergedMap, pData.merged_mapping);
      if (pData.districts) {
        for (const dName of Object.keys(pData.districts)) {
          wardSearchList.push(...pData.districts[dName]);
        }
      }
    }
  }

  // Duyệt các phân đoạn địa chỉ từ phải qua trái
  for (let i = rawParts.length - 1; i >= 0; i--) {
    let part = rawParts[i];
    part = part.replace(/\b\d{5,6}\b/g, '').trim();
    if (!part) continue;

    if (isCountrySegment(part)) continue;
    if (foundProvince && (normalizeProvinceName(part) === normalizeProvinceName(foundProvince) || normalizeProvinceName(part).includes(normalizeProvinceName(foundProvince)))) continue;

    // 2.1 So khớp part với merged_mapping trước
    for (const oldKey of Object.keys(mergedMap)) {
      const oldClean = removeVietnameseTones(oldKey).toLowerCase();
      const partClean = removeVietnameseTones(part).toLowerCase();
      if (partClean === oldClean || partClean.includes(oldClean)) {
        foundWard = mergedMap[oldKey];
        break;
      }
    }
    if (foundWard) break;

    // 2.2 So khớp part với wardSearchList
    const partClean = removeVietnameseTones(part).toLowerCase().replace(/^(phuong|p\.?|xa|x\.?|thi tran|tt\.?)\s+/i, '').trim();

    for (const w of wardSearchList) {
      const wShortClean = removeVietnameseTones(w.short_name).toLowerCase();
      const wFullClean = removeVietnameseTones(w.full_name).toLowerCase();

      if (partClean === wShortClean || partClean === wFullClean) {
        foundWard = w.full_name;
        break;
      }

      if (w.aliases && w.aliases.some(a => removeVietnameseTones(a).toLowerCase() === partClean)) {
        foundWard = w.full_name;
        break;
      }

      const rawPartLower = removeVietnameseTones(part).toLowerCase();
      if (rawPartLower.includes(wShortClean) && (rawPartLower.includes('phuong') || rawPartLower.includes('p.') || rawPartLower.includes('xa') || rawPartLower.includes('x.') || rawPartLower.includes('thi tran') || rawPartLower.includes('tt.'))) {
        foundWard = w.full_name;
        break;
      }
    }
    if (foundWard) break;
  }

  // 3. Fallback: Nếu database chưa có, nhưng trong chuỗi có ghi rõ tiền tố "Phường", "Xã", "Thị trấn"
  if (!foundWard) {
    const wardRegex = /(?:^|[\s,;])(Phường|P\.|Xã|X\.|Thị trấn|TT\.)\s+([^,;\n]+)/i;
    const match = addressStr.match(wardRegex);
    if (match) {
      let prefix = match[1].toLowerCase();
      let name = match[2].trim().replace(/\b\d{5,6}\b/g, '').trim();
      name = name.split(/[\s,]+/)[0];
      if (prefix.startsWith('p')) prefix = 'Phường';
      else if (prefix.startsWith('x')) prefix = 'Xã';
      else if (prefix.startsWith('t')) prefix = 'Thị trấn';
      foundWard = `${prefix} ${name}`;
    }
  }

  // Cuối cùng: Đảm bảo có tiền tố Phường/Xã/Thị trấn
  if (foundWard) {
    if (!foundWard.startsWith('Phường ') && !foundWard.startsWith('Xã ') && !foundWard.startsWith('Thị trấn ')) {
      foundWard = `Phường ${foundWard}`;
    }
  }

  return {
    ward: foundWard || '',
    province: foundProvince || ''
  };
}



/**
 * KIỂM TRA MỘT DÒNG CÓ KHỚP VỚI TỪ KHÓA TÌM KIẾM THEO CỘT CHỈ ĐỊNH HAY KHÔNG
 * targetCol:
 * - 'all': Tìm trên tất cả các cột
 * - 'name': Tên khách sạn (cells[0])
 * - 'email': Email (cells[1])
 * - 'phone': Phone (cells[2])
 * - 'category': CategoryName (cells[3])
 * - 'notes': Ghi Chú (cells[4])
 * - 'mail_mark': email (cells[7])
 * - 'address': Địa chỉ (cells[24])
 * - 'url': Url (cells[25])
 */
function isItemMatchingSearch(item, qLower, qNoTone, qDigits, targetCol) {
  if (!qLower) return true;
  if (!item || !item.cells) return false;

  const testVal = (val) => {
    if (val === null || val === undefined) return false;
    const cellStr = String(val).toLowerCase();
    if (cellStr.includes(qLower)) return true;
    if (qNoTone && typeof removeVietnameseTones === 'function') {
      if (removeVietnameseTones(cellStr).includes(qNoTone)) return true;
    }
    if (qDigits && qDigits.length >= 3) {
      const cellDigits = cellStr.replace(/[^\d]/g, '');
      if (cellDigits.includes(qDigits)) return true;
    }
    return false;
  };

  const col = targetCol || 'all';
  switch (col) {
    case 'name':
      return testVal(item.cells[0]);
    case 'email':
      return testVal(item.cells[1]);
    case 'phone':
      return testVal(item.cells[2]);
    case 'category':
      return testVal(item.cells[3]);
    case 'notes':
      return testVal(item.cells[4]);
    case 'mail_mark':
      return testVal(item.cells[7]);
    case 'address':
      return testVal(item.cells[24]);
    case 'url':
      return testVal(item.cells[25]);
    case 'all':
    default:
      return item.cells.some(c => testVal(c));
  }
}

/**
 * KIỂM TRA MỘT DÒNG CÓ BỊ ẨN BỞI BỘ LỌC BẢNG (ĐỊA CHỈ, PHÂN LOẠI, NHÂN VIÊN, TÌM KIẾM) HAY KHÔNG
 * Dùng để phân định ranh giới tuyệt đối giữa:
 * - Bảng hiển thị chính (Main Active Dataset): Chỉ gồm các dòng không bị lọc bởi bảng
 * - Tab "Bị ẩn do lọc bảng": Các dòng bị loại trừ bởi bộ lọc bảng (địa chỉ, phân loại, nhân viên, tìm kiếm)
 */
function isItemHiddenByTableFilters(item) {
  if (!item) return false;
  // Dòng được người dùng khôi phục thủ công hiển thị trên bảng
  if (item._forceVisible) return false;

  // 1. Lọc theo 63 tỉnh thành (Địa chỉ - cells[24])
  if (typeof selectedProvinces !== 'undefined' && selectedProvinces && selectedProvinces.size > 0 && typeof isAddressMatchingProvince === 'function') {
    const address = String((item.cells && item.cells[24]) || item.address || '').trim();
    const matchesAnyProvince = Array.from(selectedProvinces).some(p => isAddressMatchingProvince(address, p));
    if (!matchesAnyProvince) return true;
  }

  // 2. Lọc theo Phân loại (Category - cells[3])
  if (typeof filterCategoryVal !== 'undefined' && filterCategoryVal && item.cells && item.cells[3] !== filterCategoryVal) {
    return true;
  }

  // 3. Lọc theo Nhân viên gọi (Staff - cells[6])
  if (typeof filterStaffVal !== 'undefined' && filterStaffVal && item.cells && item.cells[6] !== filterStaffVal) {
    return true;
  }

  // 4. Lọc theo từ khóa tìm kiếm trên ô tìm kiếm chính (theo cột chỉ định hoặc tất cả)
  if (typeof searchQuery !== 'undefined' && searchQuery) {
    const qLower = searchQuery.toLowerCase();
    const qNoTone = (typeof removeVietnameseTones === 'function') ? removeVietnameseTones(qLower) : qLower;
    const qDigits = qLower.replace(/[^\d]/g, '');
    const targetCol = (typeof currentMainSearchColumn !== 'undefined') ? currentMainSearchColumn : 'all';
    const match = isItemMatchingSearch(item, qLower, qNoTone, qDigits, targetCol);
    if (!match) return true;
  }

  return false;
}

/**
 * LẤY TẬP DỮ LIỆU ĐANG HOẠT ĐỘNG TRÊN BẢNG CHÍNH (MAIN ACTIVE DATASET)
 * Toàn bộ các bộ lọc (Format, Trùng lặp, Smart Filter) CHỈ ĐƯỢC PHÉP
 * lấy tập dữ liệu này làm đối tượng áp dụng kiểm tra hoặc xóa,
 * tuyệt đối không xâm lấn vào các dòng thuộc tab "Bị ẩn do lọc bảng" hay các tab khác.
 */
function getMainActiveDataset() {
  if (typeof hotelDataset === 'undefined' || !Array.isArray(hotelDataset) || hotelDataset.length === 0) {
    return [];
  }
  return hotelDataset.filter(item => !isItemHiddenByTableFilters(item));
}

/**
 * LẤY SỐ THỨ TỰ (STT) CỦA DÒNG GỐC TRÙNG LẶP
 * - Dòng Trùng: lấy STT gốc từ dupPhoneFirstStt / dupEmailFirstStt / dupNameFirstStt / dupRootStt
 * - Dòng Gốc (isDupFirst): lấy chính STT ban đầu của dòng (originalStt)
 * - Mặc định: fallback về originalStt
 */
function getDupRootStt(item) {
  if (!item) return 999999;
  if (item.dupPhoneFirstStt) return item.dupPhoneFirstStt;
  if (item.dupEmailFirstStt) return item.dupEmailFirstStt;
  if (item.dupNameFirstStt) return item.dupNameFirstStt;
  if (item.dupRootStt) return item.dupRootStt;
  if (item.isDupFirst) return item.originalStt || 0;
  return item.originalStt || 999999;
}

