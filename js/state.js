/**
 * APPLICATION STATE
 * Quản lý trạng thái dữ liệu toàn cục
 */

let hotelDataset = [];
let displayedDataset = [];
let currentFileName = '';
let currentFilter = 'all';
let searchQuery = '';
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

// PROTECTED RECORDS PINNING STATE (Mặc định BẬT: Ghim các dòng bảo vệ luôn hiển thị trên bảng)
let isProtectedPinned = true;
try {
  const savedPin = localStorage.getItem('protect_pin_mode');
  if (savedPin !== null) {
    isProtectedPinned = savedPin === 'true';
  }
} catch (e) {}

