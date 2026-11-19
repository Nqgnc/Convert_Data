/**
 * DATA PARSER, IMPORTER & EXPORTER ENGINE
 * Xử lý tệp Excel/CSV/JSON, chuẩn hóa 26 cột, hợp nhất file và xuất dữ liệu
 */

// ========================================================
// ĐỌC VÀ CHUYỂN ĐỔI TỆP TIN SANG 26 CỘT CHUẨN (EXCEL, CSV, JSON)
// ========================================================
function handleFileSelect(event) {
  const file = event.target.files[0];
  if (file) {
    processUploadedFile(file);
  }
}

// PROCESS UPLOADED EXCEL/CSV/JSON
function processUploadedFile(file) {
  if (!file) return;
  const fileNameLower = (file.name || '').toLowerCase();
  const isJson = fileNameLower.endsWith('.json') || file.type === 'application/json';

  if (isJson) {
    showToast(`Đang đọc tệp JSON: ${file.name}...`, 'info');
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        parseJsonTo26Columns(e.target.result, file.name);
      } catch (err) {
        showToast('Lỗi khi đọc file JSON: ' + err.message, 'error');
      }
    };
    reader.readAsText(file, 'UTF-8');
    return;
  }

  showToast(`Đang đọc tệp: ${file.name}...`, 'info');
  const reader = new FileReader();

  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array', cellDates: false, raw: false });
      parseSheetTo26Columns(workbook, file.name);
    } catch (err) {
      showToast('Lỗi khi đọc file: ' + err.message, 'error');
    }
  };
  reader.readAsArrayBuffer(file);
}

// PARSE JSON FILE OR STRING INTO EXACT 26 COLUMNS
function parseJsonTo26Columns(jsonContent, fileName) {
  let parsed;
  try {
    parsed = typeof jsonContent === 'string' ? JSON.parse(jsonContent) : jsonContent;
  } catch (err) {
    showToast('Lỗi phân tích cú pháp JSON: ' + err.message, 'error');
    return;
  }

  if (!parsed) {
    showToast('Tệp JSON rỗng hoặc không hợp lệ!', 'warning');
    return;
  }

  let dataList = [];
  if (Array.isArray(parsed)) {
    dataList = parsed;
  } else if (parsed && Array.isArray(parsed.data)) {
    dataList = parsed.data;
  } else if (parsed && Array.isArray(parsed.items)) {
    dataList = parsed.items;
  } else if (typeof parsed === 'object') {
    dataList = [parsed];
  }

  if (dataList.length === 0) {
    showToast('Không tìm thấy đối tượng dữ liệu trong tệp JSON!', 'warning');
    return;
  }

  const parsedItems = [];

  dataList.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;

    // STT resolution: supports "STT" and "stt"
    let sttVal = idx + 1;
    const rawStt = (item['STT'] !== undefined && item['STT'] !== null && String(item['STT']).trim() !== '')
      ? item['STT']
      : ((item['stt'] !== undefined && item['stt'] !== null && String(item['stt']).trim() !== '') ? item['stt'] : null);
    if (rawStt !== null) {
      const parsedNum = parseInt(rawStt, 10);
      if (!isNaN(parsedNum)) sttVal = parsedNum;
    }

    const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
    const totalCols = isRes ? 28 : 26;
    const cells = new Array(totalCols).fill('');

    // Col 0: Tên khách sạn / Tên nhà hàng
    cells[0] = String(item['Tên nhà hàng'] || item['Tên khách sạn'] || item['title'] || item['hotel_name'] || item['restaurant_name'] || '').trim();

    // Col 1: Email:
    cells[1] = String(item['Email'] || item['email'] || item['Email:'] || item['email_addr'] || '').trim();

    // Col 2: Phone
    const rawPhone = item['Phone'] !== undefined ? item['Phone'] : (item['phone'] !== undefined ? item['phone'] : '');
    cells[2] = formatPhoneNumber(rawPhone);

    // Col 3: CategoryName
    cells[3] = String(item['CategoryName'] || item['cuisineType'] || item['category'] || '').trim();

    // Col 4: Ghi chú
    cells[4] = String(item['Ghi chú'] || item['notes'] || '').trim();

    // Col 5: Ngày tương tác (date)
    cells[5] = normalizeDateString(item['Ngày tương tác'] || item['contact_date'] || '');

    // Col 6: Tên nv gọi
    cells[6] = String(item['Tên nv gọi'] || item['staff_name'] || '').trim();

    // Col 7: Email (mark)
    const rawMailMark = item['Emai'] !== undefined ? item['Emai'] : (item['Email (mark)'] !== undefined ? item['Email (mark)'] : (item['mail_mark'] !== undefined ? item['mail_mark'] : ''));
    if (rawMailMark) {
      cells[7] = String(rawMailMark).trim().toLowerCase() === 'x' ? 'x' : String(rawMailMark).trim();
    } else {
      cells[7] = '';
    }

    // Col 8: Gửi email (date)
    cells[8] = normalizeDateString(item['Gửi email'] || item['Gửi Emai'] || item['Gửi Email'] || item['mail_send'] || '');

    // Col 9: Nhắc L1 (date)
    cells[9] = normalizeDateString(item['Nhắc L1'] || item['Nhắc l1'] || item['mail_rem1'] || '');

    // Col 10: Nhắc lần 2 (date)
    cells[10] = normalizeDateString(item['Nhắc lần 2'] || item['Nhắc L2'] || item['mail_rem2'] || '');

    // Col 11: Ngày nhận Báo giá, Hợp đồng (date)
    cells[11] = normalizeDateString(item['Ngày nhận Báo giá, Hợp đồng'] || item['mail_quote'] || '');

    // Col 12: Ngày up TT NCC (date)
    cells[12] = normalizeDateString(item['Ngày up TT NCC'] || item['mail_up_ncc'] || '');

    // Col 13: Đọc AI
    cells[13] = normalizeAiReadValue(item['Đọc AI'] || item['Đọc AI (Email)'] || item['Đọc AI Email'] || item['mail_ai_read'] || '');

    // Col 14: Kiểm tra Dữ liệu AI
    cells[14] = String(item['Kiểm tra Dữ liệu AI'] || item['Kiểm tra dữ liệu AI'] || item['mail_ai_chk'] || '').trim();

    // Col 15: Zalo (mark)
    const rawZaloMark = item['Zalo'] !== undefined ? item['Zalo'] : (item['zalo_mark'] !== undefined ? item['zalo_mark'] : '');
    if (rawZaloMark) {
      cells[15] = String(rawZaloMark).trim().toLowerCase() === 'x' ? 'x' : String(rawZaloMark).trim();
    } else {
      cells[15] = '';
    }

    // Col 16: Gửi zalo (date)
    cells[16] = normalizeDateString(item['Gửi zalo'] || item['Gửi Zalo'] || item['zalo_send'] || '');

    // Col 17: Nhắc lần 1 (Zalo) (date)
    cells[17] = normalizeDateString(item['Nhắc lần 1'] || item['Nhắc L1 (Zalo)'] || item['zalo_rem1'] || '');

    // Col 18: Nhắc lần 2 (Zalo) (date)
    cells[18] = normalizeDateString(item['Nhắc lần 2 (Zalo)'] || item['zalo_rem2'] || '');

    // Col 19: Ngày nhận Báo giá, Hợp đồng (Zalo) (date)
    cells[19] = normalizeDateString(item['Ngày nhận Báo giá, Hợp đồng (Zalo)'] || item['zalo_quote'] || '');

    // Col 20: Ngày up TT NCC (Zalo) (date)
    cells[20] = normalizeDateString(item['Ngày up TT NCC (Zalo)'] || item['zalo_up_ncc'] || '');

    // Col 21: Đọc AI (Zalo)
    cells[21] = normalizeAiReadValue(item['Đọc AI (Zalo)'] || item['Đọc AI Zalo'] || item['zalo_ai_read'] || '');

    // Col 22: Kiểm tra Dữ liệu AI (Zalo)
    cells[22] = String(item['Kiểm tra Dữ liệu AI (Zalo)'] || item['zalo_ai_chk'] || '').trim();

    // Col 23: Khác
    cells[23] = String(item['Khác'] || item['other'] || '').trim();

    // Col 24: Address
    cells[24] = String(item['Address'] || item['address'] || '').trim();

    // Col 25/27: url (and fallback to source if url is empty)
    let urlVal = item['url'] || item['Url'] || item['URL'] || '';
    if (!urlVal && (item['source'] || item['Source'])) {
      urlVal = item['source'] || item['Source'];
    }

    if (isRes) {
      let wardVal = String(item['Phường xã'] || item['Phường/Xã'] || item['phuong_xa'] || item['ward'] || '').trim();
      let provVal = String(item['Tỉnh thành'] || item['Tỉnh/Thành'] || item['tinh_thanh'] || item['province'] || '').trim();

      if (cells[24]) {
        const ext = (typeof extractWardAndProvinceFromAddress === 'function')
          ? extractWardAndProvinceFromAddress(cells[24])
          : { ward: '', province: '' };
        if (!wardVal) wardVal = ext.ward;
        if (!provVal) provVal = ext.province;
      } else {
        wardVal = '';
        provVal = '';
      }

      cells[25] = wardVal;
      cells[26] = provVal;
      cells[27] = String(urlVal || item['link'] || '').trim();
    } else {
      cells[25] = String(urlVal || item['link'] || '').trim();
    }

    // Ignored non-standard fields: totalScore, website, facebook, instagram are omitted

    parsedItems.push({
      id: idx + 1,
      originalStt: sttVal,
      cells: cells,
      rawSource: String(item['source'] || item['Source'] || '').trim(),
      isSmartProtected: false,
      isSmartWarned: false,
      isSmartDual: false,
      isDup: false,
      isDupFirst: false
    });
  });

  if (parsedItems.length === 0) {
    showToast('Không tìm thấy dữ liệu khách sạn hợp lệ trong file JSON!', 'warning');
    return;
  }

  hotelDataset = parsedItems;
  originalDatasetSnapshot = JSON.parse(JSON.stringify(hotelDataset));
  filterHistoryList = [];
  if (typeof resetHistoryTabSttCounters === 'function') resetHistoryTabSttCounters();
  dupCheckPerformed = false;
  dupStats = { total: 0, name: 0, phone: 0, email: 0 };
  updateCurrentFileNameDisplay(fileName || 'Du_Lieu_JSON.json');
  evaluatePassiveProtectionOnDataset();
  updateGeneralStats();
  evaluateSmartFiltersOnDataset();
  populateDropdownFilters();
  applyFilters();
  updateDupUIStats();
  if (typeof updateFormatUIStats === 'function') updateFormatUIStats();

  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const itemType = isRestaurant ? 'nhà hàng' : 'khách sạn';
  showToast(`Đã tải thành công ${hotelDataset.length} ${itemType} từ tệp JSON!`, 'success');
  switchTab(isRestaurant ? 'restaurant' : 'main');
  if (typeof saveWorkspaceState === 'function') {
    saveWorkspaceState(currentWorkspace);
  }
}

// PARSE 2D ARRAY INTO EXACT 26 COLUMNS
function parseSheetTo26Columns(workbook, fileName) {
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

  if (!rows || rows.length === 0) {
    showToast('Tệp không có dữ liệu!', 'warning');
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

  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const activeSchema = isRestaurant ? SCHEMA_28_RESTAURANT : SCHEMA_26;
  const fileHeaders = rows[headerRowIndex] || [];
  const dataRows = rows.slice(headerRowIndex + 1);
  const colMap = mapHeadersTo26(fileHeaders);

  const parsedItems = [];
  dataRows.forEach((row, rowIndex) => {
    if (!row || row.every(c => String(c).trim() === '')) return;

    const cells = new Array(activeSchema.length).fill('');

    for (let colId = 0; colId < activeSchema.length; colId++) {
      const sourceIdx = colMap[colId];
      let val = sourceIdx !== undefined && sourceIdx < row.length ? row[sourceIdx] : '';

      const colDef = activeSchema[colId];
      if (!colDef) continue;
      if (colDef.type === 'phone') {
        val = formatPhoneNumber(val);
      } else if (colDef.type === 'date') {
        val = normalizeDateString(val);
      } else if (colDef.type === 'mark') {
        val = String(val).trim().toLowerCase() === 'x' ? 'x' : (val ? 'x' : '');
      } else if (colDef.type === 'ai-r') {
        val = normalizeAiReadValue(val);
      } else {
        val = val !== null && val !== undefined ? String(val).trim() : '';
      }

      cells[colId] = val;
    }

    // Với tab Nhà hàng (28 cột): Tự động trích xuất Phường xã (cells[25]) và Tỉnh thành (cells[26]) từ cột Address (cells[24])
    if (isRestaurant) {
      if (!cells[27] && colMap[25] !== undefined && colMap[25] < row.length && colMap[27] === undefined) {
        cells[27] = String(row[colMap[25]] || '').trim();
      }

      const rawAddr = cells[24] || '';
      if (rawAddr) {
        const ext = (typeof extractWardAndProvinceFromAddress === 'function')
          ? extractWardAndProvinceFromAddress(rawAddr)
          : { ward: '', province: '' };
        if (!cells[25]) cells[25] = ext.ward;
        if (!cells[26]) cells[26] = ext.province;
      } else {
        cells[25] = '';
        cells[26] = '';
      }
    }

    parsedItems.push({
      id: rowIndex + 1,
      cells: cells,
      isSmartProtected: false,
      isSmartWarned: false,
      isSmartDual: false
    });
  });

  if (parsedItems.length === 0) {
    showToast('Không tìm thấy dữ liệu khách sạn hợp lệ!', 'warning');
    return;
  }

  hotelDataset = parsedItems;
  hotelDataset.forEach((item, idx) => {
    item.originalStt = idx + 1;
    item.isDup = false;
    item.isDupFirst = false;
  });
  originalDatasetSnapshot = JSON.parse(JSON.stringify(hotelDataset));
  filterHistoryList = [];
  if (typeof resetHistoryTabSttCounters === 'function') resetHistoryTabSttCounters();
  dupCheckPerformed = false;
  dupStats = { total: 0, name: 0, phone: 0, email: 0 };
  const itemType = isRestaurant ? 'nhà hàng' : 'khách sạn';
  updateCurrentFileNameDisplay(fileName || (isRestaurant ? 'Tệp_Nhà_Hàng.xlsx' : 'Tệp_Khách_Sạn.xlsx'));
  evaluatePassiveProtectionOnDataset();
  updateGeneralStats();
  evaluateSmartFiltersOnDataset();
  populateDropdownFilters();
  applyFilters();
  updateDupUIStats();
  if (typeof updateFormatUIStats === 'function') updateFormatUIStats();

  showToast(`Đã tải thành công ${hotelDataset.length} ${itemType} với đủ ${isRestaurant ? 28 : 26} cột!`, 'success');
  switchTab(isRestaurant ? 'restaurant' : 'main');
  if (typeof saveWorkspaceState === 'function') {
    saveWorkspaceState(currentWorkspace);
  }
}

function mapHeadersTo26(headers) {
  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const activeSchema = isRestaurant ? SCHEMA_28_RESTAURANT : SCHEMA_26;
  const map = {};
  const usedIndices = new Set();
  const cleanHeaders = headers.map(h => String(h || '').trim().toLowerCase());

  function findIndex(patterns) {
    for (let i = 0; i < cleanHeaders.length; i++) {
      if (usedIndices.has(i)) continue;
      for (const p of patterns) {
        if (cleanHeaders[i].includes(p.toLowerCase())) {
          usedIndices.add(i);
          return i;
        }
      }
    }
    return -1;
  }

  // Nếu file có đủ 28 cột khớp với schema 28
  if (isRestaurant && headers.length >= 28) {
    for (let i = 0; i < 28; i++) {
      map[i] = i;
    }
    return map;
  }

  // Nếu là hotel và có >= 26 cột
  if (!isRestaurant && headers.length >= 26) {
    for (let i = 0; i < 26; i++) {
      map[i] = i;
    }
    return map;
  }

  activeSchema.forEach(col => {
    let patterns = [col.name, col.key];
    if (col.key === 'ward') patterns.push('phường', 'xã', 'phuong', 'ward');
    if (col.key === 'province') patterns.push('tỉnh', 'thành phố', 'province', 'city');
    if (col.key === 'url') patterns.push('url', 'link', 'maps', 'map', 'source');
    if (col.key === 'restaurant_name') patterns.push('nhà hàng', 'quán', 'restaurant', 'khách sạn', 'hotel');

    const found = findIndex(patterns);
    if (found !== -1) {
      map[col.id] = found;
    } else if (!isRestaurant && col.id < headers.length) {
      map[col.id] = col.id;
    }
  });

  return map;
}


// ========================================================
// CHUẨN HÓA TẤT CẢ CỘT NGÀY THÁNG
// ========================================================
function standardizeAllDatesNow() {
  if (hotelDataset.length === 0) {
    showToast('Chưa có dữ liệu để chuẩn hóa ngày!', 'warning');
    return;
  }

  hotelDataset.forEach(item => {
    SCHEMA_26.forEach(col => {
      if (col.type === 'date' && item.cells[col.id]) {
        item.cells[col.id] = normalizeDateString(item.cells[col.id]);
      } else if (col.type === 'ai-r' && item.cells[col.id]) {
        item.cells[col.id] = normalizeAiReadValue(item.cells[col.id]);
      }
    });
  });

  renderTable();
  showToast('Đã chuẩn hóa toàn bộ ngày tháng trong bảng sang DD/MM/YYYY!', 'success');
}


// ========================================================
// SAO CHÉP DỮ LIỆU BẢNG THÀNH JSON
// ========================================================
function copyTableToJson() {
  if (typeof commitActiveInlineEditor === 'function') commitActiveInlineEditor();
  if (!displayedDataset || displayedDataset.length === 0) {
    showToast('Không có dữ liệu trong bảng để sao chép!', 'warning');
    return;
  }

  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  showToast(`Đang chuẩn bị JSON cho ${displayedDataset.length} hàng dữ liệu...`, 'info');

  const jsonList = displayedDataset.map((item, idx) => {
    const stt = item.originalStt || (idx + 1);
    const cells = item.cells || [];

    // Phone always formatted with '0...
    const phoneVal = formatPhoneNumber(cells[2] || '');
    const sourceVal = item.rawSource !== undefined ? item.rawSource : '';

    if (isRestaurant) {
      const urlVal = cells[27] || '';
      return {
        "STT": stt,
        "Tên nhà hàng": cells[0] || "",
        "Email": cells[1] || "",
        "Phone": phoneVal,
        "CategoryName": cells[3] || "",
        "Ghi chú": cells[4] || "",
        "Ngày tương tác": cells[5] || "",
        "Tên nv gọi": cells[6] || "",
        "Emai": cells[7] || "",
        "Gửi email": cells[8] || "",
        "Nhắc L1": cells[9] || "",
        "Nhắc lần 2": cells[10] || "",
        "Ngày nhận Báo giá, Hợp đồng": cells[11] || "",
        "Ngày up TT NCC": cells[12] || "",
        "Đọc AI": cells[13] || "",
        "Kiểm tra Dữ liệu AI": cells[14] || "",
        "Zalo": cells[15] || "",
        "Gửi zalo": cells[16] || "",
        "Nhắc lần 1": cells[17] || "",
        "Ngày nhận Báo giá, Hợp đồng (Zalo)": cells[19] || "",
        "Ngày up TT NCC (Zalo)": cells[20] || "",
        "Đọc AI (Zalo)": cells[21] || "",
        "Kiểm tra Dữ liệu AI (Zalo)": cells[22] || "",
        "Khác": cells[23] || "",
        "Address": cells[24] || "",
        "Phường xã": cells[25] || "",
        "Tỉnh thành": cells[26] || "",
        "url": urlVal,
        "source": sourceVal
      };
    }

    const urlVal = cells[25] || '';
    return {
      "STT": stt,
      "Tên khách sạn": cells[0] || "",
      "Email": cells[1] || "",
      "Phone": phoneVal,
      "CategoryName": cells[3] || "",
      "Ghi chú": cells[4] || "",
      "Ngày tương tác": cells[5] || "",
      "Tên nv gọi": cells[6] || "",
      "Emai": cells[7] || "",
      "Gửi email": cells[8] || "",
      "Nhắc L1": cells[9] || "",
      "Nhắc lần 2": cells[10] || "",
      "Ngày nhận Báo giá, Hợp đồng": cells[11] || "",
      "Ngày up TT NCC": cells[12] || "",
      "Đọc AI": cells[13] || "",
      "Kiểm tra Dữ liệu AI": cells[14] || "",
      "Zalo": cells[15] || "",
      "Gửi zalo": cells[16] || "",
      "Nhắc lần 1": cells[17] || "",
      "Ngày nhận Báo giá, Hợp đồng (Zalo)": cells[19] || "",
      "Ngày up TT NCC (Zalo)": cells[20] || "",
      "Đọc AI (Zalo)": cells[21] || "",
      "Kiểm tra Dữ liệu AI (Zalo)": cells[22] || "",
      "Khác": cells[23] || "",
      "Address": cells[24] || "",
      "url": urlVal,
      "source": sourceVal
    };
  });

  const jsonString = JSON.stringify(jsonList, null, 2);

  // Clipboard copy with fallback
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(jsonString).then(() => {
      showToast(`Đã sao chép thành công ${jsonList.length} hàng dữ liệu JSON vào Clipboard!`, 'success');
    }).catch(() => {
      copyUsingTextareaFallback(jsonString, jsonList.length);
    });
  } else {
    copyUsingTextareaFallback(jsonString, jsonList.length);
  }
}


// ========================================================
// HỆ THỐNG CHỌN CHẾ ĐỘ COPY (COPY THƯỜNG / COPY CHỦ ĐỘNG) CHO BẢNG CHÍNH & POPUP LỊCH SỬ LỌC
// ========================================================
function isActiveCopyAvailable() {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const totalDisplayCols = isRes ? 30 : 28;
  if (typeof activeDisplayColIds === 'undefined' || !activeDisplayColIds) return false;
  return activeDisplayColIds.size < totalDisplayCols;
}

function getMainActiveCopyColIds() {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const mainColCount = isRes ? 28 : 26;
  if (typeof activeDisplayColIds === 'undefined' || !activeDisplayColIds) {
    return Array.from({ length: mainColCount }, (_, i) => i);
  }
  const cols = Array.from(activeDisplayColIds)
    .filter(id => typeof id === 'number' && id >= 0 && id < mainColCount)
    .sort((a, b) => a - b);
  if (!cols.includes(0)) cols.unshift(0);
  return cols;
}

function getHistoryActiveCopyColIds() {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const totalDisplayCols = isRes ? 30 : 28;
  if (typeof activeDisplayColIds === 'undefined' || !activeDisplayColIds) {
    return Array.from({ length: totalDisplayCols }, (_, i) => i);
  }
  const cols = Array.from(activeDisplayColIds)
    .filter(id => typeof id === 'number' && id >= 0 && id < totalDisplayCols)
    .sort((a, b) => a - b);
  const locked = (typeof getLockedDisplayColIds === 'function')
    ? getLockedDisplayColIds(isRes ? 'restaurant' : 'hotel')
    : [0, isRes ? 28 : 26, isRes ? 29 : 27];
  locked.forEach(id => {
    if (!cols.includes(id)) cols.push(id);
  });
  return cols.sort((a, b) => a - b);
}

function updateCopySplitButtonsUI() {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const mainColCount = isRes ? 28 : 26;
  const histFullCount = isRes ? 30 : 28;
  const available = isActiveCopyAvailable();

  if (!available) {
    if (typeof mainCopyMode !== 'undefined') mainCopyMode = 'normal';
    if (typeof historyCopyMode !== 'undefined') historyCopyMode = 'normal';
  }

  const curMainMode = (typeof mainCopyMode !== 'undefined' && mainCopyMode === 'active' && available) ? 'active' : 'normal';
  const curHistMode = (typeof historyCopyMode !== 'undefined' && historyCopyMode === 'active' && available) ? 'active' : 'normal';

  const isTargetOn = (typeof isTargetDataFilterEnabled !== 'undefined' && isTargetDataFilterEnabled && typeof activeTargetColIds !== 'undefined' && activeTargetColIds && activeTargetColIds.size > 0);
  const targetCount = isTargetOn ? activeTargetColIds.size : 0;

  const mainActiveCols = getMainActiveCopyColIds();
  const histActiveCols = getHistoryActiveCopyColIds();

  // --- 1. CẬP NHẬT SPLIT BUTTON BẢNG CHÍNH ---
  const mainBtn = document.getElementById('btnCopyData');
  const mainArrow = document.getElementById('btnCopyDataArrow');
  const mainLabel = document.getElementById('mainCopyBtnLabel');
  const mainOptNormal = document.getElementById('optMainCopyNormal');
  const mainOptNormalBadge = document.getElementById('optMainCopyNormalBadge');
  const mainOptNormalDesc = document.getElementById('optMainCopyNormalDesc');
  const mainOptActive = document.getElementById('optMainCopyActive');
  const mainOptActiveBadge = document.getElementById('optMainCopyActiveBadge');
  const mainOptActiveDesc = document.getElementById('optMainCopyActiveDesc');

  if (mainLabel) {
    mainLabel.textContent = (curMainMode === 'active') ? 'Copy chủ động' : 'Copy Dữ Liệu';
  }
  if (mainBtn) {
    mainBtn.classList.toggle('is-active-copy-mode', curMainMode === 'active');
    if (curMainMode === 'active') {
      mainBtn.title = `Copy chủ động: Sao chép ${mainActiveCols.length} cột đang hiển thị trên bảng chính${isTargetOn ? ` (theo ${targetCount} cột mục tiêu)` : ''}`;
    } else {
      mainBtn.title = `Copy thường: Sao chép đầy đủ ${mainColCount} cột chuẩn của bảng chính (không gồm 2 cột Lịch sử lọc)`;
    }
  }
  if (mainArrow) {
    mainArrow.classList.toggle('is-active-copy-mode', curMainMode === 'active');
  }
  if (mainOptNormal) mainOptNormal.classList.toggle('is-selected', curMainMode === 'normal');
  if (mainOptNormalBadge) mainOptNormalBadge.textContent = `${mainColCount} cột`;
  if (mainOptNormalDesc) {
    mainOptNormalDesc.textContent = `Sao chép đầy đủ ${mainColCount} cột chuẩn của bảng chính (không gồm 2 cột Lịch sử lọc)`;
  }
  if (mainOptActive) {
    mainOptActive.classList.toggle('is-selected', curMainMode === 'active');
    mainOptActive.classList.toggle('is-disabled', !available);
    mainOptActive.setAttribute('aria-disabled', String(!available));
  }
  if (mainOptActiveBadge) {
    if (!available) {
      mainOptActiveBadge.textContent = `Đang chọn đủ ${histFullCount} cột`;
    } else {
      mainOptActiveBadge.textContent = isTargetOn
        ? `${mainActiveCols.length} cột | 🎯 ${targetCount}`
        : `${mainActiveCols.length} cột`;
    }
  }
  if (mainOptActiveDesc) {
    if (!available) {
      mainOptActiveDesc.textContent = `Chỉ hoạt động khi bỏ chọn ít nhất 1 cột trong Hiển thị chủ động`;
    } else if (isTargetOn) {
      mainOptActiveDesc.textContent = `Sao chép ${mainActiveCols.length} cột đang hiển thị theo bộ lọc ${targetCount} cột mục tiêu`;
    } else {
      mainOptActiveDesc.textContent = `Sao chép ${mainActiveCols.length} cột đang được chọn hiển thị trên bảng chính`;
    }
  }

  // --- 2. CẬP NHẬT SPLIT BUTTON POPUP LỊCH SỬ LỌC ---
  const histBtn = document.getElementById('btnHistoryCopyData');
  const histArrow = document.getElementById('btnHistoryCopyDataArrow');
  const histLabel = document.getElementById('historyCopyBtnLabel');
  const histOptNormal = document.getElementById('optHistoryCopyNormal');
  const histOptNormalBadge = document.getElementById('optHistoryCopyNormalBadge');
  const histOptNormalDesc = document.getElementById('optHistoryCopyNormalDesc');
  const histOptActive = document.getElementById('optHistoryCopyActive');
  const histOptActiveBadge = document.getElementById('optHistoryCopyActiveBadge');
  const histOptActiveDesc = document.getElementById('optHistoryCopyActiveDesc');

  if (histLabel) {
    histLabel.textContent = (curHistMode === 'active') ? 'Copy chủ động' : 'Copy dữ liệu';
  }
  if (histBtn) {
    histBtn.classList.toggle('is-active-copy-mode', curHistMode === 'active');
    if (curHistMode === 'active') {
      histBtn.title = `Copy chủ động: Sao chép ${histActiveCols.length} cột đang chọn trong Hiển thị chủ động (bao gồm 2 cột Lịch sử lọc)${isTargetOn ? ` & lọc theo ${targetCount} cột mục tiêu` : ''}`;
    } else {
      histBtn.title = `Copy thường: Sao chép đầy đủ ${histFullCount} cột dữ liệu (${mainColCount} cột chuẩn + Nhận HĐ báo giá + Nguyên nhân)`;
    }
  }
  if (histArrow) {
    histArrow.classList.toggle('is-active-copy-mode', curHistMode === 'active');
  }
  if (histOptNormal) histOptNormal.classList.toggle('is-selected', curHistMode === 'normal');
  if (histOptNormalBadge) histOptNormalBadge.textContent = `${histFullCount} cột`;
  if (histOptNormalDesc) {
    histOptNormalDesc.textContent = `Sao chép đầy đủ ${histFullCount} cột (${mainColCount} cột chuẩn + Nhận HĐ báo giá + Nguyên nhân)`;
  }
  if (histOptActive) {
    histOptActive.classList.toggle('is-selected', curHistMode === 'active');
    histOptActive.classList.toggle('is-disabled', !available);
    histOptActive.setAttribute('aria-disabled', String(!available));
  }
  if (histOptActiveBadge) {
    if (!available) {
      histOptActiveBadge.textContent = `Đang chọn đủ ${histFullCount} cột`;
    } else {
      histOptActiveBadge.textContent = isTargetOn
        ? `${histActiveCols.length} cột | 🎯 ${targetCount}`
        : `${histActiveCols.length} cột`;
    }
  }
  if (histOptActiveDesc) {
    if (!available) {
      histOptActiveDesc.textContent = `Chỉ hoạt động khi bỏ chọn ít nhất 1 cột trong Hiển thị chủ động`;
    } else if (isTargetOn) {
      histOptActiveDesc.textContent = `Sao chép ${histActiveCols.length} cột đã chọn (gồm 2 cột Lịch sử) & lọc theo ${targetCount} cột mục tiêu`;
    } else {
      histOptActiveDesc.textContent = `Sao chép ${histActiveCols.length} cột đã chọn trong Hiển thị chủ động (gồm 2 cột Lịch sử)`;
    }
  }

  if (typeof updateExportSplitButtonUI === 'function') {
    updateExportSplitButtonUI();
  }
}

// ========================================================
// HỆ THỐNG CHỌN CHẾ ĐỘ XUẤT FILE EXCEL (XUẤT THƯỜNG / XUẤT CHỦ ĐỘNG)
// ========================================================
function isExportActiveAvailable() {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const mainColCount = isRes ? 28 : 26;
  const activeCols = getMainActiveCopyColIds();
  return activeCols.length < mainColCount;
}

function updateExportSplitButtonUI() {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const mainColCount = isRes ? 28 : 26;
  const available = isExportActiveAvailable();

  if (!available) {
    if (typeof mainExportMode !== 'undefined') mainExportMode = 'normal';
  }

  const curMode = (typeof mainExportMode !== 'undefined' && mainExportMode === 'active' && available) ? 'active' : 'normal';
  const mainActiveCols = getMainActiveCopyColIds();

  const isTargetOn = (typeof isTargetDataFilterEnabled !== 'undefined' && isTargetDataFilterEnabled && typeof activeTargetColIds !== 'undefined' && activeTargetColIds && activeTargetColIds.size > 0);
  const targetCount = isTargetOn ? activeTargetColIds.size : 0;

  const btn = document.getElementById('btnExportExcel');
  const label = document.getElementById('mainExportBtnLabel');
  const optNormal = document.getElementById('optExportNormal');
  const optNormalBadge = document.getElementById('optExportNormalBadge');
  const optNormalDesc = document.getElementById('optExportNormalDesc');
  const optActive = document.getElementById('optExportActive');
  const optActiveBadge = document.getElementById('optExportActiveBadge');
  const optActiveDesc = document.getElementById('optExportActiveDesc');

  if (label) {
    label.textContent = 'Xuất file excel';
  }
  if (btn) {
    btn.classList.toggle('is-active-export-mode', curMode === 'active');
    if (curMode === 'active') {
      btn.title = `Xuất file excel (Chế độ Chủ động: Xuất ${mainActiveCols.length} cột đang hiển thị trong Hiển thị chủ động ra Excel${isTargetOn ? ` theo ${targetCount} cột mục tiêu` : ''})`;
    } else {
      btn.title = `Xuất file excel (Chế độ Thường: Xuất dữ liệu theo ${mainColCount} cột đầy đủ của bảng ngoài ra tệp Excel (.xlsx))`;
    }
  }

  if (optNormalBadge) optNormalBadge.textContent = `${mainColCount} cột`;
  if (optNormalDesc) optNormalDesc.textContent = `Xuất dữ liệu theo ${mainColCount} cột đầy đủ của bảng ngoài`;
  if (optNormal) {
    optNormal.classList.toggle('is-selected', curMode === 'normal');
  }

  if (optActive) {
    if (available) {
      optActive.style.display = 'flex';
      optActive.classList.remove('is-disabled');
      optActive.classList.toggle('is-selected', curMode === 'active');
      if (optActiveBadge) optActiveBadge.textContent = `${mainActiveCols.length} cột`;
      if (optActiveDesc) {
        optActiveDesc.textContent = isTargetOn
          ? `Xuất ${mainActiveCols.length} cột theo dữ liệu hiển thị mục tiêu (${targetCount} cột)`
          : `Xuất dữ liệu theo ${mainActiveCols.length} cột được chỉ định trong Hiển thị chủ động`;
      }
    } else {
      optActive.style.display = 'none';
      optActive.classList.remove('is-selected');
    }
  }
}

function closeExportDropdown() {
  const menu = document.getElementById('mainExportDropdown');
  const arrow = document.getElementById('btnExportExcelArrow');
  if (menu) menu.classList.remove('open');
  if (arrow) arrow.setAttribute('aria-expanded', 'false');
}

function toggleExportDropdown(event) {
  if (event && event.stopPropagation) event.stopPropagation();
  updateExportSplitButtonUI();
  if (typeof closeAllCopyDropdowns === 'function') closeAllCopyDropdowns();

  const menu = document.getElementById('mainExportDropdown');
  const arrow = document.getElementById('btnExportExcelArrow');
  if (!menu) return;

  const willOpen = !menu.classList.contains('open');
  menu.classList.toggle('open', willOpen);
  if (arrow) arrow.setAttribute('aria-expanded', String(willOpen));
}

function selectExportModeAndExecute(mode) {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const mainColCount = isRes ? 28 : 26;

  if (mode === 'active' && !isExportActiveAvailable()) {
    if (typeof showToast === 'function') {
      showToast(`Xuất chủ động chỉ khả dụng khi số lượng cột không đủ ${mainColCount} cột (hiện đang hiển thị đủ ${mainColCount}/${mainColCount} cột)!`, 'warning');
    }
    return;
  }

  mainExportMode = mode;
  updateExportSplitButtonUI();
  closeExportDropdown();
  exportExcel(mode);
}

function executeExportExcelByMode() {
  const available = isExportActiveAvailable();
  const effectiveMode = (typeof mainExportMode !== 'undefined' && mainExportMode === 'active' && available)
    ? 'active'
    : 'normal';
  exportExcel(effectiveMode);
}

function closeAllCopyDropdowns() {
  ['mainCopyDropdown', 'historyCopyDropdown'].forEach(id => {
    const menu = document.getElementById(id);
    if (menu) menu.classList.remove('open');
  });
  ['btnCopyDataArrow', 'btnHistoryCopyDataArrow'].forEach(id => {
    const arrow = document.getElementById(id);
    if (arrow) arrow.setAttribute('aria-expanded', 'false');
  });
}

function toggleCopyDropdown(event, scope) {
  if (event && event.stopPropagation) event.stopPropagation();
  updateCopySplitButtonsUI();

  const targetId = (scope === 'history') ? 'historyCopyDropdown' : 'mainCopyDropdown';
  const otherId = (scope === 'history') ? 'mainCopyDropdown' : 'historyCopyDropdown';
  const arrowId = (scope === 'history') ? 'btnHistoryCopyDataArrow' : 'btnCopyDataArrow';

  const otherMenu = document.getElementById(otherId);
  if (otherMenu) otherMenu.classList.remove('open');
  if (typeof closeExportDropdown === 'function') closeExportDropdown();

  const menu = document.getElementById(targetId);
  const arrow = document.getElementById(arrowId);
  if (!menu) return;

  const willOpen = !menu.classList.contains('open');
  menu.classList.toggle('open', willOpen);
  if (arrow) arrow.setAttribute('aria-expanded', String(willOpen));
}

function selectCopyModeAndExecute(scope, mode) {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const totalDisplayCols = isRes ? 30 : 28;

  if (mode === 'active' && !isActiveCopyAvailable()) {
    if (typeof showToast === 'function') {
      showToast(`Copy chủ động chỉ hoạt động khi có ít nhất 1 cột chưa được hiển thị trong Hiển thị chủ động (hiện đang chọn đủ ${totalDisplayCols}/${totalDisplayCols} cột)!`, 'warning');
    }
    return;
  }

  if (scope === 'history') {
    historyCopyMode = mode;
  } else {
    mainCopyMode = mode;
  }

  updateCopySplitButtonsUI();
  closeAllCopyDropdowns();

  if (scope === 'history') {
    if (typeof copyHistoryTableData === 'function') copyHistoryTableData(mode);
  } else {
    copyTableData(mode);
  }
}

function executeMainCopyByMode() {
  closeAllCopyDropdowns();
  const mode = (typeof mainCopyMode !== 'undefined' && mainCopyMode === 'active' && isActiveCopyAvailable())
    ? 'active'
    : 'normal';
  copyTableData(mode);
}

function executeHistoryCopyByMode() {
  closeAllCopyDropdowns();
  const mode = (typeof historyCopyMode !== 'undefined' && historyCopyMode === 'active' && isActiveCopyAvailable())
    ? 'active'
    : 'normal';
  if (typeof copyHistoryTableData === 'function') {
    copyHistoryTableData(mode);
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.copy-split-group')) {
      closeAllCopyDropdowns();
    }
    if (!e.target.closest('.export-split-group')) {
      closeExportDropdown();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllCopyDropdowns();
      closeExportDropdown();
    }
  });
}

// ========================================================
// SAO CHÉP DỮ LIỆU BẢNG CHÍNH VÀO CLIPBOARD (COPY THƯỜNG 26/28 CỘT HOẶC COPY CHỦ ĐỘNG)
// ========================================================
function copyTableData(requestedMode = null) {
  if (typeof commitActiveInlineEditor === 'function') commitActiveInlineEditor();
  if (!displayedDataset || displayedDataset.length === 0) {
    showToast('Không có dữ liệu trong bảng để sao chép!', 'warning');
    return;
  }

  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const mainColCount = isRestaurant ? 28 : 26;
  const activeSchema = isRestaurant ? SCHEMA_28_RESTAURANT : SCHEMA_26;
  const totalDisplayCols = isRestaurant ? 30 : 28;

  let effectiveMode = requestedMode || (typeof mainCopyMode !== 'undefined' ? mainCopyMode : 'normal');
  if (effectiveMode === 'active' && !isActiveCopyAvailable()) {
    if (requestedMode === 'active') {
      showToast(`Copy chủ động chỉ hoạt động khi có cột đang ẩn trong Hiển thị chủ động (hiện đang chọn đủ ${totalDisplayCols}/${totalDisplayCols} cột)!`, 'warning');
      return;
    }
    effectiveMode = 'normal';
  }

  // Quy chuẩn thứ tự cột bảng chính:
  // Nhà hàng (28 cột): 0..23 -> 24: Address -> 25: Phường xã -> 26: Tỉnh thành -> 27: Url (KHÔNG gồm 2 cột Lịch sử lọc)
  // Khách sạn (26 cột): 0..23 -> 24: Address -> 25: Url
  const colIdsToCopy = (effectiveMode === 'active')
    ? getMainActiveCopyColIds()
    : Array.from({ length: mainColCount }, (_, i) => i);

  const numCols = colIdsToCopy.length;
  const isTargetOn = (typeof isTargetDataFilterEnabled !== 'undefined' && isTargetDataFilterEnabled && typeof activeTargetColIds !== 'undefined' && activeTargetColIds && activeTargetColIds.size > 0);
  const modeDesc = (effectiveMode === 'active')
    ? `Copy chủ động: ${numCols} cột${isTargetOn ? ` | theo ${activeTargetColIds.size} cột mục tiêu` : ''}`
    : `Copy thường: ${numCols} cột`;

  showToast(`Đang sao chép ${displayedDataset.length} hàng dữ liệu (${modeDesc}) vào Clipboard...`, 'info');

  const rows = [];
  for (let i = 0; i < displayedDataset.length; i++) {
    const item = displayedDataset[i];
    const cells = item.cells || [];
    const rowValues = [];
    for (let k = 0; k < colIdsToCopy.length; k++) {
      const c = colIdsToCopy[k];
      let val = cells[c];
      const colDef = activeSchema[c];
      if (c === 2) {
        val = formatPhoneNumber(val || '');
      } else if (colDef && colDef.type === 'date' && typeof normalizeDateString === 'function') {
        val = normalizeDateString(val || '');
      } else {
        val = (val !== undefined && val !== null) ? String(val) : '';
      }
      val = val.replace(/\t/g, ' ').replace(/\r?\n/g, ' ').trim();
      rowValues.push(val);
    }
    rows.push(rowValues.join('\t'));
  }

  const tsvText = rows.join('\r\n');

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(tsvText).then(() => {
      showToast(`Đã sao chép thành công ${displayedDataset.length} hàng dữ liệu (${modeDesc}) vào Clipboard!`, 'success');
    }).catch(() => {
      copyDataUsingTextarea(tsvText, displayedDataset.length, modeDesc);
    });
  } else {
    copyDataUsingTextarea(tsvText, displayedDataset.length, modeDesc);
  }
}

function copyDataUsingTextarea(text, count, colDesc = '26 cột') {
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
    const label = (typeof colDesc === 'number') ? `${colDesc} cột` : colDesc;
    if (successful) {
      showToast(`Đã sao chép thành công ${count} hàng dữ liệu (${label}) vào Clipboard!`, 'success');
    } else {
      showToast('Không thể tự động sao chép! Trình duyệt chặn quyền truy cập Clipboard.', 'error');
    }
  } catch (err) {
    showToast('Lỗi khi sao chép vào Clipboard: ' + (err.message || err), 'error');
  }
}

// ========================================================
// XUẤT TỆP EXCEL (.XLSX) - XUẤT THƯỜNG (26/28 CỘT) HOẶC XUẤT CHỦ ĐỘNG
// ========================================================
function exportExcel(requestedMode = null) {
  if (typeof commitActiveInlineEditor === 'function') commitActiveInlineEditor();
  if (!displayedDataset || displayedDataset.length === 0) {
    showToast('Không có dữ liệu để xuất file!', 'warning');
    return;
  }

  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const mainColCount = isRestaurant ? 28 : 26;
  const activeSchema = isRestaurant ? SCHEMA_28_RESTAURANT : SCHEMA_26;
  const activeHeaders = isRestaurant ? EXPORT_HEADERS_RESTAURANT : EXPORT_HEADERS;

  const isAvailable = isExportActiveAvailable();
  let effectiveMode = requestedMode;
  if (!effectiveMode) {
    effectiveMode = (typeof mainExportMode !== 'undefined' && mainExportMode === 'active' && isAvailable)
      ? 'active'
      : 'normal';
  }

  if (effectiveMode === 'active' && !isAvailable) {
    if (typeof showToast === 'function') {
      showToast(`Xuất chủ động chỉ khả dụng khi số lượng cột không đủ ${mainColCount} cột (hiện đang hiển thị đủ ${mainColCount}/${mainColCount} cột)!`, 'warning');
    }
    effectiveMode = 'normal';
  }

  const colIdsToExport = (effectiveMode === 'active')
    ? getMainActiveCopyColIds()
    : Array.from({ length: mainColCount }, (_, i) => i);

  const colCount = colIdsToExport.length;
  const exportHeaders = colIdsToExport.map(idx => activeHeaders[idx] || (activeSchema[idx] ? activeSchema[idx].name : `Cột ${idx + 1}`));

  // Nếu ở chế độ xuất chủ động VÀ "hiển thị mục tiêu dữ liệu" đang BẬT:
  // Chỉ xuất những dữ liệu đang được hiển thị bởi "xuất dữ liệu chủ động"
  let datasetToExport = displayedDataset;
  const isTargetOn = (typeof isTargetDataFilterEnabled !== 'undefined' && isTargetDataFilterEnabled && typeof activeTargetColIds !== 'undefined' && activeTargetColIds && activeTargetColIds.size > 0);

  if (effectiveMode === 'active' && isTargetOn) {
    const applicableTargets = Array.from(activeTargetColIds).filter(colId =>
      colId < mainColCount && (!activeDisplayColIds || activeDisplayColIds.has(colId))
    );
    if (applicableTargets.length > 0) {
      datasetToExport = displayedDataset.filter(item => {
        return applicableTargets.some(colId => {
          const cellVal = item.cells ? item.cells[colId] : undefined;
          if (cellVal !== undefined && cellVal !== null) {
            const s = String(cellVal).trim();
            return s !== '' && s !== '-';
          }
          return false;
        });
      });
    }
  }

  if (datasetToExport.length === 0) {
    showToast('Không có dữ liệu phù hợp để xuất file!', 'warning');
    return;
  }

  const modeDesc = (effectiveMode === 'active')
    ? `Xuất chủ động: ${colCount} cột${isTargetOn ? ` (theo ${activeTargetColIds.size} cột mục tiêu)` : ''}`
    : `Xuất thường: ${colCount} cột`;

  showToast(`Đang tạo tệp Excel (${modeDesc})...`, 'info');

  const excelRows = [exportHeaders];

  datasetToExport.forEach(item => {
    const rowData = [];
    for (let k = 0; k < colIdsToExport.length; k++) {
      const idx = colIdsToExport[k];
      const val = item.cells ? item.cells[idx] : '';
      const colDef = activeSchema[idx];
      if (colDef && colDef.type === 'phone') {
        rowData.push(formatPhoneNumber(val));
      } else if (colDef && colDef.type === 'date' && typeof normalizeDateString === 'function') {
        rowData.push(normalizeDateString(val));
      } else if (colDef && colDef.type === 'ai-r' && typeof normalizeAiReadValue === 'function') {
        rowData.push(normalizeAiReadValue(val));
      } else {
        rowData.push(val !== undefined && val !== null ? val : '');
      }
    }
    excelRows.push(rowData);
  });

  const worksheet = XLSX.utils.aoa_to_sheet(excelRows);

  colIdsToExport.forEach((origIdx, cIdx) => {
    const colDef = activeSchema[origIdx];
    if (colDef && colDef.type === 'phone') {
      datasetToExport.forEach((item, rIdx) => {
        const cellAddress = XLSX.utils.encode_cell({ r: rIdx + 1, c: cIdx });
        if (worksheet[cellAddress]) {
          worksheet[cellAddress].t = 's';
        }
      });
    }
  });

  const sheetName = isRestaurant
    ? (effectiveMode === 'active' ? `NhaHang_${colCount}Cot` : 'NhaHang_28Cot')
    : (effectiveMode === 'active' ? `KhachSan_${colCount}Cot` : 'KhachSan_26Cot');
  const filePrefix = isRestaurant
    ? (effectiveMode === 'active' ? `NhaHang_ChuDong_${colCount}Cot` : 'NhaHang_Data28Cot')
    : (effectiveMode === 'active' ? `KhachSan_ChuDong_${colCount}Cot` : 'KhachSan_Data26Cot');

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  const fileName = `${filePrefix}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(workbook, fileName);
  showToast(`Đã xuất thành công: ${fileName} (${datasetToExport.length} hàng, ${colCount} cột)`, 'success');
}




// ========================================================
// NẠP DỮ LIỆU MẪU VÀO BẢNG ĐỂ THỬ NGHIỆM
// ========================================================
function loadSampleIntoTable() {
  hotelDataset = JSON.parse(JSON.stringify(SAMPLE_DATASET_ITEMS));

  // Pre-fill demo keywords
  document.getElementById('kwTitleInput').value = 'quán, phở, bún';
  document.getElementById('kwCategoryInput').value = 'Seafood restaurant';
  document.getElementById('kwProtectInput').value = '5-star, Mường Thanh';

  smartTitleKeywords = parseKeywords('quán, phở, bún');
  smartCategoryKeywords = parseKeywords('Seafood restaurant');
  smartProtectKeywords = parseKeywords('5-star, Mường Thanh');

  hotelDataset.forEach((item, idx) => {
    item.originalStt = idx + 1;
    item.isDup = false;
    item.isDupFirst = false;
  });
  originalDatasetSnapshot = JSON.parse(JSON.stringify(hotelDataset));
  filterHistoryList = [];
  if (typeof resetHistoryTabSttCounters === 'function') resetHistoryTabSttCounters();
  dupCheckPerformed = false;
  dupStats = { total: 0, name: 0, phone: 0, email: 0 };

  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const itemType = isRestaurant ? 'nhà hàng' : 'khách sạn';
  updateCurrentFileNameDisplay(isRestaurant ? 'Mau_26_Cot_NhaHang_Chuan.xlsx' : 'Mau_26_Cot_KhachSan_Chuan.xlsx');
  evaluatePassiveProtectionOnDataset();
  updateGeneralStats();
  evaluateSmartFiltersOnDataset();
  populateDropdownFilters();
  applyFilters();
  updateDupUIStats();
  if (typeof updateFormatUIStats === 'function') updateFormatUIStats();
  showToast(`Đã nạp 11 ${itemType} mẫu với đầy đủ 4 cấp độ ưu tiên! Bạn có thể bấm "⚡ Sắp xếp ưu tiên" ở góc dưới bên phải để kiểm tra.`, 'success');
  if (typeof saveWorkspaceState === 'function') {
    saveWorkspaceState(currentWorkspace);
  }
}


// ========================================================
// MULTI FILE MERGING (TAB HỢP NHẤT FILE)
// ========================================================
function handleMergeFiles(event) {
  const files = Array.from(event.target.files);
  if (files.length === 0) return;
  mergeFilesArray = files;
  const listContainer = document.getElementById('mergeFileList');
  listContainer.innerHTML = files.map((f, i) => `
    <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: var(--bg-card-subtle); border: 1px solid var(--border-color); border-radius: var(--radius-sm);">
      <div><strong>${i + 1}.</strong> ${escapeHtml(f.name)} (${(f.size / 1024).toFixed(1)} KB)</div>
      <span class="cell-cat">Sẵn sàng</span>
    </div>
  `).join('');
  document.getElementById('mergeActionBtns').style.display = 'flex';
  showToast(`Đã chọn ${files.length} tệp`, 'info');
}

async function executeMergeFiles() {
  if (mergeFilesArray.length === 0) return;
  showToast('Đang ghép các file theo chuẩn 26 cột...', 'info');

  const allMergedRows = [EXPORT_HEADERS];

  for (const file of mergeFilesArray) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

    if (!rows || rows.length === 0) continue;

    let headerIdx = 0;
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      const rowStr = (rows[i] || []).join(' ').toLowerCase();
      if (rowStr.includes('khách sạn') || rowStr.includes('hotel') || rowStr.includes('phone') || rowStr.includes('categoryname')) {
        headerIdx = i;
        break;
      }
    }

    const map = mapHeadersTo26(rows[headerIdx] || []);
    const dataRows = rows.slice(headerIdx + 1);

    dataRows.forEach(row => {
      if (!row || row.every(c => String(c).trim() === '')) return;
      const cells = new Array(26).fill('');
      for (let colId = 0; colId < 26; colId++) {
        const srcIdx = map[colId];
        let val = srcIdx !== undefined && srcIdx < row.length ? row[srcIdx] : '';
        const colDef = SCHEMA_26[colId];
        if (colDef.type === 'phone') val = formatPhoneNumber(val);
        else if (colDef.type === 'date') val = normalizeDateString(val);
        else if (colDef.type === 'ai-r') val = normalizeAiReadValue(val);
        else val = String(val || '').trim();
        cells[colId] = val;
      }
      allMergedRows.push(cells);
    });
  }

  const worksheet = XLSX.utils.aoa_to_sheet(allMergedRows);
  for (let r = 1; r < allMergedRows.length; r++) {
    const cell = worksheet[XLSX.utils.encode_cell({ r: r, c: 2 })];
    if (cell) cell.t = 's';
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Merged_26_Cot');
  XLSX.writeFile(workbook, `Merged_KhachSan_26Cot_${Date.now()}.xlsx`);
  showToast(`Hợp nhất thành công ${allMergedRows.length - 1} khách sạn!`, 'success');
}

async function loadMergedIntoMain() {
  if (mergeFilesArray.length === 0) return;
  showToast('Đang nạp dữ liệu ghép vào bảng...', 'info');

  let combinedItems = [];
  let itemCounter = 1;

  for (const file of mergeFilesArray) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

    if (!rows || rows.length === 0) continue;

    let headerIdx = 0;
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      const rowStr = (rows[i] || []).join(' ').toLowerCase();
      if (rowStr.includes('khách sạn') || rowStr.includes('hotel') || rowStr.includes('phone') || rowStr.includes('categoryname')) {
        headerIdx = i;
        break;
      }
    }

    const map = mapHeadersTo26(rows[headerIdx] || []);
    const dataRows = rows.slice(headerIdx + 1);

    dataRows.forEach(row => {
      if (!row || row.every(c => String(c).trim() === '')) return;
      const cells = new Array(26).fill('');
      for (let colId = 0; colId < 26; colId++) {
        const srcIdx = map[colId];
        let val = srcIdx !== undefined && srcIdx < row.length ? row[srcIdx] : '';
        const colDef = SCHEMA_26[colId];
        if (colDef.type === 'phone') val = formatPhoneNumber(val);
        else if (colDef.type === 'date') val = normalizeDateString(val);
        else if (colDef.type === 'ai-r') val = normalizeAiReadValue(val);
        else val = String(val || '').trim();
        cells[colId] = val;
      }
      combinedItems.push({
        id: itemCounter++,
        originalStt: itemCounter,
        cells: cells,
        isSmartProtected: false,
        isSmartWarned: false,
        isSmartDual: false,
        isDup: false,
        isDupFirst: false
      });
    });
  }

  hotelDataset = combinedItems;
  hotelDataset.forEach((item, idx) => item.originalStt = idx + 1);
  originalDatasetSnapshot = JSON.parse(JSON.stringify(hotelDataset));
  dupCheckPerformed = false;
  dupStats = { total: 0, name: 0, phone: 0, email: 0 };
  updateCurrentFileNameDisplay(`Hop_Nhat_${mergeFilesArray.length}_File.xlsx`);
  evaluatePassiveProtectionOnDataset();
  updateGeneralStats();
  evaluateSmartFiltersOnDataset();
  populateDropdownFilters();
  applyFilters();
  updateDupUIStats();
  if (typeof updateFormatUIStats === 'function') updateFormatUIStats();
  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const itemType = isRestaurant ? 'nhà hàng' : 'khách sạn';
  switchTab(isRestaurant ? 'restaurant' : 'main');
  showToast(`Đã nạp ${hotelDataset.length} ${itemType} đã ghép vào ${isRestaurant ? 'Nhà Hàng' : 'Trang Chủ'}!`, 'success');
  if (typeof saveWorkspaceState === 'function') {
    saveWorkspaceState(currentWorkspace);
  }
}

// JSON CONVERSION LOGIC

// ========================================================
// JSON ACCUMULATION TOOL (TAB CỘNG DỒN JSON)
// ========================================================
function processJsonData() {
  const text = document.getElementById('jsonInput').value.trim();
  if (!text) {
    showToast('Vui lòng dán dữ liệu JSON!', 'warning');
    return;
  }
  parseJsonTo26Columns(text, 'Du_Lieu_JSON_Import.json');
}

function formatJsonText() {
  const text = document.getElementById('jsonInput').value.trim();
  if (!text) return;
  try {
    const parsed = JSON.parse(text);
    document.getElementById('jsonInput').value = JSON.stringify(parsed, null, 2);
    showToast('Đã làm đẹp JSON!', 'success');
  } catch (e) {
    showToast('Lỗi định dạng JSON: ' + e.message, 'error');
  }
}

function handleJsonFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    document.getElementById('jsonInput').value = e.target.result;
    formatJsonText();
  };
  reader.readAsText(file, 'UTF-8');
}

