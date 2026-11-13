/**
 * DUPLICATE CHECK & RESOLUTION ENGINE
 * Phát hiện, đánh dấu và giải quyết dữ liệu trùng lặp
 */

function analyzeAndCheckDuplicates() {
  updateGeneralStats();
}


// ========================================================
// DUPLICATE MANAGEMENT FUNCTIONS (KHỐI QUẢN LÝ TRÙNG LẶP)
// ========================================================
function onDupCriteriaChange(selectedKey) {
  const map = {
    name: 'chkDupName',
    phone: 'chkDupPhone',
    email: 'chkDupEmail'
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
    const card = chk.closest('.dup-checkbox-card');
    if (card) {
      card.classList.toggle('active', chk.checked);
    }
  });

  if (dupCheckPerformed) {
    const statusElem = document.getElementById('dupCheckStatus');
    if (statusElem) statusElem.textContent = 'Đã đổi tiêu chí (Bấm "Kiểm tra trong tệp" hoặc "Kiểm tra trong DB" để áp dụng lại)';
  }
}

// ========================================================
// 1. KIỂM TRA TRÙNG LẶP TRONG TỆP (GIỮ NGUYÊN ĐÁNH DẤU GỐC)
// ========================================================
function runDuplicateCheckFile() {
  if (hotelDataset.length === 0) {
    showToast('Chưa có dữ liệu để kiểm tra trùng lặp! Vui lòng nạp tệp trước.', 'warning');
    return;
  }

  const checkName = document.getElementById('chkDupName').checked;
  const checkPhone = document.getElementById('chkDupPhone').checked;
  const checkEmail = document.getElementById('chkDupEmail').checked;

  if (!checkName && !checkPhone && !checkEmail) {
    showToast('Vui lòng tích chọn ít nhất 1 tiêu chí (Tên, Phone hoặc Email) để kiểm tra!', 'warning');
    return;
  }

  dupCheckMode = 'file';
  if (typeof switchActiveWarningType === 'function') switchActiveWarningType('dup');

  const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
  const targetSet = new Set(targetItems);

  // 1. Reset all duplicate flags
  hotelDataset.forEach((item, idx) => {
    if (!item.originalStt) item.originalStt = idx + 1;
    item.isDup = false;
    item.isDupFirst = false;
    item.isDupDb = false;
    item.dupNameFirstStt = null;
    item.dupPhoneFirstStt = null;
    item.dupEmailFirstStt = null;
    item.hasDupNameFollowers = false;
    item.hasDupPhoneFollowers = false;
    item.hasDupEmailFollowers = false;
    item.dupDbName = false;
    item.dupDbPhone = false;
    item.dupDbEmail = false;
  });

  // 2. Build maps of first occurrence and counts trong tệp (CHỈ trên bảng chính hiện tại)
  const nameMap = new Map();
  const phoneMap = new Map();
  const emailMap = new Map();

  targetItems.forEach((item, idx) => {
    const stt = item.originalStt || (idx + 1);
    const name = String(item.cells[0] || '').trim().toLowerCase();
    const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
    const email = String(item.cells[1] || '').trim().toLowerCase();

    if (checkName && name) {
      if (!nameMap.has(name)) {
        nameMap.set(name, { firstStt: stt, firstIdx: idx, count: 1, indices: [idx] });
      } else {
        const entry = nameMap.get(name);
        entry.count++;
        entry.indices.push(idx);
      }
    }

    if (checkPhone && phone && phone.length >= 4) {
      if (!phoneMap.has(phone)) {
        phoneMap.set(phone, { firstStt: stt, firstIdx: idx, count: 1, indices: [idx] });
      } else {
        const entry = phoneMap.get(phone);
        entry.count++;
        entry.indices.push(idx);
      }
    }

    if (checkEmail && email && email.includes('@')) {
      if (!emailMap.has(email)) {
        emailMap.set(email, { firstStt: stt, firstIdx: idx, count: 1, indices: [idx] });
      } else {
        const entry = emailMap.get(email);
        entry.count++;
        entry.indices.push(idx);
      }
    }
  });

  // 3. Mark duplicate rows and first occurrence rows (CHỈ trên bảng chính hiện tại)
  let dupNameCount = 0;
  let dupPhoneCount = 0;
  let dupEmailCount = 0;
  let totalDupRows = 0;

  targetItems.forEach((item, idx) => {
    const name = String(item.cells[0] || '').trim().toLowerCase();
    const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
    const email = String(item.cells[1] || '').trim().toLowerCase();

    let isRowDup = false;

    // Check Name
    if (checkName && name && nameMap.has(name)) {
      const entry = nameMap.get(name);
      if (entry.count > 1) {
        if (idx === entry.firstIdx) {
          item.isDupFirst = true;
          item.hasDupNameFollowers = true;
        } else {
          item.dupNameFirstStt = entry.firstStt;
          isRowDup = true;
          dupNameCount++;
        }
      }
    }

    // Check Phone
    if (checkPhone && phone && phoneMap.has(phone)) {
      const entry = phoneMap.get(phone);
      if (entry.count > 1) {
        if (idx === entry.firstIdx) {
          item.isDupFirst = true;
          item.hasDupPhoneFollowers = true;
        } else {
          item.dupPhoneFirstStt = entry.firstStt;
          isRowDup = true;
          dupPhoneCount++;
        }
      }
    }

    // Check Email
    if (checkEmail && email && emailMap.has(email)) {
      const entry = emailMap.get(email);
      if (entry.count > 1) {
        if (idx === entry.firstIdx) {
          item.isDupFirst = true;
          item.hasDupEmailFollowers = true;
        } else {
          item.dupEmailFirstStt = entry.firstStt;
          isRowDup = true;
          dupEmailCount++;
        }
      }
    }

    item.isDup = isRowDup;
    if (isRowDup) totalDupRows++;
  });

  dupCheckPerformed = true;
  dupStats = {
    total: totalDupRows,
    name: dupNameCount,
    phone: dupPhoneCount,
    email: dupEmailCount,
    mode: 'file'
  };

  updateGeneralStats();
  updateDupUIStats();

  if (totalDupRows > 0) {
    setFilter('duplicate');
    showToast(`Đã phát hiện ${totalDupRows} dòng trùng lặp trong tệp! (Tên: ${dupNameCount}, Phone: ${dupPhoneCount}, Email: ${dupEmailCount})`, 'warning');
  } else {
    applyFilters();
    showToast('Tuyệt vời! Không phát hiện dữ liệu trùng lặp nào trong tệp theo các tiêu chí đã chọn.', 'success');
  }
}

// Giữ runDuplicateCheck làm bí danh tương thích
const runDuplicateCheck = runDuplicateCheckFile;

// ========================================================
// 2. KIỂM TRA TRÙNG LẶP VỚI KHO DB (KHÔNG ĐÁNH DẤU GỐC)
// ========================================================
async function runDuplicateCheckDb() {
  if (hotelDataset.length === 0) {
    showToast('Chưa có dữ liệu để kiểm tra trùng lặp! Vui lòng nạp tệp trước.', 'warning');
    return;
  }

  if (!dbInstance) await initIndexedDB();
  if (!dbInstance) {
    showToast('Không thể kết nối kho IndexedDB!', 'error');
    return;
  }

  const checkName = document.getElementById('chkDupName').checked;
  const checkPhone = document.getElementById('chkDupPhone').checked;
  const checkEmail = document.getElementById('chkDupEmail').checked;

  if (!checkName && !checkPhone && !checkEmail) {
    showToast('Vui lòng tích chọn ít nhất 1 tiêu chí (Tên, Phone hoặc Email) để kiểm tra!', 'warning');
    return;
  }

  showToast('Đang kiểm tra trùng lặp dữ liệu với kho IndexedDB...', 'info');
  if (typeof switchActiveWarningType === 'function') switchActiveWarningType('dup');

  const tx = dbInstance.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);
  const getAllReq = store.getAll();

  getAllReq.onsuccess = () => {
    const dbRecords = getAllReq.result || [];
    if (dbRecords.length === 0) {
      showToast('Kho dữ liệu IndexedDB đang trống, không thể tương tác!', 'warning');
      if (typeof updateDbCheckButtonState === 'function') updateDbCheckButtonState(0);
      return;
    }

    dupCheckMode = 'db';

    // 1. Reset all duplicate flags (Không đánh dấu theo gốc)
    hotelDataset.forEach((item, idx) => {
      if (!item.originalStt) item.originalStt = idx + 1;
      item.isDup = false;
      item.isDupFirst = false; // Không đánh dấu gốc theo yêu cầu
      item.isDupDb = false;
      item.dupNameFirstStt = null;
      item.dupPhoneFirstStt = null;
      item.dupEmailFirstStt = null;
      item.hasDupNameFollowers = false;
      item.hasDupPhoneFollowers = false;
      item.hasDupEmailFollowers = false;
      item.dupDbName = false;
      item.dupDbPhone = false;
      item.dupDbEmail = false;
    });

    // 2. Build Set tra cứu từ các bản ghi kho DB
    const dbNameSet = new Set();
    const dbPhoneSet = new Set();
    const dbEmailSet = new Set();

    dbRecords.forEach(rec => {
      const name = String((rec.cells && rec.cells[0]) || rec.hotelName || '').trim().toLowerCase();
      const phone = String((rec.cells && rec.cells[2]) || rec.phone || '').replace(/[^\d]/g, '');
      const email = String((rec.cells && rec.cells[1]) || rec.email || '').trim().toLowerCase();

      if (name) dbNameSet.add(name);
      if (phone && phone.length >= 4) dbPhoneSet.add(phone);
      if (email && email.includes('@')) dbEmailSet.add(email);
    });

    const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
    const targetSet = new Set(targetItems);

    // 3. So khớp tệp hiện tại với kho DB (CHỈ áp dụng cho bảng chính hiện tại)
    let dupNameCount = 0;
    let dupPhoneCount = 0;
    let dupEmailCount = 0;
    let totalDupRows = 0;

    targetItems.forEach(item => {
      const name = String(item.cells[0] || '').trim().toLowerCase();
      const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
      const email = String(item.cells[1] || '').trim().toLowerCase();

      let isRowDup = false;

      // So Tên với kho DB
      if (checkName && name && dbNameSet.has(name)) {
        item.dupDbName = true;
        isRowDup = true;
        dupNameCount++;
      }

      // So Phone với kho DB
      if (checkPhone && phone && phone.length >= 4 && dbPhoneSet.has(phone)) {
        item.dupDbPhone = true;
        isRowDup = true;
        dupPhoneCount++;
      }

      // So Email với kho DB
      if (checkEmail && email && email.includes('@') && dbEmailSet.has(email)) {
        item.dupDbEmail = true;
        isRowDup = true;
        dupEmailCount++;
      }

      if (isRowDup) {
        item.isDup = true;
        item.isDupDb = true;
        totalDupRows++;
      }
    });

    dupCheckPerformed = true;
    dupStats = {
      total: totalDupRows,
      name: dupNameCount,
      phone: dupPhoneCount,
      email: dupEmailCount,
      mode: 'db'
    };

    updateGeneralStats();
    updateDupUIStats();

    if (totalDupRows > 0) {
      setFilter('duplicate');
      showToast(`Đã phát hiện ${totalDupRows} dòng trùng lặp với kho DB! (Tên: ${dupNameCount}, Phone: ${dupPhoneCount}, Email: ${dupEmailCount})`, 'warning');
    } else {
      applyFilters();
      showToast(`Tuyệt vời! Không có dòng nào trong tệp bị trùng với ${dbRecords.length} cơ sở trong kho DB.`, 'success');
    }
  };

  getAllReq.onerror = (e) => {
    showToast('Lỗi khi truy xuất dữ liệu kho IndexedDB: ' + e.target.error, 'error');
  };
}

function updateDupUIStats() {
  const statusElem = document.getElementById('dupCheckStatus');
  const totalNumElem = document.getElementById('statDupTotalNum');
  const nameNumElem = document.getElementById('statDupNameNum');
  const phoneNumElem = document.getElementById('statDupPhoneNum');
  const emailNumElem = document.getElementById('statDupEmailNum');

  if (!dupCheckPerformed) {
    if (statusElem) statusElem.textContent = 'Chưa kiểm tra (Chủ động chọn)';
    if (totalNumElem) totalNumElem.textContent = '0';
    if (nameNumElem) nameNumElem.textContent = 'Tên: 0';
    if (phoneNumElem) phoneNumElem.textContent = 'Phone: 0';
    if (emailNumElem) emailNumElem.textContent = 'Email: 0';
    return;
  }

  const modeLabel = dupStats.mode === 'db' ? ' (với kho DB)' : ' (trong tệp)';
  if (statusElem) {
    statusElem.textContent = dupStats.total > 0
      ? `Đã phát hiện ${dupStats.total} dòng trùng lặp${modeLabel}`
      : `Không phát hiện trùng lặp${modeLabel}`;
  }
  if (totalNumElem) totalNumElem.textContent = dupStats.total.toLocaleString();
  if (nameNumElem) nameNumElem.textContent = `Tên: ${dupStats.name}`;
  if (phoneNumElem) phoneNumElem.textContent = `Phone: ${dupStats.phone}`;
  if (emailNumElem) emailNumElem.textContent = `Email: ${dupStats.email}`;
}

function toggleShowOnlyDuplicates() {
  if (!dupCheckPerformed) {
    showToast('Vui lòng bấm nút "Kiểm tra trong tệp" hoặc "Kiểm tra trong DB" trước để quét trùng!', 'info');
    return;
  }
  const btn = document.getElementById('btnToggleDupFilter');
  if (currentFilter === 'duplicate') {
    setFilter('all');
    if (btn) btn.textContent = '👁️ Chỉ xem các dòng trùng';
  } else {
    setFilter('duplicate');
    if (btn) btn.textContent = '👁️ Xem toàn bộ bảng (Bỏ lọc)';
  }
}

function resetDupCheckState() {
  dupCheckPerformed = false;
  dupCheckMode = 'file';
  dupStats = { total: 0, name: 0, phone: 0, email: 0, mode: 'file' };
  if (typeof switchActiveWarningType === 'function') switchActiveWarningType('none');
  hotelDataset.forEach(i => {
    i.isDup = false;
    i.isDupFirst = false;
    i.isDupDb = false;
    i.dupNameFirstStt = null;
    i.dupPhoneFirstStt = null;
    i.dupEmailFirstStt = null;
    i.hasDupNameFollowers = false;
    i.hasDupPhoneFollowers = false;
    i.hasDupEmailFollowers = false;
    i.dupDbName = false;
    i.dupDbPhone = false;
    i.dupDbEmail = false;
  });
  updateGeneralStats();
  updateDupUIStats();
  const btn = document.getElementById('btnToggleDupFilter');
  if (btn) btn.textContent = '👁️ Chỉ xem các dòng trùng';
  if (currentFilter === 'duplicate') setFilter('all');
  else applyFilters();
  showToast('Đã bỏ toàn bộ đánh dấu trùng lặp trên bảng!', 'info');
}

// ========================================================
// QUẢN LÝ XÓA DỮ LIỆU TRÙNG LẶP (XÓA THƯỜNG & XÓA THÔNG MINH)
// ========================================================

let currentDupDeleteMode = 'normal'; // 'normal' | 'smart'

function itemHasQuote(item) {
  if (!item) return false;
  const cells = item.cells || [];
  const mailVal = cells[11] !== undefined ? cells[11] : (item.mail_quote || item['Ngày nhận Báo giá, Hợp đồng'] || '');
  const zaloVal = cells[19] !== undefined ? cells[19] : (item.zalo_quote || item['Ngày nhận Báo giá, Hợp đồng (Zalo)'] || '');
  const checkFn = (typeof isQuoteMarked === 'function') ? isQuoteMarked : (v => {
    if (v === null || v === undefined) return false;
    const s = String(v).trim();
    return !!(s && s !== '-' && s !== '—' && s !== '(trống)' && s !== '0' && s !== 'null' && s !== 'undefined');
  });
  return checkFn(mailVal) || checkFn(zaloVal);
}

// LẤY ĐỊA CHỈ ĐÃ ĐƯỢC CHUẨN HÓA ĐỂ SO SÁNH PHÂN NHÁNH CHI NHÁNH
function getNormalizedAddress(item) {
  if (!item) return '';
  const cells = item.cells || [];
  let raw = '';
  if (cells[24] !== undefined && cells[24] !== null) {
    raw = String(cells[24]).trim();
  } else if (item.address !== undefined && item.address !== null) {
    raw = String(item.address).trim();
  } else if (item['Address'] !== undefined && item['Address'] !== null) {
    raw = String(item['Address']).trim();
  } else if (item['Địa chỉ'] !== undefined && item['Địa chỉ'] !== null) {
    raw = String(item['Địa chỉ']).trim();
  } else if (item.Address !== undefined && item.Address !== null) {
    raw = String(item.Address).trim();
  }
  if (!raw || raw === '-' || raw === '—' || raw === '–' || raw === '(trống)' || raw.toLowerCase() === 'null' || raw.toLowerCase() === 'undefined') {
    return '';
  }
  return raw.toLowerCase().replace(/\s+/g, ' ').trim();
}

// TÍNH TOÁN DANH SÁCH DÒNG BỊ XÓA THEO QUY TẮC XÓA THÔNG MINH (PHÂN NHÁNH THEO ĐỊA CHỈ & BÁO GIÁ)
function calculateSmartDeleteItems(targetItems, checkName, checkPhone, checkEmail) {
  if (!targetItems || targetItems.length === 0) return [];
  const groupMap = new Map();

  targetItems.forEach((item, idx) => {
    const name = String((item.cells && item.cells[0]) || item.hotelName || '').trim().toLowerCase();
    const phone = String((item.cells && item.cells[2]) || item.phone || '').replace(/[^\d]/g, '');
    const email = String((item.cells && item.cells[1]) || item.email || '').trim().toLowerCase();

    let groupKey = '';
    let criteriaText = 'SĐT';
    if (checkPhone && phone && phone.length >= 4) {
      groupKey = 'phone:' + phone;
      criteriaText = 'SĐT';
    } else if (checkEmail && email && email.includes('@')) {
      groupKey = 'email:' + email;
      criteriaText = 'Email';
    } else if (checkName && name) {
      groupKey = 'name:' + name;
      criteriaText = 'tên';
    }

    if (groupKey) {
      if (!groupMap.has(groupKey)) {
        groupMap.set(groupKey, { key: groupKey, criteriaText, members: [] });
      }
      groupMap.get(groupKey).members.push({
        item,
        idx,
        originalStt: item.originalStt || (idx + 1)
      });
    }
  });

  const allItemsToDelete = [];

  groupMap.forEach(group => {
    const members = group.members;
    if (members.length <= 1) return;

    // Sắp xếp theo STT ban đầu để xác định thứ tự xuất hiện
    members.sort((a, b) => a.originalStt - b.originalStt);

    const keptMembers = [];
    const addressMap = new Map();
    const noAddressMembers = [];

    members.forEach(m => {
      const normAddr = getNormalizedAddress(m.item);
      const hasQuote = itemHasQuote(m.item);
      m._hasQuote = hasQuote;
      m._normAddr = normAddr;

      if (normAddr) {
        if (!addressMap.has(normAddr)) {
          addressMap.set(normAddr, []);
        }
        addressMap.get(normAddr).push(m);
      } else {
        noAddressMembers.push(m);
      }
    });

    // 1. Phân nhánh theo địa chỉ (các địa chỉ khác nhau là các chi nhánh khác nhau)
    addressMap.forEach((addrMembers) => {
      if (addrMembers.length === 1) {
        // Chi nhánh riêng biệt có địa chỉ khác -> GIỮ LẠI
        keptMembers.push(addrMembers[0]);
      } else {
        // Trùng cả địa chỉ:
        // - Ưu tiên giữ lại cơ sở có báo giá.
        // - Cơ sở không có báo giá sẽ bị loại bỏ.
        // - Nếu cả 2 đều có báo giá (hoặc đều không có): giữ lại 1 cơ sở (đầu tiên theo STT), xóa các cơ sở còn lại.
        const withQuote = addrMembers.filter(m => m._hasQuote);
        let winner;
        if (withQuote.length > 0) {
          winner = withQuote[0];
        } else {
          winner = addrMembers[0];
        }
        keptMembers.push(winner);

        // Xóa các cơ sở trùng địa chỉ còn lại
        addrMembers.forEach(m => {
          if (m !== winner) {
            allItemsToDelete.push({
              item: m.item,
              groupKey: group.key,
              originalStt: m.originalStt,
              reason: `Trùng ${group.criteriaText} & địa chỉ`
            });
          }
        });
      }
    });

    // 2. Các cơ sở không có địa chỉ:
    // - Nếu CÓ báo giá -> GIỮ LẠI (không thực hiện xóa).
    // - Nếu KHÔNG CÓ báo giá -> LOẠI BỎ (xóa).
    noAddressMembers.forEach(m => {
      if (m._hasQuote) {
        keptMembers.push(m);
      } else {
        allItemsToDelete.push({
          item: m.item,
          groupKey: group.key,
          originalStt: m.originalStt,
          reason: `Trùng ${group.criteriaText} (không địa chỉ, không báo giá)`
        });
      }
    });

    // 3. Safety Guard: Nếu cả nhóm đều không có địa chỉ và không có báo giá, giữ lại cơ sở đầu tiên
    if (keptMembers.length === 0 && members.length > 0) {
      const defaultRoot = members[0];
      const delIdx = allItemsToDelete.findIndex(d => d.item === defaultRoot.item);
      if (delIdx !== -1) {
        allItemsToDelete.splice(delIdx, 1);
      }
      keptMembers.push(defaultRoot);
    }
  });

  return allItemsToDelete;
}

function updateDupDeleteDropdownUI() {
  const optSmart = document.getElementById('optDupDeleteSmart');
  const badge = document.getElementById('smartShieldReqBadge');
  const allDisabled = (typeof isAllPassiveProtectDisabled === 'function')
    ? isAllPassiveProtectDisabled()
    : (typeof activePassiveProtectColIds !== 'undefined' && activePassiveProtectColIds.size === 0);

  if (optSmart) {
    if (allDisabled) {
      optSmart.classList.remove('disabled');
      optSmart.removeAttribute('disabled');
      optSmart.title = 'Xóa thông minh: Ưu tiên cơ sở có Báo giá/Hợp đồng gần cơ sở gốc nhất làm gốc mới';
    } else {
      optSmart.classList.add('disabled');
      optSmart.setAttribute('disabled', 'true');
      const shieldCount = (typeof activePassiveProtectColIds !== 'undefined') ? activePassiveProtectColIds.size : 0;
      optSmart.title = `Chưa thể chọn: Hiện có ${shieldCount} khiên bảo vệ thụ động đang bật. Vui lòng tắt toàn bộ khiên để dùng Xóa thông minh!`;
    }
  }

  if (badge) {
    if (allDisabled) {
      badge.textContent = '🛡️ Sẵn sàng';
      badge.className = 'badge-smart-shield-ok';
    } else {
      badge.textContent = 'Yêu cầu tắt khiên';
      badge.className = 'badge-smart-shield-req';
    }
  }
}

function toggleDupDeleteDropdown(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('dupDeleteDropdownMenu');
  if (!menu) return;
  const isShown = menu.style.display === 'block';
  if (isShown) {
    closeDupDeleteDropdown();
  } else {
    updateDupDeleteDropdownUI();
    menu.style.display = 'block';
  }
}

function closeDupDeleteDropdown() {
  const menu = document.getElementById('dupDeleteDropdownMenu');
  if (menu) menu.style.display = 'none';
}

function selectDupDeleteMode(mode) {
  closeDupDeleteDropdown();
  if (mode === 'smart') {
    const allDisabled = (typeof isAllPassiveProtectDisabled === 'function')
      ? isAllPassiveProtectDisabled()
      : (typeof activePassiveProtectColIds !== 'undefined' && activePassiveProtectColIds.size === 0);
    if (!allDisabled) {
      const shieldCount = (typeof activePassiveProtectColIds !== 'undefined') ? activePassiveProtectColIds.size : 0;
      showToast(`Không thể chọn Xóa thông minh! Hiện tại còn ${shieldCount} cột được bảo vệ thụ động. Vui lòng tắt hết khiên trong "Lựa chọn khiên chủ động" trước.`, 'warning');
      return;
    }
  }
  currentDupDeleteMode = mode;
  openDupDeleteModal(mode);
}

// Tự động đóng dropdown menu khi click ra ngoài
document.addEventListener('click', function(e) {
  const group = document.getElementById('dupDeleteBtnGroup');
  if (group && !group.contains(e.target)) {
    closeDupDeleteDropdown();
  }
});

async function openDupDeleteModal(mode = 'normal') {
  if (hotelDataset.length === 0) {
    showToast('Chưa có dữ liệu để thực hiện xóa!', 'warning');
    return;
  }

  currentDupDeleteMode = mode;

  // Nếu chọn xóa thông minh mà khiên chưa tắt hết -> cảnh báo và ngăn lại
  if (mode === 'smart') {
    const allDisabled = (typeof isAllPassiveProtectDisabled === 'function')
      ? isAllPassiveProtectDisabled()
      : (typeof activePassiveProtectColIds !== 'undefined' && activePassiveProtectColIds.size === 0);
    if (!allDisabled) {
      showToast('Xóa thông minh yêu cầu TẤT CẢ các khiên bảo vệ thụ động phải được tắt!', 'warning');
      return;
    }
  }

  if (!dupCheckPerformed) {
    runDuplicateCheck();
  }

  // Điều chỉnh tiêu đề, icon và mô tả modal theo chế độ
  const iconElem = document.getElementById('dupDeleteModalIcon');
  const titleElem = document.getElementById('dupDeleteModalTitle');
  const descElem = document.getElementById('dupDeleteRuleDesc');
  const shieldAlertElem = document.getElementById('dupModalShieldAlert');

  if (mode === 'smart') {
    if (iconElem) iconElem.textContent = '⚡';
    if (titleElem) titleElem.textContent = 'Xóa Thông Minh Dữ Liệu Trùng Lặp';
    if (descElem) {
      descElem.innerHTML = `Quy tắc xóa thông minh (phân nhánh theo địa chỉ):
      <ul style="margin: 6px 0 0 18px; padding: 0; line-height: 1.5;">
        <li>Các cơ sở có <strong>địa chỉ khác nhau</strong> được xem là <strong>các chi nhánh khác nhau</strong> và <strong>được giữ lại</strong>.</li>
        <li>Với các cơ sở <strong>trùng cả địa chỉ</strong>: ưu tiên giữ lại cơ sở có Báo giá/Hợp đồng, loại bỏ các cơ sở trùng còn lại.</li>
        <li>Cơ sở <strong>không có địa chỉ</strong>: nếu có Báo giá/Hợp đồng sẽ được <strong>giữ lại</strong>; nếu không có Báo giá/Hợp đồng sẽ bị <strong>loại bỏ</strong>.</li>
      </ul>`;
    }
    if (shieldAlertElem) {
      shieldAlertElem.style.background = '#fef3c7';
      shieldAlertElem.style.borderColor = '#f59e0b';
      shieldAlertElem.style.color = '#92400e';
      shieldAlertElem.innerHTML = `⚡ <strong>Chế độ Xóa thông minh đã sẵn sàng:</strong> Tất cả khiên bảo vệ thụ động đã được tắt. Thuật toán phân nhánh theo địa chỉ và tối ưu Báo giá/Hợp đồng được kích hoạt!`;
    }
  } else {
    if (iconElem) iconElem.textContent = '🗑️';
    if (titleElem) titleElem.textContent = 'Chọn Phương Án Xóa Dữ Liệu Trùng Lặp (Xóa Thường)';
    if (descElem) {
      descElem.innerHTML = `Quy tắc xóa thường: Hệ thống sẽ <strong>giữ lại cơ sở đầu tiên tìm thấy (cơ sở gốc)</strong> và chỉ xóa các cơ sở xuất hiện sau bị trùng lặp. Các dòng bị xóa sẽ được đưa vào <strong>Lịch sử lọc</strong> để bạn có thể xem lại hoặc hoàn tác bất cứ lúc nào.`;
    }
    if (shieldAlertElem) {
      shieldAlertElem.style.background = '#e0f2fe';
      shieldAlertElem.style.borderColor = '#7dd3fc';
      shieldAlertElem.style.color = '#0369a1';
      shieldAlertElem.innerHTML = `🛡️ <strong>Bảo vệ thụ động:</strong> Các dòng có khiên bảo vệ thụ động sẽ <strong>KHÔNG</strong> bị xóa trong tệp, kể cả khi bị đánh dấu trùng!`;
    }
  }

  // Thống kê số lượng dòng xóa trong tệp
  const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
  const fileDupAll = targetItems.filter(i => i.isDup);
  const fileDupProtected = fileDupAll.filter(i => i.isPassiveProtected).length;
  const fileDupDeletable = fileDupAll.filter(i => !i.isPassiveProtected).length;

  const fileCountElem = document.getElementById('dupDeleteFileCount');
  if (fileCountElem) {
    if (mode === 'smart') {
      const checkName = document.getElementById('chkDupName').checked;
      const checkPhone = document.getElementById('chkDupPhone').checked;
      const checkEmail = document.getElementById('chkDupEmail').checked;
      const smartDeletable = calculateSmartDeleteItems(targetItems, checkName, checkPhone, checkEmail);
      fileCountElem.textContent = smartDeletable.length.toLocaleString();
    } else {
      fileCountElem.textContent = fileDupProtected > 0 
        ? `${fileDupDeletable} (Được giữ lại bởi khiên 🛡️: ${fileDupProtected})`
        : fileDupDeletable.toLocaleString();
    }
  }

  // Quét trước số lượng trùng trong Kho DB
  let dbDupCount = 0;
  if (!dbInstance) await initIndexedDB();
  if (dbInstance) {
    try {
      const tx = dbInstance.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = req.result || [];
        const checkName = document.getElementById('chkDupName').checked;
        const checkPhone = document.getElementById('chkDupPhone').checked;
        const checkEmail = document.getElementById('chkDupEmail').checked;

        if (mode === 'smart') {
          const smartDbDeletable = calculateSmartDeleteItems(records, checkName, checkPhone, checkEmail);
          dbDupCount = smartDbDeletable.length;
        } else {
          const seenNames = new Set();
          const seenPhones = new Set();
          const seenEmails = new Set();

          records.forEach(rec => {
            const name = String((rec.cells && rec.cells[0]) || rec.hotelName || '').trim().toLowerCase();
            const phone = String((rec.cells && rec.cells[2]) || rec.phone || '').replace(/[^\d]/g, '');
            const email = String((rec.cells && rec.cells[1]) || rec.email || '').trim().toLowerCase();

            let isDup = false;
            if (checkName && name && seenNames.has(name)) isDup = true;
            if (checkPhone && phone && phone.length >= 4 && seenPhones.has(phone)) isDup = true;
            if (checkEmail && email && email.includes('@') && seenEmails.has(email)) isDup = true;

            let isPassiveProt = false;
            if (rec.cells) {
              isPassiveProt = evaluatePassiveProtectionOnItem(rec);
            } else {
              isPassiveProt = PASSIVE_PROTECT_CONFIG.some(cfg => {
                const v = rec[cfg.key] !== undefined ? rec[cfg.key] : rec[cfg.name];
                return isPassiveProtectValue(v);
              });
            }

            if (isDup && !isPassiveProt) {
              dbDupCount++;
            } else {
              if (name) seenNames.add(name);
              if (phone && phone.length >= 4) seenPhones.add(phone);
              if (email && email.includes('@')) seenEmails.add(email);
            }
          });
        }
        const dbCountElem = document.getElementById('dupDeleteDbCount');
        if (dbCountElem) dbCountElem.textContent = dbDupCount.toLocaleString();
      };
    } catch (e) {
      const dbCountElem = document.getElementById('dupDeleteDbCount');
      if (dbCountElem) dbCountElem.textContent = '0';
    }
  }

  document.getElementById('dupDeleteModal').classList.add('open');
}

function closeDupDeleteModal() {
  document.getElementById('dupDeleteModal').classList.remove('open');
}

async function confirmExecuteDupDelete() {
  const selectedRadio = document.querySelector('input[name="dupDeleteTarget"]:checked');
  if (!selectedRadio) return;
  const target = selectedRadio.value;

  if (currentDupDeleteMode === 'smart') {
    await executeSmartDuplicateDeletion(target);
  } else {
    await executeNormalDuplicateDeletion(target);
  }
}

// --------------------------------------------------------
// THUẬT TOÁN XÓA THÔNG MINH (SMART DUPLICATE DELETION)
// --------------------------------------------------------
async function executeSmartDuplicateDeletion(target) {
  const allDisabled = (typeof isAllPassiveProtectDisabled === 'function')
    ? isAllPassiveProtectDisabled()
    : (typeof activePassiveProtectColIds !== 'undefined' && activePassiveProtectColIds.size === 0);
  if (!allDisabled) {
    showToast('Xóa thông minh yêu cầu TẤT CẢ các khiên bảo vệ thụ động phải được tắt!', 'warning');
    closeDupDeleteModal();
    return;
  }

  const checkName = document.getElementById('chkDupName').checked;
  const checkPhone = document.getElementById('chkDupPhone').checked;
  const checkEmail = document.getElementById('chkDupEmail').checked;

  if (!checkName && !checkPhone && !checkEmail) {
    showToast('Vui lòng chọn ít nhất 1 tiêu chí trùng lặp!', 'warning');
    closeDupDeleteModal();
    return;
  }

  if (!originalDatasetSnapshot) {
    originalDatasetSnapshot = JSON.parse(JSON.stringify(hotelDataset));
  }

  let deletedFileCount = 0;
  let deletedDbCount = 0;

  // 1. XÓA THEO TỆP (SMART FILE DELETION)
  if (target === 'file' || target === 'both') {
    const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
    const itemsToDelete = calculateSmartDeleteItems(targetItems, checkName, checkPhone, checkEmail);

    if (itemsToDelete.length === 0) {
      showToast('Tệp hiện tại không có dữ liệu trùng lặp nào cần xóa theo quy tắc xóa thông minh!', 'info');
      closeDupDeleteModal();
      return;
    }

    const beforeCount = hotelDataset.length;
    const deletableItemSet = new Set(itemsToDelete.map(d => d.item));

    // Đẩy các dòng bị xóa vào Lịch sử lọc (filterHistoryList) kèm dupGroupKey
    const timestamp = new Date().toLocaleTimeString('vi-VN');
    itemsToDelete.forEach(d => {
      filterHistoryList.push({
        id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
        item: JSON.parse(JSON.stringify(d.item)),
        sourceType: 'dup',
        reason: d.reason,
        dupGroupKey: d.groupKey,
        timestamp: timestamp
      });
    });

    // Xóa khỏi hotelDataset
    hotelDataset = hotelDataset.filter(i => !deletableItemSet.has(i));
    deletedFileCount = beforeCount - hotelDataset.length;

    // Cập nhật lại STT gốc và xóa cờ trùng
    hotelDataset.forEach((item, idx) => {
      item.originalStt = idx + 1;
      item.isDup = false;
      item.isDupFirst = false;
      item.dupNameFirstStt = null;
      item.dupPhoneFirstStt = null;
      item.dupEmailFirstStt = null;
      item.hasDupNameFollowers = false;
      item.hasDupPhoneFollowers = false;
      item.hasDupEmailFollowers = false;
    });

    dupCheckPerformed = true;
    dupStats = { total: 0, name: 0, phone: 0, email: 0, mode: 'file' };

    evaluatePassiveProtectionOnDataset();
    updateGeneralStats();
    evaluateSmartFiltersOnDataset();
    populateDropdownFilters();
    setFilter('all');
    applyFilters();
    updateDupUIStats();
  }

  // 2. XÓA THEO KHO DB (SMART DB DELETION)
  if (target === 'db' || target === 'both') {
    if (!dbInstance) await initIndexedDB();
    if (!dbInstance) {
      showToast('Không thể kết nối Kho DB!', 'error');
      closeDupDeleteModal();
      return;
    }

    const tx = dbInstance.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const allReq = store.getAll();

    allReq.onsuccess = () => {
      const records = allReq.result || [];
      if (!originalDbSnapshot) {
        originalDbSnapshot = JSON.parse(JSON.stringify(records));
      }

      const smartDbDeletable = calculateSmartDeleteItems(records, checkName, checkPhone, checkEmail);
      const dbIdsToDelete = new Set(smartDbDeletable.map(d => d.item.id));

      dbIdsToDelete.forEach(id => {
        store.delete(id);
        deletedDbCount++;
      });
    };

    tx.oncomplete = () => {
      updateDbBadge();
      loadDbRecordsList();
      closeDupDeleteModal();

      if (target === 'both') {
        showToast(`Xóa thông minh thành công: Đã xóa ${deletedFileCount} dòng trong tệp và ${deletedDbCount} bản ghi trong Kho DB!`, 'success');
      } else {
        showToast(`Xóa thông minh thành công: Đã xóa ${deletedDbCount} bản ghi trùng lặp trong Kho DB!`, 'success');
      }
      if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();
    };
    return;
  }

  closeDupDeleteModal();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();
  showToast(`Xóa thông minh thành công: Đã xóa ${deletedFileCount} dòng trùng lặp (giữ lại các chi nhánh khác địa chỉ & cơ sở có báo giá)!`, 'success');
}

// --------------------------------------------------------
// THUẬT TOÁN XÓA THƯỜNG (NORMAL DUPLICATE DELETION)
// --------------------------------------------------------
async function executeNormalDuplicateDeletion(target) {
  const fileDups = hotelDataset.filter(i => i.isDup && !i.isPassiveProtected).length;
  const fileDupShielded = hotelDataset.filter(i => i.isDup && i.isPassiveProtected).length;

  if (target === 'file' && fileDups === 0) {
    if (fileDupShielded > 0) {
      showToast(`Tất cả ${fileDupShielded} dòng trùng lặp đều có khiên bảo vệ thụ động 🛡️, quyền hạn tối cao không cho phép xóa!`, 'info');
    } else {
      showToast('Tệp hiện tại không có dòng trùng lặp nào để xóa!', 'warning');
    }
    closeDupDeleteModal();
    return;
  }

  // Lưu lại bản sao lưu ban đầu trước khi xóa nếu chưa lưu
  if (!originalDatasetSnapshot) {
    originalDatasetSnapshot = JSON.parse(JSON.stringify(hotelDataset));
  }

  let deletedFileCount = 0;
  let deletedDbCount = 0;

  const checkName = document.getElementById('chkDupName').checked;
  const checkPhone = document.getElementById('chkDupPhone').checked;
  const checkEmail = document.getElementById('chkDupEmail').checked;

  // 1. XÓA THEO TỆP
  if (target === 'file' || target === 'both') {
    const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
    const targetSet = new Set(targetItems);
    const beforeCount = hotelDataset.length;
    // CHỈ xóa các dòng trùng lặp thuộc bảng chính hiện tại và không được khiên bảo vệ
    const itemsToDelete = hotelDataset.filter(i => targetSet.has(i) && i.isDup && !i.isPassiveProtected);

    const timestamp = new Date().toLocaleTimeString('vi-VN');
    itemsToDelete.forEach(item => {
      let reason = 'Trùng lặp';
      if (item.dupDbName) reason = 'Trùng tên (DB)';
      else if (item.dupDbPhone) reason = 'Trùng SĐT (DB)';
      else if (item.dupDbEmail) reason = 'Trùng Email (DB)';
      else if (checkName) reason = 'Trùng tên';
      else if (checkPhone) reason = 'Trùng SĐT';
      else if (checkEmail) reason = 'Trùng Email';

      const name = String(item.cells[0] || '').trim().toLowerCase();
      const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
      const email = String(item.cells[1] || '').trim().toLowerCase();
      let groupKey = '';
      if (checkPhone && phone && phone.length >= 4) groupKey = 'phone:' + phone;
      else if (checkEmail && email && email.includes('@')) groupKey = 'email:' + email;
      else if (checkName && name) groupKey = 'name:' + name;

      filterHistoryList.push({
        id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
        item: JSON.parse(JSON.stringify(item)),
        sourceType: 'dup',
        reason: reason,
        dupGroupKey: groupKey,
        timestamp: timestamp
      });
    });

    // Giữ lại cơ sở đầu tiên HOẶC cơ sở có khiên bảo vệ thụ động tối cao (dù bị trùng vẫn không xóa)
    const deletableSet = new Set(itemsToDelete);
    hotelDataset = hotelDataset.filter(i => !deletableSet.has(i));
    deletedFileCount = beforeCount - hotelDataset.length;

    // Cập nhật lại STT gốc và xóa cờ trùng
    hotelDataset.forEach((item, idx) => {
      item.originalStt = idx + 1;
      if (!item.isPassiveProtected) {
        item.isDup = false;
      }
      item.isDupFirst = false;
      item.dupNameFirstStt = null;
      item.dupPhoneFirstStt = null;
      item.dupEmailFirstStt = null;
      item.hasDupNameFollowers = false;
      item.hasDupPhoneFollowers = false;
      item.hasDupEmailFollowers = false;
    });

    dupCheckPerformed = true;
    dupStats = { total: 0, name: 0, phone: 0, email: 0 };

    evaluatePassiveProtectionOnDataset();
    updateGeneralStats();
    evaluateSmartFiltersOnDataset();
    populateDropdownFilters();
    setFilter('all');
    applyFilters();
    updateDupUIStats();
  }

  // 2. XÓA THEO KHO (INDEXED DB)
  if (target === 'db' || target === 'both') {
    if (!dbInstance) await initIndexedDB();
    if (!dbInstance) {
      showToast('Không thể kết nối Kho DB!', 'error');
      closeDupDeleteModal();
      return;
    }

    const tx = dbInstance.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const allReq = store.getAll();

    allReq.onsuccess = () => {
      const records = allReq.result || [];
      if (!originalDbSnapshot) {
        originalDbSnapshot = JSON.parse(JSON.stringify(records));
      }

      const seenNames = new Set();
      const seenPhones = new Set();
      const seenEmails = new Set();

      records.forEach(rec => {
        const name = String((rec.cells && rec.cells[0]) || rec.hotelName || '').trim().toLowerCase();
        const phone = String((rec.cells && rec.cells[2]) || rec.phone || '').replace(/[^\d]/g, '');
        const email = String((rec.cells && rec.cells[1]) || rec.email || '').trim().toLowerCase();

        let isDup = false;
        if (checkName && name && seenNames.has(name)) isDup = true;
        if (checkPhone && phone && phone.length >= 4 && seenPhones.has(phone)) isDup = true;
        if (checkEmail && email && email.includes('@') && seenEmails.has(email)) isDup = true;

        let isPassiveProt = false;
        if (rec.cells) {
          isPassiveProt = evaluatePassiveProtectionOnItem(rec);
        } else {
          isPassiveProt = PASSIVE_PROTECT_CONFIG.some(cfg => {
            const v = rec[cfg.key] !== undefined ? rec[cfg.key] : rec[cfg.name];
            return isPassiveProtectValue(v);
          });
        }

        if (isDup && !isPassiveProt) {
          store.delete(rec.id);
          deletedDbCount++;
        } else {
          if (name) seenNames.add(name);
          if (phone && phone.length >= 4) seenPhones.add(phone);
          if (email && email.includes('@')) seenEmails.add(email);
        }
      });
    };

    tx.oncomplete = () => {
      updateDbBadge();
      loadDbRecordsList();
      closeDupDeleteModal();

      if (target === 'both') {
        showToast(`Đã xóa thành công ${deletedFileCount} dòng trong tệp và ${deletedDbCount} bản ghi trong Kho DB!`, 'success');
      } else {
        showToast(`Đã xóa thành công ${deletedDbCount} bản ghi trùng lặp trong Kho DB!`, 'success');
      }
      if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();
    };
    return;
  }

  closeDupDeleteModal();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();
  showToast(`Đã xóa thành công ${deletedFileCount} dòng trùng lặp trong tệp! (Cơ sở đầu tiên đã được giữ lại)`, 'success');
}

// Tự động khởi tạo trạng thái UI dropdown khi trang nạp xong
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    updateDupDeleteDropdownUI();
  });
} else {
  updateDupDeleteDropdownUI();
}




// KIỂM TRA TRÙNG LẶP NHANH VÀ LỌC BẢNG
function checkDuplicates() {
  if (hotelDataset.length === 0) {
    showToast('Vui lòng nạp dữ liệu trước khi kiểm tra trùng lặp!', 'warning');
    return;
  }
  setFilter('duplicate');
  const dups = hotelDataset.filter(r => r.isDup).length;
  showToast(`Đã lọc ra ${dups} khách sạn trùng Email hoặc Số điện thoại!`, dups > 0 ? 'warning' : 'success');
}

