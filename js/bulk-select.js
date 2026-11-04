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
  setupRowClickDelegation() {
    const table = document.getElementById(this.tableId);
    if (!table || table._hasRowClickDelegation) return;
    table._hasRowClickDelegation = true;

    table.addEventListener('click', (e) => {
      // 1. Bỏ qua nếu người dùng đang bôi đen chọn văn bản
      if (window.getSelection && window.getSelection().toString().trim().length > 0) {
        return;
      }

      // 2. Bỏ qua nếu click trực tiếp vào nút, link, input, select...
      if (e.target.closest('button, a, input, select, textarea, label')) {
        return;
      }

      // 3. Tìm ô td được click
      const td = e.target.closest('td');
      if (!td) return;

      // Bỏ qua nếu ô đang ở chế độ chỉnh sửa trực tiếp (inline editing)
      if (td.classList.contains('is-editing') || td.querySelector('.inline-cell-editor')) {
        return;
      }

      // 4. Bỏ qua nếu click trúng ô Thao tác hoặc ô Bản đồ (Maps)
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

      // 5. Tìm dòng tr tương ứng
      const tr = td.closest('tr');
      if (!tr) return;

      // 6. Tìm checkbox của dòng
      const cb = tr.querySelector(`.${this.rowCheckboxClass}`);
      if (!cb) return;

      const id = cb.getAttribute('data-id');
      if (!id) return;

      // Đảo ngược trạng thái chọn của dòng
      const willBeChecked = !this.isSelected(id);
      this.toggleRow(id, willBeChecked);
    });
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
