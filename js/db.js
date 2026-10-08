/**
 * INDEXEDDB STORAGE PERSISTENCE
 * Quản lý lưu trữ ngoại tuyến dữ liệu khách sạn 26 cột
 */

// KHỞI TẠO INDEXEDDB
function initIndexedDB() {
  return new Promise((resolve) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = (event) => {
      dbInstance = event.target.result;
      updateDbBadge();
      resolve(dbInstance);
    };
    request.onerror = () => resolve(null);
  });
}


// CÁC THAO TÁC LƯU TRỮ VÀ ĐỌC KHO INDEXEDDB
// INDEXED DB PERSISTENCE
async function saveToIndexedDB() {
  if (!dbInstance) await initIndexedDB();
  if (!dbInstance) {
    showToast('Trình duyệt không hỗ trợ lưu kho!', 'error');
    return;
  }
  if (hotelDataset.length === 0) {
    showToast('Chưa có dữ liệu để lưu vào kho!', 'warning');
    return;
  }

  const tx = dbInstance.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  const timestamp = new Date().toLocaleString('vi-VN');

  let saved = 0;
  hotelDataset.forEach(item => {
    store.add({
      cells: item.cells,
      hotelName: item.cells[0],
      email: item.cells[1],
      phone: item.cells[2],
      savedAt: timestamp
    });
    saved++;
  });

  tx.oncomplete = () => {
    showToast(`Đã lưu an toàn ${saved} khách sạn vào kho IndexedDB!`, 'success');
    updateDbBadge();
  };
  tx.onerror = (e) => {
    showToast('Lỗi khi lưu kho: ' + e.target.error, 'error');
  };
}

function updateDbCheckButtonState(count) {
  const btn = document.getElementById('btnRunDupCheckDb');
  if (!btn) return;
  if (count > 0) {
    btn.disabled = false;
    btn.style.opacity = '1';
    btn.style.cursor = 'pointer';
    btn.title = `Kiểm tra trùng lặp với ${count} khách sạn trong kho DB`;
  } else {
    btn.disabled = true;
    btn.style.opacity = '0.5';
    btn.style.cursor = 'not-allowed';
    btn.title = 'Kho IndexedDB đang trống - Cần lưu dữ liệu vào kho trước khi kiểm tra!';
  }
}

async function updateDbBadge() {
  if (!dbInstance) {
    updateDbCheckButtonState(0);
    return;
  }
  try {
    const tx = dbInstance.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const countReq = store.count();
    countReq.onsuccess = () => {
      const count = countReq.result || 0;
      const badge = document.getElementById('dbCountBadge');
      if (badge) badge.textContent = count;
      updateDbCheckButtonState(count);
    };
    countReq.onerror = () => {
      updateDbCheckButtonState(0);
    };
  } catch (err) {
    updateDbCheckButtonState(0);
  }
}

async function openDbModal() {
  if (!dbInstance) await initIndexedDB();
  document.getElementById('dbModal').classList.add('open');
  loadDbRecordsList();
}

function closeDbModal() {
  document.getElementById('dbModal').classList.remove('open');
}

function loadDbRecordsList() {
  const container = document.getElementById('dbRecordsList');
  if (!dbInstance) return;

  const tx = dbInstance.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);
  const request = store.getAll();

  request.onsuccess = () => {
    const records = request.result;
    if (records.length === 0) {
      container.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 30px;">Kho IndexedDB đang trống.</div>';
      return;
    }

    container.innerHTML = `
      <div style="font-size: 0.86rem; margin-bottom: 10px; font-weight: 600;">Tổng cộng: ${records.length} khách sạn đã lưu trong kho</div>
      <table style="width: 100%; border-collapse: collapse; font-size: 0.84rem;">
        <thead>
          <tr style="background: var(--bg-card-subtle);">
            <th style="padding: 8px;">ID</th>
            <th style="padding: 8px;">Tên khách sạn</th>
            <th style="padding: 8px;">Email</th>
            <th style="padding: 8px;">Phone</th>
            <th style="padding: 8px;">Thời gian lưu</th>
          </tr>
        </thead>
        <tbody>
          ${records.slice(-100).reverse().map(r => `
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid var(--border-color);">${r.id}</td>
              <td style="padding: 8px; border-bottom: 1px solid var(--border-color); font-weight: 700; color: var(--primary);">${escapeHtml(r.hotelName || '')}</td>
              <td style="padding: 8px; border-bottom: 1px solid var(--border-color);">${escapeHtml(r.email || '')}</td>
              <td style="padding: 8px; border-bottom: 1px solid var(--border-color); font-family: monospace;">${escapeHtml(r.phone || '')}</td>
              <td style="padding: 8px; border-bottom: 1px solid var(--border-color); color: var(--text-muted);">${r.savedAt}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  };
}

function loadDbIntoTable() {
  if (!dbInstance) return;
  const tx = dbInstance.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);
  const request = store.getAll();

  request.onsuccess = () => {
    const records = request.result;
    if (records.length === 0) {
      showToast('Kho dữ liệu trống!', 'warning');
      return;
    }

    hotelDataset = records.map((r, i) => ({
      id: i + 1,
      originalStt: i + 1,
      cells: r.cells,
      isSmartProtected: false,
      isSmartWarned: false,
      isSmartDual: false,
      isDup: false,
      isDupFirst: false
    }));

    originalDatasetSnapshot = JSON.parse(JSON.stringify(hotelDataset));
    dupCheckPerformed = false;
    dupStats = { total: 0, name: 0, phone: 0, email: 0 };

    updateCurrentFileNameDisplay('Kho_IndexedDB_KhachSan');
    evaluatePassiveProtectionOnDataset();
    updateGeneralStats();
    evaluateSmartFiltersOnDataset();
    populateDropdownFilters();
    applyFilters();
    updateDupUIStats();
    closeDbModal();
    switchTab('main');
    showToast(`Đã nạp ${records.length} khách sạn từ kho IndexedDB vào bảng!`, 'success');
  };
}

function clearIndexedDBRecords() {
  if (confirm('Bạn có chắc chắn muốn xóa toàn bộ dữ liệu trong kho IndexedDB?')) {
    const tx = dbInstance.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    tx.oncomplete = () => {
      showToast('Đã xóa sạch kho dữ liệu!', 'info');
      updateDbBadge();
      loadDbRecordsList();
    };
  }
}

