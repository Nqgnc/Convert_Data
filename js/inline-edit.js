/**
 * INLINE EDITING ENGINE (CHỈNH SỬA TRỰC TIẾP TRÊN BẢNG)
 * Hỗ trợ chỉnh sửa trực tiếp thời gian thực cho:
 * 1. Bảng hiển thị chính (#dataTable)
 * 2. Bảng trong popup Lịch sử lọc (#historyTable - tất cả các tab)
 */

// Phiên chỉnh sửa đang hoạt động
let activeEditorSession = null;

// Chốt dữ liệu của ô đang chỉnh sửa (nếu có)
function commitActiveInlineEditor() {
  if (activeEditorSession && typeof activeEditorSession.commit === 'function') {
    activeEditorSession.commit();
  }
}

// Hủy bỏ chỉnh sửa của ô đang chỉnh sửa (nếu có)
function cancelActiveInlineEditor() {
  if (activeEditorSession && typeof activeEditorSession.cancel === 'function') {
    activeEditorSession.cancel();
  }
}

/**
 * XỬ LÝ CLICK CHUỘT PHẢI (CONTEXTMENU) TRÊN BẢNG CHÍNH
 */
function handleMainTableContextMenu(e) {
  const td = e.target.closest('td');
  if (!td) return;
  if (!td.classList.contains('editable-cell')) return;
  if (td.dataset.colId === undefined) return;

  const colId = parseInt(td.dataset.colId, 10);
  if (isNaN(colId)) return;

  // CÁC CỘT BỊ CẤM CHỈNH SỬA TRÊN BẢNG CHÍNH:
  // - STT (không có class editable-cell)
  // - 11: Ngày nhận báo giá, hợp đồng (email)
  // - 12: Ngày up TT NCC (email)
  // - 19: Ngày nhận báo giá, hợp đồng (zalo)
  // - 20: Ngày up TT NCC (zalo)
  // - 25: Url (Maps)
  if ([11, 12, 19, 20, 25].includes(colId)) return;

  const tr = td.closest('tr');
  if (!tr) return;
  const rowId = tr.getAttribute('data-row-id');
  if (!rowId) return;

  const item = (typeof hotelDataset !== 'undefined' && Array.isArray(hotelDataset))
    ? hotelDataset.find(r => String(r.id) === String(rowId))
    : null;
  if (!item) return;

  // Ngăn chặn menu chuột phải mặc định của trình duyệt
  e.preventDefault();
  e.stopPropagation();

  const rawVal = (item.cells && item.cells[colId] !== undefined) ? item.cells[colId] : '';

  startInlineEdit({
    tableType: 'main',
    td: td,
    tr: tr,
    colId: colId,
    rowId: rowId,
    item: item,
    initialVal: rawVal,
    onSave: (newVal) => {
      // Chuẩn hóa thụ động nếu là cột SĐT
      if (colId === 2 && typeof formatPhoneNumber === 'function') {
        newVal = formatPhoneNumber(newVal);
      }
      // 1. Cập nhật thời gian thực vào item.cells (nguồn chân lý duy nhất)
      if (!item.cells) item.cells = new Array(26).fill('');
      item.cells[colId] = newVal;

      // 2. Đồng bộ các thuộc tính phái sinh tương ứng
      if (colId === 0) item.hotelName = newVal;
      if (colId === 1) item.email = newVal;
      if (colId === 2) item.phone = newVal;
      if (colId === 3) item.category = newVal;
      if (colId === 24) item.address = newVal;

      // 3. Đồng bộ với originalDatasetSnapshot (nếu có bản sao lưu)
      if (typeof originalDatasetSnapshot !== 'undefined' && Array.isArray(originalDatasetSnapshot)) {
        const orig = originalDatasetSnapshot.find(r => String(r.id) === String(rowId));
        if (orig && orig.cells) {
          orig.cells[colId] = newVal;
          if (colId === 0) orig.hotelName = newVal;
          if (colId === 1) orig.email = newVal;
          if (colId === 2) orig.phone = newVal;
          if (colId === 3) orig.category = newVal;
          if (colId === 24) orig.address = newVal;
        }
      }

      // 4. Cập nhật số liệu thống kê tổng quát
      if (typeof updateGeneralStats === 'function') updateGeneralStats();

      // 5. Re-render bảng chính và bảo toàn vị trí scroll
      const container = document.getElementById('tableContainer');
      const scrollTop = container ? container.scrollTop : 0;
      const scrollLeft = container ? container.scrollLeft : 0;

      if (typeof renderTable === 'function') renderTable();

      if (container) {
        container.scrollTop = scrollTop;
        container.scrollLeft = scrollLeft;
      }

      // Hiệu ứng nhấp nháy xanh xác nhận đã cập nhật
      const newTr = document.querySelector(`#tableBody tr[data-row-id="${rowId}"]`);
      if (newTr) {
        const newTd = newTr.querySelector(`td[data-col-id="${colId}"]`);
        if (newTd) newTd.classList.add('cell-just-edited');
      }

      if (typeof showToast === 'function') {
        const colDef = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26[colId] : null;
        const colName = colDef ? colDef.name : `cột ${colId}`;
        showToast(`Đã lưu "${colName}" thành công!`, 'success');
      }
    }
  });
}

/**
 * XỬ LÝ CLICK CHUỘT PHẢI (CONTEXTMENU) TRÊN BẢNG LỊCH SỬ LỌC (TẤT CẢ CÁC TAB)
 */
function handleHistoryTableContextMenu(e) {
  const td = e.target.closest('td');
  if (!td) return;
  if (!td.classList.contains('editable-cell')) return;
  if (td.dataset.colId === undefined) return;

  const colId = parseInt(td.dataset.colId, 10);
  if (isNaN(colId)) return;

  // CÁC CỘT BỊ CẤM CHỈNH SỬA TRÊN BẢNG LỊCH SỬ LỌC:
  // - Cột Maps Url (25)
  // - Cột Nguyên nhân (không có editable-cell)
  // - Checkbox & Action
  if (colId === 25 || td.classList.contains('history-col-maps') || td.classList.contains('history-col-reason')) return;

  const tr = td.closest('tr');
  if (!tr) return;
  const historyId = tr.getAttribute('data-history-id');
  if (!historyId) return;

  // Tìm entry tương ứng trong lịch sử
  let entry = null;
  if (typeof currentHistoryFilteredItems !== 'undefined' && Array.isArray(currentHistoryFilteredItems)) {
    entry = currentHistoryFilteredItems.find(e => String(e.id) === String(historyId));
  }
  if (!entry && typeof filterHistoryList !== 'undefined' && Array.isArray(filterHistoryList)) {
    entry = filterHistoryList.find(e => String(e.id) === String(historyId));
  }
  if (!entry && typeof getTableFilteredOutItems === 'function') {
    entry = getTableFilteredOutItems().find(e => String(e.id) === String(historyId));
  }
  if (!entry || !entry.item) return;

  // Ngăn chặn menu chuột phải mặc định của trình duyệt
  e.preventDefault();
  e.stopPropagation();

  const it = entry.item;
  const rawVal = (it.cells && it.cells[colId] !== undefined)
    ? it.cells[colId]
    : (colId === 0 ? it.hotelName : (colId === 1 ? it.email : (colId === 2 ? it.phone : (colId === 3 ? it.category : (colId === 24 ? it.address : ''))))) || '';

  startInlineEdit({
    tableType: 'history',
    td: td,
    tr: tr,
    colId: colId,
    rowId: historyId,
    item: it,
    initialVal: rawVal,
    onSave: (newVal) => {
      // Chuẩn hóa thụ động nếu là cột SĐT
      if (colId === 2 && typeof formatPhoneNumber === 'function') {
        newVal = formatPhoneNumber(newVal);
      }
      // 1. Cập nhật dữ liệu thời gian thực trong it.cells
      if (!it.cells) it.cells = new Array(26).fill('');
      it.cells[colId] = newVal;

      // 2. Đồng bộ các thuộc tính phái sinh
      if (colId === 0) it.hotelName = newVal;
      if (colId === 1) it.email = newVal;
      if (colId === 2) it.phone = newVal;
      if (colId === 3) it.category = newVal;
      if (colId === 24) it.address = newVal;

      // 3. Nếu dòng này thuộc hotelDataset (như các dòng bị ẩn bảng), đồng bộ luôn
      if (typeof hotelDataset !== 'undefined' && Array.isArray(hotelDataset)) {
        const foundMain = hotelDataset.find(r => r === it || (it.id && r.id === it.id) || (it.originalStt && r.originalStt === it.originalStt));
        if (foundMain && foundMain !== it) {
          if (!foundMain.cells) foundMain.cells = new Array(26).fill('');
          foundMain.cells[colId] = newVal;
          if (colId === 0) foundMain.hotelName = newVal;
          if (colId === 1) foundMain.email = newVal;
          if (colId === 2) foundMain.phone = newVal;
          if (colId === 3) foundMain.category = newVal;
          if (colId === 24) foundMain.address = newVal;
        }
      }

      // 4. Re-render bảng lịch sử lọc và bảo toàn vị trí scroll
      const container = document.querySelector('.history-table-container');
      const scrollTop = container ? container.scrollTop : 0;
      const scrollLeft = container ? container.scrollLeft : 0;

      if (typeof renderFilterHistoryTable === 'function') renderFilterHistoryTable();

      if (container) {
        container.scrollTop = scrollTop;
        container.scrollLeft = scrollLeft;
      }

      // Hiệu ứng nhấp nháy xanh xác nhận đã lưu
      const newTr = document.querySelector(`#historyTableBody tr[data-history-id="${historyId}"]`);
      if (newTr) {
        const newTd = newTr.querySelector(`td[data-col-id="${colId}"]`);
        if (newTd) newTd.classList.add('cell-just-edited');
      }

      if (typeof showToast === 'function') {
        showToast('Đã lưu chỉnh sửa trong Lịch sử lọc!', 'success');
      }
    }
  });
}

/**
 * BẮT ĐẦU CHỈNH SỬA TRỰC TIẾP TRÊN Ô ĐƯỢC CHỈ ĐỊNH
 */
function startInlineEdit(options) {
  const { td, tr, initialVal, onSave, tableType, rowId } = options;

  // Nếu ô đang trong trạng thái sửa thì bỏ qua
  if (td.classList.contains('is-editing') || td.querySelector('.inline-cell-editor')) return;

  // Nếu có ô khác đang mở thì chốt trước
  commitActiveInlineEditor();

  td.classList.add('is-editing');
  const originalHtml = td.innerHTML;

  // Xử lý giá trị ban đầu (nếu là dấu gạch hoặc rỗng thì cho input rỗng sẵn sàng nhập)
  let cleanInitialVal = String(initialVal || '').trim();
  if (cleanInitialVal === '-' || cleanInitialVal === '—' || cleanInitialVal === '(trống)') {
    cleanInitialVal = '';
  }

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'inline-cell-editor';
  input.value = cleanInitialVal;
  input.title = 'Nhấn Enter hoặc nhấp ra ngoài để lưu. Nhấn Esc để hủy.';

  let isCommitted = false;

  const commit = () => {
    if (isCommitted) return;
    isCommitted = true;
    activeEditorSession = null;
    const newVal = input.value.trim();
    td.classList.remove('is-editing');

    if (newVal !== cleanInitialVal) {
      onSave(newVal);
    } else {
      td.innerHTML = originalHtml;
    }
  };

  const cancel = () => {
    if (isCommitted) return;
    isCommitted = true;
    activeEditorSession = null;
    td.classList.remove('is-editing');
    td.innerHTML = originalHtml;
  };

  activeEditorSession = { commit, cancel, td };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      commit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cancel();
    }
  });

  input.addEventListener('blur', () => {
    commit();
  });

  input.addEventListener('click', (e) => e.stopPropagation());
  input.addEventListener('dblclick', (e) => e.stopPropagation());
  input.addEventListener('contextmenu', (e) => e.stopPropagation());

  td.innerHTML = '';
  td.appendChild(input);
  input.focus();
  input.select();
}

/**
 * KHỞI TẠO VÀ LẮNG NGHE SỰ KIỆN CLICK CHUỘT PHẢI TRÊN TẤT CẢ CÁC BẢNG
 */
function initInlineEditing() {
  const dataTable = document.getElementById('dataTable');
  if (dataTable && !dataTable._hasInlineEditContextMenu) {
    dataTable._hasInlineEditContextMenu = true;
    dataTable.addEventListener('contextmenu', handleMainTableContextMenu);
  }

  const historyTable = document.getElementById('historyTable');
  if (historyTable && !historyTable._hasInlineEditContextMenu) {
    historyTable._hasInlineEditContextMenu = true;
    historyTable.addEventListener('contextmenu', handleHistoryTableContextMenu);
  }
}

// Giữ alias tương thích ngược
window.handleMainTableDblClick = handleMainTableContextMenu;
window.handleHistoryTableDblClick = handleHistoryTableContextMenu;

// Tự động khởi tạo khi DOM sẵn sàng
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initInlineEditing);
  } else {
    initInlineEditing();
  }
}
