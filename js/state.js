/**
 * APPLICATION STATE
 * Quản lý trạng thái dữ liệu toàn cục
 */

let hotelDataset = [];
let displayedDataset = [];
let currentFileName = '';
let currentFilter = 'all';
let searchQuery = '';
let currentMainSearchColumn = 'all';
let filterStaffVal = '';
let filterCategoryVal = '';
let selectedProvinces = new Set();
let currentPage = 1;
let isStickyEnabled = true;

// SMART FILTER STATE
let smartFilterMode = 'exclude'; // 'exclude' or 'keep_only'
let smartTitleKeywords = [];
let smartCategoryKeywords = [];
let smartProtectKeywords = [];

// DUPLICATE MANAGER STATE
let originalDatasetSnapshot = null;
let originalDbSnapshot = null;
let dupCheckPerformed = false;
let dupCheckMode = 'file'; // 'file' or 'db'
let dupStats = { total: 0, name: 0, phone: 0, email: 0, mode: 'file' };

// FILTER HISTORY STATE
let filterHistoryList = [];
let isHistoryStickyEnabled = true;
try {
  const savedHistorySticky = localStorage.getItem('history_sticky_name');
  if (savedHistorySticky !== null) {
    isHistoryStickyEnabled = savedHistorySticky === 'true';
  }
} catch (e) { }

// INDEXED DB STATE
let dbInstance = null;

// MULTI FILE MERGE STATE
let mergeFilesArray = [];

// FORMAT FILTER STATE (BỘ LỌC FORMAT - KIỂM TRA TÊN CHUẨN)
const DEFAULT_FORMAT_KEYWORDS = [
  'hotel', 'khách sạn', 'khach san', 'resort', 'homestay', 'villa', 
  'hostel', 'motel', 'nhà nghỉ', 'nha nghi', 'căn hộ', 'can ho', 
  'apartment', 'lodge', 'retreat', 'boutique', 'suite'
];
let formatKeywords = [...DEFAULT_FORMAT_KEYWORDS];
try {
  const savedFmtKw = localStorage.getItem('format_valid_keywords');
  if (savedFmtKw) {
    const parsed = JSON.parse(savedFmtKw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      formatKeywords = parsed;
    }
  }
} catch (e) {}

let formatCheckPerformed = false;
let formatWarnedCount = 0;
let formatTotalChecked = 0;
let isFormatDashEnabled = true;
try {
  const savedDashOpt = localStorage.getItem('format_check_dash_enabled');
  if (savedDashOpt !== null) {
    isFormatDashEnabled = savedDashOpt === 'true';
  }
} catch (e) {}

// QUẢN LÝ ĐỘ ƯU TIÊN VÀ NHƯỜNG CHỖ CẢNH BÁO TRÊN BẢNG ('none' | 'dup' | 'smart' | 'format')
let activeWarningType = 'none';



// FORMAT REASON FILTER & DASH DUPLICATE CHECK STATE
let formatActiveReasonFilter = null; // null | 'dash' | 'type'
let dashDupsChecked = false;
let dashDupsGroups = [];
let historyDashDupsChecked = false;
let historyDashDupsGroups = [];

// ========================================================
// ACTIVE DISPLAY COLUMNS STATE (HIỂN THỊ CHỦ ĐỘNG TRÊN BẢNG CHÍNH)
// Mặc định hiển thị đầy đủ 26 cột (0 đến 25)
// ========================================================
const DEFAULT_ACTIVE_DISPLAY_COL_IDS = Array.from({ length: 26 }, (_, i) => i);
let activeDisplayColIds = new Set(DEFAULT_ACTIVE_DISPLAY_COL_IDS);
try {
  const savedDisplayCols = localStorage.getItem('active_display_col_ids');
  if (savedDisplayCols) {
    const parsed = JSON.parse(savedDisplayCols);
    if (Array.isArray(parsed) && parsed.length > 0) {
      activeDisplayColIds = new Set(parsed);
      // Cột 0 (Tên khách sạn) là cột định danh & ghim cố định nên luôn luôn được hiển thị
      activeDisplayColIds.add(0);
    }
  }
} catch (e) {}

// TARGET DATA FILTER STATE (HIỂN THỊ DỮ LIỆU MỤC TIÊU)
let isTargetDataFilterEnabled = false;
try {
  const savedTargetToggle = localStorage.getItem('is_target_data_filter_enabled');
  if (savedTargetToggle !== null) {
    isTargetDataFilterEnabled = savedTargetToggle === 'true';
  }
} catch (e) {}

let activeTargetColIds = new Set();
try {
  const savedTargetCols = localStorage.getItem('active_target_col_ids');
  if (savedTargetCols) {
    const parsed = JSON.parse(savedTargetCols);
    if (Array.isArray(parsed)) {
      activeTargetColIds = new Set(parsed);
    }
  }
} catch (e) {}

// ========================================================
// WORKSPACE MANAGEMENT (ĐA KHÔNG GIAN LÀM VIỆC: KHÁCH SẠN & NHÀ HÀNG)
// ========================================================
const DEFAULT_ACTIVE_DISPLAY_COL_IDS_RESTAURANT = Array.from({ length: 28 }, (_, i) => i);

// ĐỘ RỘNG CỘT TÊN NHÀ HÀNG (CỘT 0) - CHỈ ÁP DỤNG TAB NHÀ HÀNG
let restaurantCol0Width = 320;
try {
  const savedResCol0Width = localStorage.getItem('res_col0_width');
  if (savedResCol0Width) {
    const parsed = parseInt(savedResCol0Width, 10);
    if (!isNaN(parsed) && parsed >= 180 && parsed <= 1200) {
      restaurantCol0Width = parsed;
    }
  }
} catch (e) {}

function createDefaultWorkspaceState(type = 'hotel') {
  const isRes = (type === 'restaurant');
  const defaultDisplayCols = isRes ? DEFAULT_ACTIVE_DISPLAY_COL_IDS_RESTAURANT : DEFAULT_ACTIVE_DISPLAY_COL_IDS;

  return {
    type: type,
    dataset: [],
    displayedDataset: [],
    currentFileName: '',
    originalDatasetSnapshot: null,
    originalDbSnapshot: null,

    // Passive Filter & Column Resize (Tab Nhà hàng)
    restaurantCol0Width: isRes ? restaurantCol0Width : 250,
    isPassiveFilterRun: false,

    // Filters
    currentFilter: 'all',
    searchQuery: '',
    currentMainSearchColumn: 'all',
    filterStaffVal: '',
    filterCategoryVal: '',
    selectedProvinces: new Set(),
    currentPage: 1,
    isStickyEnabled: true,

    // Smart Filter & Warnings
    smartFilterMode: 'exclude',
    smartTitleKeywords: [],
    smartCategoryKeywords: [],
    smartProtectKeywords: [],
    activeWarningType: 'none',
    formatCheckPerformed: false,
    formatWarnedCount: 0,
    formatTotalChecked: 0,
    formatActiveReasonFilter: null,
    dashDupsChecked: false,
    dashDupsGroups: [],

    // Duplicate Check
    dupCheckPerformed: false,
    dupCheckMode: 'file',
    dupStats: { total: 0, name: 0, phone: 0, email: 0, mode: 'file' },

    // History
    filterHistoryList: [],
    historyDashDupsChecked: false,
    historyDashDupsGroups: [],
    historyTabStates: null,
    historyTabMaxStt: { all: 0, dup: 0, smart: 0, format: 0, table: 0 },

    // Active Display & Target Data
    activeDisplayColIds: new Set(defaultDisplayCols),
    isTargetDataFilterEnabled: false,
    activeTargetColIds: new Set(),

    // Selections & Sub-tab scroll
    selectedIds: new Set(),
    mainTableTabStates: null,
    scrollTop: 0,
    scrollLeft: 0
  };
}

let currentWorkspace = 'hotel'; // 'hotel' | 'restaurant'
const workspaces = {
  hotel: createDefaultWorkspaceState('hotel'),
  restaurant: createDefaultWorkspaceState('restaurant')
};

