/**
 * FILTER & SORTING ENGINE
 * Lọc từ khóa thông minh, khiên bảo vệ thụ động, lọc 63 tỉnh thành, sắp xếp ưu tiên
 */

// ========================================================
// SMART KEYWORD FILTER LOGIC (ACCENT-SENSITIVE VIETNAMESE)
// ========================================================
function parseKeywords(str) {
  if (!str) return [];
  return str.split(',')
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

// Exact accent-preserving case-insensitive matching
function matchExactVietnamese(text, keyword) {
  if (!text || !keyword) return false;
  const t = text.trim().toLowerCase();
  const kw = keyword.trim().toLowerCase();
  if (!kw) return false;
  return t.includes(kw);
}

function setSmartFilterMode(mode) {
  smartFilterMode = mode;
  document.getElementById('modeBtnExclude').classList.toggle('active', mode === 'exclude');
  document.getElementById('modeBtnKeep').classList.toggle('active', mode === 'keep_only');
  applyFilters();
}

function handleSmartFilterChange() {
  smartTitleKeywords = parseKeywords(document.getElementById('kwTitleInput').value);
  smartCategoryKeywords = parseKeywords(document.getElementById('kwCategoryInput').value);
  smartProtectKeywords = parseKeywords(document.getElementById('kwProtectInput').value);

  evaluateSmartFiltersOnDataset();
  applyFilters();
}

function clearSmartKeywords() {
  document.getElementById('kwTitleInput').value = '';
  document.getElementById('kwCategoryInput').value = '';
  document.getElementById('kwProtectInput').value = '';
  smartTitleKeywords = [];
  smartCategoryKeywords = [];
  smartProtectKeywords = [];
  evaluateSmartFiltersOnDataset();
  applyFilters();
  showToast('Đã xóa sạch từ khóa bộ lọc thông minh!', 'info');
}


// ========================================================
// ĐÁNH GIÁ KHIÊN BẢO VỆ THỤ ĐỘNG & BỘ LỌC CẢNH BÁO
// ========================================================
function isPassiveProtectValue(val) {
  if (val === null || val === undefined) return false;
  const s = String(val).trim();
  if (!s || s === '-' || s === '—' || s === '(trống)') return false;
  return true;
}

function evaluatePassiveProtectionOnItem(item) {
  const reasons = [];
  PASSIVE_PROTECT_CONFIG.forEach(cfg => {
    let val = '';
    if (Array.isArray(item.cells) && item.cells[cfg.id] !== undefined) {
      val = item.cells[cfg.id];
    } else if (item[cfg.key] !== undefined) {
      val = item[cfg.key];
    } else if (item[cfg.name] !== undefined) {
      val = item[cfg.name];
    }

    if (isPassiveProtectValue(val)) {
      reasons.push(`${cfg.name}: ${String(val).trim()}`);
    }
  });

  item.isPassiveProtected = reasons.length > 0;
  item.passiveProtectReasons = reasons;
  return item.isPassiveProtected;
}

function evaluatePassiveProtectionOnDataset() {
  if (!Array.isArray(hotelDataset)) return;
  hotelDataset.forEach(item => {
    evaluatePassiveProtectionOnItem(item);
  });
}

function evaluateSmartFiltersOnDataset() {
  evaluatePassiveProtectionOnDataset();

  let protectedOnlyCount = 0;
  let dualCount = 0;
  let warnedCount = 0;

  hotelDataset.forEach(item => {
    const hotelName = String(item.cells[0] || '').trim();
    const categoryName = String(item.cells[3] || '').trim();

    // 1. Kiểm tra từ khóa bảo vệ (Áp dụng cho Tên cơ sở/Tên khách sạn)
    let isProtected = false;
    let matchedProtectKw = '';
    if (smartProtectKeywords.length > 0) {
      for (const kw of smartProtectKeywords) {
        if (matchExactVietnamese(hotelName, kw)) {
          isProtected = true;
          matchedProtectKw = kw;
          break;
        }
      }
    }
    item.isSmartProtected = isProtected;
    item.matchedProtectKw = matchedProtectKw;

    // 2. Kiểm tra từ khóa cảnh báo (Tên và Phân loại CategoryName)
    const warnMatches = [];
    if (smartTitleKeywords.length > 0) {
      for (const kw of smartTitleKeywords) {
        if (matchExactVietnamese(hotelName, kw)) {
          warnMatches.push(`Tên '${kw}'`);
          break;
        }
      }
    }

    if (smartCategoryKeywords.length > 0) {
      for (const kw of smartCategoryKeywords) {
        if (matchExactVietnamese(categoryName, kw)) {
          warnMatches.push(`Phân loại '${kw}'`);
          break;
        }
      }
    }

    const hasWarnMatch = warnMatches.length > 0;
    const matchedWarnKw = warnMatches.join(' & ');
    item.matchedWarnKw = matchedWarnKw;

    // 3. Trạng thái kết hợp (Dual): Vừa nằm trong ô bảo vệ từ khóa, vừa dính từ khóa ở 1 trong 2 ô lọc cảnh báo
    const isDual = isProtected && hasWarnMatch;
    item.isSmartDual = isDual;

    if (isDual) {
      dualCount++;
      item.isSmartWarned = false;
    } else if (isProtected) {
      protectedOnlyCount++;
      item.isSmartWarned = false;
    } else {
      item.isSmartWarned = hasWarnMatch;
      if (hasWarnMatch) warnedCount++;
    }
  });

  // Cập nhật số liệu thống kê
  document.getElementById('smartStatTotal').textContent = hotelDataset.length.toLocaleString();
  document.getElementById('smartStatProtected').textContent = protectedOnlyCount.toLocaleString();

  const dualElem = document.getElementById('smartStatDual');
  const dualWrap = document.getElementById('smartStatDualWrap');
  if (dualElem && dualWrap) {
    dualElem.textContent = dualCount.toLocaleString();
    dualWrap.style.display = dualCount > 0 ? 'inline-block' : 'none';
  }

  document.getElementById('smartStatWarned').textContent = warnedCount.toLocaleString();
  
  // Số dòng thực tế có thể xóa (Loại trừ dòng có từ khóa bảo vệ VÀ dòng có bảo vệ thụ động tối cao)
  const trulyDeletableCount = hotelDataset.filter(i => i.isSmartWarned && !i.isSmartProtected && !i.isPassiveProtected).length;
  document.getElementById('deleteWarnedCount').textContent = trulyDeletableCount.toLocaleString();
}

// DELETE WARNED ROWS FUNCTION
function deleteWarnedRows() {
  // Các dòng thực sự có thể xóa: Bị cảnh báo VÀ KHÔNG được bảo vệ từ khóa VÀ KHÔNG được bảo vệ thụ động tối cao
  const warnedItems = hotelDataset.filter(i => i.isSmartWarned && !i.isSmartProtected && !i.isPassiveProtected);
  if (warnedItems.length === 0) {
    const shieldedCount = hotelDataset.filter(i => i.isSmartWarned && (i.isSmartProtected || i.isPassiveProtected)).length;
    if (shieldedCount > 0) {
      showToast(`Toàn bộ ${shieldedCount} dòng dính từ khóa cảnh báo đều có khiên bảo vệ (từ khóa hoặc thụ động 🛡️), quyền hạn tối cao không cho phép xóa!`, 'info');
    } else {
      showToast('Không có dòng nào bị cảnh báo để xóa!', 'warning');
    }
    return;
  }

  const totalPassiveProtected = hotelDataset.filter(i => i.isPassiveProtected).length;
  const totalSmartProtected = hotelDataset.filter(i => i.isSmartProtected).length;
  const msg = `Bạn có chắc chắn muốn xóa ${warnedItems.length} nhà cung cấp bị cảnh báo?\n\n* LƯU Ý BẢO VỆ TỐI CAO:\n- Toàn bộ ${totalPassiveProtected} cơ sở có Khiên bảo vệ thụ động (🛡️ tại STT) và ${totalSmartProtected} cơ sở bảo vệ theo từ khóa sẽ được BẢO TỒN NGUYÊN VẸN, tuyệt đối không bị xóa!`;
  if (confirm(msg)) {
    // Ghi nhận các dòng bị xóa vào Lịch sử lọc (filterHistoryList)
    warnedItems.forEach(item => {
      let reason = 'Khớp từ khóa cảnh báo';
      if (item.matchedWarnKw) {
        reason = `Khớp từ khóa: "${item.matchedWarnKw}"`;
      }
      filterHistoryList.push({
        id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
        item: JSON.parse(JSON.stringify(item)),
        sourceType: 'smart',
        reason: reason,
        timestamp: new Date().toLocaleTimeString('vi-VN')
      });
    });

    const beforeCount = hotelDataset.length;
    // Giữ lại các dòng không bị cảnh báo HOẶC được bảo vệ (từ khóa hoặc thụ động)
    hotelDataset = hotelDataset.filter(i => !i.isSmartWarned || i.isSmartProtected || i.isPassiveProtected);
    const deletedCount = beforeCount - hotelDataset.length;

    // Phân tích lại và áp dụng
    analyzeAndCheckDuplicates();
    evaluatePassiveProtectionOnDataset();
    evaluateSmartFiltersOnDataset();
    populateDropdownFilters();
    applyFilters();
    if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();

    showToast(`Đã xóa thành công ${deletedCount} dòng bị cảnh báo! (Tất cả dòng có khiên 🛡️ được giữ lại an toàn)`, 'success');
  }
}


// ========================================================
// PROVINCE PICKER LOGIC (63 TỈNH THÀNH)
// ========================================================
function initProvinceList() {
  const container = document.getElementById('provinceCheckboxList');
  container.innerHTML = PROVINCES_63.map((p) => `
    <label class="province-item-label" data-province-name="${escapeHtml(p.name.toLowerCase())}" data-province-full="${escapeHtml(p.name)}">
      <input type="checkbox" value="${escapeHtml(p.name)}" onchange="onProvinceCheckboxChange(event)">
      <span>${p.name}</span>
    </label>
  `).join('');
  updateProvinceTriggerButton();
}

function toggleProvinceDropdown(event) {
  event.stopPropagation();
  const panel = document.getElementById('provinceDropdownPanel');
  const isVisible = panel.style.display === 'flex';
  panel.style.display = isVisible ? 'none' : 'flex';
  if (!isVisible) {
    document.getElementById('provinceSearchInput').focus();
  }
}

function closeProvinceDropdown() {
  document.getElementById('provinceDropdownPanel').style.display = 'none';
}

document.addEventListener('click', (e) => {
  const wrapper = document.getElementById('provincePickerWrapper');
  if (wrapper && !wrapper.contains(e.target)) {
    closeProvinceDropdown();
  }
});

function filterProvinceCheckboxList() {
  const q = document.getElementById('provinceSearchInput').value.trim().toLowerCase();
  const items = document.querySelectorAll('#provinceCheckboxList .province-item-label');
  items.forEach(item => {
    const pName = item.getAttribute('data-province-name') || '';
    if (!q || pName.includes(q)) {
      item.style.display = 'flex';
    } else {
      item.style.display = 'none';
    }
  });
}

function onProvinceCheckboxChange(event) {
  clearForceVisibleFlags();
  const pName = event.target.value;
  if (event.target.checked) {
    selectedProvinces.add(pName);
  } else {
    selectedProvinces.delete(pName);
  }
  updateProvinceTriggerButton();
  applyFilters();
}

function selectAllProvinces(select) {
  clearForceVisibleFlags();
  const checkboxes = document.querySelectorAll('#provinceCheckboxList input[type="checkbox"]');
  selectedProvinces.clear();
  checkboxes.forEach(cb => {
    cb.checked = select;
    if (select) selectedProvinces.add(cb.value);
  });
  updateProvinceTriggerButton();
  applyFilters();
}

function updateProvinceTriggerButton() {
  const btn = document.getElementById('provincePickerBtn');
  const label = document.getElementById('provinceBtnLabel');
  const badge = document.getElementById('provinceSelectedCountBadge');
  const count = selectedProvinces.size;

  badge.textContent = `${count}/63`;

  if (count === 0) {
    label.textContent = `📍 Chọn Tỉnh thành (0)`;
    btn.classList.remove('has-selected');
  } else if (count === 63) {
    label.textContent = `📍 Tỉnh thành: Tất cả (63)`;
    btn.classList.add('has-selected');
  } else if (count <= 2) {
    const names = Array.from(selectedProvinces).join(', ');
    label.textContent = `📍 ${names}`;
    btn.classList.add('has-selected');
  } else {
    const first = Array.from(selectedProvinces)[0];
    label.textContent = `📍 ${first} (+${count - 1})`;
    btn.classList.add('has-selected');
  }
}


// ========================================================
// DROPDOWN FILTERS & TÌM KIẾM
// ========================================================
function populateDropdownFilters() {
  const staffSelect = document.getElementById('filterStaff');
  const catSelect = document.getElementById('filterCategory');

  const staffs = new Set();
  const cats = new Set();

  hotelDataset.forEach(item => {
    if (item.cells[6]) staffs.add(item.cells[6]);
    if (item.cells[3]) cats.add(item.cells[3]);
  });

  staffSelect.innerHTML = '<option value="">-- Tất cả NV gọi --</option>' + 
    Array.from(staffs).sort().map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');

  catSelect.innerHTML = '<option value="">-- Loại hình Category --</option>' + 
    Array.from(cats).sort().map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
}

// ========================================================
// HÀM DỌN DẸP CỜ KHÔI PHỤC KHI NGƯỜI DÙNG CHỦ ĐỘNG LỌC BẢNG
// ========================================================
function clearForceVisibleFlags() {
  if (hotelDataset && hotelDataset.length > 0) {
    hotelDataset.forEach(item => {
      if (item._forceVisible) delete item._forceVisible;
    });
  }
}

function onDropdownFilterChange() {
  applyFilters();
}

function setFilter(filterType) {
  currentFilter = filterType;
  document.querySelectorAll('.filter-pill').forEach(pill => {
    pill.classList.toggle('active', pill.dataset.filter === filterType);
  });
  currentPage = 1;
  applyFilters();
}

function handleSearch() {
  searchQuery = document.getElementById('searchInput').value.trim().toLowerCase();
  currentPage = 1;
  applyFilters();
}


// ========================================================
// SẮP XẾP ƯU TIÊN (PRIORITY SORTING SYSTEM - 4 CẤP ĐỘ)
// ========================================================
// SẮP XẾP ƯU TIÊN (PRIORITY SORTING SYSTEM - 4 CẤP ĐỘ)
// Ưu tiên 1: CategoryName "5-star hotel" đến "1-star hotel" (giảm dần số sao)
// Ưu tiên 2: Có Phone + CategoryName -> Có Phone đơn thuần
// Ưu tiên 3: Miễn có Email
// Ưu tiên 4: Còn CategoryName (không phone, không mail) -> Không có cả 3
// ========================================================
function extractStarRating(catStr) {
  if (!catStr) return 0;
  const s = String(catStr).trim().toLowerCase();
  // Match patterns: "5-star", "5 star", "5-stars", "5*", "5 sao", "5sao"
  const m1 = s.match(/([1-5])\s*[-–—]?\s*(?:star|sao|\*)/i);
  if (m1) {
    return parseInt(m1[1], 10);
  }
  // Match patterns: "star 5", "sao 5"
  const m2 = s.match(/(?:star|sao)\s*([1-5])/i);
  if (m2) {
    return parseInt(m2[1], 10);
  }
  return 0;
}

function hasValidPhone(phoneVal) {
  if (!phoneVal) return false;
  const s = String(phoneVal).trim();
  if (!s || s === '-' || s === '—' || s === '(trống)') return false;
  const digits = s.replace(/[^\d]/g, '');
  return digits.length >= 6 || s.length >= 7;
}

function hasValidEmail(emailVal) {
  if (!emailVal) return false;
  const s = String(emailVal).trim();
  if (!s || s === '-' || s === '—' || s === '(trống)') return false;
  return s.includes('@') && s.length >= 5;
}

function hasValidCategory(catVal) {
  if (!catVal) return false;
  const s = String(catVal).trim();
  if (!s || s === '-' || s === '—' || s === '(trống)') return false;
  return true;
}

function getPrioritySortScore(item) {
  const catVal = item.cells[3] || '';
  const phoneVal = item.cells[2] || '';
  const emailVal = item.cells[1] || '';

  const star = extractStarRating(catVal);
  const hasP = hasValidPhone(phoneVal);
  const hasC = hasValidCategory(catVal);
  const hasE = hasValidEmail(emailVal);

  // ƯU TIÊN 1: CategoryName là 5-star hotel đến 1-star hotel (sắp xếp giảm dần theo số sao)
  if (star > 0) {
    return {
      tier: 1,
      rank: 10 + (5 - star), // 5 sao: rank 10, 4 sao: rank 11, 3 sao: rank 12, 2 sao: rank 13, 1 sao: rank 14
      label: `Ưu tiên 1 (${star} sao)`
    };
  }

  // ƯU TIÊN 2: Có số điện thoại + CategoryName, rồi sau đó là có số điện thoại đơn thuần
  if (hasP && hasC) {
    return {
      tier: 2,
      rank: 20,
      label: 'Ưu tiên 2 (Phone + Loại hình)'
    };
  }
  if (hasP) {
    return {
      tier: 2,
      rank: 21,
      label: 'Ưu tiên 2 (Có Phone)'
    };
  }

  // ƯU TIÊN 3: Miễn có email (không có Phone, không có Star)
  if (hasE) {
    return {
      tier: 3,
      rank: hasC ? 30 : 31,
      label: 'Ưu tiên 3 (Có Email)'
    };
  }

  // ƯU TIÊN 4: Không email, không phone, nhưng còn CategoryName xếp trước,
  // cuối cùng là những nhà cung cấp không có cả email, phone và CategoryName
  if (hasC) {
    return {
      tier: 4,
      rank: 40,
      label: 'Ưu tiên 4 (Chỉ có Loại hình)'
    };
  }

  return {
    tier: 4,
    rank: 49,
    label: 'Ưu tiên 4 (Thiếu Phone, Email, Loại hình)'
  };
}

function executePrioritySort() {
  if (!hotelDataset || hotelDataset.length === 0) {
    showToast('Chưa có dữ liệu trong bảng để sắp xếp!', 'warning');
    return;
  }

  // Lưu lại bản sao lưu thứ tự gốc nếu chưa có
  if (!originalDatasetSnapshot) {
    originalDatasetSnapshot = JSON.parse(JSON.stringify(hotelDataset));
  }

  let countTier1 = 0;
  let countTier2 = 0;
  let countTier3 = 0;
  let countTier4 = 0;

  hotelDataset.forEach(item => {
    const sc = getPrioritySortScore(item);
    if (sc.tier === 1) countTier1++;
    else if (sc.tier === 2) countTier2++;
    else if (sc.tier === 3) countTier3++;
    else countTier4++;
  });

  hotelDataset.sort((a, b) => {
    const scA = getPrioritySortScore(a).rank;
    const scB = getPrioritySortScore(b).rank;
    if (scA !== scB) {
      return scA - scB;
    }
    return (a.originalStt || 0) - (b.originalStt || 0);
  });

  currentPage = 1;
  applyFilters();

  const resetBtn = document.getElementById('btnResetSort');
  if (resetBtn) resetBtn.style.display = 'inline-flex';

  showToast(`⚡ Đã sắp xếp ưu tiên: ${countTier1} cơ sở 1-5 sao | ${countTier2} có Phone | ${countTier3} có Email | ${countTier4} còn lại`, 'success');
}

function resetSortOrder() {
  if (!hotelDataset || hotelDataset.length === 0) return;
  hotelDataset.sort((a, b) => (a.originalStt || 0) - (b.originalStt || 0));
  currentPage = 1;
  applyFilters();

  const resetBtn = document.getElementById('btnResetSort');
  if (resetBtn) resetBtn.style.display = 'none';

  showToast('Đã khôi phục lại thứ tự ban đầu của bảng!', 'info');
}


// ========================================================
// GHIM CÁC DÒNG CÓ KHIÊN BẢO VỆ KHI LỌC BẢNG (IMMUNITY PIN)
// ========================================================
function updateProtectPinUI() {
  const statusText = document.getElementById('protectPinStatusText');
  const btn = document.getElementById('btnToggleProtectPin');
  if (statusText) {
    statusText.textContent = isProtectedPinned ? 'BẬT' : 'TẮT';
    statusText.style.color = isProtectedPinned ? '#10b981' : '#ef4444';
  }
  if (btn) {
    btn.title = isProtectedPinned
      ? 'Đang BẬT: Các cơ sở có khiên bảo vệ 🛡️ luôn được ghim hiển thị trên bảng, không bị bộ lọc ẩn. Nhấp để tắt.'
      : 'Đang TẮT: Các cơ sở có khiên bảo vệ sẽ tuân theo bộ lọc tỉnh/nhân viên để xem riêng từng nhóm. Nhấp để bật ghim.';
  }
}

function toggleProtectPinMode() {
  isProtectedPinned = !isProtectedPinned;
  try {
    localStorage.setItem('protect_pin_mode', String(isProtectedPinned));
  } catch (e) {}
  updateProtectPinUI();
  applyFilters();
  if (isProtectedPinned) {
    showToast('Đã BẬT ghim: Toàn bộ cơ sở có khiên bảo vệ 🛡️ sẽ luôn hiển thị trên bảng!', 'success');
  } else {
    showToast('Đã TẮT ghim: Bảng hiển thị theo bộ lọc tỉnh/nhân viên đã chọn.', 'info');
  }
}

// ========================================================
// ÁP DỤNG TẤT CẢ BỘ LỌC (SMART KEYWORDS + TỈNH THÀNH + PILLS)
// ========================================================
function applyFilters() {
  filterStaffVal = document.getElementById('filterStaff').value;
  const catElem = document.getElementById('filterCategory');
  filterCategoryVal = catElem ? catElem.value : '';

  if (hotelDataset.length === 0) {
    document.getElementById('emptyState').style.display = 'flex';
    document.getElementById('dataTable').style.display = 'none';
    document.getElementById('paginationBar').style.display = 'none';
    document.getElementById('smartStatDisplay').textContent = '0';
    return;
  }

  const hasSmartKeywordActive = smartTitleKeywords.length > 0 || smartCategoryKeywords.length > 0 || smartProtectKeywords.length > 0;

  displayedDataset = hotelDataset.filter(item => {
    // Nếu dòng này được chỉ định khôi phục hiển thị trực tiếp từ lịch sử
    if (item._forceVisible) return true;

    // NGUYÊN TẮC BẢO VỆ: Nếu bật chế độ ghim bảo vệ, dòng có khiên LUÔN LUÔN được giữ lại hiển thị
    const isProtected = !!(item.isPassiveProtected || item.isSmartProtected);
    if (isProtectedPinned && isProtected) {
      return true;
    }

    // Smart Filter mode: "keep_only"
    if (hasSmartKeywordActive && smartFilterMode === 'keep_only') {
      // In keep_only mode: only show items that are warned OR protected
      if (!item.isSmartWarned && !item.isSmartProtected) return false;
    }

    // Status filter
    if (currentFilter === 'passive-protect' && !item.isPassiveProtected) return false;
    if (currentFilter === 'duplicate' && !item.isDup && !item.isDupFirst) return false;
    if (currentFilter === 'email-x' && item.cells[7] !== 'x' && !item.cells[8]) return false;
    if (currentFilter === 'zalo-x' && item.cells[15] !== 'x' && !item.cells[16]) return false;
    if (currentFilter === 'ai-read' && !item.cells[13] && !item.cells[21]) return false;

    // Staff & Category filter
    if (filterStaffVal && item.cells[6] !== filterStaffVal) return false;
    if (filterCategoryVal && item.cells[3] !== filterCategoryVal) return false;

    // 63 Provinces filter (Chỉ tập trung duy nhất vào cột Address, trích xuất phần tỉnh thành)
    if (selectedProvinces.size > 0) {
      const address = String(item.cells[24] || '').trim();
      const matchesAnyProvince = Array.from(selectedProvinces).some(pName => {
        return isAddressMatchingProvince(address, pName);
      });

      if (!matchesAnyProvince) return false;
    }

    // Search query
    if (searchQuery) {
      const match = item.cells.some(c => String(c).toLowerCase().includes(searchQuery));
      if (!match) return false;
    }

    return true;
  });

  document.getElementById('smartStatDisplay').textContent = displayedDataset.length.toLocaleString();
  renderTable();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();
}

