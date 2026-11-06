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
let currentHistoryFilteredItems = []; // Lưu danh sách các dòng đang hiển thị thực tế sau khi lọc
let lastRenderedDropdownTab = null;
let lastRenderedDropdownKeys = '';
let lastRenderedTotalProvinces = -1;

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
    getVisibleIds: () => (currentHistoryFilteredItems || []).map(entry => entry.id),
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
  'Trùng lặp': { label: 'Trùng lặp khác', icon: '📑' },
  'Khác tỉnh thành': { label: 'Khác tỉnh thành', icon: '📍' },
  'Từ khóa Smart Filter': { label: 'Từ khóa (Smart Filter)', icon: '🔍' },
  'Tên chứa dấu (-)': { label: 'Tên chứa dấu (-) (Bộ lọc Format)', icon: '➖' },
  'Sai loại hình': { label: 'Sai loại hình (Bộ lọc Format)', icon: '🏷️' },
  'Khác phân loại': { label: 'Khác phân loại', icon: '📂' },
  'Khác NV gọi': { label: 'Khác NV gọi', icon: '👤' },
  'Không khớp tab': { label: 'Không khớp tab', icon: '📑' },
  'Không khớp tìm kiếm': { label: 'Không khớp tìm kiếm', icon: '🔎' },
  'Ẩn bởi bộ lọc': { label: 'Ẩn bởi bộ lọc', icon: '⚡' },
  'Xóa thủ công tại bảng': { label: 'Xóa chủ động / tại bảng', icon: '🗑️' },
  'Khác': { label: 'Nguyên nhân khác', icon: '⚙️' }
};

function getHistoryReasonKey(reason) {
  const r = String(reason || '').trim();
  if (r.includes('Trùng tên')) return 'Trùng tên';
  if (r.includes('Trùng SĐT')) return 'Trùng SĐT';
  if (r.includes('Trùng Email')) return 'Trùng Email';
  if (r.includes('Trùng lặp')) return 'Trùng lặp';
  if (r.includes('tỉnh thành')) return 'Khác tỉnh thành';
  if (r.includes('từ khóa') || r.includes('cảnh báo')) return 'Từ khóa Smart Filter';
  if (r.includes('dấu -') || r.includes('dấu (-)') || r.includes('Chứa dấu -') || r.includes('chứa dấu -') || r.includes('Tên chứa dấu (-)')) return 'Tên chứa dấu (-)';
  if (r.includes('Sai loại hình') || r.includes('sai loại hình')) return 'Sai loại hình';
  if (r.includes('phân loại')) return 'Khác phân loại';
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
    if (selectedProvinces && selectedProvinces.size > 0 && (typeof isAddressMatchingProvince === 'function')) {
      const address = String((item.cells && item.cells[24]) || item.address || '').trim();
      const matchesAnyProvince = Array.from(selectedProvinces).some(p => isAddressMatchingProvince(address, p));
      if (!matchesAnyProvince) {
        const extracted = (typeof extractProvinceFromAddress === 'function') ? extractProvinceFromAddress(address) : '';
        reason = extracted ? `Khác tỉnh thành (${extracted})` : 'Khác tỉnh thành';
      }
    } else if (filterCategoryVal && item.cells && item.cells[3] !== filterCategoryVal) {
      reason = `Khác phân loại (${filterCategoryVal})`;
    } else if (filterStaffVal && item.cells && item.cells[6] !== filterStaffVal) {
      reason = `Khác NV gọi (${filterStaffVal})`;
    } else if (searchQuery) {
      reason = 'Không khớp từ khóa tìm kiếm';
    }

    return {
      id: 'tbl_' + (item.originalStt || Math.random().toString(36).substr(2, 7)),
      item: item,
      sourceType: 'table',
      reason: reason,
      isTableHidden: true,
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

  // Khối quản lý trùng lặp: Chỉ tương tác sau khi việc chủ động xóa dữ liệu được thực hiện
  const hasDupHistory = filterHistoryList.some(h => h.sourceType === 'dup');
  if (btnDup) {
    btnDup.disabled = !hasDupHistory;
    btnDup.style.opacity = hasDupHistory ? '1' : '0.45';
    btnDup.style.cursor = hasDupHistory ? 'pointer' : 'not-allowed';
    btnDup.title = hasDupHistory
      ? `Xem lịch sử các dòng đã xóa từ Khối trùng lặp (${filterHistoryList.filter(h => h.sourceType === 'dup').length} dòng)`
      : 'Chưa có dữ liệu bị xóa từ Khối trùng lặp';
  }

  // Bộ lọc thông minh: Chỉ tương tác sau khi việc chủ động xóa dữ liệu được thực hiện
  const hasSmartHistory = filterHistoryList.some(h => h.sourceType === 'smart');
  if (btnSmart) {
    btnSmart.disabled = !hasSmartHistory;
    btnSmart.style.opacity = hasSmartHistory ? '1' : '0.45';
    btnSmart.style.cursor = hasSmartHistory ? 'pointer' : 'not-allowed';
    btnSmart.title = hasSmartHistory
      ? `Xem lịch sử các dòng đã xóa từ Bộ lọc thông minh (${filterHistoryList.filter(h => h.sourceType === 'smart').length} dòng)`
      : 'Chưa có dữ liệu bị xóa từ Bộ lọc thông minh';
  }

  // Khối bộ lọc format: Chỉ tương tác sau khi việc chủ động xóa dữ liệu được thực hiện
  const btnFormat = document.getElementById('btnHistoryFormat');
  const hasFormatHistory = filterHistoryList.some(h => h.sourceType === 'format');
  if (btnFormat) {
    btnFormat.disabled = !hasFormatHistory;
    btnFormat.style.opacity = hasFormatHistory ? '1' : '0.45';
    btnFormat.style.cursor = hasFormatHistory ? 'pointer' : 'not-allowed';
    btnFormat.title = hasFormatHistory
      ? `Xem lịch sử các dòng đã xóa từ Bộ lọc format (${filterHistoryList.filter(h => h.sourceType === 'format').length} dòng)`
      : 'Chưa có dữ liệu bị xóa từ Bộ lọc format';
  }

  // Khối tương tác với bảng: Hiển thị số lượng dữ liệu bị ẩn bởi bộ lọc HOẶC xóa chủ động tại bảng
  const manualTableCount = filterHistoryList.filter(h => h.sourceType === 'table').length;
  const hiddenTableItems = (typeof getTableFilteredOutItems === 'function') ? getTableFilteredOutItems() : [];
  const hiddenTableCount = hiddenTableItems.length;
  const totalTableHistoryCount = hiddenTableCount + manualTableCount;
  const isTableReduced = (hotelDataset.length > 0 && hiddenTableCount > 0) || manualTableCount > 0;
  const countSpan = document.getElementById('historyTableCount');
  if (countSpan) {
    countSpan.textContent = totalTableHistoryCount > 0 ? totalTableHistoryCount.toLocaleString() : '0';
  }

  if (btnTable) {
    btnTable.disabled = !isTableReduced;
    btnTable.style.opacity = isTableReduced ? '1' : '0.45';
    btnTable.style.cursor = isTableReduced ? 'pointer' : 'not-allowed';
    btnTable.title = isTableReduced
      ? `Xem danh sách ${totalTableHistoryCount} dữ liệu đang bị ẩn/loại bỏ bởi bộ lọc hoặc xóa chủ động`
      : 'Không có dữ liệu bị ẩn/lọc trên bảng';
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
  } catch (e) {}

  updateHistoryStickyUI();

  if (isHistoryStickyEnabled) {
    showToast('Đã BẬT ghim cố định cột Tên khách sạn trong Lịch sử lọc', 'info');
  } else {
    showToast('Đã TẮT cố định cột Tên. Bạn có thể cuộn toàn bộ bảng tự do', 'info');
  }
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
  renderFilterHistoryTable();
}

function updateReasonDropdownUI(reasonCounts, provinceCounts) {
  lastComputedReasonCounts = reasonCounts;
  lastComputedProvinceCounts = provinceCounts || {};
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

  // Dọn dẹp các tỉnh không còn dữ liệu trong selectedHistoryProvinces (nếu có)
  if (selectedHistoryProvinces !== null && selectedHistoryProvinces.size > 0) {
    Array.from(selectedHistoryProvinces).forEach(p => {
      if (!lastComputedProvinceCounts[p] || lastComputedProvinceCounts[p] <= 0) {
        selectedHistoryProvinces.delete(p);
      }
    });
  }

  const isReasonActive = selectedHistoryReasons.has('Khác tỉnh thành');
  const selProvincesCount = !isReasonActive 
    ? 0 
    : (selectedHistoryProvinces === null ? totalProvinces : selectedHistoryProvinces.size);

  if (btnText) {
    if (totalKeys === 0 || selectedCount === 0) {
      btnText.textContent = `🏷️ Nguyên nhân: 0/${totalKeys} ▾`;
    } else if (selectedCount === totalKeys && (selectedHistoryProvinces === null || selProvincesCount === totalProvinces)) {
      btnText.textContent = `🏷️ Nguyên nhân: Tất cả (${totalKeys}) ▾`;
    } else if (totalProvinces > 0 && selectedCount === 1 && isReasonActive && selProvincesCount < totalProvinces) {
      btnText.textContent = `🏷️ Nguyên nhân: ${selProvincesCount}/${totalProvinces} tỉnh ▾`;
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
        } else {
          totalLines += (reasonCounts[k] || 0);
        }
      }
    });
    if (selectedCount === 0) {
      summaryText.innerHTML = `Đang chọn: <strong>0/${totalKeys}</strong> lý do (<strong>0</strong> dòng)`;
    } else if (totalProvinces > 0 && selectedCount === 1 && isReasonActive && selProvincesCount < totalProvinces) {
      summaryText.innerHTML = `Đang chọn: <strong>${selProvincesCount}/${totalProvinces}</strong> tỉnh (<strong>${totalLines.toLocaleString()}</strong> dòng)`;
    } else {
      summaryText.innerHTML = `Đang chọn: <strong>${selectedCount}/${totalKeys}</strong> lý do (<strong>${totalLines.toLocaleString()}</strong> dòng)`;
    }
  }

  if (allKeys.length === 0) {
    container.innerHTML = '<div style="padding: 12px; text-align: center; color: var(--text-muted); font-size: 0.8rem;">Không có nguyên nhân nào trong mục này</div>';
    lastRenderedDropdownTab = currentHistorySource;
    lastRenderedDropdownKeys = '';
    lastRenderedTotalProvinces = 0;
    return;
  }

  const sortedKeys = allKeys.sort((a, b) => (reasonCounts[b] || 0) - (reasonCounts[a] || 0));
  const currentKeysKey = sortedKeys.join('|');
  const isDOMValid = container.children.length > 0 &&
                     lastRenderedDropdownTab === currentHistorySource &&
                     lastRenderedDropdownKeys === currentKeysKey &&
                     lastRenderedTotalProvinces === totalProvinces;

  if (!isDOMValid) {
    const prevScroll = container.scrollTop;
    container.innerHTML = sortedKeys.map((key, kIdx) => {
      const isChecked = selectedHistoryReasons.has(key);
      const meta = REASON_METADATA[key] || { label: key, icon: '🏷️' };
      const count = (reasonCounts[key] || 0).toLocaleString();
      const safeKeyId = `chkReason_${kIdx}_${encodeURIComponent(key).replace(/%/g, '_')}`;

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

    if (totalProvinces > 0) {
      renderProvinceSubmenuList();
    }
  } else {
    // Đã có DOM: cập nhật số lượng dòng và trạng thái checkbox cho từng nguyên nhân
    container.querySelectorAll('.history-reason-item').forEach(itemEl => {
      const cb = itemEl.querySelector('input[data-reason]');
      if (cb) {
        const k = cb.dataset.reason;
        if (k !== 'Khác tỉnh thành') {
          cb.checked = selectedHistoryReasons.has(k);
        }
        const countBadge = itemEl.querySelector('.history-reason-count-badge');
        if (countBadge) {
          countBadge.textContent = `${(reasonCounts[k] || 0).toLocaleString()} dòng`;
        }
      }
    });

    // Luôn cập nhật lại danh sách tỉnh trong submenu để hiển thị số lượng mới nhất
    if (totalProvinces > 0) {
      renderProvinceSubmenuList();
    }
  }

  // Cập nhật trạng thái indeterminate & checked của checkbox cha "Khác tỉnh thành"
  if (totalProvinces > 0) {
    const parentCb = container.querySelector('input[data-reason="Khác tỉnh thành"]');
    if (parentCb) {
      if (!isReasonActive || selProvincesCount === 0) {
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
    }
  } else {
    selectedHistoryReasons.delete(key);
    if (key === 'Khác tỉnh thành') {
      selectedHistoryProvinces = new Set();
    }
  }
  renderFilterHistoryTable();
}

function selectAllHistoryReasons(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  selectedHistoryReasons = new Set(Object.keys(lastComputedReasonCounts));
  selectedHistoryProvinces = null;
  renderFilterHistoryTable();
}

function deselectAllHistoryReasons(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  selectedHistoryReasons = new Set();
  selectedHistoryProvinces = new Set();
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
  currentHistorySource = source || 'all';

  const modal = document.getElementById('filterHistoryModal');
  if (!modal) return;

  const searchInput = document.getElementById('historySearchInput');
  if (searchInput) searchInput.value = '';

  currentHistorySearchColumn = 'all';
  const colLabel = document.getElementById('historySearchColLabel');
  if (colLabel) colLabel.textContent = 'Tất cả cột';
  document.querySelectorAll('.history-search-col-option').forEach(opt => {
    opt.classList.toggle('active', opt.getAttribute('data-col') === 'all');
  });
  if (searchInput) searchInput.placeholder = 'Tìm kiếm trong lịch sử...';
  closeHistorySearchColDropdown();

  selectedHistoryReasons = null;
  selectedHistoryProvinces = null;
  isProvinceSubmenuExpanded = false;
  provinceSearchFilterQuery = '';
  lastRenderedDropdownTab = null;
  closeHistoryReasonDropdown();

  // Đánh dấu tab đang chọn
  document.querySelectorAll('.history-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-source') === currentHistorySource);
  });

  updateHistoryStickyUI();
  renderFilterHistoryTable();
  if (typeof initInlineEditing === 'function') initInlineEditing();
  modal.classList.add('open');
}

function closeFilterHistoryModal() {
  const modal = document.getElementById('filterHistoryModal');
  if (modal) modal.classList.remove('open');
  closeHistoryReasonDropdown();
  closeHistorySearchColDropdown();
  if (isBatchEditDashActive) cancelBatchEditDashState();
  if (historyBulkManager) historyBulkManager.clearSelection();
}

function setHistorySourceFilter(source) {
  currentHistorySource = source;
  selectedHistoryReasons = null;
  selectedHistoryProvinces = null;
  isProvinceSubmenuExpanded = false;
  provinceSearchFilterQuery = '';
  lastRenderedDropdownTab = null;
  closeHistoryReasonDropdown();
  if (historyBulkManager) historyBulkManager.clearSelection();
  document.querySelectorAll('.history-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-source') === currentHistorySource);
  });
  renderFilterHistoryTable();
}

// ========================================================
// 4. RENDER BẢNG LỊCH SỬ LỌC TRONG POPUP
// ========================================================
function renderFilterHistoryTable() {
  const tbody = document.getElementById('historyTableBody');
  const emptyState = document.getElementById('historyEmptyState');
  const table = document.getElementById('historyTable');
  if (!tbody) return;

  // Thu thập các mục
  const dupList = filterHistoryList.filter(h => h.sourceType === 'dup');
  const smartList = filterHistoryList.filter(h => h.sourceType === 'smart');
  const formatList = filterHistoryList.filter(h => h.sourceType === 'format');
  const manualTableList = filterHistoryList.filter(h => h.sourceType === 'table');
  const tableHidden = getTableFilteredOutItems();
  const allTableList = [...manualTableList, ...tableHidden];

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

  // TỔNG HỢP VÀ ĐẾM NGUYÊN NHÂN & TỈNH THÀNH THEO TAB HIỆN TẠI
  const reasonCounts = {};
  const provinceCounts = {};
  activeItems.forEach(entry => {
    const k = getHistoryReasonKey(entry.reason);
    reasonCounts[k] = (reasonCounts[k] || 0) + 1;
    if (k === 'Khác tỉnh thành') {
      const prov = extractProvinceFromReason(entry.reason);
      provinceCounts[prov] = (provinceCounts[prov] || 0) + 1;
    }
  });
  updateReasonDropdownUI(reasonCounts, provinceCounts);

  // LỌC THEO CÁC NGUYÊN NHÂN VÀ TỈNH THÀNH ĐƯỢC CHỌN
  if (selectedHistoryReasons) {
    activeItems = activeItems.filter(entry => {
      const k = getHistoryReasonKey(entry.reason);
      if (!selectedHistoryReasons.has(k)) return false;
      if (k === 'Khác tỉnh thành' && selectedHistoryProvinces !== null) {
        const prov = extractProvinceFromReason(entry.reason);
        if (!selectedHistoryProvinces.has(prov)) return false;
      }
      return true;
    });
  }

  // ĐỒNG BỘ NÚT KIỂM TRA TRÙNG LẶP TRONG BẢNG NGUYÊN NHÂN DẤU GẠCH (-)
  const isOnlyDashReason = (selectedHistoryReasons && selectedHistoryReasons.size === 1 && selectedHistoryReasons.has('Tên chứa dấu (-)')) ||
                           (currentHistorySource === 'format' && selectedHistoryReasons && selectedHistoryReasons.has('Tên chứa dấu (-)') && !selectedHistoryReasons.has('Sai loại hình'));
  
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
  if (!isOnlyDashReason && isBatchEditDashActive) {
    cancelBatchEditDashState();
  }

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
      // 6. Chỉ định cột Maps Url
      if (currentHistorySearchColumn === 'maps') {
        const mapVal = (it.cells && it.cells[25] !== undefined) ? it.cells[25] : (it.url || it.link || it.maps || '');
        return matchField(mapVal);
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
        String((it.cells && it.cells[25] !== undefined) ? it.cells[25] : (it.url || it.link || it.maps || '')),
        String(entry.reason || '')
      ];

      return fields.some(val => matchField(val));
    });
  }

  // LƯU LẠI DANH SÁCH DÒNG ĐANG HIỂN THỊ THỰC TẾ
  currentHistoryFilteredItems = activeItems;

  const showingCountElem = document.getElementById('historyShowingCount');
  if (showingCountElem) showingCountElem.textContent = activeItems.length.toLocaleString();

  // Hiển thị trạng thái rỗng nếu không có dữ liệu
  if (activeItems.length === 0) {
    tbody.innerHTML = '';
    if (emptyState) emptyState.style.display = 'flex';
    if (table) table.style.display = 'none';
    return;
  }

  if (emptyState) emptyState.style.display = 'none';
  if (table) table.style.display = 'table';

  // Đồng bộ trạng thái ghim cột tên
  updateHistoryStickyUI();

  // Render các dòng của bảng (8 CỘT: Tên khách sạn, email, Phone, CategoryName, Address, Maps Url, Nguyên nhân, Action)
  tbody.innerHTML = activeItems.map(entry => {
    const it = entry.item;
    const hotelName = escapeHtml(String(it.cells ? it.cells[0] : (it.hotelName || '-')));
    const email = escapeHtml(String(it.cells ? it.cells[1] : (it.email || '-')));
    const phone = escapeHtml(String(it.cells ? it.cells[2] : (it.phone || '-')));
    const category = escapeHtml(String(it.cells ? it.cells[3] : (it.category || '-')));
    const address = escapeHtml(String(it.cells ? it.cells[24] : (it.address || '-')));

    // Cột Maps Url: Đọc từ cells[25] (Url link maps)
    const rawMapUrl = String((it.cells && it.cells[25] !== undefined) ? it.cells[25] : (it.url || it.link || it.maps || it['Url'] || '')).trim();
    const mapUrlClean = rawMapUrl.replace(/^['"]|['"]$/g, '').trim();
    let mapUrlHtml = `<span style="color: var(--text-muted); font-size: 0.8rem;">-</span>`;
    if (mapUrlClean && mapUrlClean !== '-' && mapUrlClean !== '—' && mapUrlClean !== '(trống)') {
      const href = mapUrlClean.startsWith('http') ? mapUrlClean : ('https://' + mapUrlClean);
      mapUrlHtml = `<a class="cell-link" href="${escapeHtml(href)}" target="_blank" rel="noreferrer" title="${escapeHtml(mapUrlClean)}">📍 Mở Maps</a>`;
    }

    const reason = escapeHtml(entry.reason || 'Đã loại bỏ');

    // Huy hiệu màu tương ứng theo lý do
    let reasonBadgeClass = 'badge-reason-generic';
    if (entry.reason && entry.reason.includes('Trùng tên')) reasonBadgeClass = 'badge-reason-name';
    else if (entry.reason && entry.reason.includes('Trùng SĐT')) reasonBadgeClass = 'badge-reason-phone';
    else if (entry.reason && entry.reason.includes('Trùng Email')) reasonBadgeClass = 'badge-reason-email';
    else if (entry.reason && entry.reason.includes('tỉnh thành')) reasonBadgeClass = 'badge-reason-province';
    else if (entry.reason && entry.reason.includes('từ khóa')) reasonBadgeClass = 'badge-reason-smart';
    else if (entry.reason && (entry.reason.includes('dấu -') || entry.reason.includes('dấu (-)') || entry.reason.includes('Chứa dấu -') || entry.reason.includes('Tên chứa dấu (-)'))) reasonBadgeClass = 'badge-reason-dash';
    else if (entry.reason && (entry.reason.includes('Sai loại hình') || entry.reason.includes('sai loại hình'))) reasonBadgeClass = 'badge-reason-format';

    const isChecked = historyBulkManager ? historyBulkManager.isSelected(entry.id) : false;
    const isCandidate = !!(it._batchEditCandidate && it._batchEditNewName);
    const rowClasses = [
      isChecked ? 'is-row-selected' : '',
      isCandidate ? 'row-batch-edit-candidate' : ''
    ].filter(Boolean).join(' ');
    const rowSelectedAttr = rowClasses ? ` class="${rowClasses}"` : '';

    return `
      <tr${rowSelectedAttr} data-history-id="${escapeHtml(entry.id)}">
        <td class="history-col-checkbox">
          <input type="checkbox" class="history-row-cb" data-id="${escapeHtml(entry.id)}" ${isChecked ? 'checked' : ''} onchange="historyBulkManager && historyBulkManager.toggleRow('${escapeHtml(entry.id)}', this.checked)">
        </td>
        <td class="history-col-name font-semibold editable-cell" data-col-id="0" title="${hotelName}">
          ${(it._isDashDup && it._dashGroupNum) ? `<span class="badge-dash-group" style="padding: 1px 6px; font-size: 0.68rem; margin-right: 4px;">[Nhóm ${it._dashGroupNum}]</span>` : ''}
          ${escapeHtml(hotelName)}
          ${(it._isDashDup && it._dashRoomSuffix) ? `<span class="badge-room-suffix" style="padding: 1px 6px; font-size: 0.68rem; margin-left: 4px;">🏷️ ${escapeHtml(it._dashRoomSuffix)}</span>` : ''}
          ${isCandidate ? `
            <div class="batch-edit-warning-badge" title="Tên sau khi sửa: ${escapeHtml(it._batchEditNewName)}">
              <span>⚠️ Sửa thành:</span>
              <strong style="color: #7c3aed;">${escapeHtml(it._batchEditNewName)}</strong>
              ${(it._batchEditRemovedParts && it._batchEditRemovedParts.length) ? `<span style="color: #ef4444; font-size: 0.72rem; text-decoration: line-through;">(-${escapeHtml(it._batchEditRemovedParts.join(', '))})</span>` : ''}
            </div>
          ` : ''}
        </td>
        <td class="editable-cell" data-col-id="1" title="${email}">${email}</td>
        <td class="editable-cell" data-col-id="2">${phone}</td>
        <td class="editable-cell" data-col-id="3"><span class="badge-cat-tag">${category}</span></td>
        <td class="editable-cell" data-col-id="24" title="${address}">${address}</td>
        <td class="history-col-maps" data-col-id="25" style="text-align: center; white-space: nowrap;">${mapUrlHtml}</td>
        <td class="history-col-reason"><span class="badge-reason ${reasonBadgeClass}">${reason}</span></td>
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
  }).join('');

  // Đồng bộ trạng thái chọn hàng loạt & nút Xóa đã chọn
  if (!historyBulkManager) initHistoryBulkManager();
  if (historyBulkManager) historyBulkManager.syncUI();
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
      applyFilters();
      lastRenderedDropdownTab = null;
      renderFilterHistoryTable();
      updateFilterHistoryButtons();
      const name = found.item.cells ? found.item.cells[0] : 'nhà cung cấp';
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

    // Đưa lại vào hotelDataset và luôn bảo toàn thứ tự dòng gốc
    hotelDataset.push(restoredItem);
    hotelDataset.sort((a, b) => (a.originalStt || 0) - (b.originalStt || 0));
    filterHistoryList.splice(idx, 1);

    // Cập nhật lại các bộ lọc và hiển thị
    analyzeAndCheckDuplicates();
    evaluatePassiveProtectionOnDataset();
    evaluateSmartFiltersOnDataset();
    populateDropdownFilters();
    applyFilters();
    lastRenderedDropdownTab = null;
    renderFilterHistoryTable();
    updateFilterHistoryButtons();

    const name = restoredItem.cells ? restoredItem.cells[0] : 'nhà cung cấp';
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
        applyFilters();
        updateGeneralStats();
        lastRenderedDropdownTab = null;
        renderFilterHistoryTable();
        updateFilterHistoryButtons();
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

  // Khôi phục các dòng từ filterHistoryList
  const toRestoreFromHist = targetList.filter(t => !t.id.startsWith('tbl_'));
  toRestoreFromHist.forEach(entry => {
    entry.item._forceVisible = true;
    hotelDataset.push(entry.item);
    const idx = filterHistoryList.findIndex(h => h.id === entry.id);
    if (idx !== -1) filterHistoryList.splice(idx, 1);
    restoredCount++;
  });

  // Khôi phục các dòng đang bị ẩn trên bảng
  const toRestoreFromTable = targetList.filter(t => t.id.startsWith('tbl_'));
  toRestoreFromTable.forEach(entry => {
    if (entry.item) {
      entry.item._forceVisible = true;
      restoredCount++;
    }
  });

  // Reset bộ lọc trong modal để tự động chuyển sang hiển thị các dữ liệu còn lại
  selectedHistoryReasons = null;
  selectedHistoryProvinces = null;
  lastRenderedDropdownTab = null;

  // Áp dụng lại toàn bộ hệ thống
  analyzeAndCheckDuplicates();
  evaluatePassiveProtectionOnDataset();
  evaluateSmartFiltersOnDataset();
  populateDropdownFilters();
  applyFilters();
  renderFilterHistoryTable();
  updateFilterHistoryButtons();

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

  // Loại bỏ các dòng trong filterHistoryList
  const toRemoveHist = targetList.filter(t => !t.id.startsWith('tbl_'));
  toRemoveHist.forEach(entry => {
    const idx = filterHistoryList.findIndex(h => h.id === entry.id);
    if (idx !== -1) filterHistoryList.splice(idx, 1);
  });

  // Xóa vĩnh viễn các dòng đang bị ẩn trên bảng khỏi hotelDataset
  const toRemoveTable = targetList.filter(t => t.id.startsWith('tbl_'));
  toRemoveTable.forEach(entry => {
    if (entry.item) {
      const idx = hotelDataset.indexOf(entry.item);
      if (idx !== -1) hotelDataset.splice(idx, 1);
    }
  });

  // Reset bộ lọc trong modal để tự động chuyển sang hiển thị các dữ liệu còn lại
  selectedHistoryReasons = null;
  selectedHistoryProvinces = null;
  lastRenderedDropdownTab = null;
  if (historyBulkManager) historyBulkManager.clearSelection();

  // Áp dụng lại toàn bộ hệ thống
  analyzeAndCheckDuplicates();
  evaluatePassiveProtectionOnDataset();
  evaluateSmartFiltersOnDataset();
  populateDropdownFilters();
  applyFilters();
  renderFilterHistoryTable();
  updateFilterHistoryButtons();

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

  // Loại bỏ các dòng trong filterHistoryList
  const toRemoveHist = targetList.filter(t => !t.id.startsWith('tbl_'));
  toRemoveHist.forEach(entry => {
    const idx = filterHistoryList.findIndex(h => h.id === entry.id);
    if (idx !== -1) filterHistoryList.splice(idx, 1);
  });

  // Xóa vĩnh viễn các dòng đang bị ẩn trên bảng khỏi hotelDataset
  const toRemoveTable = targetList.filter(t => t.id.startsWith('tbl_'));
  toRemoveTable.forEach(entry => {
    if (entry.item) {
      const idx = hotelDataset.indexOf(entry.item);
      if (idx !== -1) hotelDataset.splice(idx, 1);
    }
  });

  // Reset bộ lọc trong modal để tự động hiển thị dữ liệu còn lại
  selectedHistoryReasons = null;
  selectedHistoryProvinces = null;
  lastRenderedDropdownTab = null;
  if (historyBulkManager) historyBulkManager.clearSelection();

  applyFilters();
  updateGeneralStats();
  renderFilterHistoryTable();
  updateFilterHistoryButtons();

  showToast(`Đã loại bỏ vĩnh viễn ${targetList.length} dòng thành công!`, 'info');
}

// ========================================================
// 8.5. XÓA HÀNG LOẠT CÁC BẢN GHI ĐÃ CHỌN (BULK DELETE)
// ========================================================
function bulkDeleteHistoryItems(selectedIds) {
  if (!selectedIds || selectedIds.length === 0) return;
  const set = new Set(selectedIds);
  let histDeletedCount = 0;

  // 1. Loại bỏ các dòng trong filterHistoryList
  filterHistoryList = filterHistoryList.filter(h => {
    if (set.has(h.id)) {
      histDeletedCount++;
      return false;
    }
    return true;
  });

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

  // Reset dropdown cache
  if (typeof lastRenderedDropdownTab !== 'undefined') {
    lastRenderedDropdownTab = null;
  }

  applyFilters();
  updateGeneralStats();
  renderFilterHistoryTable();
  updateFilterHistoryButtons();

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

  // 1. Khôi phục các dòng từ filterHistoryList (do xóa bởi trùng lặp, smart filter, format filter)
  const toRestoreFromHist = filterHistoryList.filter(h => set.has(h.id));
  toRestoreFromHist.forEach(entry => {
    entry.item._forceVisible = true;
    hotelDataset.push(entry.item);
    const idx = filterHistoryList.findIndex(h => h.id === entry.id);
    if (idx !== -1) filterHistoryList.splice(idx, 1);
    restoredCount++;
  });

  // 2. Khôi phục các dòng đang bị ẩn trên bảng chính (sourceType = 'table')
  const tableItems = getTableFilteredOutItems();
  tableItems.forEach(t => {
    if (set.has(t.id) && t.item) {
      t.item._forceVisible = true;
      restoredCount++;
    }
  });

  if (restoredCount === 0) {
    showToast('Không tìm thấy bản ghi hợp lệ nào để khôi phục!', 'warning');
    return;
  }

  // Bảo toàn thứ tự dòng gốc của hotelDataset
  hotelDataset.sort((a, b) => (a.originalStt || 0) - (b.originalStt || 0));

  // Reset lựa chọn checkbox
  historyBulkManager.clearSelection();

  // Reset dropdown cache
  if (typeof lastRenderedDropdownTab !== 'undefined') {
    lastRenderedDropdownTab = null;
  }

  // Cập nhật lại toàn bộ hệ thống
  analyzeAndCheckDuplicates();
  evaluatePassiveProtectionOnDataset();
  evaluateSmartFiltersOnDataset();
  populateDropdownFilters();
  applyFilters();
  renderFilterHistoryTable();
  updateFilterHistoryButtons();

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

  if (!isBatchEditDashActive) {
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
