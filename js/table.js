/**
 * TABLE RENDERING & UI PRESENTATION ENGINE
 * Hiển thị bảng 26 cột, phân trang, ghim cột, thống kê tổng quát, xem chi tiết hàng
 */

// BULK SELECTION MANAGER CHO BẢNG CHÍNH
let mainTableBulkManager = null;
function initMainTableBulkManager() {
  if (typeof BulkSelectionManager === 'undefined') return;
  mainTableBulkManager = new BulkSelectionManager({
    tableId: 'dataTable',
    selectAllId: 'mainTableSelectAll',
    rowCheckboxClass: 'main-row-cb',
    buttonIds: ['btnMainTableBulkDelete'],
    getVisibleIds: () => {
      const totalRows = displayedDataset.length;
      const currentLimit = (pageSize === 'all' || pageSize >= 999999) ? (totalRows || 1) : pageSize;
      const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
      let p = currentPage;
      if (p > totalPages) p = totalPages;
      if (p < 1) p = 1;
      const startIndex = (p - 1) * currentLimit;
      const endIndex = Math.min(startIndex + currentLimit, totalRows);
      return displayedDataset.slice(startIndex, endIndex).map(r => r.id);
    },
    getAllItemIds: () => (hotelDataset || []).map(r => r.id),
    confirmTitle: 'Xác Nhận Xóa Nhà Cung Cấp Hàng Loạt',
    confirmMessage: (count) => `Bạn có chắc chắn muốn xóa chủ động <strong style="color: var(--danger); font-size: 1.05rem;">${count}</strong> nhà cung cấp đã chọn khỏi bảng không?`,
    confirmNote: '💡 <em>An toàn: Dữ liệu sau khi xóa sẽ được lưu vào <strong>📜 Lịch sử lọc</strong>, bạn luôn có thể khôi phục lại bất cứ lúc nào!</em>',
    confirmBtnText: '🗑️ Xác nhận xóa',
    btnLabelTemplate: (count) => `🗑️ Xóa đã chọn (${count})`,
    onDelete: (selectedIds) => {
      bulkDeleteMainTableRows(selectedIds);
    }
  });
}

// ========================================================
// ĐIỀU HƯỚNG TAB & QUẢN LÝ KHÔNG GIAN LÀM VIỆC (WORKSPACE)
// ========================================================
function saveWorkspaceState(wsKey) {
  if (typeof workspaces === 'undefined' || !workspaces || !workspaces[wsKey]) return;
  const ws = workspaces[wsKey];

  // 1. Dữ liệu bảng & Snapshot
  ws.dataset = hotelDataset;
  ws.displayedDataset = displayedDataset;
  ws.currentFileName = currentFileName;
  ws.originalDatasetSnapshot = originalDatasetSnapshot;
  ws.originalDbSnapshot = originalDbSnapshot;

  // 2. Bộ lọc & Tìm kiếm
  ws.currentFilter = currentFilter;
  ws.searchQuery = document.getElementById('searchInput')?.value || searchQuery;
  ws.currentMainSearchColumn = currentMainSearchColumn;
  ws.filterStaffVal = document.getElementById('filterStaff')?.value || filterStaffVal;
  ws.filterCategoryVal = document.getElementById('filterCategory')?.value || filterCategoryVal;
  ws.selectedCategories = new Set(selectedCategories || []);
  ws.selectedProvinces = new Set(selectedProvinces);
  ws.currentPage = currentPage;
  ws.isStickyEnabled = isStickyEnabled;

  // 3. Smart Filter & Warning
  ws.smartFilterMode = smartFilterMode;
  ws.smartTitleKeywords = [...smartTitleKeywords];
  ws.smartCategoryKeywords = [...smartCategoryKeywords];
  ws.smartProtectKeywords = [...smartProtectKeywords];
  ws.activeWarningType = activeWarningType;
  ws.formatCheckPerformed = formatCheckPerformed;
  ws.formatWarnedCount = formatWarnedCount;
  ws.formatTotalChecked = formatTotalChecked;
  ws.formatActiveReasonFilter = formatActiveReasonFilter;
  ws.dashDupsChecked = dashDupsChecked;
  ws.dashDupsGroups = [...dashDupsGroups];

  // 4. Duplicate Check
  ws.dupCheckPerformed = dupCheckPerformed;
  ws.dupCheckMode = dupCheckMode;
  ws.dupStats = { ...dupStats };
  ws.dupCriteriaMode = (typeof dupCriteriaMode !== 'undefined') ? dupCriteriaMode : 1;
  ws.selectedDupCriteria = document.getElementById('chkDupName')?.checked
    ? 'name'
    : (document.getElementById('chkDupPhone')?.checked ? 'phone' : 'third');

  // 5. Filter History
  ws.filterHistoryList = filterHistoryList;
  ws.historyDashDupsChecked = historyDashDupsChecked;
  ws.historyDashDupsGroups = [...historyDashDupsGroups];
  if (typeof historyTabStates !== 'undefined') {
    ws.historyTabStates = {};
    for (const k of Object.keys(historyTabStates)) {
      const s = historyTabStates[k];
      ws.historyTabStates[k] = {
        selectedIds: new Set(s.selectedIds || []),
        selectedHistoryReasons: s.selectedHistoryReasons ? new Set(s.selectedHistoryReasons) : null,
        selectedHistoryProvinces: s.selectedHistoryProvinces ? new Set(s.selectedHistoryProvinces) : null,
        searchQuery: s.searchQuery || '',
        searchColumn: s.searchColumn || 'all',
        currentPage: s.currentPage || 1,
        scrollTop: s.scrollTop || 0,
        scrollLeft: s.scrollLeft || 0,
        historyDashDupsChecked: !!s.historyDashDupsChecked,
        isBatchEditDashActive: !!s.isBatchEditDashActive,
        batchEditKeywords: s.batchEditKeywords || '',
        showSelectedOnly: !!s.showSelectedOnly
      };
    }
  }
  if (typeof historyTabMaxStt !== 'undefined') {
    ws.historyTabMaxStt = { ...historyTabMaxStt };
  }

  // 6. Active Display & Target Data
  ws.activeDisplayColIds = new Set(activeDisplayColIds);
  ws.isTargetDataFilterEnabled = isTargetDataFilterEnabled;
  ws.activeTargetColIds = new Set(activeTargetColIds);
  ws.mainCopyMode = (typeof mainCopyMode !== 'undefined') ? mainCopyMode : 'normal';
  ws.historyCopyMode = (typeof historyCopyMode !== 'undefined') ? historyCopyMode : 'normal';
  ws.mainExportMode = (typeof mainExportMode !== 'undefined') ? mainExportMode : 'normal';
  if (wsKey === 'restaurant') {
    ws.restaurantCol0Width = restaurantCol0Width;
  }
  ws.isPassiveFilterRun = !!ws.isPassiveFilterRun;

  // 7. Bulk Selection & Scroll positions
  if (mainTableBulkManager) {
    ws.selectedIds = new Set(mainTableBulkManager.selectedIds);
  }
  if (typeof mainTableTabStates !== 'undefined') {
    ws.mainTableTabStates = {};
    for (const k of Object.keys(mainTableTabStates)) {
      const s = mainTableTabStates[k];
      ws.mainTableTabStates[k] = {
        selectedIds: new Set(s.selectedIds || []),
        scrollTop: s.scrollTop || 0,
        scrollLeft: s.scrollLeft || 0,
        windowScrollY: s.windowScrollY || 0,
        currentPage: s.currentPage || 1
      };
    }
  }
  const container = document.getElementById('tableContainer');
  if (container) {
    ws.scrollTop = container.scrollTop;
    ws.scrollLeft = container.scrollLeft;
  }
}

function restoreWorkspaceState(wsKey) {
  if (typeof workspaces === 'undefined' || !workspaces || !workspaces[wsKey]) return;
  const ws = workspaces[wsKey];

  // 1. Phục hồi Dữ liệu bảng & Snapshot
  hotelDataset = ws.dataset || [];
  displayedDataset = ws.displayedDataset || [];
  currentFileName = ws.currentFileName || '';
  originalDatasetSnapshot = ws.originalDatasetSnapshot || null;
  originalDbSnapshot = ws.originalDbSnapshot || null;

  // 2. Phục hồi Bộ lọc & Tìm kiếm
  currentFilter = ws.currentFilter || 'all';
  searchQuery = ws.searchQuery || '';
  const searchInput = document.getElementById('searchInput');
  if (searchInput) searchInput.value = searchQuery;

  currentMainSearchColumn = ws.currentMainSearchColumn || 'all';
  if (typeof updateMainSearchColUI === 'function') updateMainSearchColUI();

  filterStaffVal = ws.filterStaffVal || '';
  filterCategoryVal = ws.filterCategoryVal || '';
  selectedCategories = new Set(ws.selectedCategories || []);
  selectedProvinces = new Set(ws.selectedProvinces || []);
  currentPage = ws.currentPage || 1;
  isStickyEnabled = (ws.isStickyEnabled !== undefined) ? ws.isStickyEnabled : true;

  // 3. Phục hồi Smart Filter & Warning
  smartFilterMode = ws.smartFilterMode || 'exclude';
  smartTitleKeywords = [...(ws.smartTitleKeywords || [])];
  smartCategoryKeywords = [...(ws.smartCategoryKeywords || [])];
  smartProtectKeywords = [...(ws.smartProtectKeywords || [])];
  activeWarningType = ws.activeWarningType || 'none';
  formatCheckPerformed = !!ws.formatCheckPerformed;
  formatWarnedCount = ws.formatWarnedCount || 0;
  formatTotalChecked = ws.formatTotalChecked || 0;
  formatActiveReasonFilter = ws.formatActiveReasonFilter || null;
  dashDupsChecked = !!ws.dashDupsChecked;
  dashDupsGroups = [...(ws.dashDupsGroups || [])];

  // 4. Phục hồi Duplicate Check
  dupCheckPerformed = !!ws.dupCheckPerformed;
  dupCheckMode = ws.dupCheckMode || 'file';
  dupStats = { ...(ws.dupStats || { total: 0, name: 0, phone: 0, email: 0, address: 0 }) };
  if (typeof setDupCriteriaMode === 'function') {
    setDupCriteriaMode(ws.dupCriteriaMode || 1, false);
  }
  const crit = ws.selectedDupCriteria || 'name';
  if (typeof onDupCriteriaChange === 'function') {
    onDupCriteriaChange(crit === 'third' ? 'email' : crit);
  }

  // 5. Phục hồi Filter History
  filterHistoryList = ws.filterHistoryList || [];
  historyDashDupsChecked = !!ws.historyDashDupsChecked;
  historyDashDupsGroups = [...(ws.historyDashDupsGroups || [])];
  if (ws.historyTabStates && typeof historyTabStates !== 'undefined') {
    for (const k of Object.keys(ws.historyTabStates)) {
      const src = ws.historyTabStates[k];
      historyTabStates[k] = {
        selectedIds: new Set(src.selectedIds || []),
        selectedHistoryReasons: src.selectedHistoryReasons ? new Set(src.selectedHistoryReasons) : null,
        selectedHistoryProvinces: src.selectedHistoryProvinces ? new Set(src.selectedHistoryProvinces) : null,
        searchQuery: src.searchQuery || '',
        searchColumn: src.searchColumn || 'all',
        currentPage: src.currentPage || 1,
        scrollTop: src.scrollTop || 0,
        scrollLeft: src.scrollLeft || 0,
        historyDashDupsChecked: !!src.historyDashDupsChecked,
        isBatchEditDashActive: !!src.isBatchEditDashActive,
        batchEditKeywords: src.batchEditKeywords || '',
        showSelectedOnly: !!src.showSelectedOnly
      };
    }
  }
  if (ws.historyTabMaxStt && typeof historyTabMaxStt !== 'undefined') {
    historyTabMaxStt = { ...ws.historyTabMaxStt };
  }

  // 6. Phục hồi Active Display & Target Data
  const defaultColIds = (wsKey === 'restaurant' && typeof DEFAULT_ACTIVE_DISPLAY_COL_IDS_RESTAURANT !== 'undefined')
    ? DEFAULT_ACTIVE_DISPLAY_COL_IDS_RESTAURANT
    : DEFAULT_ACTIVE_DISPLAY_COL_IDS;
  activeDisplayColIds = new Set(ws.activeDisplayColIds || defaultColIds);
  if (typeof ensureLockedDisplayCols === 'function') {
    ensureLockedDisplayCols(activeDisplayColIds, wsKey);
  }
  isTargetDataFilterEnabled = !!ws.isTargetDataFilterEnabled;
  activeTargetColIds = new Set(ws.activeTargetColIds || []);
  if (typeof mainCopyMode !== 'undefined') {
    mainCopyMode = ws.mainCopyMode || 'normal';
  }
  if (typeof historyCopyMode !== 'undefined') {
    historyCopyMode = ws.historyCopyMode || 'normal';
  }
  if (typeof mainExportMode !== 'undefined') {
    mainExportMode = ws.mainExportMode || 'normal';
  }
  if (wsKey === 'restaurant' && ws.restaurantCol0Width) {
    restaurantCol0Width = ws.restaurantCol0Width;
  }

  // 7. Phục hồi Bulk Selection & Sub-tab scroll states
  if (mainTableBulkManager) {
    mainTableBulkManager.selectedIds = new Set(ws.selectedIds || []);
  }
  if (ws.mainTableTabStates && typeof mainTableTabStates !== 'undefined') {
    for (const k of Object.keys(ws.mainTableTabStates)) {
      const src = ws.mainTableTabStates[k];
      mainTableTabStates[k] = {
        selectedIds: new Set(src.selectedIds || []),
        scrollTop: src.scrollTop || 0,
        scrollLeft: src.scrollLeft || 0,
        windowScrollY: src.windowScrollY || 0,
        currentPage: src.currentPage || 1
      };
    }
  }

  // 8. CẬP NHẬT GIAO DIỆN THEO WORKSPACE
  updateWorkspaceThemeUI(wsKey);
  if (typeof updateCurrentFileNameDisplay === 'function') {
    updateCurrentFileNameDisplay(currentFileName);
  }
  if (typeof populateDropdownFilters === 'function') {
    populateDropdownFilters();
  }
  if (typeof updateProvinceTriggerButton === 'function') {
    updateProvinceTriggerButton();
  }
  if (typeof updateCategoryTriggerButton === 'function') {
    updateCategoryTriggerButton();
  }
  if (typeof evaluatePassiveProtectionOnDataset === 'function') {
    evaluatePassiveProtectionOnDataset();
  }
  if (typeof updateGeneralStats === 'function') {
    updateGeneralStats();
  }
  if (typeof updateDupUIStats === 'function') {
    updateDupUIStats();
  }
  if (typeof updateFormatUIStats === 'function') {
    updateFormatUIStats();
  }
  if (typeof updateActiveDisplayModalTabUI === 'function') {
    updateActiveDisplayModalTabUI();
  }
  if (typeof updateActiveDisplayButtonUI === 'function') {
    updateActiveDisplayButtonUI();
  }
  if (typeof updateCopySplitButtonsUI === 'function') {
    updateCopySplitButtonsUI();
  }
  if (typeof updateExportSplitButtonUI === 'function') {
    updateExportSplitButtonUI();
  }
  if (typeof applyFilters === 'function') {
    applyFilters();
  }

  // Khôi phục vị trí cuộn & chọn của bảng
  requestAnimationFrame(() => {
    const container = document.getElementById('tableContainer');
    if (container) {
      container.scrollTop = ws.scrollTop || 0;
      container.scrollLeft = ws.scrollLeft || 0;
    }
    if (typeof restoreMainTableScrollAndSelection === 'function') {
      restoreMainTableScrollAndSelection();
    }
  });
}

function updateWorkspaceThemeUI(wsKey) {
  const isRestaurant = (wsKey === 'restaurant');

  // Cập nhật thuộc tính data-workspace trên body để kích hoạt tông màu Đỏ ngói
  if (typeof document !== 'undefined' && document.body) {
    document.body.setAttribute('data-workspace', wsKey);
  }

  // Icon & Tiêu đề Brand trên Header
  const brandIcon = document.getElementById('headerBrandIcon');
  const brandSub = document.getElementById('headerBrandSub');
  if (brandIcon) {
    brandIcon.textContent = isRestaurant ? '🍽️' : '🏨';
  }
  if (brandSub) {
    brandSub.textContent = isRestaurant
      ? 'Hệ thống lọc & chuẩn hóa dữ liệu Nhà hàng (28 cột)'
      : 'Hệ thống lọc & chuẩn hóa dữ liệu Khách sạn (26 cột)';
  }

  // Dropzone text & icon
  const dropzoneCenterIcon = document.getElementById('dropzoneCenterIcon');
  const dropzoneTitle = document.getElementById('dropzoneTitle');
  if (dropzoneCenterIcon) {
    dropzoneCenterIcon.textContent = isRestaurant ? '🍽️' : '🏨';
  }
  if (dropzoneTitle) {
    dropzoneTitle.textContent = isRestaurant
      ? 'Kéo thả tệp dữ liệu Nhà hàng (.xlsx, .xls), CSV (.csv) hoặc JSON (.json) vào đây'
      : 'Kéo thả tệp Excel (.xlsx, .xls), CSV (.csv) hoặc JSON (.json) vào đây';
  }

  // Tiêu đề thống kê
  const statTitle = document.getElementById('statTotalItemsTitle');
  const statIcon = document.getElementById('statTotalItemsIcon');
  if (statTitle) {
    statTitle.textContent = isRestaurant ? 'Tổng Nhà Hàng' : 'Tổng Khách Sạn';
  }
  if (statIcon) {
    statIcon.textContent = isRestaurant ? '🍽️' : '🏨';
  }

  // Placeholder tìm kiếm
  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.placeholder = isRestaurant
      ? 'Tìm theo Tên nhà hàng, Phone, Email, NV gọi...'
      : 'Tìm theo Tên khách sạn, Phone, Email, NV gọi...';
  }

  // File input reset
  const fileInput = document.getElementById('fileInput');
  if (fileInput) fileInput.value = '';

  // Cập nhật giao diện nút Hiển thị chủ động (28 cột ở Nhà hàng, 26 cột ở Khách sạn)
  if (typeof updateActiveDisplayButtonUI === 'function') {
    updateActiveDisplayButtonUI();
  }

  // Nút Lọc bị động và Tab Lọc bị động (Chỉ hiển thị riêng ở Tab Nhà hàng)
  const btnPassiveFilter = document.getElementById('btnPassiveFilter');
  if (btnPassiveFilter) {
    btnPassiveFilter.style.display = isRestaurant ? 'inline-flex' : 'none';
  }
  const pillPassiveFilter = document.getElementById('pillPassiveFilter');
  if (pillPassiveFilter) {
    pillPassiveFilter.style.display = isRestaurant ? 'inline-flex' : 'none';
  }

  // Cập nhật khối Quản lý trùng lặp theo Tab (Địa chỉ ở Nhà hàng, Email ở Khách sạn)
  if (typeof updateDupCriteriaUI === 'function') {
    updateDupCriteriaUI(isRestaurant);
  }

  if (isRestaurant) {
    document.documentElement.style.setProperty('--restaurant-name-width', `${restaurantCol0Width}px`);
  } else {
    // Nếu chuyển từ Nhà hàng sang Khách sạn mà đang ở tab passive-filter, reset về 'all'
    if (currentFilter === 'passive-filter') {
      currentFilter = 'all';
    }
  }
}

function switchWorkspace(wsKey) {
  if (wsKey !== 'hotel' && wsKey !== 'restaurant') return;
  if (wsKey === currentWorkspace) {
    if (typeof document !== 'undefined' && document.body) {
      document.body.setAttribute('data-workspace', wsKey);
    }
    const isRestaurant = (wsKey === 'restaurant');
    const brandIcon = document.getElementById('headerBrandIcon');
    const brandSub = document.getElementById('headerBrandSub');
    if (brandIcon) brandIcon.textContent = isRestaurant ? '🍽️' : '🏨';
    if (brandSub) {
      brandSub.textContent = isRestaurant
        ? 'Hệ thống lọc & chuẩn hóa dữ liệu Nhà hàng (28 cột)'
        : 'Hệ thống lọc & chuẩn hóa dữ liệu Khách sạn (26 cột)';
    }

    const mainTabContent = document.getElementById('tab-main');
    if (mainTabContent && !mainTabContent.classList.contains('active')) {
      document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
      document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

      mainTabContent.classList.add('active');

      const activeBtnId = (wsKey === 'restaurant') ? 'navBtnRestaurant' : 'navBtnMain';
      const activeBtn = document.getElementById(activeBtnId);
      if (activeBtn) activeBtn.classList.add('active');

      requestAnimationFrame(() => {
        if (typeof restoreMainTableScrollAndSelection === 'function') {
          restoreMainTableScrollAndSelection();
        }
      });
    }
    return;
  }

  saveWorkspaceState(currentWorkspace);
  currentWorkspace = wsKey;
  restoreWorkspaceState(wsKey);

  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

  const mainTabContent = document.getElementById('tab-main');
  if (mainTabContent) mainTabContent.classList.add('active');

  const activeBtnId = (wsKey === 'restaurant') ? 'navBtnRestaurant' : 'navBtnMain';
  const activeBtn = document.getElementById(activeBtnId);
  if (activeBtn) activeBtn.classList.add('active');

  if (typeof showToast === 'function') {
    showToast(`Đã chuyển sang không gian: ${wsKey === 'restaurant' ? '🍽️ Nhà hàng' : '🏨 Khách sạn'}`, 'info');
  }
}

function switchTab(tabKey) {
  if (tabKey === 'schema' || tabKey === 'compare') {
    if (typeof saveWorkspaceState === 'function') {
      saveWorkspaceState(currentWorkspace);
    }
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

    const targetTab = document.getElementById(`tab-${tabKey}`);
    if (targetTab) targetTab.classList.add('active');

    const navBtnId = (tabKey === 'compare') ? 'navBtnCompare' : 'navBtnSchema';
    const navBtn = document.getElementById(navBtnId);
    if (navBtn) navBtn.classList.add('active');

    if (tabKey === 'compare') {
      if (typeof document !== 'undefined' && document.body) {
        document.body.setAttribute('data-workspace', 'compare');
      }
      const brandIcon = document.getElementById('headerBrandIcon');
      const brandSub = document.getElementById('headerBrandSub');
      if (brandIcon) brandIcon.textContent = '⚖️';
      if (brandSub) brandSub.textContent = 'Hệ thống so sánh & đối chiếu tệp dữ liệu';
    } else {
      if (typeof document !== 'undefined' && document.body) {
        document.body.setAttribute('data-workspace', currentWorkspace);
      }
      const isRestaurant = (currentWorkspace === 'restaurant');
      const brandIcon = document.getElementById('headerBrandIcon');
      const brandSub = document.getElementById('headerBrandSub');
      if (brandIcon) brandIcon.textContent = isRestaurant ? '🍽️' : '🏨';
      if (brandSub) {
        brandSub.textContent = isRestaurant
          ? 'Hệ thống lọc & chuẩn hóa dữ liệu Nhà hàng (28 cột)'
          : 'Hệ thống lọc & chuẩn hóa dữ liệu Khách sạn (26 cột)';
      }
    }
    return;
  }

  if (tabKey === 'restaurant') {
    switchWorkspace('restaurant');
    return;
  }

  if (tabKey === 'main' || tabKey === 'hotel') {
    switchWorkspace('hotel');
    return;
  }

  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

  const target = document.getElementById(`tab-${tabKey}`);
  if (target) target.classList.add('active');
}

// TOGGLE STICKY COLUMNS
function toggleStickyMode() {
  const container = document.getElementById('tableContainer');
  const btn = document.getElementById('stickyToggleBtn');
  isStickyEnabled = !isStickyEnabled;

  if (isStickyEnabled) {
    container.classList.add('table-sticky');
    btn.textContent = '📌 Ghim cột Tên: BẬT';
    btn.classList.remove('btn-danger');
    btn.classList.add('btn-subtle');
    showToast('Đã BẬT ghim cố định cột Tên & STT', 'info');
  } else {
    container.classList.remove('table-sticky');
    btn.textContent = '🔓 Ghim cột Tên: TẮT';
    btn.classList.remove('btn-subtle');
    btn.classList.add('btn-danger');
    showToast('Đã TẮT ghim cột. Bạn có thể cuộn toàn bộ bảng tự do', 'info');
  }
}


// ========================================================
// GENERAL STATS (TOTAL, PHONES, EMAIL X, ZALO X, AI READS)
// ========================================================
// GENERAL STATS (TOTAL, PHONES, EMAIL X, ZALO X, AI READS & NEW METRICS)
// ========================================================
function updateGeneralStats() {
  const hasRawData = (typeof hotelDataset !== 'undefined' && Array.isArray(hotelDataset) && hotelDataset.length > 0);
  const kpiSource = hasRawData
    ? ((typeof displayedDataset !== 'undefined' && Array.isArray(displayedDataset)) ? displayedDataset : hotelDataset)
    : [];
  const tabSource = hasRawData
    ? ((typeof getFilteredDatasetForContext === 'function') ? getFilteredDatasetForContext({ ignoreStatusTab: true }) : hotelDataset)
    : [];

  let validPhoneCount = 0;
  let emailAddrCount = 0;
  let emailSendCount = 0;
  let zaloSendCount = 0;
  let calledCount = 0;
  let mailSendCountOnly = 0;
  let mailContractCount = 0;
  let zaloSendCountOnly = 0;
  let zaloContractCount = 0;

  kpiSource.forEach(item => {
    const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
    if (phone && phone.length >= 8) validPhoneCount++;

    // Số lượng mail: Đọc từ cột Email (cells[1])
    const emailVal = String(item.cells[1] || '').trim();
    if (emailVal && emailVal !== '-' && emailVal !== '—' && emailVal !== '(trống)' && (emailVal.includes('@') || emailVal.length >= 5)) {
      emailAddrCount++;
    }

    if (item.cells[7] === 'x' || item.cells[8]) emailSendCount++;
    if (item.cells[15] === 'x' || item.cells[16]) zaloSendCount++;

    // 1. Số lượng đã gọi: Cột Ngày tương tác (cells[5])
    if (item.cells[5] && String(item.cells[5]).trim() !== '') calledCount++;

    // 2. Số lượng gửi mail: Cột Gửi email (cells[8])
    if (item.cells[8] && String(item.cells[8]).trim() !== '') mailSendCountOnly++;

    // 3. Số lượng HĐ từ mail: Cột Ngày nhận Báo giá, Hợp đồng email (cells[11])
    if (item.cells[11] && String(item.cells[11]).trim() !== '') mailContractCount++;

    // 4. Số lượng gửi zalo: Cột Gửi Zalo (cells[16])
    if (item.cells[16] && String(item.cells[16]).trim() !== '') zaloSendCountOnly++;

    // 5. Số lượng HĐ từ zalo: Cột Ngày nhận Báo giá, Hợp đồng zalo (cells[19])
    if (item.cells[19] && String(item.cells[19]).trim() !== '') zaloContractCount++;
  });

  const totalDisplayed = kpiSource.length;
  document.getElementById('statTotal').textContent = totalDisplayed.toLocaleString();
  document.getElementById('statPhone').textContent = validPhoneCount.toLocaleString();

  const elEmailAddr = document.getElementById('statEmailAddr');
  if (elEmailAddr) elEmailAddr.textContent = emailAddrCount.toLocaleString();

  const elEmail = document.getElementById('statEmail');
  if (elEmail) elEmail.textContent = emailSendCount.toLocaleString();
  const elZalo = document.getElementById('statZalo');
  if (elZalo) elZalo.textContent = zaloSendCount.toLocaleString();

  const elCalled = document.getElementById('statCalled');
  if (elCalled) elCalled.textContent = calledCount.toLocaleString();

  const elMailSend = document.getElementById('statMailSend');
  if (elMailSend) elMailSend.textContent = mailSendCountOnly.toLocaleString();

  const elMailContract = document.getElementById('statMailContract');
  if (elMailContract) elMailContract.textContent = mailContractCount.toLocaleString();

  const elZaloSend = document.getElementById('statZaloSend');
  if (elZaloSend) elZaloSend.textContent = zaloSendCountOnly.toLocaleString();

  const elZaloContract = document.getElementById('statZaloContract');
  if (elZaloContract) elZaloContract.textContent = zaloContractCount.toLocaleString();

  const dupCardElem = document.getElementById('statDuplicates');
  if (dupCardElem) {
    if (dupCheckPerformed) {
      const kpiDupCount = kpiSource.filter(i => i.isDup || i.isDupFirst).length;
      dupCardElem.textContent = kpiDupCount.toLocaleString();
      dupCardElem.style.color = kpiDupCount > 0 ? 'var(--danger)' : 'var(--text-main)';
    } else {
      dupCardElem.textContent = 'Chưa KT';
      dupCardElem.style.color = 'var(--text-muted)';
    }
  }

  const kpiPassiveProtectedCount = kpiSource.filter(i => i.isPassiveProtected).length;
  const statPassiveElem = document.getElementById('statPassiveProtected');
  if (statPassiveElem) statPassiveElem.textContent = kpiPassiveProtectedCount.toLocaleString();

  // Các nút tab trạng thái đếm theo tập dữ liệu đã qua bộ lọc bảng hiện tại (trước khi tách tab)
  const tabPassiveProtectedCount = tabSource.filter(i => i.isPassiveProtected).length;
  const countPassiveElem = document.getElementById('countPassiveProtected');
  if (countPassiveElem) countPassiveElem.textContent = tabPassiveProtectedCount.toLocaleString();

  const countAllElem = document.getElementById('countAll');
  if (countAllElem) countAllElem.textContent = tabSource.length.toLocaleString();

  const countDupElem = document.getElementById('countDup');
  if (countDupElem) {
    const tabDupCount = dupCheckPerformed ? tabSource.filter(i => i.isDup || i.isDupFirst).length : 0;
    countDupElem.textContent = tabDupCount.toLocaleString();
  }

  const countEmailElem = document.getElementById('countEmailX');
  if (countEmailElem) countEmailElem.textContent = tabSource.filter(i => i.cells[7] === 'x' || i.cells[8]).length.toLocaleString();

  const countZaloElem = document.getElementById('countZaloX');
  if (countZaloElem) countZaloElem.textContent = tabSource.filter(i => i.cells[15] === 'x' || i.cells[16]).length.toLocaleString();

  const countAiReadElem = document.getElementById('countAiRead');
  if (countAiReadElem) {
    const aiReadCount = tabSource.filter(i => (i.cells[13] || i.cells[21])).length;
    countAiReadElem.textContent = aiReadCount.toLocaleString();
  }

  const countSelectedElem = document.getElementById('countSelected');
  if (countSelectedElem) {
    const selCount = (typeof mainTableBulkManager !== 'undefined' && mainTableBulkManager)
      ? tabSource.filter(i => mainTableBulkManager.isSelected(i.id)).length
      : 0;
    countSelectedElem.textContent = selCount.toLocaleString();
  }

  const countPassiveFilterElem = document.getElementById('countPassiveFilter');
  if (countPassiveFilterElem) {
    const passiveFilterCount = tabSource.filter(i => i.isPassiveFiltered).length;
    countPassiveFilterElem.textContent = passiveFilterCount.toLocaleString();
  }

  const hasAny = hasRawData;
  document.getElementById('statsGrid').style.display = hasAny ? 'grid' : 'none';
  document.getElementById('filterBar').style.display = hasAny ? 'flex' : 'none';
}

// ALIAS FOR BACKWARD COMPATIBILITY

// ========================================================
// RENDER TABLE WITH SHIELD & WARNING BADGES
// ========================================================
// RENDER TABLE WITH SHIELD & WARNING BADGES
// ========================================================
function renderTable() {
  const emptyState = document.getElementById('emptyState');
  const table = document.getElementById('dataTable');
  const paginationBar = document.getElementById('paginationBar');
  const thead = document.getElementById('tableHead');
  const tbody = document.getElementById('tableBody');

  if (displayedDataset.length === 0) {
    emptyState.style.display = 'flex';
    table.style.display = 'none';
    paginationBar.style.display = 'none';
    const emptyMsg = (currentFilter === 'selected')
      ? 'Chưa có cơ sở nào được tích chọn. Vui lòng tích chọn ít nhất 1 cơ sở để xem.'
      : 'Không tìm thấy khách sạn nào khớp với bộ lọc.';
    emptyState.querySelector('div:nth-child(2)').textContent = emptyMsg;
    return;
  }

  emptyState.style.display = 'none';
  table.style.display = 'table';
  paginationBar.style.display = 'flex';

  const activeSchema = (typeof getActiveSchema === 'function') ? getActiveSchema() : SCHEMA_26;
  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const col0Name = activeSchema[0].name;
  const col0ResizeHandleHtml = isRestaurant
    ? `<div class="col-resize-handle" onmousedown="initRestaurantColResize(event)" ondblclick="resetRestaurantColWidth(event)" title="Kéo để điều chỉnh độ rộng cột Tên nhà hàng (Nhấp đúp để đặt lại 320px)"></div>`
    : '';

  let headerHtml = `
    <tr>
      <th class="col-checkbox" style="width: 44px; min-width: 44px; text-align: center;">
        <input type="checkbox" id="mainTableSelectAll" title="Chọn / Bỏ chọn tất cả các dòng trên trang này" onchange="mainTableBulkManager && mainTableBulkManager.toggleSelectAll(this.checked)">
      </th>
      <th class="col-stt" style="width: 60px; min-width: 60px; text-align: center;">STT</th>
      <th class="col-hotel-name" style="${!isRestaurant ? 'width: 250px; min-width: 250px;' : ''}">
        <span class="th-badge b-base">Cơ bản</span><br>
        ${col0Name}
        ${col0ResizeHandleHtml}
      </th>
  `;

  for (let i = 1; i < activeSchema.length; i++) {
    if (typeof activeDisplayColIds !== 'undefined' && activeDisplayColIds && !activeDisplayColIds.has(i)) {
      continue;
    }
    const col = activeSchema[i];
    let badgeClass = 'b-base';
    if (col.group === 'email') badgeClass = 'b-email';
    else if (col.group === 'zalo') badgeClass = 'b-zalo';
    else if (col.group === 'extra') badgeClass = 'b-extra';

    headerHtml += `
      <th style="min-width: ${col.width};">
        <span class="th-badge ${badgeClass}">${col.badge}</span><br>
        ${col.name}
      </th>
    `;
  }

  headerHtml += `<th style="width: 140px; min-width: 140px; text-align: center;">Thao tác</th></tr>`;
  thead.innerHTML = headerHtml;

  const totalRows = displayedDataset.length;
  const currentLimit = (pageSize === 'all' || pageSize >= 999999) ? (totalRows || 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  const startIndex = (currentPage - 1) * currentLimit;
  const endIndex = Math.min(startIndex + currentLimit, totalRows);
  const pageRows = displayedDataset.slice(startIndex, endIndex);

  tbody.innerHTML = pageRows.map((row, idx) => {
    const rowNum = startIndex + idx + 1;
    const displayStt = row.originalStt || rowNum;
    const isDup = (activeWarningType === 'dup') && !!row.isDup;
    const isDupFirst = (activeWarningType === 'dup') && !!row.isDupFirst;
    const isFormatWarned = (activeWarningType === 'format') && !!row.isFormatWarned;
    const isDual = (activeWarningType === 'smart') && !!row.isSmartDual;
    const isProtected = row.isSmartProtected && !isDual;
    const isWarned = (activeWarningType === 'smart') && row.isSmartWarned && !row.isSmartProtected;
    const isPassiveProtected = !!row.isPassiveProtected;
    const hotelName = row.cells[0] || '(Chưa có tên)';

    const isChecked = mainTableBulkManager ? mainTableBulkManager.isSelected(row.id) : false;

    let trClasses = [];
    if (isChecked) trClasses.push('is-row-selected');
    if (isDup) trClasses.push('is-duplicate');
    if (isDupFirst) trClasses.push('is-duplicate-first');
    if (isPassiveProtected) trClasses.push('is-passive-protected');
    if (row._isDashDup) {
      trClasses.push('row-dash-group-member');
      const prevRow = pageRows[idx - 1];
      if (prevRow && prevRow._dashGroupNum !== row._dashGroupNum) {
        trClasses.push('row-dash-group-start');
      }
    }
    if (currentFilter === 'duplicate') {
      const getRoot = (typeof getDupRootStt === 'function')
        ? getDupRootStt
        : (item => (item ? (item.dupPhoneFirstStt || item.dupEmailFirstStt || item.dupAddressFirstStt || item.dupNameFirstStt || item.dupRootStt || (item.isDupFirst ? item.originalStt : null)) : null));
      const curRoot = getRoot(row);
      const prevRow = pageRows[idx - 1];
      const prevRoot = prevRow ? getRoot(prevRow) : null;
      if (prevRow && curRoot && prevRoot && curRoot !== prevRoot) {
        trClasses.push('row-dup-group-start');
      }
    }
    if (isFormatWarned) {
      trClasses.push('is-format-warned');
    } else if (isDual) {
      trClasses.push('is-smart-dual');
    } else if (isProtected) {
      trClasses.push('is-smart-protected');
    } else if (isWarned) {
      trClasses.push('is-smart-warned');
    }

    // Status badge next to hotel name
    let statusBadge = '';
    if (isFormatWarned) {
      const isDash = row.formatWarnReason && (row.formatWarnReason.includes('dấu') || row.formatWarnReason.includes('-'));
      const formatWarnClass = isDash ? 'badge-warn-format-dash' : 'badge-warn-format';
      const formatWarnTitle = row.formatWarnReason
        ? `Cảnh báo format: ${escapeHtml(row.formatWarnReason)}`
        : 'Sai loại hình: Tên không chứa từ khóa chuẩn hoặc chứa dấu (-) (không đồng thời có số sao và số điện thoại)';
      statusBadge = `<span class="${formatWarnClass}" title="${formatWarnTitle}">⚠️ ${escapeHtml(row.formatWarnReason || 'Sai format')}</span>`;
    } else if (isDual) {
      statusBadge = `<span class="badge-dual-shield-warn" title="Được bảo vệ bởi: '${escapeHtml(row.matchedProtectKw)}' (Dính cảnh báo: ${escapeHtml(row.matchedWarnKw)} - Ưu tiên bảo vệ, tuyệt đối không bị xóa)">🛡️⚠️ Bảo vệ</span>`;
    } else if (isProtected) {
      statusBadge = `<span class="badge-shield" title="Được bảo vệ tuyệt đối bởi từ khóa: '${escapeHtml(row.matchedProtectKw)}'">🛡️ Bảo vệ</span>`;
    } else if (isWarned) {
      statusBadge = `<span class="badge-warn-delete" title="Cảnh báo khớp từ khóa vi phạm: '${escapeHtml(row.matchedWarnKw)}'">⚠️ ${escapeHtml(row.matchedWarnKw)}</span>`;
    }

    // Khiên bảo vệ thụ động ở ô STT
    let sttShieldHtml = '';
    if (isPassiveProtected) {
      const reasonTooltip = (row.passiveProtectReasons && row.passiveProtectReasons.length > 0)
        ? row.passiveProtectReasons.join('\n• ')
        : 'Có dữ liệu tại 4 cột tương tác/báo giá';
      sttShieldHtml = `<div class="badge-stt-shield" title="🛡️ BẢO VỆ THỤ ĐỘNG TỐI CAO (KHÔNG THỂ XÓA)&#10;Có dữ liệu tại:&#10;• ${escapeHtml(reasonTooltip)}">🛡️</div>`;
    }

    // Cảnh báo trùng lặp ở ô STT
    let dupSttWarning = '';
    if (isDup) {
      if (row.isDupDb) {
        dupSttWarning = `<span class="stt-dup-warning stt-dup-db-warning" title="⚠️ Dữ liệu này bị trùng với bản ghi trong kho IndexedDB">⚠️ Trùng kho DB</span>`;
      } else {
        const firstRef = row.dupNameFirstStt || row.dupPhoneFirstStt || row.dupEmailFirstStt || row.dupAddressFirstStt || '';
        dupSttWarning = `<span class="stt-dup-warning" title="Dòng trùng lặp (Đứng sau cơ sở gốc #${firstRef})">⚠️ Trùng${firstRef ? ' #' + firstRef : ''}</span>`;
      }
    } else if (isDupFirst) {
      dupSttWarning = `<span class="stt-dup-first" title="Cơ sở gốc đầu tiên (Có các dòng trùng đứng sau)">⭐ Gốc #${displayStt}</span>`;
    }

    // Cảnh báo sai format ở ô STT
    let formatSttWarning = '';
    if (isFormatWarned) {
      const isDash = row.formatWarnReason && (row.formatWarnReason.includes('dấu') || row.formatWarnReason.includes('-'));
      const formatSttClass = isDash ? 'stt-format-warning-dash' : 'stt-format-warning';
      const formatWarnTitle = row.formatWarnReason
        ? `Cảnh báo format: ${escapeHtml(row.formatWarnReason)}`
        : 'Sai loại hình: Tên không chứa từ khóa chuẩn hoặc chứa dấu (-) (không đồng thời có số sao và số điện thoại)';
      formatSttWarning = `<span class="${formatSttClass}" title="${formatWarnTitle}">⚠️ ${escapeHtml(row.formatWarnReason || 'Sai format')}</span>`;
    }

    // Nhãn trùng lặp đằng sau Tên nhà cung cấp
    let nameDupTag = '';
    if (isDup && row.isDupDb && row.dupDbName) {
      nameDupTag = ` <span class="badge-dup-tag badge-dup-db-tag" title="Trùng Tên cơ sở với dữ liệu trong kho DB">[Trùng kho DB]</span>`;
    } else if (row.dupNameFirstStt && isDup) {
      nameDupTag = ` <span class="badge-dup-tag" title="Trùng Tên cơ sở với cơ sở gốc tại STT #${row.dupNameFirstStt}">[Trùng #${row.dupNameFirstStt}]</span>`;
    } else if (row.hasDupNameFollowers && isDupFirst) {
      nameDupTag = ` <span class="badge-dup-orig-tag" title="Tên cơ sở gốc đầu tiên tại STT #${displayStt}">[Gốc #${displayStt}]</span>`;
    }

    // Nhãn gom nhóm Dấu (-)
    let dashGroupTag = '';
    if (row._isDashDup && row._dashGroupNum) {
      dashGroupTag = `<span class="badge-dash-group" title="Cơ sở thuộc nhóm trùng tên #${row._dashGroupNum}">[Nhóm ${row._dashGroupNum}]</span>`;
    }

    // Cảnh báo Lọc bị động (Chỉ dành riêng cho tab Nhà hàng: biểu tượng hình tròn chia màu, hover hiển thị list dọc)
    let passiveCircleHtml = '';
    if (isRestaurant && row.passiveFilterReasons && row.passiveFilterReasons.length > 0) {
      const circleBg = (typeof getPassiveCircleBackground === 'function')
        ? getPassiveCircleBackground(row.passiveFilterReasons)
        : '#FF0000';
      const reasonsAttr = escapeHtml(JSON.stringify(row.passiveFilterReasons || []));
      passiveCircleHtml = `<span class="badge-passive-circle" data-row-id="${row.id}" data-reasons="${reasonsAttr}" onmouseenter="showPassiveWarningTooltip(event, '${row.id}')" onmouseleave="hidePassiveWarningTooltip()" style="background: ${circleBg};" aria-label="Cảnh báo lọc bị động" title=""></span>`;
    }

    let rowHtml = `
      <tr class="${trClasses.join(' ')}" data-row-id="${row.id}" data-index="${idx}">
        <td class="col-checkbox" style="text-align: center;">
          <input type="checkbox" class="main-row-cb" data-id="${row.id}" ${isChecked ? 'checked' : ''} onchange="mainTableBulkManager && mainTableBulkManager.toggleRow('${row.id}', this.checked)">
        </td>
        <td class="col-stt" style="text-align: center; font-weight: 700; color: var(--text-muted);">
          <div class="stt-cell-content">
            ${sttShieldHtml}
            <span class="stt-num-text">${displayStt}</span>
            ${dupSttWarning}
            ${formatSttWarning}
          </div>
        </td>

        <td class="col-hotel-name editable-cell" data-col-id="0">
          <div class="hotel-name-cell" title="${escapeHtml(hotelName)}">
            ${passiveCircleHtml}
            <span class="hotel-icon-span">${isRestaurant ? '🍽️' : '🏨'}</span>
            ${dashGroupTag}
            <span class="hotel-name-text" style="overflow: hidden; text-overflow: ellipsis;">${escapeHtml(hotelName)}</span>
            ${nameDupTag}
            ${statusBadge}
          </div>
        </td>
    `;

    const urlColId = isRestaurant ? 27 : 25;

    for (let colId = 1; colId < activeSchema.length; colId++) {
      if (typeof activeDisplayColIds !== 'undefined' && activeDisplayColIds && !activeDisplayColIds.has(colId)) {
        continue;
      }
      const colDef = activeSchema[colId];
      if (!colDef) continue;
      const val = row.cells[colId] || '';
      // Các cột cấm chỉnh sửa trên Bảng chính:
      // 11: Ngày nhận báo giá, hợp đồng (email)
      // 12: Ngày up TT NCC (email)
      // 19: Ngày nhận báo giá, hợp đồng (zalo)
      // 20: Ngày up TT NCC (zalo)
      // urlColId: Url
      const isNonEditable = [11, 12, 19, 20, urlColId].includes(colId);
      const editableClass = isNonEditable ? '' : ' editable-cell';

      if (!val) {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}" style="text-align: center;"><span class="cell-empty">-</span></td>`;
        continue;
      }

      if (colDef.type === 'phone') {
        let phoneDupTag = '';
        if (row.isDup && row.isDupDb && row.dupDbPhone) {
          phoneDupTag = ` <span class="badge-dup-tag badge-dup-db-tag" title="Trùng số Phone với dữ liệu trong kho DB">[Trùng kho DB]</span>`;
        } else if (row.dupPhoneFirstStt && row.isDup) {
          phoneDupTag = ` <span class="badge-dup-tag" title="Trùng số Phone với cơ sở gốc tại STT #${row.dupPhoneFirstStt}">[Trùng #${row.dupPhoneFirstStt}]</span>`;
        } else if (row.hasDupPhoneFollowers) {
          phoneDupTag = ` <span class="badge-dup-orig-tag" title="Số Phone gốc đầu tiên tại STT #${displayStt}">[Gốc #${displayStt}]</span>`;
        }
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-phone">${escapeHtml(val)}</span>${phoneDupTag}</td>`;
      } else if (colDef.type === 'email') {
        let emailDupTag = '';
        if (row.isDup && row.isDupDb && row.dupDbEmail) {
          emailDupTag = ` <span class="badge-dup-tag badge-dup-db-tag" title="Trùng Email với dữ liệu trong kho DB">[Trùng kho DB]</span>`;
        } else if (row.dupEmailFirstStt && row.isDup) {
          emailDupTag = ` <span class="badge-dup-tag" title="Trùng Email với cơ sở gốc tại STT #${row.dupEmailFirstStt}">[Trùng #${row.dupEmailFirstStt}]</span>`;
        } else if (row.hasDupEmailFollowers) {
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
      } else if (colDef.type === 'url') {
        const linkHref = val.startsWith('http') ? val : `https://${val}`;
        rowHtml += `<td class="col-maps" data-col-id="${colId}" style="text-align: center;"><a class="cell-link" data-maps-preview="1" data-row-id="${row.id}" href="${escapeHtml(linkHref)}" target="_blank" rel="noreferrer">📍 Mở Maps</a></td>`;
      } else if (colDef.key === 'address') {
        let addrDupTag = '';
        if (row.isDup && row.isDupDb && row.dupDbAddress) {
          addrDupTag = ` <span class="badge-dup-tag badge-dup-db-tag" title="Trùng Địa chỉ với dữ liệu trong kho DB">[Trùng kho DB]</span>`;
        } else if (row.dupAddressFirstStt && row.isDup) {
          addrDupTag = ` <span class="badge-dup-tag" title="Trùng Địa chỉ với cơ sở gốc tại STT #${row.dupAddressFirstStt}">[Trùng #${row.dupAddressFirstStt}]</span>`;
        } else if (row.hasDupAddressFollowers) {
          addrDupTag = ` <span class="badge-dup-orig-tag" title="Địa chỉ gốc đầu tiên tại STT #${displayStt}">[Gốc #${displayStt}]</span>`;
        }
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><div class="cell-text-truncated" title="${escapeHtml(val)}">${escapeHtml(val)}${addrDupTag}</div></td>`;
      } else if (colDef.key === 'ward') {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="badge-cat-tag" style="background: var(--primary-light); color: var(--primary); font-weight: 600;" title="${escapeHtml(val)}">🏘️ ${escapeHtml(val)}</span></td>`;
      } else if (colDef.key === 'province') {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="badge-cat-tag" style="background: var(--bg-card-subtle); color: var(--text-main); font-weight: 600; border: 1px solid var(--border-color);" title="${escapeHtml(val)}">📍 ${escapeHtml(val)}</span></td>`;
      } else {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><div class="cell-text-truncated" title="${escapeHtml(val)}">${escapeHtml(val)}</div></td>`;
      }
    }

    rowHtml += `
      <td class="col-action" style="text-align: center; white-space: nowrap;">
        <div style="display: inline-flex; align-items: center; justify-content: center; gap: 6px;">
          <button type="button" class="btn-view-row" onclick="openRowDetail(${row.id})" title="Xem đầy đủ 26 trường">
            👁️ Xem
          </button>
          <button type="button" class="btn-delete-row" onclick="deleteSingleRow(${row.id})" title="Chủ động xóa dữ liệu nhà cung cấp này">
            🗑️ Xóa
          </button>
        </div>
      </td>
    </tr>`;

    return rowHtml;
  }).join('');

  const pageStartEl = document.getElementById('pageStart');
  if (pageStartEl) pageStartEl.textContent = totalRows === 0 ? '0' : (startIndex + 1).toLocaleString();

  const pageEndEl = document.getElementById('pageEnd');
  if (pageEndEl) pageEndEl.textContent = endIndex.toLocaleString();

  const pageTotalEl = document.getElementById('pageTotal');
  if (pageTotalEl) pageTotalEl.textContent = totalRows.toLocaleString();

  const pageCurrentEl = document.getElementById('pageCurrent');
  if (pageCurrentEl) pageCurrentEl.textContent = `${currentPage} / ${totalPages}`;

  const pageJumpInput = document.getElementById('pageJumpInput');
  if (pageJumpInput) {
    pageJumpInput.value = currentPage;
    pageJumpInput.max = totalPages;
  }

  const pageTotalPages = document.getElementById('pageTotalPages');
  if (pageTotalPages) pageTotalPages.textContent = totalPages.toLocaleString();

  const pageSizeSelect = document.getElementById('pageSizeSelect');
  if (pageSizeSelect) {
    if (pageSize >= 999999) {
      pageSizeSelect.value = 'all';
    } else {
      pageSizeSelect.value = String(pageSize);
    }
  }

  const btnFirstPage = document.getElementById('btnFirstPage');
  if (btnFirstPage) btnFirstPage.disabled = currentPage <= 1;

  const btnPrevPage = document.getElementById('btnPrevPage');
  if (btnPrevPage) btnPrevPage.disabled = currentPage <= 1;

  const btnNextPage = document.getElementById('btnNextPage');
  if (btnNextPage) btnNextPage.disabled = currentPage >= totalPages;

  const btnLastPage = document.getElementById('btnLastPage');
  if (btnLastPage) btnLastPage.disabled = currentPage >= totalPages;

  // Đồng bộ trạng thái chọn hàng loạt & nút Xóa đã chọn trên bảng chính
  if (!mainTableBulkManager) initMainTableBulkManager();
  if (mainTableBulkManager) mainTableBulkManager.syncUI();

  // Thiết lập lắng nghe cuộn trên tableContainer
  if (typeof setupMainTableScrollListener === 'function') {
    setupMainTableScrollListener();
  }

  // Đồng bộ số lượng cột hiển thị chủ động trên nút bộ lọc
  if (typeof updateActiveDisplayButtonUI === 'function') {
    updateActiveDisplayButtonUI();
  }
}

function changePage(delta) {
  const totalRows = displayedDataset.length;
  if (totalRows === 0) return;
  const currentLimit = (pageSize === 'all' || pageSize >= 999999) ? (totalRows || 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  currentPage += delta;
  if (currentPage < 1) currentPage = 1;
  if (currentPage > totalPages) currentPage = totalPages;
  renderTable();
  const tableContainer = document.getElementById('tableContainer');
  if (tableContainer) tableContainer.scrollTop = 0;
}

function goToPage(targetPage) {
  const totalRows = displayedDataset.length;
  if (totalRows === 0) return;
  const currentLimit = (pageSize === 'all' || pageSize >= 999999) ? (totalRows || 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  let p = parseInt(targetPage, 10);
  if (isNaN(p)) {
    const input = document.getElementById('pageJumpInput');
    if (input) input.value = currentPage;
    return;
  }
  if (p < 1) p = 1;
  if (p > totalPages) p = totalPages;
  currentPage = p;
  renderTable();
  const tableContainer = document.getElementById('tableContainer');
  if (tableContainer) tableContainer.scrollTop = 0;
}

function goToLastPage() {
  const totalRows = displayedDataset.length;
  if (totalRows === 0) return;
  const currentLimit = (pageSize === 'all' || pageSize >= 999999) ? (totalRows || 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  goToPage(totalPages);
}

function changePageSize(val) {
  if (val === 'all') {
    pageSize = 999999;
  } else {
    pageSize = parseInt(val, 10) || 50;
  }
  try {
    localStorage.setItem('preferred_page_size', String(val));
  } catch (e) {}
  currentPage = 1;
  renderTable();
  const tableContainer = document.getElementById('tableContainer');
  if (tableContainer) tableContainer.scrollTop = 0;
}

// ROW DETAIL MODAL
function openRowDetail(rowId) {
  const item = hotelDataset.find(r => r.id === rowId);
  if (!item) return;

  document.getElementById('modalHotelTitle').textContent = item.cells[0] || '(Chưa có tên)';

  const groups = {
    base: { title: '🏨 Thông tin cơ bản (Cột 1 - 7)', items: [] },
    email: { title: '📧 Kênh Email (Cột 8 - 15)', items: [] },
    zalo: { title: '💬 Kênh Zalo (Cột 16 - 23)', items: [] },
    extra: { title: '📍 Khác & Địa chỉ (Cột 24 - 26)', items: [] }
  };

  SCHEMA_26.forEach(col => {
    const val = item.cells[col.id] || '(trống)';
    groups[col.group].items.push({ name: col.name, val: val });
  });

  const container = document.getElementById('modalDetailContent');
  container.innerHTML = Object.values(groups).map(g => `
    <div class="detail-section">
      <div class="detail-section-title">${g.title}</div>
      ${g.items.map(it => `
        <div class="detail-row">
          <span class="detail-label">${it.name}:</span>
          <span class="detail-val">${escapeHtml(it.val)}</span>
        </div>
      `).join('')}
    </div>
  `).join('');

  document.getElementById('detailModal').classList.add('open');
}

function closeDetailModal() {
  document.getElementById('detailModal').classList.remove('open');
}

// ========================================================
// CHỦ ĐỘNG XÓA TỪNG DÒNG DỮ LIỆU (QUYỀN HẠN TỐI CAO - CÓ CẢNH BÁO KHIÊN)
// ========================================================

let pendingDeleteRowId = null;

function deleteSingleRow(rowId) {
  const item = hotelDataset.find(r => r.id === rowId);
  if (!item) {
    showToast('Không tìm thấy dòng dữ liệu cần xóa!', 'warning');
    return;
  }

  pendingDeleteRowId = rowId;

  const isPassive = !!item.isPassiveProtected;
  const isSmart = !!(item.isSmartProtected || item.isSmartDual);
  const isShielded = isPassive || isSmart;

  // Nếu cơ sở KHÔNG có khiên bảo vệ -> Xóa ngay lập tức không cần hiện popup hỏi
  if (!isShielded) {
    executeDeleteSingleRow();
    return;
  }

  // Nếu cơ sở CÓ khiên bảo vệ -> Điền thông tin và mở popup cảnh báo xác nhận
  const nameEl = document.getElementById('deleteConfirmHotelName');
  const phoneEl = document.getElementById('deleteConfirmHotelPhone');
  const emailEl = document.getElementById('deleteConfirmHotelEmail');
  const titleEl = document.getElementById('confirmDeleteModalTitle');
  const bannerEl = document.getElementById('deleteShieldWarningBanner');
  const reasonEl = document.getElementById('deleteShieldReasonText');

  if (nameEl) nameEl.textContent = item.cells[0] || '(Chưa có tên)';
  if (phoneEl) phoneEl.textContent = item.cells[2] || '(Trống)';
  if (emailEl) emailEl.textContent = item.cells[1] || '(Trống)';

  let reasons = [];
  if (isPassive) {
    const pReasons = (item.passiveProtectReasons && item.passiveProtectReasons.length > 0)
      ? item.passiveProtectReasons.join(', ')
      : 'Có dữ liệu tương tác/báo giá';
    reasons.push(`Bảo vệ thụ động: ${pReasons}`);
  }
  if (isSmart) {
    reasons.push(`Bộ lọc thông minh: Khớp từ khóa '${item.matchedProtectKw || ''}'`);
  }
  if (reasonEl) reasonEl.innerHTML = reasons.map(r => `• ${escapeHtml(r)}`).join('<br>');
  if (bannerEl) bannerEl.style.display = 'block';
  if (titleEl) titleEl.innerHTML = `<span>🛡️⚠️</span> Xác Nhận Xóa Cơ Sở Có Khiên Bảo Vệ`;

  const modal = document.getElementById('confirmDeleteRowModal');
  if (modal) modal.classList.add('open');
}

// Alias tương thích với Ngot_Huy
const deleteTableRow = deleteSingleRow;

function closeConfirmDeleteModal() {
  const modal = document.getElementById('confirmDeleteRowModal');
  if (modal) modal.classList.remove('open');
  pendingDeleteRowId = null;
}

function executeDeleteSingleRow() {
  if (pendingDeleteRowId === null) return;
  const targetId = pendingDeleteRowId;
  const itemIndex = hotelDataset.findIndex(r => r.id === targetId);
  if (itemIndex === -1) {
    closeConfirmDeleteModal();
    return;
  }

  const targetItem = hotelDataset[itemIndex];
  const isPassive = !!targetItem.isPassiveProtected;
  const isSmart = !!(targetItem.isSmartProtected || targetItem.isSmartDual);
  const isShielded = isPassive || isSmart;

  // Ghi vào Lịch sử lọc (Filter History)
  if (typeof filterHistoryList !== 'undefined') {
    const historyReason = isShielded
      ? `Xóa chủ động (Có khiên 🛡️: ${isPassive ? 'Thụ động' : 'Từ khóa'})`
      : 'Xóa chủ động';
    const clonedItem = JSON.parse(JSON.stringify(targetItem));
    if (clonedItem._historyStt) delete clonedItem._historyStt;
    filterHistoryList.push({
      id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
      item: clonedItem,
      sourceType: 'table',
      reason: historyReason,
      timestamp: new Date().toLocaleTimeString('vi-VN')
    });
  }

  // Xóa khỏi bảng dữ liệu chính (hotelDataset)
  hotelDataset.splice(itemIndex, 1);

  if (typeof lastRenderedDropdownTab !== 'undefined') {
    lastRenderedDropdownTab = null;
  }

  closeConfirmDeleteModal();

  // Đánh giá lại toàn bộ và cập nhật giao diện
  if (typeof purgeInvalidIdsFromMainTabStates === 'function') purgeInvalidIdsFromMainTabStates();
  if (typeof analyzeAndCheckDuplicates === 'function') analyzeAndCheckDuplicates();
  if (typeof evaluatePassiveProtectionOnDataset === 'function') evaluatePassiveProtectionOnDataset();
  if (typeof evaluateSmartFiltersOnDataset === 'function') evaluateSmartFiltersOnDataset();
  if (typeof populateDropdownFilters === 'function') populateDropdownFilters();
  if (typeof applyFilters === 'function') applyFilters();
  if (typeof updateGeneralStats === 'function') updateGeneralStats();
  if (typeof updateDupUIStats === 'function') updateDupUIStats();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();

  const hotelName = targetItem.cells[0] || 'Cơ sở';
  showToast(`Đã xóa chủ động cơ sở: "${hotelName}"`, 'success');
}

// ========================================================
// XÓA HÀNG LOẠT TRÊN BẢNG CHÍNH (BULK DELETE MAIN TABLE)
// ========================================================
function bulkDeleteMainTableRows(selectedIds) {
  if (!selectedIds || selectedIds.length === 0) return;
  const set = new Set(selectedIds.map(String));

  const itemsToDelete = [];
  hotelDataset = hotelDataset.filter(item => {
    if (set.has(String(item.id))) {
      itemsToDelete.push(item);
      return false;
    }
    return true;
  });

  if (itemsToDelete.length > 0 && typeof filterHistoryList !== 'undefined') {
    const timestamp = new Date().toLocaleTimeString('vi-VN');
    itemsToDelete.forEach(targetItem => {
      const isPassive = !!targetItem.isPassiveProtected;
      const isSmart = !!(targetItem.isSmartProtected || targetItem.isSmartDual);
      const isShielded = isPassive || isSmart;
      const historyReason = isShielded
        ? `Xóa chủ động hàng loạt (Có khiên 🛡️: ${isPassive ? 'Thụ động' : 'Từ khóa'})`
        : 'Xóa chủ động hàng loạt';

      const clonedItem = JSON.parse(JSON.stringify(targetItem));
      if (clonedItem._historyStt) delete clonedItem._historyStt;
      filterHistoryList.push({
        id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
        item: clonedItem,
        sourceType: 'table',
        reason: historyReason,
        timestamp: timestamp
      });
    });
  }

  if (typeof lastRenderedDropdownTab !== 'undefined') {
    lastRenderedDropdownTab = null;
  }

  // Đánh giá lại toàn bộ và cập nhật giao diện
  if (typeof purgeInvalidIdsFromMainTabStates === 'function') purgeInvalidIdsFromMainTabStates();
  if (typeof analyzeAndCheckDuplicates === 'function') analyzeAndCheckDuplicates();
  if (typeof evaluatePassiveProtectionOnDataset === 'function') evaluatePassiveProtectionOnDataset();
  if (typeof evaluateSmartFiltersOnDataset === 'function') evaluateSmartFiltersOnDataset();
  if (typeof populateDropdownFilters === 'function') populateDropdownFilters();
  if (typeof applyFilters === 'function') applyFilters();
  if (typeof updateGeneralStats === 'function') updateGeneralStats();
  if (typeof updateDupUIStats === 'function') updateDupUIStats();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();

  showToast(`Đã xóa thành công ${itemsToDelete.length} cơ sở đã chọn (đã lưu vào Lịch sử lọc)!`, 'success');
}

// ========================================================
// XÓA TRẮNG DỮ LIỆU HIỆN TẠI
// ========================================================

function clearCurrentData() {
  if (confirm('Bạn có chắc chắn muốn xóa toàn bộ bảng dữ liệu hiện tại?')) {
    hotelDataset = [];
    displayedDataset = [];
    filterHistoryList = [];
    if (typeof resetHistoryTabSttCounters === 'function') resetHistoryTabSttCounters();
    currentPage = 1;
    originalDatasetSnapshot = null;
    dupCheckPerformed = false;
    dupStats = { total: 0, name: 0, phone: 0, email: 0 };
    formatCheckPerformed = false;
    formatWarnedCount = 0;
    formatTotalChecked = 0;
    if (mainTableBulkManager) mainTableBulkManager.clearSelection();
    if (typeof mainTableTabStates !== 'undefined') {
      for (const k of Object.keys(mainTableTabStates)) {
        if (typeof createDefaultMainTabState === 'function') mainTableTabStates[k] = createDefaultMainTabState();
      }
    }
    if (typeof switchActiveWarningType === 'function') switchActiveWarningType('none');
    document.getElementById('fileInput').value = '';
    updateCurrentFileNameDisplay('');
    const resetBtn = document.getElementById('btnResetSort');
    if (resetBtn) resetBtn.style.display = 'none';
    if (typeof workspaces !== 'undefined' && workspaces[currentWorkspace]) {
      workspaces[currentWorkspace] = createDefaultWorkspaceState(currentWorkspace);
    }
    updateGeneralStats();
    evaluateSmartFiltersOnDataset();
    if (typeof updateFormatUIStats === 'function') updateFormatUIStats();
    applyFilters();
    updateDupUIStats();
    showToast('Đã xóa dữ liệu trên bảng.', 'info');
  }
}

// ========================================================
// KÉO GIÃN ĐỘ RỘNG CỘT TÊN NHÀ HÀNG (CHỈ ÁP DỤNG TAB NHÀ HÀNG)
// ========================================================
function initRestaurantColResize(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  const th = document.querySelector('th.col-hotel-name');
  if (!th) return;

  const startX = e.pageX;
  const startWidth = th.offsetWidth || restaurantCol0Width || 320;
  const resizer = e.target;
  if (resizer) resizer.classList.add('resizing');
  document.body.classList.add('is-resizing-column');

  let tooltip = document.createElement('div');
  tooltip.className = 'col-resize-tooltip';
  tooltip.textContent = `Độ rộng: ${startWidth}px`;
  tooltip.style.left = `${e.pageX + 12}px`;
  tooltip.style.top = `${e.pageY + 12}px`;
  document.body.appendChild(tooltip);

  function onMouseMove(ev) {
    const delta = ev.pageX - startX;
    let newWidth = Math.round(startWidth + delta);
    if (newWidth < 180) newWidth = 180;
    if (newWidth > 1200) newWidth = 1200;

    restaurantCol0Width = newWidth;
    document.documentElement.style.setProperty('--restaurant-name-width', `${newWidth}px`);
    if (tooltip) {
      tooltip.textContent = `Độ rộng: ${newWidth}px`;
      tooltip.style.left = `${ev.pageX + 12}px`;
      tooltip.style.top = `${ev.pageY + 12}px`;
    }
  }

  function onMouseUp() {
    if (resizer) resizer.classList.remove('resizing');
    document.body.classList.remove('is-resizing-column');
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    if (tooltip) {
      tooltip.remove();
      tooltip = null;
    }
    try {
      localStorage.setItem('res_col0_width', String(restaurantCol0Width));
    } catch (err) {}
    if (typeof workspaces !== 'undefined' && workspaces.restaurant) {
      workspaces.restaurant.restaurantCol0Width = restaurantCol0Width;
    }
  }

  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
}

function resetRestaurantColWidth(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  restaurantCol0Width = 320;
  document.documentElement.style.setProperty('--restaurant-name-width', '320px');
  try {
    localStorage.setItem('res_col0_width', '320');
  } catch (err) {}
  if (typeof workspaces !== 'undefined' && workspaces.restaurant) {
    workspaces.restaurant.restaurantCol0Width = 320;
  }
  if (typeof showToast === 'function') {
    showToast('Đã đặt lại độ rộng cột Tên nhà hàng về mặc định (320px)', 'info');
  }
}

// ========================================================
// TOOLTIP HIỂN THỊ DANH SÁCH DỌC NGUYÊN NHÂN LỌC BỊ ĐỘNG KHI HOVER
// ========================================================
function showPassiveWarningTooltip(e, rowId) {
  if (e && e.stopPropagation) {
    e.stopPropagation();
  }
  const target = (e && (e.currentTarget || e.target)) ? (e.currentTarget || e.target) : null;
  if (!target) return;

  let reasons = null;
  const rawReasons = target.getAttribute('data-reasons');
  if (rawReasons) {
    try {
      reasons = JSON.parse(rawReasons);
    } catch (err) {}
  }

  if (!reasons || !Array.isArray(reasons) || reasons.length === 0) {
    const activeData = (typeof hotelDataset !== 'undefined' && Array.isArray(hotelDataset))
      ? hotelDataset
      : ((typeof displayedDataset !== 'undefined' && Array.isArray(displayedDataset)) ? displayedDataset : []);
    const item = activeData.find(r => String(r.id) === String(rowId));
    if (item && item.passiveFilterReasons) {
      reasons = item.passiveFilterReasons;
    }
  }

  if (!reasons || !Array.isArray(reasons) || reasons.length === 0) return;

  let tooltipEl = document.getElementById('passiveWarningTooltip');
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'passiveWarningTooltip';
    tooltipEl.className = 'passive-warning-tooltip';
    document.body.appendChild(tooltipEl);
  }

  const listHtml = reasons.map(r => {
    let color = '#FF0000';
    let defaultLabel = 'Nhà cung cấp không phù hợp';
    if (r.type === 'category') {
      color = '#FFD700';
      defaultLabel = 'Loại hình không phù hợp';
    } else if (r.type === 'address') {
      color = '#8A2BE2';
      defaultLabel = 'Địa điểm không phù hợp';
    }
    const label = r.label || defaultLabel;
    const detail = r.title || (r.keyword ? `Khớp từ khóa: "${r.keyword}"` : '');

    return `
      <div class="passive-tooltip-item">
        <span class="passive-tooltip-item-dot" style="background-color: ${color};"></span>
        <div class="passive-tooltip-item-content">
          <span class="passive-tooltip-item-label" style="color: ${color};">${escapeHtml(label)}</span>
          ${detail ? `<span class="passive-tooltip-item-detail">${escapeHtml(detail)}</span>` : ''}
        </div>
      </div>
    `;
  }).join('');

  tooltipEl.innerHTML = `
    <div class="passive-tooltip-title">
      <span>⚡ Cảnh báo Lọc bị động (${reasons.length})</span>
    </div>
    <div class="passive-tooltip-list">
      ${listHtml}
    </div>
  `;

  // Hiển thị tạm thời để đo kích thước offsetWidth / offsetHeight
  tooltipEl.style.display = 'block';
  tooltipEl.style.visibility = 'hidden';
  tooltipEl.classList.add('is-visible');

  const rect = target.getBoundingClientRect();
  const tipWidth = tooltipEl.offsetWidth || 260;
  const tipHeight = tooltipEl.offsetHeight || 90;

  // Tính tọa độ VIEWPORT thuần túy (vì position: fixed, KHÔNG cộng window.scrollX / scrollY!)
  let left = rect.left;
  let top = rect.bottom + 6;

  // Tránh tràn mép phải màn hình
  if (left + tipWidth > window.innerWidth - 10) {
    left = Math.max(10, window.innerWidth - tipWidth - 10);
  }

  // Tránh tràn mép dưới màn hình (hiển thị phía trên hình tròn nếu bên dưới không đủ chỗ)
  if (top + tipHeight > window.innerHeight - 10) {
    top = Math.max(10, rect.top - tipHeight - 6);
  }

  tooltipEl.style.left = `${left}px`;
  tooltipEl.style.top = `${top}px`;
  tooltipEl.style.visibility = 'visible';
  tooltipEl.style.opacity = '1';
}

function hidePassiveWarningTooltip() {
  const tooltipEl = document.getElementById('passiveWarningTooltip');
  if (tooltipEl) {
    tooltipEl.classList.remove('is-visible');
    tooltipEl.style.display = 'none';
    tooltipEl.style.visibility = 'hidden';
    tooltipEl.style.opacity = '0';
  }
}

// Khởi tạo Bulk Manager cho bảng chính & sự kiện tooltip
if (typeof window !== 'undefined') {
  initMainTableBulkManager();
  try {
    localStorage.removeItem('main_col_name_width');
  } catch (e) {}

  window.addEventListener('scroll', hidePassiveWarningTooltip, { passive: true });
  document.addEventListener('click', hidePassiveWarningTooltip);
  const tblContainer = document.getElementById('tableContainer');
  if (tblContainer) {
    tblContainer.addEventListener('scroll', hidePassiveWarningTooltip, { passive: true });
  }
}

