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

// INDEXED DB STATE
let dbInstance = null;

// MULTI FILE MERGE STATE
let mergeFilesArray = [];
