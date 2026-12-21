
// ========================================================
// HIỆU NĂNG CAO: PHÂN TRANG CHUẨN + TÁCH BIỆT 2 BẢNG & VIRTUAL SCROLLING DỰ PHÒNG
// ========================================================
let isHistoryModalOpen = false;
let hasPendingMainTableUpdate = false;
let historySearchDebounceTimer = null;

// CẤU HÌNH PHÂN TRANG CHO POPUP LỊCH SỬ LỌC (GIỐNG BẢNG CHÍNH BÊN NGOÀI)
let historyCurrentPage = 1;
let historyPageSize = 50;
let currentHistoryPageItems = [];
let currentHistoryPageStartIndex = 0;

try {
  const savedHistPageSize = localStorage.getItem('preferred_history_page_size');
  if (savedHistPageSize === 'all') {
    historyPageSize = 999999;
  } else if (savedHistPageSize) {
    const parsedSize = parseInt(savedHistPageSize, 10);
    if (!isNaN(parsedSize) && parsedSize > 0) historyPageSize = parsedSize;
  }
} catch (e) { }

function debounceHistorySearch() {
  if (historySearchDebounceTimer) clearTimeout(historySearchDebounceTimer);
  historySearchDebounceTimer = setTimeout(() => {
    historyCurrentPage = 1;
    const container = document.getElementById('historyTableContainer');
    if (container) container.scrollTop = 0;
    renderFilterHistoryTable();
  }, 120);
}

const VIRTUAL_ROW_HEIGHT = 44;
const VIRTUAL_BUFFER = 20;
const VIRTUAL_THRESHOLD = 200;

let historyVirtualState = {
  scrollTop: 0,
  startIndex: -1,
  endIndex: -1
};

/**
 * FILTER & DELETION HISTORY ENGINE (LỊCH SỬ LỌC)
 * Quản lý các dòng dữ liệu bị loại bỏ/ẩn qua các bộ lọc và khối trùng lặp
 */

let currentHistorySource = 'all'; // 'all' | 'dup' | 'smart' | 'table'
let selectedHistoryReasons = null; // null = chọn tất cả; hoặc Set các lý do được chọn
let lastComputedReasonCounts = {};

let selectedHistoryProvinces = null; // null = chọn tất cả tỉnh; hoặc Set các tỉnh được chọn
let lastComputedProvinceCounts = {};
let isProvinceSubmenuExpanded = false;
let provinceSearchFilterQuery = '';

let selectedHistoryCategories = null; // null = chọn tất cả category; hoặc Set các category được chọn
let lastComputedCategoryCounts = {};
let isCategorySubmenuExpanded = false;
let categorySearchFilterQuery = '';

let selectedHistoryTargets = null; // null = chọn tất cả mục tiêu; hoặc Set các mục tiêu được chọn
let lastComputedTargetCounts = {};
let isTargetSubmenuExpanded = false;
let targetSearchFilterQuery = '';

let currentHistoryFilteredItems = []; // Lưu danh sách các dòng đang hiển thị thực tế sau khi lọc
let lastRenderedDropdownTab = null;
let lastRenderedDropdownKeys = '';
let lastRenderedTotalProvinces = -1;
let lastRenderedTotalCategories = -1;
let lastRenderedTotalTargets = -1;


// ========================================================
// QUẢN LÝ TRẠNG THÁI RIÊNG BIỆT CHO TỪNG TAB TRONG POPUP
// (Bảo toàn checkbox đã chọn, bộ lọc nguyên nhân, tìm kiếm, scroll, batch edit)
// ========================================================
function createDefaultHistoryTabState() {
  return {
    selectedIds: new Set(),
    selectedHistoryReasons: null,
    selectedHistoryProvinces: null,
    selectedHistoryCategories: null,
    selectedHistoryTargets: null,
    searchQuery: '',
    searchColumn: 'all',
    currentPage: 1,
    scrollTop: 0,
    scrollLeft: 0,
    historyDashDupsChecked: false,
    isBatchEditDashActive: false,
    batchEditKeywords: '',
    showSelectedOnly: false
  };
}

const historyTabStates = {
  all: createDefaultHistoryTabState(),
  dup: createDefaultHistoryTabState(),
  smart: createDefaultHistoryTabState(),
  format: createDefaultHistoryTabState(),
  table: createDefaultHistoryTabState()
};

function getHistoryTabState(tabKey) {
  const k = tabKey || 'all';
  if (!historyTabStates[k]) {
    historyTabStates[k] = createDefaultHistoryTabState();
  }
  return historyTabStates[k];
}

function saveCurrentTabState() {
  const currentTab = currentHistorySource || 'all';
  const state = getHistoryTabState(currentTab);

  if (historyBulkManager) {
    state.selectedIds = new Set(historyBulkManager.selectedIds);
  }

  state.selectedHistoryReasons = selectedHistoryReasons ? new Set(selectedHistoryReasons) : null;
  state.selectedHistoryProvinces = selectedHistoryProvinces ? new Set(selectedHistoryProvinces) : null;
  state.selectedHistoryCategories = selectedHistoryCategories ? new Set(selectedHistoryCategories) : null;
  state.selectedHistoryTargets = selectedHistoryTargets ? new Set(selectedHistoryTargets) : null;

  const searchInput = document.getElementById('historySearchInput');
  state.searchQuery = searchInput ? searchInput.value : '';
  state.searchColumn = currentHistorySearchColumn || 'all';
  state.currentPage = historyCurrentPage || 1;

  const container = document.getElementById('historyTableContainer');
  if (container) {
    state.scrollTop = container.scrollTop || 0;
    state.scrollLeft = container.scrollLeft || 0;
  }

  state.historyDashDupsChecked = !!historyDashDupsChecked;
  state.isBatchEditDashActive = !!isBatchEditDashActive;
  const kwInput = document.getElementById('historyBatchEditKeywordsInput');
  if (kwInput) {
    state.batchEditKeywords = kwInput.value || '';
  }
  state.showSelectedOnly = !!isHistoryShowSelectedOnly;
}

function restoreTabState(targetTab) {
  const state = getHistoryTabState(targetTab);

  // 1. Phục hồi bộ lọc nguyên nhân & các bộ lọc con (tỉnh thành, category, mục tiêu)
  selectedHistoryReasons = state.selectedHistoryReasons ? new Set(state.selectedHistoryReasons) : null;
  selectedHistoryProvinces = state.selectedHistoryProvinces ? new Set(state.selectedHistoryProvinces) : null;
  selectedHistoryCategories = state.selectedHistoryCategories ? new Set(state.selectedHistoryCategories) : null;
  selectedHistoryTargets = state.selectedHistoryTargets ? new Set(state.selectedHistoryTargets) : null;
  isProvinceSubmenuExpanded = false;
  isCategorySubmenuExpanded = false;
  isTargetSubmenuExpanded = false;
  provinceSearchFilterQuery = '';
  categorySearchFilterQuery = '';
  targetSearchFilterQuery = '';
  lastRenderedDropdownTab = null;
  closeHistoryReasonDropdown();

  // 2. Phục hồi tìm kiếm
  const searchInput = document.getElementById('historySearchInput');
  if (searchInput) {
    searchInput.value = state.searchQuery || '';
  }
  currentHistorySearchColumn = state.searchColumn || 'all';
  const colLabel = document.getElementById('historySearchColLabel');
  if (colLabel) {
    const colNameMap = {
      all: 'Tất cả cột',
      name: 'Tên khách sạn',
      hotelName: 'Tên khách sạn',
      email: 'Email',
      phone: 'Phone',
      category: 'CategoryName',
      address: 'Địa chỉ',
      maps: 'Maps Url',
      quote: 'Nhận HĐ báo giá',
      reason: 'Nguyên nhân'
    };
    colLabel.textContent = colNameMap[currentHistorySearchColumn] || 'Tất cả cột';
  }
  document.querySelectorAll('.history-search-col-option').forEach(opt => {
    opt.classList.toggle('active', opt.getAttribute('data-col') === currentHistorySearchColumn);
  });
  closeHistorySearchColDropdown();

  // 3. Phục hồi trạng thái dash dups & batch edit
  historyDashDupsChecked = !!state.historyDashDupsChecked;
  isBatchEditDashActive = !!state.isBatchEditDashActive;
  const kwInput = document.getElementById('historyBatchEditKeywordsInput');
  if (kwInput && state.batchEditKeywords !== undefined) {
    kwInput.value = state.batchEditKeywords;
  }

  // 4. Phục hồi danh sách chọn trong historyBulkManager
  if (historyBulkManager) {
    historyBulkManager.selectedIds = new Set(state.selectedIds);
  }

  // 4.1. Phục hồi trạng thái chỉ xem DL được chọn & số trang
  isHistoryShowSelectedOnly = !!state.showSelectedOnly;
  historyCurrentPage = state.currentPage || 1;
  if (typeof updateHistoryShowSelectedOnlyUI === 'function') {
    updateHistoryShowSelectedOnlyUI();
  }

  // 5. Cập nhật tab active trên giao diện
  currentHistorySource = targetTab;
  document.querySelectorAll('.history-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-source') === currentHistorySource);
  });

  // 6. Phục hồi vị trí cuộn trước khi render để lát cắt ảo đọc đúng scrollTop
  const container = document.getElementById('historyTableContainer');
  if (container) {
    container.scrollTop = state.scrollTop || 0;
    container.scrollLeft = state.scrollLeft || 0;
  }

  // 7. Render bảng lịch sử lọc
  renderFilterHistoryTable();

  // 8. Đảm bảo vị trí cuộn sau khi render
  if (container) {
    container.scrollTop = state.scrollTop || 0;
    container.scrollLeft = state.scrollLeft || 0;
    if (typeof renderHistoryVirtualSlice === 'function') {
      renderHistoryVirtualSlice(true);
    }
  }

  // Khôi phục thêm một lần qua requestAnimationFrame để đảm bảo sau reflow DOM
  requestAnimationFrame(() => {
    if (container) {
      container.scrollTop = state.scrollTop || 0;
      container.scrollLeft = state.scrollLeft || 0;
      if (typeof renderHistoryVirtualSlice === 'function') {
        renderHistoryVirtualSlice(true);
      }
    }
  });

  // 9. Đồng bộ giao diện checkbox và các nút bulk
  if (historyBulkManager) {
    historyBulkManager.syncUI();
  }
  if (typeof updateConfirmBatchEditBtn === 'function') {
    updateConfirmBatchEditBtn();
  }
}

function purgeInvalidIdsFromTabStates() {
  const validIds = new Set(filterHistoryList.map(h => String(h.id)));
  if (typeof getTableFilteredOutItems === 'function') {
    getTableFilteredOutItems().forEach(t => validIds.add(String(t.id)));
  }
  for (const tabKey of Object.keys(historyTabStates)) {
    const state = historyTabStates[tabKey];
    if (state && state.selectedIds) {
      for (const id of state.selectedIds) {
        if (!validIds.has(String(id))) {
          state.selectedIds.delete(id);
        }
      }
    }
  }
}

// BULK SELECTION MANAGER CHO BẢNG LỊCH SỬ LỌC
let historyBulkManager = null;
function initHistoryBulkManager() {
  if (typeof BulkSelectionManager === 'undefined') return;
  historyBulkManager = new BulkSelectionManager({
    tableId: 'historyTable',
    selectAllId: 'historySelectAll',
    rowCheckboxClass: 'history-row-cb',
    buttonIds: ['btnHistoryBulkDelete', 'btnHistoryBulkDeleteToolbar'],
    restoreButtonIds: ['btnHistoryBulkRestore', 'btnHistoryBulkRestoreToolbar'],
    restoreBtnLabelTemplate: (count) => `↩️ Khôi phục đã chọn (${count})`,
    getVisibleIds: () => (currentHistoryPageItems || []).map(entry => entry.id),
    getAllItemIds: () => {
      const histIds = filterHistoryList.map(h => h.id);
      const tableIds = (typeof getTableFilteredOutItems === 'function') ? getTableFilteredOutItems().map(t => t.id) : [];
      return [...histIds, ...tableIds];
    },
    confirmTitle: 'Xác Nhận Xóa Dữ Liệu Lịch Sử',
    confirmMessage: (count) => `Bạn có chắc chắn muốn xóa vĩnh viễn <strong style="color: var(--danger); font-size: 1.05rem;">${count}</strong> bản ghi đã chọn khỏi lịch sử?`,
    confirmNote: '⚠️ <strong>Cảnh báo:</strong> Các bản ghi này sẽ bị loại bỏ vĩnh viễn khỏi danh sách lịch sử và không thể khôi phục.',
    confirmBtnText: '🗑️ Xác nhận xóa vĩnh viễn',
    btnLabelTemplate: (count) => `🗑️ Xóa đã chọn (${count})`,
    onDelete: (selectedIds) => {
      bulkDeleteHistoryItems(selectedIds);
    }
  });
}

const REASON_METADATA = {
  'Trùng tên': { label: 'Trùng tên', icon: '🏷️' },
  'Trùng SĐT': { label: 'Trùng Số điện thoại', icon: '📞' },
  'Trùng Email': { label: 'Trùng Email', icon: '✉️' },
  'Trùng địa chỉ': { label: 'Trùng Địa chỉ', icon: '📍' },
  'Trùng tên nhà cung cấp, số điện thoại': { label: 'Trùng tên, SĐT', icon: '👥' },
  'Trùng số điện thoại, địa chỉ': { label: 'Trùng SĐT, địa chỉ', icon: '📞📍' },
  'Trùng số điện thoại, email': { label: 'Trùng SĐT, email', icon: '📞✉️' },
  'Trùng tên nhà cung cấp, địa chỉ': { label: 'Trùng tên, địa chỉ', icon: '👥📍' },
  'Trùng tên nhà cung cấp, email': { label: 'Trùng tên, email', icon: '👥✉️' },
  'Trùng tên nhà cung cấp, số điện thoại, địa chỉ': { label: 'Trùng tên, SĐT, địa chỉ', icon: '⚡' },
  'Trùng tên nhà cung cấp, số điện thoại, email': { label: 'Trùng tên, SĐT, email', icon: '⚡' },
  'Trùng tên nhà cung cấp, số điện thoại (DB)': { label: 'Trùng tên, SĐT (DB)', icon: '🗄️' },
  'Trùng số điện thoại, địa chỉ (DB)': { label: 'Trùng SĐT, địa chỉ (DB)', icon: '🗄️' },
  'Trùng số điện thoại, email (DB)': { label: 'Trùng SĐT, email (DB)', icon: '🗄️' },
  'Trùng tên nhà cung cấp, địa chỉ (DB)': { label: 'Trùng tên, địa chỉ (DB)', icon: '🗄️' },
  'Trùng tên nhà cung cấp, email (DB)': { label: 'Trùng tên, email (DB)', icon: '🗄️' },
  'Trùng tên nhà cung cấp, số điện thoại, địa chỉ (DB)': { label: 'Trùng tên, SĐT, địa chỉ (DB)', icon: '🗄️' },
  'Trùng tên nhà cung cấp, số điện thoại, email (DB)': { label: 'Trùng tên, SĐT, email (DB)', icon: '🗄️' },
  'Trùng tên (DB)': { label: 'Trùng tên (DB)', icon: '🗄️' },
  'Trùng SĐT (DB)': { label: 'Trùng SĐT (DB)', icon: '🗄️' },
  'Trùng Email (DB)': { label: 'Trùng Email (DB)', icon: '🗄️' },
  'Trùng địa chỉ (DB)': { label: 'Trùng địa chỉ (DB)', icon: '🗄️' },
  'Trùng lặp': { label: 'Trùng lặp khác', icon: '📑' },
  'Khác tỉnh thành': { label: 'Khác tỉnh thành', icon: '📍' },
  'Khác category': { label: 'Khác category', icon: '🏷️' },
  'Khác dữ liệu được chọn': { label: 'Khác dữ liệu được chọn', icon: '🎯' },
  'Từ khóa Smart Filter': { label: 'Từ khóa (Smart Filter)', icon: '🔍' },
  'Tên chứa dấu (-)': { label: 'Tên chứa dấu (-) (Bộ lọc Format)', icon: '➖' },
  'Sai loại hình': { label: 'Sai loại hình (Bộ lọc Format)', icon: '🏷️' },
  'Khác phân loại': { label: 'Khác category', icon: '🏷️' },
  'Khác NV gọi': { label: 'Khác NV gọi', icon: '👤' },
  'Không khớp tab': { label: 'Không khớp tab', icon: '📑' },
  'Không khớp tìm kiếm': { label: 'Không khớp tìm kiếm', icon: '🔎' },
  'Ẩn bởi bộ lọc': { label: 'Ẩn bởi bộ lọc', icon: '⚡' },
  'Xóa thủ công tại bảng': { label: 'Xóa chủ động / tại bảng', icon: '🗑️' },
  'Khác': { label: 'Nguyên nhân khác', icon: '⚙️' }
};

function getHistoryReasonKey(reason) {
  const r = String(reason || '').trim();
  // Khớp chính xác các lý do đa điều kiện trước
  if (r.includes('Trùng tên nhà cung cấp, số điện thoại, địa chỉ')) {
    return r.includes('(DB)') ? 'Trùng tên nhà cung cấp, số điện thoại, địa chỉ (DB)' : 'Trùng tên nhà cung cấp, số điện thoại, địa chỉ';
  }
  if (r.includes('Trùng tên nhà cung cấp, số điện thoại, email')) {
    return r.includes('(DB)') ? 'Trùng tên nhà cung cấp, số điện thoại, email (DB)' : 'Trùng tên nhà cung cấp, số điện thoại, email';
  }
  if (r.includes('Trùng số điện thoại, địa chỉ')) {
    return r.includes('(DB)') ? 'Trùng số điện thoại, địa chỉ (DB)' : 'Trùng số điện thoại, địa chỉ';
  }
  if (r.includes('Trùng số điện thoại, email')) {
    return r.includes('(DB)') ? 'Trùng số điện thoại, email (DB)' : 'Trùng số điện thoại, email';
  }
  if (r.includes('Trùng tên nhà cung cấp, số điện thoại')) {
    return r.includes('(DB)') ? 'Trùng tên nhà cung cấp, số điện thoại (DB)' : 'Trùng tên nhà cung cấp, số điện thoại';
  }
  if (r.includes('Trùng tên nhà cung cấp, địa chỉ')) {
    return r.includes('(DB)') ? 'Trùng tên nhà cung cấp, địa chỉ (DB)' : 'Trùng tên nhà cung cấp, địa chỉ';
  }
  if (r.includes('Trùng tên nhà cung cấp, email')) {
    return r.includes('(DB)') ? 'Trùng tên nhà cung cấp, email (DB)' : 'Trùng tên nhà cung cấp, email';
  }

  // Khớp DB đơn điều kiện
  if (r.includes('Trùng tên (DB)')) return 'Trùng tên (DB)';
  if (r.includes('Trùng SĐT (DB)')) return 'Trùng SĐT (DB)';
  if (r.includes('Trùng Email (DB)')) return 'Trùng Email (DB)';
  if (r.includes('Trùng địa chỉ (DB)')) return 'Trùng địa chỉ (DB)';

  // Khớp các lý do đơn điều kiện thông thường
  if (r.includes('Trùng tên')) return 'Trùng tên';
  if (r.includes('Trùng SĐT')) return 'Trùng SĐT';
  if (r.includes('Trùng Email')) return 'Trùng Email';
  if (r.includes('Trùng địa chỉ')) return 'Trùng địa chỉ';
  if (r.includes('Trùng lặp')) return 'Trùng lặp';
  if (r.includes('dữ liệu được chọn') || r.includes('dữ liệu mục tiêu') || r.includes('Khác dữ liệu')) return 'Khác dữ liệu được chọn';
  if (r.includes('tỉnh thành')) return 'Khác tỉnh thành';
  if (r.includes('từ khóa') || r.includes('cảnh báo')) return 'Từ khóa Smart Filter';
  if (r.includes('dấu -') || r.includes('dấu (-)') || r.includes('Chứa dấu -') || r.includes('chứa dấu -') || r.includes('Tên chứa dấu (-)')) return 'Tên chứa dấu (-)';
  if (r.includes('Sai loại hình') || r.includes('sai loại hình')) return 'Sai loại hình';
  if (r.includes('category') || r.includes('loại hình') || r.includes('phân loại')) return 'Khác category';
  if (r.includes('NV gọi')) return 'Khác NV gọi';
  if (r.includes('Không khớp tab')) return 'Không khớp tab';
  if (r.includes('tìm kiếm')) return 'Không khớp tìm kiếm';
  if (r.includes('Ẩn bởi bộ lọc')) return 'Ẩn bởi bộ lọc';
  if (r.includes('Xóa thủ công') || r.includes('Xóa tại bảng') || r.includes('Xóa chủ động')) return 'Xóa thủ công tại bảng';
  return r || 'Khác';
}

function extractProvinceFromReason(reason) {
  const m = String(reason || '').match(/Khác tỉnh thành \((.+?)\)/i);
  if (m && m[1]) return m[1].trim();
  return 'Khác / Không rõ';
}

function extractCategoryFromReason(reason) {
  const m = String(reason || '').match(/Khác (?:category|loại hình|phân loại) \((.+?)\)/i);
  if (m && m[1]) return m[1].trim();
  return 'Khác / Không rõ';
}

function extractTargetListFromReason(reason) {
  const m = String(reason || '').match(/Khác dữ liệu (?:được chọn|mục tiêu) \((.+?)\)/i);
  if (!m || !m[1]) return ['Khác / Không rõ'];
  const raw = m[1].trim();
  const parts = raw.split(',').map(s => s.trim()).filter(Boolean);
  return parts.length > 0 ? parts : [raw];
}

// ========================================================
// HÀM TRÍCH XUẤT NGUỒN NHẬN HỢP ĐỒNG BÁO GIÁ (EMAIL / ZALO / ZALO, EMAIL)
// ========================================================
function isQuoteMarked(val) {
  if (val === null || val === undefined) return false;
  const s = String(val).trim();
  if (!s || s === '-' || s === '—' || s === '(trống)' || s === '0' || s === 'null' || s === 'undefined') return false;
  return true;
}

function getHistoryItemQuoteSource(entry) {
  if (!entry) return '';
  const it = entry.item || entry || {};
  const cells = (it && Array.isArray(it.cells)) ? it.cells : (it.cells || entry.cells || entry.row || []);
  let emailVal = (Array.isArray(cells) && cells[11] !== undefined)
    ? cells[11]
    : (it.mail_quote || it['Ngày nhận Báo giá, Hợp đồng'] || it['mailQuote'] || '');
  let zaloVal = (Array.isArray(cells) && cells[19] !== undefined)
    ? cells[19]
    : (it.zalo_quote || it['Ngày nhận Báo giá, Hợp đồng (Zalo)'] || it['zaloQuote'] || '');

  const hasEmail = isQuoteMarked(emailVal);
  const hasZalo = isQuoteMarked(zaloVal);

  if (hasZalo && hasEmail) return 'zalo, email';
  if (hasZalo) return 'zalo';
  if (hasEmail) return 'email';
  return '';
}

// ========================================================
// 1. LẤY DANH SÁCH DỮ LIỆU ĐANG BỊ ẨN BỞI BỘ LỌC BẢNG
// ========================================================
function getTableFilteredOutItems() {
  if (!hotelDataset || hotelDataset.length === 0) return [];
  // CHỈ lấy các dòng thực sự bị lọc/ẩn bởi bộ lọc bảng (địa chỉ, phân loại, nhân viên, tìm kiếm)
  // Tuyệt đối không lấy các dòng bị ẩn do đang xem pill trùng lặp, cảnh báo format hoặc smart filter
  const hiddenItems = hotelDataset.filter(item => {
    if (typeof isItemHiddenByTableFilters === 'function') {
      return isItemHiddenByTableFilters(item);
    }
    const displayedSet = new Set(displayedDataset);
    return !displayedSet.has(item);
  });

  return hiddenItems.map(item => {
    let reason = 'Ẩn bởi bộ lọc';
    // 1. Lọc theo 63 tỉnh thành
    if (selectedProvinces && selectedProvinces.size > 0 && (typeof isAddressMatchingProvince === 'function')) {
      const address = String((item.cells && item.cells[24]) || item.address || '').trim();
      const matchesAnyProvince = Array.from(selectedProvinces).some(p => isAddressMatchingProvince(address, p));
      if (!matchesAnyProvince) {
        const extracted = (typeof extractProvinceFromAddress === 'function') ? extractProvinceFromAddress(address) : '';
        reason = extracted ? `Khác tỉnh thành (${extracted})` : 'Khác tỉnh thành';
      }
    }
    // 2. Lọc theo Category
    if (reason === 'Ẩn bởi bộ lọc' && typeof selectedCategories !== 'undefined' && selectedCategories && selectedCategories.size > 0) {
      const itemCat = String((item.cells && item.cells[3]) || '').trim();
      const isEmpty = (!itemCat || itemCat === '-' || itemCat === '');
      const matched = (isEmpty && selectedCategories.has('__EMPTY__')) || (!isEmpty && selectedCategories.has(itemCat));
      if (!matched) {
        reason = isEmpty ? 'Khác category (Rỗng)' : (itemCat ? `Khác category (${itemCat})` : 'Khác category');
      }
    } else if (reason === 'Ẩn bởi bộ lọc' && typeof filterCategoryVal !== 'undefined' && filterCategoryVal && item.cells && item.cells[3] !== filterCategoryVal) {
      const itemCat = String((item.cells && item.cells[3]) || '').trim();
      reason = itemCat ? `Khác category (${itemCat})` : 'Khác category (Rỗng)';
    }
    // 3. Lọc theo Dữ liệu mục tiêu (Hiển thị dữ liệu mục tiêu)
    if (reason === 'Ẩn bởi bộ lọc' && typeof isTargetDataFilterEnabled !== 'undefined' && isTargetDataFilterEnabled && typeof activeTargetColIds !== 'undefined' && activeTargetColIds && activeTargetColIds.size > 0) {
      const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
      const mainColLimit = isRes ? 28 : 26;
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
        if (!hasTargetData) {
          const fullSchema = (typeof getActiveDisplayFullSchema === 'function')
            ? getActiveDisplayFullSchema(isRes ? 'restaurant' : 'hotel')
            : [];
          const colNames = applicableMainTargets.map(id => {
            const c = fullSchema.find(col => col.id === id);
            return c ? c.name : `Cột ${id + 1}`;
          });
          const targetColsLabel = colNames.join(', ');
          reason = `Khác dữ liệu được chọn (${targetColsLabel})`;
        }
      }
    }
    // 4. Lọc theo Nhân viên gọi
    if (reason === 'Ẩn bởi bộ lọc' && typeof filterStaffVal !== 'undefined' && filterStaffVal && item.cells && item.cells[6] !== filterStaffVal) {
      reason = `Khác NV gọi (${filterStaffVal})`;
    }
    // 5. Lọc theo Từ khóa tìm kiếm
    if (reason === 'Ẩn bởi bộ lọc' && typeof searchQuery !== 'undefined' && searchQuery) {
      reason = 'Không khớp từ khóa tìm kiếm';
    }

    return {
      id: 'tbl_' + (item.id || item.originalStt || Math.random().toString(36).substr(2, 7)),
      item: item,
      sourceType: 'table',
      reason: reason,
      isTableHidden: true,
      _historyStt: item._historyStt || null,
      timestamp: new Date().toLocaleTimeString('vi-VN')
    };
  });
}

// ========================================================
// 2. CẬP NHẬT TRẠNG THÁI KHẢ DỤNG CỦA 3 NÚT "LỊCH SỬ LỌC"
// ========================================================
function updateFilterHistoryButtons() {
  const btnDup = document.getElementById('btnHistoryDup');
  const btnSmart = document.getElementById('btnHistorySmart');
  const btnTable = document.getElementById('btnHistoryTable');
  const btnFormat = document.getElementById('btnHistoryFormat');

  // Nút Lịch sử lọc luôn luôn mở và tương tác được
  const dupCount = filterHistoryList.filter(h => h.sourceType === 'dup').length;
  if (btnDup) {
    btnDup.disabled = false;
    btnDup.style.opacity = '1';
    btnDup.style.cursor = 'pointer';
    btnDup.title = `Xem lịch sử các dòng trùng lặp (${dupCount} dòng)`;
  }

  const smartCount = filterHistoryList.filter(h => h.sourceType === 'smart').length;
  if (btnSmart) {
    btnSmart.disabled = false;
    btnSmart.style.opacity = '1';
    btnSmart.style.cursor = 'pointer';
    btnSmart.title = `Xem lịch sử bộ lọc thông minh (${smartCount} dòng)`;
  }

  const formatCount = filterHistoryList.filter(h => h.sourceType === 'format').length;
  if (btnFormat) {
    btnFormat.disabled = false;
    btnFormat.style.opacity = '1';
    btnFormat.style.cursor = 'pointer';
    btnFormat.title = `Xem lịch sử bộ lọc format (${formatCount} dòng)`;
  }

  const manualTableCount = filterHistoryList.filter(h => h.sourceType === 'table').length;
  const hiddenTableItems = (typeof getTableFilteredOutItems === 'function') ? getTableFilteredOutItems() : [];
  const hiddenTableCount = hiddenTableItems.length;
  const totalTableHistoryCount = hiddenTableCount + manualTableCount;
  const countSpan = document.getElementById('historyTableCount');
  if (countSpan) {
    countSpan.textContent = totalTableHistoryCount > 0 ? totalTableHistoryCount.toLocaleString() : '0';
  }

  if (btnTable) {
    btnTable.disabled = false;
    btnTable.style.opacity = '1';
    btnTable.style.cursor = 'pointer';
    btnTable.title = `Xem danh sách ${totalTableHistoryCount} dữ liệu bị ẩn/loại bỏ bởi bộ lọc hoặc xóa chủ động`;
  }

  if (isHistoryModalOpen && typeof renderFilterHistoryTable === 'function') {
    renderFilterHistoryTable();
  }
}

// ========================================================
// 2.5. GHIM CỐ ĐỊNH CỘT TÊN TRONG LỊCH SỬ LỌC (STICKY MODE)
// ========================================================
function updateHistoryStickyUI() {
  const container = document.getElementById('historyTableContainer');
  const btn = document.getElementById('historyStickyToggleBtn');
  const pinHeader = document.getElementById('historyPinIcon');

  if (container) {
    if (isHistoryStickyEnabled) {
      container.classList.add('table-sticky');
    } else {
      container.classList.remove('table-sticky');
    }
  }

  if (btn) {
    if (isHistoryStickyEnabled) {
      btn.innerHTML = '📌 Cố định tên: <strong style="color: #10b981;">BẬT</strong>';
      btn.title = 'Đang cố định cột Tên khách sạn khi cuộn ngang. Nhấp để tắt cố định';
      btn.classList.remove('btn-danger');
      btn.classList.add('btn-subtle');
    } else {
      btn.innerHTML = '🔓 Cố định tên: <strong style="color: #ef4444;">TẮT</strong>';
      btn.title = 'Đang không cố định cột Tên khách sạn khi cuộn ngang. Nhấp để bật cố định';
      btn.classList.remove('btn-subtle');
      btn.classList.add('btn-danger');
    }
  }

  if (pinHeader) {
    pinHeader.textContent = isHistoryStickyEnabled ? '📌' : '🔓';
    pinHeader.title = isHistoryStickyEnabled
      ? 'Đang cố định cột Tên (Nhấp để tắt cố định)'
      : 'Không cố định cột Tên (Nhấp để bật cố định)';
  }
}

function toggleHistoryStickyMode() {
  isHistoryStickyEnabled = !isHistoryStickyEnabled;
  try {
    localStorage.setItem('history_sticky_name', String(isHistoryStickyEnabled));
  } catch (e) { }

  updateHistoryStickyUI();

  if (isHistoryStickyEnabled) {
    showToast('Đã BẬT ghim cố định cột Tên khách sạn trong Lịch sử lọc', 'info');
  } else {
    showToast('Đã TẮT cố định cột Tên. Bạn có thể cuộn toàn bộ bảng tự do', 'info');
  }
}

// ========================================================
// 2.5.1. CHẾ ĐỘ CHỈ HIỂN THỊ DỮ LIỆU ĐƯỢC CHỌN TRONG TAB POPUP
// ========================================================
let isHistoryShowSelectedOnly = false;

function updateHistoryShowSelectedOnlyUI() {
  const btn = document.getElementById('historySelectedOnlyToggleBtn');
  if (!btn) return;
  if (isHistoryShowSelectedOnly) {
    btn.innerHTML = '☑️ DL được chọn: <strong style="color: #10b981;">BẬT</strong>';
    btn.title = 'Đang CHỈ hiển thị các dòng được tích chọn trong tab này. Nhấp để tắt chế độ lọc';
    btn.classList.remove('btn-danger');
    btn.classList.add('btn-subtle');
  } else {
    btn.innerHTML = '☑️ DL được chọn: <strong style="color: #ef4444;">TẮT</strong>';
    btn.title = 'Đang hiển thị toàn bộ dữ liệu của tab này. Nhấp để chỉ lọc các dòng đã tích chọn';
    btn.classList.remove('btn-subtle');
    btn.classList.add('btn-danger');
  }
}

function toggleHistoryShowSelectedOnly() {
  isHistoryShowSelectedOnly = !isHistoryShowSelectedOnly;
  const currentTab = currentHistorySource || 'all';
  const state = getHistoryTabState(currentTab);
  state.showSelectedOnly = isHistoryShowSelectedOnly;
  historyCurrentPage = 1;
  state.currentPage = 1;
  const container = document.getElementById('historyTableContainer');
  if (container) container.scrollTop = 0;
  updateHistoryShowSelectedOnlyUI();
  renderFilterHistoryTable();
}

// ========================================================
// 2.6. DROPDOWN TỔNG HỢP VÀ LỌC NGUYÊN NHÂN BỊ LOẠI BỎ
// ========================================================
function toggleHistoryReasonDropdown(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('historyReasonDropdownMenu');
  if (!menu) return;
  const isHidden = menu.style.display === 'none' || !menu.style.display;
  menu.style.display = isHidden ? 'flex' : 'none';
}

function closeHistoryReasonDropdown() {
  const menu = document.getElementById('historyReasonDropdownMenu');
  if (menu) menu.style.display = 'none';
}

// ========================================================
// 2.7. TÌM KIẾM THEO CỘT CHỈ ĐỊNH TRONG LỊCH SỬ LỌC
// ========================================================
let currentHistorySearchColumn = 'all';

function toggleHistorySearchColDropdown(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('historySearchColMenu');
  if (!menu) return;
  const isHidden = menu.style.display === 'none' || !menu.style.display;
  menu.style.display = isHidden ? 'flex' : 'none';
}

function closeHistorySearchColDropdown() {
  const menu = document.getElementById('historySearchColMenu');
  if (menu) menu.style.display = 'none';
}

function selectHistorySearchCol(colKey, colLabel) {
  currentHistorySearchColumn = colKey;
  const labelEl = document.getElementById('historySearchColLabel');
  if (labelEl) labelEl.textContent = colLabel;

  document.querySelectorAll('.history-search-col-option').forEach(opt => {
    opt.classList.toggle('active', opt.getAttribute('data-col') === colKey);
  });

  const searchInput = document.getElementById('historySearchInput');
  if (searchInput) {
    if (colKey === 'all') {
      searchInput.placeholder = 'Tìm kiếm trong lịch sử...';
    } else {
      searchInput.placeholder = `Tìm trong cột "${colLabel}"...`;
    }
    searchInput.focus();
  }

  closeHistorySearchColDropdown();
  historyCurrentPage = 1;
  const container = document.getElementById('historyTableContainer');
  if (container) container.scrollTop = 0;
  renderFilterHistoryTable();
}

function toggleProvinceSubmenu(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  isProvinceSubmenuExpanded = !isProvinceSubmenuExpanded;
  const submenu = document.getElementById('historyProvinceSubmenu');
  const btn = document.getElementById('btnProvinceAccordion');
  if (submenu) {
    submenu.style.display = isProvinceSubmenuExpanded ? 'block' : 'none';
  }
  if (btn) {
    const totalProv = Object.keys(lastComputedProvinceCounts).filter(p => (lastComputedProvinceCounts[p] || 0) > 0).length;
    btn.innerHTML = `${isProvinceSubmenuExpanded ? '▼' : '▶'} ${totalProv} tỉnh`;
  }
}

function renderProvinceSubmenuList() {
  const listContainer = document.getElementById('historyProvinceSubList');
  if (!listContainer) return;

  const prevScroll = listContainer.scrollTop;
  const allProvinces = Object.keys(lastComputedProvinceCounts).filter(p => (lastComputedProvinceCounts[p] || 0) > 0);
  let filtered = allProvinces;
  if (provinceSearchFilterQuery) {
    filtered = allProvinces.filter(p => p.toLowerCase().includes(provinceSearchFilterQuery));
  }

  if (filtered.length === 0) {
    listContainer.innerHTML = '<div style="padding: 8px; text-align: center; color: var(--text-muted); font-size: 0.74rem;">Không tìm thấy tỉnh</div>';
    return;
  }

  const sorted = filtered.sort((a, b) => (lastComputedProvinceCounts[b] || 0) - (lastComputedProvinceCounts[a] || 0));

  listContainer.innerHTML = sorted.map((prov, idx) => {
    const isParentActive = selectedHistoryReasons ? selectedHistoryReasons.has('Khác tỉnh thành') : true;
    const isChecked = isParentActive && ((selectedHistoryProvinces === null) || selectedHistoryProvinces.has(prov));
    const count = (lastComputedProvinceCounts[prov] || 0).toLocaleString();
    const safeProvId = `chkProv_${idx}_${encodeURIComponent(prov).replace(/%/g, '_')}`;

    return `
      <div class="history-province-item">
        <label for="${safeProvId}" style="display: flex; align-items: center; gap: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; flex: 1; user-select: none;">
          <input type="checkbox" id="${safeProvId}" data-prov="${escapeHtml(prov)}" ${isChecked ? 'checked' : ''} onchange="toggleProvinceFilter(this.dataset.prov, this.checked, event)">
          <span>${escapeHtml(prov)}</span>
        </label>
        <span class="history-province-badge">${count} dòng</span>
      </div>
    `;
  }).join('');

  listContainer.scrollTop = prevScroll;
}

function onProvinceSearchInput(val) {
  provinceSearchFilterQuery = String(val || '').trim().toLowerCase();
  renderProvinceSubmenuList();
}

function toggleProvinceFilter(prov, isChecked, event) {
  if (event) {
    event.stopPropagation();
  }
  const validProvinces = Object.keys(lastComputedProvinceCounts).filter(p => (lastComputedProvinceCounts[p] || 0) > 0);
  if (selectedHistoryProvinces === null) {
    selectedHistoryProvinces = new Set(validProvinces);
  }

  if (isChecked) {
    selectedHistoryProvinces.add(prov);
  } else {
    selectedHistoryProvinces.delete(prov);
  }

  if (!selectedHistoryReasons) {
    selectedHistoryReasons = new Set(Object.keys(lastComputedReasonCounts));
  }

  if (selectedHistoryProvinces.size === 0) {
    selectedHistoryReasons.delete('Khác tỉnh thành');
  } else {
    selectedHistoryReasons.add('Khác tỉnh thành');
  }

  historyCurrentPage = 1;
  renderFilterHistoryTable();
}

function selectAllHistoryProvinces(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  const validProvinces = Object.keys(lastComputedProvinceCounts).filter(p => (lastComputedProvinceCounts[p] || 0) > 0);
  selectedHistoryProvinces = new Set(validProvinces);
  if (!selectedHistoryReasons) {
    selectedHistoryReasons = new Set(Object.keys(lastComputedReasonCounts));
  }
  selectedHistoryReasons.add('Khác tỉnh thành');
  historyCurrentPage = 1;
  renderFilterHistoryTable();
}

function deselectAllHistoryProvinces(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  selectedHistoryProvinces = new Set();
  if (!selectedHistoryReasons) {
    selectedHistoryReasons = new Set(Object.keys(lastComputedReasonCounts));
  }
  selectedHistoryReasons.delete('Khác tỉnh thành');
  historyCurrentPage = 1;
  renderFilterHistoryTable();
}

// ----------------------------------------------------
// SUBMENU CHO NGUYÊN NHÂN "KHÁC CATEGORY"
// ----------------------------------------------------
function toggleCategorySubmenu(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  isCategorySubmenuExpanded = !isCategorySubmenuExpanded;
  const submenu = document.getElementById('historyCategorySubmenu');
  const btn = document.getElementById('btnCategoryAccordion');
  if (submenu) {
    submenu.style.display = isCategorySubmenuExpanded ? 'block' : 'none';
  }
  if (btn) {
    const totalCats = Object.keys(lastComputedCategoryCounts).filter(c => (lastComputedCategoryCounts[c] || 0) > 0).length;
    btn.innerHTML = `${isCategorySubmenuExpanded ? '▼' : '▶'} ${totalCats} category`;
  }
}

function renderCategorySubmenuList() {
  const listContainer = document.getElementById('historyCategorySubList');
  if (!listContainer) return;

  const prevScroll = listContainer.scrollTop;
  const allCats = Object.keys(lastComputedCategoryCounts).filter(c => (lastComputedCategoryCounts[c] || 0) > 0);
  let filtered = allCats;
  if (categorySearchFilterQuery) {
    filtered = allCats.filter(c => c.toLowerCase().includes(categorySearchFilterQuery));
  }

  if (filtered.length === 0) {
    listContainer.innerHTML = '<div style="padding: 8px; text-align: center; color: var(--text-muted); font-size: 0.74rem;">Không tìm thấy category</div>';
    return;
  }

  const sorted = filtered.sort((a, b) => (lastComputedCategoryCounts[b] || 0) - (lastComputedCategoryCounts[a] || 0));

  listContainer.innerHTML = sorted.map((cat, idx) => {
    const isParentActive = selectedHistoryReasons ? selectedHistoryReasons.has('Khác category') : true;
    const isChecked = isParentActive && ((selectedHistoryCategories === null) || selectedHistoryCategories.has(cat));
    const count = (lastComputedCategoryCounts[cat] || 0).toLocaleString();
    const safeCatId = `chkCat_${idx}_${encodeURIComponent(cat).replace(/%/g, '_')}`;

    return `
      <div class="history-category-item">
        <label for="${safeCatId}" style="display: flex; align-items: center; gap: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; flex: 1; user-select: none;">
          <input type="checkbox" id="${safeCatId}" data-cat="${escapeHtml(cat)}" ${isChecked ? 'checked' : ''} onchange="toggleCategoryFilter(this.dataset.cat, this.checked, event)">
          <span>${escapeHtml(cat)}</span>
        </label>
        <span class="history-category-badge">${count} dòng</span>
      </div>
    `;
  }).join('');

  listContainer.scrollTop = prevScroll;
}

function onCategorySearchInput(val) {
  categorySearchFilterQuery = String(val || '').trim().toLowerCase();
  renderCategorySubmenuList();
}

function toggleCategoryFilter(cat, isChecked, event) {
  if (event) {
    event.stopPropagation();
  }
  const validCats = Object.keys(lastComputedCategoryCounts).filter(c => (lastComputedCategoryCounts[c] || 0) > 0);
  if (selectedHistoryCategories === null) {
    selectedHistoryCategories = new Set(validCats);
  }

  if (isChecked) {
    selectedHistoryCategories.add(cat);
  } else {
    selectedHistoryCategories.delete(cat);
  }

  if (!selectedHistoryReasons) {
    selectedHistoryReasons = new Set(Object.keys(lastComputedReasonCounts));
  }

  if (selectedHistoryCategories.size === 0) {
    selectedHistoryReasons.delete('Khác category');
  } else {
    selectedHistoryReasons.add('Khác category');
  }

  historyCurrentPage = 1;
  renderFilterHistoryTable();
}

function selectAllHistoryCategories(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  const validCats = Object.keys(lastComputedCategoryCounts).filter(c => (lastComputedCategoryCounts[c] || 0) > 0);
  selectedHistoryCategories = new Set(validCats);
  if (!selectedHistoryReasons) {
    selectedHistoryReasons = new Set(Object.keys(lastComputedReasonCounts));
  }
  selectedHistoryReasons.add('Khác category');
  historyCurrentPage = 1;
  renderFilterHistoryTable();
}

function deselectAllHistoryCategories(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  selectedHistoryCategories = new Set();
  if (!selectedHistoryReasons) {
    selectedHistoryReasons = new Set(Object.keys(lastComputedReasonCounts));
  }
  selectedHistoryReasons.delete('Khác category');
  historyCurrentPage = 1;
  renderFilterHistoryTable();
}

// ----------------------------------------------------
// SUBMENU CHO NGUYÊN NHÂN "KHÁC DỮ LIỆU ĐƯỢC CHỌN"
// ----------------------------------------------------
function toggleTargetSubmenu(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  isTargetSubmenuExpanded = !isTargetSubmenuExpanded;
  const submenu = document.getElementById('historyTargetSubmenu');
  const btn = document.getElementById('btnTargetAccordion');
  if (submenu) {
    submenu.style.display = isTargetSubmenuExpanded ? 'block' : 'none';
  }
  if (btn) {
    const totalTargets = Object.keys(lastComputedTargetCounts).filter(t => (lastComputedTargetCounts[t] || 0) > 0).length;
    btn.innerHTML = `${isTargetSubmenuExpanded ? '▼' : '▶'} ${totalTargets} mục tiêu`;
  }
}

function renderTargetSubmenuList() {
  const listContainer = document.getElementById('historyTargetSubList');
  if (!listContainer) return;

  const prevScroll = listContainer.scrollTop;
  const allTargets = Object.keys(lastComputedTargetCounts).filter(t => (lastComputedTargetCounts[t] || 0) > 0);
  let filtered = allTargets;
  if (targetSearchFilterQuery) {
    filtered = allTargets.filter(t => t.toLowerCase().includes(targetSearchFilterQuery));
  }

  if (filtered.length === 0) {
    listContainer.innerHTML = '<div style="padding: 8px; text-align: center; color: var(--text-muted); font-size: 0.74rem;">Không tìm thấy mục tiêu</div>';
    return;
  }

  const sorted = filtered.sort((a, b) => (lastComputedTargetCounts[b] || 0) - (lastComputedTargetCounts[a] || 0));

  listContainer.innerHTML = sorted.map((target, idx) => {
    const isParentActive = selectedHistoryReasons ? selectedHistoryReasons.has('Khác dữ liệu được chọn') : true;
    const isChecked = isParentActive && ((selectedHistoryTargets === null) || selectedHistoryTargets.has(target));
    const count = (lastComputedTargetCounts[target] || 0).toLocaleString();
    const safeTargetId = `chkTarget_${idx}_${encodeURIComponent(target).replace(/%/g, '_')}`;

    return `
      <div class="history-target-item">
        <label for="${safeTargetId}" style="display: flex; align-items: center; gap: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; flex: 1; user-select: none;">
          <input type="checkbox" id="${safeTargetId}" data-target="${escapeHtml(target)}" ${isChecked ? 'checked' : ''} onchange="toggleTargetFilter(this.dataset.target, this.checked, event)">
          <span>${escapeHtml(target)}</span>
        </label>
        <span class="history-target-badge">${count} dòng</span>
      </div>
    `;
  }).join('');

  listContainer.scrollTop = prevScroll;
}

function onTargetSearchInput(val) {
  targetSearchFilterQuery = String(val || '').trim().toLowerCase();
  renderTargetSubmenuList();
}

function toggleTargetFilter(target, isChecked, event) {
  if (event) {
    event.stopPropagation();
  }
  const validTargets = Object.keys(lastComputedTargetCounts).filter(t => (lastComputedTargetCounts[t] || 0) > 0);
  if (selectedHistoryTargets === null) {
    selectedHistoryTargets = new Set(validTargets);
  }

  if (isChecked) {
    selectedHistoryTargets.add(target);
  } else {
    selectedHistoryTargets.delete(target);
  }

  if (!selectedHistoryReasons) {
    selectedHistoryReasons = new Set(Object.keys(lastComputedReasonCounts));
  }

  if (selectedHistoryTargets.size === 0) {
    selectedHistoryReasons.delete('Khác dữ liệu được chọn');
  } else {
    selectedHistoryReasons.add('Khác dữ liệu được chọn');
  }

  historyCurrentPage = 1;
  renderFilterHistoryTable();
}

function selectAllHistoryTargets(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  const validTargets = Object.keys(lastComputedTargetCounts).filter(t => (lastComputedTargetCounts[t] || 0) > 0);
  selectedHistoryTargets = new Set(validTargets);
  if (!selectedHistoryReasons) {
    selectedHistoryReasons = new Set(Object.keys(lastComputedReasonCounts));
  }
  selectedHistoryReasons.add('Khác dữ liệu được chọn');
  historyCurrentPage = 1;
  renderFilterHistoryTable();
}

function deselectAllHistoryTargets(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  selectedHistoryTargets = new Set();
  if (!selectedHistoryReasons) {
    selectedHistoryReasons = new Set(Object.keys(lastComputedReasonCounts));
  }
  selectedHistoryReasons.delete('Khác dữ liệu được chọn');
  historyCurrentPage = 1;
  renderFilterHistoryTable();
}

function updateReasonDropdownUI(reasonCounts, provinceCounts, categoryCounts, targetCounts) {
  lastComputedReasonCounts = reasonCounts;
  lastComputedProvinceCounts = provinceCounts || {};
  lastComputedCategoryCounts = categoryCounts || {};
  lastComputedTargetCounts = targetCounts || {};
  const container = document.getElementById('historyReasonList');
  const btnText = document.getElementById('historyReasonBtnText');
  const summaryText = document.getElementById('historyReasonSummaryText');
  if (!container) return;

  const allKeys = Object.keys(reasonCounts);
  if (!selectedHistoryReasons) {
    selectedHistoryReasons = new Set(allKeys);
  }

  const selectedCount = allKeys.filter(k => selectedHistoryReasons.has(k)).length;
  const totalKeys = allKeys.length;

  const validProvinces = Object.keys(lastComputedProvinceCounts).filter(p => (lastComputedProvinceCounts[p] || 0) > 0);
  const totalProvinces = validProvinces.length;

  const validCategories = Object.keys(lastComputedCategoryCounts).filter(c => (lastComputedCategoryCounts[c] || 0) > 0);
  const totalCategories = validCategories.length;

  const validTargets = Object.keys(lastComputedTargetCounts).filter(t => (lastComputedTargetCounts[t] || 0) > 0);
  const totalTargets = validTargets.length;

  // Dọn dẹp selectedHistoryProvinces
  if (selectedHistoryProvinces !== null && selectedHistoryProvinces.size > 0) {
    Array.from(selectedHistoryProvinces).forEach(p => {
      if (!lastComputedProvinceCounts[p] || lastComputedProvinceCounts[p] <= 0) {
        selectedHistoryProvinces.delete(p);
      }
    });
  }

  // Dọn dẹp selectedHistoryCategories
  if (selectedHistoryCategories !== null && selectedHistoryCategories.size > 0) {
    Array.from(selectedHistoryCategories).forEach(c => {
      if (!lastComputedCategoryCounts[c] || lastComputedCategoryCounts[c] <= 0) {
        selectedHistoryCategories.delete(c);
      }
    });
  }

  // Dọn dẹp selectedHistoryTargets
  if (selectedHistoryTargets !== null && selectedHistoryTargets.size > 0) {
    Array.from(selectedHistoryTargets).forEach(t => {
      if (!lastComputedTargetCounts[t] || lastComputedTargetCounts[t] <= 0) {
        selectedHistoryTargets.delete(t);
      }
    });
  }

  const isProvActive = selectedHistoryReasons.has('Khác tỉnh thành');
  const selProvincesCount = !isProvActive
    ? 0
    : (selectedHistoryProvinces === null ? totalProvinces : selectedHistoryProvinces.size);

  const isCatActive = selectedHistoryReasons.has('Khác category');
  const selCategoriesCount = !isCatActive
    ? 0
    : (selectedHistoryCategories === null ? totalCategories : selectedHistoryCategories.size);

  const isTargetActive = selectedHistoryReasons.has('Khác dữ liệu được chọn');
  const selTargetsCount = !isTargetActive
    ? 0
    : (selectedHistoryTargets === null ? totalTargets : selectedHistoryTargets.size);

  if (btnText) {
    if (totalKeys === 0 || selectedCount === 0) {
      btnText.textContent = `🏷️ Nguyên nhân: 0/${totalKeys} ▾`;
    } else if (selectedCount === totalKeys &&
      (selectedHistoryProvinces === null || selProvincesCount === totalProvinces) &&
      (selectedHistoryCategories === null || selCategoriesCount === totalCategories) &&
      (selectedHistoryTargets === null || selTargetsCount === totalTargets)) {
      btnText.textContent = `🏷️ Nguyên nhân: Tất cả (${totalKeys}) ▾`;
    } else if (totalProvinces > 0 && selectedCount === 1 && isProvActive && selProvincesCount < totalProvinces) {
      btnText.textContent = `🏷️ Nguyên nhân: ${selProvincesCount}/${totalProvinces} tỉnh ▾`;
    } else if (totalCategories > 0 && selectedCount === 1 && isCatActive && selCategoriesCount < totalCategories) {
      btnText.textContent = `🏷️ Nguyên nhân: ${selCategoriesCount}/${totalCategories} category ▾`;
    } else if (totalTargets > 0 && selectedCount === 1 && isTargetActive && selTargetsCount < totalTargets) {
      btnText.textContent = `🏷️ Nguyên nhân: ${selTargetsCount}/${totalTargets} mục tiêu ▾`;
    } else {
      btnText.textContent = `🏷️ Nguyên nhân: ${selectedCount}/${totalKeys} ▾`;
    }
  }

  if (summaryText) {
    let totalLines = 0;
    allKeys.forEach(k => {
      if (selectedHistoryReasons.has(k)) {
        if (k === 'Khác tỉnh thành') {
          if (selectedHistoryProvinces !== null) {
            selectedHistoryProvinces.forEach(p => {
              totalLines += (lastComputedProvinceCounts[p] || 0);
            });
          } else {
            totalLines += (reasonCounts[k] || 0);
          }
        } else if (k === 'Khác category') {
          if (selectedHistoryCategories !== null) {
            selectedHistoryCategories.forEach(c => {
              totalLines += (lastComputedCategoryCounts[c] || 0);
            });
          } else {
            totalLines += (reasonCounts[k] || 0);
          }
        } else if (k === 'Khác dữ liệu được chọn') {
          totalLines += (reasonCounts[k] || 0);
        } else {
          totalLines += (reasonCounts[k] || 0);
        }
      }
    });
    if (selectedCount === 0) {
      summaryText.innerHTML = `Đang chọn: <strong>0/${totalKeys}</strong> lý do (<strong>0</strong> dòng)`;
    } else if (totalProvinces > 0 && selectedCount === 1 && isProvActive && selProvincesCount < totalProvinces) {
      summaryText.innerHTML = `Đang chọn: <strong>${selProvincesCount}/${totalProvinces}</strong> tỉnh (<strong>${totalLines.toLocaleString()}</strong> dòng)`;
    } else if (totalCategories > 0 && selectedCount === 1 && isCatActive && selCategoriesCount < totalCategories) {
      summaryText.innerHTML = `Đang chọn: <strong>${selCategoriesCount}/${totalCategories}</strong> category (<strong>${totalLines.toLocaleString()}</strong> dòng)`;
    } else if (totalTargets > 0 && selectedCount === 1 && isTargetActive && selTargetsCount < totalTargets) {
      summaryText.innerHTML = `Đang chọn: <strong>${selTargetsCount}/${totalTargets}</strong> mục tiêu (<strong>${totalLines.toLocaleString()}</strong> dòng)`;
    } else {
      summaryText.innerHTML = `Đang chọn: <strong>${selectedCount}/${totalKeys}</strong> lý do (<strong>${totalLines.toLocaleString()}</strong> dòng)`;
    }
  }

  if (allKeys.length === 0) {
    container.innerHTML = '<div style="padding: 12px; text-align: center; color: var(--text-muted); font-size: 0.8rem;">Không có nguyên nhân nào trong mục này</div>';
    lastRenderedDropdownTab = currentHistorySource;
    lastRenderedDropdownKeys = '';
    lastRenderedTotalProvinces = 0;
    lastRenderedTotalCategories = 0;
    lastRenderedTotalTargets = 0;
    return;
  }

  const sortedKeys = allKeys.sort((a, b) => (reasonCounts[b] || 0) - (reasonCounts[a] || 0));
  const currentKeysKey = sortedKeys.join('|');
  const isDOMValid = container.children && container.children.length > 0 &&
    lastRenderedDropdownTab === currentHistorySource &&
    lastRenderedDropdownKeys === currentKeysKey &&
    lastRenderedTotalProvinces === totalProvinces &&
    lastRenderedTotalCategories === totalCategories &&
    lastRenderedTotalTargets === totalTargets;

  if (!isDOMValid) {
    const prevScroll = container.scrollTop;
    container.innerHTML = sortedKeys.map((key, kIdx) => {
      const isChecked = selectedHistoryReasons.has(key);
      const meta = REASON_METADATA[key] || { label: key, icon: '🏷️' };
      const count = (reasonCounts[key] || 0).toLocaleString();
      const safeKeyId = `chkReason_${kIdx}_${encodeURIComponent(key).replace(/%/g, '_')}`;

      // 1. Accordion Khác tỉnh thành
      if (key === 'Khác tỉnh thành' && totalProvinces > 0) {
        return `
          <div class="history-reason-group">
            <div class="history-reason-item">
              <div class="history-reason-item-left">
                <input type="checkbox" id="${safeKeyId}" data-reason="${escapeHtml(key)}" ${isChecked ? 'checked' : ''} onchange="toggleReasonFilter(this.dataset.reason, this.checked, event)">
                <label for="${safeKeyId}" style="display: inline-flex; align-items: center; gap: 6px; cursor: pointer; user-select: none;">
                  <span>${meta.icon}</span>
                  <span style="font-weight: 600;">${escapeHtml(meta.label)}</span>
                </label>
                <button type="button" class="btn-accordion-toggle" id="btnProvinceAccordion" onclick="toggleProvinceSubmenu(event)" title="Xem danh sách chi tiết các tỉnh thành và số lượng dòng">
                  ${isProvinceSubmenuExpanded ? '▼' : '▶'} ${totalProvinces} tỉnh
                </button>
              </div>
              <span class="history-reason-count-badge">${count} dòng</span>
            </div>

            <div class="history-province-submenu" id="historyProvinceSubmenu" style="display: ${isProvinceSubmenuExpanded ? 'block' : 'none'};">
              <div class="history-province-sub-header">
                <input type="text" class="history-province-search" placeholder="🔍 Tìm tỉnh..." value="${escapeHtml(provinceSearchFilterQuery)}" oninput="onProvinceSearchInput(this.value)">
                <div style="display: flex; gap: 4px;">
                  <button type="button" class="btn-tiny" onclick="selectAllHistoryProvinces(event)">Tất cả</button>
                  <button type="button" class="btn-tiny btn-tiny-muted" onclick="deselectAllHistoryProvinces(event)">Bỏ chọn</button>
                </div>
              </div>
              <div class="history-province-sub-list" id="historyProvinceSubList">
                <!-- RENDER PROVINCES -->
              </div>
            </div>
          </div>
        `;
      }

      // 2. Accordion Khác category
      if (key === 'Khác category' && totalCategories > 0) {
        return `
          <div class="history-reason-group">
            <div class="history-reason-item">
              <div class="history-reason-item-left">
                <input type="checkbox" id="${safeKeyId}" data-reason="${escapeHtml(key)}" ${isChecked ? 'checked' : ''} onchange="toggleReasonFilter(this.dataset.reason, this.checked, event)">
                <label for="${safeKeyId}" style="display: inline-flex; align-items: center; gap: 6px; cursor: pointer; user-select: none;">
                  <span>${meta.icon}</span>
                  <span style="font-weight: 600;">${escapeHtml(meta.label)}</span>
                </label>
                <button type="button" class="btn-accordion-toggle" id="btnCategoryAccordion" onclick="toggleCategorySubmenu(event)" title="Xem danh sách chi tiết các category và số lượng dòng">
                  ${isCategorySubmenuExpanded ? '▼' : '▶'} ${totalCategories} category
                </button>
              </div>
              <span class="history-reason-count-badge">${count} dòng</span>
            </div>

            <div class="history-category-submenu" id="historyCategorySubmenu" style="display: ${isCategorySubmenuExpanded ? 'block' : 'none'};">
              <div class="history-category-sub-header">
                <input type="text" class="history-category-search" placeholder="🔍 Tìm category..." value="${escapeHtml(categorySearchFilterQuery)}" oninput="onCategorySearchInput(this.value)">
                <div style="display: flex; gap: 4px;">
                  <button type="button" class="btn-tiny" onclick="selectAllHistoryCategories(event)">Tất cả</button>
                  <button type="button" class="btn-tiny btn-tiny-muted" onclick="deselectAllHistoryCategories(event)">Bỏ chọn</button>
                </div>
              </div>
              <div class="history-category-sub-list" id="historyCategorySubList">
                <!-- RENDER CATEGORIES -->
              </div>
            </div>
          </div>
        `;
      }

      // 3. Accordion Khác dữ liệu được chọn
      if (key === 'Khác dữ liệu được chọn' && totalTargets > 0) {
        return `
          <div class="history-reason-group">
            <div class="history-reason-item">
              <div class="history-reason-item-left">
                <input type="checkbox" id="${safeKeyId}" data-reason="${escapeHtml(key)}" ${isChecked ? 'checked' : ''} onchange="toggleReasonFilter(this.dataset.reason, this.checked, event)">
                <label for="${safeKeyId}" style="display: inline-flex; align-items: center; gap: 6px; cursor: pointer; user-select: none;">
                  <span>${meta.icon}</span>
                  <span style="font-weight: 600;">${escapeHtml(meta.label)}</span>
                </label>
                <button type="button" class="btn-accordion-toggle" id="btnTargetAccordion" onclick="toggleTargetSubmenu(event)" title="Xem danh sách chi tiết các dữ liệu mục tiêu và số lượng dòng">
                  ${isTargetSubmenuExpanded ? '▼' : '▶'} ${totalTargets} mục tiêu
                </button>
              </div>
              <span class="history-reason-count-badge">${count} dòng</span>
            </div>

            <div class="history-target-submenu" id="historyTargetSubmenu" style="display: ${isTargetSubmenuExpanded ? 'block' : 'none'};">
              <div class="history-target-sub-header">
                <input type="text" class="history-target-search" placeholder="🔍 Tìm mục tiêu..." value="${escapeHtml(targetSearchFilterQuery)}" oninput="onTargetSearchInput(this.value)">
                <div style="display: flex; gap: 4px;">
                  <button type="button" class="btn-tiny" onclick="selectAllHistoryTargets(event)">Tất cả</button>
                  <button type="button" class="btn-tiny btn-tiny-muted" onclick="deselectAllHistoryTargets(event)">Bỏ chọn</button>
                </div>
              </div>
              <div class="history-target-sub-list" id="historyTargetSubList">
                <!-- RENDER TARGETS -->
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="history-reason-item">
          <div class="history-reason-item-left">
            <input type="checkbox" id="${safeKeyId}" data-reason="${escapeHtml(key)}" ${isChecked ? 'checked' : ''} onchange="toggleReasonFilter(this.dataset.reason, this.checked, event)">
            <label for="${safeKeyId}" style="display: inline-flex; align-items: center; gap: 6px; cursor: pointer; user-select: none;">
              <span>${meta.icon}</span>
              <span style="font-weight: 600;">${escapeHtml(meta.label)}</span>
            </label>
          </div>
          <span class="history-reason-count-badge">${count} dòng</span>
        </div>
      `;
    }).join('');

    container.scrollTop = prevScroll;
    lastRenderedDropdownTab = currentHistorySource;
    lastRenderedDropdownKeys = currentKeysKey;
    lastRenderedTotalProvinces = totalProvinces;
    lastRenderedTotalCategories = totalCategories;
    lastRenderedTotalTargets = totalTargets;

    if (totalProvinces > 0) renderProvinceSubmenuList();
    if (totalCategories > 0) renderCategorySubmenuList();
    if (totalTargets > 0) renderTargetSubmenuList();
  } else {
    // Đã có DOM: cập nhật số lượng dòng và trạng thái checkbox cho từng nguyên nhân
    container.querySelectorAll('.history-reason-item').forEach(itemEl => {
      const cb = itemEl.querySelector('input[data-reason]');
      if (cb) {
        const k = cb.dataset.reason;
        if (k !== 'Khác tỉnh thành' && k !== 'Khác category' && k !== 'Khác dữ liệu được chọn') {
          cb.checked = selectedHistoryReasons.has(k);
        }
        const countBadge = itemEl.querySelector('.history-reason-count-badge');
        if (countBadge) {
          countBadge.textContent = `${(reasonCounts[k] || 0).toLocaleString()} dòng`;
        }
      }
    });

    if (totalProvinces > 0) renderProvinceSubmenuList();
    if (totalCategories > 0) renderCategorySubmenuList();
    if (totalTargets > 0) renderTargetSubmenuList();
  }

  // 1. Cập nhật trạng thái indeterminate & checked của checkbox cha "Khác tỉnh thành"
  if (totalProvinces > 0) {
    const parentCb = container.querySelector('input[data-reason="Khác tỉnh thành"]');
    if (parentCb) {
      if (!isProvActive || selProvincesCount === 0) {
        parentCb.indeterminate = false;
        parentCb.checked = false;
      } else if (selProvincesCount === totalProvinces) {
        parentCb.indeterminate = false;
        parentCb.checked = true;
      } else {
        parentCb.indeterminate = true;
        parentCb.checked = false;
      }
    }
    const btn = document.getElementById('btnProvinceAccordion');
    if (btn) {
      btn.innerHTML = `${isProvinceSubmenuExpanded ? '▼' : '▶'} ${totalProvinces} tỉnh`;
    }
    const submenu = document.getElementById('historyProvinceSubmenu');
    if (submenu) {
      submenu.style.display = isProvinceSubmenuExpanded ? 'block' : 'none';
    }
  }

  // 2. Cập nhật trạng thái indeterminate & checked của checkbox cha "Khác category"
  if (totalCategories > 0) {
    const parentCb = container.querySelector('input[data-reason="Khác category"]');
    if (parentCb) {
      if (!isCatActive || selCategoriesCount === 0) {
        parentCb.indeterminate = false;
        parentCb.checked = false;
      } else if (selCategoriesCount === totalCategories) {
        parentCb.indeterminate = false;
        parentCb.checked = true;
      } else {
        parentCb.indeterminate = true;
        parentCb.checked = false;
      }
    }
    const btn = document.getElementById('btnCategoryAccordion');
    if (btn) {
      btn.innerHTML = `${isCategorySubmenuExpanded ? '▼' : '▶'} ${totalCategories} category`;
    }
    const submenu = document.getElementById('historyCategorySubmenu');
    if (submenu) {
      submenu.style.display = isCategorySubmenuExpanded ? 'block' : 'none';
    }
  }

  // 3. Cập nhật trạng thái indeterminate & checked của checkbox cha "Khác dữ liệu được chọn"
  if (totalTargets > 0) {
    const parentCb = container.querySelector('input[data-reason="Khác dữ liệu được chọn"]');
    if (parentCb) {
      if (!isTargetActive || selTargetsCount === 0) {
        parentCb.indeterminate = false;
        parentCb.checked = false;
      } else if (selTargetsCount === totalTargets) {
        parentCb.indeterminate = false;
        parentCb.checked = true;
      } else {
        parentCb.indeterminate = true;
        parentCb.checked = false;
      }
    }
    const btn = document.getElementById('btnTargetAccordion');
    if (btn) {
      btn.innerHTML = `${isTargetSubmenuExpanded ? '▼' : '▶'} ${totalTargets} mục tiêu`;
    }
    const submenu = document.getElementById('historyTargetSubmenu');
    if (submenu) {
      submenu.style.display = isTargetSubmenuExpanded ? 'block' : 'none';
    }
  }
}

function toggleReasonFilter(key, isChecked, e) {
  if (e) e.stopPropagation();
  if (!selectedHistoryReasons) {
    selectedHistoryReasons = new Set(Object.keys(lastComputedReasonCounts));
  }
  if (isChecked) {
    selectedHistoryReasons.add(key);
    if (key === 'Khác tỉnh thành') {
      const validProvinces = Object.keys(lastComputedProvinceCounts).filter(p => (lastComputedProvinceCounts[p] || 0) > 0);
      selectedHistoryProvinces = new Set(validProvinces);
    } else if (key === 'Khác category') {
      const validCats = Object.keys(lastComputedCategoryCounts).filter(c => (lastComputedCategoryCounts[c] || 0) > 0);
      selectedHistoryCategories = new Set(validCats);
    } else if (key === 'Khác dữ liệu được chọn') {
      const validTargets = Object.keys(lastComputedTargetCounts).filter(t => (lastComputedTargetCounts[t] || 0) > 0);
      selectedHistoryTargets = new Set(validTargets);
    }
  } else {
    selectedHistoryReasons.delete(key);
    if (key === 'Khác tỉnh thành') {
      selectedHistoryProvinces = new Set();
    } else if (key === 'Khác category') {
      selectedHistoryCategories = new Set();
    } else if (key === 'Khác dữ liệu được chọn') {
      selectedHistoryTargets = new Set();
    }
  }
  historyCurrentPage = 1;
  renderFilterHistoryTable();
}

function selectAllHistoryReasons(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  selectedHistoryReasons = new Set(Object.keys(lastComputedReasonCounts));
  selectedHistoryProvinces = null;
  selectedHistoryCategories = null;
  selectedHistoryTargets = null;
  historyCurrentPage = 1;
  renderFilterHistoryTable();
}

function deselectAllHistoryReasons(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  selectedHistoryReasons = new Set();
  selectedHistoryProvinces = new Set();
  selectedHistoryCategories = new Set();
  selectedHistoryTargets = new Set();
  historyCurrentPage = 1;
  renderFilterHistoryTable();
}

// Đóng dropdown khi nhấp ra ngoài
document.addEventListener('click', (e) => {
  const wrapper = document.getElementById('historyReasonDropdownWrapper');
  const menu = document.getElementById('historyReasonDropdownMenu');
  if (wrapper && menu) {
    if (!e.target || (!wrapper.contains(e.target) && (!e.target.closest || !e.target.closest('#historyReasonDropdownWrapper')))) {
      menu.style.display = 'none';
    }
  }

  const colWrapper = document.getElementById('historySearchColSelector');
  const colMenu = document.getElementById('historySearchColMenu');
  if (colWrapper && colMenu) {
    if (!e.target || (!colWrapper.contains(e.target) && (!e.target.closest || !e.target.closest('#historySearchColSelector')))) {
      colMenu.style.display = 'none';
    }
  }
});

// ========================================================
// 3. MỞ VÀ ĐÓNG MODAL LỊCH SỬ LỌC
// ========================================================
function openFilterHistoryModal(source) {
  isHistoryModalOpen = true;
  hasPendingMainTableUpdate = false;

  // 1. Lưu lại chính xác vị trí cuộn & chọn của bảng chính bên ngoài
  if (typeof saveCurrentMainTabState === 'function') {
    saveCurrentMainTabState();
  }

  const modal = document.getElementById('filterHistoryModal');
  if (!modal) return;

  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const titleElem = document.getElementById('historyModalTitleText');
  if (titleElem) {
    titleElem.textContent = isRestaurant
      ? 'Lịch Sử Lọc & Dữ Liệu Đã Loại Bỏ (Nhà Hàng)'
      : 'Lịch Sử Lọc & Dữ Liệu Đã Loại Bỏ (Khách Sạn)';
  }

  // 2. Mở modal trước để container popup được hiển thị và tính toán layout
  modal.classList.add('open');

  // Cho bảng chính bên ngoài tạm nghỉ hiển thị và giải phóng layout engine
  const cardWrapper = document.getElementById('tableCardWrapper');
  if (cardWrapper) cardWrapper.classList.add('table-paused-background');

  const targetTab = source || currentHistorySource || 'all';
  restoreTabState(targetTab);

  updateHistoryStickyUI();
  updateHistoryShowSelectedOnlyUI();
  if (typeof updateCopySplitButtonsUI === 'function') updateCopySplitButtonsUI();
  if (typeof initInlineEditing === 'function') initInlineEditing();
  if (typeof initHistoryColumnResize === 'function') initHistoryColumnResize();

  // 3. Đảm bảo khôi phục vị trí cuộn chính xác sau khi modal đã mở hoàn tất
  requestAnimationFrame(() => {
    const container = document.getElementById('historyTableContainer');
    const state = getHistoryTabState(currentHistorySource);
    if (container && state) {
      container.scrollTop = state.scrollTop || 0;
      container.scrollLeft = state.scrollLeft || 0;
      if (typeof renderHistoryVirtualSlice === 'function') {
        renderHistoryVirtualSlice(true);
      }
    }
  });
}

function closeFilterHistoryModal() {
  // 1. Lưu lại toàn bộ trạng thái cuộn & chọn của tab hiện tại trước khi đóng modal
  saveCurrentTabState();

  const modal = document.getElementById('filterHistoryModal');
  if (modal) modal.classList.remove('open');

  closeHistoryReasonDropdown();
  closeHistorySearchColDropdown();

  // Đánh dấu modal đã đóng và khôi phục hiển thị cho bảng chính
  isHistoryModalOpen = false;
  const cardWrapper = document.getElementById('tableCardWrapper');
  if (cardWrapper) cardWrapper.classList.remove('table-paused-background');

  // Nếu có cập nhật dữ liệu khi đang mở popup, đồng bộ bảng chính 1 lần duy nhất
  if (hasPendingMainTableUpdate) {
    hasPendingMainTableUpdate = false;
    if (typeof analyzeAndCheckDuplicates === 'function') analyzeAndCheckDuplicates();
    if (typeof evaluatePassiveProtectionOnDataset === 'function') evaluatePassiveProtectionOnDataset();
    if (typeof evaluateSmartFiltersOnDataset === 'function') evaluateSmartFiltersOnDataset();
    if (typeof populateDropdownFilters === 'function') populateDropdownFilters();
    if (typeof applyFilters === 'function') applyFilters();
  }

  // 2. Khôi phục lại chính xác vị trí cuộn & chọn của bảng chính bên ngoài
  requestAnimationFrame(() => {
    if (typeof restoreMainTableScrollAndSelection === 'function') {
      restoreMainTableScrollAndSelection();
    }
  });
}

function setHistorySourceFilter(source) {
  if (source === currentHistorySource) return;
  saveCurrentTabState();
  restoreTabState(source);
}

// ========================================================
// 3.8. QUẢN LÝ SỐ THỨ TỰ (STT) ĐỘC LẬP THEO TỪNG TAB LỊCH SỬ LỌC
// ========================================================
// Bộ đếm STT tối đa đã cấp cho từng tab (STT gắn liền với dữ liệu, không bị đánh số lại khi xóa dòng)
let historyTabMaxStt = {
  all: 0,
  dup: 0,
  smart: 0,
  format: 0,
  table: 0
};

function resetHistoryTabSttCounters() {
  historyTabMaxStt = {
    all: 0,
    dup: 0,
    smart: 0,
    format: 0,
    table: 0
  };
}

function ensureHistoryEntriesStt(tabKey, entries) {
  if (!entries || entries.length === 0) return;
  if (!historyTabMaxStt[tabKey]) historyTabMaxStt[tabKey] = 0;

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (!entry) continue;

    if (!entry._historyStt) entry._historyStt = {};

    // Nếu là item từ tableHidden hoặc đã có _historyStt trên item
    if (entry.item && entry.item._historyStt && typeof entry.item._historyStt[tabKey] === 'number') {
      entry._historyStt[tabKey] = entry.item._historyStt[tabKey];
    }

    if (typeof entry._historyStt[tabKey] !== 'number') {
      historyTabMaxStt[tabKey]++;
      entry._historyStt[tabKey] = historyTabMaxStt[tabKey];
      if (entry.item) {
        if (!entry.item._historyStt) entry.item._historyStt = {};
        entry.item._historyStt[tabKey] = entry._historyStt[tabKey];
      }
    } else {
      if (entry._historyStt[tabKey] > historyTabMaxStt[tabKey]) {
        historyTabMaxStt[tabKey] = entry._historyStt[tabKey];
      }
    }
  }
}

// ========================================================
// 3.85. TÙY Ý ĐIỀU CHỈNH ĐỘ RỘNG CỘT TÊN KHÁCH SẠN (COLUMN RESIZING)
// ========================================================
function initHistoryColumnResize() {
  const resizer = document.getElementById('historyHotelNameResizer');
  const th = document.getElementById('historyThHotelName');
  if (!resizer || !th) return;

  // 1. Khôi phục độ rộng đã lưu từ localStorage
  try {
    const saved = localStorage.getItem('history_col_name_width');
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed) && parsed >= 140 && parsed <= 900) {
        document.documentElement.style.setProperty('--history-name-width', `${parsed}px`);
      }
    }
  } catch (e) { }

  if (resizer._hasResizerBound) return;
  resizer._hasResizerBound = true;

  let startX = 0;
  let startWidth = 0;
  let tooltip = null;

  function onMouseMove(e) {
    const delta = e.pageX - startX;
    let newWidth = Math.round(startWidth + delta);
    if (newWidth < 140) newWidth = 140;
    if (newWidth > 900) newWidth = 900;

    document.documentElement.style.setProperty('--history-name-width', `${newWidth}px`);

    if (tooltip) {
      tooltip.textContent = `Độ rộng: ${newWidth}px`;
      tooltip.style.left = `${e.pageX}px`;
      tooltip.style.top = `${e.pageY}px`;
    }
  }

  function onMouseUp(e) {
    resizer.classList.remove('active');
    document.body.classList.remove('is-resizing-column');

    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);

    if (tooltip) {
      tooltip.remove();
      tooltip = null;
    }

    const currentWidth = th.offsetWidth;
    try {
      localStorage.setItem('history_col_name_width', `${currentWidth}px`);
    } catch (e) { }
  }

  function onMouseDown(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    startX = e.pageX;
    startWidth = th.offsetWidth;
    resizer.classList.add('active');
    document.body.classList.add('is-resizing-column');

    if (!tooltip) {
      tooltip = document.createElement('div');
      tooltip.className = 'col-resize-tooltip';
      document.body.appendChild(tooltip);
    }
    tooltip.textContent = `Độ rộng: ${startWidth}px`;
    tooltip.style.left = `${e.pageX}px`;
    tooltip.style.top = `${e.pageY}px`;

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }

  resizer.addEventListener('mousedown', onMouseDown);

  // Nhấp đúp chuột để reset về độ rộng mặc định (260px)
  resizer.addEventListener('dblclick', function (e) {
    e.preventDefault();
    e.stopPropagation();
    const defaultWidth = 260;
    document.documentElement.style.setProperty('--history-name-width', `${defaultWidth}px`);
    try {
      localStorage.setItem('history_col_name_width', `${defaultWidth}px`);
    } catch (e) { }
    if (typeof showToast === 'function') {
      showToast(`Đã đặt lại độ rộng cột Tên khách sạn về mặc định (${defaultWidth}px)`, 'info');
    }
  });
}

// ========================================================
// 3.9. TRÍCH XUẤT KHÓA ĐIỀU KIỆN TRÙNG LẶP / LỌC THEO TỪNG TAB
// ========================================================
function getHistoryEntryConditionKey(entry) {
  if (!entry || !entry.item) return '';
  const it = entry.item;
  const cells = it.cells || [];
  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');

  // Mục từ bảng chính (bị ẩn bởi bảng hoặc xóa tại bảng) -> TUYỆT ĐỐI KHÔNG phân nhóm
  if (entry.sourceType === 'table' || entry.isTableHidden) {
    return '';
  }

  // 1. Ưu tiên dupGroupKey / dupMatchKey đã được lưu
  if (entry.dupGroupKey) return 'dup:' + entry.dupGroupKey;
  if (it.dupGroupKey) return 'dup:' + it.dupGroupKey;
  if (it.dupMatchKey) return 'dup:' + it.dupMatchKey;

  const name = String(cells[0] || it.hotelName || '').trim().toLowerCase();
  const phone = String(cells[2] || it.phone || '').replace(/[^\d]/g, '');
  const email = String(cells[1] || it.email || '').trim().toLowerCase();
  const addr = String(cells[24] || it.address || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const reason = String(entry.reason || '').trim();

  // 2. Tab Trùng lặp (sourceType === 'dup' hoặc reason có chữ 'Trùng')
  if (entry.sourceType === 'dup' || reason.startsWith('Trùng')) {
    // A. 3 điều kiện:
    if (reason.includes('Trùng tên') && reason.includes('số điện thoại') && (reason.includes('địa chỉ') || reason.includes('email'))) {
      const third = isRestaurant ? ('a:' + addr) : ('e:' + email);
      if (name && phone && phone.length >= 4 && (isRestaurant ? (addr && addr !== '-') : (email && email.includes('@')))) {
        return `dup3:n:${name}|||p:${phone}|||${third}`;
      }
    }
    // B. 2 điều kiện:
    if (reason.includes('số điện thoại') && (reason.includes('địa chỉ') || reason.includes('email'))) {
      const third = isRestaurant ? ('a:' + addr) : ('e:' + email);
      if (phone && phone.length >= 4 && (isRestaurant ? (addr && addr !== '-') : (email && email.includes('@')))) {
        return `dup2:p:${phone}|||${third}`;
      }
    }
    if (reason.includes('Trùng tên') && reason.includes('số điện thoại')) {
      if (name && phone && phone.length >= 4) {
        return `dup2:n:${name}|||p:${phone}`;
      }
    }
    if (reason.includes('Trùng tên') && (reason.includes('địa chỉ') || reason.includes('email'))) {
      const third = isRestaurant ? ('a:' + addr) : ('e:' + email);
      if (name && (isRestaurant ? (addr && addr !== '-') : (email && email.includes('@')))) {
        return `dup2:n:${name}|||${third}`;
      }
    }
    // C. 1 điều kiện:
    if (reason.includes('Trùng SĐT') || reason.includes('số điện thoại')) {
      if (phone && phone.length >= 4) return 'dup:phone:' + phone;
    }
    if (reason.includes('Trùng địa chỉ') || reason.includes('địa chỉ')) {
      if (addr && addr !== '-') return 'dup:addr:' + addr;
    }
    if (reason.includes('Trùng Email') || reason.includes('email')) {
      if (email && email.includes('@')) return 'dup:email:' + email;
    }
    if (reason.includes('Trùng tên')) {
      if (name) return 'dup:name:' + name;
    }
    // Fallback cho trùng lặp
    if (phone && phone.length >= 4) return 'dup:phone:' + phone;
    if (isRestaurant && addr && addr !== '-') return 'dup:addr:' + addr;
    if (!isRestaurant && email && email.includes('@')) return 'dup:email:' + email;
    if (name) return 'dup:name:' + name;
  }

  // 3. Tab Format (sourceType === 'format')
  if (entry.sourceType === 'format') {
    if (reason.includes('Tên chứa dấu (-)')) {
      const parsed = (typeof parseDashHotelName === 'function') ? parseDashHotelName(name) : { baseName: name };
      const baseKey = (typeof getNormalizedDashBaseKey === 'function') ? getNormalizedDashBaseKey(parsed.baseName) : parsed.baseName;
      if (baseKey) return 'fmt_dash:' + baseKey;
    }
    if (reason.includes('Sai loại hình')) {
      const cat = String(cells[3] || it.category || '').trim().toLowerCase();
      if (cat) return 'fmt_cat:' + cat;
    }
  }

  // 4. Tab Smart Filter (sourceType === 'smart')
  if (entry.sourceType === 'smart') {
    const kw = it.matchedWarnKw || '';
    if (kw) return 'smart_kw:' + kw.toLowerCase();
    const match = reason.match(/Khớp từ khóa:\s*"([^"]+)"/i);
    if (match) return 'smart_kw:' + match[1].toLowerCase();
    if (phone && phone.length >= 4) return 'smart_phone:' + phone;
  }

  return '';
}

// ========================================================
// 3.9. SẮP XẾP VÀ ĐÁNH SỐ NHÓM CHO CÁC DỮ LIỆU TRÙNG CẠNH NHAU (CHỈ ĐẶT NHÓM KHI CÓ TỪ 2 DỮ LIỆU TRỞ LÊN)
// ========================================================
function groupDuplicateHistoryEntries(list) {
  if (!list || list.length === 0) return list || [];
  const groupOrder = [];
  const groupMap = new Map();
  const otherItems = [];

  list.forEach(entry => {
    // Reset cờ nhóm cũ
    entry._dupGroupNum = null;
    entry._dupGroupKey = null;

    // Nếu là mục thuộc table -> Tuyệt đối không phân nhóm
    if (entry.sourceType === 'table' || entry.isTableHidden) {
      otherItems.push(entry);
      return;
    }

    const key = getHistoryEntryConditionKey(entry);
    if (key) {
      if (!groupMap.has(key)) {
        groupMap.set(key, []);
        groupOrder.push(key);
      }
      groupMap.get(key).push(entry);
    } else {
      otherItems.push(entry);
    }
  });

  const grouped = [];
  const singleItems = [];
  let groupCounter = 1;

  groupOrder.forEach(k => {
    const members = groupMap.get(k);
    if (members.length >= 2) {
      // Chỉ gom nhóm và hiển thị nhóm khi số lượng của nhóm lớn hơn hoặc bằng 2
      members.sort((a, b) => {
        const sttA = (a.item && a.item.originalStt) || 0;
        const sttB = (b.item && b.item.originalStt) || 0;
        return sttA - sttB;
      });
      members.forEach(member => {
        member._dupGroupNum = groupCounter;
        member._dupGroupKey = k;
      });
      groupCounter++;
      grouped.push(...members);
    } else {
      // Dữ liệu chỉ có 1 dòng theo điều kiện: TUYỆT ĐỐI KHÔNG ĐẶT NHÓM
      members.forEach(member => {
        member._dupGroupNum = null;
        member._dupGroupKey = k;
      });
      singleItems.push(...members);
    }
  });

  // Các mục không có key rõ ràng hoặc thuộc table
  otherItems.forEach(entry => {
    entry._dupGroupNum = null;
    singleItems.push(entry);
  });

  // Sắp xếp các mục đơn lẻ theo STT gốc để hiển thị ngăn nắp
  singleItems.sort((a, b) => {
    const sttA = (a.item && a.item.originalStt) || 0;
    const sttB = (b.item && b.item.originalStt) || 0;
    return sttA - sttB;
  });

  grouped.push(...singleItems);
  return grouped;
}

// ========================================================
// 3.9. KIỂM TRA ĐIỀU KIỆN KÍCH HOẠT DẤU GẠCH (-) (TAB TẤT CẢ VÀ TAB FORMAT)
// ========================================================
function isHistoryDashReasonActive() {
  if (currentHistorySource !== 'all' && currentHistorySource !== 'format') {
    return false;
  }
  if (selectedHistoryReasons && selectedHistoryReasons.size > 0) {
    if (selectedHistoryReasons.size === 1 && selectedHistoryReasons.has('Tên chứa dấu (-)')) {
      return true;
    }
    if (currentHistorySource === 'format' && selectedHistoryReasons.has('Tên chứa dấu (-)')) {
      const otherKeys = Array.from(selectedHistoryReasons).filter(k => k !== 'Tên chứa dấu (-)');
      if (otherKeys.length === 0) return true;
    }
    return false;
  }
  // Khi chưa lọc (selectedHistoryReasons là null)
  const keys = Object.keys(lastComputedReasonCounts || {});
  if (keys.length === 1 && keys[0] === 'Tên chứa dấu (-)') {
    return true;
  }
  return false;
}

// ========================================================
// 4. RENDER BẢNG LỊCH SỬ LỌC TRONG POPUP
// ========================================================
function renderFilterHistoryTable() {
  const tbody = document.getElementById('historyTableBody');
  const emptyState = document.getElementById('historyEmptyState');
  const table = document.getElementById('historyTable');
  if (!tbody) return;

  // Thu thập các mục theo từng tab (Áp dụng phân nhóm cho tất cả các tab trừ table)
  const dupList = groupDuplicateHistoryEntries(filterHistoryList.filter(h => h.sourceType === 'dup'));
  const smartList = groupDuplicateHistoryEntries(filterHistoryList.filter(h => h.sourceType === 'smart'));
  const formatList = groupDuplicateHistoryEntries(filterHistoryList.filter(h => h.sourceType === 'format'));
  const manualTableList = filterHistoryList.filter(h => h.sourceType === 'table');
  const tableHidden = getTableFilteredOutItems();
  const allTableList = [...manualTableList, ...tableHidden];

  // Nếu toàn bộ lịch sử rỗng, tự động reset bộ đếm STT
  if (filterHistoryList.length === 0 && tableHidden.length === 0) {
    resetHistoryTabSttCounters();
  }

  // Đảm bảo số thứ tự (STT) ảo gắn liền với dữ liệu theo từng tab
  ensureHistoryEntriesStt('dup', dupList);
  ensureHistoryEntriesStt('smart', smartList);
  ensureHistoryEntriesStt('format', formatList);
  ensureHistoryEntriesStt('table', allTableList);
  ensureHistoryEntriesStt('all', [...filterHistoryList, ...tableHidden]);

  // Cập nhật số lượng trên các tab
  const countAllElem = document.getElementById('histCountAll');
  const countDupElem = document.getElementById('histCountDup');
  const countSmartElem = document.getElementById('histCountSmart');
  const countFormatElem = document.getElementById('histCountFormat');
  const countTableElem = document.getElementById('histCountTable');
  const modalBadge = document.getElementById('historyModalCountBadge');

  const totalAll = filterHistoryList.length + tableHidden.length;
  if (countAllElem) countAllElem.textContent = totalAll.toLocaleString();
  if (countDupElem) countDupElem.textContent = dupList.length.toLocaleString();
  if (countSmartElem) countSmartElem.textContent = smartList.length.toLocaleString();
  if (countFormatElem) countFormatElem.textContent = formatList.length.toLocaleString();
  if (countTableElem) countTableElem.textContent = allTableList.length.toLocaleString();
  if (modalBadge) modalBadge.textContent = `${totalAll.toLocaleString()} mục`;

  // Lọc theo nguồn (tab)
  let activeItems = [];
  if (currentHistorySource === 'dup') {
    activeItems = dupList;
  } else if (currentHistorySource === 'smart') {
    activeItems = smartList;
  } else if (currentHistorySource === 'format') {
    activeItems = formatList;
  } else if (currentHistorySource === 'table') {
    activeItems = allTableList;
  } else {
    activeItems = [...filterHistoryList, ...tableHidden];
  }

  // TỔNG HỢP VÀ ĐẾM NGUYÊN NHÂN, TỈNH THÀNH, CATEGORY, MỤC TIÊU THEO TAB HIỆN TẠI
  const reasonCounts = {};
  const provinceCounts = {};
  const categoryCounts = {};
  const targetCounts = {};
  activeItems.forEach(entry => {
    const k = getHistoryReasonKey(entry.reason);
    reasonCounts[k] = (reasonCounts[k] || 0) + 1;
    if (k === 'Khác tỉnh thành') {
      const prov = extractProvinceFromReason(entry.reason);
      provinceCounts[prov] = (provinceCounts[prov] || 0) + 1;
    } else if (k === 'Khác category') {
      const cat = extractCategoryFromReason(entry.reason);
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    } else if (k === 'Khác dữ liệu được chọn') {
      const targets = extractTargetListFromReason(entry.reason);
      targets.forEach(t => {
        targetCounts[t] = (targetCounts[t] || 0) + 1;
      });
    }
  });
  updateReasonDropdownUI(reasonCounts, provinceCounts, categoryCounts, targetCounts);

  // LỌC THEO CÁC NGUYÊN NHÂN VÀ CÁC DANH SÁCH CON (TỈNH THÀNH, CATEGORY, MỤC TIÊU) ĐƯỢC CHỌN
  if (selectedHistoryReasons) {
    activeItems = activeItems.filter(entry => {
      const k = getHistoryReasonKey(entry.reason);
      if (!selectedHistoryReasons.has(k)) return false;
      if (k === 'Khác tỉnh thành' && selectedHistoryProvinces !== null) {
        const prov = extractProvinceFromReason(entry.reason);
        if (!selectedHistoryProvinces.has(prov)) return false;
      }
      if (k === 'Khác category' && selectedHistoryCategories !== null) {
        const cat = extractCategoryFromReason(entry.reason);
        if (!selectedHistoryCategories.has(cat)) return false;
      }
      if (k === 'Khác dữ liệu được chọn' && selectedHistoryTargets !== null) {
        const targets = extractTargetListFromReason(entry.reason);
        const matchesTarget = targets.some(t => selectedHistoryTargets.has(t));
        if (!matchesTarget) return false;
      }
      return true;
    });
  }

  // ĐỒNG BỘ NÚT KIỂM TRA TRÙNG LẶP VÀ CHỈNH SỬA HÀNG LOẠT TRONG BẢNG NGUYÊN NHÂN DẤU GẠCH (-) (CẢ TAB TẤT CẢ VÀ TAB FORMAT)
  const isOnlyDashReason = isHistoryDashReasonActive();

  const btnHistDashCheck = document.getElementById('btnHistoryCheckDashDups');
  const btnHistDashRestore = document.getElementById('btnHistoryRestoreDashBeforeCheck');
  if (btnHistDashCheck) {
    btnHistDashCheck.style.display = isOnlyDashReason ? 'inline-flex' : 'none';
  }
  if (btnHistDashRestore) {
    btnHistDashRestore.style.display = (isOnlyDashReason && historyDashDupsChecked) ? 'inline-flex' : 'none';
  }
  const btnHistBatchEditDash = document.getElementById('btnHistoryBatchEditDash');
  if (btnHistBatchEditDash) {
    btnHistBatchEditDash.style.display = isOnlyDashReason ? 'inline-flex' : 'none';
  }
  // Giữ nguyên batch edit state cho cả tab format và all khi chuyển tab

  if (isOnlyDashReason && historyDashDupsChecked) {
    activeItems = activeItems.filter(entry => entry.item._isDashDup);
    activeItems.sort((a, b) => {
      const gA = a.item._dashGroupNum || 999999;
      const gB = b.item._dashGroupNum || 999999;
      if (gA !== gB) return gA - gB;
      if (a.item._dashIsFirst !== b.item._dashIsFirst) return a.item._dashIsFirst ? -1 : 1;
      return (a.item.originalStt || 0) - (b.item.originalStt || 0);
    });
  }

  // Lọc theo từ khóa tìm kiếm trong popup (kết hợp chọn cột mục tiêu)
  const searchInput = document.getElementById('historySearchInput');
  const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
  if (query) {
    const qNoTone = (typeof removeVietnameseTones === 'function') ? removeVietnameseTones(query) : query;
    const qDigits = query.replace(/[^\d]/g, '');

    function matchField(val) {
      if (!val) return false;
      if (typeof matchVietnameseSearch === 'function') {
        return matchVietnameseSearch(val, query, qDigits);
      }
      const valStr = String(val);
      const lower = valStr.toLowerCase();
      if (lower.includes(query)) return true;
      if (qNoTone && typeof removeVietnameseTones === 'function') {
        if (removeVietnameseTones(lower).includes(qNoTone)) return true;
      }
      if (qDigits && qDigits.length >= 3) {
        const valDigits = lower.replace(/[^\d]/g, '');
        if (valDigits.includes(qDigits)) return true;
      }
      return false;
    }

    activeItems = activeItems.filter(entry => {
      const it = entry.item;
      if (!it) return false;

      // 1. Chỉ định cột Tên khách sạn
      if (currentHistorySearchColumn === 'name') {
        return matchField(it.cells ? it.cells[0] : (it.hotelName || ''));
      }
      // 2. Chỉ định cột Email
      if (currentHistorySearchColumn === 'email') {
        return matchField(it.cells ? it.cells[1] : (it.email || ''));
      }
      // 3. Chỉ định cột Phone
      if (currentHistorySearchColumn === 'phone') {
        return matchField(it.cells ? it.cells[2] : (it.phone || ''));
      }
      // 4. Chỉ định cột CategoryName
      if (currentHistorySearchColumn === 'category') {
        return matchField(it.cells ? it.cells[3] : (it.category || ''));
      }
      // 5. Chỉ định cột Address
      if (currentHistorySearchColumn === 'address') {
        return matchField(it.cells ? it.cells[24] : (it.address || ''));
      }
      // 6. Chỉ định cột Maps Url (Nhà hàng: cells[27], Khách sạn: cells[25])
      const isResSearch = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
      const searchUrlIdx = isResSearch ? 27 : 25;
      if (currentHistorySearchColumn === 'maps') {
        const mapVal = (it.cells && it.cells[searchUrlIdx] !== undefined) ? it.cells[searchUrlIdx] : (it.url || it.link || it.maps || '');
        return matchField(mapVal);
      }
      // 6.5. Chỉ định cột Nhận HĐ báo giá
      if (currentHistorySearchColumn === 'quote') {
        return matchField(getHistoryItemQuoteSource(entry));
      }
      // 7. Chỉ định cột Nguyên nhân
      if (currentHistorySearchColumn === 'reason') {
        return matchField(entry.reason || '');
      }

      // Mặc định: Tìm trên tất cả các cột
      const fields = [
        String(it.cells ? it.cells[0] : (it.hotelName || '')),
        String(it.cells ? it.cells[1] : (it.email || '')),
        String(it.cells ? it.cells[2] : (it.phone || '')),
        String(it.cells ? it.cells[3] : (it.category || '')),
        String(it.cells ? it.cells[24] : (it.address || '')),
        isResSearch ? String(it.cells ? (it.cells[25] || '') : '') : '',
        isResSearch ? String(it.cells ? (it.cells[26] || '') : '') : '',
        String((it.cells && it.cells[searchUrlIdx] !== undefined) ? it.cells[searchUrlIdx] : (it.url || it.link || it.maps || '')),
        String(getHistoryItemQuoteSource(entry)),
        String(entry.reason || ''),
        entry._dupGroupNum ? `nhóm ${entry._dupGroupNum}` : ''
      ];

      return fields.some(val => matchField(val));
    });
  }

  // 6. LỌC CHỈ HIỂN THỊ CÁC DÒNG ĐÃ CHỌN (KHI BẬT NÚT "DL ĐƯỢC CHỌN")
  if (isHistoryShowSelectedOnly && historyBulkManager) {
    activeItems = activeItems.filter(entry => historyBulkManager.isSelected(entry.id));
    // Sắp xếp dữ liệu theo số thứ tự (STT) từ nhỏ đến lớn
    activeItems.sort((a, b) => {
      const sttA = (a._historyStt && a._historyStt[currentHistorySource])
        || (a._historyStt && a._historyStt.all)
        || 0;
      const sttB = (b._historyStt && b._historyStt[currentHistorySource])
        || (b._historyStt && b._historyStt.all)
        || 0;
      return sttA - sttB;
    });
  }

  // ÁP DỤNG PHÂN NHÓM CHO TOÀN TAB TRONG LỊCH SỬ LỌC (TRỪ TAB BỊ ẨN LỌC DO BẢNG - TABLE)
  // Chỉ phân nhóm khi có từ 2 dữ liệu trùng khớp điều kiện trở lên, trường hợp 1 dữ liệu thì tuyệt đối không tạo nhóm
  if (currentHistorySource !== 'table') {
    activeItems = groupDuplicateHistoryEntries(activeItems);
  } else {
    activeItems.forEach(entry => {
      entry._dupGroupNum = null;
      entry._dupGroupKey = null;
    });
  }

  // LƯU LẠI DANH SÁCH DÒNG ĐANG HIỂN THỊ THỰC TẾ (TOÀN BỘ SAU LỌC - DÙNG CHO COPY / KHÔI PHỤC TẤT CẢ)
  currentHistoryFilteredItems = activeItems;

  const showingCountElem = document.getElementById('historyShowingCount');
  if (showingCountElem) showingCountElem.textContent = activeItems.length.toLocaleString();

  const historyPaginationBar = document.getElementById('historyPaginationBar');

  // Hiển thị trạng thái rỗng nếu không có dữ liệu
  if (activeItems.length === 0) {
    currentHistoryPageItems = [];
    currentHistoryPageStartIndex = 0;
    tbody.innerHTML = '';
    if (historyPaginationBar) historyPaginationBar.style.display = 'none';
    if (emptyState) {
      emptyState.style.display = 'flex';
      const emptyTitle = emptyState.querySelector('div:nth-child(2)');
      const emptyDesc = emptyState.querySelector('div:nth-child(3)');
      if (isHistoryShowSelectedOnly) {
        if (emptyTitle) emptyTitle.textContent = 'Chưa có dữ liệu nào được chọn trong tab này.';
        if (emptyDesc) emptyDesc.textContent = 'Vui lòng tích chọn ít nhất một dòng dữ liệu hoặc tắt nút "DL được chọn" để xem toàn bộ danh sách.';
      } else {
        if (emptyTitle) emptyTitle.textContent = 'Không có dữ liệu trong lịch sử lọc.';
        if (emptyDesc) emptyDesc.textContent = 'Các dữ liệu đã bị xóa do trùng lặp hoặc ẩn bởi bộ lọc sẽ xuất hiện tại đây.';
      }
    }
    if (table) table.style.display = 'none';
    if (!historyBulkManager) initHistoryBulkManager();
    if (historyBulkManager) historyBulkManager.syncUI();
    return;
  }

  if (emptyState) emptyState.style.display = 'none';
  if (table) table.style.display = 'table';
  if (historyPaginationBar) historyPaginationBar.style.display = 'flex';

  // TÍNH TOÁN PHÂN TRANG GIỐNG HỆT BẢNG CHÍNH BÊN NGOÀI
  const totalRows = activeItems.length;
  const currentLimit = (historyPageSize === 'all' || historyPageSize >= 999999) ? (totalRows || 1) : historyPageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  if (historyCurrentPage > totalPages) historyCurrentPage = totalPages;
  if (historyCurrentPage < 1) historyCurrentPage = 1;

  const pageStartIndex = (historyCurrentPage - 1) * currentLimit;
  const pageEndIndex = Math.min(pageStartIndex + currentLimit, totalRows);
  currentHistoryPageStartIndex = pageStartIndex;
  currentHistoryPageItems = activeItems.slice(pageStartIndex, pageEndIndex);

  const curTabState = getHistoryTabState(currentHistorySource);
  if (curTabState) curTabState.currentPage = historyCurrentPage;

  // Cập nhật giao diện thanh phân trang popup
  const histPageStartEl = document.getElementById('historyPageStart');
  const histPageEndEl = document.getElementById('historyPageEnd');
  const histPageTotalEl = document.getElementById('historyPageTotal');
  const histPageEntityEl = document.getElementById('historyPageEntityLabel');
  const histPageJumpInput = document.getElementById('historyPageJumpInput');
  const histPageTotalPages = document.getElementById('historyPageTotalPages');
  const histPageSizeSelect = document.getElementById('historyPageSizeSelect');
  const btnHistFirst = document.getElementById('btnHistoryFirstPage');
  const btnHistPrev = document.getElementById('btnHistoryPrevPage');
  const btnHistNext = document.getElementById('btnHistoryNextPage');
  const btnHistLast = document.getElementById('btnHistoryLastPage');

  if (histPageStartEl) histPageStartEl.textContent = (pageStartIndex + 1).toLocaleString();
  if (histPageEndEl) histPageEndEl.textContent = pageEndIndex.toLocaleString();
  if (histPageTotalEl) histPageTotalEl.textContent = totalRows.toLocaleString();
  if (histPageEntityEl) {
    histPageEntityEl.textContent = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant')
      ? 'nhà hàng'
      : 'khách sạn';
  }
  if (histPageJumpInput) {
    histPageJumpInput.value = historyCurrentPage;
    histPageJumpInput.max = totalPages;
  }
  if (histPageTotalPages) histPageTotalPages.textContent = totalPages.toLocaleString();
  if (histPageSizeSelect) {
    histPageSizeSelect.value = (historyPageSize >= 999999) ? 'all' : String(historyPageSize);
  }
  if (btnHistFirst) btnHistFirst.disabled = historyCurrentPage <= 1;
  if (btnHistPrev) btnHistPrev.disabled = historyCurrentPage <= 1;
  if (btnHistNext) btnHistNext.disabled = historyCurrentPage >= totalPages;
  if (btnHistLast) btnHistLast.disabled = historyCurrentPage >= totalPages;

  // Đồng bộ trạng thái ghim cột tên
  updateHistoryStickyUI();

  // Hàm render HTML cho từng dòng trong bảng popup (8 CỘT)
  function renderHistoryRowHtml(entry, index) {
    const it = entry.item || {};
    const hotelName = escapeHtml(String(it.cells ? it.cells[0] : (it.hotelName || '-')));
    const email = escapeHtml(String(it.cells ? it.cells[1] : (it.email || '-')));
    const phone = escapeHtml(String(it.cells ? it.cells[2] : (it.phone || '-')));
    const category = escapeHtml(String(it.cells ? it.cells[3] : (it.category || '-')));
    const address = escapeHtml(String(it.cells ? it.cells[24] : (it.address || '-')));

    // Cột Maps Url: Nhà hàng đọc từ cells[27], Khách sạn đọc từ cells[25]
    const isResRow = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
    const rowUrlIdx = isResRow ? 27 : 25;
    const rawMapUrl = String((it.cells && it.cells[rowUrlIdx] !== undefined) ? it.cells[rowUrlIdx] : (it.url || it.link || it.maps || it['Url'] || '')).trim();
    const mapUrlClean = rawMapUrl.replace(/^['"]|['"]$/g, '').trim();
    let mapUrlHtml = `<span style="color: var(--text-muted); font-size: 0.8rem;">-</span>`;
    if (mapUrlClean && mapUrlClean !== '-' && mapUrlClean !== '—' && mapUrlClean !== '(trống)') {
      const href = mapUrlClean.startsWith('http') ? mapUrlClean : ('https://' + mapUrlClean);
      mapUrlHtml = `<a class="cell-link" href="${escapeHtml(href)}" target="_blank" rel="noreferrer" title="${escapeHtml(mapUrlClean)}">📍 Mở Maps</a>`;
    }

    // Cột Nhận HĐ báo giá: Đối chiếu cột 11 (Email) và cột 19 (Zalo)
    const quoteVal = getHistoryItemQuoteSource(entry);
    let quoteHtml = '';
    if (quoteVal === 'zalo, email') {
      quoteHtml = '<span class="badge-quote-source badge-quote-both" title="Nhận HĐ báo giá qua Zalo và Email">zalo, email</span>';
    } else if (quoteVal === 'zalo') {
      quoteHtml = '<span class="badge-quote-source badge-quote-zalo" title="Nhận HĐ báo giá qua Zalo">zalo</span>';
    } else if (quoteVal === 'email') {
      quoteHtml = '<span class="badge-quote-source badge-quote-email" title="Nhận HĐ báo giá qua Email">email</span>';
    }

    const rawReason = String(entry.reason || 'Đã loại bỏ').trim();
    const reason = escapeHtml(rawReason);

    // Phân tích hiển thị huy hiệu theo 1 điều kiện / 2 điều kiện (+2) / 3 điều kiện (+3)
    let multiBadgeHtml = '';
    let reasonTextHtml = reason;
    // Kiểm tra số lượng tiêu chí trùng lặp
    const isMulti3 = rawReason.includes('Trùng tên nhà cung cấp, số điện thoại, địa chỉ') || rawReason.includes('Trùng tên nhà cung cấp, số điện thoại, email');
    const isMulti2 = !isMulti3 && (
      rawReason.includes('Trùng số điện thoại, địa chỉ') ||
      rawReason.includes('Trùng số điện thoại, email') ||
      rawReason.includes('Trùng tên nhà cung cấp, số điện thoại') ||
      rawReason.includes('Trùng tên nhà cung cấp, địa chỉ') ||
      rawReason.includes('Trùng tên nhà cung cấp, email')
    );

    if (isMulti3) {
      multiBadgeHtml = `<span class="reason-multi-badge">(+3)</span>`;
    } else if (isMulti2) {
      multiBadgeHtml = `<span class="reason-multi-badge">(+2)</span>`;
    }
    const reasonInnerHtml = `<span class="reason-text">${reasonTextHtml}</span>${multiBadgeHtml}`;

    // Huy hiệu màu tương ứng theo lý do
    let reasonBadgeClass = 'badge-reason-generic';
    if (entry.reason && (entry.reason.includes('Trùng tên') || entry.reason.includes('Trùng SĐT') || entry.reason.includes('Trùng Email') || entry.reason.includes('Trùng địa chỉ'))) {
      if (entry.reason.includes('(DB)')) reasonBadgeClass = 'badge-reason-generic';
      else if (isMulti3 || isMulti2) reasonBadgeClass = 'badge-reason-name';
      else if (entry.reason.includes('Trùng tên')) reasonBadgeClass = 'badge-reason-name';
      else if (entry.reason.includes('Trùng SĐT')) reasonBadgeClass = 'badge-reason-phone';
      else if (entry.reason.includes('Trùng Email')) reasonBadgeClass = 'badge-reason-email';
      else if (entry.reason.includes('Trùng địa chỉ')) reasonBadgeClass = 'badge-reason-address';
    }
    else if (entry.reason && entry.reason.includes('tỉnh thành')) reasonBadgeClass = 'badge-reason-province';
    else if (entry.reason && entry.reason.includes('từ khóa')) reasonBadgeClass = 'badge-reason-smart';
    else if (entry.reason && (entry.reason.includes('dấu -') || entry.reason.includes('dấu (-)') || entry.reason.includes('Chứa dấu -') || entry.reason.includes('Tên chứa dấu (-)'))) reasonBadgeClass = 'badge-reason-dash';
    else if (entry.reason && (entry.reason.includes('Sai loại hình') || entry.reason.includes('sai loại hình'))) reasonBadgeClass = 'badge-reason-format';

    const isChecked = historyBulkManager ? historyBulkManager.isSelected(entry.id) : false;
    const isCandidate = (currentHistorySource === 'format' || currentHistorySource === 'all') && !!(it._batchEditCandidate && it._batchEditNewName);
    const rowClasses = [
      isChecked ? 'is-row-selected' : '',
      isCandidate ? 'row-batch-edit-candidate' : ''
    ].filter(Boolean).join(' ');
    const rowSelectedAttr = rowClasses ? ` class="${rowClasses}"` : '';

    const stt = (entry._historyStt && entry._historyStt[currentHistorySource])
      || (entry._historyStt && entry._historyStt.all)
      || (index + 1);

    return `
    <tr${rowSelectedAttr} data-history-id="${escapeHtml(entry.id)}" data-index="${index}">
      <td class="history-col-checkbox col-checkbox">
        <input type="checkbox" class="history-row-cb" data-id="${escapeHtml(entry.id)}" ${isChecked ? 'checked' : ''} onchange="historyBulkManager && historyBulkManager.toggleRow('${escapeHtml(entry.id)}', this.checked)">
      </td>
      <td class="history-col-stt col-stt" style="text-align: center; font-weight: 700; color: var(--text-muted);" title="STT: ${stt}">
        <span class="stt-num-text">${stt}</span>
      </td>
      <td class="history-col-name col-hotel-name font-semibold editable-cell" data-col-id="0" title="${hotelName}">
        <div class="hotel-name-cell" title="${hotelName}">
          <span class="hotel-icon-span">${(typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant') ? '🍽️' : '🏨'}</span>
          ${(entry._dupGroupNum && currentHistorySource !== 'table') ? `<span class="badge-dup-group badge-dup-group-${((entry._dupGroupNum - 1) % 5) + 1}" title="Thuộc Nhóm ${entry._dupGroupNum} trùng lặp">[Nhóm ${entry._dupGroupNum}]</span>` : ((it._isDashDup && it._dashGroupNum && currentHistorySource !== 'table' && !entry._dupGroupNum) ? `<span class="badge-dash-group" title="Thuộc Nhóm ${it._dashGroupNum} trùng tên">[Nhóm ${it._dashGroupNum}]</span>` : '')}
          <span class="hotel-name-text" title="${hotelName}">${escapeHtml(hotelName)}</span>
          ${isCandidate ? `
            <div class="batch-edit-warning-badge" title="Tên sau khi sửa: ${escapeHtml(it._batchEditNewName)}">
              <span>⚠️ Sửa thành:</span>
              <strong style="color: #7c3aed;">${escapeHtml(it._batchEditNewName)}</strong>
              ${(it._batchEditRemovedParts && it._batchEditRemovedParts.length) ? `<span style="color: #ef4444; font-size: 0.72rem; text-decoration: line-through;">(-${escapeHtml(it._batchEditRemovedParts.join(', '))})</span>` : ''}
            </div>
          ` : ''}
        </div>
      </td>
      <td class="editable-cell history-col-email" data-col-id="1" title="${email}">${email}</td>
      <td class="editable-cell history-col-phone" data-col-id="2" title="${phone}">${phone}</td>
      <td class="editable-cell history-col-category" data-col-id="3" title="${category}"><span class="badge-cat-tag" title="${category}">${category}</span></td>
      <td class="editable-cell history-col-address" data-col-id="24" title="${address}">${address}</td>
      <td class="history-col-maps" data-col-id="25" style="text-align: center; white-space: nowrap;">${mapUrlHtml}</td>
      <td class="history-col-quote" style="text-align: center; white-space: nowrap;" title="${quoteVal || ''}">${quoteHtml}</td>
      <td class="history-col-reason" title="${reason}"><span class="badge-reason ${reasonBadgeClass}" title="${reason}">${reasonInnerHtml}</span></td>
      <td class="history-col-action" style="text-align: center; white-space: nowrap;">
        <div style="display: inline-flex; gap: 6px;">
          <button type="button" class="btn-action-restore" onclick="restoreHistoryItem('${entry.id}')" title="Khôi phục dòng này trở lại bảng dữ liệu chính">
            ↩️ Khôi phục
          </button>
          <button type="button" class="btn-action-delete" onclick="removeHistoryItem('${entry.id}')" title="Xóa bỏ vĩnh viễn dòng này khỏi popup">
            🗑️ Xóa bỏ
          </button>
        </div>
      </td>
    </tr>
  `;
  }

  // Hàm render lát cắt trang hiện tại (kết hợp Virtual Scrolling dự phòng khi người dùng chọn 500 hoặc Tất cả)
  function renderHistoryVirtualSlice(force = false) {
    const tbody = document.getElementById('historyTableBody');
    const container = document.getElementById('historyTableContainer');
    if (!tbody || !container) return;

    const items = currentHistoryPageItems || [];
    const totalRows = items.length;
    const baseOffset = currentHistoryPageStartIndex || 0;

    if (totalRows === 0) {
      tbody.innerHTML = '';
      return;
    }

    // Nếu số lượng dòng trên trang hiện tại <= VIRTUAL_THRESHOLD (10, 25, 50, 100, 200): render trực tiếp 1 lần, KHÔNG vẽ lại khi cuộn!
    if (totalRows <= VIRTUAL_THRESHOLD) {
      if (!force && historyVirtualState.startIndex === 0 && historyVirtualState.endIndex === totalRows && historyVirtualState.baseOffset === baseOffset) {
        return;
      }
      historyVirtualState = { scrollTop: 0, startIndex: 0, endIndex: totalRows, baseOffset };
      tbody.innerHTML = items.map((entry, idx) => renderHistoryRowHtml(entry, baseOffset + idx)).join('');
      updateHistoryStickyUI();
      return;
    }

    // Cuộn ảo dự phòng khi chọn 500 hoặc Tất cả trên tập dữ liệu lớn
    const scrollTop = Math.max(0, container.scrollTop || 0);
    const clientHeight = container.clientHeight || 500;

    const rawStart = Math.floor(scrollTop / VIRTUAL_ROW_HEIGHT);
    const rawEnd = Math.ceil((scrollTop + clientHeight) / VIRTUAL_ROW_HEIGHT);

    const startIndex = Math.max(0, rawStart - VIRTUAL_BUFFER);
    const endIndex = Math.min(totalRows, rawEnd + VIRTUAL_BUFFER);

    if (!force && startIndex === historyVirtualState.startIndex && endIndex === historyVirtualState.endIndex && historyVirtualState.baseOffset === baseOffset) {
      return;
    }

    historyVirtualState.startIndex = startIndex;
    historyVirtualState.endIndex = endIndex;
    historyVirtualState.scrollTop = scrollTop;
    historyVirtualState.baseOffset = baseOffset;

    const topHeight = startIndex * VIRTUAL_ROW_HEIGHT;
    const bottomHeight = Math.max(0, (totalRows - endIndex) * VIRTUAL_ROW_HEIGHT);

    const topSpacer = topHeight > 0
      ? `<tr class="virtual-spacer" style="height: ${topHeight}px;"><td colspan="11" style="height: ${topHeight}px; padding: 0; border: none; background: transparent;"></td></tr>`
      : '';

    const visibleSlice = items.slice(startIndex, endIndex);
    const rowsHtml = visibleSlice.map((entry, idx) => renderHistoryRowHtml(entry, baseOffset + startIndex + idx)).join('');

    const bottomSpacer = bottomHeight > 0
      ? `<tr class="virtual-spacer" style="height: ${bottomHeight}px;"><td colspan="11" style="height: ${bottomHeight}px; padding: 0; border: none; background: transparent;"></td></tr>`
      : '';

    tbody.innerHTML = topSpacer + rowsHtml + bottomSpacer;
    updateHistoryStickyUI();
  }

  // Thiết lập lắng nghe cuộn trên container (chỉ 1 lần)
  const container = document.getElementById('historyTableContainer');
  if (container && !container._hasVirtualScrollListener) {
    container._hasVirtualScrollListener = true;
    let isScrollTicking = false;
    container.addEventListener('scroll', () => {
      const state = (typeof getHistoryTabState === 'function') ? getHistoryTabState(currentHistorySource) : null;
      if (state) {
        state.scrollTop = container.scrollTop;
        state.scrollLeft = container.scrollLeft;
      }
      if ((currentHistoryPageItems || []).length > VIRTUAL_THRESHOLD && !isScrollTicking) {
        requestAnimationFrame(() => {
          renderHistoryVirtualSlice();
          isScrollTicking = false;
        });
        isScrollTicking = true;
      }
    }, { passive: true });
  }

  // Render trang hiện tại
  renderHistoryVirtualSlice(true);

  // Đồng bộ trạng thái chọn hàng loạt & nút Xóa đã chọn (theo trang hiện tại)
  if (!historyBulkManager) initHistoryBulkManager();
  if (historyBulkManager) historyBulkManager.syncUI();
}

// ========================================================
// 4.5. ĐIỀU HƯỚNG PHÂN TRANG CHO POPUP LỊCH SỬ LỌC (GIỐNG BẢNG CHÍNH)
// ========================================================
function changeHistoryPage(delta) {
  const totalRows = (currentHistoryFilteredItems || []).length;
  if (totalRows === 0) return;
  const currentLimit = (historyPageSize === 'all' || historyPageSize >= 999999) ? (totalRows || 1) : historyPageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  historyCurrentPage += delta;
  if (historyCurrentPage < 1) historyCurrentPage = 1;
  if (historyCurrentPage > totalPages) historyCurrentPage = totalPages;
  renderFilterHistoryTable();
  const container = document.getElementById('historyTableContainer');
  if (container) container.scrollTop = 0;
}

function goToHistoryPage(targetPage) {
  const totalRows = (currentHistoryFilteredItems || []).length;
  if (totalRows === 0) return;
  const currentLimit = (historyPageSize === 'all' || historyPageSize >= 999999) ? (totalRows || 1) : historyPageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  let p = parseInt(targetPage, 10);
  if (isNaN(p)) {
    const input = document.getElementById('historyPageJumpInput');
    if (input) input.value = historyCurrentPage;
    return;
  }
  if (p < 1) p = 1;
  if (p > totalPages) p = totalPages;
  historyCurrentPage = p;
  renderFilterHistoryTable();
  const container = document.getElementById('historyTableContainer');
  if (container) container.scrollTop = 0;
}

function goToHistoryLastPage() {
  const totalRows = (currentHistoryFilteredItems || []).length;
  if (totalRows === 0) return;
  const currentLimit = (historyPageSize === 'all' || historyPageSize >= 999999) ? (totalRows || 1) : historyPageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  goToHistoryPage(totalPages);
}

function changeHistoryPageSize(val) {
  if (val === 'all') {
    historyPageSize = 999999;
  } else {
    historyPageSize = parseInt(val, 10) || 50;
  }
  try {
    localStorage.setItem('preferred_history_page_size', String(val));
  } catch (e) { }
  historyCurrentPage = 1;
  renderFilterHistoryTable();
  const container = document.getElementById('historyTableContainer');
  if (container) container.scrollTop = 0;
}

// ========================================================
// 5. KHÔI PHỤC TỪNG DÒNG (↩️ Khôi phục)
// ========================================================
function restoreHistoryItem(id) {
  // Trường hợp 1: Dòng đang bị ẩn bởi bộ lọc bảng (sourceType = 'table')
  if (id.startsWith('tbl_')) {
    const tableItems = getTableFilteredOutItems();
    const found = tableItems.find(t => t.id === id);
    if (found && found.item) {
      found.item._forceVisible = true;
      if (isHistoryModalOpen) {
        hasPendingMainTableUpdate = true;
        lastRenderedDropdownTab = null;
        renderFilterHistoryTable();
        updateFilterHistoryButtons();
      } else {
        applyFilters();
        lastRenderedDropdownTab = null;
        renderFilterHistoryTable();
        updateFilterHistoryButtons();
      }
      const name = found.item.cells ? found.item.cells[0] : 'nhà cung cấp';
      purgeInvalidIdsFromTabStates();
      showToast(`Đã khôi phục "${name}" hiển thị trên bảng!`, 'success');
    }
    return;
  }

  // Trường hợp 2: Dòng đã bị xóa từ Khối trùng lặp, Bộ lọc format hoặc Bộ lọc thông minh
  const idx = filterHistoryList.findIndex(h => h.id === id);
  if (idx !== -1) {
    const entry = filterHistoryList[idx];
    const restoredItem = entry.item;
    restoredItem._forceVisible = true;
    if (restoredItem._historyStt) delete restoredItem._historyStt;

    // Đưa lại vào hotelDataset và luôn bảo toàn thứ tự dòng gốc
    hotelDataset.push(restoredItem);
    hotelDataset.sort((a, b) => (a.originalStt || 0) - (b.originalStt || 0));
    filterHistoryList.splice(idx, 1);

    // Cập nhật lại các bộ lọc và hiển thị
    if (isHistoryModalOpen) {
      hasPendingMainTableUpdate = true;
      lastRenderedDropdownTab = null;
      renderFilterHistoryTable();
      updateFilterHistoryButtons();
      updateGeneralStats();
    } else {
      analyzeAndCheckDuplicates();
      evaluatePassiveProtectionOnDataset();
      evaluateSmartFiltersOnDataset();
      populateDropdownFilters();
      applyFilters();
      lastRenderedDropdownTab = null;
      renderFilterHistoryTable();
      updateFilterHistoryButtons();
    }

    const name = restoredItem.cells ? restoredItem.cells[0] : 'nhà cung cấp';
    purgeInvalidIdsFromTabStates();
    showToast(`Đã khôi phục thành công "${name}" trở lại bảng chính!`, 'success');
  }
}

// ========================================================
// 6. XÓA BỎ VĨNH VIỄN TỪNG DÒNG (🗑️ Xóa bỏ)
// ========================================================
function removeHistoryItem(id) {
  // Trường hợp 1: Dòng đang bị ẩn bởi bộ lọc bảng -> Xóa vĩnh viễn khỏi hotelDataset
  if (id.startsWith('tbl_')) {
    const tableItems = getTableFilteredOutItems();
    const found = tableItems.find(t => t.id === id);
    if (found && found.item) {
      const idx = hotelDataset.indexOf(found.item);
      if (idx !== -1) {
        hotelDataset.splice(idx, 1);
        if (isHistoryModalOpen) {
          hasPendingMainTableUpdate = true;
          updateGeneralStats();
          lastRenderedDropdownTab = null;
          renderFilterHistoryTable();
          updateFilterHistoryButtons();
        } else {
          applyFilters();
          updateGeneralStats();
          lastRenderedDropdownTab = null;
          renderFilterHistoryTable();
          updateFilterHistoryButtons();
        }
        purgeInvalidIdsFromTabStates();
        showToast('Đã xóa vĩnh viễn cơ sở này!', 'info');
      }
    }
    return;
  }

  // Trường hợp 2: Dòng nằm trong filterHistoryList -> Xóa khỏi lịch sử popup
  const idx = filterHistoryList.findIndex(h => h.id === id);
  if (idx !== -1) {
    filterHistoryList.splice(idx, 1);
    lastRenderedDropdownTab = null;
    renderFilterHistoryTable();
    updateFilterHistoryButtons();
    purgeInvalidIdsFromTabStates();
    showToast('Đã xóa bỏ dòng này khỏi danh sách lịch sử!', 'info');
  }
}

// ========================================================
// 7. KHÔI PHỤC TẤT CẢ (↩️ Khôi phục tất cả theo bộ lọc đang chọn)
// ========================================================
function restoreAllHistoryItems() {
  const targetList = (currentHistoryFilteredItems && currentHistoryFilteredItems.length > 0)
    ? currentHistoryFilteredItems
    : [];

  if (targetList.length === 0) {
    showToast('Không có dữ liệu nào phù hợp với bộ lọc để khôi phục!', 'info');
    return;
  }

  let restoredCount = 0;

  // Khôi phục các dòng từ filterHistoryList (dùng Set để đạt O(N) cực nhanh)
  const toRestoreFromHist = targetList.filter(t => !t.id.startsWith('tbl_'));
  const histRestoreSet = new Set();
  toRestoreFromHist.forEach(entry => {
    entry.item._forceVisible = true;
    if (entry.item && entry.item._historyStt) delete entry.item._historyStt;
    hotelDataset.push(entry.item);
    histRestoreSet.add(entry.id);
    restoredCount++;
  });
  if (histRestoreSet.size > 0) {
    filterHistoryList = filterHistoryList.filter(h => !histRestoreSet.has(h.id));
  }

  // Khôi phục các dòng đang bị ẩn trên bảng
  const toRestoreFromTable = targetList.filter(t => t.id.startsWith('tbl_'));
  toRestoreFromTable.forEach(entry => {
    if (entry.item) {
      entry.item._forceVisible = true;
      restoredCount++;
    }
  });

  // Bảo toàn thứ tự dòng gốc
  hotelDataset.sort((a, b) => (a.originalStt || 0) - (b.originalStt || 0));

  // Reset bộ lọc trong modal
  selectedHistoryReasons = null;
  selectedHistoryProvinces = null;
  selectedHistoryCategories = null;
  selectedHistoryTargets = null;
  lastRenderedDropdownTab = null;

  if (isHistoryModalOpen) {
    hasPendingMainTableUpdate = true;
    renderFilterHistoryTable();
    updateFilterHistoryButtons();
    updateGeneralStats();
  } else {
    analyzeAndCheckDuplicates();
    evaluatePassiveProtectionOnDataset();
    evaluateSmartFiltersOnDataset();
    populateDropdownFilters();
    applyFilters();
    renderFilterHistoryTable();
    updateFilterHistoryButtons();
  }

  purgeInvalidIdsFromTabStates();
  showToast(`Đã khôi phục thành công ${restoredCount} nhà cung cấp theo bộ lọc trở lại bảng chính!`, 'success');
}

// ========================================================
// 8. LOẠI BỎ TẤT CẢ (🗑️ Loại bỏ tất cả theo bộ lọc đang chọn)
// ========================================================
function clearAllHistoryItems() {
  const targetList = (currentHistoryFilteredItems && currentHistoryFilteredItems.length > 0)
    ? currentHistoryFilteredItems
    : [];

  if (targetList.length === 0) {
    showToast('Danh sách hiển thị hiện đang trống!', 'info');
    return;
  }

  const msg = `Bạn có chắc chắn muốn xóa vĩnh viễn toàn bộ ${targetList.length} dòng đang hiển thị theo bộ lọc này khỏi lịch sử?\n\n* Các dòng thuộc nguyên nhân khác đang ẩn sẽ được bảo tồn nguyên vẹn.`;
  if (!confirm(msg)) return;

  // Loại bỏ các dòng trong filterHistoryList (dùng Set O(N))
  const toRemoveFromHist = targetList.filter(t => !t.id.startsWith('tbl_'));
  const histRemoveSet = new Set(toRemoveFromHist.map(t => t.id));
  if (histRemoveSet.size > 0) {
    filterHistoryList = filterHistoryList.filter(h => !histRemoveSet.has(h.id));
  }

  // Loại bỏ các dòng đang bị ẩn trên bảng chính khỏi hotelDataset
  const toRemoveFromTable = targetList.filter(t => t.id.startsWith('tbl_'));
  const tableItemsToRemove = new Set();
  toRemoveFromTable.forEach(entry => {
    if (entry.item) tableItemsToRemove.add(entry.item);
  });
  if (tableItemsToRemove.size > 0) {
    hotelDataset = hotelDataset.filter(it => !tableItemsToRemove.has(it));
  }

  // Reset bộ lọc trong modal
  selectedHistoryReasons = null;
  selectedHistoryProvinces = null;
  selectedHistoryCategories = null;
  selectedHistoryTargets = null;
  lastRenderedDropdownTab = null;
  if (historyBulkManager) historyBulkManager.clearSelection();

  if (isHistoryModalOpen) {
    hasPendingMainTableUpdate = true;
    updateGeneralStats();
    renderFilterHistoryTable();
    updateFilterHistoryButtons();
  } else {
    updateGeneralStats();
    applyFilters();
    renderFilterHistoryTable();
    updateFilterHistoryButtons();
  }

  purgeInvalidIdsFromTabStates();
  showToast(`Đã loại bỏ vĩnh viễn ${targetList.length} dòng khỏi danh sách lịch sử!`, 'info');
}

// ========================================================
// 8.5. XÓA HÀNG LOẠT CÁC BẢN GHI ĐÃ CHỌN (BULK DELETE)
// ========================================================
function bulkDeleteHistoryItems(selectedIds) {
  if (!selectedIds || selectedIds.length === 0) return;
  const set = new Set(selectedIds);
  let histDeletedCount = 0;

  // 1. Xóa các dòng trong filterHistoryList (dùng Set O(N))
  const beforeLen = filterHistoryList.length;
  filterHistoryList = filterHistoryList.filter(h => !set.has(h.id));
  histDeletedCount += (beforeLen - filterHistoryList.length);

  // 2. Xóa các dòng đang bị ẩn trên bảng chính khỏi hotelDataset
  const tableItems = getTableFilteredOutItems();
  const itemsToRemoveDataset = new Set();
  tableItems.forEach(t => {
    if (set.has(t.id) && t.item) {
      itemsToRemoveDataset.add(t.item);
    }
  });

  if (itemsToRemoveDataset.size > 0) {
    hotelDataset = hotelDataset.filter(it => !itemsToRemoveDataset.has(it));
    histDeletedCount += itemsToRemoveDataset.size;
  }

  if (typeof lastRenderedDropdownTab !== 'undefined') {
    lastRenderedDropdownTab = null;
  }

  if (isHistoryModalOpen) {
    hasPendingMainTableUpdate = true;
    updateGeneralStats();
    renderFilterHistoryTable();
    updateFilterHistoryButtons();
  } else {
    applyFilters();
    updateGeneralStats();
    renderFilterHistoryTable();
    updateFilterHistoryButtons();
  }

  purgeInvalidIdsFromTabStates();
  showToast(`Đã xóa vĩnh viễn ${histDeletedCount} bản ghi đã chọn khỏi lịch sử!`, 'success');
}

// ========================================================
// 8.6. KHÔI PHỤC HÀNG LOẠT CÁC BẢN GHI ĐÃ CHỌN (BULK RESTORE)
// ========================================================
function bulkRestoreHistorySelected() {
  if (!historyBulkManager) return;
  const selectedIds = historyBulkManager.getSelectedIds();
  if (!selectedIds || selectedIds.length === 0) {
    showToast('Vui lòng chọn ít nhất một bản ghi để khôi phục!', 'info');
    return;
  }

  const set = new Set(selectedIds);
  let restoredCount = 0;

  // 1. Khôi phục các dòng từ filterHistoryList (dùng Set để đạt O(N))
  const toRestoreFromHist = filterHistoryList.filter(h => set.has(h.id));
  const histRestoreSet = new Set();
  toRestoreFromHist.forEach(entry => {
    entry.item._forceVisible = true;
    if (entry.item && entry.item._historyStt) delete entry.item._historyStt;
    hotelDataset.push(entry.item);
    histRestoreSet.add(entry.id);
    restoredCount++;
  });
  if (histRestoreSet.size > 0) {
    filterHistoryList = filterHistoryList.filter(h => !histRestoreSet.has(h.id));
  }

  // 2. Khôi phục các dòng đang bị ẩn trên bảng chính (sourceType = 'table')
  const tableItems = getTableFilteredOutItems();
  tableItems.forEach(t => {
    if (set.has(t.id) && t.item) {
      t.item._forceVisible = true;
      if (t.item._historyStt) delete t.item._historyStt;
      restoredCount++;
    }
  });

  if (restoredCount === 0) {
    showToast('Không tìm thấy bản ghi hợp lệ nào để khôi phục!', 'warning');
    return;
  }

  hotelDataset.sort((a, b) => (a.originalStt || 0) - (b.originalStt || 0));
  historyBulkManager.clearSelection();

  if (typeof lastRenderedDropdownTab !== 'undefined') {
    lastRenderedDropdownTab = null;
  }

  if (isHistoryModalOpen) {
    hasPendingMainTableUpdate = true;
    renderFilterHistoryTable();
    updateFilterHistoryButtons();
    updateGeneralStats();
  } else {
    analyzeAndCheckDuplicates();
    evaluatePassiveProtectionOnDataset();
    evaluateSmartFiltersOnDataset();
    populateDropdownFilters();
    applyFilters();
    renderFilterHistoryTable();
    updateFilterHistoryButtons();
  }

  purgeInvalidIdsFromTabStates();
  showToast(`Đã khôi phục thành công ${restoredCount} nhà cung cấp đã chọn trở lại bảng chính!`, 'success');
}

// Khởi tạo đối tượng Bulk Manager ngay khi tải mã nguồn
if (typeof window !== 'undefined') {
  initHistoryBulkManager();
}


// ========================================================
// KIỂM TRA VÀ GOM NHÓM TRÙNG LẶP DẤU GẠCH (-) TRONG LỊCH SỬ LỌC
// ========================================================
function runHistoryDashDuplicatesCheck() {
  const dashEntries = filterHistoryList.filter(entry => {
    return entry.reason && (entry.reason.includes('dấu -') || entry.reason.includes('dấu (-)') || entry.reason.includes('Tên chứa dấu (-)'));
  });

  if (dashEntries.length === 0) {
    showToast('Không có dữ liệu dấu (-) trong lịch sử để kiểm tra!', 'info');
    return;
  }

  // Dọn cờ cũ
  filterHistoryList.forEach(entry => {
    if (entry.item) {
      delete entry.item._isDashDup;
      delete entry.item._dashGroupNum;
      delete entry.item._dashBaseName;
      delete entry.item._dashRoomSuffix;
      delete entry.item._dashIsFirst;
    }
  });

  const groupMap = new Map();
  dashEntries.forEach(entry => {
    const rawName = String(entry.item.cells ? entry.item.cells[0] : (entry.item.hotelName || '')).trim();
    const parsed = (typeof parseDashHotelName === 'function') ? parseDashHotelName(rawName) : { baseName: rawName, roomSuffix: '', isSplit: false };
    entry.item._dashBaseName = parsed.baseName;
    entry.item._dashRoomSuffix = parsed.roomSuffix;
    entry.item._dashIsSplit = parsed.isSplit;

    const key = (typeof getNormalizedDashBaseKey === 'function') ? getNormalizedDashBaseKey(parsed.baseName) : parsed.baseName.toLowerCase();
    if (!key) return;

    if (!groupMap.has(key)) {
      groupMap.set(key, {
        baseName: parsed.baseName,
        entries: [],
        hasRoomCount: 0
      });
    }
    const grp = groupMap.get(key);
    grp.entries.push(entry);
    if (parsed.isSplit && parsed.roomSuffix) {
      grp.hasRoomCount++;
    }
  });

  let groupNum = 0;
  let totalDupCount = 0;
  historyDashDupsGroups = [];

  groupMap.forEach((grp) => {
    if (grp.entries.length >= 2 && grp.hasRoomCount >= 1) {
      groupNum++;
      grp.groupNum = groupNum;
      historyDashDupsGroups.push(grp);

      grp.entries.sort((a, b) => {
        if (!a.item._dashRoomSuffix && b.item._dashRoomSuffix) return -1;
        if (a.item._dashRoomSuffix && !b.item._dashRoomSuffix) return 1;
        return (a.item.originalStt || 0) - (b.item.originalStt || 0);
      });

      grp.entries.forEach((entry, idx) => {
        entry.item._isDashDup = true;
        entry.item._dashGroupNum = groupNum;
        entry.item._dashIsFirst = (idx === 0);
        totalDupCount++;
      });
    }
  });

  if (groupNum === 0) {
    showToast('Không phát hiện cơ sở nào trùng tên kèm hạng phòng trong nhóm dấu (-) ở lịch sử!', 'info');
    return;
  }

  historyDashDupsChecked = true;
  renderFilterHistoryTable();

  showToast(`⚡ Đã phát hiện ${groupNum} nhóm trùng lặp (${totalDupCount} cơ sở)! Đã sắp xếp và gom nhóm trong bảng lịch sử.`, 'success');
}

function restoreHistoryDashBeforeCheck() {
  historyDashDupsChecked = false;

  filterHistoryList.forEach(entry => {
    if (entry.item) {
      delete entry.item._isDashDup;
      delete entry.item._dashGroupNum;
      delete entry.item._dashBaseName;
      delete entry.item._dashRoomSuffix;
      delete entry.item._dashIsFirst;
    }
  });

  renderFilterHistoryTable();
  showToast('Đã khôi phục lại bảng nguyên nhân Dấu (-) về trạng thái ban đầu trước khi kiểm tra!', 'info');
}

// ========================================================
// CHỈNH SỬA HÀNG LOẠT TÊN CÓ DẤU GẠCH (-) TRONG LỊCH SỬ LỌC
// ========================================================
let isBatchEditDashActive = false;
let lastBatchEditDashKeywords = '';

function openHistoryBatchEditDashModal() {
  const modal = document.getElementById('historyBatchEditDashModal');
  if (!modal) return;
  modal.classList.add('open');
  const input = document.getElementById('historyBatchEditKeywordsInput');
  if (input) {
    if (!input.value.trim() && lastBatchEditDashKeywords) {
      input.value = lastBatchEditDashKeywords;
    }
    setTimeout(() => input.focus(), 100);
  }
}

function closeHistoryBatchEditDashModal() {
  const modal = document.getElementById('historyBatchEditDashModal');
  if (modal) modal.classList.remove('open');
}

function addBatchEditDashKeywordChip(kw) {
  const input = document.getElementById('historyBatchEditKeywordsInput');
  if (!input) return;
  const current = input.value.trim();
  const list = current ? current.split(/[\n\r,]+/).map(s => s.trim()).filter(Boolean) : [];
  if (!list.some(item => item.toLowerCase() === kw.toLowerCase())) {
    list.push(kw);
    input.value = list.join(', ');
  }
}

function applyHistoryBatchEditDashKeywords() {
  const input = document.getElementById('historyBatchEditKeywordsInput');
  const rawText = input ? input.value.trim() : '';
  if (!rawText) {
    showToast('Vui lòng nhập ít nhất một từ khóa để chỉnh sửa!', 'warning');
    return;
  }

  lastBatchEditDashKeywords = rawText;
  const keywords = rawText.split(/[\n\r,]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
  if (keywords.length === 0) {
    showToast('Vui lòng nhập từ khóa hợp lệ!', 'warning');
    return;
  }

  closeHistoryBatchEditDashModal();

  // Reset cờ cũ trước
  filterHistoryList.forEach(entry => {
    if (entry.item) {
      delete entry.item._batchEditCandidate;
      delete entry.item._batchEditNewName;
      delete entry.item._batchEditOriginalName;
      delete entry.item._batchEditRemovedParts;
    }
  });

  const candidates = [];
  const targetEntries = (currentHistoryFilteredItems && currentHistoryFilteredItems.length > 0) ? currentHistoryFilteredItems : filterHistoryList;

  targetEntries.forEach(entry => {
    const it = entry.item;
    if (!it) return;

    const currentName = String(it.cells ? it.cells[0] : (it.hotelName || '')).trim();
    if (!currentName) return;

    // Phân tách thành các cụm bởi dấu '-'
    const parts = currentName.split(/[-\u2010-\u2015\u2212]/).map(p => p.trim()).filter(Boolean);
    if (parts.length <= 1) return;

    const remainingParts = [];
    const removedParts = [];

    parts.forEach(part => {
      const pLower = part.toLowerCase();
      const matched = keywords.some(kw => pLower.includes(kw));
      if (matched) {
        removedParts.push(part);
      } else {
        remainingParts.push(part);
      }
    });

    // Chỉ xem là candidate nếu có ít nhất 1 cụm bị loại bỏ VÀ còn ít nhất 1 cụm giữ lại
    if (removedParts.length > 0 && remainingParts.length > 0) {
      const newName = remainingParts.join(' - ').trim();
      if (newName && newName !== currentName) {
        it._batchEditCandidate = true;
        it._batchEditNewName = newName;
        it._batchEditOriginalName = currentName;
        it._batchEditRemovedParts = removedParts;
        candidates.push(entry);
      }
    }
  });

  if (candidates.length === 0) {
    isBatchEditDashActive = false;
    renderFilterHistoryTable();
    updateConfirmBatchEditBtn();
    showToast('Không tìm thấy nhà cung cấp nào chứa các từ khóa trên!', 'info');
    return;
  }

  isBatchEditDashActive = true;

  // Tự động tích chọn tất cả các dòng candidate
  if (!historyBulkManager) initHistoryBulkManager();
  if (historyBulkManager) {
    historyBulkManager.clearSelection();
    candidates.forEach(entry => {
      historyBulkManager.selectedIds.add(String(entry.id));
    });
  }

  renderFilterHistoryTable();
  if (historyBulkManager) historyBulkManager.syncUI();
  updateConfirmBatchEditBtn();

  showToast(`Phát hiện ${candidates.length} nhà cung cấp có thể chỉnh sửa tên (đã tự động chọn)!`, 'info');
}

function updateConfirmBatchEditBtn() {
  const btn = document.getElementById('btnHistoryConfirmBatchEdit');
  if (!btn) return;

  if ((currentHistorySource !== 'format' && currentHistorySource !== 'all') || !isBatchEditDashActive) {
    btn.style.display = 'none';
    return;
  }

  let checkedCandidateCount = 0;
  if (historyBulkManager && currentHistoryFilteredItems) {
    currentHistoryFilteredItems.forEach(entry => {
      if (entry.item && entry.item._batchEditCandidate && historyBulkManager.isSelected(entry.id)) {
        checkedCandidateCount++;
      }
    });
  }

  btn.style.display = 'inline-flex';
  btn.innerHTML = `✏️ Xác nhận chỉnh sửa (${checkedCandidateCount})`;
  btn.disabled = (checkedCandidateCount === 0);
  btn.style.opacity = (checkedCandidateCount === 0) ? '0.6' : '1';
  btn.style.cursor = (checkedCandidateCount === 0) ? 'not-allowed' : 'pointer';
}

function confirmHistoryBatchEditDash() {
  if (!isBatchEditDashActive) return;

  const toEdit = [];
  if (currentHistoryFilteredItems && historyBulkManager) {
    currentHistoryFilteredItems.forEach(entry => {
      const it = entry.item;
      if (it && it._batchEditCandidate && historyBulkManager.isSelected(entry.id)) {
        toEdit.push(entry);
      }
    });
  }

  if (toEdit.length === 0) {
    showToast('Chưa có nhà cung cấp nào được chọn để chỉnh sửa!', 'warning');
    return;
  }

  // Thực hiện đổi tên trực tiếp trên thời gian thực
  toEdit.forEach(entry => {
    const it = entry.item;
    const newName = it._batchEditNewName;
    if (newName) {
      if (it.cells) {
        it.cells[0] = newName;
      }
      it.hotelName = newName;
    }
  });

  const editedCount = toEdit.length;

  // Dọn dẹp trạng thái chỉnh sửa
  cancelBatchEditDashState();

  if (historyBulkManager) {
    historyBulkManager.clearSelection();
  }

  renderFilterHistoryTable();
  showToast(`Đã chỉnh sửa thành công tên cho ${editedCount} nhà cung cấp!`, 'success');
}

function cancelBatchEditDashState() {
  isBatchEditDashActive = false;
  filterHistoryList.forEach(entry => {
    if (entry.item) {
      delete entry.item._batchEditCandidate;
      delete entry.item._batchEditNewName;
      delete entry.item._batchEditOriginalName;
      delete entry.item._batchEditRemovedParts;
    }
  });
  const tableItems = (typeof getTableFilteredOutItems === 'function') ? getTableFilteredOutItems() : [];
  tableItems.forEach(entry => {
    if (entry.item) {
      delete entry.item._batchEditCandidate;
      delete entry.item._batchEditNewName;
      delete entry.item._batchEditOriginalName;
      delete entry.item._batchEditRemovedParts;
    }
  });
  updateConfirmBatchEditBtn();
}


// ========================================================
// SAO CHÉP DỮ LIỆU BẢNG LỊCH SỬ LỌC
// - Copy thường: 30 cột (Nhà hàng: 28 cột chuẩn + Nhận HĐ báo giá + Nguyên nhân) / 28 cột (Khách sạn: 26 + 2)
//   Quy chuẩn cột Nhà hàng: 0..23 -> 24: Address -> 25: Phường xã -> 26: Tỉnh thành -> 27: Url -> 28: Nhận HĐ báo giá -> 29: Nguyên nhân
// - Copy chủ động: Copy đúng các cột đã chọn trong Hiển thị chủ động (bao gồm 2 cột Lịch sử lọc)
//   + nếu bật Hiển thị dữ liệu mục tiêu thì tự động lọc các dòng theo cột mục tiêu đã chọn
// ========================================================

function getHistoryEntryCellValue(entry, colId, isRes) {
  const it = entry.item || entry || {};
  const cells = (it && Array.isArray(it.cells)) ? it.cells : (it.cells || entry.cells || entry.row || []);
  const mainColCount = isRes ? 28 : 26;
  const activeSchema = isRes ? SCHEMA_28_RESTAURANT : SCHEMA_26;

  // 2 cột nhóm Lịch sử lọc
  if (colId === mainColCount) {
    return String(getHistoryItemQuoteSource(entry) || '').replace(/\t/g, ' ').replace(/\r?\n/g, ' ').trim();
  }
  if (colId === mainColCount + 1) {
    return String(entry.reason || '').replace(/\t/g, ' ').replace(/\r?\n/g, ' ').trim();
  }

  let val = cells[colId];
  if (val === undefined || val === null) {
    if (colId === 0) val = it.hotelName || entry.hotelName || '';
    else if (colId === 1) val = it.email || entry.email || '';
    else if (colId === 2) val = it.phone || entry.phone || '';
    else if (colId === 3) val = it.category || entry.category || '';
    else if (colId === 24) val = it.address || entry.address || '';
    else if (isRes && colId === 25) val = it.ward || entry.ward || '';
    else if (isRes && colId === 26) val = it.province || entry.province || '';
    else if (isRes && colId === 27) val = it.url || it.link || it.maps || entry.url || '';
    else if (!isRes && colId === 25) val = it.url || it.link || it.maps || entry.url || '';
    else val = '';
  }

  const colDef = (activeSchema && activeSchema[colId]) ? activeSchema[colId] : null;
  if (colDef && colDef.type === 'date' && typeof normalizeDateString === 'function') {
    val = normalizeDateString(val);
  } else if (colId === 2) {
    val = (typeof formatPhoneNumber === 'function') ? formatPhoneNumber(val) : String(val);
  } else {
    val = String(val);
  }

  return val.replace(/\t/g, ' ').replace(/\r?\n/g, ' ').trim();
}

function copyHistoryDataUsingTextarea(text, count, colDesc = '30 cột') {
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

function copyHistoryTableData(requestedMode = null) {
  if (typeof commitActiveInlineEditor === 'function') commitActiveInlineEditor();

  const items = (currentHistoryFilteredItems && currentHistoryFilteredItems.length > 0) ? currentHistoryFilteredItems : [];
  if (items.length === 0) {
    showToast('Không có dữ liệu trong bảng lịch sử để sao chép!', 'warning');
    return;
  }

  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const fullColCount = isRes ? 30 : 28;
  const activeCopyOk = (typeof isActiveCopyAvailable === 'function') ? isActiveCopyAvailable() : false;

  let effectiveMode = requestedMode || (typeof historyCopyMode !== 'undefined' ? historyCopyMode : 'normal');
  if (effectiveMode === 'active' && !activeCopyOk) {
    if (requestedMode === 'active') {
      showToast(`Copy chủ động chỉ hoạt động khi có cột đang ẩn trong Hiển thị chủ động (hiện đang chọn đủ ${fullColCount}/${fullColCount} cột)!`, 'warning');
      return;
    }
    effectiveMode = 'normal';
  }

  let itemsToCopy = items;
  let colIdsToCopy = Array.from({ length: fullColCount }, (_, i) => i);
  let targetAppliedCount = 0;

  if (effectiveMode === 'active') {
    colIdsToCopy = (typeof getHistoryActiveCopyColIds === 'function')
      ? getHistoryActiveCopyColIds()
      : Array.from({ length: fullColCount }, (_, i) => i);

    // Nếu đang bật "Hiển thị dữ liệu mục tiêu" ở ngoài, lọc dữ liệu Lịch sử lọc theo các cột mục tiêu đã chọn
    if (typeof isTargetDataFilterEnabled !== 'undefined' && isTargetDataFilterEnabled && typeof activeTargetColIds !== 'undefined' && activeTargetColIds && activeTargetColIds.size > 0) {
      const validTargets = Array.from(activeTargetColIds).filter(colId => colIdsToCopy.includes(colId));
      if (validTargets.length > 0) {
        targetAppliedCount = validTargets.length;
        itemsToCopy = items.filter(entry => {
          for (const colId of validTargets) {
            const val = getHistoryEntryCellValue(entry, colId, isRes);
            if (val !== '' && val !== '-' && val !== '—' && val !== '(trống)') {
              return true;
            }
          }
          return false;
        });

        if (itemsToCopy.length === 0) {
          showToast('Không có dòng dữ liệu nào trong Lịch sử lọc khớp với bộ lọc Dữ liệu mục tiêu để Copy chủ động!', 'warning');
          return;
        }
      }
    }
  }

  const modeDesc = (effectiveMode === 'active')
    ? `Copy chủ động: ${colIdsToCopy.length} cột${targetAppliedCount > 0 ? ` | theo ${targetAppliedCount} cột mục tiêu` : ''}`
    : `Copy thường: ${colIdsToCopy.length} cột`;

  showToast(`Đang sao chép ${itemsToCopy.length} hàng dữ liệu (${modeDesc}) vào Clipboard...`, 'info');

  const rows = [];
  for (let i = 0; i < itemsToCopy.length; i++) {
    const entry = itemsToCopy[i];
    const rowValues = [];
    for (let k = 0; k < colIdsToCopy.length; k++) {
      rowValues.push(getHistoryEntryCellValue(entry, colIdsToCopy[k], isRes));
    }
    rows.push(rowValues.join('\t'));
  }

  const tsvText = rows.join('\r\n');

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(tsvText).then(() => {
      showToast(`Đã sao chép thành công ${itemsToCopy.length} hàng dữ liệu (${modeDesc}) vào Clipboard!`, 'success');
    }).catch(() => {
      copyHistoryDataUsingTextarea(tsvText, itemsToCopy.length, modeDesc);
    });
  } else {
    copyHistoryDataUsingTextarea(tsvText, itemsToCopy.length, modeDesc);
  }
}

// ========================================================
// NẠP DỮ LIỆU VÀO LỊCH SỬ LỌC TỪ FILE EXCEL (.XLSX, .XLS) HOẶC JSON (.JSON)
// ========================================================
function classifyHistorySourceType(reason) {
  if (!reason) return 'format';
  const r = String(reason).trim().toLowerCase();

  // 1. Bộ lọc format
  if (r.includes('dấu -') || r.includes('dấu (-)') || r.includes('sai loại hình') || r.includes('format')) {
    return 'format';
  }

  // 2. Bị ẩn do lọc bảng
  if (r.includes('khác tỉnh') || r.includes('tỉnh khác') || r.includes('tỉnh thành') || r.includes('lọc bảng')) {
    return 'table';
  }

  // 3. Trùng lặp
  if (r.includes('trùng')) {
    return 'dup';
  }

  // 4. Bộ lọc thông minh
  if (r.includes('khớp từ khóa') || r.includes('từ khóa') || r.includes('thông minh')) {
    return 'smart';
  }

  return 'format';
}

function findKeyInHistoryObject(obj, colName, colKey) {
  const norm = str => String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const targetName = norm(colName);
  const targetKey = norm(colKey);
  for (const k of Object.keys(obj)) {
    const kNorm = norm(k);
    if (kNorm === targetName || kNorm === targetKey) return obj[k];
  }
  return '';
}

async function handleHistoryFileImport(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const fileName = file.name || '';
  const ext = fileName.slice(fileName.lastIndexOf('.')).toLowerCase();
  const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const mainColCount = isRes ? 28 : 26;
  const activeSchema = isRes ? SCHEMA_28_RESTAURANT : SCHEMA_26;
  const urlIdx = isRes ? 27 : 25;

  try {
    showToast(`Đang nạp dữ liệu từ tệp "${fileName}"...`, 'info');

    let importedRows = []; // Mỗi phần tử: { cells: Array(mainColCount), reason: string }

    if (ext === '.json') {
      const text = await file.text();
      const jsonData = JSON.parse(text);
      if (!Array.isArray(jsonData)) {
        showToast('Tệp JSON không hợp lệ! Dữ liệu phải là một mảng danh sách.', 'error');
        event.target.value = '';
        return;
      }

      jsonData.forEach(obj => {
        if (!obj || typeof obj !== 'object') return;
        const cells = new Array(mainColCount).fill('');

        if (Array.isArray(obj.cells)) {
          for (let c = 0; c < mainColCount; c++) {
            cells[c] = obj.cells[c] !== undefined && obj.cells[c] !== null ? String(obj.cells[c]).trim() : '';
          }
        } else {
          activeSchema.forEach(col => {
            const val = findKeyInHistoryObject(obj, col.name, col.key);
            cells[col.id] = val !== undefined && val !== null ? String(val).trim() : '';
          });
        }

        if (typeof formatPhoneNumber === 'function') {
          cells[2] = formatPhoneNumber(cells[2]);
        }

        const reasonVal = obj['Nguyên nhân'] || obj['nguyên nhân'] || obj.reason || obj.Reason || obj['Lý do'] || obj['ly_do'] || '';
        importedRows.push({ cells, reason: String(reasonVal).trim() });
      });

    } else if (ext === '.xlsx' || ext === '.xls') {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

      if (!rows || rows.length === 0) {
        showToast('Tệp Excel không có dữ liệu!', 'warning');
        event.target.value = '';
        return;
      }

      let headerIdx = -1;
      for (let i = 0; i < Math.min(rows.length, 10); i++) {
        const rowStr = (rows[i] || []).join(' ').toLowerCase();
        if (rowStr.includes('khách sạn') || rowStr.includes('nhà hàng') || rowStr.includes('hotel') || rowStr.includes('restaurant') || rowStr.includes('phone') || rowStr.includes('categoryname') || rowStr.includes('nguyên nhân') || rowStr.includes('reason')) {
          headerIdx = i;
          break;
        }
      }

      let dataRows = [];
      let colMap = {};
      let reasonColIdx = -1;

      if (headerIdx !== -1) {
        const headerRow = rows[headerIdx] || [];
        colMap = (typeof mapHeadersTo26 === 'function') ? mapHeadersTo26(headerRow) : {};
        headerRow.forEach((h, cIdx) => {
          const hClean = String(h || '').trim().toLowerCase();
          if (hClean.includes('nguyên nhân') || hClean.includes('reason') || hClean.includes('lý do')) {
            reasonColIdx = cIdx;
          }
        });
        if (reasonColIdx === -1) {
          if (headerRow.length >= mainColCount + 2) {
            reasonColIdx = mainColCount + 1;
          } else if (headerRow.length >= mainColCount + 1) {
            reasonColIdx = mainColCount;
          }
        }
        dataRows = rows.slice(headerIdx + 1);
      } else {
        dataRows = rows;
        for (let c = 0; c < mainColCount; c++) colMap[c] = c;
        reasonColIdx = mainColCount + 1;
      }

      dataRows.forEach(row => {
        if (!row || row.every(c => String(c).trim() === '')) return;
        const cells = new Array(mainColCount).fill('');
        for (let colId = 0; colId < mainColCount; colId++) {
          const srcIdx = colMap[colId];
          let val = (srcIdx !== undefined && srcIdx < row.length) ? row[srcIdx] : '';
          const colDef = activeSchema[colId];
          if (colDef.type === 'phone' && typeof formatPhoneNumber === 'function') {
            val = formatPhoneNumber(val);
          } else if (colDef.type === 'date' && typeof normalizeDateString === 'function') {
            val = normalizeDateString(val);
          } else if (colDef.type === 'ai-r' && typeof normalizeAiReadValue === 'function') {
            val = normalizeAiReadValue(val);
          } else {
            val = String(val || '').trim();
          }
          cells[colId] = val;
        }

        if (isRes) {
          if (!cells[27] && cells[25] && (cells[25].startsWith('http') || cells[25].includes('google.com/maps') || cells[25].includes('maps/place') || cells[25].includes('goo.gl'))) {
            cells[27] = cells[25];
            cells[25] = '';
          }
          const rawAddr = cells[24] || '';
          if (rawAddr && typeof extractWardAndProvinceFromAddress === 'function') {
            const ext = extractWardAndProvinceFromAddress(rawAddr);
            if (!cells[25] || cells[25].startsWith('http') || cells[25].includes('google.com/maps')) {
              cells[25] = ext.ward || '';
            }
            if (!cells[26]) {
              cells[26] = ext.province || '';
            }
          } else {
            cells[25] = '';
            cells[26] = '';
          }
        }

        let reasonVal = '';
        if (reasonColIdx !== -1 && reasonColIdx < row.length) {
          reasonVal = String(row[reasonColIdx] || '').trim();
        } else if (row.length >= mainColCount + 2) {
          reasonVal = String(row[mainColCount + 1] || '').trim();
        } else if (row.length >= mainColCount + 1) {
          reasonVal = String(row[mainColCount] || '').trim();
        }

        importedRows.push({ cells, reason: reasonVal });
      });

    } else {
      showToast('Định dạng tệp không được hỗ trợ! Vui lòng chọn tệp Excel (.xlsx, .xls) hoặc JSON (.json).', 'error');
      event.target.value = '';
      return;
    }

    if (importedRows.length === 0) {
      showToast('Không tìm thấy bản ghi dữ liệu nào trong tệp!', 'warning');
      event.target.value = '';
      return;
    }

    let counter = Date.now();
    let importedCount = 0;

    importedRows.forEach(row => {
      const sourceType = classifyHistorySourceType(row.reason);
      const entryId = 'hist_imp_' + (counter++);
      const itemObj = {
        id: counter,
        originalStt: counter,
        cells: row.cells,
        hotelName: row.cells[0],
        email: row.cells[1],
        phone: row.cells[2],
        category: row.cells[3],
        address: row.cells[24],
        url: row.cells[urlIdx]
      };
      if (isRes) {
        itemObj.ward = row.cells[25];
        itemObj.province = row.cells[26];
      }

      filterHistoryList.push({
        id: entryId,
        item: itemObj,
        reason: row.reason || '',
        sourceType: sourceType,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      });

      importedCount++;
    });

    // Cập nhật giao diện toàn diện
    lastRenderedDropdownTab = null;
    selectedHistoryReasons = null;
    updateGeneralStats();
    updateFilterHistoryButtons();
    renderFilterHistoryTable();

    showToast(`Đã nạp thành công ${importedCount} dữ liệu vào Lịch sử lọc và phân loại theo tab!`, 'success');

  } catch (err) {
    showToast('Lỗi khi nạp dữ liệu: ' + (err.message || err), 'error');
  } finally {
    event.target.value = '';
  }
}

// Khởi tạo tùy chỉnh độ rộng cột khi DOM sẵn sàng
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initHistoryColumnResize();
    });
  } else {
    initHistoryColumnResize();
  }
}
