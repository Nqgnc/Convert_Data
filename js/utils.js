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

  // Tự động nhận diện +84, (+84), + 84 và thay bằng 0
  let cleaned = str.replace(/^\s*\(\s*\+?84\s*\)[\s.-]*/i, '0');
  cleaned = cleaned.replace(/^\s*\+?\s*84[\s.-]*/i, '0');

  let digits = cleaned.replace(/[^\d]/g, '');
  if (!digits) return "'" + str;

  // Nếu còn sót đầu số 84 dạng 84xxxxxxxxx (11 hoặc 12 số)
  if (/^84\d{9,10}$/.test(digits)) {
    digits = '0' + digits.substring(2);
  }

  // Nếu thiếu số 0 ở đầu (9 đến 11 số, ví dụ 912345678 hoặc 2363937979)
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

  if (!isNaN(str) && Number(str) > 20000 && Number(str) < 65000) {
    const utc_days = Math.floor(Number(str) - 25569);
    const utc_value = utc_days * 86400;
    const date_info = new Date(utc_value * 1000);
    const d = new Date(date_info.getFullYear(), date_info.getMonth(), date_info.getDate());
    return formatAsDDMMYYYY(d);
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
 * Trích xuất phần Tỉnh/Thành phố từ cột Address:
 * - Cấu trúc chuẩn: [phần phường xã/quận huyện], [phần tỉnh thành], [phần quốc gia (Vietnam)]
 * - Ngăn cách bằng dấu phẩy, tính từ "Vietnam" trở về trước -> phần ngay trước quốc gia chính là phần tỉnh thành
 * - Tự động loại bỏ các con số (mã bưu chính zip code như 560000, 70000, ...)
 */
function extractProvinceFromAddress(addressStr) {
  if (!addressStr) return '';
  const str = String(addressStr).trim();
  if (!str) return '';

  const rawParts = str.split(',').map(p => p.trim()).filter(Boolean);
  if (rawParts.length === 0) return '';

  let provinceSegment = '';

  // Nhận diện nếu phần tử cuối cùng là tên quốc gia (Vietnam, Việt Nam, VN...)
  const lastPart = rawParts[rawParts.length - 1].toLowerCase();
  const isCountry = lastPart === 'vietnam' || lastPart === 'việt nam' || lastPart === 'viet nam' || lastPart === 'vn';

  if (isCountry) {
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

  // Loại bỏ các con số (như mã bưu điện 560000, 70000, ...) và khoảng trắng thừa
  provinceSegment = provinceSegment.replace(/\d+/g, '').trim();

  return provinceSegment;
}

function normalizeProvinceName(nameStr) {
  if (!nameStr) return '';
  return String(nameStr)
    .toLowerCase()
    .replace(/^(thành phố|tỉnh|tp\.?)\s+/i, '')
    .trim();
}

/**
 * So khớp địa chỉ cột Address với một tỉnh thành được chọn
 * Chỉ so sánh phần tỉnh thành được trích xuất (KHÔNG xét tên khách sạn, phường xã, đường phố)
 */
function isAddressMatchingProvince(addressStr, targetProvinceName) {
  if (!addressStr || !targetProvinceName) return false;

  const provinceSegment = extractProvinceFromAddress(addressStr);
  if (!provinceSegment) return false;

  const cleanSeg = normalizeProvinceName(provinceSegment);
  const pDef = (typeof PROVINCES_63 !== 'undefined') ? PROVINCES_63.find(p => p.name === targetProvinceName) : null;
  const cleanTargetName = pDef ? normalizeProvinceName(pDef.name) : normalizeProvinceName(targetProvinceName);

  // 1. So khớp với tên tỉnh chính (hoặc dạng rút gọn "tỉnh X", "thành phố X")
  if (cleanSeg === cleanTargetName || cleanSeg.includes(cleanTargetName) || cleanTargetName.includes(cleanSeg)) {
    return true;
  }

  // 2. So khớp các tên gọi thông dụng / bí danh đặc thù của tỉnh thành
  const specialProvinceAliases = {
    "TP. Hồ Chí Minh": ["hồ chí minh", "ho chi minh", "tp.hcm", "tphcm", "sài gòn", "sai gon", "hcm"],
    "Bà Rịa - Vũng Tàu": ["bà rịa", "ba ria", "vũng tàu", "vung tau", "bà rịa - vũng tàu"],
    "Thừa Thiên Huế": ["thừa thiên huế", "thua thien hue", "huế", "hue"],
    "Khánh Hòa": ["khánh hòa", "khanh hoa", "nha trang"],
    "Kiên Giang": ["kiên giang", "kien giang", "phú quốc", "phu quoc"],
    "Lâm Đồng": ["lâm đồng", "lam dong", "đà lạt", "da lat"]
  };

  const aliases = specialProvinceAliases[targetProvinceName];
  if (aliases && aliases.some(a => cleanSeg === a || cleanSeg.includes(a))) {
    return true;
  }

  return false;
}

