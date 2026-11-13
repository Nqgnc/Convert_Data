/**
 * TABLE RENDERING & UI PRESENTATION ENGINE
 * Hiển thị bảng 26 cột, phân trang, ghim cột, thống kê tổng quát, xem chi tiết hàng
 */

// BULK SELECTION MANAGER CHO BẢNG CHÍNH
let mainTableBulkManager = null;
function initMainTableBulkManager() {
  if (typeof BulkSelectionManager === 'undefined') return;
  mainTableBulkManager = new BulkSelectionManager({
    tableId: 'dataTable',
    selectAllId: 'mainTableSelectAll',
    rowCheckboxClass: 'main-row-cb',
    buttonIds: ['btnMainTableBulkDelete'],
    getVisibleIds: () => {
      const totalRows = displayedDataset.length;
      const currentLimit = (pageSize === 'all' || pageSize >= 999999) ? (totalRows || 1) : pageSize;
      const totalPages = Math.max(1, Math.ceil(totalRows / currentLimit));
      let p = currentPage;
      if (p > totalPages) p = totalPages;
      if (p < 1) p = 1;
      const startIndex = (p - 1) * currentLimit;
      const endIndex = Math.min(startIndex + currentLimit, totalRows);
      return displayedDataset.slice(startIndex, endIndex).map(r => r.id);
    },
    getAllItemIds: () => (hotelDataset || []).map(r => r.id),
    confirmTitle: 'Xác Nhận Xóa Nhà Cung Cấp Hàng Loạt',
    confirmMessage: (count) => `Bạn có chắc chắn muốn xóa chủ động <strong style="color: var(--danger); font-size: 1.05rem;">${count}</strong> nhà cung cấp đã chọn khỏi bảng không?`,
    confirmNote: '💡 <em>An toàn: Dữ liệu sau khi xóa sẽ được lưu vào <strong>📜 Lịch sử lọc</strong>, bạn luôn có thể khôi phục lại bất cứ lúc nào!</em>',
    confirmBtnText: '🗑️ Xác nhận xóa',
    btnLabelTemplate: (count) => `🗑️ Xóa đã chọn (${count})`,
    onDelete: (selectedIds) => {
      bulkDeleteMainTableRows(selectedIds);
    }
  });
}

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
// GENERAL STATS (TOTAL, PHONES, EMAIL X, ZALO X, AI READS & NEW METRICS)
// ========================================================
function updateGeneralStats() {
  let validPhoneCount = 0;
  let emailAddrCount = 0;
  let emailSendCount = 0;
  let zaloSendCount = 0;
  let calledCount = 0;
  let mailSendCountOnly = 0;
  let mailContractCount = 0;
  let zaloSendCountOnly = 0;
  let zaloContractCount = 0;

  hotelDataset.forEach(item => {
    const phone = String(item.cells[2] || '').replace(/[^\d]/g, '');
    if (phone && phone.length >= 8) validPhoneCount++;

    // Số lượng mail: Đọc từ cột Email (cells[1])
    const emailVal = String(item.cells[1] || '').trim();
    if (emailVal && emailVal !== '-' && emailVal !== '—' && emailVal !== '(trống)' && (emailVal.includes('@') || emailVal.length >= 5)) {
      emailAddrCount++;
    }

    if (item.cells[7] === 'x' || item.cells[8]) emailSendCount++;
    if (item.cells[15] === 'x' || item.cells[16]) zaloSendCount++;

    // 1. Số lượng đã gọi: Cột Ngày tương tác (cells[5])
    if (item.cells[5] && String(item.cells[5]).trim() !== '') calledCount++;

    // 2. Số lượng gửi mail: Cột Gửi email (cells[8])
    if (item.cells[8] && String(item.cells[8]).trim() !== '') mailSendCountOnly++;

    // 3. Số lượng HĐ từ mail: Cột Ngày nhận Báo giá, Hợp đồng email (cells[11])
    if (item.cells[11] && String(item.cells[11]).trim() !== '') mailContractCount++;

    // 4. Số lượng gửi zalo: Cột Gửi Zalo (cells[16])
    if (item.cells[16] && String(item.cells[16]).trim() !== '') zaloSendCountOnly++;

    // 5. Số lượng HĐ từ zalo: Cột Ngày nhận Báo giá, Hợp đồng zalo (cells[19])
    if (item.cells[19] && String(item.cells[19]).trim() !== '') zaloContractCount++;
  });

  const total = hotelDataset.length;
  document.getElementById('statTotal').textContent = total.toLocaleString();
  document.getElementById('statPhone').textContent = validPhoneCount.toLocaleString();

  const elEmailAddr = document.getElementById('statEmailAddr');
  if (elEmailAddr) elEmailAddr.textContent = emailAddrCount.toLocaleString();

  const elEmail = document.getElementById('statEmail');
  if (elEmail) elEmail.textContent = emailSendCount.toLocaleString();
  const elZalo = document.getElementById('statZalo');
  if (elZalo) elZalo.textContent = zaloSendCount.toLocaleString();

  const elCalled = document.getElementById('statCalled');
  if (elCalled) elCalled.textContent = calledCount.toLocaleString();

  const elMailSend = document.getElementById('statMailSend');
  if (elMailSend) elMailSend.textContent = mailSendCountOnly.toLocaleString();

  const elMailContract = document.getElementById('statMailContract');
  if (elMailContract) elMailContract.textContent = mailContractCount.toLocaleString();

  const elZaloSend = document.getElementById('statZaloSend');
  if (elZaloSend) elZaloSend.textContent = zaloSendCountOnly.toLocaleString();

  const elZaloContract = document.getElementById('statZaloContract');
  if (elZaloContract) elZaloContract.textContent = zaloContractCount.toLocaleString();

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

  const countSelectedElem = document.getElementById('countSelected');
  if (countSelectedElem) {
    const selCount = (typeof mainTableBulkManager !== 'undefined' && mainTableBulkManager)
      ? mainTableBulkManager.selectedIds.size
      : 0;
    countSelectedElem.textContent = selCount.toLocaleString();
  }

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
    const emptyMsg = (currentFilter === 'selected')
      ? 'Chưa có cơ sở nào được tích chọn. Vui lòng tích chọn ít nhất 1 cơ sở để xem.'
      : 'Không tìm thấy khách sạn nào khớp với bộ lọc.';
    emptyState.querySelector('div:nth-child(2)').textContent = emptyMsg;
    return;
  }

  emptyState.style.display = 'none';
  table.style.display = 'table';
  paginationBar.style.display = 'flex';

  let headerHtml = `
    <tr>
      <th class="col-checkbox" style="width: 44px; min-width: 44px; text-align: center;">
        <input type="checkbox" id="mainTableSelectAll" title="Chọn / Bỏ chọn tất cả các dòng trên trang này" onchange="mainTableBulkManager && mainTableBulkManager.toggleSelectAll(this.checked)">
      </th>
      <th class="col-stt" style="width: 60px; min-width: 60px; text-align: center;">STT</th>
      <th class="col-hotel-name resizable-col" id="mainThHotelName">
        <div style="position: relative; width: 100%; height: 100%;">
          <span class="th-badge b-base">Cơ bản</span><br>
          Tên khách sạn
          <div class="col-resize-handle" id="mainHotelNameResizer" title="Kéo để tùy chỉnh độ rộng cột Tên khách sạn (Nhấp đúp để đặt lại mặc định 250px)"></div>
        </div>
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

  headerHtml += `<th style="width: 140px; min-width: 140px; text-align: center;">Thao tác</th></tr>`;
  thead.innerHTML = headerHtml;
  if (typeof initMainColumnResize === 'function') initMainColumnResize();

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
    const isDup = (activeWarningType === 'dup') && !!row.isDup;
    const isDupFirst = (activeWarningType === 'dup') && !!row.isDupFirst;
    const isFormatWarned = (activeWarningType === 'format') && !!row.isFormatWarned;
    const isDual = (activeWarningType === 'smart') && !!row.isSmartDual;
    const isProtected = row.isSmartProtected && !isDual;
    const isWarned = (activeWarningType === 'smart') && row.isSmartWarned && !row.isSmartProtected;
    const isPassiveProtected = !!row.isPassiveProtected;
    const hotelName = row.cells[0] || '(Chưa có tên)';

    const isChecked = mainTableBulkManager ? mainTableBulkManager.isSelected(row.id) : false;

    let trClasses = [];
    if (isChecked) trClasses.push('is-row-selected');
    if (isDup) trClasses.push('is-duplicate');
    if (isDupFirst) trClasses.push('is-duplicate-first');
    if (isPassiveProtected) trClasses.push('is-passive-protected');
    if (row._isDashDup) {
      trClasses.push('row-dash-group-member');
      const prevRow = pageRows[idx - 1];
      if (prevRow && prevRow._dashGroupNum !== row._dashGroupNum) {
        trClasses.push('row-dash-group-start');
      }
    }
    if (isFormatWarned) {
      trClasses.push('is-format-warned');
    } else if (isDual) {
      trClasses.push('is-smart-dual');
    } else if (isProtected) {
      trClasses.push('is-smart-protected');
    } else if (isWarned) {
      trClasses.push('is-smart-warned');
    }

    // Status badge next to hotel name
    let statusBadge = '';
    if (isFormatWarned) {
      const isDash = row.formatWarnReason && (row.formatWarnReason.includes('dấu') || row.formatWarnReason.includes('-'));
      const formatWarnClass = isDash ? 'badge-warn-format-dash' : 'badge-warn-format';
      const formatWarnTitle = row.formatWarnReason
        ? `Cảnh báo format: ${escapeHtml(row.formatWarnReason)}`
        : 'Sai loại hình: Tên không chứa từ khóa chuẩn hoặc chứa dấu (-) (không đồng thời có số sao và số điện thoại)';
      statusBadge = `<span class="${formatWarnClass}" title="${formatWarnTitle}">⚠️ ${escapeHtml(row.formatWarnReason || 'Sai format')}</span>`;
    } else if (isDual) {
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
        : 'Có dữ liệu tại 4 cột tương tác/báo giá';
      sttShieldHtml = `<div class="badge-stt-shield" title="🛡️ BẢO VỆ THỤ ĐỘNG TỐI CAO (KHÔNG THỂ XÓA)&#10;Có dữ liệu tại:&#10;• ${escapeHtml(reasonTooltip)}">🛡️</div>`;
    }

    // Cảnh báo trùng lặp ở ô STT
    let dupSttWarning = '';
    if (isDup) {
      if (row.isDupDb) {
        dupSttWarning = `<span class="stt-dup-warning stt-dup-db-warning" title="⚠️ Dữ liệu này bị trùng với bản ghi trong kho IndexedDB">⚠️ Trùng kho DB</span>`;
      } else {
        const firstRef = row.dupNameFirstStt || row.dupPhoneFirstStt || row.dupEmailFirstStt || '';
        dupSttWarning = `<span class="stt-dup-warning" title="Dòng trùng lặp (Đứng sau cơ sở gốc #${firstRef})">⚠️ Trùng${firstRef ? ' #' + firstRef : ''}</span>`;
      }
    } else if (isDupFirst) {
      dupSttWarning = `<span class="stt-dup-first" title="Cơ sở gốc đầu tiên (Có các dòng trùng đứng sau)">⭐ Gốc #${displayStt}</span>`;
    }

    // Cảnh báo sai format ở ô STT
    let formatSttWarning = '';
    if (isFormatWarned) {
      const isDash = row.formatWarnReason && (row.formatWarnReason.includes('dấu') || row.formatWarnReason.includes('-'));
      const formatSttClass = isDash ? 'stt-format-warning-dash' : 'stt-format-warning';
      const formatWarnTitle = row.formatWarnReason
        ? `Cảnh báo format: ${escapeHtml(row.formatWarnReason)}`
        : 'Sai loại hình: Tên không chứa từ khóa chuẩn hoặc chứa dấu (-) (không đồng thời có số sao và số điện thoại)';
      formatSttWarning = `<span class="${formatSttClass}" title="${formatWarnTitle}">⚠️ ${escapeHtml(row.formatWarnReason || 'Sai format')}</span>`;
    }

    // Nhãn trùng lặp đằng sau Tên nhà cung cấp
    let nameDupTag = '';
    if (isDup && row.isDupDb && row.dupDbName) {
      nameDupTag = ` <span class="badge-dup-tag badge-dup-db-tag" title="Trùng Tên cơ sở với dữ liệu trong kho DB">[Trùng kho DB]</span>`;
    } else if (row.dupNameFirstStt && isDup) {
      nameDupTag = ` <span class="badge-dup-tag" title="Trùng Tên cơ sở với cơ sở gốc tại STT #${row.dupNameFirstStt}">[Trùng #${row.dupNameFirstStt}]</span>`;
    } else if (row.hasDupNameFollowers && isDupFirst) {
      nameDupTag = ` <span class="badge-dup-orig-tag" title="Tên cơ sở gốc đầu tiên tại STT #${displayStt}">[Gốc #${displayStt}]</span>`;
    }

    // Nhãn gom nhóm Dấu (-)
    let dashGroupTag = '';
    if (row._isDashDup && row._dashGroupNum) {
      dashGroupTag = `<span class="badge-dash-group" title="Cơ sở thuộc nhóm trùng tên #${row._dashGroupNum}">[Nhóm ${row._dashGroupNum}]</span>`;
      if (row._dashRoomSuffix) {
        dashGroupTag += `<span class="badge-room-suffix" title="Hạng phòng nhận diện được">🏷️ ${escapeHtml(row._dashRoomSuffix)}</span>`;
      } else {
        dashGroupTag += `<span class="badge-room-suffix badge-room-base" title="Cơ sở gốc">⭐ Gốc</span>`;
      }
    }

    let rowHtml = `
      <tr class="${trClasses.join(' ')}" data-row-id="${row.id}" data-index="${idx}">
        <td class="col-checkbox" style="text-align: center;">
          <input type="checkbox" class="main-row-cb" data-id="${row.id}" ${isChecked ? 'checked' : ''} onchange="mainTableBulkManager && mainTableBulkManager.toggleRow('${row.id}', this.checked)">
        </td>
        <td class="col-stt" style="text-align: center; font-weight: 700; color: var(--text-muted);">
          <div class="stt-cell-content">
            ${sttShieldHtml}
            <span class="stt-num-text">${displayStt}</span>
            ${dupSttWarning}
            ${formatSttWarning}
          </div>
        </td>

        <td class="col-hotel-name editable-cell" data-col-id="0">
          <div class="hotel-name-cell" title="${escapeHtml(hotelName)}">
            <span>🏨</span>
            ${dashGroupTag}
            <span style="overflow: hidden; text-overflow: ellipsis;">${escapeHtml(hotelName)}</span>
            ${nameDupTag}
            ${statusBadge}
          </div>
        </td>
    `;

    for (let colId = 1; colId < 26; colId++) {
      const colDef = SCHEMA_26[colId];
      const val = row.cells[colId] || '';
      // Các cột cấm chỉnh sửa trên Bảng chính:
      // 11: Ngày nhận báo giá, hợp đồng (email)
      // 12: Ngày up TT NCC (email)
      // 19: Ngày nhận báo giá, hợp đồng (zalo)
      // 20: Ngày up TT NCC (zalo)
      // 25: Url
      const isNonEditable = [11, 12, 19, 20, 25].includes(colId);
      const editableClass = isNonEditable ? '' : ' editable-cell';

      if (!val) {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}" style="text-align: center;"><span class="cell-empty">-</span></td>`;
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
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-phone">${escapeHtml(val)}</span>${phoneDupTag}</td>`;
      } else if (colDef.type === 'email') {
        let emailDupTag = '';
        if (row.isDup && row.isDupDb && row.dupDbEmail) {
          emailDupTag = ` <span class="badge-dup-tag badge-dup-db-tag" title="Trùng Email với dữ liệu trong kho DB">[Trùng kho DB]</span>`;
        } else if (row.dupEmailFirstStt && row.isDup) {
          emailDupTag = ` <span class="badge-dup-tag" title="Trùng Email với cơ sở gốc tại STT #${row.dupEmailFirstStt}">[Trùng #${row.dupEmailFirstStt}]</span>`;
        } else if (row.hasDupEmailFollowers) {
          emailDupTag = ` <span class="badge-dup-orig-tag" title="Email gốc đầu tiên tại STT #${displayStt}">[Gốc #${displayStt}]</span>`;
        }
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><div class="cell-text-truncated" title="${escapeHtml(val)}">${escapeHtml(val)}${emailDupTag}</div></td>`;
      } else if (colDef.type === 'date') {
        const displayDate = (typeof normalizeDateString === 'function') ? (normalizeDateString(val) || val) : val;
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-date">📅 ${escapeHtml(displayDate)}</span></td>`;
      } else if (colDef.type === 'mark') {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}" style="text-align: center;"><span class="cell-mark-x">✓</span></td>`;
      } else if (colDef.type === 'cat') {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-cat">${escapeHtml(val)}</span></td>`;
      } else if (colDef.type === 'staff') {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-staff">👤 ${escapeHtml(val)}</span></td>`;
      } else if (colDef.type === 'ai-r') {
        const displayVal = (typeof normalizeAiReadValue === 'function') ? normalizeAiReadValue(val) : val;
        const isDate = /^\d{2}\/\d{2}\/\d{4}$/.test(displayVal);
        const tooltip = isDate ? `Đọc AI ngày: ${escapeHtml(displayVal)}` : (displayVal === 'x' ? 'Đã đọc AI (x)' : `Đọc AI: ${escapeHtml(displayVal)}`);
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-ai-read" title="${tooltip}">🤖 ${escapeHtml(displayVal)}</span></td>`;
      } else if (colDef.type === 'ai-c') {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><span class="cell-ai-chk">✨ ${escapeHtml(val)}</span></td>`;
      } else if (colDef.type === 'url' && val.startsWith('http')) {
        rowHtml += `<td class="col-maps" data-col-id="${colId}"><a class="cell-link" href="${escapeHtml(val)}" target="_blank" rel="noreferrer">📍 Mở Maps</a></td>`;
      } else {
        rowHtml += `<td class="${editableClass}" data-col-id="${colId}"><div class="cell-text-truncated" title="${escapeHtml(val)}">${escapeHtml(val)}</div></td>`;
      }
    }

    rowHtml += `
      <td class="col-action" style="text-align: center; white-space: nowrap;">
        <div style="display: inline-flex; align-items: center; justify-content: center; gap: 6px;">
          <button type="button" class="btn-view-row" onclick="openRowDetail(${row.id})" title="Xem đầy đủ 26 trường">
            👁️ Xem
          </button>
          <button type="button" class="btn-delete-row" onclick="deleteSingleRow(${row.id})" title="Chủ động xóa dữ liệu nhà cung cấp này">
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

  // Đồng bộ trạng thái chọn hàng loạt & nút Xóa đã chọn trên bảng chính
  if (!mainTableBulkManager) initMainTableBulkManager();
  if (mainTableBulkManager) mainTableBulkManager.syncUI();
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
// CHỦ ĐỘNG XÓA TỪNG DÒNG DỮ LIỆU (QUYỀN HẠN TỐI CAO - CÓ CẢNH BÁO KHIÊN)
// ========================================================

let pendingDeleteRowId = null;

function deleteSingleRow(rowId) {
  const item = hotelDataset.find(r => r.id === rowId);
  if (!item) {
    showToast('Không tìm thấy dòng dữ liệu cần xóa!', 'warning');
    return;
  }

  pendingDeleteRowId = rowId;

  const isPassive = !!item.isPassiveProtected;
  const isSmart = !!(item.isSmartProtected || item.isSmartDual);
  const isShielded = isPassive || isSmart;

  // Nếu cơ sở KHÔNG có khiên bảo vệ -> Xóa ngay lập tức không cần hiện popup hỏi
  if (!isShielded) {
    executeDeleteSingleRow();
    return;
  }

  // Nếu cơ sở CÓ khiên bảo vệ -> Điền thông tin và mở popup cảnh báo xác nhận
  const nameEl = document.getElementById('deleteConfirmHotelName');
  const phoneEl = document.getElementById('deleteConfirmHotelPhone');
  const emailEl = document.getElementById('deleteConfirmHotelEmail');
  const titleEl = document.getElementById('confirmDeleteModalTitle');
  const bannerEl = document.getElementById('deleteShieldWarningBanner');
  const reasonEl = document.getElementById('deleteShieldReasonText');

  if (nameEl) nameEl.textContent = item.cells[0] || '(Chưa có tên)';
  if (phoneEl) phoneEl.textContent = item.cells[2] || '(Trống)';
  if (emailEl) emailEl.textContent = item.cells[1] || '(Trống)';

  let reasons = [];
  if (isPassive) {
    const pReasons = (item.passiveProtectReasons && item.passiveProtectReasons.length > 0)
      ? item.passiveProtectReasons.join(', ')
      : 'Có dữ liệu tương tác/báo giá';
    reasons.push(`Bảo vệ thụ động: ${pReasons}`);
  }
  if (isSmart) {
    reasons.push(`Bộ lọc thông minh: Khớp từ khóa '${item.matchedProtectKw || ''}'`);
  }
  if (reasonEl) reasonEl.innerHTML = reasons.map(r => `• ${escapeHtml(r)}`).join('<br>');
  if (bannerEl) bannerEl.style.display = 'block';
  if (titleEl) titleEl.innerHTML = `<span>🛡️⚠️</span> Xác Nhận Xóa Cơ Sở Có Khiên Bảo Vệ`;

  const modal = document.getElementById('confirmDeleteRowModal');
  if (modal) modal.classList.add('open');
}

// Alias tương thích với Ngot_Huy
const deleteTableRow = deleteSingleRow;

function closeConfirmDeleteModal() {
  const modal = document.getElementById('confirmDeleteRowModal');
  if (modal) modal.classList.remove('open');
  pendingDeleteRowId = null;
}

function executeDeleteSingleRow() {
  if (pendingDeleteRowId === null) return;
  const targetId = pendingDeleteRowId;
  const itemIndex = hotelDataset.findIndex(r => r.id === targetId);
  if (itemIndex === -1) {
    closeConfirmDeleteModal();
    return;
  }

  const targetItem = hotelDataset[itemIndex];
  const isPassive = !!targetItem.isPassiveProtected;
  const isSmart = !!(targetItem.isSmartProtected || targetItem.isSmartDual);
  const isShielded = isPassive || isSmart;

  // Ghi vào Lịch sử lọc (Filter History)
  if (typeof filterHistoryList !== 'undefined') {
    const historyReason = isShielded
      ? `Xóa chủ động (Có khiên 🛡️: ${isPassive ? 'Thụ động' : 'Từ khóa'})`
      : 'Xóa chủ động';
    const clonedItem = JSON.parse(JSON.stringify(targetItem));
    if (clonedItem._historyStt) delete clonedItem._historyStt;
    filterHistoryList.push({
      id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
      item: clonedItem,
      sourceType: 'table',
      reason: historyReason,
      timestamp: new Date().toLocaleTimeString('vi-VN')
    });
  }

  // Xóa khỏi bảng dữ liệu chính (hotelDataset)
  hotelDataset.splice(itemIndex, 1);

  if (typeof lastRenderedDropdownTab !== 'undefined') {
    lastRenderedDropdownTab = null;
  }

  closeConfirmDeleteModal();

  // Đánh giá lại toàn bộ và cập nhật giao diện
  if (typeof analyzeAndCheckDuplicates === 'function') analyzeAndCheckDuplicates();
  if (typeof evaluatePassiveProtectionOnDataset === 'function') evaluatePassiveProtectionOnDataset();
  if (typeof evaluateSmartFiltersOnDataset === 'function') evaluateSmartFiltersOnDataset();
  if (typeof populateDropdownFilters === 'function') populateDropdownFilters();
  if (typeof applyFilters === 'function') applyFilters();
  if (typeof updateGeneralStats === 'function') updateGeneralStats();
  if (typeof updateDupUIStats === 'function') updateDupUIStats();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();

  const hotelName = targetItem.cells[0] || 'Cơ sở';
  showToast(`Đã xóa chủ động cơ sở: "${hotelName}"`, 'success');
}

// ========================================================
// XÓA HÀNG LOẠT TRÊN BẢNG CHÍNH (BULK DELETE MAIN TABLE)
// ========================================================
function bulkDeleteMainTableRows(selectedIds) {
  if (!selectedIds || selectedIds.length === 0) return;
  const set = new Set(selectedIds.map(String));

  const itemsToDelete = [];
  hotelDataset = hotelDataset.filter(item => {
    if (set.has(String(item.id))) {
      itemsToDelete.push(item);
      return false;
    }
    return true;
  });

  if (itemsToDelete.length > 0 && typeof filterHistoryList !== 'undefined') {
    const timestamp = new Date().toLocaleTimeString('vi-VN');
    itemsToDelete.forEach(targetItem => {
      const isPassive = !!targetItem.isPassiveProtected;
      const isSmart = !!(targetItem.isSmartProtected || targetItem.isSmartDual);
      const isShielded = isPassive || isSmart;
      const historyReason = isShielded
        ? `Xóa chủ động hàng loạt (Có khiên 🛡️: ${isPassive ? 'Thụ động' : 'Từ khóa'})`
        : 'Xóa chủ động hàng loạt';

      const clonedItem = JSON.parse(JSON.stringify(targetItem));
      if (clonedItem._historyStt) delete clonedItem._historyStt;
      filterHistoryList.push({
        id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
        item: clonedItem,
        sourceType: 'table',
        reason: historyReason,
        timestamp: timestamp
      });
    });
  }

  if (typeof lastRenderedDropdownTab !== 'undefined') {
    lastRenderedDropdownTab = null;
  }

  // Đánh giá lại toàn bộ và cập nhật giao diện
  if (typeof analyzeAndCheckDuplicates === 'function') analyzeAndCheckDuplicates();
  if (typeof evaluatePassiveProtectionOnDataset === 'function') evaluatePassiveProtectionOnDataset();
  if (typeof evaluateSmartFiltersOnDataset === 'function') evaluateSmartFiltersOnDataset();
  if (typeof populateDropdownFilters === 'function') populateDropdownFilters();
  if (typeof applyFilters === 'function') applyFilters();
  if (typeof updateGeneralStats === 'function') updateGeneralStats();
  if (typeof updateDupUIStats === 'function') updateDupUIStats();
  if (typeof updateFilterHistoryButtons === 'function') updateFilterHistoryButtons();

  showToast(`Đã xóa thành công ${itemsToDelete.length} cơ sở đã chọn (đã lưu vào Lịch sử lọc)!`, 'success');
}

// ========================================================
// XÓA TRẮNG DỮ LIỆU HIỆN TẠI
// ========================================================

function clearCurrentData() {
  if (confirm('Bạn có chắc chắn muốn xóa toàn bộ bảng dữ liệu hiện tại?')) {
    hotelDataset = [];
    displayedDataset = [];
    filterHistoryList = [];
    if (typeof resetHistoryTabSttCounters === 'function') resetHistoryTabSttCounters();
    currentPage = 1;
    originalDatasetSnapshot = null;
    dupCheckPerformed = false;
    dupStats = { total: 0, name: 0, phone: 0, email: 0 };
    formatCheckPerformed = false;
    formatWarnedCount = 0;
    formatTotalChecked = 0;
    if (mainTableBulkManager) mainTableBulkManager.clearSelection();
    if (typeof switchActiveWarningType === 'function') switchActiveWarningType('none');
    document.getElementById('fileInput').value = '';
    updateCurrentFileNameDisplay('');
    const resetBtn = document.getElementById('btnResetSort');
    if (resetBtn) resetBtn.style.display = 'none';
    updateGeneralStats();
    evaluateSmartFiltersOnDataset();
    if (typeof updateFormatUIStats === 'function') updateFormatUIStats();
    applyFilters();
    updateDupUIStats();
    showToast('Đã xóa dữ liệu trên bảng.', 'info');
  }
}

// Khởi tạo Bulk Manager cho bảng chính
if (typeof window !== 'undefined') {
  initMainTableBulkManager();
}

// ========================================================
// TÙY Ý CHỈNH SỬA ĐỘ RỘNG CỘT TÊN KHÁCH SẠN TRÊN BẢNG CHÍNH
// ========================================================
function initMainColumnResize() {
  const resizer = document.getElementById('mainHotelNameResizer');
  const th = document.getElementById('mainThHotelName');
  if (!resizer || !th) return;

  try {
    const saved = localStorage.getItem('main_col_name_width');
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed) && parsed >= 140 && parsed <= 900) {
        document.documentElement.style.setProperty('--main-name-width', `${parsed}px`);
      }
    }
  } catch (e) {}

  if (resizer._hasResizerBound) return;
  resizer._hasResizerBound = true;

  let startX = 0;
  let startWidth = 0;
  let tooltip = null;

  function onMouseMove(e) {
    const delta = e.pageX - startX;
    let newWidth = Math.round(startWidth + delta);
    if (newWidth < 140) newWidth = 140;
    if (newWidth > 900) newWidth = 900;

    document.documentElement.style.setProperty('--main-name-width', `${newWidth}px`);

    if (tooltip) {
      tooltip.textContent = `Độ rộng: ${newWidth}px`;
      tooltip.style.left = `${e.pageX}px`;
      tooltip.style.top = `${e.pageY}px`;
    }
  }

  function onMouseUp(e) {
    resizer.classList.remove('active');
    document.body.classList.remove('is-resizing-column');

    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);

    if (tooltip) {
      tooltip.remove();
      tooltip = null;
    }

    const currentWidth = th.offsetWidth;
    try {
      localStorage.setItem('main_col_name_width', `${currentWidth}px`);
    } catch (e) {}
  }

  function onMouseDown(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    startX = e.pageX;
    startWidth = th.offsetWidth;
    resizer.classList.add('active');
    document.body.classList.add('is-resizing-column');

    if (!tooltip) {
      tooltip = document.createElement('div');
      tooltip.className = 'col-resize-tooltip';
      document.body.appendChild(tooltip);
    }
    tooltip.textContent = `Độ rộng: ${startWidth}px`;
    tooltip.style.left = `${e.pageX}px`;
    tooltip.style.top = `${e.pageY}px`;

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }

  resizer.addEventListener('mousedown', onMouseDown);

  resizer.addEventListener('dblclick', function(e) {
    e.preventDefault();
    e.stopPropagation();
    const defaultWidth = 250;
    document.documentElement.style.setProperty('--main-name-width', `${defaultWidth}px`);
    try {
      localStorage.setItem('main_col_name_width', `${defaultWidth}px`);
    } catch (e) {}
    if (typeof showToast === 'function') {
      showToast(`Đã đặt lại độ rộng cột Tên khách sạn về mặc định (${defaultWidth}px)`, 'info');
    }
  });
}

