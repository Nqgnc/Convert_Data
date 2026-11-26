/**
 * APPLICATION ENTRY POINT & EVENT LISTENERS
 * Khởi động ứng dụng, thiết lập lắng nghe sự kiện kéo thả và giao diện
 */

function initDropzone() {
  const dropzone = document.getElementById('dropzone');
  if (!dropzone) return;

  ['dragenter', 'dragover'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.add('drag-over');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove('drag-over');
    }, false);
  });

  dropzone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0) {
      processUploadedFile(files[0]);
    }
  });
}

// KHỞI CHẠY KHI DOM SẴN SÀNG
window.addEventListener('DOMContentLoaded', () => {
  initIndexedDB();
  initProvinceList();
  if (typeof populateCategoryDropdown === 'function') populateCategoryDropdown();
  initDropzone();

  // Khôi phục trạng thái Giao diện Sáng / Tối đã lưu
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    document.body.setAttribute('data-theme', 'dark');
    const themeBtn = document.getElementById('themeBtn');
    if (themeBtn) themeBtn.textContent = '☀️';
  }

  // Khôi phục lựa chọn số dòng / trang
  const pageSizeSelect = document.getElementById('pageSizeSelect');
  if (pageSizeSelect) {
    if (pageSize >= 999999) {
      pageSizeSelect.value = 'all';
    } else {
      pageSizeSelect.value = String(pageSize);
    }
  }

  // Khôi phục trạng thái Ghim cố định tên trong Lịch sử lọc
  if (typeof updateHistoryStickyUI === 'function') {
    updateHistoryStickyUI();
  }

  // Khôi phục hiển thị số lượng cột bảo vệ thụ động
  if (typeof updatePassiveProtectButtonUI === 'function') {
    updatePassiveProtectButtonUI();
  }

  // Cập nhật trạng thái lựa chọn Xóa thường / Xóa thông minh
  if (typeof updateDupDeleteDropdownUI === 'function') {
    updateDupDeleteDropdownUI();
  }

  // Khôi phục hiển thị số lượng cột hiển thị chủ động & cập nhật split buttons
  if (typeof updateActiveDisplayButtonUI === 'function') {
    updateActiveDisplayButtonUI();
  }
  if (typeof updateExportSplitButtonUI === 'function') {
    updateExportSplitButtonUI();
  }
});

// LẮNG NGHE PHÍM ESCAPE ĐỂ ĐÓNG MODAL HIỂN THỊ CHỦ ĐỘNG
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const modal = document.getElementById('activeDisplayModal');
    if (modal && modal.classList.contains('open')) {
      if (typeof closeActiveDisplayModal === 'function') closeActiveDisplayModal();
    }
  }
});
