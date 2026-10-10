/**
 * TABLE RENDERING & UI PRESENTATION ENGINE
 * Hiển thị bảng 26 cột, phân trang, ghim cột, thống kê tổng quát, xem chi tiết hàng
 */

// ========================================================
// ĐIỀU HƯỚNG TAB & GHIM CỘT ĐẦU TIÊN (STICKY MODE)
// ========================================================
// TAB SWITCH
function switchTab(tabKey) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

  const target = document.getElementById(`tab-${tabKey}`);
  if (target) target.classList.add('active');

  const buttons = document.querySelectorAll('.nav-btn');
  buttons.forEach(btn => {
    if (btn.getAttribute('onclick')?.includes(`'${tabKey}'`)) {
      btn.classList.add('active');
    }
  });
}

// TOGGLE STICKY COLUMNS
function toggleStickyMode() {
  const container = document.getElementById('tableContainer');
  const btn = document.getElementById('stickyToggleBtn');
  isStickyEnabled = !isStickyEnabled;

  if (isStickyEnabled) {
    container.classList.add('table-sticky');
    btn.textContent = '📌 Ghim cột Tên: BẬT';
    btn.classList.remove('btn-danger');
    btn.classList.add('btn-subtle');
    showToast('Đã BẬT ghim cố định cột Tên & STT', 'info');
  } else {
    container.classList.remove('table-sticky');
    btn.textContent = '🔓 Ghim cột Tên: TẮT';
    btn.classList.remove('btn-subtle');
    btn.classList.add('btn-danger');
    showToast('Đã TẮT ghim cột. Bạn có thể cuộn toàn bộ bảng tự do', 'info');
  }
}


// ========================================================
// GENERAL STATS (TOTAL, PHONES, EMAIL X, ZALO X, AI READS)
// ========================================================
// GENERAL STATS (TOTAL, PHONES, EMAIL X, ZALO X, AI READS)
// ========================================================
function updateGeneralStats() {
  let validPhoneCount = 0;
  let emailSendCount = 0;
  let zaloSendCount = 0;

  hotelDataset.forEach(item => {
    const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
    if (phone && phone.length >= 8) validPhoneCount++;
    if (item.cells[7] === 'x' || item.cells[8]) emailSendCount++;
    if (item.cells[15] === 'x' || item.cells[16]) zaloSendCount++;
  });

  const total = hotelDataset.length;
  document.getElementById('statTotal').textContent = total.toLocaleString();
  document.getElementById('statPhone').textContent = validPhoneCount.toLocaleString();
  document.getElementById('statEmail').textContent = emailSendCount.toLocaleString();
  document.getElementById('statZalo').textContent = zaloSendCount.toLocaleString();

  const dupCardElem = document.getElementById('statDuplicates');
  if (dupCardElem) {
    if (dupCheckPerformed) {
      dupCardElem.textContent = dupStats.total.toLocaleString();
      dupCardElem.style.color = dupStats.total > 0 ? 'var(--danger)' : 'var(--text-main)';
    } else {
      dupCardElem.textContent = 'Chưa KT';
      dupCardElem.style.color = 'var(--text-muted)';
    }
  }

  const passiveProtectedCount = hotelDataset.filter(i => i.isPassiveProtected).length;
  const statPassiveElem = document.getElementById('statPassiveProtected');
  if (statPassiveElem) statPassiveElem.textContent = passiveProtectedCount.toLocaleString();

  const countPassiveElem = document.getElementById('countPassiveProtected');
  if (countPassiveElem) countPassiveElem.textContent = passiveProtectedCount.toLocaleString();

  document.getElementById('countAll').textContent = total;
  document.getElementById('countDup').textContent = dupCheckPerformed ? dupStats.total : 0;
  document.getElementById('countEmailX').textContent = emailSendCount;
  document.getElementById('countZaloX').textContent = zaloSendCount;

  const aiReadCount = hotelDataset.filter(i => (i.cells[13] || i.cells[21])).length;
  document.getElementById('countAiRead').textContent = aiReadCount;

  document.getElementById('statsGrid').style.display = total > 0 ? 'grid' : 'none';
  document.getElementById('filterBar').style.display = total > 0 ? 'flex' : 'none';
}

// ALIAS FOR BACKWARD COMPATIBILITY

// ========================================================
// RENDER TABLE WITH SHIELD & WARNING BADGES
// ========================================================
// RENDER TABLE WITH SHIELD & WARNING BADGES
// ========================================================
function renderTable() {
  const emptyState = document.getElementById('emptyState');
  const table = document.getElementById('dataTable');
  const paginationBar = document.getElementById('paginationBar');
  const thead = document.getElementById('tableHead');
  const tbody = document.getElementById('tableBody');

  if (displayedDataset.length === 0) {
    emptyState.style.display = 'flex';
    table.style.display = 'none';
    paginationBar.style.display = 'none';
    emptyState.querySelector('div:nth-child(2)').textContent = 'Không tìm thấy khách sạn nào khớp với bộ lọc.';
    return;
  }

  emptyState.style.display = 'none';
  table.style.display = 'table';
  paginationBar.style.display = 'flex';

  let headerHtml = `
    <tr>
      <th class="col-stt" style="width: 65px; min-width: 65px; text-align: center;">STT</th>
      <th class="col-hotel-name" style="width: 250px; min-width: 250px;">
        <span class="th-badge b-base">Cơ bản</span><br>
        Tên khách sạn
      </th>
  `;

  for (let i = 1; i < 26; i++) {
    const col = SCHEMA_26[i];
    let badgeClass = 'b-base';
    if (col.group === 'email') badgeClass = 'b-email';
    else if (col.group === 'zalo') badgeClass = 'b-zalo';
    else if (col.group === 'extra') badgeClass = 'b-extra';

    headerHtml += `
      <th style="min-width: ${col.width};">
        <span class="th-badge ${badgeClass}">${col.badge}</span><br>
        ${col.name}
      </th>
    `;
  }

  headerHtml += `<th style="width: 125px; min-width: 125px; text-align: center;">Thao tác</th></tr>`;
  thead.innerHTML = headerHtml;

  const totalRows = displayedDataset.length;
  const currentLimit = (pageSize === 'all' || pageSize >= 999999) ? (totalRows || 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  const startIndex = (currentPage - 1) * currentLimit;
  const endIndex = Math.min(startIndex + currentLimit, totalRows);
  const pageRows = displayedDataset.slice(startIndex, endIndex);

  tbody.innerHTML = pageRows.map((row, idx) => {
    const rowNum = startIndex + idx + 1;
    const displayStt = row.originalStt || rowNum;
    const isDup = row.isDup;
    const isDual = !!row.isSmartDual;
    const isProtected = row.isSmartProtected && !isDual;
    const isWarned = row.isSmartWarned && !row.isSmartProtected;
    const isPassiveProtected = !!row.isPassiveProtected;
    const hotelName = row.cells[0] || '(Chưa có tên)';

    let trClasses = [];
    if (isDup) trClasses.push('is-duplicate');
    if (row.isDupFirst) trClasses.push('is-duplicate-first');
    if (isPassiveProtected) trClasses.push('is-passive-protected');
    if (isDual) {
      trClasses.push('is-smart-dual');
    } else if (isProtected) {
      trClasses.push('is-smart-protected');
    } else if (isWarned) {
      trClasses.push('is-smart-warned');
    }

    // Status badge next to hotel name
    let statusBadge = '';
    if (isDual) {
      statusBadge = `<span class="badge-dual-shield-warn" title="Được bảo vệ bởi: '${escapeHtml(row.matchedProtectKw)}' (Dính cảnh báo: ${escapeHtml(row.matchedWarnKw)} - Ưu tiên bảo vệ, tuyệt đối không bị xóa)">🛡️⚠️ Bảo vệ</span>`;
    } else if (isProtected) {
      statusBadge = `<span class="badge-shield" title="Được bảo vệ tuyệt đối bởi từ khóa: '${escapeHtml(row.matchedProtectKw)}'">🛡️ Bảo vệ</span>`;
    } else if (isWarned) {
      statusBadge = `<span class="badge-warn-delete" title="Cảnh báo khớp từ khóa vi phạm: '${escapeHtml(row.matchedWarnKw)}'">⚠️ ${escapeHtml(row.matchedWarnKw)}</span>`;
    }

    // Khiên bảo vệ thụ động ở ô STT
    let sttShieldHtml = '';
    if (isPassiveProtected) {
      const reasonTooltip = (row.passiveProtectReasons && row.passiveProtectReasons.length > 0)
        ? row.passiveProtectReasons.join('\n• ')
        : 'Có dữ liệu tại 5 cột tương tác/báo giá';
      sttShieldHtml = `<div class="badge-stt-shield" title="🛡️ BẢO VỆ THỤ ĐỘNG TỐI CAO (KHÔNG THỂ XÓA)&#10;Có dữ liệu tại:&#10;• ${escapeHtml(reasonTooltip)}">🛡️</div>`;
    }

    // Cảnh báo trùng lặp ở ô STT
    let dupSttWarning = '';
    if (row.isDup) {
      if (row.isDupDb) {
        dupSttWarning = `<span class="stt-dup-warning stt-dup-db-warning" title="⚠️ Dữ liệu này bị trùng với bản ghi trong kho IndexedDB">⚠️ Trùng kho DB</span>`;
      } else {
        const firstRef = row.dupNameFirstStt || row.dupPhoneFirstStt || row.dupEmailFirstStt || '';
        dupSttWarning = `<span class="stt-dup-warning" title="Dòng trùng lặp (Đứng sau cơ sở gốc #${firstRef})">⚠️ Trùng${firstRef ? ' #' + firstRef : ''}</span>`;
      }
    } else if (row.isDupFirst) {
      dupSttWarning = `<span class="stt-dup-first" title="Cơ sở gốc đầu tiên (Có các dòng trùng đứng sau)">⭐ Gốc #${displayStt}</span>`;
    }

    // Nhãn trùng lặp đằng sau Tên nhà cung cấp
    let nameDupTag = '';
    if (row.isDup && row.isDupDb && row.dupDbName) {
      nameDupTag = ` <span class="badge-dup-tag badge-dup-db-tag" title="Trùng Tên cơ sở với dữ liệu trong kho DB">[Trùng kho DB]</span>`;
    } else if (row.dupNameFirstStt && row.isDup) {
      nameDupTag = ` <span class="badge-dup-tag" title="Trùng Tên cơ sở với cơ sở gốc tại STT #${row.dupNameFirstStt}">[Trùng #${row.dupNameFirstStt}]</span>`;
    } else if (row.hasDupNameFollowers) {
      nameDupTag = ` <span class="badge-dup-orig-tag" title="Tên cơ sở gốc đầu tiên tại STT #${displayStt}">[Gốc #${displayStt}]</span>`;
    }

    let rowHtml = `
      <tr class="${trClasses.join(' ')}">
        <td class="col-stt" style="text-align: center; font-weight: 700; color: var(--text-muted);">
          <div class="stt-cell-content">
            ${sttShieldHtml}
            <span class="stt-num-text">${displayStt}</span>
            ${dupSttWarning}
          </div>
        </td>
        <td class="col-hotel-name">
          <div class="hotel-name-cell" title="${escapeHtml(hotelName)}">
            <span>🏨</span>
            <span style="overflow: hidden; text-overflow: ellipsis;">${escapeHtml(hotelName)}</span>
            ${nameDupTag}
            ${statusBadge}
          </div>
        </td>
    `;

    for (let colId = 1; colId < 26; colId++) {
      const colDef = SCHEMA_26[colId];
      const val = row.cells[colId] || '';

      if (!val) {
        rowHtml += `<td style="text-align: center;"><span class="cell-empty">-</span></td>`;
        continue;
      }

      if (colDef.type === 'phone') {
        let phoneDupTag = '';
        if (row.isDup && row.isDupDb && row.dupDbPhone) {
          phoneDupTag = ` <span class="badge-dup-tag badge-dup-db-tag" title="Trùng số Phone với dữ liệu trong kho DB">[Trùng kho DB]</span>`;
        } else if (row.dupPhoneFirstStt && row.isDup) {
          phoneDupTag = ` <span class="badge-dup-tag" title="Trùng số Phone với cơ sở gốc tại STT #${row.dupPhoneFirstStt}">[Trùng #${row.dupPhoneFirstStt}]</span>`;
        } else if (row.hasDupPhoneFollowers) {
          phoneDupTag = ` <span class="badge-dup-orig-tag" title="Số Phone gốc đầu tiên tại STT #${displayStt}">[Gốc #${displayStt}]</span>`;
        }
        rowHtml += `<td><span class="cell-phone">${escapeHtml(val)}</span>${phoneDupTag}</td>`;
      } else if (colDef.type === 'email') {
        let emailDupTag = '';
        if (row.isDup && row.isDupDb && row.dupDbEmail) {
          emailDupTag = ` <span class="badge-dup-tag badge-dup-db-tag" title="Trùng Email với dữ liệu trong kho DB">[Trùng kho DB]</span>`;
        } else if (row.dupEmailFirstStt && row.isDup) {
          emailDupTag = ` <span class="badge-dup-tag" title="Trùng Email với cơ sở gốc tại STT #${row.dupEmailFirstStt}">[Trùng #${row.dupEmailFirstStt}]</span>`;
        } else if (row.hasDupEmailFollowers) {
          emailDupTag = ` <span class="badge-dup-orig-tag" title="Email gốc đầu tiên tại STT #${displayStt}">[Gốc #${displayStt}]</span>`;
        }
        rowHtml += `<td><div class="cell-text-truncated" title="${escapeHtml(val)}">${escapeHtml(val)}${emailDupTag}</div></td>`;
      } else if (colDef.type === 'date') {
        rowHtml += `<td><span class="cell-date">📅 ${escapeHtml(val)}</span></td>`;
      } else if (colDef.type === 'mark') {
        rowHtml += `<td style="text-align: center;"><span class="cell-mark-x">✓</span></td>`;
      } else if (colDef.type === 'cat') {
        rowHtml += `<td><span class="cell-cat">${escapeHtml(val)}</span></td>`;
      } else if (colDef.type === 'staff') {
        rowHtml += `<td><span class="cell-staff">👤 ${escapeHtml(val)}</span></td>`;
      } else if (colDef.type === 'ai-r') {
        rowHtml += `<td><span class="cell-ai-read">🤖 ${escapeHtml(val)}</span></td>`;
      } else if (colDef.type === 'ai-c') {
        rowHtml += `<td><span class="cell-ai-chk">✨ ${escapeHtml(val)}</span></td>`;
      } else if (colDef.type === 'url' && val.startsWith('http')) {
        rowHtml += `<td><a class="cell-link" href="${escapeHtml(val)}" target="_blank" rel="noreferrer">📍 Mở Maps</a></td>`;
      } else {
        rowHtml += `<td><div class="cell-text-truncated" title="${escapeHtml(val)}">${escapeHtml(val)}</div></td>`;
      }
    }

    rowHtml += `
      <td style="text-align: center; white-space: nowrap;">
        <div style="display: inline-flex; gap: 5px; justify-content: center; align-items: center;">
          <button type="button" class="btn-view-row" onclick="openRowDetail(${row.id})" title="Xem đầy đủ 26 trường">
            👁️ Xem
          </button>
          <button type="button" class="btn-delete-row" onclick="deleteTableRow(${row.id})" title="Xóa dòng này khỏi bảng dữ liệu">
            🗑️ Xóa
          </button>
        </div>
      </td>
    </tr>`;

    return rowHtml;
  }).join('');

  const pageStartEl = document.getElementById('pageStart');
  if (pageStartEl) pageStartEl.textContent = totalRows === 0 ? '0' : (startIndex + 1).toLocaleString();

  const pageEndEl = document.getElementById('pageEnd');
  if (pageEndEl) pageEndEl.textContent = endIndex.toLocaleString();

  const pageTotalEl = document.getElementById('pageTotal');
  if (pageTotalEl) pageTotalEl.textContent = totalRows.toLocaleString();

  const pageCurrentEl = document.getElementById('pageCurrent');
  if (pageCurrentEl) pageCurrentEl.textContent = `${currentPage} / ${totalPages}`;

  const pageJumpInput = document.getElementById('pageJumpInput');
  if (pageJumpInput) {
    pageJumpInput.value = currentPage;
    pageJumpInput.max = totalPages;
  }

  const pageTotalPages = document.getElementById('pageTotalPages');
  if (pageTotalPages) pageTotalPages.textContent = totalPages.toLocaleString();

  const pageSizeSelect = document.getElementById('pageSizeSelect');
  if (pageSizeSelect) {
    if (pageSize >= 999999) {
      pageSizeSelect.value = 'all';
    } else {
      pageSizeSelect.value = String(pageSize);
    }
  }

  const btnFirstPage = document.getElementById('btnFirstPage');
  if (btnFirstPage) btnFirstPage.disabled = currentPage <= 1;

  const btnPrevPage = document.getElementById('btnPrevPage');
  if (btnPrevPage) btnPrevPage.disabled = currentPage <= 1;

  const btnNextPage = document.getElementById('btnNextPage');
  if (btnNextPage) btnNextPage.disabled = currentPage >= totalPages;

  const btnLastPage = document.getElementById('btnLastPage');
  if (btnLastPage) btnLastPage.disabled = currentPage >= totalPages;
}

function changePage(delta) {
  const totalRows = displayedDataset.length;
  if (totalRows === 0) return;
  const currentLimit = (pageSize === 'all' || pageSize >= 999999) ? (totalRows || 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  currentPage += delta;
  if (currentPage < 1) currentPage = 1;
  if (currentPage > totalPages) currentPage = totalPages;
  renderTable();
  const tableContainer = document.getElementById('tableContainer');
  if (tableContainer) tableContainer.scrollTop = 0;
}

function goToPage(targetPage) {
  const totalRows = displayedDataset.length;
  if (totalRows === 0) return;
  const currentLimit = (pageSize === 'all' || pageSize >= 999999) ? (totalRows || 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  let p = parseInt(targetPage, 10);
  if (isNaN(p)) {
    const input = document.getElementById('pageJumpInput');
    if (input) input.value = currentPage;
    return;
  }
  if (p < 1) p = 1;
  if (p > totalPages) p = totalPages;
  currentPage = p;
  renderTable();
  const tableContainer = document.getElementById('tableContainer');
  if (tableContainer) tableContainer.scrollTop = 0;
}

function goToLastPage() {
  const totalRows = displayedDataset.length;
  if (totalRows === 0) return;
  const currentLimit = (pageSize === 'all' || pageSize >= 999999) ? (totalRows || 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
  goToPage(totalPages);
}

function changePageSize(val) {
  if (val === 'all') {
    pageSize = 999999;
  } else {
    pageSize = parseInt(val, 10) || 50;
  }
  try {
    localStorage.setItem('preferred_page_size', String(val));
  } catch (e) {}
  currentPage = 1;
  renderTable();
  const tableContainer = document.getElementById('tableContainer');
  if (tableContainer) tableContainer.scrollTop = 0;
}

// ROW DETAIL MODAL
function openRowDetail(rowId) {
  const item = hotelDataset.find(r => r.id === rowId);
  if (!item) return;

  document.getElementById('modalHotelTitle').textContent = item.cells[0] || '(Chưa có tên)';

  const groups = {
    base: { title: '🏨 Thông tin cơ bản (Cột 1 - 7)', items: [] },
    email: { title: '📧 Kênh Email (Cột 8 - 15)', items: [] },
    zalo: { title: '💬 Kênh Zalo (Cột 16 - 23)', items: [] },
    extra: { title: '📍 Khác & Địa chỉ (Cột 24 - 26)', items: [] }
  };

  SCHEMA_26.forEach(col => {
    const val = item.cells[col.id] || '(trống)';
    groups[col.group].items.push({ name: col.name, val: val });
  });

  const container = document.getElementById('modalDetailContent');
  container.innerHTML = Object.values(groups).map(g => `
    <div class="detail-section">
      <div class="detail-section-title">${g.title}</div>
      ${g.items.map(it => `
        <div class="detail-row">
          <span class="detail-label">${it.name}:</span>
          <span class="detail-val">${escapeHtml(it.val)}</span>
        </div>
      `).join('')}
    </div>
  `).join('');

  document.getElementById('detailModal').classList.add('open');
}

function closeDetailModal() {
  document.getElementById('detailModal').classList.remove('open');
}

// ========================================================
// XÓA TỪNG DÒNG TRỰC TIẾP TRÊN BẢNG CHÍNH
// ========================================================
function deleteTableRow(rowId) {
  const itemIndex = hotelDataset.findIndex(i => i.id === rowId);
  if (itemIndex === -1) {
    showToast('Không tìm thấy dòng dữ liệu cần xóa!', 'warning');
    return;
  }

  const targetItem = hotelDataset[itemIndex];
  const hotelName = (targetItem.cells && targetItem.cells[0]) ? targetItem.cells[0] : 'Cơ sở này';

  let confirmMsg = `Bạn có chắc chắn muốn xóa cơ sở "${hotelName}" khỏi bảng?`;
  if (targetItem.isPassiveProtected || targetItem.isSmartProtected) {
    confirmMsg = `⚠️ LƯU Ý: Cơ sở "${hotelName}" đang có KHIÊN BẢO VỆ 🛡️.\n\nBạn có chắc chắn muốn chủ động xóa cơ sở này khỏi bảng?`;
  }
  if (!confirm(confirmMsg)) return;

  // Ghi nhận vào Lịch sử lọc (filterHistoryList) để có thể xem lại và khôi phục
  filterHistoryList.push({
    id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
    item: JSON.parse(JSON.stringify(targetItem)),
    sourceType: 'table',
    reason: 'Xóa thủ công tại bảng',
    timestamp: new Date().toLocaleTimeString('vi-VN')
  });

  // Xóa khỏi hotelDataset
  hotelDataset.splice(itemIndex, 1);

  // Xóa khỏi originalDatasetSnapshot nếu có
  if (originalDatasetSnapshot && Array.isArray(originalDatasetSnapshot)) {
    const origIdx = originalDatasetSnapshot.findIndex(i => i.id === rowId);
    if (origIdx !== -1) originalDatasetSnapshot.splice(origIdx, 1);
  }

  // Đồng bộ toàn bộ dữ liệu & thống kê
  analyzeAndCheckDuplicates();
  evaluatePassiveProtectionOnDataset();
  evaluateSmartFiltersOnDataset();
  populateDropdownFilters();
  applyFilters();
  updateGeneralStats();
  updateDupUIStats();
  if (typeof updateFilterHistoryButtons === 'function') {
    updateFilterHistoryButtons();
  }

  showToast(`Đã xóa cơ sở "${hotelName}". Bạn có thể xem và khôi phục trong Lịch sử lọc.`, 'info');
}


// ========================================================
// XÓA TRẮNG DỮ LIỆU HIỆN TẠI
// ========================================================

function clearCurrentData() {
  if (confirm('Bạn có chắc chắn muốn xóa toàn bộ bảng dữ liệu hiện tại?')) {
    hotelDataset = [];
    displayedDataset = [];
    filterHistoryList = [];
    currentPage = 1;
    originalDatasetSnapshot = null;
    dupCheckPerformed = false;
    dupStats = { total: 0, name: 0, phone: 0, email: 0 };
    document.getElementById('fileInput').value = '';
    updateCurrentFileNameDisplay('');
    const resetBtn = document.getElementById('btnResetSort');
    if (resetBtn) resetBtn.style.display = 'none';
    updateGeneralStats();
    evaluateSmartFiltersOnDataset();
    applyFilters();
    updateDupUIStats();
    showToast('Đã xóa dữ liệu trên bảng.', 'info');
  }
}

