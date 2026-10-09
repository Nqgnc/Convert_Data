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

