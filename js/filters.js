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

// Exact accent-preserving case-insensitive matching (with Unicode NFC & whitespace normalization)
function matchExactVietnamese(text, keyword) {
  if (text === null || text === undefined || keyword === null || keyword === undefined) return false;
  let t = String(text);
  let kw = String(keyword);
  if (typeof t.normalize === 'function') {
    t = t.normalize('NFC');
    kw = kw.normalize('NFC');
  }
  t = t.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi-VN');
  kw = kw.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi-VN');
  if (!t || !kw) return false;
  return t.includes(kw);
}

// Chuẩn hóa chuỗi tiếng Việt một lần để tái sử dụng trong vòng lặp dữ liệu lớn
function normalizeVietnameseFast(text) {
  if (text === null || text === undefined) return '';
  let t = String(text);
  if (typeof t.normalize === 'function') {
    t = t.normalize('NFC');
  }
  return t.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi-VN');
}

function prepareNormalizedKeywords(keywords) {
  if (!Array.isArray(keywords) || keywords.length === 0) return [];
  const prepared = [];
  for (let i = 0; i < keywords.length; i++) {
    const raw = keywords[i];
    const norm = normalizeVietnameseFast(raw);
    if (norm) {
      prepared.push({ raw: String(raw), norm });
    }
  }
  return prepared;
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

  const hasKeywords = smartTitleKeywords.length > 0 || smartCategoryKeywords.length > 0 || smartProtectKeywords.length > 0;
  if (hasKeywords) {
    switchActiveWarningType('smart');
  } else if (activeWarningType === 'smart') {
    switchActiveWarningType('none');
  }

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
  if (activeWarningType === 'smart') {
    switchActiveWarningType('none');
  }
  evaluateSmartFiltersOnDataset();
  applyFilters();
  showToast('Đã xóa sạch từ khóa bộ lọc thông minh!', 'info');
}

// ========================================================
// ĐIỀU PHỐI ĐỘ ƯU TIÊN VÀ NHƯỜNG CHỖ CẢNH BÁO ('none' | 'dup' | 'smart' | 'format')
// ========================================================
function switchActiveWarningType(type) {
  activeWarningType = type || 'none';

  if (activeWarningType === 'format') {
    // 1. TẮT HOÀN TOÀN CẢNH BÁO TRÙNG LẶP (Dọn sạch cờ và giao diện trùng lặp)
    dupCheckPerformed = false;
    dupStats = { total: 0, name: 0, phone: 0, email: 0, mode: 'file' };
    const btnToggleDup = document.getElementById('btnToggleDupFilter');
    if (btnToggleDup) btnToggleDup.textContent = '👁️ Chỉ xem các dòng trùng';
    const dupStatus = document.getElementById('dupCheckStatus');
    if (dupStatus) dupStatus.textContent = 'Chưa kiểm tra (Đã tắt để hiển thị Bộ lọc Format)';
    const dupTotalBadge = document.getElementById('statDupTotalNum');
    if (dupTotalBadge) dupTotalBadge.textContent = '0';
    const dupNameBadge = document.getElementById('statDupNameNum');
    if (dupNameBadge) dupNameBadge.textContent = 'Tên: 0';
    const dupPhoneBadge = document.getElementById('statDupPhoneNum');
    if (dupPhoneBadge) dupPhoneBadge.textContent = 'Phone: 0';
    const dupEmailBadge = document.getElementById('statDupEmailNum');
    if (dupEmailBadge) dupEmailBadge.textContent = 'Email: 0';
    const statDupHeader = document.getElementById('statDuplicates');
    if (statDupHeader) statDupHeader.textContent = '0';

    // 2. DỌN SẠCH CỜ TRÙNG VÀ CỜ SMART TRÊN TỪNG DÒNG
    if (Array.isArray(hotelDataset)) {
      hotelDataset.forEach(item => {
        // Tắt toàn bộ cờ trùng
        item.isDup = false;
        item.isDupFirst = false;
        item.isDupDb = false;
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

        // Tắt cờ smart filter
        item.isSmartWarned = false;
        item.isSmartDual = false;
        item.matchedWarnKw = '';
      });
    }

    // 3. Nếu đang kẹt ở tab lọc duplicate, tự động đưa về 'all' để hiện đầy đủ bảng
    if (currentFilter === 'duplicate') {
      currentFilter = 'all';
      document.querySelectorAll('.filter-pill').forEach(pill => {
        pill.classList.toggle('active', pill.dataset.filter === 'all');
      });
    }

  } else if (activeWarningType === 'dup') {
    // 1. TẮT HOÀN TOÀN CẢNH BÁO FORMAT (Dọn sạch cờ và giao diện format)
    formatCheckPerformed = false;
    formatWarnedCount = 0;
    if (Array.isArray(hotelDataset)) {
      hotelDataset.forEach(item => {
        item.isFormatWarned = false;
        item.formatWarnReason = '';

        // Tắt cờ smart filter
        item.isSmartWarned = false;
        item.isSmartDual = false;
        item.matchedWarnKw = '';
      });
    }
    updateFormatUIStats();

  } else if (activeWarningType === 'smart') {
    // 1. TẮT HOÀN TOÀN CẢNH BÁO FORMAT
    formatCheckPerformed = false;
    formatWarnedCount = 0;
    if (Array.isArray(hotelDataset)) {
      hotelDataset.forEach(item => {
        item.isFormatWarned = false;
        item.formatWarnReason = '';

        // Tắt cờ trùng
        item.isDup = false;
        item.isDupFirst = false;
        item.isDupDb = false;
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
    }
    updateFormatUIStats();

    // 2. TẮT GIAO DIỆN TRÙNG LẶP
    dupCheckPerformed = false;
    dupStats = { total: 0, name: 0, phone: 0, email: 0, address: 0, mode: 'file' };
    const btnToggleDup = document.getElementById('btnToggleDupFilter');
    if (btnToggleDup) btnToggleDup.textContent = '👁️ Chỉ xem các dòng trùng';
    const dupStatus = document.getElementById('dupCheckStatus');
    if (dupStatus) dupStatus.textContent = 'Chưa kiểm tra (Đã nhường chỗ cho Bộ lọc Thông Minh)';
    if (typeof updateDupUIStats === 'function') updateDupUIStats();

    if (currentFilter === 'duplicate') {
      currentFilter = 'all';
      document.querySelectorAll('.filter-pill').forEach(pill => {
        pill.classList.toggle('active', pill.dataset.filter === 'all');
      });
    }

  } else if (activeWarningType === 'none') {
    if (Array.isArray(hotelDataset)) {
      hotelDataset.forEach(item => {
        item.isFormatWarned = false;
        item.formatWarnReason = '';
      });
    }
    formatWarnedCount = 0;
    updateFormatUIStats();
  }
}

// ========================================================
// NÚT GẠT BẬT/TẮT LỌC KÝ TỰ GẠCH NỐI (-) TRONG BỘ LỌC FORMAT
// ========================================================
function toggleFormatDashSetting(enabled) {
  isFormatDashEnabled = !!enabled;
  try {
    localStorage.setItem('format_check_dash_enabled', isFormatDashEnabled ? 'true' : 'false');
  } catch (e) {}

  updateFormatDashToggleUI();

  // Nếu đang lọc theo nguyên nhân dấu (-) mà bị tắt option, tự động đưa về xem tất cả
  if (!isFormatDashEnabled && formatActiveReasonFilter === 'dash') {
    formatActiveReasonFilter = null;
    dashDupsChecked = false;
  }

  // Nếu đã chạy kiểm tra format trước đó và đang ở chế độ cảnh báo format,
  // tự động đánh giá lại ngay để bảng và số liệu thống kê phản hồi tức thì
  if (formatCheckPerformed && activeWarningType === 'format') {
    executeFormatNameCheck();
  } else {
    updateFormatUIStats();
  }
}

function updateFormatDashToggleUI() {
  const cbMain = document.getElementById('toggleFormatDash');
  const txtMain = document.getElementById('toggleFormatDashText');
  const cbModal = document.getElementById('modalToggleFormatDash');
  const txtModal = document.getElementById('modalToggleFormatDashText');

  const enabled = (typeof isFormatDashEnabled !== 'undefined') ? isFormatDashEnabled : true;

  if (cbMain) cbMain.checked = enabled;
  if (cbModal) cbModal.checked = enabled;

  const statusText = enabled ? 'BẬT' : 'TẮT';
  const statusColor = enabled ? '#10b981' : '#ef4444';

  if (txtMain) {
    txtMain.textContent = statusText;
    txtMain.style.color = statusColor;
  }
  if (txtModal) {
    txtModal.textContent = statusText;
    txtModal.style.color = statusColor;
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateFormatDashToggleUI);
  } else {
    setTimeout(updateFormatDashToggleUI, 0);
  }
}

// ========================================================
// BỘ LỌC FORMAT (KIỂM TRA TÊN CHUẨN & LOẠI BỎ SAI LOẠI HÌNH)
// ========================================================
function openFormatKeywordsModal() {
  const modal = document.getElementById('formatKeywordsModal');
  const input = document.getElementById('formatKeywordsInput');
  if (input) {
    input.value = (formatKeywords || []).join(', ');
  }
  updateFormatDashToggleUI();
  if (modal) modal.classList.add('open');
}

function closeFormatKeywordsModal() {
  const modal = document.getElementById('formatKeywordsModal');
  if (modal) modal.classList.remove('open');
}

function resetDefaultFormatKeywords() {
  const input = document.getElementById('formatKeywordsInput');
  if (input) {
    input.value = DEFAULT_FORMAT_KEYWORDS.join(', ');
  }
}

function addFormatKeywordChip(keyword) {
  const input = document.getElementById('formatKeywordsInput');
  if (!input) return;
  const current = parseKeywords(input.value);
  const kwLower = keyword.trim().toLowerCase();
  if (!current.some(k => k.toLowerCase() === kwLower)) {
    current.push(keyword.trim());
    input.value = current.join(', ');
  }
}

async function executeFormatNameCheck() {
  if (!hotelDataset || hotelDataset.length === 0) {
    showToast('Chưa có dữ liệu trong bảng để kiểm tra tên chuẩn! Vui lòng nạp tệp trước.', 'warning');
    closeFormatKeywordsModal();
    return;
  }

  const input = document.getElementById('formatKeywordsInput');
  const kwList = parseKeywords(input ? input.value : '');
  if (kwList.length === 0) {
    showToast('Vui lòng nhập ít nhất 1 từ khóa hợp lệ!', 'warning');
    return;
  }

  formatKeywords = kwList;
  try {
    localStorage.setItem('format_valid_keywords', JSON.stringify(formatKeywords));
  } catch (e) {}

  switchActiveWarningType('format');
  closeFormatKeywordsModal();

  const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
  const targetSet = new Set(targetItems);
  const dashEnabled = (typeof isFormatDashEnabled !== 'undefined' ? isFormatDashEnabled : true);
  const preparedFormatKws = formatKeywords
    .map(kw => {
      const k = kw.trim().toLowerCase();
      if (!k) return null;
      const kNoTone = (typeof removeVietnameseTones === 'function') ? removeVietnameseTones(k) : '';
      return { k, kNoTone };
    })
    .filter(Boolean);

  let warnedDash = 0;
  let warnedKeywords = 0;

  await ProcessingOverlay.runTask(
    'Đang kiểm tra tên chuẩn',
    `Chuẩn bị kiểm tra ${hotelDataset.length.toLocaleString()} dòng...`,
    hotelDataset.length,
    async (overlay) => {
      await overlay.runChunked(hotelDataset, {
        stagePrefix: 'Đang kiểm tra định dạng tên',
        processItem: (item) => {
          if (!targetSet.has(item)) {
            item.isFormatWarned = false;
            item.formatWarnReason = '';
            return;
          }

          const catVal = item.cells[3] || '';
          const phoneVal = item.cells[2] || '';
          const hasStar = extractStarRating(catVal) > 0;
          const hasPhone = hasValidPhone(phoneVal);

          if (hasStar && hasPhone) {
            item.isFormatWarned = false;
            item.formatWarnReason = '';
            return;
          }

          const rawHotelName = String(item.cells[0] || '').trim();
          const hotelName = rawHotelName.toLowerCase();
          const nameNoTone = (typeof removeVietnameseTones === 'function') ? removeVietnameseTones(hotelName) : hotelName;
          const hasDash = dashEnabled && /[-\u2010-\u2015\u2212]/.test(rawHotelName);

          if (hasDash) {
            item.isFormatWarned = true;
            item.formatWarnReason = 'Tên chứa dấu (-)';
            warnedDash++;
          } else {
            const isNameValid = preparedFormatKws.some(({ k, kNoTone }) =>
              hotelName.includes(k) || (kNoTone && nameNoTone.includes(kNoTone))
            );

            if (isNameValid) {
              item.isFormatWarned = false;
              item.formatWarnReason = '';
            } else {
              item.isFormatWarned = true;
              item.formatWarnReason = 'Sai loại hình';
              warnedKeywords++;
            }
          }
        }
      });

      overlay.update({ percent: 100, stage: 'Đang cập nhật bảng hiển thị...' });
      await overlay.yieldToMain();
    }
  );

  const warned = warnedDash + warnedKeywords;
  formatCheckPerformed = true;
  formatWarnedCount = warned;

  updateFormatUIStats();
  currentPage = 1;
  applyFilters();

  if (warned > 0) {
    const detailMsg = (typeof isFormatDashEnabled !== 'undefined' && !isFormatDashEnabled)
      ? `(${warnedKeywords.toLocaleString()} sai loại hình - đã tắt lọc dấu (-))`
      : `(${warnedDash.toLocaleString()} chứa dấu (-), ${warnedKeywords.toLocaleString()} sai loại hình)`;
    showToast(`⚡ Đã kiểm tra tên chuẩn: Phát hiện ${warned.toLocaleString()} cơ sở vi phạm ${detailMsg}!`, 'warning');
  } else {
    showToast('⚡ Đã kiểm tra tên chuẩn: 100% cơ sở đều hợp lệ hoặc nằm trong nhóm an toàn (có sao & có phone)!', 'success');
  }
}

function deleteFormatInvalidRows() {
  const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
  const targetSet = new Set(targetItems);
  const warnedItems = hotelDataset.filter(i => targetSet.has(i) && i.isFormatWarned);
  if (warnedItems.length === 0) {
    showToast('Không có cơ sở nào bị cảnh báo format để xóa!', 'info');
    return;
  }

  // Lọc riêng những cơ sở có khiên bảo vệ (nếu có khiên bảo vệ thụ động tối cao)
  const trulyDeletable = warnedItems.filter(i => !i.isPassiveProtected && !i.isSmartProtected);
  const shieldedCount = warnedItems.length - trulyDeletable.length;

  if (trulyDeletable.length === 0) {
    showToast(`Toàn bộ ${shieldedCount} cơ sở bị cảnh báo đều có khiên bảo vệ 🛡️, quyền hạn tối cao không cho phép xóa!`, 'warning');
    return;
  }

  const dashCount = trulyDeletable.filter(i => i.formatWarnReason && (i.formatWarnReason.includes('dấu') || i.formatWarnReason.includes('-'))).length;
  const kwCount = trulyDeletable.length - dashCount;

  let confirmMsg = `Bạn có chắc chắn muốn xóa ${trulyDeletable.length} nhà cung cấp bị cảnh báo format (${dashCount} chứa dấu (-), ${kwCount} sai loại hình)?`;
  if (shieldedCount > 0) {
    confirmMsg += `\n\n* LƯU Ý BẢO VỆ:\n- Có ${shieldedCount} cơ sở mang khiên bảo vệ 🛡️ sẽ được GIỮ LẠI AN TOÀN, không bị xóa.`;
  }
  confirmMsg += `\n\n💡 Dữ liệu sau khi xóa sẽ được lưu vào 📜 Lịch sử lọc (tách biệt 2 nguyên nhân) và có thể khôi phục lại bất kỳ lúc nào.`;

  if (!confirm(confirmMsg)) return;

  // Lưu bản sao lưu thứ tự gốc nếu chưa có
  if (!originalDatasetSnapshot) {
    originalDatasetSnapshot = JSON.parse(JSON.stringify(hotelDataset));
  }

  // Đưa các dòng bị xóa vào filterHistoryList (giữ nguyên đúng thứ tự duyệt ban đầu)
  trulyDeletable.forEach(item => {
    filterHistoryList.push({
      id: 'hist_fmt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
      item: JSON.parse(JSON.stringify(item)),
      sourceType: 'format',
      reason: item.formatWarnReason || 'Sai loại hình',
      timestamp: new Date().toLocaleTimeString('vi-VN')
    });
  });

  const deletableSet = new Set(trulyDeletable);
  const beforeCount = hotelDataset.length;
  hotelDataset = hotelDataset.filter(i => !deletableSet.has(i));
  const deletedCount = beforeCount - hotelDataset.length;

  // Reset cờ format sau khi xóa
  hotelDataset.forEach(i => { i.isFormatWarned = false; });
  formatWarnedCount = 0;
  switchActiveWarningType('none');

  // Đánh giá lại toàn bộ và áp dụng
  if (typeof analyzeAndCheckDuplicates === 'function') analyzeAndCheckDuplicates();
  if (typeof evaluatePassiveProtectionOnDataset === 'function') evaluatePassiveProtectionOnDataset();
  if (typeof evaluateSmartFiltersOnDataset === 'function') evaluateSmartFiltersOnDataset();
  if (typeof populateDropdownFilters === 'function') populateDropdownFilters();
  if (typeof applyFilters === 'function') applyFilters();
  if (typeof updateGeneralStats === 'function') updateGeneralStats();
  updateFormatUIStats();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();

  showToast(`Đã xóa thành công ${deletedCount} cơ sở vi phạm format (${dashCount} chứa dấu (-), ${kwCount} sai loại hình)! Đã lưu vào Lịch sử lọc.`, 'success');
}

function restoreFormatOriginalData() {
  if (!originalDatasetSnapshot || originalDatasetSnapshot.length === 0) {
    showToast('Chưa có bản sao lưu dữ liệu ban đầu để khôi phục!', 'warning');
    return;
  }

  if (confirm('Bạn có chắc chắn muốn khôi phục lại toàn bộ dữ liệu ban đầu trước khi xóa format?')) {
    hotelDataset = JSON.parse(JSON.stringify(originalDatasetSnapshot));
    hotelDataset.forEach(i => { i.isFormatWarned = false; });
    switchActiveWarningType('none');

    if (typeof analyzeAndCheckDuplicates === 'function') analyzeAndCheckDuplicates();
    if (typeof evaluatePassiveProtectionOnDataset === 'function') evaluatePassiveProtectionOnDataset();
    if (typeof evaluateSmartFiltersOnDataset === 'function') evaluateSmartFiltersOnDataset();
    if (typeof populateDropdownFilters === 'function') populateDropdownFilters();
    if (typeof setFilter === 'function') setFilter('all');
    if (typeof applyFilters === 'function') applyFilters();
    if (typeof updateGeneralStats === 'function') updateGeneralStats();
    if (typeof updateDupUIStats === 'function') updateDupUIStats();
    updateFormatUIStats();
    if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();

    showToast('Đã khôi phục toàn bộ dữ liệu ban đầu thành công!', 'success');
  }
}

function clearFormatWarnings() {
  if (Array.isArray(hotelDataset)) {
    hotelDataset.forEach(i => {
      i.isFormatWarned = false;
      delete i._isDashDup;
      delete i._dashGroupNum;
      delete i._dashBaseName;
      delete i._dashRoomSuffix;
      delete i._dashIsFirst;
    });
  }
  formatWarnedCount = 0;
  formatActiveReasonFilter = null;
  dashDupsChecked = false;
  switchActiveWarningType('none');
  updateFormatUIStats();
  applyFilters();
  showToast('Đã bỏ toàn bộ đánh dấu cảnh báo format trên bảng!', 'info');
}

// ========================================================
// CHUẨN HÓA SỐ ĐIỆN THOẠI TRONG BỘ LỌC FORMAT
// Chỉ tập trung cột "Phone" (cells[2]):
// Xem xét những số hơn 10 chữ số VÀ không có số 0 đứng trước (!startsWith('0'))
// Chuẩn hóa thành: '0' + 10 số đầu tiên (Ví dụ: "236356655505835000000" -> "02363566555")
// Những số <= 10 chữ số sẽ giữ nguyên, không chỉnh sửa.
// ========================================================
function standardizeFormatPhoneNumbers() {
  if (!hotelDataset || hotelDataset.length === 0) {
    showToast('Chưa có dữ liệu để chuẩn hóa số điện thoại! Vui lòng nạp tệp trước.', 'warning');
    return;
  }

  // Lưu bản sao snapshot nếu chưa có để hỗ trợ khôi phục
  if (!originalDatasetSnapshot) {
    originalDatasetSnapshot = JSON.parse(JSON.stringify(hotelDataset));
  }

  const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
  const targetSet = new Set(targetItems);
  let updatedCount = 0;

  hotelDataset.forEach(item => {
    if (!targetSet.has(item)) return;
    const rawVal = item.cells[2];
    if (rawVal === null || rawVal === undefined) return;
    let str = String(rawVal).trim();
    if (!str) return;

    // Nếu chuỗi đã được phân tách chuẩn (|) thì giữ nguyên
    if (str.includes('|')) return;

    if (str.startsWith("'")) {
      str = str.substring(1).trim();
    }
    const digits = str.replace(/[^\d]/g, '');

    // Điều kiện: hơn 10 chữ số (> 10) VÀ không có số 0 đứng trước (!digits.startsWith('0'))
    // Các số <= 10 chữ số sẽ giữ nguyên
    if (digits.length > 10 && !digits.startsWith('0')) {
      // Xác định điểm ngắt (breakpoint):
      // Đếm từ trái qua phải đạt từ 9 số trở lên:
      // Ký tự số tiếp theo số thứ 9 là ký tự thứ 10 (index 9 trong chuỗi digits):
      // - Nếu là số '0' -> điểm ngắt là tại đây (cutIndex = 9).
      // - Nếu là số khác '0' -> nhảy sang ký tự thứ 10, tự động ngắt sau ký tự thứ 10 (cutIndex = 10).
      let cutIndex = 10;
      if (digits.charAt(9) === '0') {
        cutIndex = 9;
      } else {
        cutIndex = 10;
      }

      const part1 = digits.substring(0, cutIndex);
      let part2 = digits.substring(cutIndex);

      const formattedPart1 = "'0" + part1;
      let standardized = formattedPart1;

      if (part2 && part2.length >= 7) {
        // Tự động thêm số 0 đằng trước nếu phần 2 chưa có số 0
        if (!part2.startsWith('0')) {
          part2 = '0' + part2;
        }

        // Cắt theo độ dài chuẩn nếu chuỗi quá dài (landline 11 số nếu bắt đầu bằng 02, di động 10 số)
        if (part2.startsWith('02')) {
          if (part2.length > 11) part2 = part2.substring(0, 11);
        } else {
          if (part2.length > 10) part2 = part2.substring(0, 10);
        }

        standardized = `${formattedPart1} | ${part2}`;
      }

      if (item.cells[2] !== standardized) {
        item.cells[2] = standardized;
        if (item.phone !== undefined) {
          item.phone = standardized;
        }
        updatedCount++;
      }
    }
  });

  if (updatedCount > 0) {
    // Nếu kiểm tra trùng lặp đang chạy thì đánh giá lại để cập nhật trạng thái trùng
    if (dupCheckPerformed && typeof runDuplicateCheckFile === 'function') {
      runDuplicateCheckFile();
    } else {
      updateGeneralStats();
      applyFilters();
    }
    showToast(`Đã chuẩn hóa thành công ${updatedCount} số điện thoại (tách điểm ghép và thêm số 0)!`, 'success');
  } else {
    showToast('Không có số điện thoại nào cần chuẩn hóa (tất cả đã có số 0 ở đầu hoặc không quá 10 chữ số)!', 'info');
  }
}


// ========================================================
// BỘ LỌC NGUYÊN NHÂN FORMAT & KIỂM TRA TRÙNG LẶP DẤU GẠCH (-)
// ========================================================
const DASH_NUMBER_WORDS = /^(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+)$/i;
const DASH_ROOM_KEYWORDS = [
  'bungalow', 'bungalovw', 'chalet', 'villa', 'biệt thự', 'apartment', 'căn hộ',
  'residence', 'studio', 'suite', 'deluxe', 'superior', 'standard', 'executive',
  'family', 'double', 'twin', 'single', 'king', 'queen', 'dorm', 'dormitory',
  'room', 'phòng', 'bed', 'giường', 'phòng ngủ', 'view', 'hướng',
  'lake view', 'sea view', 'city view', 'garden view', 'mountain view', 'river view',
  'beachside', 'beachfront', 'water front', 'lakefront', 'ocean view', 'private pool', 'hồ bơi'
];

function isDashRoomKeyword(str) {
  const s = String(str || '').trim().toLowerCase();
  if (/\b(?:bedroom|phòng|giường)\b/i.test(s)) return true;
  return DASH_ROOM_KEYWORDS.some(kw => s.includes(kw));
}

function parseDashHotelName(rawName) {
  const parts = String(rawName || '').split(/[-\u2010-\u2015\u2212]/).map(p => p.trim()).filter(Boolean);
  if (parts.length <= 1) {
    return { baseName: rawName, roomSuffix: '', isSplit: false };
  }

  let splitIndex = -1;
  for (let i = 1; i < parts.length; i++) {
    if (isDashRoomKeyword(parts[i])) {
      if (i > 1 && DASH_NUMBER_WORDS.test(parts[i - 1])) {
        splitIndex = i - 1;
      } else {
        splitIndex = i;
      }
      break;
    }
  }

  if (splitIndex !== -1) {
    const baseName = parts.slice(0, splitIndex).join(' - ').trim();
    const roomSuffix = parts.slice(splitIndex).join(' - ').trim();
    return { baseName, roomSuffix, isSplit: true };
  }

  return { baseName: rawName, roomSuffix: '', isSplit: false };
}

function getNormalizedDashBaseKey(baseName) {
  const noTone = (typeof removeVietnameseTones === 'function') ? removeVietnameseTones(baseName) : baseName;
  return noTone.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function toggleFormatReasonFilter(reason) {
  if (formatActiveReasonFilter === reason) {
    formatActiveReasonFilter = null; // Bỏ lọc để xem toàn bộ
  } else {
    formatActiveReasonFilter = reason;
  }

  // Cập nhật UI nút bấm
  const dashBadge = document.getElementById('formatStatDashBadge');
  const typeBadge = document.getElementById('formatStatTypeBadge');
  const toolsEl = document.getElementById('formatDashTools');

  if (dashBadge) dashBadge.classList.toggle('active', formatActiveReasonFilter === 'dash');
  if (typeBadge) typeBadge.classList.toggle('active', formatActiveReasonFilter === 'type');

  if (toolsEl) {
    toolsEl.style.display = (formatActiveReasonFilter === 'dash') ? 'flex' : 'none';
  }

  // Nếu chuyển sang không phải 'dash', tắt cờ kiểm tra trùng lặp
  if (formatActiveReasonFilter !== 'dash') {
    dashDupsChecked = false;
    const btnRestore = document.getElementById('btnRestoreDashBeforeCheck');
    const badgeStat = document.getElementById('dashDupStatBadge');
    if (btnRestore) btnRestore.style.display = 'none';
    if (badgeStat) badgeStat.style.display = 'none';
  }

  currentPage = 1;
  applyFilters();
}

function runDashDuplicatesCheck() {
  if (!hotelDataset || hotelDataset.length === 0) {
    showToast('Chưa có dữ liệu để kiểm tra!', 'warning');
    return;
  }

  // Dọn cờ cũ
  hotelDataset.forEach(i => {
    delete i._isDashDup;
    delete i._dashGroupNum;
    delete i._dashBaseName;
    delete i._dashRoomSuffix;
    delete i._dashIsFirst;
  });

  // Lọc riêng các dòng thuộc nhóm dấu (-) trong bảng chính
  const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
  const targetSet = new Set(targetItems);
  const dashItems = hotelDataset.filter(i => {
    return targetSet.has(i) && i.isFormatWarned && i.formatWarnReason && (i.formatWarnReason.includes('dấu') || i.formatWarnReason.includes('-'));
  });

  if (dashItems.length === 0) {
    showToast('Không có cơ sở nào thuộc nhóm Tên chứa dấu (-) để kiểm tra!', 'info');
    return;
  }

  // Gom nhóm theo tên cơ sở gốc (Base Name)
  const groupMap = new Map();
  dashItems.forEach(item => {
    const rawName = String(item.cells[0] || '').trim();
    const parsed = parseDashHotelName(rawName);
    item._dashBaseName = parsed.baseName;
    item._dashRoomSuffix = parsed.roomSuffix;
    item._dashIsSplit = parsed.isSplit;

    const key = getNormalizedDashBaseKey(parsed.baseName);
    if (!key) return;

    if (!groupMap.has(key)) {
      groupMap.set(key, {
        baseName: parsed.baseName,
        items: [],
        hasRoomCount: 0
      });
    }
    const grp = groupMap.get(key);
    grp.items.push(item);
    if (parsed.isSplit && parsed.roomSuffix) {
      grp.hasRoomCount++;
    }
  });

  let groupNum = 0;
  let totalDupCount = 0;
  dashDupsGroups = [];

  groupMap.forEach((grp, key) => {
    if (grp.items.length >= 2 && grp.hasRoomCount >= 1) {
      groupNum++;
      grp.groupNum = groupNum;
      dashDupsGroups.push(grp);

      // Sắp xếp trong nhóm: cơ sở gốc (không có roomSuffix) lên đầu
      grp.items.sort((a, b) => {
        if (!a._dashRoomSuffix && b._dashRoomSuffix) return -1;
        if (a._dashRoomSuffix && !b._dashRoomSuffix) return 1;
        return (a.originalStt || 0) - (b.originalStt || 0);
      });

      grp.items.forEach((item, idx) => {
        item._isDashDup = true;
        item._dashGroupNum = groupNum;
        item._dashIsFirst = (idx === 0);
        totalDupCount++;
      });
    }
  });

  if (groupNum === 0) {
    showToast('Không phát hiện cơ sở nào trùng tên kèm hạng phòng trong nhóm dấu (-)!', 'info');
    return;
  }

  dashDupsChecked = true;

  // Cập nhật giao diện
  const btnRestore = document.getElementById('btnRestoreDashBeforeCheck');
  const badgeStat = document.getElementById('dashDupStatBadge');
  const countEl = document.getElementById('dashDupCountText');
  const groupEl = document.getElementById('dashDupGroupCountText');

  if (btnRestore) btnRestore.style.display = 'inline-flex';
  if (badgeStat) badgeStat.style.display = 'inline-flex';
  if (countEl) countEl.textContent = totalDupCount;
  if (groupEl) groupEl.textContent = groupNum;

  currentPage = 1;
  applyFilters();

  showToast(`⚡ Đã phát hiện ${groupNum} nhóm trùng lặp (${totalDupCount} cơ sở)! Đã sắp xếp và gom nhóm trên bảng để bạn xác nhận.`, 'success');
}

function restoreDashBeforeCheck() {
  dashDupsChecked = false;

  hotelDataset.forEach(i => {
    delete i._isDashDup;
    delete i._dashGroupNum;
    delete i._dashBaseName;
    delete i._dashRoomSuffix;
    delete i._dashIsFirst;
  });

  const btnRestore = document.getElementById('btnRestoreDashBeforeCheck');
  const badgeStat = document.getElementById('dashDupStatBadge');
  if (btnRestore) btnRestore.style.display = 'none';
  if (badgeStat) badgeStat.style.display = 'none';

  currentPage = 1;
  applyFilters();

  showToast('Đã khôi phục lại bảng nguyên nhân Dấu (-) về trạng thái ban đầu trước khi kiểm tra!', 'info');
}

function updateFormatUIStats() {
  const statusEl = document.getElementById('formatStatusText');
  const totalEl = document.getElementById('formatStatTotal');
  const validEl = document.getElementById('formatStatValid');
  const warnedEl = document.getElementById('formatStatWarned');
  const dashBadge = document.getElementById('formatStatDashBadge');
  const dashEl = document.getElementById('formatStatDash');
  const typeBadge = document.getElementById('formatStatTypeBadge');
  const typeEl = document.getElementById('formatStatType');
  const deleteCountEl = document.getElementById('deleteFormatCount');
  const btnDelete = document.getElementById('btnDeleteFormatInvalid');
  const btnRestore = document.getElementById('btnRestoreFormatOriginal');

  const total = Array.isArray(hotelDataset) ? hotelDataset.length : 0;
  const count = (activeWarningType === 'format') ? formatWarnedCount : 0;
  const valid = Math.max(0, total - count);

  let dashCount = 0;
  let typeCount = 0;
  if (activeWarningType === 'format' && Array.isArray(hotelDataset)) {
    hotelDataset.forEach(i => {
      if (i.isFormatWarned) {
        if (i.formatWarnReason && (i.formatWarnReason.includes('dấu') || i.formatWarnReason.includes('-'))) {
          dashCount++;
        } else {
          typeCount++;
        }
      }
    });
  }

  if (statusEl) {
    if (activeWarningType === 'format') {
      statusEl.innerHTML = count > 0 
        ? `<span style="color: #dc2626; font-weight: 800;">Đang cảnh báo (${count} cơ sở: ${dashCount} chứa dấu (-), ${typeCount} sai loại hình)</span>`
        : `<span style="color: #059669; font-weight: 800;">100% tên chuẩn hợp lệ</span>`;
    } else {
      statusEl.textContent = 'Chưa kiểm tra';
    }
  }

  if (totalEl) totalEl.textContent = total.toLocaleString();
  if (validEl) validEl.textContent = valid.toLocaleString();
  if (warnedEl) warnedEl.textContent = count.toLocaleString();
  if (deleteCountEl) deleteCountEl.textContent = count.toLocaleString();

  if (dashEl) dashEl.textContent = dashCount.toLocaleString();
  if (dashBadge) {
    dashBadge.style.display = (count > 0 && dashCount > 0) ? 'inline-flex' : 'none';
    dashBadge.classList.toggle('active', formatActiveReasonFilter === 'dash');
  }

  if (typeEl) typeEl.textContent = typeCount.toLocaleString();
  if (typeBadge) {
    typeBadge.style.display = (count > 0 && typeCount > 0) ? 'inline-flex' : 'none';
    typeBadge.classList.toggle('active', formatActiveReasonFilter === 'type');
  }

  const toolsEl = document.getElementById('formatDashTools');
  if (toolsEl) {
    toolsEl.style.display = (count > 0 && dashCount > 0 && formatActiveReasonFilter === 'dash') ? 'flex' : 'none';
  }

  if (btnDelete) {
    const canDelete = count > 0;
    btnDelete.disabled = !canDelete;
    btnDelete.style.opacity = canDelete ? '1' : '0.5';
    btnDelete.style.cursor = canDelete ? 'pointer' : 'not-allowed';
    btnDelete.title = canDelete
      ? `Xóa ngay ${count} cơ sở bị cảnh báo (${dashCount} chứa dấu (-), ${typeCount} sai loại hình)`
      : 'Chưa có cơ sở nào bị cảnh báo sai format';
  }

  if (btnRestore) {
    const hasSnapshot = !!(originalDatasetSnapshot && originalDatasetSnapshot.length > 0);
    btnRestore.style.opacity = hasSnapshot ? '1' : '0.7';
  }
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
  const configs = (typeof getActivePassiveProtectConfig === 'function')
    ? getActivePassiveProtectConfig()
    : PASSIVE_PROTECT_CONFIG;

  configs.forEach(cfg => {
    let val = '';
    if (Array.isArray(item.cells) && item.cells[cfg.id] !== undefined) {
      val = item.cells[cfg.id];
    } else if (item[cfg.key] !== undefined) {
      val = item[cfg.key];
    } else if (item[cfg.name] !== undefined) {
      val = item[cfg.name];
    }

    if (isPassiveProtectValue(val)) {
      reasons.push(`Cột ${cfg.id + 1} (${cfg.name}): ${String(val).trim()}`);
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

// ========================================================
// QUẢN LÝ LỰA CHỌN KHIÊN BẢO VỆ CHỦ ĐỘNG (PASSIVE PROTECT CONFIG MODAL)
// ========================================================
let tempPassiveProtectColIds = new Set(typeof activePassiveProtectColIds !== 'undefined' ? activePassiveProtectColIds : [5, 11, 16, 19]);

function updatePassiveProtectButtonUI() {
  const count = (typeof activePassiveProtectColIds !== 'undefined') ? activePassiveProtectColIds.size : 4;
  const countSpan = document.getElementById('activeShieldColCount');
  if (countSpan) countSpan.textContent = count;

  const actionSpan = document.getElementById('actionShieldColCount');
  if (actionSpan) actionSpan.textContent = count;

  const dupDesc = document.getElementById('dupModalShieldDesc');
  if (dupDesc) {
    const activeNames = (typeof getActivePassiveProtectConfig === 'function')
      ? getActivePassiveProtectConfig().map(c => `Cột ${c.id + 1} - ${c.name}`).join(', ')
      : 'Cột 6 - Ngày tương tác, Cột 12 - Ngày nhận Báo giá, Hợp đồng (Email), Cột 17 - Gửi Zalo, Cột 20 - Ngày nhận Báo giá, Hợp đồng (Zalo)';
    dupDesc.innerHTML = `<strong>Bảo vệ thụ động tối cao (${count} cột):</strong> Các dòng trùng lặp có dữ liệu tại các cột được trao khiên (<em>${escapeHtml(activeNames || 'Không có cột nào')}</em>) sẽ được bảo tồn nguyên vẹn, tuyệt đối không bị xóa!`;
  }
}

function openPassiveProtectModal() {
  tempPassiveProtectColIds = new Set(activePassiveProtectColIds);
  const searchInput = document.getElementById('protectColSearchInput');
  if (searchInput) searchInput.value = '';

  renderPassiveProtectColList('');

  const modal = document.getElementById('passiveProtectModal');
  if (modal) modal.classList.add('open');
}

function closePassiveProtectModal() {
  const modal = document.getElementById('passiveProtectModal');
  if (modal) modal.classList.remove('open');
}

function renderPassiveProtectColList(searchQuery = '') {
  const container = document.getElementById('passiveProtectColContainer') || document.getElementById('protectColContainer');
  if (!container) return;

  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const activeSchema = (typeof getActiveSchema === 'function') ? getActiveSchema() : (isRes ? SCHEMA_28_RESTAURANT : SCHEMA_26);
  const q = String(searchQuery || '').trim().toLowerCase();

  const extraTitle = isRes ? '🌐 Nhóm Khác & Địa Chỉ (Cột 24 - 28)' : '🌐 Nhóm Khác & Địa Chỉ (Cột 24 - 26)';
  const groups = [
    { key: 'base', title: '🏨 Nhóm Thông Tin Cơ Bản (Cột 1 - 7)', icon: '🏨' },
    { key: 'email', title: '📧 Nhóm Tiến Trình Email (Cột 8 - 15)', icon: '📧' },
    { key: 'zalo', title: '💬 Nhóm Tiến Trình Zalo (Cột 16 - 23)', icon: '💬' },
    { key: 'extra', title: extraTitle, icon: '🌐' }
  ];

  let totalVisible = 0;
  let html = '';

  groups.forEach(grp => {
    const colsInGroup = activeSchema.filter(col => {
      if (col.group !== grp.key) return false;
      if (!q) return true;
      const searchTarget = `${col.id + 1} ${col.name} ${col.badge} ${col.key}`;
      return (typeof matchVietnameseSearch === 'function')
        ? matchVietnameseSearch(searchTarget, q)
        : searchTarget.toLowerCase().includes(q);
    });

    if (colsInGroup.length === 0) return;
    totalVisible += colsInGroup.length;

    html += `
      <div class="protect-group-box">
        <div class="protect-group-title">
          <span>${grp.icon}</span> ${grp.title}
        </div>
        <div class="protect-grid">
    `;

    colsInGroup.forEach(col => {
      const isChecked = tempPassiveProtectColIds.has(col.id);
      const isDefault = (typeof DEFAULT_PASSIVE_PROTECT_IDS !== 'undefined') && DEFAULT_PASSIVE_PROTECT_IDS.includes(col.id);
      const activeClass = isChecked ? ' active' : '';

      html += `
        <label class="protect-col-card${activeClass}" id="protectCard_${col.id}">
          <input type="checkbox" class="protect-col-cb" data-col-id="${col.id}" ${isChecked ? 'checked' : ''} onchange="togglePassiveProtectCol(${col.id}, this.checked)">
          <div class="protect-col-info">
            <div class="protect-col-name" title="Cột ${col.id + 1}: ${escapeHtml(col.name)}">
              Cột ${col.id + 1}: ${escapeHtml(col.name)}
            </div>
            <div class="protect-col-meta">
              <span class="th-badge b-${col.group}" style="font-size: 0.65rem; padding: 1px 4px;">${col.badge}</span>
              ${isDefault ? '<span class="badge-col-default" title="Cột bảo vệ gốc mặc định">🛡️ Gốc</span>' : ''}
            </div>
          </div>
        </label>
      `;
    });

    html += `
        </div>
      </div>
    `;
  });

  if (totalVisible === 0) {
    html = `<div style="text-align: center; color: var(--text-muted); padding: 30px;">Không tìm thấy cột nào khớp với từ khóa "<strong>${escapeHtml(q)}</strong>"</div>`;
  }

  container.innerHTML = html;

  const countBadge = document.getElementById('protectModalSelectedCount');
  if (countBadge) countBadge.textContent = tempPassiveProtectColIds.size;
}

function togglePassiveProtectCol(colId, isChecked) {
  if (isChecked) {
    tempPassiveProtectColIds.add(colId);
  } else {
    tempPassiveProtectColIds.delete(colId);
  }

  const card = document.getElementById(`protectCard_${colId}`);
  if (card) {
    if (isChecked) card.classList.add('active');
    else card.classList.remove('active');
  }

  const countBadge = document.getElementById('protectModalSelectedCount');
  if (countBadge) countBadge.textContent = tempPassiveProtectColIds.size;
}

function setAllPassiveProtectCols(selectAll) {
  const activeSchema = (typeof getActiveSchema === 'function') ? getActiveSchema() : SCHEMA_26;
  if (selectAll) {
    activeSchema.forEach(c => tempPassiveProtectColIds.add(c.id));
  } else {
    tempPassiveProtectColIds.clear();
  }

  const q = document.getElementById('protectColSearchInput')?.value || '';
  renderPassiveProtectColList(q);
}

function resetDefaultPassiveProtectCols() {
  if (typeof DEFAULT_PASSIVE_PROTECT_IDS !== 'undefined') {
    tempPassiveProtectColIds = new Set(DEFAULT_PASSIVE_PROTECT_IDS);
  } else {
    tempPassiveProtectColIds = new Set([5, 11, 16, 19]);
  }
  const q = document.getElementById('protectColSearchInput')?.value || '';
  renderPassiveProtectColList(q);
  if (typeof showToast === 'function') {
    showToast('Đã chọn lại 4 cột bảo vệ mặc định (Cột 6: Ngày tương tác, Cột 12: Báo giá Email, Cột 17: Gửi Zalo, Cột 20: Báo giá Zalo). Bấm Áp Dụng để xác nhận!', 'info');
  }
}

function filterPassiveProtectColList(query) {
  renderPassiveProtectColList(query);
}

function applyPassiveProtectSelection() {
  activePassiveProtectColIds = new Set(tempPassiveProtectColIds);
  if (typeof refreshPassiveProtectConfig === 'function') {
    refreshPassiveProtectConfig();
  }

  try {
    localStorage.setItem('active_passive_protect_col_ids', JSON.stringify(Array.from(activePassiveProtectColIds)));
  } catch (e) {
    console.warn('Lỗi khi lưu active_passive_protect_col_ids vào localStorage:', e);
  }

  // 1. Đánh giá lại toàn bộ khiên bảo vệ trên bộ dữ liệu
  evaluatePassiveProtectionOnDataset();

  // 2. Cập nhật các chỉ số thống kê & badge
  if (typeof updateGeneralStats === 'function') updateGeneralStats();
  updatePassiveProtectButtonUI();
  if (typeof updateDupDeleteDropdownUI === 'function') {
    updateDupDeleteDropdownUI();
  }

  // 3. Render lại bảng chính
  if (typeof renderTable === 'function') renderTable();

  // 4. Nếu có quét trùng đang chạy, cập nhật lại số trùng
  if (typeof runDuplicateCheckFile === 'function' && dupCheckPerformed) {
    runDuplicateCheckFile();
  }

  closePassiveProtectModal();

  const count = activePassiveProtectColIds.size;
  const colNames = getActivePassiveProtectConfig().map(c => `Cột ${c.id + 1} (${c.name})`).join(', ');
  if (typeof showToast === 'function') {
    showToast(`Đã áp dụng thành công Khiên bảo vệ thụ động cho ${count} cột đã chọn: ${colNames || 'Không chọn cột nào'}`, 'success');
  }
}

// ========================================================
// QUẢN LÝ HIỂN THỊ CHỦ ĐỘNG (ACTIVE DISPLAY COLUMNS & TARGET DATA)
// ========================================================

let tempActiveDisplayTab = 'cols'; // 'cols' | 'target'

let tempActiveDisplayColIds = (typeof activeDisplayColIds !== 'undefined' && activeDisplayColIds)
  ? new Set(activeDisplayColIds)
  : new Set(Array.from({ length: 28 }, (_, i) => i));

let tempIsTargetDataFilterEnabled = (typeof isTargetDataFilterEnabled !== 'undefined')
  ? !!isTargetDataFilterEnabled
  : false;

let tempActiveTargetColIds = (typeof activeTargetColIds !== 'undefined' && activeTargetColIds)
  ? new Set(activeTargetColIds)
  : new Set();

function updateActiveDisplayButtonUI() {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const totalCols = isRes ? 30 : 28;
  const wsKey = isRes ? 'restaurant' : 'hotel';
  if (typeof activeDisplayColIds !== 'undefined' && activeDisplayColIds && typeof ensureLockedDisplayCols === 'function') {
    ensureLockedDisplayCols(activeDisplayColIds, wsKey);
  }
  const btn = document.getElementById('btnActiveDisplayCols');
  const countEl = document.getElementById('activeDisplayColCount');
  if (countEl) {
    const colCount = (typeof activeDisplayColIds !== 'undefined' && activeDisplayColIds) ? activeDisplayColIds.size : totalCols;
    const isTargetOn = (typeof isTargetDataFilterEnabled !== 'undefined' && isTargetDataFilterEnabled && typeof activeTargetColIds !== 'undefined' && activeTargetColIds.size > 0);
    const targetCount = isTargetOn ? activeTargetColIds.size : 0;

    if (isTargetOn) {
      countEl.innerHTML = `${colCount} <span style="font-size: 0.72rem; margin-left: 2px; color: #10b981; font-weight: 800;">| 🎯 ${targetCount}</span>`;
    } else {
      countEl.textContent = colCount;
    }

    if (btn) {
      if (isTargetOn || colCount < totalCols) {
        btn.classList.add('is-filtered');
        if (isTargetOn) {
          btn.title = `Đang chọn ${colCount}/${totalCols} cột & lọc theo ${targetCount} cột mục tiêu (Bấm để tùy chỉnh)`;
        } else {
          btn.title = `Đang chọn tùy chỉnh ${colCount}/${totalCols} cột dữ liệu (Bấm để tùy chỉnh)`;
        }
      } else {
        btn.classList.remove('is-filtered');
        btn.title = `Bấm để tùy chọn các cột hiển thị & copy chủ động (Hiện đang chọn đầy đủ ${totalCols} cột)`;
      }
    }
  }

  // Đồng bộ trạng thái nút Copy thường / Copy chủ động
  if (typeof updateCopySplitButtonsUI === 'function') {
    updateCopySplitButtonsUI();
  }
}

function updateActiveDisplayModalTabUI() {
  const tabColsBtn = document.getElementById('tabBtnActiveCols');
  const tabTargetBtn = document.getElementById('tabBtnActiveTarget');
  const targetStatusBadge = document.getElementById('tabTargetStatusBadge');
  const toggleBtn = document.getElementById('btnToggleTargetData');
  const toggleText = document.getElementById('targetDataToggleText');
  const targetFooterSummary = document.getElementById('activeTargetFooterSummary');

  // Cập nhật nút toggle ở Tab 1
  if (toggleBtn && toggleText) {
    if (tempIsTargetDataFilterEnabled) {
      toggleBtn.classList.add('is-on');
      toggleText.textContent = 'BẬT';
      toggleText.style.color = '#10b981';
    } else {
      toggleBtn.classList.remove('is-on');
      toggleText.textContent = 'TẮT';
      toggleText.style.color = 'var(--text-muted)';
    }
  }

  // Cập nhật tab button Mục tiêu
  if (tabTargetBtn) {
    if (tempIsTargetDataFilterEnabled) {
      tabTargetBtn.classList.remove('is-disabled');
      tabTargetBtn.setAttribute('title', 'Nhấp để chuyển sang tab Hiển thị dữ liệu mục tiêu');
      if (targetStatusBadge) {
        targetStatusBadge.textContent = 'BẬT';
        targetStatusBadge.classList.add('is-on');
      }
    } else {
      tabTargetBtn.classList.add('is-disabled');
      tabTargetBtn.setAttribute('title', 'Tab bị vô hiệu hóa vì nút "Hiện dữ liệu mục tiêu" đang TẮT');
      if (targetStatusBadge) {
        targetStatusBadge.textContent = 'TẮT';
        targetStatusBadge.classList.remove('is-on');
      }
    }
  }

  // Cập nhật tóm tắt ở footer
  if (targetFooterSummary) {
    if (tempIsTargetDataFilterEnabled) {
      targetFooterSummary.innerHTML = `<strong style="color: #10b981;">BẬT</strong> (${tempActiveTargetColIds.size} cột)`;
    } else {
      targetFooterSummary.innerHTML = `<span style="color: var(--text-muted); font-weight: 600;">TẮT</span>`;
    }
  }

  // Cập nhật trạng thái tab đang active
  if (tabColsBtn) tabColsBtn.classList.toggle('active', tempActiveDisplayTab === 'cols');
  if (tabTargetBtn) tabTargetBtn.classList.toggle('active', tempActiveDisplayTab === 'target');

  const paneCols = document.getElementById('paneActiveCols');
  const paneTarget = document.getElementById('paneActiveTarget');
  if (paneCols) paneCols.style.display = (tempActiveDisplayTab === 'cols') ? 'flex' : 'none';
  if (paneTarget) paneTarget.style.display = (tempActiveDisplayTab === 'target') ? 'flex' : 'none';
}

function switchActiveDisplayTab(tabKey) {
  if (tabKey === 'target') {
    if (!tempIsTargetDataFilterEnabled) {
      if (typeof showToast === 'function') {
        showToast('Vui lòng bật nút "Hiện dữ liệu mục tiêu" ở tab Hiển thị theo cột để sử dụng tính năng này!', 'info');
      }
      return;
    }
  }

  tempActiveDisplayTab = tabKey;
  updateActiveDisplayModalTabUI();

  if (tabKey === 'target') {
    const qTarget = document.getElementById('activeTargetColSearchInput')?.value || '';
    renderActiveTargetColList(qTarget);
  } else {
    const qCols = document.getElementById('activeDisplayColSearchInput')?.value || '';
    renderActiveDisplayColList(qCols);
  }
}

function toggleTargetDataFilterMode() {
  tempIsTargetDataFilterEnabled = !tempIsTargetDataFilterEnabled;

  if (!tempIsTargetDataFilterEnabled && tempActiveDisplayTab === 'target') {
    tempActiveDisplayTab = 'cols';
  }

  updateActiveDisplayModalTabUI();

  if (typeof showToast === 'function') {
    if (tempIsTargetDataFilterEnabled) {
      showToast('Đã BẬT "Hiện dữ liệu mục tiêu"! Bạn có thể nhấp vào tab "Hiển thị dữ liệu mục tiêu" để chọn các cột lọc.', 'info');
    } else {
      showToast('Đã TẮT "Hiện dữ liệu mục tiêu". Tab mục tiêu đã được làm mờ.', 'info');
    }
  }
}

function openActiveDisplayModal() {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const wsKey = isRes ? 'restaurant' : 'hotel';
  const totalCols = isRes ? 30 : 28;

  tempActiveDisplayTab = 'cols';
  tempActiveDisplayColIds = (typeof activeDisplayColIds !== 'undefined' && activeDisplayColIds)
    ? new Set(activeDisplayColIds)
    : new Set(Array.from({ length: totalCols }, (_, i) => i));
  // Luôn đảm bảo các cột cố định (Cột 0 + 2 cột Lịch sử lọc) luôn mở
  if (typeof ensureLockedDisplayCols === 'function') {
    ensureLockedDisplayCols(tempActiveDisplayColIds, wsKey);
  } else {
    tempActiveDisplayColIds.add(0);
    tempActiveDisplayColIds.add(isRes ? 28 : 26);
    tempActiveDisplayColIds.add(isRes ? 29 : 27);
  }

  tempIsTargetDataFilterEnabled = (typeof isTargetDataFilterEnabled !== 'undefined')
    ? !!isTargetDataFilterEnabled
    : false;

  tempActiveTargetColIds = new Set();
  if (typeof activeTargetColIds !== 'undefined' && activeTargetColIds) {
    activeTargetColIds.forEach(id => {
      // Chỉ giữ những cột mục tiêu đang có trong tempActiveDisplayColIds
      if (tempActiveDisplayColIds.has(id)) {
        tempActiveTargetColIds.add(id);
      }
    });
  }

  // Cập nhật số lượng cột mặc định trên nút và footer modal
  const defaultColNumEl = document.getElementById('txtDefaultActiveColNum');
  if (defaultColNumEl) defaultColNumEl.textContent = totalCols;
  const totalCountEl = document.getElementById('activeDisplayModalTotalCount');
  if (totalCountEl) totalCountEl.textContent = totalCols;

  const searchColsInput = document.getElementById('activeDisplayColSearchInput');
  if (searchColsInput) searchColsInput.value = '';
  const searchTargetInput = document.getElementById('activeTargetColSearchInput');
  if (searchTargetInput) searchTargetInput.value = '';

  updateActiveDisplayModalTabUI();
  renderActiveDisplayColList('');
  renderActiveTargetColList('');

  const modal = document.getElementById('activeDisplayModal');
  if (modal) modal.classList.add('open');
}

function closeActiveDisplayModal() {
  const modal = document.getElementById('activeDisplayModal');
  if (modal) modal.classList.remove('open');
}

function getActiveDisplayGroupsConfig(isRes) {
  const baseIcon = isRes ? '🍽️' : '🏨';
  const extraTitle = isRes ? '🌐 Nhóm Khác & Địa Chỉ (Cột 24 - 28)' : '🌐 Nhóm Khác & Địa Chỉ (Cột 24 - 26)';
  const historyTitle = isRes ? '📜 Nhóm Lịch Sử Lọc (Cột 29 - 30)' : '📜 Nhóm Lịch Sử Lọc (Cột 27 - 28)';
  return [
    { key: 'base', title: `${baseIcon} Nhóm Thông Tin Cơ Bản (Cột 1 - 7)`, icon: baseIcon },
    { key: 'email', title: '📧 Nhóm Tiến Trình Email (Cột 8 - 15)', icon: '📧' },
    { key: 'zalo', title: '💬 Nhóm Tiến Trình Zalo (Cột 16 - 23)', icon: '💬' },
    { key: 'extra', title: extraTitle, icon: '🌐' },
    { key: 'history', title: historyTitle, icon: '📜' }
  ];
}

function renderActiveDisplayColList(searchQuery = '') {
  const container = document.getElementById('activeDisplayColContainer');
  if (!container) return;

  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const fullSchema = (typeof getActiveDisplayFullSchema === 'function')
    ? getActiveDisplayFullSchema(isRes ? 'restaurant' : 'hotel')
    : (isRes ? SCHEMA_28_RESTAURANT : SCHEMA_26);
  const q = String(searchQuery || '').trim().toLowerCase();

  const groups = getActiveDisplayGroupsConfig(isRes);

  let totalVisible = 0;
  let html = '';

  groups.forEach(grp => {
    const colsInGroup = fullSchema.filter(col => {
      if (col.group !== grp.key) return false;
      if (!q) return true;
      const searchTarget = `${col.id + 1} ${col.name} ${col.badge} ${col.key} ${grp.title}`;
      return (typeof matchVietnameseSearch === 'function')
        ? matchVietnameseSearch(searchTarget, q)
        : searchTarget.toLowerCase().includes(q);
    });

    if (colsInGroup.length === 0) return;
    totalVisible += colsInGroup.length;

    const historyNoteHtml = (grp.key === 'history')
      ? `<span style="font-size: 0.72rem; font-weight: 500; color: var(--text-muted); margin-left: auto;">Chỉ tồn tại trong popup Lịch sử lọc (không hiện trên bảng chính)</span>`
      : '';

    html += `
      <div class="protect-group-box">
        <div class="protect-group-title" style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
          <span>${grp.icon}</span> ${grp.title}
          ${historyNoteHtml}
        </div>
        <div class="protect-grid">
    `;

    colsInGroup.forEach(col => {
      const isLocked = (col.id === 0 || col.group === 'history'); // Cột 0 và 2 cột Lịch sử lọc luôn cố định
      const isChecked = isLocked ? true : tempActiveDisplayColIds.has(col.id);
      const activeClass = isChecked ? ' active' : '';
      const lockedClass = isLocked ? ' is-locked' : '';
      const lockTooltip = (col.group === 'history')
        ? `Cột ${col.name} thuộc nhóm Lịch sử lọc - Luôn mở và ghim cố định (chỉ xuất hiện trong popup Lịch sử lọc)`
        : 'Cột định danh & ghim cố định - Luôn luôn được hiển thị';

      html += `
        <label class="active-col-card${activeClass}${lockedClass}" id="activeColCard_${col.id}" ${isLocked ? `onclick="onLockedColClick(event, ${col.id})"` : ''}>
          <input type="checkbox" class="active-col-cb" data-col-id="${col.id}" ${isChecked ? 'checked' : ''} ${isLocked ? `disabled title="${lockTooltip}"` : `onchange="toggleActiveDisplayCol(${col.id}, this.checked)"`}>
          <div class="protect-col-info">
            <div class="protect-col-name" title="Cột ${col.id + 1}: ${escapeHtml(col.name)}">
              Cột ${col.id + 1}: ${escapeHtml(col.name)}
            </div>
            <div class="protect-col-meta">
              <span class="th-badge b-${col.group}" style="font-size: 0.65rem; padding: 1px 4px;">${col.badge}</span>
              ${isLocked ? `<span class="badge-col-locked" title="${lockTooltip}">📌 Cố định</span>` : ''}
            </div>
          </div>
        </label>
      `;
    });

    html += `
        </div>
      </div>
    `;
  });

  if (totalVisible === 0) {
    html = `<div style="text-align: center; color: var(--text-muted); padding: 30px;">Không tìm thấy cột nào khớp với từ khóa "<strong>${escapeHtml(q)}</strong>"</div>`;
  }

  container.innerHTML = html;

  const countBadge = document.getElementById('activeDisplayModalSelectedCount');
  if (countBadge) countBadge.textContent = tempActiveDisplayColIds.size;
}

function renderActiveTargetColList(searchQuery = '') {
  const container = document.getElementById('activeTargetColContainer');
  if (!container) return;

  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const fullSchema = (typeof getActiveDisplayFullSchema === 'function')
    ? getActiveDisplayFullSchema(isRes ? 'restaurant' : 'hotel')
    : (isRes ? SCHEMA_28_RESTAURANT : SCHEMA_26);
  const q = String(searchQuery || '').trim().toLowerCase();

  const groups = getActiveDisplayGroupsConfig(isRes);

  let totalVisible = 0;
  let html = '';

  groups.forEach(grp => {
    const colsInGroup = fullSchema.filter(col => {
      if (col.group !== grp.key) return false;
      if (!q) return true;
      const searchTarget = `${col.id + 1} ${col.name} ${col.badge} ${col.key} ${grp.title}`;
      return (typeof matchVietnameseSearch === 'function')
        ? matchVietnameseSearch(searchTarget, q)
        : searchTarget.toLowerCase().includes(q);
    });

    if (colsInGroup.length === 0) return;
    totalVisible += colsInGroup.length;

    const historyNoteHtml = (grp.key === 'history')
      ? `<span style="font-size: 0.72rem; font-weight: 500; color: var(--text-muted); margin-left: auto;">Áp dụng cho dữ liệu trong popup Lịch sử lọc</span>`
      : '';

    html += `
      <div class="protect-group-box">
        <div class="protect-group-title" style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
          <span>${grp.icon}</span> ${grp.title}
          ${historyNoteHtml}
        </div>
        <div class="protect-grid">
    `;

    colsInGroup.forEach(col => {
      const isPinned = (col.id === 0 || col.group === 'history');
      const isAvailableInTab1 = isPinned || tempActiveDisplayColIds.has(col.id);
      const isTargetChecked = isAvailableInTab1 && tempActiveTargetColIds.has(col.id);
      const activeClass = isTargetChecked ? ' active' : '';
      const disabledClass = !isAvailableInTab1 ? ' is-disabled-target' : '';

      if (!isAvailableInTab1) {
        html += `
          <label class="active-col-card${disabledClass}" id="activeTargetCard_${col.id}" onclick="onUnavailableTargetColClick(event, ${col.id})" title="Cột này chưa được chọn hiển thị ở Tab 1">
            <input type="checkbox" class="target-col-cb" data-col-id="${col.id}" disabled style="cursor: not-allowed; opacity: 0.35;">
            <div class="protect-col-info">
              <div class="protect-col-name" style="color: var(--text-muted);" title="Cột ${col.id + 1}: ${escapeHtml(col.name)}">
                Cột ${col.id + 1}: ${escapeHtml(col.name)}
              </div>
              <div class="protect-col-meta">
                <span class="badge-col-unavailable">🔒 Chưa bật ở Tab 1</span>
              </div>
            </div>
          </label>
        `;
      } else {
        html += `
          <label class="active-col-card${activeClass}" id="activeTargetCard_${col.id}">
            <input type="checkbox" class="target-col-cb" data-col-id="${col.id}" ${isTargetChecked ? 'checked' : ''} onchange="toggleActiveTargetCol(${col.id}, this.checked)">
            <div class="protect-col-info">
              <div class="protect-col-name" title="Cột ${col.id + 1}: ${escapeHtml(col.name)}">
                Cột ${col.id + 1}: ${escapeHtml(col.name)}
              </div>
              <div class="protect-col-meta">
                <span class="th-badge b-${col.group}" style="font-size: 0.65rem; padding: 1px 4px;">${col.badge}</span>
                ${isPinned ? '<span class="badge-col-locked" title="Cột luôn mở cố định ở Tab 1">📌 Cố định</span>' : ''}
                ${isTargetChecked ? '<span style="color: #10b981; font-weight: 700; font-size: 0.65rem;">🎯 Mục tiêu</span>' : ''}
              </div>
            </div>
          </label>
        `;
      }
    });

    html += `
        </div>
      </div>
    `;
  });

  if (totalVisible === 0) {
    html = `<div style="text-align: center; color: var(--text-muted); padding: 30px;">Không tìm thấy cột nào khớp với từ khóa "<strong>${escapeHtml(q)}</strong>"</div>`;
  }

  container.innerHTML = html;

  updateActiveDisplayModalTabUI();
}

function onLockedColClick(event, colId) {
  event.preventDefault();
  if (typeof showToast !== 'function') return;
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const fullSchema = (typeof getActiveDisplayFullSchema === 'function')
    ? getActiveDisplayFullSchema(isRes ? 'restaurant' : 'hotel')
    : (isRes ? SCHEMA_28_RESTAURANT : SCHEMA_26);
  const col = fullSchema.find(c => c.id === colId);
  if (col && col.group === 'history') {
    showToast(`Cột "${col.name}" thuộc nhóm Lịch sử lọc (chỉ tồn tại trong popup Lịch sử lọc) và được ghim cố định luôn mở!`, 'info');
  } else {
    const col0Label = isRes ? 'Tên nhà hàng' : 'Tên khách sạn';
    showToast(`Cột ${col0Label} là cột định danh và ghim cố định nên luôn luôn được hiển thị!`, 'info');
  }
}

function onUnavailableTargetColClick(event, colId) {
  event.preventDefault();
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const fullSchema = (typeof getActiveDisplayFullSchema === 'function')
    ? getActiveDisplayFullSchema(isRes ? 'restaurant' : 'hotel')
    : (isRes ? SCHEMA_28_RESTAURANT : SCHEMA_26);
  const col = fullSchema.find(c => c.id === colId) || fullSchema[colId];
  const name = col ? col.name : `Cột ${colId + 1}`;
  if (typeof showToast === 'function') {
    showToast(`Cột "${name}" chưa được chọn hiển thị ở Tab 1. Hãy sang Tab "Hiển thị chủ động theo cột" để tích chọn trước!`, 'info');
  }
}

function toggleActiveDisplayCol(colId, isChecked) {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const wsKey = isRes ? 'restaurant' : 'hotel';
  const lockedIds = (typeof getLockedDisplayColIds === 'function')
    ? getLockedDisplayColIds(wsKey)
    : [0, isRes ? 28 : 26, isRes ? 29 : 27];
  if (lockedIds.includes(colId)) return; // Không cho phép bỏ chọn các cột ghim cố định

  if (isChecked) {
    tempActiveDisplayColIds.add(colId);
  } else {
    tempActiveDisplayColIds.delete(colId);
    // Tự động bỏ chọn ở Tab Mục tiêu nếu cột này từng được chọn
    tempActiveTargetColIds.delete(colId);
  }

  // Đảm bảo luôn giữ các cột ghim cố định
  if (typeof ensureLockedDisplayCols === 'function') {
    ensureLockedDisplayCols(tempActiveDisplayColIds, wsKey);
  } else {
    lockedIds.forEach(id => tempActiveDisplayColIds.add(id));
  }

  const card = document.getElementById(`activeColCard_${colId}`);
  if (card) {
    if (isChecked) card.classList.add('active');
    else card.classList.remove('active');
  }

  const countBadge = document.getElementById('activeDisplayModalSelectedCount');
  if (countBadge) countBadge.textContent = tempActiveDisplayColIds.size;

  updateActiveDisplayModalTabUI();
}

function toggleActiveTargetCol(colId, isChecked) {
  if (!tempActiveDisplayColIds.has(colId)) {
    if (typeof showToast === 'function') {
      showToast('Cột này chưa được chọn hiển thị ở Tab 1. Vui lòng bật ở Tab 1 trước!', 'info');
    }
    return;
  }

  if (isChecked) {
    tempActiveTargetColIds.add(colId);
  } else {
    tempActiveTargetColIds.delete(colId);
  }

  const card = document.getElementById(`activeTargetCard_${colId}`);
  if (card) {
    if (isChecked) card.classList.add('active');
    else card.classList.remove('active');
  }

  updateActiveDisplayModalTabUI();
}

function setAllActiveDisplayCols(selectAll) {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const wsKey = isRes ? 'restaurant' : 'hotel';
  const fullSchema = (typeof getActiveDisplayFullSchema === 'function')
    ? getActiveDisplayFullSchema(wsKey)
    : (isRes ? SCHEMA_28_RESTAURANT : SCHEMA_26);
  const lockedIds = (typeof getLockedDisplayColIds === 'function')
    ? getLockedDisplayColIds(wsKey)
    : [0, isRes ? 28 : 26, isRes ? 29 : 27];

  if (selectAll) {
    fullSchema.forEach(c => tempActiveDisplayColIds.add(c.id));
  } else {
    tempActiveDisplayColIds.clear();
    lockedIds.forEach(id => tempActiveDisplayColIds.add(id)); // Luôn giữ cột 0 & 2 cột Lịch sử lọc
    // Các cột khác bị bỏ chọn thì Tab 2 cũng bị loại trừ
    for (const id of Array.from(tempActiveTargetColIds)) {
      if (!lockedIds.includes(id)) tempActiveTargetColIds.delete(id);
    }
  }

  const q = document.getElementById('activeDisplayColSearchInput')?.value || '';
  renderActiveDisplayColList(q);
  updateActiveDisplayModalTabUI();
}

function resetDefaultActiveDisplayCols() {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const totalCols = isRes ? 30 : 28;
  tempActiveDisplayColIds = new Set(Array.from({ length: totalCols }, (_, i) => i));
  const q = document.getElementById('activeDisplayColSearchInput')?.value || '';
  renderActiveDisplayColList(q);
  updateActiveDisplayModalTabUI();
  if (typeof showToast === 'function') {
    showToast(`Đã chọn đầy đủ ${totalCols} cột chuẩn (bao gồm 2 cột Lịch sử lọc). Bấm Áp Dụng để xác nhận!`, 'info');
  }
}

function setAllActiveTargetCols(selectAll) {
  if (selectAll) {
    // Chỉ chọn các cột đang được tích chọn ở Tab 1
    tempActiveDisplayColIds.forEach(id => tempActiveTargetColIds.add(id));
  } else {
    tempActiveTargetColIds.clear();
  }

  const q = document.getElementById('activeTargetColSearchInput')?.value || '';
  renderActiveTargetColList(q);
  updateActiveDisplayModalTabUI();
}

function filterActiveDisplayColList(query) {
  renderActiveDisplayColList(query);
}

function filterActiveTargetColList(query) {
  renderActiveTargetColList(query);
}

function applyActiveDisplaySelection() {
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const wsKey = isRes ? 'restaurant' : 'hotel';
  const totalCols = isRes ? 30 : 28;
  const mainCols = isRes ? 28 : 26;

  // Đảm bảo luôn có các cột ghim cố định (Cột 0 + 2 cột Lịch sử lọc)
  if (typeof ensureLockedDisplayCols === 'function') {
    ensureLockedDisplayCols(tempActiveDisplayColIds, wsKey);
  } else {
    tempActiveDisplayColIds.add(0);
    tempActiveDisplayColIds.add(mainCols);
    tempActiveDisplayColIds.add(mainCols + 1);
  }
  activeDisplayColIds = new Set(tempActiveDisplayColIds);

  isTargetDataFilterEnabled = tempIsTargetDataFilterEnabled;

  // Lọc chỉ giữ những target col có trong activeDisplayColIds
  activeTargetColIds = new Set();
  tempActiveTargetColIds.forEach(id => {
    if (activeDisplayColIds.has(id)) {
      activeTargetColIds.add(id);
    }
  });

  try {
    localStorage.setItem(`active_display_col_ids_${wsKey}`, JSON.stringify(Array.from(activeDisplayColIds)));
    localStorage.setItem(`is_target_data_filter_enabled_${wsKey}`, String(isTargetDataFilterEnabled));
    localStorage.setItem(`active_target_col_ids_${wsKey}`, JSON.stringify(Array.from(activeTargetColIds)));
    if (!isRes) {
      localStorage.setItem('active_display_col_ids', JSON.stringify(Array.from(activeDisplayColIds)));
      localStorage.setItem('is_target_data_filter_enabled', String(isTargetDataFilterEnabled));
      localStorage.setItem('active_target_col_ids', JSON.stringify(Array.from(activeTargetColIds)));
    }
  } catch (e) {
    console.warn('Lỗi khi lưu cấu hình hiển thị chủ động vào localStorage:', e);
  }

  // Cập nhật giao diện nút bên ngoài & trạng thái nút Copy thường / Copy chủ động / Xuất file excel
  updateActiveDisplayButtonUI();
  if (typeof updateExportSplitButtonUI === 'function') {
    updateExportSplitButtonUI();
  }

  // Áp dụng bộ lọc và render lại bảng chính
  if (typeof applyFilters === 'function') {
    applyFilters();
  }
  if (typeof renderTable === 'function') {
    renderTable();
  }

  closeActiveDisplayModal();

  const colCount = activeDisplayColIds.size;
  const targetCount = activeTargetColIds.size;

  if (typeof showToast === 'function') {
    if (isTargetDataFilterEnabled && targetCount > 0) {
      const copyHint = colCount < totalCols ? 'Có thể dùng Copy chủ động!' : 'Copy thường giữ đủ cột.';
      showToast(`Đã áp dụng: Chọn ${colCount}/${totalCols} cột & lọc theo ${targetCount} cột mục tiêu! (${copyHint})`, 'success');
    } else if (isTargetDataFilterEnabled && targetCount === 0) {
      showToast(`Đã áp dụng chọn ${colCount}/${totalCols} cột. (Chưa chọn cột mục tiêu nào ở Tab 2)`, 'info');
    } else if (colCount === totalCols) {
      showToast(`Đã chọn đầy đủ ${totalCols}/${totalCols} cột (bảng chính hiển thị ${mainCols} cột)!`, 'success');
    } else {
      showToast(`Đã áp dụng chọn ${colCount}/${totalCols} cột! Bạn có thể chọn "Copy chủ động" tại mũi tên nút Copy Dữ Liệu.`, 'success');
    }
  }
}

function evaluateSmartFiltersOnDataset() {
  evaluatePassiveProtectionOnDataset();

  const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
  const targetSet = new Set(targetItems);

  let protectedOnlyCount = 0;
  let dualCount = 0;
  let warnedCount = 0;

  hotelDataset.forEach(item => {
    if (!targetSet.has(item)) {
      item.isSmartProtected = false;
      item.matchedProtectKw = '';
      item.matchedWarnKw = '';
      item.isSmartDual = false;
      item.isSmartWarned = false;
      return;
    }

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
  document.getElementById('smartStatTotal').textContent = targetItems.length.toLocaleString();
  document.getElementById('smartStatProtected').textContent = protectedOnlyCount.toLocaleString();

  const dualElem = document.getElementById('smartStatDual');
  const dualWrap = document.getElementById('smartStatDualWrap');
  if (dualElem && dualWrap) {
    dualElem.textContent = dualCount.toLocaleString();
    dualWrap.style.display = dualCount > 0 ? 'inline-block' : 'none';
  }

  document.getElementById('smartStatWarned').textContent = warnedCount.toLocaleString();
  
  // Số dòng thực tế có thể xóa (Loại trừ dòng có từ khóa bảo vệ VÀ dòng có bảo vệ thụ động tối cao)
  const trulyDeletableCount = hotelDataset.filter(i => targetSet.has(i) && i.isSmartWarned && !i.isSmartProtected && !i.isPassiveProtected).length;
  document.getElementById('deleteWarnedCount').textContent = trulyDeletableCount.toLocaleString();
}

// DELETE WARNED ROWS FUNCTION
function deleteWarnedRows() {
  const targetItems = (typeof getMainActiveDataset === 'function') ? getMainActiveDataset() : hotelDataset;
  const targetSet = new Set(targetItems);
  // Các dòng thực sự có thể xóa: Thuộc bảng chính VÀ Bị cảnh báo VÀ KHÔNG được bảo vệ từ khóa VÀ KHÔNG được bảo vệ thụ động tối cao
  const warnedItems = hotelDataset.filter(i => targetSet.has(i) && i.isSmartWarned && !i.isSmartProtected && !i.isPassiveProtected);
  if (warnedItems.length === 0) {
    const shieldedCount = hotelDataset.filter(i => targetSet.has(i) && i.isSmartWarned && (i.isSmartProtected || i.isPassiveProtected)).length;
    if (shieldedCount > 0) {
      showToast(`Toàn bộ ${shieldedCount} dòng dính từ khóa cảnh báo đều có khiên bảo vệ (từ khóa hoặc thụ động 🛡️), quyền hạn tối cao không cho phép xóa!`, 'info');
    } else {
      showToast('Không có dòng nào bị cảnh báo để xóa!', 'warning');
    }
    return;
  }

  const totalPassiveProtected = hotelDataset.filter(i => targetSet.has(i) && i.isPassiveProtected).length;
  const totalSmartProtected = hotelDataset.filter(i => targetSet.has(i) && i.isSmartProtected).length;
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

    const deletableSet = new Set(warnedItems);
    const beforeCount = hotelDataset.length;
    hotelDataset = hotelDataset.filter(i => !deletableSet.has(i));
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
function populateProvinceDropdown() {
  const container = document.getElementById('provinceCheckboxList');
  if (!container) return;

  const provCountMap = new Map();
  if (typeof PROVINCES_63 !== 'undefined' && Array.isArray(PROVINCES_63)) {
    PROVINCES_63.forEach(p => provCountMap.set(p.name, 0));
  }

  // Đếm số lượng cơ sở thuộc từng tỉnh thành trong bộ dữ liệu hiện tại (theo ngữ cảnh bộ lọc trừ tỉnh thành)
  const provSource = (typeof getFilteredDatasetForContext === 'function')
    ? getFilteredDatasetForContext({ ignoreProvince: true })
    : ((typeof hotelDataset !== 'undefined' && Array.isArray(hotelDataset)) ? hotelDataset : []);

  if (provSource.length > 0) {
    const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');

    // Bảng tra cứu nhanh tên tỉnh thành và bí danh
    const lookup = new Map();
    const specialAliases = {
      'TP. Hồ Chí Minh': ['ho chi minh', 'tp.hcm', 'tphcm', 'sai gon', 'hcm'],
      'Bà Rịa - Vũng Tàu': ['ba ria', 'vung tau', 'ba ria - vung tau'],
      'Thừa Thiên Huế': ['thua thien hue', 'hue'],
      'Khánh Hòa': ['khanh hoa', 'nha trang'],
      'Kiên Giang': ['kien giang', 'phu quoc'],
      'Lâm Đồng': ['lam dong', 'da lat']
    };

    if (typeof PROVINCES_63 !== 'undefined') {
      PROVINCES_63.forEach(p => {
        const norm = (typeof normalizeProvinceName === 'function') ? normalizeProvinceName(p.name) : p.name.toLowerCase();
        lookup.set(norm, p.name);
        if (p.aliases) {
          p.aliases.forEach(a => {
            const aNorm = (typeof removeVietnameseTones === 'function') ? removeVietnameseTones(a).toLowerCase() : a.toLowerCase();
            lookup.set(aNorm, p.name);
          });
        }
      });
    }

    for (const [pName, aliases] of Object.entries(specialAliases)) {
      aliases.forEach(a => {
        const aNorm = (typeof removeVietnameseTones === 'function') ? removeVietnameseTones(a).toLowerCase() : a.toLowerCase();
        lookup.set(aNorm, pName);
      });
    }

    provSource.forEach(item => {
      // 1. Ở Tab Nhà hàng: ưu tiên đọc cột 26 (Tỉnh thành trích xuất sẵn)
      const directProv = (isRestaurant && item.cells && item.cells[26]) ? String(item.cells[26]).trim() : '';
      if (directProv && provCountMap.has(directProv)) {
        provCountMap.set(directProv, provCountMap.get(directProv) + 1);
        return;
      }

      // 2. Tra cứu nhanh qua địa chỉ (cột 24)
      const addr = String((item.cells && item.cells[24]) || item.address || '').trim();
      if (!addr) return;

      const seg = (typeof extractProvinceFromAddress === 'function') ? extractProvinceFromAddress(addr) : '';
      if (seg) {
        const normSeg = (typeof normalizeProvinceName === 'function') ? normalizeProvinceName(seg) : seg.toLowerCase();
        let matchedName = lookup.get(normSeg);
        if (!matchedName) {
          for (const [k, v] of lookup.entries()) {
            if (normSeg === k || normSeg.includes(k) || k.includes(normSeg)) {
              matchedName = v;
              break;
            }
          }
        }
        if (matchedName && provCountMap.has(matchedName)) {
          provCountMap.set(matchedName, provCountMap.get(matchedName) + 1);
          return;
        }
      }

      // 3. Fallback: isAddressMatchingProvince
      if (typeof isAddressMatchingProvince === 'function' && typeof PROVINCES_63 !== 'undefined') {
        for (const p of PROVINCES_63) {
          if (isAddressMatchingProvince(addr, p.name)) {
            provCountMap.set(p.name, provCountMap.get(p.name) + 1);
            break;
          }
        }
      }
    });
  }

  if (typeof PROVINCES_63 === 'undefined' || !Array.isArray(PROVINCES_63)) return;

  container.innerHTML = PROVINCES_63.map((p) => {
    const isChecked = (typeof selectedProvinces !== 'undefined' && selectedProvinces && selectedProvinces.has(p.name));
    const count = provCountMap.get(p.name) || 0;
    return `
      <label class="province-item-label" data-province-name="${escapeHtml(p.name.toLowerCase())}" data-province-full="${escapeHtml(p.name)}">
        <div class="province-item-content">
          <input type="checkbox" value="${escapeHtml(p.name)}" ${isChecked ? 'checked' : ''} onchange="onProvinceCheckboxChange(event)">
          <span class="province-name-text">${escapeHtml(p.name)}</span>
        </div>
        <span class="province-count-badge">(${count})</span>
      </label>
    `;
  }).join('');

  updateProvinceTriggerButton();
}

function initProvinceList() {
  populateProvinceDropdown();
}

function toggleProvinceDropdown(event) {
  event.stopPropagation();
  if (typeof closeCategoryDropdown === 'function') closeCategoryDropdown();
  const panel = document.getElementById('provinceDropdownPanel');
  const isVisible = panel.style.display === 'flex';
  panel.style.display = isVisible ? 'none' : 'flex';
  if (!isVisible) {
    const searchInput = document.getElementById('provinceSearchInput');
    if (searchInput) {
      searchInput.value = '';
      filterProvinceCheckboxList();
      searchInput.focus();
    }
  }
}

function closeProvinceDropdown() {
  const panel = document.getElementById('provinceDropdownPanel');
  if (panel && panel.style.display !== 'none') {
    panel.style.display = 'none';
    applyFilters();
  }
}

document.addEventListener('click', (e) => {
  const wrapper = document.getElementById('provincePickerWrapper');
  if (wrapper && !wrapper.contains(e.target)) {
    closeProvinceDropdown();
  }

  const catWrapper = document.getElementById('categoryPickerWrapper');
  if (catWrapper && !catWrapper.contains(e.target)) {
    closeCategoryDropdown();
  }

  const colWrapper = document.getElementById('mainSearchColSelector');
  const colMenu = document.getElementById('mainSearchColMenu');
  if (colWrapper && colMenu) {
    if (!e.target || (!colWrapper.contains(e.target) && (!e.target.closest || !e.target.closest('#mainSearchColSelector')))) {
      colMenu.style.display = 'none';
    }
  }
});

let provinceSearchDebounceTimer = null;

function onProvinceSearchInput(event) {
  if (provinceSearchDebounceTimer) {
    clearTimeout(provinceSearchDebounceTimer);
  }
  provinceSearchDebounceTimer = setTimeout(() => {
    filterProvinceCheckboxList();
  }, 100);
}

function filterProvinceCheckboxList() {
  const input = document.getElementById('provinceSearchInput');
  const rawQ = input ? input.value : '';
  const q = rawQ.trim().toLowerCase();
  const items = document.querySelectorAll('#provinceCheckboxList .province-item-label');
  const stripTones = (typeof removeVietnameseTones === 'function') ? removeVietnameseTones : (s => s);
  const qNoTone = stripTones(q);

  items.forEach(item => {
    if (!q) {
      item.style.display = 'flex';
      return;
    }
    const pFull = item.getAttribute('data-province-full') || item.getAttribute('data-province-name') || '';
    const pTrim = pFull.trim().toLowerCase();
    const pTrimNoTone = stripTones(pTrim);

    let match = false;
    if (q.length === 1) {
      // 1 ký tự: hiện lên toàn bộ những tỉnh thành có chữ đó đứng ở đầu câu, không phân biệt hoa thường
      match = pTrim.startsWith(q) || pTrimNoTone.startsWith(qNoTone) ||
              pTrim.replace(/^tp\.\s*/i, '').startsWith(q) || pTrimNoTone.replace(/^tp\.\s*/i, '').startsWith(qNoTone);
    } else {
      // Từ 2 ký tự trở lên: các tỉnh thành bao gồm các ký tự được viết dính liền nhau giống ô tìm kiếm
      match = pTrim.includes(q) || pTrimNoTone.includes(qNoTone);
    }

    if (match) {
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
  currentPage = 1;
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
  currentPage = 1;
  updateProvinceTriggerButton();
  applyFilters();
}

function updateProvinceTriggerButton() {
  const btn = document.getElementById('provincePickerBtn');
  const label = document.getElementById('provinceBtnLabel');
  const badge = document.getElementById('provinceSelectedCountBadge');
  if (!btn || !label) return;
  const count = selectedProvinces.size;

  if (badge) badge.textContent = `${count}/63`;

  if (count === 0) {
    label.textContent = `📍 Chọn Tỉnh thành (0)`;
    btn.classList.remove('has-selected');
    btn.title = 'Chọn Tỉnh thành';
  } else if (count === 63) {
    label.textContent = `📍 Tỉnh thành: Tất cả (63)`;
    btn.classList.add('has-selected');
    btn.title = 'Tất cả 63 tỉnh thành';
  } else if (count <= 2) {
    const names = Array.from(selectedProvinces).join(', ');
    label.textContent = `📍 ${names}`;
    btn.classList.add('has-selected');
    btn.title = names;
  } else {
    const first = Array.from(selectedProvinces)[0];
    label.textContent = `📍 ${first} (+${count - 1})`;
    btn.classList.add('has-selected');
    btn.title = Array.from(selectedProvinces).join(', ');
  }
}

// ========================================================
// CATEGORY PICKER LOGIC (CHỌN LOẠI HÌNH CATEGORY)
// ========================================================
function populateCategoryDropdown() {
  const container = document.getElementById('categoryCheckboxList');
  if (!container) return;

  const catCountMap = new Map();
  let emptyCount = 0;

  const catSource = (typeof getFilteredDatasetForContext === 'function')
    ? getFilteredDatasetForContext({ ignoreCategory: true })
    : ((typeof hotelDataset !== 'undefined' && Array.isArray(hotelDataset)) ? hotelDataset : []);

  if (Array.isArray(catSource)) {
    catSource.forEach(item => {
      const val = (item.cells && item.cells[3] !== undefined && item.cells[3] !== null) 
        ? String(item.cells[3]).trim() 
        : '';
      if (!val || val === '-' || val === '') {
        emptyCount++;
      } else {
        catCountMap.set(val, (catCountMap.get(val) || 0) + 1);
      }
    });
  }

  const catList = Array.from(catCountMap.keys()).sort((a, b) => a.localeCompare(b, 'vi'));
  const totalCats = catList.length + (emptyCount > 0 ? 1 : 0);

  if (typeof selectedCategories === 'undefined' || !selectedCategories) {
    selectedCategories = new Set();
  }

  if (!hotelDataset || hotelDataset.length === 0) {
    selectedCategories.clear();
  }

  if (totalCats === 0) {
    container.innerHTML = '<div style="padding: 10px; color: var(--text-muted); font-size: 0.8rem; text-align: center;">Chưa có dữ liệu loại hình</div>';
  } else {
    let html = '';

    // 1. Thêm lựa chọn "Rỗng" nếu có dữ liệu không có category
    if (emptyCount > 0) {
      const isChecked = selectedCategories.has('__EMPTY__');
      html += `
        <label class="category-item-label category-item-empty" data-category-name="rỗng" data-category-full="Rỗng">
          <div class="category-item-content">
            <input type="checkbox" value="__EMPTY__" ${isChecked ? 'checked' : ''} onchange="onCategoryCheckboxChange(event)">
            <span class="category-name-text" style="font-style: italic; color: var(--text-muted);">Rỗng</span>
          </div>
          <span class="category-count-badge">(${emptyCount})</span>
        </label>
      `;
    }

    // 2. Thêm các category thực tế có dữ liệu kèm con số đếm cố định bên phải "(n)"
    catList.forEach(cat => {
      const isChecked = selectedCategories.has(cat);
      const count = catCountMap.get(cat) || 0;
      html += `
        <label class="category-item-label" data-category-name="${escapeHtml(cat.toLowerCase())}" data-category-full="${escapeHtml(cat)}">
          <div class="category-item-content">
            <input type="checkbox" value="${escapeHtml(cat)}" ${isChecked ? 'checked' : ''} onchange="onCategoryCheckboxChange(event)">
            <span class="category-name-text">${escapeHtml(cat)}</span>
          </div>
          <span class="category-count-badge">(${count})</span>
        </label>
      `;
    });

    container.innerHTML = html;
  }

  updateCategoryTriggerButton(totalCats);
}

function toggleCategoryDropdown(event) {
  if (event) event.stopPropagation();
  if (typeof closeProvinceDropdown === 'function') closeProvinceDropdown();
  const panel = document.getElementById('categoryDropdownPanel');
  if (!panel) return;
  const isVisible = panel.style.display === 'flex';
  panel.style.display = isVisible ? 'none' : 'flex';
  if (!isVisible) {
    const searchInput = document.getElementById('categorySearchInput');
    if (searchInput) {
      searchInput.value = '';
      filterCategoryCheckboxList();
      searchInput.focus();
    }
  }
}

function closeCategoryDropdown() {
  const panel = document.getElementById('categoryDropdownPanel');
  if (panel && panel.style.display !== 'none') {
    panel.style.display = 'none';
    applyFilters();
  }
}

let categorySearchDebounceTimer = null;

function onCategorySearchInput(event) {
  if (categorySearchDebounceTimer) {
    clearTimeout(categorySearchDebounceTimer);
  }
  categorySearchDebounceTimer = setTimeout(() => {
    filterCategoryCheckboxList();
  }, 100);
}

function filterCategoryCheckboxList() {
  const input = document.getElementById('categorySearchInput');
  const rawQ = input ? input.value : '';
  const q = rawQ.trim().toLowerCase();
  const items = document.querySelectorAll('#categoryCheckboxList .category-item-label');
  const stripTones = (typeof removeVietnameseTones === 'function') ? removeVietnameseTones : (s => s);
  const qNoTone = stripTones(q);

  items.forEach(item => {
    if (!q) {
      item.style.display = 'flex';
      return;
    }
    const catFull = item.getAttribute('data-category-full') || item.getAttribute('data-category-name') || '';
    const catTrim = catFull.trim().toLowerCase();
    const catTrimNoTone = stripTones(catTrim);

    let match = false;
    if (q.length === 1) {
      // 1 ký tự: hiện lên toàn bộ những category có chữ đó đứng ở đầu câu, không phân định hoa thường
      match = catTrim.startsWith(q) || catTrimNoTone.startsWith(qNoTone);
    } else {
      // Từ 2 ký tự trở lên: các category bao gồm các ký tự được viết dính liền nhau giống ô tìm kiếm
      match = catTrim.includes(q) || catTrimNoTone.includes(qNoTone);
    }

    if (match) {
      item.style.display = 'flex';
    } else {
      item.style.display = 'none';
    }
  });
}

function onCategoryCheckboxChange(event) {
  clearForceVisibleFlags();
  const catName = event.target.value;
  if (typeof selectedCategories === 'undefined' || !selectedCategories) {
    selectedCategories = new Set();
  }
  if (event.target.checked) {
    selectedCategories.add(catName);
  } else {
    selectedCategories.delete(catName);
  }
  currentPage = 1;
  updateCategoryTriggerButton();
  applyFilters();
}

function selectAllCategories(select) {
  clearForceVisibleFlags();
  const checkboxes = document.querySelectorAll('#categoryCheckboxList input[type="checkbox"]');
  if (typeof selectedCategories === 'undefined' || !selectedCategories) {
    selectedCategories = new Set();
  }
  selectedCategories.clear();
  checkboxes.forEach(cb => {
    cb.checked = select;
    if (select) selectedCategories.add(cb.value);
  });
  currentPage = 1;
  updateCategoryTriggerButton();
  applyFilters();
}

function updateCategoryTriggerButton(totalCats) {
  const btn = document.getElementById('categoryPickerBtn');
  const label = document.getElementById('categoryBtnLabel');
  const badge = document.getElementById('categorySelectedCountBadge');
  if (!btn || !label) return;

  const count = (typeof selectedCategories !== 'undefined' && selectedCategories) ? selectedCategories.size : 0;

  if (typeof totalCats === 'undefined') {
    const checkboxes = document.querySelectorAll('#categoryCheckboxList input[type="checkbox"]');
    totalCats = checkboxes.length;
  }

  if (badge) {
    badge.textContent = `${count}/${totalCats}`;
  }

  const selectedArray = (typeof selectedCategories !== 'undefined' && selectedCategories) ? Array.from(selectedCategories) : [];
  const displaySelectedNames = selectedArray.map(c => c === '__EMPTY__' ? 'Rỗng' : c);

  if (count === 0) {
    label.innerHTML = '<span class="cat-text">Chọn loại hình Category</span>';
    btn.classList.remove('has-selected');
    btn.title = 'Chọn loại hình Category';
  } else if (totalCats > 0 && count === totalCats) {
    label.innerHTML = `<span class="cat-text">Category: Tất cả (${count})</span>`;
    btn.classList.add('has-selected');
    btn.title = `Đã chọn tất cả ${count} loại hình Category: ${displaySelectedNames.join(', ')}`;
  } else if (count === 1) {
    const name = displaySelectedNames[0];
    label.innerHTML = `<span class="cat-text">${escapeHtml(name)}</span>`;
    btn.classList.add('has-selected');
    btn.title = name;
  } else if (count === 2) {
    const name1 = displaySelectedNames[0];
    const name2 = displaySelectedNames[1];
    label.innerHTML = `<span class="cat-text">${escapeHtml(name1)}, ${escapeHtml(name2)}</span>`;
    btn.classList.add('has-selected');
    btn.title = `${name1}, ${name2}`;
  } else {
    // Nhiều hơn 2 category: ký hiệu (+n) với n là số lượng category ở đằng sau
    const first = displaySelectedNames[0];
    const remainCount = count - 1;
    label.innerHTML = `<span class="cat-text">${escapeHtml(first)}</span><span class="cat-suffix"> (+${remainCount})</span>`;
    btn.classList.add('has-selected');
    btn.title = displaySelectedNames.join(', ');
  }
}

// ========================================================
// DROPDOWN FILTERS & TÌM KIẾM
// ========================================================
function populateDropdownFilters() {
  const staffSelect = document.getElementById('filterStaff');
  const staffs = new Set();

  hotelDataset.forEach(item => {
    if (item.cells && item.cells[6]) staffs.add(item.cells[6]);
  });

  if (staffSelect) {
    staffSelect.innerHTML = '<option value="">-- Tất cả NV gọi --</option>' + 
      Array.from(staffs).sort().map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
    if (filterStaffVal) staffSelect.value = filterStaffVal;
  }

  // Cập nhật danh sách loại hình Category theo dữ liệu mới
  populateCategoryDropdown();
  // Cập nhật danh sách 63 Tỉnh thành kèm số lượng bản ghi
  if (typeof populateProvinceDropdown === 'function') {
    populateProvinceDropdown();
  }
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
  clearForceVisibleFlags();
  currentPage = 1;
  applyFilters();
}

// ========================================================
// QUẢN LÝ TRẠNG THÁI CUỘN & CHỌN DỮ LIỆU ĐỘC LẬP THEO TỪNG TAB BẢNG CHÍNH
// ========================================================

function createDefaultMainTabState() {
  return {
    selectedIds: new Set(),
    scrollTop: 0,
    scrollLeft: 0,
    windowScrollY: 0,
    currentPage: 1
  };
}

const mainTableTabStates = {
  all: createDefaultMainTabState(),
  'passive-protect': createDefaultMainTabState(),
  duplicate: createDefaultMainTabState(),
  'passive-filter': createDefaultMainTabState(),
  selected: createDefaultMainTabState()
};

function getMainTabState(tabKey) {
  const k = tabKey || 'all';
  if (!mainTableTabStates[k]) {
    mainTableTabStates[k] = createDefaultMainTabState();
  }
  return mainTableTabStates[k];
}

function saveCurrentMainTabState() {
  const currentTab = currentFilter || 'all';
  const state = getMainTabState(currentTab);

  if (typeof mainTableBulkManager !== 'undefined' && mainTableBulkManager) {
    state.selectedIds = new Set(mainTableBulkManager.selectedIds);
  }

  state.currentPage = currentPage || 1;

  const container = document.getElementById('tableContainer');
  if (container) {
    state.scrollTop = container.scrollTop || 0;
    state.scrollLeft = container.scrollLeft || 0;
  }
  if (typeof window !== 'undefined') {
    state.windowScrollY = window.scrollY || window.pageYOffset || 0;
  }
}

function restoreMainTableScrollAndSelection() {
  const currentTab = currentFilter || 'all';
  const state = getMainTabState(currentTab);

  if (typeof mainTableBulkManager !== 'undefined' && mainTableBulkManager) {
    mainTableBulkManager.selectedIds = new Set(state.selectedIds);
  }

  const container = document.getElementById('tableContainer');
  if (container) {
    container.scrollTop = state.scrollTop || 0;
    container.scrollLeft = state.scrollLeft || 0;
  }
  if (typeof window !== 'undefined' && state.windowScrollY) {
    window.scrollTo({ top: state.windowScrollY, behavior: 'instant' });
  }

  if (typeof mainTableBulkManager !== 'undefined' && mainTableBulkManager) {
    mainTableBulkManager.syncUI();
  }
}

function restoreMainTabState(targetFilter) {
  const targetTab = targetFilter || 'all';
  const state = getMainTabState(targetTab);

  // 1. Phục hồi danh sách chọn cho tab đích
  if (typeof mainTableBulkManager !== 'undefined' && mainTableBulkManager) {
    // Nếu tab đích là 'selected' và chưa có ID riêng, nhưng tab trước có chọn:
    // sao chép các dòng đã chọn sang tab 'selected' để hiển thị ngay
    if (targetTab === 'selected' && state.selectedIds.size === 0 && mainTableBulkManager.selectedIds.size > 0) {
      state.selectedIds = new Set(mainTableBulkManager.selectedIds);
    }
    mainTableBulkManager.selectedIds = new Set(state.selectedIds);
  }

  // 2. Phục hồi trang hiện tại của tab
  currentPage = state.currentPage || 1;

  // 3. Cập nhật currentFilter và class active trên các filter-pill
  currentFilter = targetTab;
  document.querySelectorAll('.filter-pill').forEach(pill => {
    pill.classList.toggle('active', pill.dataset.filter === targetTab);
  });

  // 4. Áp dụng bộ lọc và render lại bảng
  applyFilters();

  // 5. Phục hồi vị trí cuộn trên container và window
  const container = document.getElementById('tableContainer');
  if (container) {
    container.scrollTop = state.scrollTop || 0;
    container.scrollLeft = state.scrollLeft || 0;
  }
  if (typeof window !== 'undefined' && state.windowScrollY) {
    window.scrollTo({ top: state.windowScrollY, behavior: 'instant' });
  }

  // Khôi phục thêm một lần qua requestAnimationFrame để đảm bảo sau khi DOM render xong
  requestAnimationFrame(() => {
    if (container) {
      container.scrollTop = state.scrollTop || 0;
      container.scrollLeft = state.scrollLeft || 0;
    }
  });

  // 6. Đồng bộ lại trạng thái chọn hàng loạt trên UI
  if (typeof mainTableBulkManager !== 'undefined' && mainTableBulkManager) {
    mainTableBulkManager.syncUI();
  }
}

function purgeInvalidIdsFromMainTabStates() {
  if (typeof hotelDataset === 'undefined' || !Array.isArray(hotelDataset)) return;
  const validIds = new Set(hotelDataset.map(item => String(item.id)));
  for (const tabKey of Object.keys(mainTableTabStates)) {
    const state = mainTableTabStates[tabKey];
    if (state && state.selectedIds) {
      for (const id of Array.from(state.selectedIds)) {
        if (!validIds.has(String(id))) {
          state.selectedIds.delete(id);
        }
      }
    }
  }
}

function setupMainTableScrollListener() {
  const container = document.getElementById('tableContainer');
  if (container && !container._hasScrollPersistenceListener) {
    container._hasScrollPersistenceListener = true;
    container.addEventListener('scroll', () => {
      const state = (typeof getMainTabState === 'function') ? getMainTabState(currentFilter) : null;
      if (state) {
        state.scrollTop = container.scrollTop;
        state.scrollLeft = container.scrollLeft;
      }
    }, { passive: true });
  }

  if (typeof window !== 'undefined' && !window._hasMainTableWindowScrollListener) {
    window._hasMainTableWindowScrollListener = true;
    window.addEventListener('scroll', () => {
      const state = (typeof getMainTabState === 'function') ? getMainTabState(currentFilter) : null;
      if (state) {
        state.windowScrollY = window.scrollY || window.pageYOffset || 0;
      }
    }, { passive: true });
  }
}

function setFilter(filterType) {
  const target = filterType || 'all';
  if (target !== currentFilter) {
    saveCurrentMainTabState();
    restoreMainTabState(target);
  } else {
    applyFilters();
  }
}

// ========================================================
// TÌM KIẾM THEO CỘT CHỈ ĐỊNH TRÊN BẢNG CHÍNH
// ========================================================
function toggleMainSearchColDropdown(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('mainSearchColMenu');
  if (!menu) return;
  const isHidden = menu.style.display === 'none' || !menu.style.display;
  menu.style.display = isHidden ? 'flex' : 'none';
}

function closeMainSearchColDropdown() {
  const menu = document.getElementById('mainSearchColMenu');
  if (menu) menu.style.display = 'none';
}

function selectMainSearchCol(colKey, colLabel) {
  currentMainSearchColumn = colKey;
  const labelEl = document.getElementById('mainSearchColLabel');
  if (labelEl) labelEl.textContent = colLabel;

  document.querySelectorAll('.main-search-col-option').forEach(opt => {
    opt.classList.toggle('active', opt.getAttribute('data-col') === colKey);
  });

  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    if (colKey === 'all') {
      searchInput.placeholder = 'Tìm theo Tên khách sạn, Phone, Email, NV gọi...';
    } else {
      searchInput.placeholder = `Tìm trong cột "${colLabel}"...`;
    }
    searchInput.focus();
  }

  closeMainSearchColDropdown();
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
// LỌC BỊ ĐỘNG DÀNH RIÊNG CHO TAB NHÀ HÀNG (PASSIVE FILTER)
// ========================================================
async function getPassiveFilterKeywordsConfig() {
  if (typeof window !== 'undefined' && window.PASSIVE_FILTER_KEYWORDS) {
    try {
      const resp = await fetch('json/passive_filter_keywords.json?t=' + Date.now());
      if (resp.ok) {
        const data = await resp.json();
        if (data && (data.restaurant_name || data.category || data.address)) {
          window.PASSIVE_FILTER_KEYWORDS = data;
          if (data.protected_keywords) {
            window.PASSIVE_PROTECTED_KEYWORDS = data.protected_keywords;
          }
          return data;
        }
      }
    } catch (e) {}
    return window.PASSIVE_FILTER_KEYWORDS;
  }
  if (typeof PASSIVE_FILTER_KEYWORDS !== 'undefined') {
    return PASSIVE_FILTER_KEYWORDS;
  }
  try {
    const resp = await fetch('json/passive_filter_keywords.json?t=' + Date.now());
    if (resp.ok) {
      const data = await resp.json();
      if (typeof window !== 'undefined') {
        window.PASSIVE_FILTER_KEYWORDS = data;
        if (data && data.protected_keywords) {
          window.PASSIVE_PROTECTED_KEYWORDS = data.protected_keywords;
        }
      }
      return data;
    }
  } catch (e) {}
  return null;
}

async function executePassiveFilter() {
  if (!hotelDataset || hotelDataset.length === 0) {
    if (typeof showToast === 'function') {
      showToast('Chưa có dữ liệu trong bảng để lọc bị động!', 'warning');
    }
    return;
  }

  let totalFiltered = 0;
  let supplierMatchCount = 0;
  let catMatchCount = 0;
  let addrMatchCount = 0;

  const aborted = await ProcessingOverlay.runTask(
    'Đang chạy Lọc bị động',
    'Đang nạp cấu hình từ khóa lọc bị động...',
    hotelDataset.length,
    async (overlay) => {
      const kwConfig = await getPassiveFilterKeywordsConfig();
      if (!kwConfig) {
        if (typeof showToast === 'function') {
          showToast('Không thể nạp file cấu hình từ khóa lọc bị động!', 'error');
        }
        return true;
      }

      const nameKeywords = (kwConfig.restaurant_name && Array.isArray(kwConfig.restaurant_name.keywords))
        ? kwConfig.restaurant_name.keywords
        : [];
      const protectedConfig = kwConfig.protected_keywords
        || (typeof PASSIVE_PROTECTED_KEYWORDS !== 'undefined' ? PASSIVE_PROTECTED_KEYWORDS : null);
      const protectedNameKeywords = (protectedConfig && protectedConfig.restaurant_name && Array.isArray(protectedConfig.restaurant_name.keywords))
        ? protectedConfig.restaurant_name.keywords
        : [];
      const catKeywords = (kwConfig.category && Array.isArray(kwConfig.category.keywords))
        ? kwConfig.category.keywords
        : [];
      const protectedCatKeywords = (protectedConfig && protectedConfig.category && Array.isArray(protectedConfig.category.keywords))
        ? protectedConfig.category.keywords
        : [];
      const addrKeywords = (kwConfig.address && Array.isArray(kwConfig.address.keywords))
        ? kwConfig.address.keywords
        : [];

      // Chuẩn hóa toàn bộ từ khóa 1 lần duy nhất trước vòng lặp (tăng tốc ~30 lần)
      overlay.update({ stage: 'Đang chuẩn hóa bộ từ khóa...', percent: 0 });
      await overlay.yieldToMain();

      const preparedNameKws = prepareNormalizedKeywords(nameKeywords);
      const preparedProtectedKws = prepareNormalizedKeywords(protectedNameKeywords);
      const preparedCatKws = prepareNormalizedKeywords(catKeywords);
      const preparedProtectedCatKws = prepareNormalizedKeywords(protectedCatKeywords);
      const preparedAddrKws = prepareNormalizedKeywords(addrKeywords);

      const nameWarnLabel = kwConfig.restaurant_name?.warning_label || 'Nhà cung cấp không phù hợp';
      const unprotectedWarnLabel = protectedConfig?.restaurant_name?.warning_label || 'Chưa nhận diện loại hình quán ăn (Ưu tiên 3)';
      const catWarnLabel = kwConfig.category?.warning_label || 'Loại hình không phù hợp';
      const catNotFnbWarnLabel = protectedConfig?.category?.warning_label || 'Loại hình không thuộc nhóm F&B';
      const addrWarnLabel = kwConfig.address?.warning_label || 'Địa điểm không phù hợp';

      await overlay.runChunked(hotelDataset, {
        stagePrefix: 'Đang lọc bị động dữ liệu',
        processItem: (item) => {
          item.passiveFilterReasons = [];
          item.isPassiveFiltered = false;

          const rawCatVal = String(item.cells[3] || '').trim();
          const catNameNorm = (rawCatVal === '-' || rawCatVal === '—') ? '' : normalizeVietnameseFast(rawCatVal);
          const resNameNorm = normalizeVietnameseFast(item.cells[0] || '');
          const addrNameNorm = normalizeVietnameseFast(item.cells[24] || '');

          // 1. ƯU TIÊN HÀNG ĐẦU — Cột 3: CategoryName
          //    Thứ tự: Bỏ qua nếu trống -> Danh sách đen (gồm cả phân phối/bán lẻ có chữ F&B) -> Danh sách trắng F&B
          let isCategoryValid = false;
          if (catNameNorm) {
            let matchedCatKw = null;
            if (preparedCatKws.length > 0) {
              for (let i = 0; i < preparedCatKws.length; i++) {
                if (catNameNorm.includes(preparedCatKws[i].norm)) {
                  matchedCatKw = preparedCatKws[i].raw;
                  break;
                }
              }
            }

            if (matchedCatKw) {
              catMatchCount++;
              item.passiveFilterReasons.push({
                type: 'category',
                label: catWarnLabel,
                title: `Loại hình khớp từ khóa cấm: "${matchedCatKw}"`,
                keyword: matchedCatKw
              });
            } else if (preparedProtectedCatKws.length > 0) {
              let matchedProtectedCatKw = null;
              for (let i = 0; i < preparedProtectedCatKws.length; i++) {
                if (catNameNorm.includes(preparedProtectedCatKws[i].norm)) {
                  matchedProtectedCatKw = preparedProtectedCatKws[i].raw;
                  break;
                }
              }
              if (matchedProtectedCatKw) {
                isCategoryValid = true;
              } else {
                catMatchCount++;
                item.passiveFilterReasons.push({
                  type: 'category',
                  label: catNotFnbWarnLabel,
                  title: `Loại hình "${rawCatVal}" không thuộc nhóm nhà hàng, quán ăn, cà phê, trà sữa hoặc mô hình F&B hợp lệ`,
                  keyword: rawCatVal
                });
              }
            } else {
              isCategoryValid = true;
            }
          }

          // 2. Cột 0: Tên nhà hàng (Phương án A)
          //    - Luôn kiểm tra Ưu tiên 1 (từ khóa cấm)
          //    - Nếu CategoryName đã hợp lệ F&B -> bỏ qua Ưu tiên 3 (tránh cảnh báo oan tên riêng)
          //    - Nếu CategoryName trống / không hợp lệ -> chạy đủ Ưu tiên 2 & 3
          let matchedNameKw = null;
          if (resNameNorm && preparedNameKws.length > 0) {
            for (let i = 0; i < preparedNameKws.length; i++) {
              if (resNameNorm.includes(preparedNameKws[i].norm)) {
                matchedNameKw = preparedNameKws[i].raw;
                break;
              }
            }
          }

          if (matchedNameKw) {
            supplierMatchCount++;
            item.passiveFilterReasons.push({
              type: 'supplier',
              label: nameWarnLabel,
              title: `Ưu tiên 1 - Tên nhà hàng khớp từ khóa: "${matchedNameKw}"`,
              keyword: matchedNameKw
            });
          } else if (!isCategoryValid && preparedProtectedKws.length > 0) {
            let matchedProtectedKw = null;
            if (resNameNorm) {
              for (let i = 0; i < preparedProtectedKws.length; i++) {
                if (resNameNorm.includes(preparedProtectedKws[i].norm)) {
                  matchedProtectedKw = preparedProtectedKws[i].raw;
                  break;
                }
              }
            }
            if (!matchedProtectedKw) {
              supplierMatchCount++;
              item.passiveFilterReasons.push({
                type: 'supplier',
                label: unprotectedWarnLabel,
                title: resNameNorm
                  ? 'Ưu tiên 3 - Tên nhà hàng không chứa từ khóa bảo vệ (không xác định được loại hình quán ăn/nhà hàng)'
                  : 'Ưu tiên 3 - Tên nhà hàng trống',
                keyword: ''
              });
            }
          }

          // 3. Kiểm tra Cột 24: Address
          let matchedAddrKw = null;
          if (addrNameNorm && preparedAddrKws.length > 0) {
            for (let i = 0; i < preparedAddrKws.length; i++) {
              if (addrNameNorm.includes(preparedAddrKws[i].norm)) {
                matchedAddrKw = preparedAddrKws[i].raw;
                break;
              }
            }
          }
          if (matchedAddrKw) {
            addrMatchCount++;
            item.passiveFilterReasons.push({
              type: 'address',
              label: addrWarnLabel,
              title: `Địa chỉ khớp từ khóa: "${matchedAddrKw}"`,
              keyword: matchedAddrKw
            });
          }

          if (item.passiveFilterReasons.length > 0) {
            item.isPassiveFiltered = true;
            totalFiltered++;
          }
        }
      });

      overlay.update({ percent: 100, stage: 'Đang cập nhật giao diện kết quả...' });
      await overlay.yieldToMain();
      return false;
    }
  );

  if (aborted) return;

  if (typeof workspaces !== 'undefined' && workspaces.restaurant) {
    workspaces.restaurant.isPassiveFilterRun = true;
  }

  const countEl = document.getElementById('countPassiveFilter');
  if (countEl) countEl.textContent = totalFiltered.toLocaleString();

  setFilter('passive-filter');

  if (typeof showToast === 'function') {
    showToast(`⚡ Đã lọc bị động: ${totalFiltered} cơ sở bị cảnh báo (${supplierMatchCount} nhà cung cấp, ${catMatchCount} loại hình, ${addrMatchCount} địa điểm)!`, 'success');
  }
}

// ========================================================
function getFilteredDatasetForContext(options = {}) {
  if (!hotelDataset || hotelDataset.length === 0) return [];

  const ignoreStatusTab = !!options.ignoreStatusTab;
  const ignoreProvince = !!options.ignoreProvince;
  const ignoreCategory = !!options.ignoreCategory;

  const hasSmartKeywordActive = smartTitleKeywords.length > 0 || smartCategoryKeywords.length > 0 || smartProtectKeywords.length > 0;
  const qLower = searchQuery ? searchQuery.toLowerCase() : '';
  const qNoTone = (qLower && typeof removeVietnameseTones === 'function') ? removeVietnameseTones(qLower) : qLower;
  const qDigits = qLower ? qLower.replace(/[^\d]/g, '') : '';

  return hotelDataset.filter(item => {
    // 1. TÌM KIẾM TỪ KHÓA TRỰC TIẾP (THEO CỘT CHỈ ĐỊNH HOẶC TẤT CẢ)
    if (qLower) {
      const targetCol = (typeof currentMainSearchColumn !== 'undefined') ? currentMainSearchColumn : 'all';
      const match = (typeof isItemMatchingSearch === 'function')
        ? isItemMatchingSearch(item, qLower, qNoTone, qDigits, targetCol)
        : item.cells.some(c => {
            if (typeof matchVietnameseSearch === 'function') {
              return matchVietnameseSearch(c, qLower, qDigits);
            }
            const cellStr = String(c || '').toLowerCase();
            return cellStr.includes(qLower);
          });
      if (!match) return false;
    }

    // 2. BỘ LỌC THEO TAB TRẠNG THÁI (PILLS)
    if (!ignoreStatusTab) {
      if (currentFilter === 'passive-protect' && !item.isPassiveProtected) return false;
      if (currentFilter === 'duplicate' && !item.isDup && !item.isDupFirst) return false;
      if (currentFilter === 'passive-filter' && !item.isPassiveFiltered) return false;
      if (currentFilter === 'selected') {
        const isSelected = (typeof mainTableBulkManager !== 'undefined' && mainTableBulkManager)
          ? mainTableBulkManager.isSelected(item.id)
          : false;
        if (!isSelected) return false;
        return true;
      }
    }

    // 2.1 BỘ LỌC NGUYÊN NHÂN FORMAT (KHI CHỌN QUA NGUYÊN NHÂN DẤU GẠCH HOẶC SAI LOẠI HÌNH)
    if (activeWarningType === 'format' && formatActiveReasonFilter) {
      if (!item.isFormatWarned) return false;
      const isDash = item.formatWarnReason && (item.formatWarnReason.includes('dấu') || item.formatWarnReason.includes('-'));
      if (formatActiveReasonFilter === 'dash') {
        if (!isDash) return false;
        if (dashDupsChecked && !item._isDashDup) return false;
      } else if (formatActiveReasonFilter === 'type') {
        if (isDash) return false;
      }
    }

    // 3. Nếu dòng này được chỉ định khôi phục hiển thị trực tiếp từ lịch sử
    if (item._forceVisible) return true;

    // 4. BỘ LỌC 63 TỈNH THÀNH (Chỉ tập trung duy nhất vào cột Address, ẩn toàn bộ địa chỉ khác tỉnh thành đã chọn)
    if (!ignoreProvince && selectedProvinces.size > 0) {
      const address = String(item.cells[24] || '').trim();
      const matchesAnyProvince = Array.from(selectedProvinces).some(pName => {
        return isAddressMatchingProvince(address, pName);
      });

      if (!matchesAnyProvince) return false;
    }

    // 5. BỘ LỌC NHÂN VIÊN & LOẠI HÌNH (Staff & Category filter)
    if (filterStaffVal && item.cells[6] !== filterStaffVal) return false;
    if (!ignoreCategory) {
      if (typeof selectedCategories !== 'undefined' && selectedCategories && selectedCategories.size > 0) {
        const itemCat = String((item.cells && item.cells[3]) || '').trim();
        const isEmpty = (!itemCat || itemCat === '-' || itemCat === '');
        const matched = (isEmpty && selectedCategories.has('__EMPTY__')) || (!isEmpty && selectedCategories.has(itemCat));
        if (!matched) return false;
      } else if (filterCategoryVal && item.cells[3] !== filterCategoryVal) {
        return false;
      }
    }

    // 5.1 BỘ LỌC DỮ LIỆU MỤC TIÊU (HIỂN THỊ DỮ LIỆU MỤC TIÊU)
    if (typeof isTargetDataFilterEnabled !== 'undefined' && isTargetDataFilterEnabled && typeof activeTargetColIds !== 'undefined' && activeTargetColIds && activeTargetColIds.size > 0) {
      const mainColLimit = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant') ? 28 : 26;
      const applicableMainTargets = Array.from(activeTargetColIds).filter(colId =>
        colId < mainColLimit && (!activeDisplayColIds || activeDisplayColIds.has(colId))
      );
      if (applicableMainTargets.length > 0) {
        let hasTargetData = false;
        for (const colId of applicableMainTargets) {
          const cellVal = item.cells[colId];
          if (cellVal !== undefined && cellVal !== null) {
            const s = String(cellVal).trim();
            if (s !== '' && s !== '-') {
              hasTargetData = true;
              break;
            }
          }
        }
        if (!hasTargetData) return false;
      }
    }

    // 6. Smart Filter mode: "keep_only"
    if (hasSmartKeywordActive && smartFilterMode === 'keep_only') {
      if (!item.isSmartWarned && !item.isSmartProtected) return false;
    }

    return true;
  });
}

// ========================================================
// ÁP DỤNG TẤT CẢ BỘ LỌC (SMART KEYWORDS + TỈNH THÀNH + PILLS)
// ========================================================
function applyFilters() {
  const staffElem = document.getElementById('filterStaff');
  filterStaffVal = staffElem ? staffElem.value : '';
  const catElem = document.getElementById('filterCategory');
  filterCategoryVal = catElem ? catElem.value : '';
  const searchElem = document.getElementById('searchInput');
  if (searchElem) {
    searchQuery = searchElem.value.trim().toLowerCase();
  }

  if (hotelDataset.length === 0) {
    displayedDataset = [];
    document.getElementById('emptyState').style.display = 'flex';
    document.getElementById('dataTable').style.display = 'none';
    document.getElementById('paginationBar').style.display = 'none';
    document.getElementById('smartStatDisplay').textContent = '0';
    if (typeof updateGeneralStats === 'function') updateGeneralStats();
    return;
  }

  displayedDataset = getFilteredDatasetForContext();

  // Gom nhóm và sắp xếp các cơ sở trùng nhau kề sát nhau khi kiểm tra trùng dấu (-)
  if (activeWarningType === 'format' && formatActiveReasonFilter === 'dash' && dashDupsChecked) {
    displayedDataset.sort((a, b) => {
      const gA = a._dashGroupNum || 999999;
      const gB = b._dashGroupNum || 999999;
      if (gA !== gB) return gA - gB;
      if (a._dashIsFirst !== b._dashIsFirst) return a._dashIsFirst ? -1 : 1;
      return (a.originalStt || 0) - (b.originalStt || 0);
    });
  }

  // Sắp xếp bị động chỉ trong tab Trùng: Gốc và các dòng Trùng của gốc đó nằm cạnh nhau
  if (currentFilter === 'duplicate') {
    displayedDataset.sort((a, b) => {
      const rootA = (typeof getDupRootStt === 'function')
        ? getDupRootStt(a)
        : (a.dupPhoneFirstStt || a.dupEmailFirstStt || a.dupAddressFirstStt || a.dupNameFirstStt || a.dupRootStt || (a.isDupFirst ? a.originalStt : a.originalStt));
      const rootB = (typeof getDupRootStt === 'function')
        ? getDupRootStt(b)
        : (b.dupPhoneFirstStt || b.dupEmailFirstStt || b.dupAddressFirstStt || b.dupNameFirstStt || b.dupRootStt || (b.isDupFirst ? b.originalStt : b.originalStt));

      if (rootA !== rootB) {
        return rootA - rootB;
      }

      // Cùng nhóm gốc: Dòng Gốc (isDupFirst) luôn đứng đầu nhóm
      const isFirstA = !!a.isDupFirst;
      const isFirstB = !!b.isDupFirst;
      if (isFirstA !== isFirstB) {
        return isFirstA ? -1 : 1;
      }

      // Các dòng trùng đứng sau sắp xếp theo thứ tự xuất hiện gốc (STT thực tế)
      return (a.originalStt || 0) - (b.originalStt || 0);
    });
  }

  document.getElementById('smartStatDisplay').textContent = displayedDataset.length.toLocaleString();
  renderTable();
  if (typeof updateGeneralStats === 'function') updateGeneralStats();
  if (typeof populateCategoryDropdown === 'function') populateCategoryDropdown();
  if (typeof populateProvinceDropdown === 'function') populateProvinceDropdown();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();
}

