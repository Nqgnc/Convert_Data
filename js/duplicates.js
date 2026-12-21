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
let dupCriteriaMode = 1; // 1 | 2 | 3

function toggleDupCriteriaModeDropdown(e) {
  if (e) e.stopPropagation();
  const dropdown = document.getElementById('dupCriteriaModeDropdown');
  if (!dropdown) return;
  const isShown = dropdown.style.display === 'flex' || dropdown.style.display === 'block';
  dropdown.style.display = isShown ? 'none' : 'flex';
}

function closeDupCriteriaModeDropdown() {
  const dropdown = document.getElementById('dupCriteriaModeDropdown');
  if (dropdown) dropdown.style.display = 'none';
}

// Đóng dropdown tiêu chí lọc khi click ra ngoài
document.addEventListener('click', function(e) {
  const wrapper = document.getElementById('dupCriteriaModeWrapper');
  if (wrapper && !wrapper.contains(e.target)) {
    closeDupCriteriaModeDropdown();
  }
});

function setDupCriteriaMode(mode, triggerToast = true) {
  dupCriteriaMode = mode;
  closeDupCriteriaModeDropdown();

  // Cập nhật giao diện dropdown items
  [1, 2, 3].forEach(m => {
    const opt = document.getElementById(`optDupMode${m}`);
    if (opt) opt.classList.toggle('active', m === mode);
  });

  const labelElem = document.getElementById('labelDupCriteriaMode');
  if (labelElem) {
    labelElem.textContent = `⚙️ Tiêu chí lọc: ${mode} điều kiện`;
  }

  // Tùy chỉnh checkbox tương ứng theo chế độ
  const chkName = document.getElementById('chkDupName');
  const chkPhone = document.getElementById('chkDupPhone');
  const chkThird = document.getElementById('chkDupEmail');

  if (mode === 1) {
    // 1 điều kiện: nếu đang chọn nhiều hơn 1 thì giữ lại cái đầu tiên
    const selected = [];
    if (chkName && chkName.checked) selected.push('name');
    if (chkPhone && chkPhone.checked) selected.push('phone');
    if (chkThird && chkThird.checked) selected.push('third');

    if (selected.length === 0) {
      if (chkName) chkName.checked = true;
      if (chkPhone) chkPhone.checked = false;
      if (chkThird) chkThird.checked = false;
    } else if (selected.length > 1) {
      const keep = selected[0];
      if (chkName) chkName.checked = (keep === 'name');
      if (chkPhone) chkPhone.checked = (keep === 'phone');
      if (chkThird) chkThird.checked = (keep === 'third');
    }
  } else if (mode === 2) {
    // 2 điều kiện: nếu đang chọn khác 2 thì mặc định chọn Tên + SĐT
    const selected = [];
    if (chkName && chkName.checked) selected.push('name');
    if (chkPhone && chkPhone.checked) selected.push('phone');
    if (chkThird && chkThird.checked) selected.push('third');

    if (selected.length !== 2) {
      if (chkName) chkName.checked = true;
      if (chkPhone) chkPhone.checked = true;
      if (chkThird) chkThird.checked = false;
    }
  } else if (mode === 3) {
    // 3 điều kiện: chọn toàn bộ cả 3
    if (chkName) chkName.checked = true;
    if (chkPhone) chkPhone.checked = true;
    if (chkThird) chkThird.checked = true;
  }

  // Cập nhật class active cho checkbox cards
  ['chkDupName', 'chkDupPhone', 'chkDupEmail'].forEach(id => {
    const chk = document.getElementById(id);
    if (!chk) return;
    const card = chk.closest('.dup-checkbox-card');
    if (card) {
      card.classList.toggle('active', chk.checked);
    }
  });

  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  updateDupCriteriaUI(isRes);

  if (triggerToast) {
    const thirdLabel = isRes ? 'Địa chỉ' : 'Email';
    if (mode === 1) {
      showToast('Đã chọn chế độ Lọc 1 điều kiện (Chỉ chọn 1 tiêu chí duy nhất)', 'info');
    } else if (mode === 2) {
      showToast(`Đã chọn chế độ Lọc 2 điều kiện (Khớp đồng thời cả 2 tiêu chí đã chọn)`, 'info');
    } else if (mode === 3) {
      showToast(`Đã chọn chế độ Lọc 3 điều kiện (Khớp toàn bộ Tên + SĐT + ${thirdLabel})`, 'info');
    }
  }

  if (dupCheckPerformed) {
    const statusElem = document.getElementById('dupCheckStatus');
    if (statusElem) statusElem.textContent = 'Đã đổi tiêu chí (Bấm "Kiểm tra trong tệp" hoặc "Kiểm tra trong DB" để áp dụng lại)';
  }
}

function updateDupCriteriaUI(isRestaurant) {
  const isRes = (isRestaurant !== undefined) 
    ? !!isRestaurant 
    : (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');

  const titleText = document.getElementById('dupCriteriaTitleText');
  const nameTitle = document.getElementById('labelDupNameTitle');
  const emailTitle = document.getElementById('labelDupEmailTitle');
  const emailDesc = document.getElementById('labelDupEmailDesc');
  const emailNumElem = document.getElementById('statDupEmailNum');

  const thirdName = isRes ? 'Địa chỉ' : 'Email';

  if (titleText) {
    if (dupCriteriaMode === 1) {
      titleText.textContent = `Chọn tiêu chí kiểm tra trùng lặp (Chế độ 1 điều kiện: Chỉ chọn duy nhất 1 tiêu chí: Tên HOẶC Phone HOẶC ${thirdName}):`;
    } else if (dupCriteriaMode === 2) {
      titleText.textContent = `Chọn tiêu chí kiểm tra trùng lặp (Chế độ 2 điều kiện: Chọn đồng thời 2 tiêu chí, dữ liệu trùng khi khớp CẢ 2 cùng lúc):`;
    } else {
      titleText.textContent = `Chọn tiêu chí kiểm tra trùng lặp (Chế độ 3 điều kiện: Dữ liệu chỉ trùng khi khớp CẢ 3: Tên + Phone + ${thirdName}):`;
    }
  }

  const labelElem = document.getElementById('labelDupCriteriaMode');
  if (labelElem) {
    labelElem.textContent = `⚙️ Tiêu chí lọc: ${dupCriteriaMode} điều kiện`;
  }

  if (nameTitle) {
    nameTitle.textContent = isRes
      ? '🍽️ Tên nhà cung cấp (Cột Tên nhà hàng)'
      : '🏨 Tên nhà cung cấp (Cột Tên khách sạn)';
  }

  if (emailTitle) {
    emailTitle.textContent = isRes
      ? '📍 Địa chỉ (Cột Address)'
      : '✉️ Email (Cột Email)';
  }

  if (emailDesc) {
    emailDesc.textContent = isRes
      ? 'Đánh dấu số thứ tự [Trùng #STT] của cơ sở gốc đầu tiên sau các địa chỉ trùng lặp hoàn toàn'
      : 'Đánh dấu số thứ tự [Trùng #STT] của cơ sở gốc đầu tiên sau các địa chỉ email trùng lặp';
  }

  if (emailNumElem) {
    const count = isRes ? ((typeof dupStats !== 'undefined' && dupStats.address) || 0) : ((typeof dupStats !== 'undefined' && dupStats.email) || 0);
    emailNumElem.textContent = isRes ? `Địa chỉ: ${count}` : `Email: ${count}`;
  }
}

function onDupCriteriaChange(selectedKey) {
  const map = {
    name: 'chkDupName',
    phone: 'chkDupPhone',
    email: 'chkDupEmail',
    address: 'chkDupEmail',
    third: 'chkDupEmail'
  };
  const targetId = map[selectedKey] || selectedKey;
  const targetChk = targetId ? document.getElementById(targetId) : null;
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const thirdLabel = isRes ? 'Địa chỉ' : 'Email';

  if (dupCriteriaMode === 1) {
    // Chế độ 1 điều kiện: bấm vào đâu thì chọn duy nhất cái đó
    if (targetChk) {
      targetChk.checked = true;
      ['chkDupName', 'chkDupPhone', 'chkDupEmail'].forEach(id => {
        if (id !== targetId) {
          const el = document.getElementById(id);
          if (el) el.checked = false;
        }
      });
    }
  } else if (dupCriteriaMode === 2) {
    // Chế độ 2 điều kiện: luôn duy trì đúng 2 tiêu chí được chọn
    const chkName = document.getElementById('chkDupName');
    const chkPhone = document.getElementById('chkDupPhone');
    const chkThird = document.getElementById('chkDupEmail');

    const currentlyChecked = [];
    if (chkName && chkName.checked) currentlyChecked.push('chkDupName');
    if (chkPhone && chkPhone.checked) currentlyChecked.push('chkDupPhone');
    if (chkThird && chkThird.checked) currentlyChecked.push('chkDupEmail');

    if (currentlyChecked.length > 2) {
      // Vừa tích thêm tiêu chí thứ 3 -> Bỏ chọn tiêu chí cũ không phải targetId
      const otherOld = currentlyChecked.filter(id => id !== targetId);
      if (otherOld.length > 0) {
        const toUncheck = document.getElementById(otherOld[0]);
        if (toUncheck) toUncheck.checked = false;
      }
    } else if (currentlyChecked.length < 2) {
      // Vừa bỏ tích khiến chỉ còn 1 tiêu chí -> Giữ nguyên (không cho bỏ tích)
      if (targetChk) targetChk.checked = true;
      showToast('Chế độ 2 điều kiện yêu cầu chọn đúng 2 tiêu chí đồng thời!', 'info');
    }
  } else if (dupCriteriaMode === 3) {
    // Chế độ 3 điều kiện: bắt buộc chọn cả 3
    if (targetChk && !targetChk.checked) {
      targetChk.checked = true;
      showToast(`Chế độ 3 điều kiện yêu cầu chọn đồng thời cả 3 tiêu chí: Tên, SĐT và ${thirdLabel}!`, 'info');
    }
  }

  // Cập nhật giao diện card active
  ['chkDupName', 'chkDupPhone', 'chkDupEmail'].forEach(id => {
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
async function runDuplicateCheckFile() {
  if (hotelDataset.length === 0) {
    showToast('Chưa có dữ liệu để kiểm tra trùng lặp! Vui lòng nạp tệp trước.', 'warning');
    return;
  }

  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const checkName = document.getElementById('chkDupName').checked;
  const checkPhone = document.getElementById('chkDupPhone').checked;
  const checkThird = document.getElementById('chkDupEmail').checked;

  const thirdLabel = isRestaurant ? 'Địa chỉ' : 'Email';

  if (!checkName && !checkPhone && !checkThird) {
    showToast(`Vui lòng tích chọn ít nhất 1 tiêu chí (Tên, Phone hoặc ${thirdLabel}) để kiểm tra!`, 'warning');
    return;
  }

  dupCheckMode = 'file';
  if (typeof switchActiveWarningType === 'function') switchActiveWarningType('dup');

  const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
  const targetSet = new Set(targetItems);

  let dupNameCount = 0;
  let dupPhoneCount = 0;
  let dupEmailCount = 0;
  let dupAddressCount = 0;
  let totalDupRows = 0;

  await ProcessingOverlay.runTask(
    'Đang kiểm tra trùng lặp trong tệp',
    `Chuẩn bị kiểm tra ${targetItems.length.toLocaleString()} dòng...`,
    hotelDataset.length,
    async (overlay) => {
      // 1. Reset all duplicate flags
      await overlay.runChunked(hotelDataset, {
        stagePrefix: 'Đang làm mới trạng thái trùng lặp',
        processItem: (item, idx) => {
          if (!item.originalStt) item.originalStt = idx + 1;
          item.isDup = false;
          item.isDupFirst = false;
          item.isDupDb = false;
          item.dupRootStt = null;
          item.dupNameFirstStt = null;
          item.dupPhoneFirstStt = null;
          item.dupEmailFirstStt = null;
          item.dupAddressFirstStt = null;
          item.hasDupNameFollowers = false;
          item.hasDupPhoneFollowers = false;
          item.hasDupEmailFollowers = false;
          item.hasDupAddressFollowers = false;
          item.dupDbName = false;
          item.dupDbPhone = false;
          item.dupDbEmail = false;
          item.dupDbAddress = false;
          item.dupCriteriaReason = null;
          item.dupMatchKey = null;
        }
      });

      overlay.update({ percent: 35, processed: 0, total: targetItems.length, stage: 'Đang lập chỉ mục và đối chiếu trùng lặp...' });
      await overlay.yieldToMain();

  if (dupCriteriaMode === 1) {
    // ----------------------------------------------------
    // CHẾ ĐỘ 1 ĐIỀU KIỆN (Chỉ chọn 1 tiêu chí duy nhất)
    // ----------------------------------------------------
    const nameMap = new Map();
    const phoneMap = new Map();
    const emailMap = new Map();

    // Đối với Địa chỉ ở tab Nhà hàng: gom nhóm trùng lặp >= 90% (hiểu ngầm) kèm chốt an toàn số nhà
    const addrEntryByIdx = (checkThird && isRestaurant && typeof buildAddressDuplicateGroups90 === 'function')
      ? buildAddressDuplicateGroups90(targetItems)
      : new Map();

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

      if (checkThird && !isRestaurant && email && email.includes('@')) {
        if (!emailMap.has(email)) {
          emailMap.set(email, { firstStt: stt, firstIdx: idx, count: 1, indices: [idx] });
        } else {
          const entry = emailMap.get(email);
          entry.count++;
          entry.indices.push(idx);
        }
      }
    });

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
            item.dupRootStt = item.originalStt || (idx + 1);
          } else {
            item.dupNameFirstStt = entry.firstStt;
            item.dupRootStt = entry.firstStt;
            item.dupCriteriaReason = 'Trùng tên';
            item.dupMatchKey = 'name:' + name;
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
            item.dupRootStt = item.originalStt || (idx + 1);
          } else {
            item.dupPhoneFirstStt = entry.firstStt;
            item.dupRootStt = entry.firstStt;
            item.dupCriteriaReason = 'Trùng SĐT';
            item.dupMatchKey = 'phone:' + phone;
            isRowDup = true;
            dupPhoneCount++;
          }
        }
      }

      // Check Email (Khách sạn)
      if (checkThird && !isRestaurant && email && emailMap.has(email)) {
        const entry = emailMap.get(email);
        if (entry.count > 1) {
          if (idx === entry.firstIdx) {
            item.isDupFirst = true;
            item.hasDupEmailFollowers = true;
            item.dupRootStt = item.originalStt || (idx + 1);
          } else {
            item.dupEmailFirstStt = entry.firstStt;
            item.dupRootStt = entry.firstStt;
            item.dupCriteriaReason = 'Trùng Email';
            item.dupMatchKey = 'email:' + email;
            isRowDup = true;
            dupEmailCount++;
          }
        }
      }

      // Check Địa chỉ (Nhà hàng — độ tương đồng >= 90% kèm chốt an toàn số nhà)
      if (checkThird && isRestaurant && addrEntryByIdx.has(idx)) {
        const entry = addrEntryByIdx.get(idx);
        if (entry.count > 1) {
          if (idx === entry.firstIdx) {
            item.isDupFirst = true;
            item.hasDupAddressFollowers = true;
            item.dupRootStt = item.originalStt || (idx + 1);
          } else {
            item.dupAddressFirstStt = entry.firstStt;
            item.dupRootStt = entry.firstStt;
            item.dupCriteriaReason = 'Trùng địa chỉ';
            item.dupMatchKey = entry.matchKey;
            isRowDup = true;
            dupAddressCount++;
          }
        }
      }

      item.isDup = isRowDup;
      if (isRowDup) totalDupRows++;
    });

  } else {
    // ----------------------------------------------------
    // CHẾ ĐỘ NHIỀU ĐIỀU KIỆN (Lọc 2 điều kiện HOẶC 3 điều kiện)
    // ----------------------------------------------------
    // Xác định tên lý do tổng hợp chuẩn
    let compositeReason = '';
    if (dupCriteriaMode === 2) {
      if (checkPhone && checkThird) {
        compositeReason = isRestaurant ? 'Trùng số điện thoại, địa chỉ' : 'Trùng số điện thoại, email';
      } else if (checkName && checkPhone) {
        compositeReason = 'Trùng tên nhà cung cấp, số điện thoại';
      } else if (checkName && checkThird) {
        compositeReason = isRestaurant ? 'Trùng tên nhà cung cấp, địa chỉ' : 'Trùng tên nhà cung cấp, email';
      }
    } else if (dupCriteriaMode === 3) {
      compositeReason = isRestaurant 
        ? 'Trùng tên nhà cung cấp, số điện thoại, địa chỉ' 
        : 'Trùng tên nhà cung cấp, số điện thoại, email';
    }

    const compMap = new Map();
    const useFuzzyAddressInComposite = (checkThird && isRestaurant && typeof buildAddressDuplicateGroups90 === 'function');

    if (useFuzzyAddressInComposite) {
      // Gom nhóm theo khóa cơ sở (Tên / SĐT) trước, sau đó gom nhóm địa chỉ >= 90% trong từng bucket
      const baseBuckets = new Map();

      targetItems.forEach((item, idx) => {
        const name = String(item.cells[0] || '').trim().toLowerCase();
        const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
        const addr = String(item.cells[24] || item.address || '').trim();

        const isNameValid = !checkName || !!name;
        const isPhoneValid = !checkPhone || (!!phone && phone.length >= 4);
        const isAddrValid = !!addr && addr !== '-';

        if (isNameValid && isPhoneValid && isAddrValid) {
          const parts = [];
          if (checkName) parts.push('n:' + name);
          if (checkPhone) parts.push('p:' + phone);
          const baseKey = parts.join('|||');

          if (!baseBuckets.has(baseKey)) {
            baseBuckets.set(baseKey, []);
          }
          baseBuckets.get(baseKey).push({ item, idx });
        }
      });

      const compEntryByIdx = new Map();
      baseBuckets.forEach((bucketList, baseKey) => {
        if (bucketList.length < 2) return;
        const subItems = bucketList.map(x => x.item);
        const subGroups = buildAddressDuplicateGroups90(subItems);

        subGroups.forEach((entry, subIdx) => {
          if (entry.count > 1) {
            const origIdx = bucketList[subIdx].idx;
            const origFirstIdx = bucketList[entry.firstIdx].idx;
            compEntryByIdx.set(origIdx, {
              firstStt: entry.firstStt,
              firstIdx: origFirstIdx,
              count: entry.count,
              matchKey: `${baseKey}|||${entry.matchKey}`
            });
          }
        });
      });

      targetItems.forEach((item, idx) => {
        if (compEntryByIdx.has(idx)) {
          const entry = compEntryByIdx.get(idx);
          if (idx === entry.firstIdx) {
            item.isDupFirst = true;
            item.hasDupNameFollowers = checkName;
            item.hasDupPhoneFollowers = checkPhone;
            item.hasDupAddressFollowers = true;
            item.dupRootStt = item.originalStt || (idx + 1);
          } else {
            item.isDup = true;
            item.dupRootStt = entry.firstStt;
            if (checkName) item.dupNameFirstStt = entry.firstStt;
            if (checkPhone) item.dupPhoneFirstStt = entry.firstStt;
            item.dupAddressFirstStt = entry.firstStt;
            item.dupCriteriaReason = compositeReason;
            item.dupMatchKey = entry.matchKey;
            totalDupRows++;
            if (checkName) dupNameCount++;
            if (checkPhone) dupPhoneCount++;
            dupAddressCount++;
          }
        }
      });
    } else {
      targetItems.forEach((item, idx) => {
        const stt = item.originalStt || (idx + 1);
        const name = String(item.cells[0] || '').trim().toLowerCase();
        const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
        const email = String(item.cells[1] || '').trim().toLowerCase();
        const addr = String(item.cells[24] || item.address || '').trim().toLowerCase().replace(/\s+/g, ' ');

        // Kiểm tra tính hợp lệ của từng tiêu chí được chọn
        const isNameValid = !checkName || !!name;
        const isPhoneValid = !checkPhone || (!!phone && phone.length >= 4);
        const isThirdValid = !checkThird || (isRestaurant ? (!!addr && addr !== '-') : (!!email && email.includes('@')));

        // CHỈ xem xét khi CẢ TẤT CẢ các tiêu chí được chọn đều có dữ liệu hợp lệ
        if (isNameValid && isPhoneValid && isThirdValid) {
          const parts = [];
          if (checkName) parts.push('n:' + name);
          if (checkPhone) parts.push('p:' + phone);
          if (checkThird) parts.push(isRestaurant ? ('a:' + addr) : ('e:' + email));

          const compKey = parts.join('|||');
          if (!compMap.has(compKey)) {
            compMap.set(compKey, { firstStt: stt, firstIdx: idx, count: 1, indices: [idx] });
          } else {
            const entry = compMap.get(compKey);
            entry.count++;
            entry.indices.push(idx);
          }
        }
      });

      targetItems.forEach((item, idx) => {
        const name = String(item.cells[0] || '').trim().toLowerCase();
        const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
        const email = String(item.cells[1] || '').trim().toLowerCase();
        const addr = String(item.cells[24] || item.address || '').trim().toLowerCase().replace(/\s+/g, ' ');

        const isNameValid = !checkName || !!name;
        const isPhoneValid = !checkPhone || (!!phone && phone.length >= 4);
        const isThirdValid = !checkThird || (isRestaurant ? (!!addr && addr !== '-') : (!!email && email.includes('@')));

        if (isNameValid && isPhoneValid && isThirdValid) {
          const parts = [];
          if (checkName) parts.push('n:' + name);
          if (checkPhone) parts.push('p:' + phone);
          if (checkThird) parts.push(isRestaurant ? ('a:' + addr) : ('e:' + email));
          const compKey = parts.join('|||');

          if (compMap.has(compKey)) {
            const entry = compMap.get(compKey);
            if (entry.count > 1) {
              if (idx === entry.firstIdx) {
                item.isDupFirst = true;
                item.hasDupNameFollowers = checkName;
                item.hasDupPhoneFollowers = checkPhone;
                item.hasDupEmailFollowers = (checkThird && !isRestaurant);
                item.hasDupAddressFollowers = (checkThird && isRestaurant);
                item.dupRootStt = item.originalStt || (idx + 1);
              } else {
                item.isDup = true;
                item.dupRootStt = entry.firstStt;
                if (checkName) item.dupNameFirstStt = entry.firstStt;
                if (checkPhone) item.dupPhoneFirstStt = entry.firstStt;
                if (checkThird && !isRestaurant) item.dupEmailFirstStt = entry.firstStt;
                if (checkThird && isRestaurant) item.dupAddressFirstStt = entry.firstStt;
                item.dupCriteriaReason = compositeReason;
                item.dupMatchKey = compKey;
                totalDupRows++;
                if (checkName) dupNameCount++;
                if (checkPhone) dupPhoneCount++;
                if (checkThird && isRestaurant) dupAddressCount++;
                if (checkThird && !isRestaurant) dupEmailCount++;
              }
            }
          }
        }
      });
    }
  }

      overlay.update({ percent: 100, processed: targetItems.length, total: targetItems.length, stage: 'Đang cập nhật bảng kết quả...' });
      await overlay.yieldToMain();
    }
  );

  dupCheckPerformed = true;
  dupStats = {
    total: totalDupRows,
    name: dupNameCount,
    phone: dupPhoneCount,
    email: dupEmailCount,
    address: dupAddressCount,
    mode: 'file'
  };

  updateGeneralStats();
  updateDupUIStats();

  const thirdCount = isRestaurant ? dupAddressCount : dupEmailCount;
  if (totalDupRows > 0) {
    setFilter('duplicate');
    const modeDesc = dupCriteriaMode === 1 ? '1 điều kiện' : (dupCriteriaMode === 2 ? '2 điều kiện' : '3 điều kiện');
    showToast(`Đã phát hiện ${totalDupRows} dòng trùng lặp trong tệp theo chế độ Lọc ${modeDesc}!`, 'warning');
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

  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const checkName = document.getElementById('chkDupName').checked;
  const checkPhone = document.getElementById('chkDupPhone').checked;
  const checkThird = document.getElementById('chkDupEmail').checked;
  const thirdLabel = isRestaurant ? 'Địa chỉ' : 'Email';

  if (!checkName && !checkPhone && !checkThird) {
    showToast(`Vui lòng tích chọn ít nhất 1 tiêu chí (Tên, Phone hoặc ${thirdLabel}) để kiểm tra!`, 'warning');
    return;
  }

  if (typeof switchActiveWarningType === 'function') switchActiveWarningType('dup');

  ProcessingOverlay.show(
    'Đang kiểm tra trùng lặp với Kho DB',
    'Đang tải dữ liệu từ IndexedDB...',
    hotelDataset.length
  );

  const tx = dbInstance.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);
  const getAllReq = store.getAll();

  getAllReq.onsuccess = async () => {
    try {
      const dbRecords = getAllReq.result || [];
      if (dbRecords.length === 0) {
        ProcessingOverlay.hide();
        showToast('Kho dữ liệu IndexedDB đang trống, không thể tương tác!', 'warning');
        if (typeof updateDbCheckButtonState === 'function') updateDbCheckButtonState(0);
        return;
      }

      ProcessingOverlay.update({
        percent: 25,
        processed: 0,
        total: hotelDataset.length,
        stage: `Đã nạp ${dbRecords.length.toLocaleString()} bản ghi DB. Đang đối chiếu...`
      });
      await ProcessingOverlay.yieldToMain();

      dupCheckMode = 'db';

    // 1. Reset all duplicate flags (Không đánh dấu theo gốc)
    hotelDataset.forEach((item, idx) => {
      if (!item.originalStt) item.originalStt = idx + 1;
      item.isDup = false;
      item.isDupFirst = false; // Không đánh dấu gốc theo yêu cầu
      item.isDupDb = false;
      item.dupRootStt = null;
      item.dupNameFirstStt = null;
      item.dupPhoneFirstStt = null;
      item.dupEmailFirstStt = null;
      item.dupAddressFirstStt = null;
      item.hasDupNameFollowers = false;
      item.hasDupPhoneFollowers = false;
      item.hasDupEmailFollowers = false;
      item.hasDupAddressFollowers = false;
      item.dupDbName = false;
      item.dupDbPhone = false;
      item.dupDbEmail = false;
      item.dupDbAddress = false;
      item.dupCriteriaReason = null;
      item.dupMatchKey = null;
    });

    const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
    const targetSet = new Set(targetItems);

    let dupNameCount = 0;
    let dupPhoneCount = 0;
    let dupEmailCount = 0;
    let dupAddressCount = 0;
    let totalDupRows = 0;

    if (dupCriteriaMode === 1) {
      // 2. Build Set tra cứu từ các bản ghi kho DB (1 điều kiện)
      const dbNameSet = new Set();
      const dbPhoneSet = new Set();
      const dbEmailSet = new Set();
      const dbAddressSet = new Set();

      dbRecords.forEach(rec => {
        const name = String((rec.cells && rec.cells[0]) || rec.hotelName || '').trim().toLowerCase();
        const phone = String((rec.cells && rec.cells[2]) || rec.phone || '').replace(/[^\d]/g, '');
        const email = String((rec.cells && rec.cells[1]) || rec.email || '').trim().toLowerCase();
        const addr = String((rec.cells && rec.cells[24]) || rec.address || '').trim().toLowerCase().replace(/\s+/g, ' ');

        if (name) dbNameSet.add(name);
        if (phone && phone.length >= 4) dbPhoneSet.add(phone);
        if (email && email.includes('@')) dbEmailSet.add(email);
        if (addr && addr !== '-') dbAddressSet.add(addr);
      });

      // 3. So khớp tệp hiện tại với kho DB (1 điều kiện)
      targetItems.forEach(item => {
        const name = String(item.cells[0] || '').trim().toLowerCase();
        const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
        const email = String(item.cells[1] || '').trim().toLowerCase();
        const addr = String(item.cells[24] || item.address || '').trim().toLowerCase().replace(/\s+/g, ' ');

        let isRowDup = false;

        // So Tên với kho DB
        if (checkName && name && dbNameSet.has(name)) {
          item.dupDbName = true;
          item.dupCriteriaReason = 'Trùng tên (DB)';
          isRowDup = true;
          dupNameCount++;
        }

        // So Phone với kho DB
        if (checkPhone && phone && phone.length >= 4 && dbPhoneSet.has(phone)) {
          item.dupDbPhone = true;
          item.dupCriteriaReason = 'Trùng SĐT (DB)';
          isRowDup = true;
          dupPhoneCount++;
        }

        // So Email với kho DB (Khách sạn)
        if (checkThird && !isRestaurant && email && email.includes('@') && dbEmailSet.has(email)) {
          item.dupDbEmail = true;
          item.dupCriteriaReason = 'Trùng Email (DB)';
          isRowDup = true;
          dupEmailCount++;
        }

        // So Địa chỉ với kho DB (Nhà hàng)
        if (checkThird && isRestaurant && addr && addr !== '-' && dbAddressSet.has(addr)) {
          item.dupDbAddress = true;
          item.dupCriteriaReason = 'Trùng địa chỉ (DB)';
          isRowDup = true;
          dupAddressCount++;
        }

        if (isRowDup) {
          item.isDup = true;
          item.isDupDb = true;
          totalDupRows++;
        }
      });

    } else {
      // ----------------------------------------------------
      // CHẾ ĐỘ NHIỀU ĐIỀU KIỆN VỚI KHO DB (2 hoặc 3 điều kiện)
      // ----------------------------------------------------
      let compositeReason = '';
      if (dupCriteriaMode === 2) {
        if (checkPhone && checkThird) {
          compositeReason = isRestaurant ? 'Trùng số điện thoại, địa chỉ (DB)' : 'Trùng số điện thoại, email (DB)';
        } else if (checkName && checkPhone) {
          compositeReason = 'Trùng tên nhà cung cấp, số điện thoại (DB)';
        } else if (checkName && checkThird) {
          compositeReason = isRestaurant ? 'Trùng tên nhà cung cấp, địa chỉ (DB)' : 'Trùng tên nhà cung cấp, email (DB)';
        }
      } else if (dupCriteriaMode === 3) {
        compositeReason = isRestaurant 
          ? 'Trùng tên nhà cung cấp, số điện thoại, địa chỉ (DB)' 
          : 'Trùng tên nhà cung cấp, số điện thoại, email (DB)';
      }

      const dbCompSet = new Set();
      dbRecords.forEach(rec => {
        const name = String((rec.cells && rec.cells[0]) || rec.hotelName || '').trim().toLowerCase();
        const phone = String((rec.cells && rec.cells[2]) || rec.phone || '').replace(/[^\d]/g, '');
        const email = String((rec.cells && rec.cells[1]) || rec.email || '').trim().toLowerCase();
        const addr = String((rec.cells && rec.cells[24]) || rec.address || '').trim().toLowerCase().replace(/\s+/g, ' ');

        const isNameValid = !checkName || !!name;
        const isPhoneValid = !checkPhone || (!!phone && phone.length >= 4);
        const isThirdValid = !checkThird || (isRestaurant ? (!!addr && addr !== '-') : (!!email && email.includes('@')));

        if (isNameValid && isPhoneValid && isThirdValid) {
          const parts = [];
          if (checkName) parts.push('n:' + name);
          if (checkPhone) parts.push('p:' + phone);
          if (checkThird) parts.push(isRestaurant ? ('a:' + addr) : ('e:' + email));
          dbCompSet.add(parts.join('|||'));
        }
      });

      targetItems.forEach(item => {
        const name = String(item.cells[0] || '').trim().toLowerCase();
        const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
        const email = String(item.cells[1] || '').trim().toLowerCase();
        const addr = String(item.cells[24] || item.address || '').trim().toLowerCase().replace(/\s+/g, ' ');

        const isNameValid = !checkName || !!name;
        const isPhoneValid = !checkPhone || (!!phone && phone.length >= 4);
        const isThirdValid = !checkThird || (isRestaurant ? (!!addr && addr !== '-') : (!!email && email.includes('@')));

        if (isNameValid && isPhoneValid && isThirdValid) {
          const parts = [];
          if (checkName) parts.push('n:' + name);
          if (checkPhone) parts.push('p:' + phone);
          if (checkThird) parts.push(isRestaurant ? ('a:' + addr) : ('e:' + email));
          const compKey = parts.join('|||');

          if (dbCompSet.has(compKey)) {
            item.isDup = true;
            item.isDupDb = true;
            if (checkName) item.dupDbName = true;
            if (checkPhone) item.dupDbPhone = true;
            if (checkThird && !isRestaurant) item.dupDbEmail = true;
            if (checkThird && isRestaurant) item.dupDbAddress = true;
            item.dupCriteriaReason = compositeReason;
            item.dupMatchKey = compKey;
            totalDupRows++;
            if (checkName) dupNameCount++;
            if (checkPhone) dupPhoneCount++;
            if (checkThird && isRestaurant) dupAddressCount++;
            if (checkThird && !isRestaurant) dupEmailCount++;
          }
        }
      });
    }

    dupCheckPerformed = true;
    dupStats = {
      total: totalDupRows,
      name: dupNameCount,
      phone: dupPhoneCount,
      email: dupEmailCount,
      address: dupAddressCount,
      mode: 'db'
    };

    ProcessingOverlay.update({
      percent: 100,
      processed: hotelDataset.length,
      total: hotelDataset.length,
      stage: 'Đang cập nhật giao diện kết quả...'
    });
    await ProcessingOverlay.yieldToMain();
    ProcessingOverlay.hide();

    updateGeneralStats();
    updateDupUIStats();

    const thirdCount = isRestaurant ? dupAddressCount : dupEmailCount;
    if (totalDupRows > 0) {
      setFilter('duplicate');
      showToast(`Đã phát hiện ${totalDupRows} dòng trùng lặp với kho DB! (Tên: ${dupNameCount}, Phone: ${dupPhoneCount}, ${thirdLabel}: ${thirdCount})`, 'warning');
    } else {
      applyFilters();
      showToast(`Tuyệt vời! Không có dòng nào trong tệp bị trùng với ${dbRecords.length} cơ sở trong kho DB.`, 'success');
    }
    } catch (err) {
      ProcessingOverlay.hide();
      showToast('Lỗi khi đối chiếu kho IndexedDB: ' + err.message, 'error');
    }
  };

  getAllReq.onerror = (e) => {
    ProcessingOverlay.hide();
    showToast('Lỗi khi truy xuất dữ liệu kho IndexedDB: ' + e.target.error, 'error');
  };
}

function updateDupUIStats() {
  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  updateDupCriteriaUI(isRestaurant);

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
    if (emailNumElem) emailNumElem.textContent = isRestaurant ? 'Địa chỉ: 0' : 'Email: 0';
    return;
  }

  const modeLabel = dupStats.mode === 'db' ? ' (với kho DB)' : ' (trong tệp)';
  if (statusElem) {
    statusElem.textContent = dupStats.total > 0
      ? `Đã phát hiện ${dupStats.total} dòng trùng lặp${modeLabel}`
      : `Không phát hiện trùng lặp${modeLabel}`;
  }
  if (totalNumElem) totalNumElem.textContent = dupStats.total.toLocaleString();
  if (nameNumElem) nameNumElem.textContent = `Tên: ${dupStats.name || 0}`;
  if (phoneNumElem) phoneNumElem.textContent = `Phone: ${dupStats.phone || 0}`;
  if (emailNumElem) {
    const count = isRestaurant ? (dupStats.address || 0) : (dupStats.email || 0);
    emailNumElem.textContent = isRestaurant ? `Địa chỉ: ${count}` : `Email: ${count}`;
  }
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
  dupStats = { total: 0, name: 0, phone: 0, email: 0, address: 0, mode: 'file' };
  if (typeof switchActiveWarningType === 'function') switchActiveWarningType('none');
  hotelDataset.forEach(i => {
    i.isDup = false;
    i.isDupFirst = false;
    i.isDupDb = false;
    i.dupRootStt = null;
    i.dupNameFirstStt = null;
    i.dupPhoneFirstStt = null;
    i.dupEmailFirstStt = null;
    i.dupAddressFirstStt = null;
    i.hasDupNameFollowers = false;
    i.hasDupPhoneFollowers = false;
    i.hasDupEmailFollowers = false;
    i.hasDupAddressFollowers = false;
    i.dupDbName = false;
    i.dupDbPhone = false;
    i.dupDbEmail = false;
    i.dupDbAddress = false;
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

// LẤY ĐỊA CHỈ NGUYÊN BẢN ĐỂ ĐO ĐỘ TƯƠNG ĐỒNG VÀ PHÂN NHÁNH CHI NHÁNH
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
  return raw.replace(/\s+/g, ' ').trim();
}

// CHUẨN HÓA ĐỊA CHỈ ĐỂ ĐO ĐỘ TƯƠNG ĐỒNG (BỎ DẤU, CHUẨN HÓA VIẾT TẮT, XÓA DẤU CÂU)
function normalizeAddressForMatching(str) {
  if (!str) return '';
  const stripTones = (typeof removeVietnameseTones === 'function')
    ? removeVietnameseTones
    : (s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim());
  let s = stripTones(str);

  // Chuẩn hóa các viết tắt & định dạng thường gặp
  s = s.replace(/\bvietnam\b/g, 'viet nam');
  s = s.replace(/\b(tp\.?\s*hcm|tphcm|tp\s*ho\s*chi\s*minh)\b/g, 'ho chi minh');
  s = s.replace(/\b(tp\.?\s*hn|tphn)\b/g, 'ha noi');
  s = s.replace(/\bq\.?\s*(\d+)\b/g, (m, g1) => 'quan ' + g1);
  s = s.replace(/\bp\.?\s*(\d+)\b/g, (m, g1) => 'phuong ' + g1);
  s = s.replace(/\bng\.\s*/g, 'ngo ');
  s = s.replace(/\bstr\b|\bstreet\b/g, '');

  // Xóa dấu câu, ký tự đặc biệt
  s = s.replace(/[,\.\-\_\/\(\)\:\#]/g, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

// TÍNH ĐỘ TƯƠNG ĐỒNG GIỮA 2 ĐỊA CHỈ (KẾT HỢP TOKEN DICE, CHARACTER BIGRAM DICE VÀ SUBSTRING OVERLAP)
function getAddressSimilarity(addr1, addr2) {
  const s1 = normalizeAddressForMatching(addr1);
  const s2 = normalizeAddressForMatching(addr2);

  if (!s1 || !s2) return 0;
  if (s1 === s2) return 1.0;

  const t1 = s1.split(' ').filter(Boolean);
  const t2 = s2.split(' ').filter(Boolean);

  const set1 = new Set(t1);
  const set2 = new Set(t2);

  let commonTokens = 0;
  set1.forEach(t => {
    if (set2.has(t)) commonTokens++;
  });

  // 1. Token-level Dice
  const tokenDice = (2.0 * commonTokens) / (set1.size + set2.size);

  // 2. Token Overlap (xét địa chỉ con/tên tòa nhà kèm theo)
  const minTokens = Math.min(set1.size, set2.size);
  const maxTokens = Math.max(set1.size, set2.size);
  const overlap = minTokens > 0 ? (commonTokens / minTokens) : 0;

  // 3. Character Bigram Dice (đo tương đồng chuỗi ký tự)
  const getBigrams = str => {
    const bg = new Map();
    for (let i = 0; i < str.length - 1; i++) {
      const pair = str.substr(i, 2);
      bg.set(pair, (bg.get(pair) || 0) + 1);
    }
    return bg;
  };
  const bg1 = getBigrams(s1);
  const bg2 = getBigrams(s2);
  let commonBg = 0;
  bg1.forEach((cnt, pair) => {
    if (bg2.has(pair)) commonBg += Math.min(cnt, bg2.get(pair));
  });
  const charDice = (2.0 * commonBg) / ((s1.length - 1) + (s2.length - 1));

  let containmentScore = 0;
  if (overlap >= 0.85 && (minTokens / maxTokens) >= 0.6) {
    containmentScore = overlap * (0.4 + 0.6 * (minTokens / maxTokens));
  }

  const finalScore = Math.max(tokenDice, charDice, containmentScore);
  return Math.min(1.0, finalScore);
}

// KIỂM TRA 2 ĐỊA CHỈ CÓ ĐỘ TƯƠNG ĐỒNG TỪ 80% TRỞ LÊN KHÔNG
function areAddressesSimilar(addr1, addr2, threshold = 0.80) {
  const norm1 = normalizeAddressForMatching(addr1);
  const norm2 = normalizeAddressForMatching(addr2);
  if (!norm1 || !norm2) return false;
  if (norm1 === norm2) return true;
  return getAddressSimilarity(addr1, addr2) >= threshold;
}

// ========================================================
// BỘ NHẬN DIỆN TRÙNG LẶP ĐỊA CHỈ >= 90% (CHUẨN HÓA 2 LỚP + CHỐT AN TOÀN SỐ NHÀ)
// ========================================================
function parseAddressProfileForDup90(rawAddr) {
  const normSpace = normalizeAddressForMatching(rawAddr);
  if (!normSpace) return null;
  const normCompact = normSpace.replace(/\s+/g, '');

  // Trích xuất cụm số nhà ở đầu địa chỉ (bỏ tiền tố "so " hoặc "so nha ")
  const strippedPrefix = normSpace.replace(/^(?:so nha|so)\s+/, '');
  const houseMatch = strippedPrefix.match(/^(\d+[a-z0-9\s]*?)(?=\s+[a-z]{2,}|$)/);
  const houseNumber = houseMatch ? houseMatch[1].replace(/\s+/g, '') : '';

  const tokens = strippedPrefix.split(' ').filter(Boolean);
  const nonNumTokens = houseNumber
    ? strippedPrefix.slice(houseMatch[0].length).trim().split(' ').filter(Boolean)
    : tokens;

  const firstWord = nonNumTokens[0] || '';
  const lastWord = tokens[tokens.length - 1] || '';

  const bucketKeys = [];
  if (houseNumber) {
    if (lastWord) bucketKeys.push(`hn:${houseNumber}|l:${lastWord}`);
    if (firstWord) bucketKeys.push(`hn:${houseNumber}|f:${firstWord}`);
    bucketKeys.push(`hn:${houseNumber}`);
  } else if (firstWord && lastWord) {
    bucketKeys.push(`fw:${firstWord}|lw:${lastWord}`);
  }

  return {
    normSpace,
    normCompact,
    houseNumber,
    bucketKeys
  };
}

function computeLevenshteinSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1.0;
  const lenA = a.length;
  const lenB = b.length;
  const maxLen = Math.max(lenA, lenB);
  if (maxLen === 0) return 1.0;

  // Tỉa nhánh sớm: nếu chênh lệch độ dài > 10% thì không thể đạt >= 90%
  if ((Math.abs(lenA - lenB) / maxLen) > 0.105) return 0;

  let prev = new Array(lenB + 1);
  let curr = new Array(lenB + 1);
  for (let j = 0; j <= lenB; j++) prev[j] = j;

  for (let i = 1; i <= lenA; i++) {
    curr[0] = i;
    const chA = a.charCodeAt(i - 1);
    let minInRow = i;
    for (let j = 1; j <= lenB; j++) {
      const cost = chA === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
      curr[j] = val;
      if (val < minInRow) minInRow = val;
    }
    // Dừng sớm nếu chi phí nhỏ nhất hàng hiện tại đã vượt quá ngưỡng 10%
    if ((minInRow / maxLen) > 0.105) return 0;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return 1.0 - (prev[lenB] / maxLen);
}

function computeCharBigramDice(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1.0;
  if (a.length < 2 || b.length < 2) return 0;

  const bg1 = new Map();
  for (let i = 0; i < a.length - 1; i++) {
    const pair = a.substr(i, 2);
    bg1.set(pair, (bg1.get(pair) || 0) + 1);
  }
  let common = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const pair = b.substr(i, 2);
    const cnt = bg1.get(pair);
    if (cnt && cnt > 0) {
      common++;
      bg1.set(pair, cnt - 1);
    }
  }
  return (2.0 * common) / ((a.length - 1) + (b.length - 1));
}

function getStrictAddressDupSimilarity(prof1, prof2) {
  if (!prof1 || !prof2) return 0;
  if (prof1.normCompact === prof2.normCompact) return 1.0;

  // Chốt an toàn số nhà: cùng có số nhà ở đầu nhưng khác nhau -> không tính trùng
  if (prof1.houseNumber && prof2.houseNumber && prof1.houseNumber !== prof2.houseNumber) {
    return 0;
  }

  const levCompact = computeLevenshteinSimilarity(prof1.normCompact, prof2.normCompact);
  const levSpace = computeLevenshteinSimilarity(prof1.normSpace, prof2.normSpace);
  const diceCompact = computeCharBigramDice(prof1.normCompact, prof2.normCompact);
  const diceSpace = computeCharBigramDice(prof1.normSpace, prof2.normSpace);

  return Math.max(levCompact, levSpace, diceCompact, diceSpace);
}

/**
 * Gom nhóm trùng lặp địa chỉ đạt độ tương đồng >= 90% (hiểu ngầm) trên tập targetItems.
 * Trả về Map<itemIndex, { firstStt, firstIdx, count, matchKey }>
 */
function buildAddressDuplicateGroups90(targetItems) {
  const THRESHOLD = 0.90;
  const compactClusters = new Map(); // normCompact -> cluster
  const clustersList = [];

  // 1. Tầng 1 (O(N)): Gom các địa chỉ có normCompact giống nhau 100%
  targetItems.forEach((item, idx) => {
    const rawAddr = String((item.cells && item.cells[24]) || item.address || '').trim();
    if (!rawAddr || rawAddr === '-') return;
    const profile = parseAddressProfileForDup90(rawAddr);
    if (!profile || !profile.normCompact) return;

    const stt = item.originalStt || (idx + 1);
    if (!compactClusters.has(profile.normCompact)) {
      const cluster = {
        id: clustersList.length,
        firstIdx: idx,
        firstStt: stt,
        profile: profile,
        indices: [idx]
      };
      compactClusters.set(profile.normCompact, cluster);
      clustersList.push(cluster);
    } else {
      compactClusters.get(profile.normCompact).indices.push(idx);
    }
  });

  // 2. Tầng 2 (Bucket Blocking): So sánh >= 90% giữa các cụm đại diện trong cùng bucket
  const buckets = new Map();
  const rootClusterFor = clustersList.map(c => c); // Mặc định mỗi cụm là gốc của chính nó

  clustersList.forEach((cluster, cIdx) => {
    let matchedRoot = null;
    const candidateRoots = new Set();

    cluster.profile.bucketKeys.forEach(bk => {
      const list = buckets.get(bk);
      if (list) {
        for (let i = 0; i < list.length; i++) {
          candidateRoots.add(list[i]);
        }
      }
    });

    for (const rootCluster of candidateRoots) {
      if (getStrictAddressDupSimilarity(cluster.profile, rootCluster.profile) >= THRESHOLD) {
        if (!matchedRoot || rootCluster.firstIdx < matchedRoot.firstIdx) {
          matchedRoot = rootCluster;
        }
      }
    }

    if (matchedRoot) {
      rootClusterFor[cIdx] = matchedRoot;
      matchedRoot.indices.push(...cluster.indices);
    } else {
      // Cluster này trở thành đại diện gốc mới trong các bucket của nó
      cluster.profile.bucketKeys.forEach(bk => {
        if (!buckets.has(bk)) buckets.set(bk, []);
        buckets.get(bk).push(cluster);
      });
    }
  });

  // 3. Xuất bảng tra cứu theo index
  const entryByIdx = new Map();
  clustersList.forEach((cluster, cIdx) => {
    const root = rootClusterFor[cIdx];
    if (root === cluster) {
      const entry = {
        firstStt: root.firstStt,
        firstIdx: root.firstIdx,
        count: root.indices.length,
        matchKey: 'addr:' + root.profile.normCompact
      };
      root.indices.forEach(idx => {
        entryByIdx.set(idx, entry);
      });
    }
  });

  return entryByIdx;
}

// TÍNH TOÁN DANH SÁCH DÒNG BỊ XÓA THEO QUY TẮC XÓA THÔNG MINH (PHÂN NHÁNH THEO ĐỊA CHỈ TƯƠNG ĐỒNG >= 80% & BÁO GIÁ)
function calculateSmartDeleteItems(targetItems, checkName, checkPhone, checkThird) {
  if (!targetItems || targetItems.length === 0) return [];
  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const groupMap = new Map();

  targetItems.forEach((item, idx) => {
    const name = String((item.cells && item.cells[0]) || item.hotelName || '').trim().toLowerCase();
    const phone = String((item.cells && item.cells[2]) || item.phone || '').replace(/[^\d]/g, '');
    const email = String((item.cells && item.cells[1]) || item.email || '').trim().toLowerCase();
    const addr = String((item.cells && item.cells[24]) || item.address || '').trim().toLowerCase().replace(/\s+/g, ' ');

    let groupKey = '';
    let criteriaText = 'SĐT';
    if (checkPhone && phone && phone.length >= 4) {
      groupKey = 'phone:' + phone;
      criteriaText = 'SĐT';
    } else if (checkThird && isRestaurant && addr && addr !== '-') {
      groupKey = 'addr:' + addr;
      criteriaText = 'địa chỉ';
    } else if (checkThird && !isRestaurant && email && email.includes('@')) {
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

    const isAddressGroup = (group.criteriaText === 'địa chỉ');

    if (isAddressGroup) {
      // Các cơ sở này đã có địa chỉ giống nhau hoàn toàn:
      // Ưu tiên giữ lại cơ sở có báo giá; nếu cùng có (hoặc cùng không) giữ cơ sở đầu tiên theo STT
      members.forEach(m => {
        m._hasQuote = itemHasQuote(m.item);
      });
      const withQuote = members.filter(m => m._hasQuote);
      const winner = withQuote.length > 0 ? withQuote[0] : members[0];
      members.forEach(m => {
        if (m !== winner) {
          allItemsToDelete.push({
            item: m.item,
            groupKey: group.key,
            originalStt: m.originalStt,
            reason: 'Trùng địa chỉ'
          });
        }
      });
      return;
    }

    const keptMembers = [];
    const clusters = [];
    const noAddressMembers = [];

    members.forEach(m => {
      const rawAddr = getNormalizedAddress(m.item);
      const hasQuote = itemHasQuote(m.item);
      m._hasQuote = hasQuote;
      m._rawAddr = rawAddr;

      if (rawAddr) {
        // Tìm xem m có tương đồng >= 80% với bất kỳ thành viên nào trong các cụm đã tạo
        let matchedCluster = null;
        for (const cl of clusters) {
          if (cl.members.some(cm => areAddressesSimilar(rawAddr, cm._rawAddr, 0.80))) {
            matchedCluster = cl;
            break;
          }
        }
        if (matchedCluster) {
          matchedCluster.members.push(m);
        } else {
          clusters.push({ members: [m] });
        }
      } else {
        noAddressMembers.push(m);
      }
    });

    // 1. Phân nhánh theo độ tương đồng địa chỉ (các cụm có độ tương đồng < 80% là các chi nhánh khác nhau)
    clusters.forEach(cl => {
      if (cl.members.length === 1) {
        // Chi nhánh riêng biệt có địa chỉ khác biệt (< 80%) -> GIỮ LẠI
        keptMembers.push(cl.members[0]);
      } else {
        // Trùng địa chỉ (độ tương đồng giống nhau >= 80%):
        // - Ưu tiên giữ lại cơ sở có báo giá.
        // - Nếu cùng có báo giá (hoặc cùng không có): giữ lại 1 cơ sở (đầu tiên theo STT), xóa các cơ sở còn lại.
        const withQuote = cl.members.filter(m => m._hasQuote);
        let winner;
        if (withQuote.length > 0) {
          winner = withQuote[0];
        } else {
          winner = cl.members[0];
        }
        keptMembers.push(winner);

        // Xóa các cơ sở trùng địa chỉ còn lại
        cl.members.forEach(m => {
          if (m !== winner) {
            allItemsToDelete.push({
              item: m.item,
              groupKey: group.key,
              originalStt: m.originalStt,
              reason: `Trùng ${group.criteriaText} & địa chỉ (giống ≥ 80%)`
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
      optSmart.title = 'Xóa thông minh: Phân nhánh theo địa chỉ (giống ≥ 80%), giữ chi nhánh khác biệt, ưu tiên cơ sở có Báo giá/Hợp đồng';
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
    await runDuplicateCheck();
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
      descElem.innerHTML = `Quy tắc xóa thông minh (phân nhánh theo địa chỉ tương đồng ≥ 80%):
      <ul style="margin: 6px 0 0 18px; padding: 0; line-height: 1.5;">
        <li>Cơ sở có <strong>địa chỉ giống nhau từ 80% trở lên</strong> được xem là <strong>cùng một cơ sở</strong> (trùng địa chỉ): ưu tiên giữ lại cơ sở có Báo giá/Hợp đồng, loại bỏ các cơ sở trùng còn lại.</li>
        <li>Các cơ sở có <strong>địa chỉ khác biệt (&lt; 80%)</strong> được xem là <strong>các chi nhánh khác nhau</strong> và <strong>được giữ lại</strong>.</li>
        <li>Cơ sở <strong>không có địa chỉ</strong>: nếu có Báo giá/Hợp đồng sẽ được <strong>giữ lại</strong>; nếu không có Báo giá/Hợp đồng sẽ bị <strong>loại bỏ</strong>.</li>
      </ul>`;
    }
    if (shieldAlertElem) {
      shieldAlertElem.style.background = '#fef3c7';
      shieldAlertElem.style.borderColor = '#f59e0b';
      shieldAlertElem.style.color = '#92400e';
      shieldAlertElem.innerHTML = `⚡ <strong>Chế độ Xóa thông minh đã sẵn sàng:</strong> Tất cả khiên bảo vệ thụ động đã được tắt. Thuật toán phân nhánh theo địa chỉ (tương đồng ≥ 80%) và tối ưu Báo giá/Hợp đồng được kích hoạt!`;
    }
  } else {
    if (iconElem) iconElem.textContent = '🗑️';
    if (titleElem) titleElem.textContent = 'Xác Nhận Xóa Dữ Liệu Trùng Lặp (Giữ lại Gốc)';
    if (descElem) {
      descElem.innerHTML = `Quy tắc xóa: Hệ thống sẽ <strong>giữ lại toàn bộ cơ sở gốc (được đánh dấu ⭐ Gốc)</strong> và <strong>chỉ xóa các cơ sở bị đánh dấu ⚠️ Trùng</strong>. Cơ sở gốc luôn được bảo tồn làm dữ liệu chính trên bảng. Các dòng trùng bị xóa sẽ được đưa vào <strong>Lịch sử lọc</strong> để bạn có thể xem lại hoặc hoàn tác bất cứ lúc nào.`;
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
      const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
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
          const seenAddrs = new Set();

          records.forEach(rec => {
            const name = String((rec.cells && rec.cells[0]) || rec.hotelName || '').trim().toLowerCase();
            const phone = String((rec.cells && rec.cells[2]) || rec.phone || '').replace(/[^\d]/g, '');
            const email = String((rec.cells && rec.cells[1]) || rec.email || '').trim().toLowerCase();
            const addr = String((rec.cells && rec.cells[24]) || rec.address || '').trim().toLowerCase().replace(/\s+/g, ' ');

            let isDup = false;
            if (checkName && name && seenNames.has(name)) isDup = true;
            if (checkPhone && phone && phone.length >= 4 && seenPhones.has(phone)) isDup = true;
            if (checkEmail && !isRestaurant && email && email.includes('@') && seenEmails.has(email)) isDup = true;
            if (checkEmail && isRestaurant && addr && addr !== '-' && seenAddrs.has(addr)) isDup = true;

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
              if (addr && addr !== '-') seenAddrs.add(addr);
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
    // Đảm bảo tuyệt đối: Dòng gốc (isDupFirst) không bao giờ bị xóa
    const itemsToDelete = calculateSmartDeleteItems(targetItems, checkName, checkPhone, checkEmail)
      .filter(d => !d.item.isDupFirst);

    if (itemsToDelete.length === 0) {
      showToast('Tệp hiện tại không có dữ liệu trùng lặp nào cần xóa theo quy tắc xóa thông minh!', 'info');
      closeDupDeleteModal();
      return;
    }

    const beforeCount = hotelDataset.length;
    const deletableItemSet = new Set(itemsToDelete.map(d => d.item).filter(i => !i.isDupFirst));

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

    // Xóa khỏi hotelDataset (bảo đảm giữ lại cơ sở gốc)
    hotelDataset = hotelDataset.filter(i => !deletableItemSet.has(i) || i.isDupFirst);
    deletedFileCount = beforeCount - hotelDataset.length;

    // Cập nhật lại STT gốc và xóa cờ trùng
    hotelDataset.forEach((item, idx) => {
      item.originalStt = idx + 1;
      item.isDup = false;
      item.isDupFirst = false;
      item.dupRootStt = null;
      item.dupNameFirstStt = null;
      item.dupPhoneFirstStt = null;
      item.dupEmailFirstStt = null;
      item.dupAddressFirstStt = null;
      item.hasDupNameFollowers = false;
      item.hasDupPhoneFollowers = false;
      item.hasDupEmailFollowers = false;
      item.hasDupAddressFollowers = false;
      item.dupDbName = false;
      item.dupDbPhone = false;
      item.dupDbEmail = false;
      item.dupDbAddress = false;
    });

    dupCheckPerformed = true;
    dupStats = { total: 0, name: 0, phone: 0, email: 0, address: 0, mode: 'file' };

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
    // CHỈ xóa các dòng có cờ trùng (isDup === true) VÀ TUYỆT ĐỐI KHÔNG XÓA dòng gốc (isDupFirst === true)
    const itemsToDelete = hotelDataset.filter(i => targetSet.has(i) && i.isDup && !i.isDupFirst && !i.isPassiveProtected);

    const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
    const timestamp = new Date().toLocaleTimeString('vi-VN');
    itemsToDelete.forEach(item => {
      let reason = item.dupCriteriaReason || 'Trùng lặp';
      if (!item.dupCriteriaReason) {
        if (item.dupDbName) reason = 'Trùng tên (DB)';
        else if (item.dupDbPhone) reason = 'Trùng SĐT (DB)';
        else if (item.dupDbEmail) reason = 'Trùng Email (DB)';
        else if (item.dupDbAddress) reason = 'Trùng địa chỉ (DB)';
        else if (dupCriteriaMode === 2) {
          if (checkPhone && checkThird) reason = isRestaurant ? 'Trùng số điện thoại, địa chỉ' : 'Trùng số điện thoại, email';
          else if (checkName && checkPhone) reason = 'Trùng tên nhà cung cấp, số điện thoại';
          else if (checkName && checkThird) reason = isRestaurant ? 'Trùng tên nhà cung cấp, địa chỉ' : 'Trùng tên nhà cung cấp, email';
        } else if (dupCriteriaMode === 3) {
          reason = isRestaurant ? 'Trùng tên nhà cung cấp, số điện thoại, địa chỉ' : 'Trùng tên nhà cung cấp, số điện thoại, email';
        } else if (checkName) reason = 'Trùng tên';
        else if (checkPhone) reason = 'Trùng SĐT';
        else if (checkEmail) {
          reason = isRestaurant ? 'Trùng địa chỉ' : 'Trùng Email';
        }
      }

      const name = String(item.cells[0] || '').trim().toLowerCase();
      const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
      const email = String(item.cells[1] || '').trim().toLowerCase();
      const addr = String(item.cells[24] || item.address || '').trim().toLowerCase().replace(/\s+/g, ' ');

      let groupKey = item.dupMatchKey || '';
      if (!groupKey) {
        if (dupCriteriaMode === 2 || dupCriteriaMode === 3) {
          const parts = [];
          if (checkName && name) parts.push('n:' + name);
          if (checkPhone && phone && phone.length >= 4) parts.push('p:' + phone);
          if (checkThird && isRestaurant && addr && addr !== '-') parts.push('a:' + addr);
          if (checkThird && !isRestaurant && email && email.includes('@')) parts.push('e:' + email);
          groupKey = parts.join('|||');
        } else {
          if (checkPhone && phone && phone.length >= 4) groupKey = 'phone:' + phone;
          else if (checkThird && isRestaurant && addr && addr !== '-') groupKey = 'addr:' + addr;
          else if (checkThird && !isRestaurant && email && email.includes('@')) groupKey = 'email:' + email;
          else if (checkName && name) groupKey = 'name:' + name;
        }
      }

      filterHistoryList.push({
        id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
        item: JSON.parse(JSON.stringify(item)),
        sourceType: 'dup',
        reason: reason,
        dupGroupKey: groupKey,
        timestamp: timestamp
      });
    });

    // Giữ lại cơ sở gốc ban đầu HOẶC cơ sở có khiên bảo vệ thụ động tối cao (tuyệt đối không xóa)
    const deletableSet = new Set(itemsToDelete.filter(i => !i.isDupFirst));
    hotelDataset = hotelDataset.filter(i => !deletableSet.has(i) || i.isDupFirst);
    deletedFileCount = beforeCount - hotelDataset.length;

    // Cập nhật lại STT gốc và xóa cờ trùng
    hotelDataset.forEach((item, idx) => {
      item.originalStt = idx + 1;
      if (!item.isPassiveProtected) {
        item.isDup = false;
      }
      item.isDupFirst = false;
      item.dupRootStt = null;
      item.dupNameFirstStt = null;
      item.dupPhoneFirstStt = null;
      item.dupEmailFirstStt = null;
      item.dupAddressFirstStt = null;
      item.hasDupNameFollowers = false;
      item.hasDupPhoneFollowers = false;
      item.hasDupEmailFollowers = false;
      item.hasDupAddressFollowers = false;
      item.dupDbName = false;
      item.dupDbPhone = false;
      item.dupDbEmail = false;
      item.dupDbAddress = false;
    });

    dupCheckPerformed = true;
    dupStats = { total: 0, name: 0, phone: 0, email: 0, address: 0 };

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

      const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
      const seenNames = new Set();
      const seenPhones = new Set();
      const seenEmails = new Set();
      const seenAddrs = new Set();

      records.forEach(rec => {
        const name = String((rec.cells && rec.cells[0]) || rec.hotelName || '').trim().toLowerCase();
        const phone = String((rec.cells && rec.cells[2]) || rec.phone || '').replace(/[^\d]/g, '');
        const email = String((rec.cells && rec.cells[1]) || rec.email || '').trim().toLowerCase();
        const addr = String((rec.cells && rec.cells[24]) || rec.address || '').trim().toLowerCase().replace(/\s+/g, ' ');

        let isDup = false;
        if (checkName && name && seenNames.has(name)) isDup = true;
        if (checkPhone && phone && phone.length >= 4 && seenPhones.has(phone)) isDup = true;
        if (checkEmail && !isRestaurant && email && email.includes('@') && seenEmails.has(email)) isDup = true;
        if (checkEmail && isRestaurant && addr && addr !== '-' && seenAddrs.has(addr)) isDup = true;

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
          if (addr && addr !== '-') seenAddrs.add(addr);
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
  showToast(`Đã xóa thành công ${deletedFileCount} dòng trùng lặp! Toàn bộ cơ sở gốc (⭐ Gốc) đã được giữ lại trên bảng chính.`, 'success');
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

