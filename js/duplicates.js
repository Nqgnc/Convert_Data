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

  // 2. Build maps of first occurrence and counts trong tệp
  const nameMap = new Map();
  const phoneMap = new Map();
  const emailMap = new Map();

  hotelDataset.forEach((item, idx) => {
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

    if (checkPhone && phone && phone.length >= 8) {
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

  // 3. Mark duplicate rows and first occurrence rows
  let dupNameCount = 0;
  let dupPhoneCount = 0;
  let dupEmailCount = 0;
  let totalDupRows = 0;

  hotelDataset.forEach((item, idx) => {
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
      if (phone && phone.length >= 8) dbPhoneSet.add(phone);
      if (email && email.includes('@')) dbEmailSet.add(email);
    });

    // 3. So khớp tệp hiện tại với kho DB (Đánh dấu cảnh báo những dữ liệu bị trùng với kho)
    let dupNameCount = 0;
    let dupPhoneCount = 0;
    let dupEmailCount = 0;
    let totalDupRows = 0;

    hotelDataset.forEach(item => {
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
      if (checkPhone && phone && phone.length >= 8 && dbPhoneSet.has(phone)) {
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

async function openDupDeleteModal() {
  if (hotelDataset.length === 0) {
    showToast('Chưa có dữ liệu để thực hiện xóa!', 'warning');
    return;
  }

  if (!dupCheckPerformed) {
    runDuplicateCheck();
  }

  const fileDupAll = hotelDataset.filter(i => i.isDup);
  const fileDupProtected = fileDupAll.filter(i => i.isPassiveProtected).length;
  const fileDupDeletable = fileDupAll.filter(i => !i.isPassiveProtected).length;
  document.getElementById('dupDeleteFileCount').textContent = fileDupProtected > 0 
    ? `${fileDupDeletable} (Được giữ lại bởi khiên 🛡️: ${fileDupProtected})`
    : fileDupDeletable.toLocaleString();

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

        const seenNames = new Set();
        const seenPhones = new Set();
        const seenEmails = new Set();

        records.forEach(rec => {
          const name = String((rec.cells && rec.cells[0]) || rec.hotelName || '').trim().toLowerCase();
          const phone = String((rec.cells && rec.cells[2]) || rec.phone || '').replace(/[^\d]/g, '');
          const email = String((rec.cells && rec.cells[1]) || rec.email || '').trim().toLowerCase();

          let isDup = false;
          if (checkName && name && seenNames.has(name)) isDup = true;
          if (checkPhone && phone && phone.length >= 8 && seenPhones.has(phone)) isDup = true;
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
            if (phone && phone.length >= 8) seenPhones.add(phone);
            if (email && email.includes('@')) seenEmails.add(email);
          }
        });
        document.getElementById('dupDeleteDbCount').textContent = dbDupCount.toLocaleString();
      };
    } catch (e) {
      document.getElementById('dupDeleteDbCount').textContent = '0';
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

  // 1. XÓA THEO TỆP
  if (target === 'file' || target === 'both') {
    const beforeCount = hotelDataset.length;
    const itemsToDelete = hotelDataset.filter(i => i.isDup && !i.isPassiveProtected);

    // Ghi nhận các dòng bị xóa vào Lịch sử lọc (filterHistoryList)
    const checkName = document.getElementById('chkDupName').checked;
    const checkPhone = document.getElementById('chkDupPhone').checked;
    const checkEmail = document.getElementById('chkDupEmail').checked;

    itemsToDelete.forEach(item => {
      let reason = 'Trùng lặp';
      if (item.dupDbName) reason = 'Trùng tên (DB)';
      else if (item.dupDbPhone) reason = 'Trùng SĐT (DB)';
      else if (item.dupDbEmail) reason = 'Trùng Email (DB)';
      else if (checkName) reason = 'Trùng tên';
      else if (checkPhone) reason = 'Trùng SĐT';
      else if (checkEmail) reason = 'Trùng Email';

      filterHistoryList.push({
        id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
        item: JSON.parse(JSON.stringify(item)),
        sourceType: 'dup',
        reason: reason,
        timestamp: new Date().toLocaleTimeString('vi-VN')
      });
    });

    // Giữ lại cơ sở đầu tiên HOẶC cơ sở có khiên bảo vệ thụ động tối cao (dù bị trùng vẫn không xóa)
    hotelDataset = hotelDataset.filter(i => !i.isDup || i.isPassiveProtected);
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

      const checkName = document.getElementById('chkDupName').checked;
      const checkPhone = document.getElementById('chkDupPhone').checked;
      const checkEmail = document.getElementById('chkDupEmail').checked;

      const seenNames = new Set();
      const seenPhones = new Set();
      const seenEmails = new Set();

      records.forEach(rec => {
        const name = String((rec.cells && rec.cells[0]) || rec.hotelName || '').trim().toLowerCase();
        const phone = String((rec.cells && rec.cells[2]) || rec.phone || '').replace(/[^\d]/g, '');
        const email = String((rec.cells && rec.cells[1]) || rec.email || '').trim().toLowerCase();

        let isDup = false;
        if (checkName && name && seenNames.has(name)) isDup = true;
        if (checkPhone && phone && phone.length >= 8 && seenPhones.has(phone)) isDup = true;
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
          if (phone && phone.length >= 8) seenPhones.add(phone);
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
    };
    return;
  }

  closeDupDeleteModal();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();
  showToast(`Đã xóa thành công ${deletedFileCount} dòng trùng lặp trong tệp! (Cơ sở đầu tiên đã được giữ lại)`, 'success');
}

// ĐƯA DỮ LIỆU VỀ BAN ĐẦU
async function restoreOriginalData() {
  if (!originalDatasetSnapshot && !originalDbSnapshot) {
    showToast('Dữ liệu đang ở trạng thái ban đầu, chưa có dữ liệu nào bị xóa!', 'info');
    return;
  }

  const msg = 'Bạn có chắc chắn muốn đưa toàn bộ dữ liệu về trạng thái ban đầu?\n\n* Toàn bộ các dòng đã bị xóa trước đó sẽ được khôi phục nguyên vẹn.';
  if (!confirm(msg)) return;

  // Khôi phục tệp dữ liệu
  if (originalDatasetSnapshot) {
    hotelDataset = JSON.parse(JSON.stringify(originalDatasetSnapshot));
  }

  // Khôi phục Kho DB nếu có bản sao
  if (originalDbSnapshot && dbInstance) {
    const tx = dbInstance.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    originalDbSnapshot.forEach(item => {
      store.add(item);
    });
    tx.oncomplete = () => {
      updateDbBadge();
      loadDbRecordsList();
    };
  }

  // Đặt lại các cờ trạng thái trùng
  dupCheckPerformed = false;
  dupStats = { total: 0, name: 0, phone: 0, email: 0 };
  hotelDataset.forEach((i, idx) => {
    i.originalStt = idx + 1;
    i.isDup = false;
    i.isDupFirst = false;
    i.dupNameFirstStt = null;
    i.dupPhoneFirstStt = null;
    i.dupEmailFirstStt = null;
    i.hasDupNameFollowers = false;
    i.hasDupPhoneFollowers = false;
    i.hasDupEmailFollowers = false;
  });

  evaluatePassiveProtectionOnDataset();
  updateGeneralStats();
  evaluateSmartFiltersOnDataset();
  populateDropdownFilters();
  setFilter('all');
  applyFilters();
  updateDupUIStats();

  const btn = document.getElementById('btnToggleDupFilter');
  if (btn) btn.textContent = '👁️ Chỉ xem các dòng trùng';

  showToast('Đã khôi phục toàn bộ dữ liệu về trạng thái ban đầu thành công!', 'success');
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

