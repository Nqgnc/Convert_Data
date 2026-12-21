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
 * Áp dụng mô hình phân tầng đảo chiều (Top-Down Cascade Engine)
 * Khai thác trực tiếp từ cơ sở dữ liệu 34 tỉnh thành sau sáp nhập (Nghị quyết 388/NQ-UBTVQH16)
 * - Tỉnh/Thành: Lọc sạch mã bưu điện, chỉ lấy tên tỉnh thành chuẩn theo 34 tỉnh.
 * - Phường/Xã: Ghi rõ loại hình ("Phường ...", "Xã ...", "Đặc khu ..."), giải quyết chính xác các xã/phường sau sáp nhập.
 * - Nếu cột Address rỗng hoặc không xác định được: Để trống ''.
 */
let _cachedUnitsIndex = null;

function _initUnitsIndex() {
  if (_cachedUnitsIndex) return _cachedUnitsIndex;

  const rawProvs = (typeof VIETNAM_PROVINCES_34 !== 'undefined') ? VIETNAM_PROVINCES_34 : ((typeof window !== 'undefined' && window.VIETNAM_PROVINCES_34) ? window.VIETNAM_PROVINCES_34 : []);
  const rawWards = (typeof VIETNAM_WARDS_34 !== 'undefined') ? VIETNAM_WARDS_34 : ((typeof window !== 'undefined' && window.VIETNAM_WARDS_34) ? window.VIETNAM_WARDS_34 : {});
  const rawAliases = (typeof PROVINCE_ALIASES_34 !== 'undefined') ? PROVINCE_ALIASES_34 : ((typeof window !== 'undefined' && window.PROVINCE_ALIASES_34) ? window.PROVINCE_ALIASES_34 : []);

  const provByCode = {};
  rawProvs.forEach(p => {
    provByCode[p.code] = p;
  });

  const cleanAliases = rawAliases.map(pa => ({
    alias: pa.alias,
    aliasClean: removeVietnameseTones(pa.alias),
    code: pa.code
  })).sort((a, b) => b.alias.length - a.alias.length);

  const cleanWardsByProv = {};
  Object.keys(rawWards).forEach(code => {
    cleanWardsByProv[code] = rawWards[code].map(w => ({
      code: w.c,
      name: w.n,
      fullName: w.f,
      nameClean: removeVietnameseTones(w.n),
      fullNameClean: removeVietnameseTones(w.f),
      codeName: w.cn,
      postal: w.p
    }));
  });

  _cachedUnitsIndex = {
    provByCode,
    cleanAliases,
    cleanWardsByProv
  };
  return _cachedUnitsIndex;
}

function extractWardAndProvinceFromAddress(addressStr) {
  if (!addressStr || typeof addressStr !== 'string' || !addressStr.trim()) {
    return { ward: '', province: '' };
  }

  const index = _initUnitsIndex();
  const rawClean = addressStr.normalize ? addressStr.normalize('NFC').trim() : addressStr.trim();

  // Tách các phân đoạn theo dấu phẩy, chấm phẩy, gạch chéo
  const rawSegments = rawClean
    .split(/[,;\n]+/)
    .map(s => s.trim())
    .filter(Boolean);

  if (rawSegments.length === 0) {
    return { ward: '', province: '' };
  }

  // Loại bỏ phân đoạn quốc gia ở cuối (Vietnam, Việt Nam, VN)
  const segments = [];
  for (let i = 0; i < rawSegments.length; i++) {
    const s = rawSegments[i];
    const sLower = s.toLowerCase();
    if (i === rawSegments.length - 1 && (sLower === 'vietnam' || sLower === 'việt nam' || sLower === 'vn')) {
      continue;
    }
    segments.push(s);
  }

  if (segments.length === 0) {
    return { ward: '', province: '' };
  }

  // BƯỚC 1: XÁC ĐỊNH TỈNH / THÀNH PHỐ (TOP-DOWN)
  let matchedProv = null;

  // 1.1: Quét từ phải sang trái các phân đoạn cuối để tìm Tỉnh/Thành
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i];
    const segNoZip = seg.replace(/\b\d{4,6}\b/g, '').trim();
    const segClean = removeVietnameseTones(segNoZip);

    for (const pa of index.cleanAliases) {
      if (segClean === pa.aliasClean || segClean.endsWith(' ' + pa.aliasClean) || segClean.startsWith(pa.aliasClean + ' ')) {
        matchedProv = index.provByCode[pa.code];
        break;
      }
    }
    if (matchedProv) break;

    for (const pa of index.cleanAliases) {
      if (pa.aliasClean.length >= 4 && segClean.includes(pa.aliasClean)) {
        matchedProv = index.provByCode[pa.code];
        break;
      }
    }
    if (matchedProv) break;
  }

  // 1.2: Nếu chưa tìm thấy tỉnh, quét toàn bộ chuỗi địa chỉ từ cuối lên
  if (!matchedProv) {
    const fullClean = removeVietnameseTones(rawClean);
    for (const pa of index.cleanAliases) {
      if (pa.aliasClean.length >= 4 && fullClean.includes(pa.aliasClean)) {
        matchedProv = index.provByCode[pa.code];
        break;
      }
    }
  }

  const resultProvince = matchedProv ? matchedProv.name : '';

  // BƯỚC 2: XÁC ĐỊNH PHƯỜNG / XÃ TRONG PHẠM VI TỈNH ĐÃ TÌM ĐƯỢC
  let resultWard = '';

  let targetWards = [];
  if (matchedProv && index.cleanWardsByProv[matchedProv.code]) {
    targetWards = index.cleanWardsByProv[matchedProv.code];
  } else {
    targetWards = Object.values(index.cleanWardsByProv).flat();
  }

  // Sắp xếp các phân đoạn ứng viên (loại trừ phân đoạn chứa tỉnh thành đã khớp)
  const wardCandidateSegments = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const segClean = removeVietnameseTones(seg);
    if (matchedProv) {
      const provNameClean = removeVietnameseTones(matchedProv.name);
      const provFullClean = removeVietnameseTones(matchedProv.fullName);
      if (segClean === provNameClean || segClean === provFullClean) {
        continue;
      }
    }
    wardCandidateSegments.push({ seg, index: i });
  }

  let bestWardMatch = null;
  const wardRegex = /(?:^|[\s,;])(Phường|P\.|P|Xã|X\.|X|Đặc khu|Thị trấn|TT\.)\s+([^,;\n]+)/i;

  // PASS 1: Kiểm tra phân đoạn có tiền tố rõ ràng khớp trực tiếp với DB
  for (const item of wardCandidateSegments) {
    const seg = item.seg;
    const match = seg.match(wardRegex);
    if (match) {
      let detectedName = match[2].trim().replace(/\b\d{4,6}\b/g, '').trim();
      detectedName = detectedName.split(/\b(Quận|Huyện|Thị xã|TX|TP|Thành phố|Tỉnh)\b/i)[0].trim();
      const detectedClean = removeVietnameseTones(detectedName);

      for (const w of targetWards) {
        const isNum = /^\d+$/.test(detectedName);
        if (isNum) {
          const wDigits = w.name.replace(/[^\d]/g, '');
          if (wDigits && parseInt(wDigits, 10) === parseInt(detectedName, 10)) {
            bestWardMatch = { ward: w.fullName, priority: 1, index: item.index };
            break;
          }
        }

        if (w.nameClean === detectedClean || w.fullNameClean === removeVietnameseTones(seg)) {
          bestWardMatch = { ward: w.fullName, priority: 1, index: item.index };
          break;
        }

        if (detectedClean.length >= 3 && (w.nameClean.startsWith(detectedClean) || detectedClean.startsWith(w.nameClean))) {
          bestWardMatch = { ward: w.fullName, priority: 2, index: item.index };
          break;
        }
      }
      if (bestWardMatch) break;
    }
  }

  // PASS 2: So khớp tên riêng rẽ với w.name trong DB (ví dụ: "Hải Châu", "Ngũ Hành Sơn", "Hòa Cường", "Bà Nà", "Côn Đảo")
  if (!bestWardMatch) {
    const candidateMatches = [];

    for (const item of wardCandidateSegments) {
      let rawSeg = item.seg.replace(/\b\d{4,6}\b/g, '').trim();
      rawSeg = rawSeg.split(/\b(Quận|Huyện|Thị xã|TX|TP|Thành phố|Tỉnh)\b/i)[0].trim();
      const segClean = removeVietnameseTones(rawSeg);
      if (!segClean || segClean.length < 2) continue;

      for (const w of targetWards) {
        if (/^\d+$/.test(w.nameClean)) continue;

        if (segClean === w.nameClean || segClean === w.fullNameClean) {
          candidateMatches.push({
            ward: w.fullName,
            priority: 3,
            index: item.index
          });
          break;
        }

        if (w.nameClean.length >= 4 && segClean.includes(w.nameClean)) {
          candidateMatches.push({
            ward: w.fullName,
            priority: 4,
            index: item.index
          });
          break;
        }
      }
    }

    if (candidateMatches.length > 0) {
      // Ưu tiên khớp chính xác (priority 3 > 4), sau đó ưu tiên index nhỏ hơn (nằm trước, gần tên đường hơn quận/huyện)
      candidateMatches.sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        return a.index - b.index;
      });
      bestWardMatch = candidateMatches[0];
    }
  }

  // PASS 3: Fallback nếu trong địa chỉ có ghi rõ tiền tố ("Phường Bến Nghé", "Phường 12")
  if (!bestWardMatch) {
    for (const item of wardCandidateSegments) {
      const match = item.seg.match(wardRegex);
      if (match) {
        let prefix = match[1].toLowerCase();
        let name = match[2].trim().replace(/\b\d{4,6}\b/g, '').trim();
        name = name.split(/\b(Quận|Huyện|Thị xã|TX|TP|Thành phố|Tỉnh)\b/i)[0].trim().replace(/[,;.\-]+$/, '').trim();
        if (name) {
          if (prefix.startsWith('p')) prefix = 'Phường';
          else if (prefix.startsWith('x')) prefix = 'Xã';
          else if (prefix.startsWith('đ') || prefix.startsWith('d')) prefix = 'Đặc khu';
          else if (prefix.startsWith('t')) prefix = 'Thị trấn';

          if (!/^\d+$/.test(name)) {
            name = name.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
          }
          bestWardMatch = {
            ward: prefix + ' ' + name,
            priority: 5,
            index: item.index
          };
          break;
        }
      }
    }
  }

  // PASS 4: Mã bưu điện 5 số cấp xã
  if (!bestWardMatch) {
    const fiveDigitMatches = rawClean.match(/\b\d{5}\b/g);
    if (fiveDigitMatches) {
      for (const zip of fiveDigitMatches) {
        const found = targetWards.find(w => w.postal === zip);
        if (found) {
          bestWardMatch = { ward: found.fullName, priority: 6, index: 0 };
          break;
        }
      }
    }
  }

  if (bestWardMatch) {
    resultWard = bestWardMatch.ward;
  }

  return {
    ward: resultWard,
    province: resultProvince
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
/**
 * KIỂM TRA CHUỖI CÓ CHỨA DẤU TIẾNG VIỆT HAY KHÔNG
 * Hỗ trợ nhận diện chính xác các nguyên âm có dấu và chữ đ/Đ
 */
function hasVietnameseDiacritics(str) {
  if (!str) return false;
  const norm = str.normalize ? str.normalize('NFC') : str;
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(norm);
}

/**
 * SO KHỚP CHUỖI TÌM KIẾM THEO PHƯƠNG ÁN PHÂN TẦNG TIẾNG VIỆT THÔNG MINH
 * - Nhánh A (Có dấu): Khớp chính xác 100% theo dấu tiếng Việt (Accent-Sensitive), tuyệt đối không xóa dấu.
 * - Nhánh B (Không dấu): Khớp không dấu có kiểm tra ranh giới âm tiết (Word Boundary), tránh lọt từ khác.
 * - Hỗ trợ so khớp chuỗi số cho số điện thoại (qDigits).
 */
function matchVietnameseSearch(cellVal, searchQuery, qDigits) {
  if (cellVal === null || cellVal === undefined) return false;
  if (!searchQuery) return true;

  const targetStr = (String(cellVal).normalize ? String(cellVal).normalize('NFC') : String(cellVal)).toLowerCase();
  const qStr = (String(searchQuery).normalize ? String(searchQuery).normalize('NFC') : String(searchQuery)).toLowerCase().trim();
  if (!qStr) return true;

  // 1. So khớp chữ số (nếu có chuỗi số >= 3 ký tự, vd SĐT)
  if (qDigits && qDigits.length >= 3) {
    const cellDigits = targetStr.replace(/[^\d]/g, '');
    if (cellDigits.includes(qDigits)) return true;
  }

  // 2. Kiểm tra từ khóa có dấu tiếng Việt hay không
  const isAccented = hasVietnameseDiacritics(qStr);

  if (isAccented) {
    // NHÁNH A: TỪ KHÓA CÓ DẤU -> Bắt buộc khớp chính xác có dấu (Accent-Sensitive)
    // Tuyệt đối không xóa dấu!
    return targetStr.includes(qStr);
  }

  // NHÁNH B: TỪ KHÓA KHÔNG DẤU
  const stripTones = (typeof removeVietnameseTones === 'function') ? removeVietnameseTones : (s => s);
  const targetNoTone = stripTones(targetStr);
  const qNoTone = stripTones(qStr);

  // Nếu từ khóa có khoảng trắng hoặc có độ dài >= 5 ký tự (vd: "da nang", "pizza", "buffet", "lotteria")
  if (qNoTone.includes(' ') || qNoTone.length >= 5) {
    return targetNoTone.includes(qNoTone) || targetStr.includes(qStr);
  }

  // Với từ khóa ngắn (< 5 ký tự, vd: "pho", "ca", "ba", "an")
  // Bắt buộc kiểm tra ranh giới từ để "pho" không dính sang "phong", "photo"
  const escapedQNoTone = qNoTone.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const boundaryRegex = new RegExp('(^|[^a-z0-9])' + escapedQNoTone + '([^a-z0-9]|$)', 'i');
  return boundaryRegex.test(targetNoTone);
}

/**
 * TÌM KIẾM TRÊN CÁC CỘT DỮ LIỆU CỦA MỘT DÒNG
 * - 'all': tìm trên tất cả các cột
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
    return matchVietnameseSearch(val, qLower, qDigits);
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
    case 'url': {
      const urlIdx = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant') ? 27 : 25;
      return testVal(item.cells[urlIdx]);
    }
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
  if (typeof selectedCategories !== 'undefined' && selectedCategories && selectedCategories.size > 0) {
    const itemCat = String((item.cells && item.cells[3]) || '').trim();
    const isEmpty = (!itemCat || itemCat === '-' || itemCat === '');
    const matched = (isEmpty && selectedCategories.has('__EMPTY__')) || (!isEmpty && selectedCategories.has(itemCat));
    if (!matched) {
      return true;
    }
  } else if (typeof filterCategoryVal !== 'undefined' && filterCategoryVal && item.cells && item.cells[3] !== filterCategoryVal) {
    return true;
  }

  // 2.1 Lọc theo Dữ liệu mục tiêu (khi Hiển thị dữ liệu mục tiêu BẬT)
  if (typeof isTargetDataFilterEnabled !== 'undefined' && isTargetDataFilterEnabled && typeof activeTargetColIds !== 'undefined' && activeTargetColIds && activeTargetColIds.size > 0) {
    const mainColLimit = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant') ? 28 : 26;
    const applicableMainTargets = Array.from(activeTargetColIds).filter(colId =>
      colId < mainColLimit && (!activeDisplayColIds || activeDisplayColIds.has(colId))
    );
    if (applicableMainTargets.length > 0) {
      let hasTargetData = false;
      for (const colId of applicableMainTargets) {
        const cellVal = item.cells ? item.cells[colId] : undefined;
        if (cellVal !== undefined && cellVal !== null) {
          const s = String(cellVal).trim();
          if (s !== '' && s !== '-') {
            hasTargetData = true;
            break;
          }
        }
      }
      if (!hasTargetData) return true;
    }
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
  if (item.dupAddressFirstStt) return item.dupAddressFirstStt;
  if (item.dupNameFirstStt) return item.dupNameFirstStt;
  if (item.dupRootStt) return item.dupRootStt;
  if (item.isDupFirst) return item.originalStt || 0;
  return item.originalStt || 999999;
}

/**
 * MÀU SẮC QUY ĐỊNH CHO HÌNH TRÒN CẢNH BÁO LỌC BỊ ĐỘNG
 * - Đỏ tươi (#FF0000): Tên nhà hàng -> "Nhà cung cấp không phù hợp"
 * - Vàng (#FFD700): CategoryName -> "Loại hình không phù hợp"
 * - Tím xanh (#8A2BE2): Address -> "Địa điểm không phù hợp"
 */
const PASSIVE_WARNING_COLORS = {
  supplier: '#FF0000',
  category: '#FFD700',
  address: '#8A2BE2'
};

/**
 * TÍNH TOÁN BACKGROUND CHO HÌNH TRÒN CẢNH BÁO
 * - 1 cảnh báo: Toàn bộ hình tròn 1 màu
 * - 2 cảnh báo: Chia 2 nửa bằng nhau (180deg / 180deg)
 * - 3 cảnh báo: Chia 3 phần bằng nhau (120deg / 120deg / 120deg)
 */
function getPassiveCircleBackground(reasons) {
  if (!reasons || !Array.isArray(reasons) || reasons.length === 0) return 'transparent';

  const colorList = [];
  const seenTypes = new Set();
  for (const r of reasons) {
    const t = r.type || 'supplier';
    if (!seenTypes.has(t)) {
      seenTypes.add(t);
      colorList.push(PASSIVE_WARNING_COLORS[t] || '#FF0000');
    }
  }

  if (colorList.length === 1) {
    return colorList[0];
  } else if (colorList.length === 2) {
    return `conic-gradient(${colorList[0]} 0deg 180deg, ${colorList[1]} 180deg 360deg)`;
  } else if (colorList.length >= 3) {
    return `conic-gradient(${colorList[0]} 0deg 120deg, ${colorList[1]} 120deg 240deg, ${colorList[2]} 240deg 360deg)`;
  }
  return '#FF0000';
}

if (typeof window !== 'undefined') {
  window.hasVietnameseDiacritics = hasVietnameseDiacritics;
  window.matchVietnameseSearch = matchVietnameseSearch;
}

