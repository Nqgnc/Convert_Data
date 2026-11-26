/**
 * INLINE EDITING ENGINE (CHỈNH SỬA TRỰC TIẾP TRÊN BẢNG)
 * Quy tắc tương tác theo chuẩn:
 * 1. Nhấp chuột trái 1 lần: Chọn / bỏ chọn dòng dữ liệu (quản lý bởi bulk-select.js).
 * 2. Nhấp chuột phải 1 lần: Chỉnh sửa dữ liệu chủ động (kích hoạt inline editor).
 * 3. Nhấp đôi: Vô hiệu hóa hoàn toàn, không kích hoạt bất kỳ hành động nào.
 *
 * Hỗ trợ Chỉnh sửa hàng loạt thụ động (Passive Bulk Edit):
 * Khi có nhiều dòng đang được chọn theo đánh dấu (checkbox), thao tác nhấp chuột phải sửa 1 ô
 * sẽ tự động áp dụng giá trị mới cho toàn bộ các dòng đang được chọn tại cột đó khi chốt sửa.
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
 * XỬ LÝ CHỈNH SỬA TRỰC TIẾP TRÊN BẢNG CHÍNH (KÍCH HOẠT DUY NHẤT BẰNG CHUỘT PHẢI)
 */
function handleMainTableContextMenu(e) {
  const td = e.target ? e.target.closest('td') : null;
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
  // - Url (Maps): cột 27 ở Nhà hàng, cột 25 ở Khách sạn
  const isRestaurant = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
  const urlColId = isRestaurant ? 27 : 25;
  if ([11, 12, 19, 20, urlColId].includes(colId)) return;

  const tr = td.closest('tr');
  if (!tr) return;
  const rowId = tr.getAttribute('data-row-id');
  if (!rowId) return;

  const item = (typeof hotelDataset !== 'undefined' && Array.isArray(hotelDataset))
    ? hotelDataset.find(r => String(r.id) === String(rowId))
    : null;
  if (!item) return;

  // Ngăn chặn menu chuột phải mặc định của trình duyệt
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();

  const rawVal = (item.cells && item.cells[colId] !== undefined) ? item.cells[colId] : '';

  // Kiểm tra xem dòng đang sửa có nằm trong danh sách các dòng được chọn hàng loạt hay không
  const isTargetSelected = (typeof mainTableBulkManager !== 'undefined' && mainTableBulkManager && mainTableBulkManager.isSelected(rowId));
  const isBulkEdit = isTargetSelected && mainTableBulkManager.selectedIds.size > 1;
  const targetIds = isBulkEdit ? Array.from(mainTableBulkManager.selectedIds) : [rowId];

  startInlineEdit({
    tableType: 'main',
    td: td,
    tr: tr,
    colId: colId,
    rowId: rowId,
    item: item,
    initialVal: rawVal,
    onSave: (newVal) => {
      // Chuẩn hóa thụ động theo định dạng cột (SĐT, Ngày tháng, Đọc AI)
      const colDef = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26[colId] : null;
      if (colDef) {
        if (colDef.type === 'phone' && typeof formatPhoneNumber === 'function') {
          newVal = formatPhoneNumber(newVal);
        } else if (colDef.type === 'date' && typeof normalizeDateString === 'function') {
          newVal = normalizeDateString(newVal);
        } else if (colDef.type === 'ai-r' && typeof normalizeAiReadValue === 'function') {
          newVal = normalizeAiReadValue(newVal);
        }
      } else if (colId === 2 && typeof formatPhoneNumber === 'function') {
        newVal = formatPhoneNumber(newVal);
      }

      // 1. Cập nhật thời gian thực vào cells của tất cả các dòng mục tiêu (1 dòng hoặc hàng loạt dòng đã chọn)
      const isRes = (typeof currentWorkspace !== 'undefined' && currentWorkspace === 'restaurant');
      const numCols = isRes ? 28 : 26;

      targetIds.forEach(tId => {
        const targetItem = (typeof hotelDataset !== 'undefined' && Array.isArray(hotelDataset))
          ? hotelDataset.find(r => String(r.id) === String(tId))
          : null;
        if (targetItem) {
          if (!targetItem.cells) targetItem.cells = new Array(numCols).fill('');
          targetItem.cells[colId] = newVal;

          // Đồng bộ các thuộc tính phái sinh tương ứng
          if (colId === 0) targetItem.hotelName = newVal;
          if (colId === 1) targetItem.email = newVal;
          if (colId === 2) targetItem.phone = newVal;
          if (colId === 3) targetItem.category = newVal;
          if (colId === 24) {
            targetItem.address = newVal;
            if (isRes && typeof extractWardAndProvinceFromAddress === 'function') {
              const ext = extractWardAndProvinceFromAddress(newVal);
              targetItem.cells[25] = ext.ward;
              targetItem.cells[26] = ext.province;
            }
          }
        }

        // Đồng bộ với originalDatasetSnapshot (nếu có bản sao lưu)
        if (typeof originalDatasetSnapshot !== 'undefined' && Array.isArray(originalDatasetSnapshot)) {
          const orig = originalDatasetSnapshot.find(r => String(r.id) === String(tId));
          if (orig) {
            if (!orig.cells) orig.cells = new Array(numCols).fill('');
            orig.cells[colId] = newVal;
            if (colId === 0) orig.hotelName = newVal;
            if (colId === 1) orig.email = newVal;
            if (colId === 2) orig.phone = newVal;
            if (colId === 3) orig.category = newVal;
            if (colId === 24) {
              orig.address = newVal;
              if (isRes && typeof extractWardAndProvinceFromAddress === 'function') {
                const ext = extractWardAndProvinceFromAddress(newVal);
                orig.cells[25] = ext.ward;
                orig.cells[26] = ext.province;
              }
            }
          }
        }
      });

      // 2. Cập nhật số liệu thống kê & áp dụng lại bộ lọc nếu cần
      if (typeof populateCategoryDropdown === 'function') {
        populateCategoryDropdown();
      }
      if (typeof populateProvinceDropdown === 'function') {
        populateProvinceDropdown();
      }
      if (typeof dupCheckPerformed !== 'undefined' && dupCheckPerformed && typeof runDuplicateCheckFile === 'function') {
        runDuplicateCheckFile();
      } else {
        if (typeof updateGeneralStats === 'function') updateGeneralStats();
        if (typeof applyFilters === 'function') {
          applyFilters();
        } else if (typeof renderTable === 'function') {
          renderTable();
        }
      }

      // 3. Re-render bảng chính và bảo toàn vị trí scroll
      const container = document.getElementById('tableContainer');
      const scrollTop = container ? container.scrollTop : 0;
      const scrollLeft = container ? container.scrollLeft : 0;

      if (container) {
        container.scrollTop = scrollTop;
        container.scrollLeft = scrollLeft;
      }

      // 4. Hiệu ứng nhấp nháy xanh xác nhận đã cập nhật trên tất cả các ô mục tiêu
      targetIds.forEach(tId => {
        const newTr = document.querySelector(`#tableBody tr[data-row-id="${tId}"]`);
        if (newTr) {
          const newTd = newTr.querySelector(`td[data-col-id="${colId}"]`);
          if (newTd) newTd.classList.add('cell-just-edited');
        }
      });

      // 5. Thông báo Toast
      if (typeof showToast === 'function') {
        const colDef = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26[colId] : null;
        const colName = colDef ? colDef.name : `cột ${colId}`;
        if (isBulkEdit) {
          showToast(`⚡ Đã cập nhật hàng loạt cột "${colName}" cho ${targetIds.length} cơ sở được chọn!`, 'success');
        } else {
          showToast(`Đã lưu "${colName}" thành công!`, 'success');
        }
      }
    }
  });
}

/**
 * XỬ LÝ CHỈNH SỬA TRỰC TIẾP TRÊN BẢNG LỊCH SỬ LỌC (KÍCH HOẠT DUY NHẤT BẰNG CHUỘT PHẢI)
 */
function handleHistoryTableContextMenu(e) {
  const td = e.target ? e.target.closest('td') : null;
  if (!td) return;
  if (!td.classList.contains('editable-cell')) return;
  if (td.dataset.colId === undefined) return;

  const colId = parseInt(td.dataset.colId, 10);
  if (isNaN(colId)) return;

  // CÁC CỘT BỊ CẤM CHỈNH SỬA TRÊN BẢNG LỊCH SỬ LỌC:
  // - Cột Maps Url (25)
  // - Cột Nguyên nhân (không có editable-cell)
  // - Checkbox, Action & STT
  if (colId === 25 || td.classList.contains('history-col-maps') || td.classList.contains('history-col-reason') || td.classList.contains('history-col-stt')) return;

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
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();

  const it = entry.item;
  const rawVal = (it.cells && it.cells[colId] !== undefined)
    ? it.cells[colId]
    : (colId === 0 ? it.hotelName : (colId === 1 ? it.email : (colId === 2 ? it.phone : (colId === 3 ? it.category : (colId === 24 ? it.address : ''))))) || '';

  // Kiểm tra xem dòng đang sửa có nằm trong danh sách các dòng được chọn hàng loạt hay không
  const isTargetSelected = (typeof historyBulkManager !== 'undefined' && historyBulkManager && historyBulkManager.isSelected(historyId));
  const isBulkEdit = isTargetSelected && historyBulkManager.selectedIds.size > 1;
  const targetIds = isBulkEdit ? Array.from(historyBulkManager.selectedIds) : [historyId];

  startInlineEdit({
    tableType: 'history',
    td: td,
    tr: tr,
    colId: colId,
    rowId: historyId,
    item: it,
    initialVal: rawVal,
    onSave: (newVal) => {
      // Chuẩn hóa thụ động theo định dạng cột (SĐT, Ngày tháng, Đọc AI)
      const colDef = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26[colId] : null;
      if (colDef) {
        if (colDef.type === 'phone' && typeof formatPhoneNumber === 'function') {
          newVal = formatPhoneNumber(newVal);
        } else if (colDef.type === 'date' && typeof normalizeDateString === 'function') {
          newVal = normalizeDateString(newVal);
        } else if (colDef.type === 'ai-r' && typeof normalizeAiReadValue === 'function') {
          newVal = normalizeAiReadValue(newVal);
        }
      } else if (colId === 2 && typeof formatPhoneNumber === 'function') {
        newVal = formatPhoneNumber(newVal);
      }

      // 1. Cập nhật dữ liệu thời gian thực cho tất cả các mục tiêu được chọn
      targetIds.forEach(tId => {
        let tEntry = null;
        if (typeof currentHistoryFilteredItems !== 'undefined' && Array.isArray(currentHistoryFilteredItems)) {
          tEntry = currentHistoryFilteredItems.find(e => String(e.id) === String(tId));
        }
        if (!tEntry) {
          const activeHist = (typeof getActiveFilterHistoryList === 'function')
            ? getActiveFilterHistoryList()
            : (typeof filterHistoryList !== 'undefined' ? filterHistoryList : []);
          if (Array.isArray(activeHist)) {
            tEntry = activeHist.find(e => String(e.id) === String(tId));
          }
        }
        if (!tEntry) {
          const getHidden = (typeof getTableFilteredOutItems === 'function' ? getTableFilteredOutItems : null);
          if (getHidden) {
            tEntry = getHidden().find(e => String(e.id) === String(tId));
          }
        }

        if (tEntry && tEntry.item) {
          const itemObj = tEntry.item;
          if (!itemObj.cells) itemObj.cells = new Array(26).fill('');
          itemObj.cells[colId] = newVal;

          // Đồng bộ các thuộc tính phái sinh
          if (colId === 0) itemObj.hotelName = newVal;
          if (colId === 1) itemObj.email = newVal;
          if (colId === 2) itemObj.phone = newVal;
          if (colId === 3) itemObj.category = newVal;
          if (colId === 24) itemObj.address = newVal;

          // Nếu dòng này thuộc main dataset (như các dòng bị ẩn bảng), đồng bộ luôn
          const targetDs = (typeof hotelDataset !== 'undefined' ? hotelDataset : []);
          if (Array.isArray(targetDs)) {
            const foundMain = targetDs.find(r => r === itemObj || (itemObj.id && r.id === itemObj.id) || (itemObj.originalStt && r.originalStt === itemObj.originalStt));
            if (foundMain) {
              if (!foundMain.cells) foundMain.cells = new Array(26).fill('');
              foundMain.cells[colId] = newVal;
              if (colId === 0) foundMain.hotelName = newVal;
              if (colId === 1) foundMain.email = newVal;
              if (colId === 2) foundMain.phone = newVal;
              if (colId === 3) foundMain.category = newVal;
              if (colId === 24) foundMain.address = newVal;
            }
          }
        }
      });

      // 2. Re-render bảng lịch sử lọc và bảo toàn vị trí scroll
      const container = document.querySelector('.history-table-container');
      const scrollTop = container ? container.scrollTop : 0;
      const scrollLeft = container ? container.scrollLeft : 0;

      if (typeof renderFilterHistoryTable === 'function') renderFilterHistoryTable();

      if (container) {
        container.scrollTop = scrollTop;
        container.scrollLeft = scrollLeft;
      }

      // 3. Hiệu ứng nhấp nháy xanh xác nhận đã lưu cho tất cả các ô mục tiêu
      targetIds.forEach(tId => {
        const newTr = document.querySelector(`#historyTableBody tr[data-history-id="${tId}"]`);
        if (newTr) {
          const newTd = newTr.querySelector(`td[data-col-id="${colId}"]`);
          if (newTd) newTd.classList.add('cell-just-edited');
        }
      });

      // 4. Thông báo Toast
      if (typeof showToast === 'function') {
        const colDef = (typeof SCHEMA_26 !== 'undefined') ? SCHEMA_26[colId] : null;
        const colName = colDef ? colDef.name : `cột ${colId}`;
        if (isBulkEdit) {
          showToast(`⚡ Đã cập nhật hàng loạt cột "${colName}" cho ${targetIds.length} cơ sở được chọn trong Lịch sử lọc!`, 'success');
        } else {
          showToast('Đã lưu chỉnh sửa trong Lịch sử lọc!', 'success');
        }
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
 * KHỞI TẠO VÀ LẮNG NGHE SỰ KIỆN CHỈNH SỬA TRỰC TIẾP TRÊN TẤT CẢ CÁC BẢNG
 * Chỉ sử dụng Nhấp chuột phải (contextmenu).
 * Nhấp chuột trái để chọn dòng (do bulk-select.js xử lý).
 * Nhấp đôi hoàn toàn không kích hoạt hành động nào.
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

// Khai báo bí danh (aliases) tương thích ngược cho các module khác
window.handleMainTableContextMenu = handleMainTableContextMenu;
window.handleHistoryTableContextMenu = handleHistoryTableContextMenu;
window.handleMainTableClick = () => {}; // Vô hiệu hóa kích hoạt sửa bằng chuột trái
window.handleHistoryTableClick = () => {}; // Vô hiệu hóa kích hoạt sửa bằng chuột trái
window.handleMainTableDblClick = () => {}; // Vô hiệu hóa nhấp đôi
window.handleHistoryTableDblClick = () => {}; // Vô hiệu hóa nhấp đôi

// Tự động khởi tạo khi DOM sẵn sàng
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initInlineEditing);
  } else {
    initInlineEditing();
  }
}
