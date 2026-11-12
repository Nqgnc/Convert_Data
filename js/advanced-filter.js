/**
 * ADVANCED FILTER ENGINE (TAB LỌC NÂNG CAO)
 * - Tông màu chủ đạo: Xanh lá cây (Emerald Green)
 * - Cấu trúc: Bản sao chuyên biệt của Trang chủ, giữ lại các chức năng:
 *   + Kéo thả tệp Excel/CSV/JSON
 *   + Bảng điều khiển & thao tác dữ liệu
 *   + Các ô thể hiện số liệu thống kê
 *   + Khối Quản lý trùng lặp
 *   + Bảng dữ liệu 26 cột chuẩn với tìm kiếm, phân trang, lọc nâng cao
 * - QUY TẮC BẢO VỆ DỮ LIỆU THỤ ĐỘNG ĐẶC BIỆT:
 *   Chỉ có DUY NHẤT 4 cột được bảo vệ thụ động (🛡️):
 *   1. Cột 11: Ngày nhận báo giá, hợp đồng (gmail/email)
 *   2. Cột 12: Ngày up TT NCC (gmail/email)
 *   3. Cột 19: Ngày nhận báo giá, hợp đồng (zalo)
 *   4. Cột 20: Ngày up TT NCC (zalo)
 *   Cơ sở có dữ liệu ở 1 trong 4 cột này sẽ được gắn khiên 🛡️ và TUYỆT ĐỐI KHÔNG BỊ XÓA khi lọc trùng.
 *
 * - QUY TẮC THAO TÁC CHUỘT:
 *   + Nhấp chuột trái 1 lần: Chọn / bỏ chọn dòng dữ liệu.
 *   + Nhấp chuột phải 1 lần: Chỉnh sửa trực tiếp (kèm passive bulk edit nếu nhiều dòng đang chọn).
 *   + Nhấp đôi: Vô hiệu hóa hoàn toàn.
 */

// CẤU HÌNH 4 CỘT BẢO VỆ THỤ ĐỘNG DUY NHẤT CỦA TAB LỌC NÂNG CAO
const ADV_PASSIVE_PROTECT_CONFIG = [
  { id: 11, name: 'Ngày nhận Báo giá, Hợp đồng (Email)', key: 'mail_quote' },
  { id: 12, name: 'Ngày up TT NCC (Email)', key: 'mail_up_ncc' },
  { id: 19, name: 'Ngày nhận Báo giá, Hợp đồng (Zalo)', key: 'zalo_quote' },
  { id: 20, name: 'Ngày up TT NCC (Zalo)', key: 'zalo_up_ncc' }
];

// STATE VARIABLES CHO TAB LỌC NÂNG CAO
let advHotelDataset = [];
let advDisplayedDataset = [];
let advOriginalDatasetSnapshot = [];
let advCurrentPage = 1;
let advPageSize = 50;
let advCurrentFilter = 'all'; // 'all', 'passive-protect', 'duplicate', 'email-x', 'zalo-x', 'ai-read', 'selected'
let advSearchQuery = '';
let advFilterStaffVal = '';
let advFilterCategoryVal = '';
let advSelectedProvinces = new Set();
let advDupCheckPerformed = false;
let advDupStats = { total: 0, name: 0, phone: 0, email: 0 };
let advCurrentSearchCol = 'all';
let advIsStickyEnabled = true;
let advIsProtectPin = true;
let advBulkManager = null;
let advCurrentFileName = 'Chưa nạp tệp';
let advShowOnlyDups = false;

// KIỂM TRA GIÁ TRỊ CÓ ĐỦ ĐIỀU KIỆN KÍCH HOẠT KHIÊN BẢO VỆ THỤ ĐỘNG KHÔNG
function isAdvPassiveProtectValue(val) {
  if (val === undefined || val === null) return false;
  const s = String(val).trim();
  if (!s || s === '-' || s === '—' || s === '(trống)') return false;
  return true;
}

// ĐÁNH GIÁ BẢO VỆ THỤ ĐỘNG TRÊN 1 CƠ SỞ THEO 4 CỘT DUY NHẤT
function evaluateAdvPassiveProtectionOnItem(item) {
  const reasons = [];
  ADV_PASSIVE_PROTECT_CONFIG.forEach(cfg => {
    let val = '';
    if (Array.isArray(item.cells) && item.cells[cfg.id] !== undefined) {
      val = item.cells[cfg.id];
    } else if (item[cfg.key] !== undefined) {
      val = item[cfg.key];
    } else if (item[cfg.name] !== undefined) {
      val = item[cfg.name];
    }

    if (isAdvPassiveProtectValue(val)) {
      reasons.push(`${cfg.name}: ${String(val).trim()}`);
    }
  });

  item.isAdvPassiveProtected = reasons.length > 0;
  item.advPassiveProtectReasons = reasons;
  return item.isAdvPassiveProtected;
}

// ĐÁNH GIÁ BẢO VỆ THỤ ĐỘNG CHO TOÀN BỘ DATASET LỌC NÂNG CAO
function evaluateAdvPassiveProtectionOnDataset() {
  if (!Array.isArray(advHotelDataset)) return;
  advHotelDataset.forEach(item => {
    evaluateAdvPassiveProtectionOnItem(item);
  });
}

// TỰ ĐỘNG ĐỒNG BỘ DỮ LIỆU KHI CHUYỂN SANG TAB LỌC NÂNG CAO
function onSwitchToAdvancedTab() {
  // Nếu Lọc nâng cao chưa có dữ liệu mà Trang chủ đã nạp tệp, tự động nạp từ Trang chủ
  if (advHotelDataset.length === 0 && typeof hotelDataset !== 'undefined' && Array.isArray(hotelDataset) && hotelDataset.length > 0) {
    syncFromMainTab(false);
  } else {
    advRenderTable();
    updateAdvGeneralStats();
  }
}

// SAO CHÉP DỮ LIỆU TỪ TRANG CHỦ SANG LỌC NÂNG CAO
function syncFromMainTab(showNotif = true) {
  if (typeof hotelDataset === 'undefined' || !Array.isArray(hotelDataset) || hotelDataset.length === 0) {
    if (showNotif && typeof showToast === 'function') {
      showToast('Trang chủ chưa có dữ liệu để đồng bộ. Vui lòng nạp tệp trước!', 'warning');
    }
    return;
  }

  // Deep clone từ hotelDataset
  advHotelDataset = JSON.parse(JSON.stringify(hotelDataset));

  // Tự động chuẩn hóa toàn bộ ngày tháng nếu còn chứa serial number
  const dateCols = [5, 8, 9, 10, 11, 12, 16, 17, 18, 19, 20];
  advHotelDataset.forEach(item => {
    if (item.cells && Array.isArray(item.cells)) {
      dateCols.forEach(c => {
        if (item.cells[c] && typeof normalizeDateString === 'function') {
          item.cells[c] = normalizeDateString(item.cells[c]);
        }
      });
      [13, 21].forEach(c => {
        if (item.cells[c] && typeof normalizeAiReadValue === 'function') {
          item.cells[c] = normalizeAiReadValue(item.cells[c]);
        }
      });
    }
  });

  advOriginalDatasetSnapshot = JSON.parse(JSON.stringify(advHotelDataset));
  advCurrentFileName = (typeof currentFileName !== 'undefined' && currentFileName) ? currentFileName : 'Du_lieu_Trang_Chu.xlsx';

  // Đánh giá lại bảo vệ thụ động theo quy tắc 4 cột độc quyền của Lọc nâng cao
  evaluateAdvPassiveProtectionOnDataset();

  advDupCheckPerformed = false;
  advDupStats = { total: 0, name: 0, phone: 0, email: 0 };
  advShowOnlyDups = false;
  advFilterHistoryList = [];

  updateAdvCurrentFileNameDisplay(advCurrentFileName);
  populateAdvDropdownFilters();
  updateAdvGeneralStats();
  advApplyFilters();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();

  if (showNotif && typeof showToast === 'function') {
    showToast(`Đã đồng bộ ${advHotelDataset.length.toLocaleString()} cơ sở từ Trang Chủ vào Lọc Nâng Cao!`, 'success');
  }
}

function updateAdvCurrentFileNameDisplay(name) {
  const badgeText = document.getElementById('advCurrentFileNameText');
  if (badgeText) badgeText.textContent = name || 'Chưa nạp tệp';
}

// XỬ LÝ CHỌN FILE HOẶC KÉO THẢ TỆP VÀO TAB LỌC NÂNG CAO
function handleAdvFileSelect(event) {
  const file = event.target.files[0];
  if (file) {
    processAdvUploadedFile(file);
  }
  event.target.value = '';
}

function processAdvUploadedFile(file) {
  if (!file) return;
  const fileNameLower = (file.name || '').toLowerCase();
  const isJson = fileNameLower.endsWith('.json') || file.type === 'application/json';

  if (typeof showToast === 'function') showToast(`Đang đọc tệp: ${file.name}...`, 'info');

  if (isJson) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        parseAdvJsonTo26Columns(e.target.result, file.name);
      } catch (err) {
        if (typeof showToast === 'function') showToast('Lỗi khi đọc file JSON: ' + err.message, 'error');
      }
    };
    reader.readAsText(file, 'UTF-8');
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array', cellDates: false, raw: false });
      parseAdvSheetTo26Columns(workbook, file.name);
    } catch (err) {
      if (typeof showToast === 'function') showToast('Lỗi khi đọc file: ' + err.message, 'error');
    }
  };
  reader.readAsArrayBuffer(file);
}

function parseAdvSheetTo26Columns(workbook, fileName) {
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

  if (!rows || rows.length === 0) {
    if (typeof showToast === 'function') showToast('Tệp không có dữ liệu!', 'warning');
    return;
  }

  let headerRowIndex = 0;
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const rowStr = (rows[i] || []).join(' ').toLowerCase();
    if (rowStr.includes('khách sạn') || rowStr.includes('hotel') || rowStr.includes('phone') || rowStr.includes('categoryname')) {
      headerRowIndex = i;
      break;
    }
  }

  const fileHeaders = rows[headerRowIndex] || [];
  const colMap = (typeof mapHeadersTo26 === 'function') ? mapHeadersTo26(fileHeaders) : {};
  const dataRows = rows.slice(headerRowIndex + 1);

  const parsedItems = [];
  dataRows.forEach((row, rowIndex) => {
    if (!row || row.every(c => String(c).trim() === '')) return;

    const cells = new Array(26).fill('');
    for (let c = 0; c < 26; c++) {
      const sourceIdx = colMap ? colMap[c] : undefined;
      let val = (sourceIdx !== undefined && sourceIdx < row.length) ? row[sourceIdx] : (c < row.length ? row[c] : '');

      const colDef = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26[c] : null;
      if (colDef) {
        if (colDef.type === 'phone') {
          val = (typeof formatPhoneNumber === 'function') ? formatPhoneNumber(val) : String(val || '').trim();
        } else if (colDef.type === 'date') {
          val = (typeof normalizeDateString === 'function') ? normalizeDateString(val) : String(val || '').trim();
        } else if (colDef.type === 'mark') {
          val = String(val).trim().toLowerCase() === 'x' ? 'x' : (val ? 'x' : '');
        } else if (colDef.type === 'ai-r') {
          val = (typeof normalizeAiReadValue === 'function') ? normalizeAiReadValue(val) : String(val || '').trim();
        } else {
          val = val !== null && val !== undefined ? String(val).trim() : '';
        }
      } else {
        val = val !== null && val !== undefined ? String(val).trim() : '';
      }

      cells[c] = val;
    }

    const stt = rowIndex + 1;
    parsedItems.push({
      id: stt,
      originalStt: stt,
      cells: cells,
      hotelName: cells[0] || '',
      email: cells[1] || '',
      phone: cells[2] || '',
      category: cells[3] || '',
      address: cells[24] || '',
      isDup: false,
      isDupFirst: false
    });
  });

  if (parsedItems.length === 0) {
    if (typeof showToast === 'function') showToast('Không tìm thấy dữ liệu hợp lệ trong file!', 'warning');
    return;
  }

  advHotelDataset = parsedItems;
  advOriginalDatasetSnapshot = JSON.parse(JSON.stringify(advHotelDataset));
  advCurrentFileName = fileName;
  updateAdvCurrentFileNameDisplay(fileName);

  evaluateAdvPassiveProtectionOnDataset();
  populateAdvDropdownFilters();
  updateAdvGeneralStats();
  advApplyFilters();

  if (typeof showToast === 'function') {
    showToast(`Đã tải thành công ${advHotelDataset.length.toLocaleString()} khách sạn vào Lọc Nâng Cao!`, 'success');
  }
}

function parseAdvJsonTo26Columns(jsonStr, fileName) {
  const rawData = JSON.parse(jsonStr);
  const arrayData = Array.isArray(rawData) ? rawData : (rawData.data || [rawData]);

  const parsedItems = [];
  arrayData.forEach((item, idx) => {
    const cells = new Array(26).fill('');
    if (Array.isArray(item.cells)) {
      for (let i = 0; i < 26; i++) {
        let v = item.cells[i] !== undefined && item.cells[i] !== null ? String(item.cells[i]).trim() : '';
        const colDef = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26[i] : null;
        if (colDef) {
          if (colDef.type === 'phone' && typeof formatPhoneNumber === 'function') {
            v = formatPhoneNumber(v);
          } else if (colDef.type === 'date' && typeof normalizeDateString === 'function') {
            v = normalizeDateString(v);
          } else if (colDef.type === 'mark') {
            v = String(v).trim().toLowerCase() === 'x' ? 'x' : (v ? 'x' : '');
          } else if (colDef.type === 'ai-r' && typeof normalizeAiReadValue === 'function') {
            v = normalizeAiReadValue(v);
          }
        }
        cells[i] = v;
      }
    } else {
      if (typeof SCHEMA_26 !== 'undefined') {
        SCHEMA_26.forEach((colDef, c) => {
          let val = item[colDef.name] !== undefined ? item[colDef.name] : (item[colDef.key] !== undefined ? item[colDef.key] : '');
          if (c === 0 && !val) val = item['Tên khách sạn'] || item['hotelName'] || item['hotel_name'] || item['title'] || '';
          if (c === 1 && !val) val = item['Email:'] || item['Email'] || item.email || '';
          if (c === 2 && !val) val = item['Phone'] || item.phone || '';
          if (c === 3 && !val) val = item['CategoryName'] || item.category || item['cuisineType'] || '';
          if (c === 24 && !val) val = item['Address'] || item.address || '';
          if (c === 25 && !val) val = item['url'] || item['link'] || '';

          if (colDef.type === 'phone' && typeof formatPhoneNumber === 'function') {
            val = formatPhoneNumber(val);
          } else if (colDef.type === 'date' && typeof normalizeDateString === 'function') {
            val = normalizeDateString(val);
          } else if (colDef.type === 'mark') {
            val = String(val).trim().toLowerCase() === 'x' ? 'x' : (val ? 'x' : '');
          } else if (colDef.type === 'ai-r' && typeof normalizeAiReadValue === 'function') {
            val = normalizeAiReadValue(val);
          } else {
            val = val !== null && val !== undefined ? String(val).trim() : '';
          }
          cells[c] = val;
        });
      } else {
        cells[0] = String(item['Tên khách sạn'] || item.hotelName || '').trim();
        cells[1] = String(item['Email:'] || item['Email'] || item.email || '').trim();
        cells[2] = (typeof formatPhoneNumber === 'function') ? formatPhoneNumber(item['Phone'] || item.phone || '') : String(item['Phone'] || item.phone || '').trim();
        cells[3] = String(item['CategoryName'] || item.category || '').trim();
        cells[24] = String(item['Address'] || item.address || '').trim();
      }
    }

    if (cells[2] && typeof formatPhoneNumber === 'function') {
      cells[2] = formatPhoneNumber(cells[2]);
    }

    parsedItems.push({
      id: idx + 1,
      originalStt: idx + 1,
      cells: cells,
      hotelName: cells[0] || '',
      email: cells[1] || '',
      phone: cells[2] || '',
      category: cells[3] || '',
      address: cells[24] || '',
      isDup: false,
      isDupFirst: false
    });
  });

  advHotelDataset = parsedItems;
  advOriginalDatasetSnapshot = JSON.parse(JSON.stringify(advHotelDataset));
  advCurrentFileName = fileName;
  updateAdvCurrentFileNameDisplay(fileName);

  evaluateAdvPassiveProtectionOnDataset();
  populateAdvDropdownFilters();
  updateAdvGeneralStats();
  advApplyFilters();

  if (typeof showToast === 'function') {
    showToast(`Đã tải thành công ${advHotelDataset.length.toLocaleString()} khách sạn từ JSON vào Lọc Nâng Cao!`, 'success');
  }
}

// CẬP NHẬT CÁC Ô THỂ HIỆN SỐ LIỆU CỦA TAB LỌC NÂNG CAO
function updateAdvGeneralStats() {
  const total = advHotelDataset.length;
  const withPhone = advHotelDataset.filter(i => (i.cells[2] || i.phone || '').replace(/[^\d]/g, '').length >= 8).length;
  const withMail = advHotelDataset.filter(i => (i.cells[1] || i.email || '').includes('@')).length;
  const called = advHotelDataset.filter(i => isAdvPassiveProtectValue(i.cells[5])).length;
  const mailSend = advHotelDataset.filter(i => isAdvPassiveProtectValue(i.cells[8])).length;
  const mailContract = advHotelDataset.filter(i => isAdvPassiveProtectValue(i.cells[11])).length;
  const zaloSend = advHotelDataset.filter(i => isAdvPassiveProtectValue(i.cells[16])).length;
  const zaloContract = advHotelDataset.filter(i => isAdvPassiveProtectValue(i.cells[19])).length;

  // Đếm số lượng cơ sở có khiên bảo vệ thụ động (dựa trên 4 cột duy nhất: 11, 12, 19, 20)
  const passiveCount = advHotelDataset.filter(i => i.isAdvPassiveProtected).length;

  const dupCount = advDupCheckPerformed ? advDupStats.total : 0;

  const setEl = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = Number(val).toLocaleString();
  };

  setEl('advStatTotal', total);
  setEl('advStatPhone', withPhone);
  setEl('advStatEmailAddr', withMail);
  setEl('advStatCalled', called);
  setEl('advStatMailSend', mailSend);
  setEl('advStatMailContract', mailContract);
  setEl('advStatZaloSend', zaloSend);
  setEl('advStatZaloContract', zaloContract);
  setEl('advStatPassiveProtected', passiveCount);
  setEl('advStatDuplicates', dupCount);

  // Cập nhật số đếm trên filter pills
  setEl('advCountAll', total);
  setEl('advCountPassiveProtected', passiveCount);
  setEl('advCountDup', dupCount);
  setEl('advCountEmailX', advHotelDataset.filter(i => i.cells[7] === 'x' || i.cells[8]).length);
  setEl('advCountZaloX', advHotelDataset.filter(i => i.cells[15] === 'x' || i.cells[16]).length);
  setEl('advCountAiRead', advHotelDataset.filter(i => i.cells[13] || i.cells[21]).length);

  const selCount = advBulkManager ? advBulkManager.selectedIds.size : 0;
  setEl('advCountSelected', selCount);

  const statsGrid = document.getElementById('advStatsGrid');
  if (statsGrid) statsGrid.style.display = total > 0 ? 'grid' : 'none';
  const filterBar = document.getElementById('advFilterBar');
  if (filterBar) filterBar.style.display = total > 0 ? 'flex' : 'none';

  if (typeof updateFilterHistoryButtons === 'function') {
    updateFilterHistoryButtons();
  }
}

// ========================================================
// KHỐI QUẢN LÝ TRÙNG LẶP TRONG TAB LỌC NÂNG CAO
// ========================================================
function onAdvDupCriteriaChange(selectedKey) {
  const map = {
    name: 'advChkDupName',
    phone: 'advChkDupPhone',
    email: 'advChkDupEmail'
  };
  const targetId = map[selectedKey] || selectedKey;
  const targetChk = targetId ? document.getElementById(targetId) : null;

  if (targetChk) {
    if (targetChk.checked) {
      // Chỉ cho phép chọn duy nhất 1 tiêu chí: bỏ chọn các tiêu chí còn lại
      Object.values(map).forEach(id => {
        if (id !== targetId) {
          const el = document.getElementById(id);
          if (el) el.checked = false;
        }
      });
    } else {
      // Đảm bảo luôn có ít nhất 1 tiêu chí được chọn
      targetChk.checked = true;
    }
  }

  // Cập nhật giao diện card active
  Object.values(map).forEach(id => {
    const chk = document.getElementById(id);
    if (!chk) return;
    const parentLabel = chk.closest('.dup-checkbox-card');
    if (parentLabel) {
      if (chk.checked) parentLabel.classList.add('active');
      else parentLabel.classList.remove('active');
    }
  });

  if (advDupCheckPerformed) {
    runAdvDuplicateCheckFile();
  }
}

function runAdvDuplicateCheckFile() {
  if (advHotelDataset.length === 0) {
    if (typeof showToast === 'function') showToast('Chưa có dữ liệu để kiểm tra trùng lặp!', 'warning');
    return;
  }

  const checkName = document.getElementById('advChkDupName')?.checked;
  const checkPhone = document.getElementById('advChkDupPhone')?.checked;
  const checkEmail = document.getElementById('advChkDupEmail')?.checked;

  // Reset trạng thái trùng cũ
  advHotelDataset.forEach((i, idx) => {
    if (!i.originalStt) i.originalStt = idx + 1;
    i.isDup = false;
    i.isDupFirst = false;
    delete i.dupNameFirstStt;
    delete i.dupPhoneFirstStt;
    delete i.dupEmailFirstStt;
    delete i.hasDupFollowers;
    delete i.dupFollowersCount;
  });

  const mapName = new Map();
  const mapPhone = new Map();
  const mapEmail = new Map();

  let dupCountName = 0;
  let dupCountPhone = 0;
  let dupCountEmail = 0;

  advHotelDataset.forEach((item, idx) => {
    const stt = item.originalStt || (idx + 1);
    const name = String((item.cells && item.cells[0]) || item.hotelName || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const phone = String((item.cells && item.cells[2]) || item.phone || '').replace(/[^\d]/g, '');
    const email = String((item.cells && item.cells[1]) || item.email || '').trim().toLowerCase();

    if (checkName && name && name !== '-' && name !== '—' && name !== '(trống)' && name !== 'null') {
      if (mapName.has(name)) {
        const first = mapName.get(name);
        item.isDup = true;
        item.dupNameFirstStt = first.originalStt;
        first.isDupFirst = true;
        first.hasDupFollowers = true;
        first.dupFollowersCount = (first.dupFollowersCount || 0) + 1;
        dupCountName++;
      } else {
        mapName.set(name, item);
      }
    }

    if (checkPhone && phone && phone.length >= 8) {
      if (mapPhone.has(phone)) {
        const first = mapPhone.get(phone);
        item.isDup = true;
        item.dupPhoneFirstStt = first.originalStt;
        first.isDupFirst = true;
        first.hasDupFollowers = true;
        first.dupFollowersCount = (first.dupFollowersCount || 0) + 1;
        dupCountPhone++;
      } else {
        mapPhone.set(phone, item);
      }
    }

    if (checkEmail && email && email.includes('@') && email !== '-' && email !== '—') {
      if (mapEmail.has(email)) {
        const first = mapEmail.get(email);
        item.isDup = true;
        item.dupEmailFirstStt = first.originalStt;
        first.isDupFirst = true;
        first.hasDupFollowers = true;
        first.dupFollowersCount = (first.dupFollowersCount || 0) + 1;
        dupCountEmail++;
      } else {
        mapEmail.set(email, item);
      }
    }
  });

  const totalDups = advHotelDataset.filter(i => i.isDup).length;
  advDupStats = {
    total: totalDups,
    name: dupCountName,
    phone: dupCountPhone,
    email: dupCountEmail
  };
  advDupCheckPerformed = true;

  // Cập nhật giao diện thống kê trùng
  const statusEl = document.getElementById('advDupCheckStatus');
  if (statusEl) statusEl.innerHTML = `<strong style="color: #10b981;">Đã kiểm tra trong tệp</strong>`;

  const totalNumEl = document.getElementById('advStatDupTotalNum');
  if (totalNumEl) totalNumEl.textContent = totalDups.toLocaleString();

  const nameNumEl = document.getElementById('advStatDupNameNum');
  if (nameNumEl) nameNumEl.textContent = `Tên: ${dupCountName}`;

  const phoneNumEl = document.getElementById('advStatDupPhoneNum');
  if (phoneNumEl) phoneNumEl.textContent = `Phone: ${dupCountPhone}`;

  const emailNumEl = document.getElementById('advStatDupEmailNum');
  if (emailNumEl) emailNumEl.textContent = `Email: ${dupCountEmail}`;

  updateAdvGeneralStats();
  advApplyFilters();

  if (typeof showToast === 'function') {
    if (totalDups > 0) {
      showToast(`Phát hiện ${totalDups} bản ghi trùng lặp trong nội bộ tệp!`, 'warning');
    } else {
      showToast('Không phát hiện bản ghi trùng lặp nào theo tiêu chí đã chọn!', 'success');
    }
  }
}

function runAdvDuplicateCheckDb() {
  if (typeof runDuplicateCheckDb === 'function') {
    // Có thể đối chiếu với kho IndexedDB dùng chung
    showToast('Tính năng kiểm tra trùng với kho DB đang được kết nối!', 'info');
  }
}

function resetAdvDupCheckState() {
  advDupCheckPerformed = false;
  advDupStats = { total: 0, name: 0, phone: 0, email: 0 };
  advShowOnlyDups = false;

  advHotelDataset.forEach(i => {
    i.isDup = false;
    i.isDupFirst = false;
    delete i.dupNameFirstStt;
    delete i.dupPhoneFirstStt;
    delete i.dupEmailFirstStt;
    delete i.hasDupFollowers;
    delete i.dupFollowersCount;
  });

  const statusEl = document.getElementById('advDupCheckStatus');
  if (statusEl) statusEl.textContent = 'Chưa kiểm tra (Chủ động chọn)';

  const totalNumEl = document.getElementById('advStatDupTotalNum');
  if (totalNumEl) totalNumEl.textContent = '0';
  const nameNumEl = document.getElementById('advStatDupNameNum');
  if (nameNumEl) nameNumEl.textContent = 'Tên: 0';
  const phoneNumEl = document.getElementById('advStatDupPhoneNum');
  if (phoneNumEl) phoneNumEl.textContent = 'Phone: 0';
  const emailNumEl = document.getElementById('advStatDupEmailNum');
  if (emailNumEl) emailNumEl.textContent = 'Email: 0';

  updateAdvGeneralStats();
  advApplyFilters();
  if (typeof showToast === 'function') showToast('Đã bỏ toàn bộ đánh dấu trùng lặp trong Lọc Nâng Cao!', 'info');
}

function toggleAdvShowOnlyDuplicates() {
  if (!advDupCheckPerformed) {
    runAdvDuplicateCheckFile();
  }
  advShowOnlyDups = !advShowOnlyDups;
  const btn = document.getElementById('advBtnToggleDupFilter');
  if (btn) {
    btn.textContent = advShowOnlyDups ? '👁️ Xem toàn bộ bảng' : '👁️ Chỉ xem các dòng trùng';
  }
  advApplyFilters();
}

// MODAL XÁC NHẬN XÓA TRÙNG LẶP CHO LỌC NÂNG CAO
function openAdvDupDeleteModal() {
  if (advHotelDataset.length === 0) {
    if (typeof showToast === 'function') showToast('Chưa có dữ liệu để thực hiện xóa!', 'warning');
    return;
  }

  // Tự động quét trùng nếu chưa kiểm tra
  if (!advDupCheckPerformed) {
    runAdvDuplicateCheckFile();
  }

  const dupItems = advHotelDataset.filter(i => i.isDup);
  if (dupItems.length === 0) {
    if (typeof showToast === 'function') showToast('Không có dữ liệu trùng lặp nào để xóa!', 'info');
    return;
  }

  // Phân loại: Được bảo vệ bởi 4 cột HĐ/NCC vs Có thể xóa
  const protectedCount = dupItems.filter(i => i.isAdvPassiveProtected).length;
  const deletableCount = dupItems.filter(i => !i.isAdvPassiveProtected).length;

  if (deletableCount === 0 && protectedCount > 0) {
    if (typeof showToast === 'function') {
      showToast(`Toàn bộ ${protectedCount} cơ sở trùng lặp đều có khiên bảo vệ 🛡️ (4 cột HĐ/NCC độc quyền) nên không thể xóa!`, 'warning');
    }
    return;
  }

  const countDisplay = document.getElementById('advDupDeleteFileCount');
  if (countDisplay) {
    countDisplay.textContent = protectedCount > 0
      ? `${deletableCount} (Được giữ an toàn bởi khiên 🛡️: ${protectedCount})`
      : deletableCount.toLocaleString();
  }

  const modal = document.getElementById('advDupDeleteModal');
  if (modal) modal.classList.add('open');
}

function closeAdvDupDeleteModal() {
  const modal = document.getElementById('advDupDeleteModal');
  if (modal) modal.classList.remove('open');
}

function executeAdvDupDelete() {
  if (advHotelDataset.length === 0) return;

  const initialLen = advHotelDataset.length;
  // CHỈ xóa các dòng trùng KHÔNG CÓ BẢO VỆ THỤ ĐỘNG (isAdvPassiveProtected === false)
  const removedItems = advHotelDataset.filter(i => i.isDup && !i.isAdvPassiveProtected);
  const protectedItems = advHotelDataset.filter(i => i.isDup && i.isAdvPassiveProtected);

  if (removedItems.length === 0) {
    closeAdvDupDeleteModal();
    if (protectedItems.length > 0) {
      if (typeof showToast === 'function') {
        showToast(`Toàn bộ ${protectedItems.length} cơ sở trùng lặp đều có khiên bảo vệ 🛡️ (4 cột HĐ/NCC độc quyền) nên không thể xóa!`, 'warning');
      }
    } else {
      if (typeof showToast === 'function') {
        showToast('Không có dữ liệu trùng lặp nào để xóa!', 'info');
      }
    }
    return;
  }

  // 1. Loại bỏ các dòng trùng không có khiên khỏi advHotelDataset
  const removeSet = new Set(removedItems);
  advHotelDataset = advHotelDataset.filter(i => !removeSet.has(i));

  // 2. Ghi nhận các dòng bị xóa vào Lịch sử lọc Lọc Nâng Cao (advFilterHistoryList)
  if (typeof advFilterHistoryList !== 'undefined') {
    const checkName = document.getElementById('advChkDupName')?.checked;
    const checkPhone = document.getElementById('advChkDupPhone')?.checked;
    const checkEmail = document.getElementById('advChkDupEmail')?.checked;
    let defaultReason = 'Trùng lặp';
    if (checkName) defaultReason = 'Trùng tên';
    else if (checkPhone) defaultReason = 'Trùng SĐT';
    else if (checkEmail) defaultReason = 'Trùng Email';

    const timestamp = new Date().toLocaleTimeString('vi-VN');
    removedItems.forEach(item => {
      let itemReason = defaultReason;
      if (item.dupNameFirstStt) itemReason = 'Trùng tên';
      else if (item.dupPhoneFirstStt) itemReason = 'Trùng SĐT';
      else if (item.dupEmailFirstStt) itemReason = 'Trùng Email';

      const clonedItem = JSON.parse(JSON.stringify(item));
      if (clonedItem._historyStt) delete clonedItem._historyStt;
      delete clonedItem.isDup;
      delete clonedItem.isDupFirst;

      advFilterHistoryList.push({
        id: 'adv_hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
        item: clonedItem,
        sourceType: 'dup',
        reason: itemReason,
        timestamp: timestamp
      });
    });
  }

  const deletedCount = initialLen - advHotelDataset.length;
  closeAdvDupDeleteModal();

  // 3. Reset chế độ chỉ xem trùng và cập nhật lại cờ trùng
  advShowOnlyDups = false;
  const toggleBtn = document.getElementById('advBtnToggleDupFilter');
  if (toggleBtn) toggleBtn.textContent = '👁️ Chỉ xem các dòng trùng';

  // Cập nhật lại STT gốc cho các dòng còn lại
  advHotelDataset.forEach((item, idx) => {
    item.originalStt = idx + 1;
    item.isDup = false;
    item.isDupFirst = false;
    delete item.dupNameFirstStt;
    delete item.dupPhoneFirstStt;
    delete item.dupEmailFirstStt;
    delete item.hasDupFollowers;
    delete item.dupFollowersCount;
  });

  // Nếu còn các cơ sở trùng có khiên bảo vệ, quét lại để hiển thị nhãn cho chúng
  if (protectedItems.length > 0) {
    const mapName = new Map();
    const mapPhone = new Map();
    const mapEmail = new Map();
    const checkName = document.getElementById('advChkDupName')?.checked;
    const checkPhone = document.getElementById('advChkDupPhone')?.checked;
    const checkEmail = document.getElementById('advChkDupEmail')?.checked;

    advHotelDataset.forEach((item, idx) => {
      const name = String((item.cells && item.cells[0]) || item.hotelName || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const phone = String((item.cells && item.cells[2]) || item.phone || '').replace(/[^\d]/g, '');
      const email = String((item.cells && item.cells[1]) || item.email || '').trim().toLowerCase();

      if (checkName && name && name !== '-' && name !== '—') {
        if (mapName.has(name)) {
          const first = mapName.get(name);
          item.isDup = true;
          item.dupNameFirstStt = first.originalStt;
          first.isDupFirst = true;
          first.hasDupFollowers = true;
        } else {
          mapName.set(name, item);
        }
      }
      if (checkPhone && phone && phone.length >= 8) {
        if (mapPhone.has(phone)) {
          const first = mapPhone.get(phone);
          item.isDup = true;
          item.dupPhoneFirstStt = first.originalStt;
          first.isDupFirst = true;
          first.hasDupFollowers = true;
        } else {
          mapPhone.set(phone, item);
        }
      }
      if (checkEmail && email && email.includes('@')) {
        if (mapEmail.has(email)) {
          const first = mapEmail.get(email);
          item.isDup = true;
          item.dupEmailFirstStt = first.originalStt;
          first.isDupFirst = true;
          first.hasDupFollowers = true;
        } else {
          mapEmail.set(email, item);
        }
      }
    });

    const remainingShieldedDups = advHotelDataset.filter(i => i.isDup && i.isAdvPassiveProtected).length;
    advDupStats = { total: remainingShieldedDups, name: 0, phone: 0, email: 0 };
    const statusEl = document.getElementById('advDupCheckStatus');
    if (statusEl) {
      statusEl.innerHTML = `<strong style="color: #10b981;">Đã xóa sạch dòng trùng (Còn ${remainingShieldedDups} dòng giữ an toàn bởi khiên 🛡️)</strong>`;
    }
    const totalNumEl = document.getElementById('advStatDupTotalNum');
    if (totalNumEl) totalNumEl.textContent = remainingShieldedDups.toString();
  } else {
    advDupCheckPerformed = false;
    advDupStats = { total: 0, name: 0, phone: 0, email: 0 };
    const statusEl = document.getElementById('advDupCheckStatus');
    if (statusEl) statusEl.innerHTML = `<strong style="color: #10b981;">Đã xóa sạch dòng trùng!</strong>`;
    const totalNumEl = document.getElementById('advStatDupTotalNum');
    if (totalNumEl) totalNumEl.textContent = '0';
    const nameNumEl = document.getElementById('advStatDupNameNum');
    if (nameNumEl) nameNumEl.textContent = 'Tên: 0';
    const phoneNumEl = document.getElementById('advStatDupPhoneNum');
    if (phoneNumEl) phoneNumEl.textContent = 'Phone: 0';
    const emailNumEl = document.getElementById('advStatDupEmailNum');
    if (emailNumEl) emailNumEl.textContent = 'Email: 0';
  }

  // 4. Cập nhật thống kê, lịch sử lọc và re-render bảng
  updateAdvGeneralStats();
  advApplyFilters();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();

  if (typeof showToast === 'function') {
    const shieldNotice = protectedItems.length > 0 ? ` (Các cơ sở có khiên 🛡️ 4 cột HĐ/NCC được giữ an toàn: ${protectedItems.length})` : '';
    showToast(`Đã xóa thành công ${deletedCount} cơ sở trùng lặp và chuyển vào Lịch sử lọc (tab Trùng lặp)!${shieldNotice}`, 'success');
  }
}

// ========================================================
// BỘ LỌC, TÌM KIẾM VÀ HIỂN THỊ BẢNG TRONG LỌC NÂNG CAO
// ========================================================
function setAdvFilter(filterType) {
  advCurrentFilter = filterType;
  document.querySelectorAll('#tab-advanced .filter-pills .filter-pill').forEach(el => {
    el.classList.toggle('active', el.dataset.filter === filterType);
  });
  advCurrentPage = 1;
  advApplyFilters();
}

function handleAdvSearch() {
  const input = document.getElementById('advSearchInput');
  advSearchQuery = input ? input.value.trim().toLowerCase() : '';
  advCurrentPage = 1;
  advApplyFilters();
}

function onAdvDropdownFilterChange() {
  const staff = document.getElementById('advFilterStaff');
  advFilterStaffVal = staff ? staff.value : '';

  const cat = document.getElementById('advFilterCategory');
  advFilterCategoryVal = cat ? cat.value : '';

  advCurrentPage = 1;
  advApplyFilters();
}

function toggleAdvProtectPinMode() {
  advIsProtectPin = !advIsProtectPin;
  const statusText = document.getElementById('advProtectPinStatusText');
  if (statusText) {
    statusText.textContent = advIsProtectPin ? 'BẬT' : 'TẮT';
    statusText.style.color = advIsProtectPin ? '#10b981' : 'var(--danger)';
  }
  advApplyFilters();
  if (typeof showToast === 'function') {
    showToast(advIsProtectPin ? 'Đã BẬT Ghim bảo vệ: Các cơ sở có khiên 🛡️ luôn luôn hiển thị' : 'Đã TẮT Ghim bảo vệ', 'info');
  }
}

function advApplyFilters() {
  const qLower = advSearchQuery ? advSearchQuery.toLowerCase() : '';
  const qNoTone = (qLower && typeof removeVietnameseTones === 'function') ? removeVietnameseTones(qLower) : qLower;
  const qDigits = qLower ? qLower.replace(/[^\d]/g, '') : '';

  advDisplayedDataset = advHotelDataset.filter(item => {
    // 1. TÌM KIẾM THEO TỪ KHÓA
    if (qLower) {
      const match = (typeof isItemMatchingSearch === 'function')
        ? isItemMatchingSearch(item, qLower, qNoTone, qDigits, advCurrentSearchCol)
        : item.cells.some(c => String(c || '').toLowerCase().includes(qLower));
      if (!match) return false;
    }

    // 2. BỘ LỌC THEO TAB PILLS
    if (advCurrentFilter === 'passive-protect' && !item.isAdvPassiveProtected) return false;
    if (advCurrentFilter === 'duplicate' && !item.isDup && !item.isDupFirst) return false;
    if (advCurrentFilter === 'email-x' && item.cells[7] !== 'x' && !item.cells[8]) return false;
    if (advCurrentFilter === 'zalo-x' && item.cells[15] !== 'x' && !item.cells[16]) return false;
    if (advCurrentFilter === 'ai-read' && !item.cells[13] && !item.cells[21]) return false;
    if (advCurrentFilter === 'selected') {
      const isSel = advBulkManager ? advBulkManager.isSelected(item.id) : false;
      if (!isSel) return false;
    }

    // 3. BỘ LỌC DROPDOWN NHÂN VIÊN GỌI
    if (advFilterStaffVal) {
      const staffVal = String(item.cells[6] || '').trim();
      if (staffVal !== advFilterStaffVal) return false;
    }

    // 4. BỘ LỌC DROPDOWN LOẠI HÌNH CATEGORY
    if (advFilterCategoryVal) {
      const catVal = String(item.cells[3] || '').trim();
      if (catVal !== advFilterCategoryVal) return false;
    }

    // 5. BỘ LỌC TỈNH THÀNH
    if (advSelectedProvinces && advSelectedProvinces.size > 0) {
      const addr = String(item.cells[24] || '').toLowerCase();
      const addrNoTone = (typeof removeVietnameseTones === 'function') ? removeVietnameseTones(addr) : addr;
      let matched = false;
      for (const prov of advSelectedProvinces) {
        const pLower = prov.toLowerCase();
        const pNoTone = (typeof removeVietnameseTones === 'function') ? removeVietnameseTones(pLower) : pLower;
        if (addr.includes(pLower) || addrNoTone.includes(pNoTone)) {
          matched = true;
          break;
        }
      }
      if (!matched) return false;
    }

    // 6. CHẾ ĐỘ CHỈ XEM DÒNG TRÙNG
    if (advShowOnlyDups && !item.isDup && !item.isDupFirst) {
      return false;
    }

    // 7. GHIM BẢO VỆ: Nếu bật, các dòng có khiên bảo vệ 4 cột luôn luôn được hiển thị
    if (advIsProtectPin && item.isAdvPassiveProtected) {
      return true;
    }

    return true;
  });

  advRenderTable();
}

// HIỂN THỊ BẢNG DỮ LIỆU 26 CỘT CHUẨN CỦA LỌC NÂNG CAO
function advRenderTable() {
  const emptyState = document.getElementById('advEmptyState');
  const table = document.getElementById('advDataTable');
  const paginationBar = document.getElementById('advPaginationBar');
  const thead = document.getElementById('advTableHead');
  const tbody = document.getElementById('advTableBody');

  if (!table || !thead || !tbody) return;

  if (advDisplayedDataset.length === 0) {
    if (emptyState) emptyState.style.display = 'flex';
    table.style.display = 'none';
    if (paginationBar) paginationBar.style.display = 'none';
    return;
  }

  if (emptyState) emptyState.style.display = 'none';
  table.style.display = 'table';
  if (paginationBar) paginationBar.style.display = 'flex';

  // HEADER CỦA BẢNG 26 CỘT
  let headerHtml = `
    <tr>
      <th class="col-checkbox" style="width: 44px; min-width: 44px; text-align: center;">
        <input type="checkbox" id="advTableSelectAll" title="Chọn / Bỏ chọn tất cả các dòng trên trang này" onchange="advBulkManager && advBulkManager.toggleSelectAll(this.checked)">
      </th>
      <th class="col-stt" style="width: 60px; min-width: 60px; text-align: center;">STT</th>
      <th class="col-hotel-name" style="width: 250px; min-width: 250px;">
        <span class="th-badge b-base">Cơ bản</span><br>
        Tên khách sạn
      </th>
  `;

  for (let i = 1; i < 26; i++) {
    const colDef = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26[i] : { name: `Cột ${i}`, width: '130px', group: 'base', badge: 'Cơ bản' };
    
    // Đánh dấu 4 cột được bảo vệ thụ động trên Header bằng badge khiên xanh
    const isAdvProtectedCol = [11, 12, 19, 20].includes(i);
    const thClass = isAdvProtectedCol ? 'th-adv-protected' : '';
    const shieldTag = isAdvProtectedCol ? '<span style="color: #10b981; font-weight: 700; margin-left: 2px;">🛡️</span>' : '';

    let badgeClass = 'b-base';
    if (colDef.group === 'email') badgeClass = 'b-email';
    else if (colDef.group === 'zalo') badgeClass = 'b-zalo';
    else if (colDef.group === 'extra') badgeClass = 'b-extra';

    headerHtml += `
      <th class="${thClass}" style="width: ${colDef.width}; min-width: ${colDef.width};">
        <span class="th-badge ${badgeClass}">${colDef.badge}</span>${shieldTag}<br>
        ${colDef.name}
      </th>
    `;
  }

  headerHtml += `
      <th class="col-action" style="width: 140px; min-width: 140px; text-align: center;">Thao tác</th>
    </tr>
  `;
  thead.innerHTML = headerHtml;

  // PHÂN TRANG
  const totalRows = advDisplayedDataset.length;
  const currentLimit = (advPageSize === 'all' || advPageSize >= 999999) ? (totalRows || 1) : advPageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  if (advCurrentPage > totalPages) advCurrentPage = totalPages;
  if (advCurrentPage < 1) advCurrentPage = 1;
  const startIndex = (advCurrentPage - 1) * currentLimit;
  const endIndex = Math.min(startIndex + currentLimit, totalRows);
  const rowsToRender = advDisplayedDataset.slice(startIndex, endIndex);

  // RENDER TBODY
  tbody.innerHTML = rowsToRender.map((row, idx) => {
    const rowNum = startIndex + idx + 1;
    const displayStt = row.originalStt || rowNum;
    const isChecked = advBulkManager ? advBulkManager.isSelected(row.id) : false;
    const isAdvProtected = !!row.isAdvPassiveProtected;
    const hotelName = (row.cells && row.cells[0]) || row.hotelName || '(Chưa có tên)';

    const trClasses = [];
    if (isChecked) trClasses.push('is-row-selected');
    if (isAdvProtected) trClasses.push('is-adv-protected', 'is-passive-protected');
    if (row.isDup) trClasses.push('is-duplicate');
    if (row.isDupFirst) trClasses.push('is-duplicate-first');

    // 1. Khiên bảo vệ thụ động ở ô STT
    let sttShieldHtml = '';
    if (isAdvProtected) {
      const reasonTooltip = (row.advPassiveProtectReasons && row.advPassiveProtectReasons.length > 0)
        ? row.advPassiveProtectReasons.join('\n• ')
        : 'Có dữ liệu tại 4 cột HĐ/NCC độc quyền (Cột 11, 12, 19, 20)';
      sttShieldHtml = `<div class="badge-stt-shield" title="🛡️ BẢO VỆ THỤ ĐỘNG 4 CỘT (KHÔNG THỂ XÓA)&#10;Có dữ liệu tại:&#10;• ${escapeHtml(reasonTooltip)}">🛡️</div>`;
    }

    // 2. Cảnh báo trùng lặp ở ô STT
    let dupSttWarning = '';
    if (row.isDup) {
      const firstRef = row.dupNameFirstStt || row.dupPhoneFirstStt || row.dupEmailFirstStt || '';
      dupSttWarning = `<span class="stt-dup-warning" title="Dòng trùng lặp (Đứng sau cơ sở gốc #${firstRef})">⚠️ Trùng${firstRef ? ' #' + firstRef : ''}</span>`;
    } else if (row.isDupFirst) {
      dupSttWarning = `<span class="stt-dup-first" title="Cơ sở gốc đầu tiên (Có các dòng trùng đứng sau)">⭐ Gốc #${displayStt}</span>`;
    }

    // 3. Nhãn trùng lặp đằng sau Tên nhà cung cấp
    let nameDupTag = '';
    if (row.dupNameFirstStt && row.isDup) {
      nameDupTag = ` <span class="badge-dup-tag" title="Trùng Tên cơ sở với cơ sở gốc tại STT #${row.dupNameFirstStt}">[Trùng #${row.dupNameFirstStt}]</span>`;
    } else if (row.hasDupFollowers && row.isDupFirst) {
      nameDupTag = ` <span class="badge-dup-orig-tag" title="Tên cơ sở gốc đầu tiên tại STT #${displayStt}">[Gốc #${displayStt}]</span>`;
    }

    let rowHtml = `<tr class="${trClasses.join(' ')}" data-row-id="${row.id}" data-index="${idx}">
      <td class="col-checkbox" style="text-align: center;">
        <input type="checkbox" class="adv-row-cb" data-id="${row.id}" ${isChecked ? 'checked' : ''} onchange="advBulkManager && advBulkManager.toggleRow('${row.id}', this.checked)">
      </td>
      <td class="col-stt" style="text-align: center; font-weight: 700; color: var(--text-muted);">
        <div class="stt-cell-content">
          ${sttShieldHtml}
          <span class="stt-num-text">${displayStt}</span>
          ${dupSttWarning}
        </div>
      </td>
      <td class="col-hotel-name editable-cell" data-col-id="0">
        <div class="hotel-name-cell" title="${escapeHtml(hotelName)}">
          <span>🏨</span>
          <span class="hotel-name-text" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; min-width: 0;">${escapeHtml(hotelName)}</span>
          ${nameDupTag}
        </div>
      </td>
    `;

    for (let colId = 1; colId < 26; colId++) {
      const colDef = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26[colId] : { type: 'text' };
      const val = row.cells[colId] || '';
      const isNonEditable = [11, 12, 19, 20, 25].includes(colId);
      const editableClass = isNonEditable ? '' : ' editable-cell';

      if (!val) {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}" style="text-align: center;"><span class="cell-empty">-</span></td>`;
        continue;
      }

      if (colDef.type === 'phone') {
        let phoneDupTag = '';
        if (row.dupPhoneFirstStt && row.isDup) {
          phoneDupTag = ` <span class="badge-dup-tag" title="Trùng số Phone với cơ sở gốc tại STT #${row.dupPhoneFirstStt}">[Trùng #${row.dupPhoneFirstStt}]</span>`;
        } else if (row.hasDupFollowers && row.isDupFirst) {
          phoneDupTag = ` <span class="badge-dup-orig-tag" title="Số Phone gốc đầu tiên tại STT #${displayStt}">[Gốc #${displayStt}]</span>`;
        }
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-phone">${escapeHtml(val)}</span>${phoneDupTag}</td>`;
      } else if (colDef.type === 'email') {
        let emailDupTag = '';
        if (row.dupEmailFirstStt && row.isDup) {
          emailDupTag = ` <span class="badge-dup-tag" title="Trùng Email với cơ sở gốc tại STT #${row.dupEmailFirstStt}">[Trùng #${row.dupEmailFirstStt}]</span>`;
        } else if (row.hasDupFollowers && row.isDupFirst) {
          emailDupTag = ` <span class="badge-dup-orig-tag" title="Email gốc đầu tiên tại STT #${displayStt}">[Gốc #${displayStt}]</span>`;
        }
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><div class="cell-text-truncated" title="${escapeHtml(val)}">${escapeHtml(val)}${emailDupTag}</div></td>`;
      } else if (colDef.type === 'date') {
        const displayDate = (typeof normalizeDateString === 'function') ? (normalizeDateString(val) || val) : val;
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-date">📅 ${escapeHtml(displayDate)}</span></td>`;
      } else if (colDef.type === 'mark') {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}" style="text-align: center;"><span class="cell-mark-x">✓</span></td>`;
      } else if (colDef.type === 'cat') {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-cat">${escapeHtml(val)}</span></td>`;
      } else if (colDef.type === 'staff') {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-staff">👤 ${escapeHtml(val)}</span></td>`;
      } else if (colDef.type === 'ai-r') {
        const displayVal = (typeof normalizeAiReadValue === 'function') ? normalizeAiReadValue(val) : val;
        const isDate = /^\d{2}\/\d{2}\/\d{4}$/.test(displayVal);
        const tooltip = isDate ? `Đọc AI ngày: ${escapeHtml(displayVal)}` : (displayVal === 'x' ? 'Đã đọc AI (x)' : `Đọc AI: ${escapeHtml(displayVal)}`);
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-ai-read" title="${tooltip}">🤖 ${escapeHtml(displayVal)}</span></td>`;
      } else if (colDef.type === 'ai-c') {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-ai-chk">✨ ${escapeHtml(val)}</span></td>`;
      } else if (colDef.type === 'url' && val.startsWith('http')) {
        rowHtml += `<td class="col-maps" data-col-id="${colId}"><a class="cell-link" href="${escapeHtml(val)}" target="_blank" rel="noreferrer">📍 Mở Maps</a></td>`;
      } else {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><div class="cell-text-truncated" title="${escapeHtml(val)}">${escapeHtml(val)}</div></td>`;
      }
    }

    rowHtml += `
      <td class="col-action" style="text-align: center; white-space: nowrap;">
        <div style="display: inline-flex; align-items: center; justify-content: center; gap: 6px;">
          <button type="button" class="btn-view-row" onclick="openAdvRowDetail(${row.id})" title="Xem đầy đủ 26 trường">
            👁️ Xem
          </button>
          <button type="button" class="btn-delete-row" onclick="deleteSingleAdvRow(${row.id})" title="Xóa cơ sở này khỏi bảng Lọc Nâng Cao">
            🗑️ Xóa
          </button>
        </div>
      </td>
    </tr>`;

    return rowHtml;
  }).join('');

  // CẬP NHẬT THANH PHÂN TRANG
  const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  setTxt('advPageStart', totalRows === 0 ? '0' : (startIndex + 1).toLocaleString());
  setTxt('advPageEnd', endIndex.toLocaleString());
  setTxt('advPageTotal', totalRows.toLocaleString());
  setTxt('advPageTotalPages', totalPages.toLocaleString());

  const jumpInput = document.getElementById('advPageJumpInput');
  if (jumpInput) {
    jumpInput.value = advCurrentPage;
    jumpInput.max = totalPages;
  }

  const btnFirst = document.getElementById('advBtnFirstPage');
  if (btnFirst) btnFirst.disabled = advCurrentPage <= 1;
  const btnPrev = document.getElementById('advBtnPrevPage');
  if (btnPrev) btnPrev.disabled = advCurrentPage <= 1;
  const btnNext = document.getElementById('advBtnNextPage');
  if (btnNext) btnNext.disabled = advCurrentPage >= totalPages;
  const btnLast = document.getElementById('advBtnLastPage');
  if (btnLast) btnLast.disabled = advCurrentPage >= totalPages;

  if (!advBulkManager) initAdvBulkManager();
  if (advBulkManager) advBulkManager.syncUI();
}

function changeAdvPage(delta) {
  const totalRows = advDisplayedDataset.length;
  if (totalRows === 0) return;
  const currentLimit = (advPageSize === 'all' || advPageSize >= 999999) ? (totalRows || 1) : advPageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  advCurrentPage += delta;
  if (advCurrentPage < 1) advCurrentPage = 1;
  if (advCurrentPage > totalPages) advCurrentPage = totalPages;
  advRenderTable();
  const c = document.getElementById('advTableContainer');
  if (c) c.scrollTop = 0;
}

function goToAdvPage(p) {
  const totalRows = advDisplayedDataset.length;
  if (totalRows === 0) return;
  const currentLimit = (advPageSize === 'all' || advPageSize >= 999999) ? (totalRows || 1) : advPageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  let pageNum = parseInt(p, 10);
  if (isNaN(pageNum) || pageNum < 1) pageNum = 1;
  if (pageNum > totalPages) pageNum = totalPages;
  advCurrentPage = pageNum;
  advRenderTable();
  const c = document.getElementById('advTableContainer');
  if (c) c.scrollTop = 0;
}

function goToAdvLastPage() {
  const totalRows = advDisplayedDataset.length;
  const currentLimit = (advPageSize === 'all' || advPageSize >= 999999) ? (totalRows || 1) : advPageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  goToAdvPage(totalPages);
}

function changeAdvPageSize(sz) {
  if (sz === 'all') {
    advPageSize = 999999;
  } else {
    advPageSize = parseInt(sz, 10) || 50;
  }
  advCurrentPage = 1;
  advRenderTable();
}

// KHỞI TẠO BULK SELECTION MANAGER CHO LỌC NÂNG CAO
function initAdvBulkManager() {
  if (typeof BulkSelectionManager === 'undefined') return;
  advBulkManager = new BulkSelectionManager({
    tableId: 'advDataTable',
    selectAllId: 'advTableSelectAll',
    rowCheckboxClass: 'adv-row-cb',
    buttonIds: ['btnAdvTableBulkDelete'],
    getVisibleIds: () => {
      const totalRows = advDisplayedDataset.length;
      const currentLimit = (advPageSize === 'all' || advPageSize >= 999999) ? (totalRows || 1) : advPageSize;
      const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
      let p = advCurrentPage;
      if (p > totalPages) p = totalPages;
      if (p < 1) p = 1;
      const startIndex = (p - 1) * currentLimit;
      const endIndex = Math.min(startIndex + currentLimit, totalRows);
      return advDisplayedDataset.slice(startIndex, endIndex).map(r => r.id);
    },
    getAllItemIds: () => advHotelDataset.map(r => r.id),
    confirmTitle: 'Xác Nhận Xóa Dữ Liệu Đã Chọn (Lọc Nâng Cao)',
    confirmMessage: (count) => `Bạn có chắc chắn muốn xóa ${count} nhà cung cấp đã chọn khỏi bảng Lọc Nâng Cao?`,
    confirmNote: '💡 <em>Thao tác sẽ loại bỏ các dòng đã chọn khỏi bảng hiện tại.</em>',
    confirmBtnText: '🗑️ Xác nhận xóa',
    btnLabelTemplate: (count) => `🗑️ Xóa đã chọn (${count})`,
    onDelete: (selectedIds) => {
      bulkDeleteAdvTableRows(selectedIds);
    }
  });
}

function bulkDeleteAdvTableRows(selectedIds) {
  if (!selectedIds || selectedIds.length === 0) return;
  const delSet = new Set(selectedIds.map(String));

  const itemsToDelete = advHotelDataset.filter(i => delSet.has(String(i.id)));
  advHotelDataset = advHotelDataset.filter(i => !delSet.has(String(i.id)));

  if (itemsToDelete.length > 0 && typeof advFilterHistoryList !== 'undefined') {
    const timestamp = new Date().toLocaleTimeString('vi-VN');
    itemsToDelete.forEach(targetItem => {
      const isShielded = !!targetItem.isAdvPassiveProtected;
      const historyReason = isShielded
        ? 'Xóa chủ động hàng loạt (Có khiên 🛡️: Thụ động 4 cột)'
        : 'Xóa chủ động hàng loạt';

      const clonedItem = JSON.parse(JSON.stringify(targetItem));
      if (clonedItem._historyStt) delete clonedItem._historyStt;
      advFilterHistoryList.push({
        id: 'adv_hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
        item: clonedItem,
        sourceType: 'table',
        reason: historyReason,
        timestamp: timestamp
      });
    });
  }

  if (advBulkManager) advBulkManager.clearSelection();
  updateAdvGeneralStats();
  advApplyFilters();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();

  if (typeof showToast === 'function') {
    showToast(`Đã xóa ${delSet.size} cơ sở đã chọn khỏi bảng Lọc Nâng Cao!`, 'success');
  }
}

function deleteSingleAdvRow(id) {
  const targetItem = advHotelDataset.find(r => String(r.id) === String(id));
  if (targetItem && typeof advFilterHistoryList !== 'undefined') {
    const isShielded = !!targetItem.isAdvPassiveProtected;
    const historyReason = isShielded
      ? 'Xóa chủ động (Có khiên 🛡️: Thụ động 4 cột)'
      : 'Xóa chủ động';

    const clonedItem = JSON.parse(JSON.stringify(targetItem));
    if (clonedItem._historyStt) delete clonedItem._historyStt;
    advFilterHistoryList.push({
      id: 'adv_hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
      item: clonedItem,
      sourceType: 'table',
      reason: historyReason,
      timestamp: new Date().toLocaleTimeString('vi-VN')
    });
  }

  advHotelDataset = advHotelDataset.filter(i => String(i.id) !== String(id));
  if (advBulkManager) advBulkManager.selectedIds.delete(String(id));
  updateAdvGeneralStats();
  advApplyFilters();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();

  if (typeof showToast === 'function') {
    showToast('Đã xóa cơ sở khỏi bảng Lọc Nâng Cao!', 'info');
  }
}

function openAdvRowDetail(id) {
  const item = advHotelDataset.find(r => String(r.id) === String(id));
  if (!item) return;
  if (typeof openRowDetailWithItem === 'function') {
    openRowDetailWithItem(item);
  } else if (typeof openRowDetail === 'function') {
    openRowDetail(id);
  }
}

// XỬ LÝ CLICK CHUỘT PHẢI ĐỂ CHỈNH SỬA TRỰC TIẾP TRÊN BẢNG LỌC NÂNG CAO
function handleAdvTableContextMenu(e) {
  const td = e.target ? e.target.closest('td') : null;
  if (!td) return;
  if (!td.classList.contains('editable-cell')) return;
  if (td.dataset.colId === undefined) return;

  const colId = parseInt(td.dataset.colId, 10);
  if (isNaN(colId)) return;
  if ([11, 12, 19, 20, 25].includes(colId)) return;

  const tr = td.closest('tr');
  if (!tr) return;
  const rowId = tr.getAttribute('data-row-id');
  if (!rowId) return;

  const item = advHotelDataset.find(r => String(r.id) === String(rowId));
  if (!item) return;

  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();

  const rawVal = (item.cells && item.cells[colId] !== undefined) ? item.cells[colId] : '';

  const isTargetSelected = (advBulkManager && advBulkManager.isSelected(rowId));
  const isBulkEdit = isTargetSelected && advBulkManager.selectedIds.size > 1;
  const targetIds = isBulkEdit ? Array.from(advBulkManager.selectedIds) : [rowId];

  if (typeof startInlineEdit === 'function') {
    startInlineEdit({
      tableType: 'adv',
      td: td,
      tr: tr,
      colId: colId,
      rowId: rowId,
      item: item,
      initialVal: rawVal,
      onSave: (newVal) => {
        const colDef = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26[colId] : null;
        if (colDef) {
          if (colDef.type === 'phone' && typeof formatPhoneNumber === 'function') {
            newVal = formatPhoneNumber(newVal);
          } else if (colDef.type === 'date' && typeof normalizeDateString === 'function') {
            newVal = normalizeDateString(newVal);
          } else if (colDef.type === 'ai-r' && typeof normalizeAiReadValue === 'function') {
            newVal = normalizeAiReadValue(newVal);
          }
        } else if (colId === 2 && typeof formatPhoneNumber === 'function') {
          newVal = formatPhoneNumber(newVal);
        }

        targetIds.forEach(tId => {
          const tItem = advHotelDataset.find(r => String(r.id) === String(tId));
          if (tItem) {
            if (!tItem.cells) tItem.cells = new Array(26).fill('');
            tItem.cells[colId] = newVal;
            if (colId === 0) tItem.hotelName = newVal;
            if (colId === 1) tItem.email = newVal;
            if (colId === 2) tItem.phone = newVal;
            if (colId === 3) tItem.category = newVal;
            if (colId === 24) tItem.address = newVal;
          }
        });

        // Đánh giá lại bảo vệ thụ động
        evaluateAdvPassiveProtectionOnDataset();
        updateAdvGeneralStats();
        advApplyFilters();

        // Hiệu ứng nhấp nháy xanh
        targetIds.forEach(tId => {
          const newTr = document.querySelector(`#advTableBody tr[data-row-id="${tId}"]`);
          if (newTr) {
            const newTd = newTr.querySelector(`td[data-col-id="${colId}"]`);
            if (newTd) newTd.classList.add('cell-just-edited');
          }
        });

        if (typeof showToast === 'function') {
          const colDef = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26[colId] : null;
          const colName = colDef ? colDef.name : `cột ${colId}`;
          if (isBulkEdit) {
            showToast(`⚡ Đã cập nhật hàng loạt cột "${colName}" cho ${targetIds.length} cơ sở được chọn trong Lọc Nâng Cao!`, 'success');
          } else {
            showToast(`Đã lưu "${colName}" thành công!`, 'success');
          }
        }
      }
    });
  }
}

// ========================================================
// CÁC THAO TÁC TRÊN THANH CÔNG CỤ (ACTION TOOLBAR)
// ========================================================
function toggleAdvStickyMode() {
  const container = document.getElementById('advTableContainer');
  const btn = document.getElementById('advStickyToggleBtn');
  advIsStickyEnabled = !advIsStickyEnabled;

  if (container) container.classList.toggle('table-sticky', advIsStickyEnabled);
  if (btn) {
    btn.textContent = advIsStickyEnabled ? '📌 Ghim cột Tên: BẬT' : '🔓 Ghim cột Tên: TẮT';
    btn.classList.toggle('btn-subtle', advIsStickyEnabled);
    btn.classList.toggle('btn-danger', !advIsStickyEnabled);
  }
  if (typeof showToast === 'function') {
    showToast(advIsStickyEnabled ? 'Đã BẬT ghim cột Tên & STT trong Lọc Nâng Cao' : 'Đã TẮT ghim cột', 'info');
  }
}

function standardizeAdvDatesNow() {
  if (advHotelDataset.length === 0) {
    if (typeof showToast === 'function') showToast('Chưa có dữ liệu để chuẩn hóa ngày!', 'warning');
    return;
  }
  let count = 0;
  const dateCols = [5, 8, 9, 10, 11, 12, 16, 17, 18, 19, 20];
  advHotelDataset.forEach(item => {
    dateCols.forEach(c => {
      const v = item.cells[c];
      if (v && typeof normalizeDateString === 'function') {
        const nv = normalizeDateString(v);
        if (nv !== v) {
          item.cells[c] = nv;
          count++;
        }
      }
    });
    [13, 21].forEach(c => {
      const v = item.cells[c];
      if (v && typeof normalizeAiReadValue === 'function') {
        const nv = normalizeAiReadValue(v);
        if (nv !== v) {
          item.cells[c] = nv;
          count++;
        }
      }
    });
  });

  evaluateAdvPassiveProtectionOnDataset();
  updateAdvGeneralStats();
  advApplyFilters();

  if (typeof showToast === 'function') {
    showToast(`Đã chuẩn hóa thành công ${count} ô ngày tháng trong Lọc Nâng Cao!`, 'success');
  }
}

function clearAdvData() {
  if (advHotelDataset.length === 0) return;
  if (!confirm('Bạn có chắc chắn muốn xóa toàn bộ dữ liệu trong bảng Lọc Nâng Cao không?')) return;
  advHotelDataset = [];
  advDisplayedDataset = [];
  advOriginalDatasetSnapshot = [];
  advFilterHistoryList = [];
  advCurrentFileName = 'Chưa nạp tệp';
  updateAdvCurrentFileNameDisplay('Chưa nạp tệp');
  if (advBulkManager) advBulkManager.clearSelection();
  updateAdvGeneralStats();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();
  advRenderTable();
  if (typeof showToast === 'function') showToast('Đã xóa trắng bảng dữ liệu Lọc Nâng Cao!', 'info');
}

function exportAdvExcel() {
  const exportItems = advDisplayedDataset.length > 0 ? advDisplayedDataset : advHotelDataset;
  if (exportItems.length === 0) {
    if (typeof showToast === 'function') showToast('Không có dữ liệu để xuất file Excel!', 'warning');
    return;
  }

  const headers = (typeof EXPORT_HEADERS !== 'undefined') ? EXPORT_HEADERS : (typeof SCHEMA_26 !== 'undefined' ? SCHEMA_26.map(c => c.name) : []);
  const exportRows = [headers];

  exportItems.forEach((item, idx) => {
    const row = [];
    for (let c = 0; c < 26; c++) {
      row.push(item.cells[c] !== undefined ? item.cells[c] : '');
    }
    exportRows.push(row);
  });

  const ws = XLSX.utils.aoa_to_sheet(exportRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Loc_Nang_Cao');

  const baseName = advCurrentFileName.replace(/\.[^/.]+$/, '');
  const outFileName = `${baseName}_LocNangCao_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, outFileName);

  if (typeof showToast === 'function') {
    showToast(`Đã xuất thành công tệp Excel: ${outFileName}`, 'success');
  }
}

function saveAdvToIndexedDB() {
  if (advHotelDataset.length === 0) {
    if (typeof showToast === 'function') showToast('Chưa có dữ liệu để lưu vào IndexedDB!', 'warning');
    return;
  }
  if (typeof saveToIndexedDBWithDataset === 'function') {
    saveToIndexedDBWithDataset(advHotelDataset);
  } else if (typeof saveToIndexedDB === 'function') {
    saveToIndexedDB();
  }
}

function copyAdvTableToJson() {
  if (advDisplayedDataset.length === 0) {
    if (typeof showToast === 'function') showToast('Bảng chưa có dữ liệu để sao chép JSON!', 'warning');
    return;
  }
  const headers = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26.map(c => c.name) : [];
  const exportData = advDisplayedDataset.map(item => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = item.cells[idx] || '';
    });
    return obj;
  });

  navigator.clipboard.writeText(JSON.stringify(exportData, null, 2))
    .then(() => {
      if (typeof showToast === 'function') showToast(`Đã sao chép JSON của ${advDisplayedDataset.length} cơ sở!`, 'success');
    })
    .catch(() => {
      if (typeof showToast === 'function') showToast('Lỗi khi sao chép JSON vào clipboard!', 'error');
    });
}

function copyAdvTableData() {
  if (advDisplayedDataset.length === 0) {
    if (typeof showToast === 'function') showToast('Bảng chưa có dữ liệu để sao chép!', 'warning');
    return;
  }
  const headers = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26.map(c => c.name) : [];
  let tsvContent = headers.join('\t') + '\n';

  advDisplayedDataset.forEach(item => {
    const rowVals = [];
    for (let c = 0; c < 26; c++) {
      let cellStr = String(item.cells[c] || '').replace(/[\t\n\r]+/g, ' ');
      rowVals.push(cellStr);
    }
    tsvContent += rowVals.join('\t') + '\n';
  });

  navigator.clipboard.writeText(tsvContent)
    .then(() => {
      if (typeof showToast === 'function') showToast(`Đã sao chép 26 cột của ${advDisplayedDataset.length} dòng vào Clipboard!`, 'success');
    })
    .catch(() => {
      if (typeof showToast === 'function') showToast('Lỗi khi sao chép dữ liệu vào clipboard!', 'error');
    });
}

function executeAdvPrioritySort() {
  if (advDisplayedDataset.length === 0) return;
  advDisplayedDataset.sort((a, b) => {
    // 1. Số sao
    const starA = (a.cells[0] || '').match(/(\d)\s*sao/i);
    const starB = (b.cells[0] || '').match(/(\d)\s*sao/i);
    const numA = starA ? parseInt(starA[1], 10) : 0;
    const numB = starB ? parseInt(starB[1], 10) : 0;
    if (numA !== numB) return numB - numA;

    // 2. Có khiên bảo vệ 4 cột
    if (a.isAdvPassiveProtected !== b.isAdvPassiveProtected) {
      return a.isAdvPassiveProtected ? -1 : 1;
    }

    // 3. Có SĐT
    const hasPhoneA = !!a.cells[2];
    const hasPhoneB = !!b.cells[2];
    if (hasPhoneA !== hasPhoneB) return hasPhoneA ? -1 : 1;

    return (a.originalStt || 0) - (b.originalStt || 0);
  });

  advCurrentPage = 1;
  advRenderTable();
  const resetBtn = document.getElementById('btnAdvResetSort');
  if (resetBtn) resetBtn.style.display = 'inline-flex';
  if (typeof showToast === 'function') showToast('Đã sắp xếp ưu tiên dữ liệu trong Lọc Nâng Cao!', 'success');
}

function resetAdvSortOrder() {
  if (advOriginalDatasetSnapshot.length === 0) return;
  advHotelDataset = JSON.parse(JSON.stringify(advOriginalDatasetSnapshot));
  evaluateAdvPassiveProtectionOnDataset();
  const resetBtn = document.getElementById('btnAdvResetSort');
  if (resetBtn) resetBtn.style.display = 'none';
  advApplyFilters();
  if (typeof showToast === 'function') showToast('Đã khôi phục thứ tự gốc trong Lọc Nâng Cao!', 'info');
}

// DROPDOWN FILTER & TỈNH THÀNH TRONG LỌC NÂNG CAO
function populateAdvDropdownFilters() {
  const staffSelect = document.getElementById('advFilterStaff');
  const catSelect = document.getElementById('advFilterCategory');

  if (staffSelect) {
    const staffs = new Set();
    advHotelDataset.forEach(i => {
      const s = String(i.cells[6] || '').trim();
      if (s) staffs.add(s);
    });
    staffSelect.innerHTML = '<option value="">-- Tất cả NV gọi --</option>' +
      Array.from(staffs).sort().map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
  }

  if (catSelect) {
    const cats = new Set();
    advHotelDataset.forEach(i => {
      const c = String(i.cells[3] || '').trim();
      if (c) cats.add(c);
    });
    catSelect.innerHTML = '<option value="">-- Loại hình Category --</option>' +
      Array.from(cats).sort().map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  }

  // Khởi tạo danh sách 63 tỉnh thành
  const listEl = document.getElementById('advProvinceCheckboxList');
  if (listEl && typeof VIETNAM_PROVINCES !== 'undefined') {
    listEl.innerHTML = VIETNAM_PROVINCES.map(p => `
      <label class="province-checkbox-item">
        <input type="checkbox" value="${escapeHtml(p)}" onchange="onAdvProvinceCheckboxChange(this)">
        <span>${escapeHtml(p)}</span>
      </label>
    `).join('');
  }
}

function toggleAdvProvinceDropdown(e) {
  if (e) e.stopPropagation();
  const panel = document.getElementById('advProvinceDropdownPanel');
  if (!panel) return;
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

function closeAdvProvinceDropdown() {
  const panel = document.getElementById('advProvinceDropdownPanel');
  if (panel) panel.style.display = 'none';
  advApplyFilters();
}

function onAdvProvinceCheckboxChange(cb) {
  const prov = cb.value;
  if (cb.checked) {
    advSelectedProvinces.add(prov);
  } else {
    advSelectedProvinces.delete(prov);
  }
  updateAdvProvinceBadge();
}

function updateAdvProvinceBadge() {
  const count = advSelectedProvinces.size;
  const label = document.getElementById('advProvinceBtnLabel');
  if (label) label.textContent = `📍 Chọn Tỉnh thành (${count})`;
  const badge = document.getElementById('advProvinceSelectedCountBadge');
  if (badge) badge.textContent = `${count}/63`;
}

function selectAllAdvProvinces(selectAll) {
  const cbs = document.querySelectorAll('#advProvinceCheckboxList input[type="checkbox"]');
  cbs.forEach(cb => {
    cb.checked = selectAll;
    if (selectAll) advSelectedProvinces.add(cb.value);
    else advSelectedProvinces.delete(cb.value);
  });
  updateAdvProvinceBadge();
}

function filterAdvProvinceCheckboxList() {
  const q = document.getElementById('advProvinceSearchInput')?.value.toLowerCase().trim() || '';
  const items = document.querySelectorAll('#advProvinceCheckboxList .province-checkbox-item');
  items.forEach(it => {
    const text = it.textContent.toLowerCase();
    it.style.display = text.includes(q) ? 'flex' : 'none';
  });
}

// SELECTOR CỘT TÌM KIẾM CHO LỌC NÂNG CAO
function toggleAdvSearchColDropdown(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('advSearchColMenu');
  if (!menu) return;
  menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
}

function selectAdvSearchCol(colKey, label) {
  advCurrentSearchCol = colKey;
  const labelEl = document.getElementById('advSearchColLabel');
  if (labelEl) labelEl.textContent = label;
  const menu = document.getElementById('advSearchColMenu');
  if (menu) menu.style.display = 'none';
  document.querySelectorAll('#advSearchColMenu .main-search-col-option').forEach(opt => {
    opt.classList.toggle('active', opt.dataset.col === colKey);
  });
  advApplyFilters();
}

// KHỞI TẠO EVENT LISTENERS CHO LỌC NÂNG CAO
function initAdvancedFilterModule() {
  // Lắng nghe chuột phải trên #advDataTable để chỉnh sửa trực tiếp
  const advTable = document.getElementById('advDataTable');
  if (advTable && !advTable._hasAdvInlineEditEvents) {
    advTable._hasAdvInlineEditEvents = true;
    advTable.addEventListener('contextmenu', handleAdvTableContextMenu);
  }

  // Khởi tạo dropzone cho Lọc nâng cao
  const dropzone = document.getElementById('advDropzone');
  if (dropzone && !dropzone._hasAdvDropzoneEvents) {
    dropzone._hasAdvDropzoneEvents = true;
    ['dragenter', 'dragover'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add('dragover');
      });
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('dragover');
      });
    });

    dropzone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const file = dt && dt.files && dt.files[0];
      if (file) {
        processAdvUploadedFile(file);
      }
    });
  }

  // Đóng dropdown khi click ra ngoài
  document.addEventListener('click', (e) => {
    const provWrapper = document.getElementById('advProvincePickerWrapper');
    if (provWrapper && !provWrapper.contains(e.target)) {
      const pPanel = document.getElementById('advProvinceDropdownPanel');
      if (pPanel && pPanel.style.display !== 'none') {
        pPanel.style.display = 'none';
        advApplyFilters();
      }
    }

    const colSel = document.getElementById('advSearchColSelector');
    if (colSel && !colSel.contains(e.target)) {
      const cMenu = document.getElementById('advSearchColMenu');
      if (cMenu) cMenu.style.display = 'none';
    }
  });
}

// Tự động khởi tạo khi DOM sẵn sàng
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdvancedFilterModule);
  } else {
    initAdvancedFilterModule();
  }
}
