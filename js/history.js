/**
 * FILTER & DELETION HISTORY ENGINE (LỊCH SỬ LỌC)
 * Quản lý các dòng dữ liệu bị loại bỏ/ẩn qua các bộ lọc và khối trùng lặp
 */

let currentHistorySource = 'all'; // 'all' | 'dup' | 'smart' | 'table'
let isHistoryStickyEnabled = true;

function toggleHistoryStickyMode() {
  isHistoryStickyEnabled = !isHistoryStickyEnabled;
  const container = document.getElementById('historyTableContainer');
  const btn = document.getElementById('btnHistoryStickyToggle');

  if (container) {
    container.classList.toggle('table-sticky', isHistoryStickyEnabled);
  }

  if (btn) {
    if (isHistoryStickyEnabled) {
      btn.textContent = '📌 Ghim cột Tên: BẬT';
      btn.classList.remove('btn-danger');
      btn.classList.add('btn-subtle');
      showToast('Đã BẬT ghim cố định cột Tên trong bảng lịch sử', 'info');
    } else {
      btn.textContent = '🔓 Ghim cột Tên: TẮT';
      btn.classList.remove('btn-subtle');
      btn.classList.add('btn-danger');
      showToast('Đã TẮT ghim cột Tên. Bạn có thể cuộn ngang bảng tự do', 'info');
    }
  }
}

// ========================================================
// 1. LẤY DANH SÁCH DỮ LIỆU ĐANG BỊ ẨN BỞI BỘ LỌC BẢNG
// ========================================================
function getTableFilteredOutItems() {
  if (!hotelDataset || hotelDataset.length === 0) return [];
  const displayedSet = new Set(displayedDataset);
  const hiddenItems = hotelDataset.filter(item => !displayedSet.has(item));

  return hiddenItems.map(item => {
    let reason = 'Ẩn bởi bộ lọc';
    if (selectedProvinces && selectedProvinces.size > 0 && (typeof isAddressMatchingProvince === 'function') && !Array.from(selectedProvinces).some(p => isAddressMatchingProvince(item.cells[24], p))) {
      const extracted = (typeof extractProvinceFromAddress === 'function') ? extractProvinceFromAddress(item.cells[24]) : '';
      reason = extracted ? `Khác tỉnh thành (${extracted})` : 'Khác tỉnh thành';
    } else if (filterCategoryVal && item.cells[3] !== filterCategoryVal) {
      reason = `Khác phân loại (${filterCategoryVal})`;
    } else if (filterStaffVal && item.cells[6] !== filterStaffVal) {
      reason = `Khác NV gọi (${filterStaffVal})`;
    } else if (currentFilter && currentFilter !== 'all') {
      reason = `Không khớp tab (${currentFilter})`;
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

  // Khối tương tác với bảng: Chỉ tương tác khi có sự biến đổi về số lượng dữ liệu (như lọc địa chỉ, phân loại, tìm kiếm) hoặc có dữ liệu bị xóa chủ động
  const hasTableDeleted = filterHistoryList.some(h => h.sourceType === 'table');
  const isTableReduced = (hotelDataset.length > 0 && displayedDataset.length < hotelDataset.length);
  const tableDeletedCount = filterHistoryList.filter(h => h.sourceType === 'table').length;
  const hiddenCount = (hotelDataset.length > 0 ? hotelDataset.length - displayedDataset.length : 0) + tableDeletedCount;
  const canInteractTable = isTableReduced || hasTableDeleted;

  const countSpan = document.getElementById('historyTableCount');
  if (countSpan) {
    countSpan.textContent = hiddenCount > 0 ? hiddenCount.toLocaleString() : '0';
  }

  if (btnTable) {
    btnTable.disabled = !canInteractTable;
    btnTable.style.opacity = canInteractTable ? '1' : '0.45';
    btnTable.style.cursor = canInteractTable ? 'pointer' : 'not-allowed';
    btnTable.title = canInteractTable
      ? `Xem danh sách ${hiddenCount} dữ liệu bị ẩn/loại bỏ bởi bộ lọc bảng hoặc xóa chủ động`
      : 'Không có dữ liệu bị ẩn/lọc trên bảng';
  }
}

// ========================================================
// 3. MỞ VÀ ĐÓNG MODAL LỊCH SỬ LỌC
// ========================================================
function openFilterHistoryModal(source) {
  currentHistorySource = source || 'all';

  const modal = document.getElementById('filterHistoryModal');
  if (!modal) return;

  const searchInput = document.getElementById('historySearchInput');
  if (searchInput) searchInput.value = '';

  // Đánh dấu tab đang chọn
  document.querySelectorAll('.history-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-source') === currentHistorySource);
  });

  renderFilterHistoryTable();
  modal.classList.add('open');
}

function closeFilterHistoryModal() {
  const modal = document.getElementById('filterHistoryModal');
  if (modal) modal.classList.remove('open');
}

function setHistorySourceFilter(source) {
  currentHistorySource = source;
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
  const tableDeleted = filterHistoryList.filter(h => h.sourceType === 'table');
  const tableHidden = getTableFilteredOutItems();
  const tableList = [...tableDeleted, ...tableHidden];

  // Cập nhật số lượng trên các tab
  const countAllElem = document.getElementById('histCountAll');
  const countDupElem = document.getElementById('histCountDup');
  const countSmartElem = document.getElementById('histCountSmart');
  const countTableElem = document.getElementById('histCountTable');
  const modalBadge = document.getElementById('historyModalCountBadge');

  const totalAll = filterHistoryList.length + tableHidden.length;
  if (countAllElem) countAllElem.textContent = totalAll.toLocaleString();
  if (countDupElem) countDupElem.textContent = dupList.length.toLocaleString();
  if (countSmartElem) countSmartElem.textContent = smartList.length.toLocaleString();
  if (countTableElem) countTableElem.textContent = tableList.length.toLocaleString();
  if (modalBadge) modalBadge.textContent = `${totalAll.toLocaleString()} mục`;

  // Lọc theo nguồn (tab)
  let activeItems = [];
  if (currentHistorySource === 'dup') {
    activeItems = dupList;
  } else if (currentHistorySource === 'smart') {
    activeItems = smartList;
  } else if (currentHistorySource === 'table') {
    activeItems = tableList;
  } else {
    activeItems = [...filterHistoryList, ...tableHidden];
  }

  // Lọc theo từ khóa tìm kiếm trong popup
  const searchInput = document.getElementById('historySearchInput');
  const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
  if (query) {
    activeItems = activeItems.filter(entry => {
      const it = entry.item;
      const hotelName = String(it.cells ? it.cells[0] : (it.hotelName || '')).toLowerCase();
      const email = String(it.cells ? it.cells[1] : (it.email || '')).toLowerCase();
      const phone = String(it.cells ? it.cells[2] : (it.phone || '')).toLowerCase();
      const category = String(it.cells ? it.cells[3] : (it.category || '')).toLowerCase();
      const address = String(it.cells ? it.cells[24] : (it.address || '')).toLowerCase();
      const reason = String(entry.reason || '').toLowerCase();

      return hotelName.includes(query) ||
             email.includes(query) ||
             phone.includes(query) ||
             category.includes(query) ||
             address.includes(query) ||
             reason.includes(query);
    });
  }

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
  const container = document.getElementById('historyTableContainer');
  if (container) {
    container.classList.toggle('table-sticky', isHistoryStickyEnabled);
  }
  const stickyBtn = document.getElementById('btnHistoryStickyToggle');
  if (stickyBtn) {
    stickyBtn.textContent = isHistoryStickyEnabled ? '📌 Ghim cột Tên: BẬT' : '🔓 Ghim cột Tên: TẮT';
    stickyBtn.classList.toggle('btn-subtle', isHistoryStickyEnabled);
    stickyBtn.classList.toggle('btn-danger', !isHistoryStickyEnabled);
  }

  // Render các dòng của bảng (ĐÚNG 7 CỘT THEO YÊU CẦU: Tên khách sạn, email, Phone, CategoryName, Address, Nguyên nhân, Action)
  tbody.innerHTML = activeItems.map(entry => {
    const it = entry.item;
    const hotelName = escapeHtml(String(it.cells ? it.cells[0] : (it.hotelName || '-')));
    const email = escapeHtml(String(it.cells ? it.cells[1] : (it.email || '-')));
    const phone = escapeHtml(String(it.cells ? it.cells[2] : (it.phone || '-')));
    const category = escapeHtml(String(it.cells ? it.cells[3] : (it.category || '-')));
    const address = escapeHtml(String(it.cells ? it.cells[24] : (it.address || '-')));
    const reason = escapeHtml(entry.reason || 'Đã loại bỏ');

    // Huy hiệu màu tương ứng theo lý do
    let reasonBadgeClass = 'badge-reason-generic';
    if (entry.reason && entry.reason.includes('Trùng tên')) reasonBadgeClass = 'badge-reason-name';
    else if (entry.reason && entry.reason.includes('Trùng SĐT')) reasonBadgeClass = 'badge-reason-phone';
    else if (entry.reason && entry.reason.includes('Trùng Email')) reasonBadgeClass = 'badge-reason-email';
    else if (entry.reason && entry.reason.includes('tỉnh thành')) reasonBadgeClass = 'badge-reason-province';
    else if (entry.reason && entry.reason.includes('từ khóa')) reasonBadgeClass = 'badge-reason-smart';

    return `
      <tr>
        <td class="history-col-name font-semibold" title="${hotelName}">${hotelName}</td>
        <td title="${email}">${email}</td>
        <td>${phone}</td>
        <td><span class="badge-cat-tag">${category}</span></td>
        <td title="${address}">${address}</td>
        <td><span class="badge-reason ${reasonBadgeClass}">${reason}</span></td>
        <td style="text-align: center; white-space: nowrap;">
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
      renderFilterHistoryTable();
      updateFilterHistoryButtons();
      const name = found.item.cells ? found.item.cells[0] : 'nhà cung cấp';
      showToast(`Đã khôi phục "${name}" hiển thị trên bảng!`, 'success');
    }
    return;
  }

  // Trường hợp 2: Dòng đã bị xóa từ Khối trùng lặp hoặc Bộ lọc thông minh
  const idx = filterHistoryList.findIndex(h => h.id === id);
  if (idx !== -1) {
    const entry = filterHistoryList[idx];
    const restoredItem = entry.item;
    delete restoredItem._forceVisible;

    // Đưa lại vào hotelDataset
    hotelDataset.push(restoredItem);
    filterHistoryList.splice(idx, 1);

    // Cập nhật lại các bộ lọc và hiển thị
    analyzeAndCheckDuplicates();
    evaluatePassiveProtectionOnDataset();
    evaluateSmartFiltersOnDataset();
    populateDropdownFilters();
    applyFilters();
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
    renderFilterHistoryTable();
    updateFilterHistoryButtons();
    showToast('Đã xóa bỏ dòng này khỏi danh sách lịch sử!', 'info');
  }
}

// ========================================================
// 7. KHÔI PHỤC TẤT CẢ (↩️ Khôi phục tất cả)
// ========================================================
function restoreAllHistoryItems() {
  const dupList = filterHistoryList.filter(h => h.sourceType === 'dup');
  const smartList = filterHistoryList.filter(h => h.sourceType === 'smart');
  const tableDeleted = filterHistoryList.filter(h => h.sourceType === 'table');
  const tableHidden = getTableFilteredOutItems();
  const tableList = [...tableDeleted, ...tableHidden];

  let targetList = [];
  if (currentHistorySource === 'dup') targetList = dupList;
  else if (currentHistorySource === 'smart') targetList = smartList;
  else if (currentHistorySource === 'table') targetList = tableList;
  else targetList = [...filterHistoryList, ...tableHidden];

  if (targetList.length === 0) {
    showToast('Không có dữ liệu nào để khôi phục!', 'info');
    return;
  }

  let restoredCount = 0;

  // Khôi phục các dòng từ filterHistoryList
  const toRestoreFromHist = targetList.filter(t => !t.id.startsWith('tbl_'));
  toRestoreFromHist.forEach(entry => {
    delete entry.item._forceVisible;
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

  // Áp dụng lại toàn bộ hệ thống
  analyzeAndCheckDuplicates();
  evaluatePassiveProtectionOnDataset();
  evaluateSmartFiltersOnDataset();
  populateDropdownFilters();
  applyFilters();
  renderFilterHistoryTable();
  updateFilterHistoryButtons();

  showToast(`Đã khôi phục thành công ${restoredCount} nhà cung cấp trở lại bảng chính!`, 'success');
}

// ========================================================
// 8. LOẠI BỎ TẤT CẢ (🗑️ Loại bỏ tất cả)
// ========================================================
function clearAllHistoryItems() {
  const dupList = filterHistoryList.filter(h => h.sourceType === 'dup');
  const smartList = filterHistoryList.filter(h => h.sourceType === 'smart');
  const tableDeleted = filterHistoryList.filter(h => h.sourceType === 'table');
  const tableHidden = getTableFilteredOutItems();
  const tableList = [...tableDeleted, ...tableHidden];

  let targetList = [];
  if (currentHistorySource === 'dup') targetList = dupList;
  else if (currentHistorySource === 'smart') targetList = smartList;
  else if (currentHistorySource === 'table') targetList = tableList;
  else targetList = [...filterHistoryList, ...tableHidden];

  if (targetList.length === 0) {
    showToast('Danh sách lịch sử hiện đang trống!', 'info');
    return;
  }

  const msg = `Bạn có chắc chắn muốn xóa vĩnh viễn toàn bộ ${targetList.length} dòng trong danh sách này?\n\n* Hành động này sẽ loại bỏ hoàn toàn các dòng này khỏi bộ nhớ.`;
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

  applyFilters();
  updateGeneralStats();
  renderFilterHistoryTable();
  updateFilterHistoryButtons();

  showToast(`Đã loại bỏ vĩnh viễn ${targetList.length} dòng thành công!`, 'info');
}
