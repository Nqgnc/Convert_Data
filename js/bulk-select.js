/**
 * REUSABLE BULK SELECTION & BULK DELETE ENGINE
 * Module tái sử dụng quản lý chọn hàng loạt, checkbox, số lượng, nút hành động và modal xác nhận xóa
 */

class BulkSelectionManager {
  /**
   * @param {Object} options
   * @param {string} options.tableId - ID của bảng dữ liệu
   * @param {string} options.selectAllId - ID của checkbox "Chọn tất cả" trên thead
   * @param {string} options.rowCheckboxClass - Class của các checkbox từng dòng
   * @param {string[]} [options.buttonIds] - Danh sách ID nút "Xóa đã chọn" cần hiển thị/ẩn
   * @param {Function} options.getVisibleIds - Hàm trả về danh sách ID đang hiển thị trên bảng
   * @param {Function} options.onDelete - Hàm callback thực thi xóa các ID đã chọn: async (ids) => void
   * @param {string} [options.confirmTitle] - Tiêu đề modal xác nhận
   * @param {Function|string} [options.confirmMessage] - Nội dung xác nhận
   * @param {string} [options.confirmNote] - Ghi chú an toàn hoặc cảnh báo thêm trong modal
   * @param {string} [options.confirmBtnText] - Nhãn nút xác nhận xóa
   * @param {Function} [options.btnLabelTemplate] - Template nhãn nút (count) => text
   */
  constructor(options) {
    this.tableId = options.tableId;
    this.selectAllId = options.selectAllId;
    this.rowCheckboxClass = options.rowCheckboxClass;
    this.buttonIds = options.buttonIds || [];
    this.restoreButtonIds = options.restoreButtonIds || [];
    this.getVisibleIds = options.getVisibleIds || (() => []);
    this.getAllItemIds = options.getAllItemIds || null;
    this.onDelete = options.onDelete || (async () => {});
    this.confirmTitle = options.confirmTitle || 'Xác nhận xóa dữ liệu đã chọn';
    this.confirmMessage = options.confirmMessage || ((count) => `Bạn có chắc chắn muốn xóa <strong>${count}</strong> bản ghi đã chọn?`);
    this.confirmNote = options.confirmNote || '';
    this.confirmBtnText = options.confirmBtnText || '🗑️ Xác nhận xóa';
    this.btnLabelTemplate = options.btnLabelTemplate || ((count) => `🗑️ Xóa đã chọn (${count})`);
    this.restoreBtnLabelTemplate = options.restoreBtnLabelTemplate || ((count) => `↩️ Khôi phục đã chọn (${count})`);
    
    // Lưu trữ các ID đang được chọn dưới dạng Set
    this.selectedIds = new Set();

    // Tự động thiết lập lắng nghe sự kiện click trên dòng để tick chọn
    if (typeof window !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.setupRowClickDelegation());
      } else {
        setTimeout(() => this.setupRowClickDelegation(), 0);
      }
    }
  }

  // Lắng nghe sự kiện click trên bảng: click vào bất kỳ vị trí trên dòng (trừ ô thao tác và map) sẽ tick dòng
    // Đặt trạng thái chọn cho 1 dòng (cập nhật Set và giao diện nhanh cho thao tác kéo chuột)
  setRowSelection(id, isChecked) {
    const strId = String(id);
    if (isChecked) {
      this.selectedIds.add(strId);
    } else {
      this.selectedIds.delete(strId);
    }
    const table = document.getElementById(this.tableId);
    if (table) {
      const rowCheckboxes = table.querySelectorAll(`.${this.rowCheckboxClass}[data-id="${id}"]`);
      rowCheckboxes.forEach(cb => {
        cb.checked = isChecked;
        const tr = cb.closest('tr');
        if (tr) tr.classList.toggle('is-row-selected', isChecked);
      });
    }
  }

  // Lắng nghe sự kiện click & kéo chuột (drag-to-select) trên bảng để chọn/bỏ chọn hàng loạt
  setupRowClickDelegation() {
    const table = document.getElementById(this.tableId);
    if (!table || table._hasRowClickDelegation) return;
    table._hasRowClickDelegation = true;

    this.isDragging = false;
    this.dragInitiated = false;
    this.dragTargetState = false;
    this.startRowIndex = -1;
    this.lastRowIndex = -1;
    this.initialSelectedState = new Map();
    this.justDragged = false;

    // 1. MOUSE DOWN: Bắt đầu theo dõi kéo chọn chuột
    table.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return; // Chỉ nhận chuột trái

      if (e.target.closest('button, a, select, textarea, .inline-cell-editor, .is-editing, .virtual-spacer')) {
        return;
      }

      const td = e.target.closest('td');
      if (!td) return;

      if (
        td.classList.contains('col-action') ||
        td.classList.contains('history-col-action') ||
        td.classList.contains('col-maps') ||
        td.classList.contains('history-col-maps') ||
        td.querySelector('a.cell-link') ||
        td.querySelector('button')
      ) {
        return;
      }

      const tr = td.closest('tr');
      if (!tr || tr.closest('thead') || !tr.parentElement || tr.classList.contains('virtual-spacer')) return;

      const cb = tr.querySelector(`.${this.rowCheckboxClass}`);
      if (!cb) return;

      const id = cb.getAttribute('data-id');
      if (!id) return;

      let rowIndex = tr.hasAttribute('data-index') ? parseInt(tr.getAttribute('data-index'), 10) : -1;
      if (rowIndex === -1) {
        const allRows = Array.from(tr.parentElement.querySelectorAll('tr:not(.virtual-spacer)'));
        rowIndex = allRows.indexOf(tr);
      }
      if (rowIndex === -1) return;

      const currentSelected = this.isSelected(id);
      const targetState = !currentSelected;

      this.dragInitiated = true;
      this.isDragging = false;
      this.dragTargetState = targetState;
      this.startRowIndex = rowIndex;
      this.lastRowIndex = rowIndex;
      this.initialSelectedState = new Map();

      // Chỉ lưu trữ trạng thái của các dòng đang render trong DOM
      const renderedRows = tr.parentElement.querySelectorAll('tr:not(.virtual-spacer)');
      renderedRows.forEach(r => {
        const rCb = r.querySelector(`.${this.rowCheckboxClass}`);
        if (rCb) {
          const rId = rCb.getAttribute('data-id');
          if (rId) this.initialSelectedState.set(rId, this.isSelected(rId));
        }
      });
    });

    // 2. MOUSE OVER: Kéo chuột qua các dòng khác (Tối ưu 60 FPS với requestAnimationFrame)
    table.addEventListener('mouseover', (e) => {
      if (!this.dragInitiated) return;
      if ((e.buttons & 1) !== 1) {
        this.endDragSelection();
        return;
      }

      const td = e.target.closest('td');
      if (!td) return;

      const tr = td.closest('tr');
      if (!tr || tr.closest('thead') || !tr.parentElement || tr.classList.contains('virtual-spacer')) return;

      let currIndex = tr.hasAttribute('data-index') ? parseInt(tr.getAttribute('data-index'), 10) : -1;
      if (currIndex === -1) {
        const allRows = Array.from(tr.parentElement.querySelectorAll('tr:not(.virtual-spacer)'));
        currIndex = allRows.indexOf(tr);
      }
      if (currIndex === -1 || currIndex === this.lastRowIndex) return;

      if (!this.isDragging) {
        if (currIndex !== this.startRowIndex) {
          this.isDragging = true;
          document.body.classList.add('is-drag-selecting');
          // Áp dụng cho dòng bắt đầu
          const startTr = tr.parentElement.querySelector(`tr[data-index="${this.startRowIndex}"]`) || tr;
          const startCb = startTr ? startTr.querySelector(`.${this.rowCheckboxClass}`) : null;
          if (startCb) {
            const sId = startCb.getAttribute('data-id');
            if (sId) this.setRowSelection(sId, this.dragTargetState);
          }
        } else {
          return;
        }
      }

      this.lastRowIndex = currIndex;

      if (this.dragRafId) cancelAnimationFrame(this.dragRafId);
      this.dragRafId = requestAnimationFrame(() => {
        const minIdx = Math.min(this.startRowIndex, currIndex);
        const maxIdx = Math.max(this.startRowIndex, currIndex);

        const renderedRows = tr.parentElement.querySelectorAll('tr:not(.virtual-spacer)');
        renderedRows.forEach(r => {
          const rCb = r.querySelector(`.${this.rowCheckboxClass}`);
          if (!rCb) return;
          const rId = rCb.getAttribute('data-id');
          if (!rId) return;

          let idx = r.hasAttribute('data-index') ? parseInt(r.getAttribute('data-index'), 10) : -1;
          if (idx === -1) return;

          if (idx >= minIdx && idx <= maxIdx) {
            if (this.isSelected(rId) !== this.dragTargetState) {
              this.setRowSelection(rId, this.dragTargetState);
            }
          } else {
            if (this.initialSelectedState.has(rId)) {
              const orig = this.initialSelectedState.get(rId);
              if (this.isSelected(rId) !== orig) {
                this.setRowSelection(rId, orig);
              }
            }
          }
        });

        // Cập nhật nhãn số lượng trên các nút hành động
        const count = this.selectedIds.size;
        this.buttonIds.forEach(btnId => {
          const btn = document.getElementById(btnId);
          if (btn) {
            btn.style.display = count > 0 ? 'inline-flex' : 'none';
            btn.innerHTML = this.btnLabelTemplate(count);
          }
        });
        this.restoreButtonIds.forEach(btnId => {
          const btn = document.getElementById(btnId);
          if (btn) {
            btn.style.display = count > 0 ? 'inline-flex' : 'none';
            btn.innerHTML = this.restoreBtnLabelTemplate(count);
          }
        });
      });
    });

    // 3. MOUSE UP TRÊN WINDOW: Kết thúc kéo chọn
    window.addEventListener('mouseup', () => {
      this.endDragSelection();
    });

    // 4. CLICK DELEGATION: Xử lý click đơn khi không kéo chuột
    table.addEventListener('click', (e) => {
      if (this.justDragged) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (window.getSelection && window.getSelection().toString().trim().length > 0) {
        return;
      }

      if (e.target.closest('button, a, input, select, textarea, label')) {
        return;
      }

      const td = e.target.closest('td');
      if (!td) return;

      if (td.classList.contains('is-editing') || td.querySelector('.inline-cell-editor')) {
        return;
      }

      if (
        td.classList.contains('col-action') ||
        td.classList.contains('history-col-action') ||
        td.classList.contains('col-maps') ||
        td.classList.contains('history-col-maps') ||
        td.querySelector('a.cell-link') ||
        td.querySelector('button')
      ) {
        return;
      }

      const tr = td.closest('tr');
      if (!tr) return;

      const cb = tr.querySelector(`.${this.rowCheckboxClass}`);
      if (!cb) return;

      const id = cb.getAttribute('data-id');
      if (!id) return;

      // NẾU Ô LÀ EDITABLE-CELL:
      // Kích hoạt chỉnh sửa trực tiếp bằng nhấp chuột trái đơn (cho cả dòng đang chọn và chưa chọn)
      if (td.classList.contains('editable-cell')) {
        if (this.tableId === 'dataTable') {
          if (typeof handleMainTableClick === 'function') {
            handleMainTableClick(e);
          } else if (typeof handleMainTableContextMenu === 'function') {
            handleMainTableContextMenu(e);
          }
        } else if (this.tableId === 'historyTable') {
          if (typeof handleHistoryTableClick === 'function') {
            handleHistoryTableClick(e);
          } else if (typeof handleHistoryTableContextMenu === 'function') {
            handleHistoryTableContextMenu(e);
          }
        }
        return;
      }

      const willBeChecked = !this.isSelected(id);
      this.toggleRow(id, willBeChecked);
    });
  }

  endDragSelection() {
    if (!this.dragInitiated) return;
    if (this.isDragging) {
      this.justDragged = true;
      setTimeout(() => { this.justDragged = false; }, 120);
      this.syncUI();
    }
    this.dragInitiated = false;
    this.isDragging = false;
    this.startRowIndex = -1;
    this.lastRowIndex = -1;
    this.initialSelectedState.clear();
    document.body.classList.remove('is-drag-selecting');
  }

  // Lấy số lượng bản ghi đang chọn
  getSelectedCount() {
    return this.selectedIds.size;
  }

  // Lấy mảng ID đang chọn
  getSelectedIds() {
    return Array.from(this.selectedIds);
  }

  // Kiểm tra 1 ID có đang được chọn không
  isSelected(id) {
    return this.selectedIds.has(String(id));
  }

  // Tích chọn hoặc bỏ chọn một dòng
  toggleRow(id, isChecked) {
    const strId = String(id);
    if (isChecked) {
      this.selectedIds.add(strId);
    } else {
      this.selectedIds.delete(strId);
    }
    this.syncUI();
  }

  // Tích chọn hoặc bỏ chọn tất cả các dòng đang hiển thị
  toggleSelectAll(isChecked) {
    const visibleIds = this.getVisibleIds().map(String);
    if (isChecked) {
      visibleIds.forEach(id => this.selectedIds.add(id));
    } else {
      visibleIds.forEach(id => this.selectedIds.delete(id));
    }
    this.syncUI();
  }

  // Xóa trắng toàn bộ lựa chọn
  clearSelection() {
    this.selectedIds.clear();
    this.syncUI();
  }

  // Đồng bộ trạng thái checkbox hàng và nút hành động trên giao diện
  syncUI() {
    if (typeof this.getAllItemIds === 'function') {
      const allItemIds = this.getAllItemIds();
      if (Array.isArray(allItemIds)) {
        const validSet = new Set(allItemIds.map(String));
        for (const id of this.selectedIds) {
          if (!validSet.has(id)) {
            this.selectedIds.delete(id);
          }
        }
      }
    }

    const visibleIds = this.getVisibleIds().map(String);
    const count = this.selectedIds.size;

    // Cập nhật số đếm trên tab "DL được chọn" của bảng chính
    if (this.tableId === 'dataTable') {
      const countSelectedElem = document.getElementById('countSelected');
      if (countSelectedElem) {
        countSelectedElem.textContent = count.toLocaleString();
      }
    }

    // 1. Cập nhật checkbox chọn tất cả trên thead
    const selectAllEl = document.getElementById(this.selectAllId);
    if (selectAllEl) {
      if (visibleIds.length === 0) {
        selectAllEl.checked = false;
        selectAllEl.indeterminate = false;
        selectAllEl.disabled = true;
      } else {
        selectAllEl.disabled = false;
        const visibleSelectedCount = visibleIds.filter(id => this.selectedIds.has(id)).length;
        if (visibleSelectedCount === 0) {
          selectAllEl.checked = false;
          selectAllEl.indeterminate = false;
        } else if (visibleSelectedCount === visibleIds.length) {
          selectAllEl.checked = true;
          selectAllEl.indeterminate = false;
        } else {
          selectAllEl.checked = false;
          selectAllEl.indeterminate = true;
        }
      }
    }

    // 2. Cập nhật checkbox của từng dòng trong tbody
    const rowCheckboxes = document.querySelectorAll(`.${this.rowCheckboxClass}`);
    rowCheckboxes.forEach(cb => {
      const id = cb.getAttribute('data-id');
      const isChecked = this.selectedIds.has(String(id));
      cb.checked = isChecked;
      const tr = cb.closest('tr');
      if (tr) {
        tr.classList.toggle('is-row-selected', isChecked);
      }
    });

    // 3. Cập nhật các nút "Xóa đã chọn"
    this.buttonIds.forEach(btnId => {
      const btn = document.getElementById(btnId);
      if (btn) {
        if (count > 0) {
          btn.style.display = 'inline-flex';
          btn.innerHTML = this.btnLabelTemplate(count);
        } else {
          btn.style.display = 'none';
        }
      }
    });

    // 4. Cập nhật các nút "Khôi phục đã chọn" (nếu có)
    if (typeof updateConfirmBatchEditBtn === 'function') {
      updateConfirmBatchEditBtn();
    }

    this.restoreButtonIds.forEach(btnId => {
      const btn = document.getElementById(btnId);
      if (btn) {
        if (count > 0) {
          btn.style.display = 'inline-flex';
          btn.innerHTML = this.restoreBtnLabelTemplate(count);
        } else {
          btn.style.display = 'none';
        }
      }
    });
  }

  // Mở popup xác nhận xóa
  promptDelete() {
    const count = this.selectedIds.size;
    if (count === 0) {
      if (typeof showToast === 'function') {
        showToast('Vui lòng chọn ít nhất một bản ghi để xóa!', 'info');
      }
      return;
    }

    const modal = document.getElementById('bulkDeleteConfirmModal');
    if (!modal) {
      if (confirm(`Bạn có chắc chắn muốn xóa ${count} bản ghi đã chọn không?`)) {
        this.executeDelete();
      }
      return;
    }

    const titleEl = document.getElementById('bulkDeleteModalTitle');
    const msgEl = document.getElementById('bulkDeleteModalMessage');
    const noteEl = document.getElementById('bulkDeleteModalExtraNote');
    const btnExecute = document.getElementById('btnConfirmBulkDeleteExecute');

    if (titleEl) titleEl.textContent = this.confirmTitle;
    if (msgEl) {
      msgEl.innerHTML = typeof this.confirmMessage === 'function'
        ? this.confirmMessage(count)
        : `Bạn có chắc chắn muốn xóa <strong style="color: var(--danger); font-size: 1.05rem;">${count}</strong> bản ghi đã chọn?`;
    }
    if (noteEl) {
      if (this.confirmNote) {
        noteEl.innerHTML = this.confirmNote;
        noteEl.style.display = 'block';
      } else {
        noteEl.style.display = 'none';
      }
    }

    if (btnExecute) {
      btnExecute.textContent = this.confirmBtnText;
      btnExecute.onclick = () => {
        closeBulkDeleteModal();
        this.executeDelete();
      };
    }

    modal.classList.add('open');
  }

  // Thực thi xóa
  async executeDelete() {
    const ids = this.getSelectedIds();
    if (ids.length === 0) return;
    try {
      await this.onDelete(ids);
      this.clearSelection();
    } catch (err) {
      console.error('Lỗi khi thực thi xóa hàng loạt:', err);
      if (typeof showToast === 'function') {
        showToast('Có lỗi xảy ra khi xóa các bản ghi đã chọn!', 'danger');
      }
    }
  }
}

/**
 * Đóng modal xác nhận xóa hàng loạt
 */
function closeBulkDeleteModal() {
  const modal = document.getElementById('bulkDeleteConfirmModal');
  if (modal) {
    modal.classList.remove('open');
  }
}
