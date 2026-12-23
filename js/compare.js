/**
 * COMPARE FILES MODULE (TAB SO SÁNH FILE)
 * Quản lý nạp 2 tệp, trích xuất danh sách cột tổng hợp và popup Lựa chọn cột
 */

const compareSlotFiles = { 1: null, 2: null };
const compareSlotColumns = { 1: [], 2: [] };
let compareMasterSlot = null; // 1 | 2 | null — Ô đang giữ vai trò File chuẩn quy tắc ban đầu
let compareSelectedColumns = []; // Danh sách tên cột theo thứ tự được chọn (1, 2, 3...)
let compareColSearchQuery = '';

function normalizeCompareColKey(name) {
  let s = String(name ?? '');
  if (typeof s.normalize === 'function') {
    s = s.normalize('NFC');
  }
  return s.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi-VN');
}

/**
 * Đối chiếu danh sách cột của tệp mới với tệp chuẩn quy tắc:
 * - Bắt buộc đúng tên cột (không phân biệt hoa/thường)
 * - Bắt buộc đúng thứ tự từ trái sang phải
 * - Không cho phép thiếu cột hoặc thừa cột
 */
function validateCompareColumnsMatch(masterCols, candidateCols) {
  if (!Array.isArray(candidateCols) || candidateCols.length === 0) {
    return {
      valid: false,
      reason: 'Không đọc được dòng tiêu đề cột hợp lệ trong tệp vừa chọn.'
    };
  }
  if (!Array.isArray(masterCols) || masterCols.length === 0) {
    return { valid: true, reason: '' };
  }

  const minLen = Math.min(masterCols.length, candidateCols.length);
  const mismatches = [];
  for (let i = 0; i < minLen; i++) {
    if (normalizeCompareColKey(masterCols[i]) !== normalizeCompareColKey(candidateCols[i])) {
      mismatches.push(`Cột ${i + 1}: cần "${masterCols[i]}", tệp mới là "${candidateCols[i]}"`);
      if (mismatches.length >= 3) break;
    }
  }

  if (mismatches.length > 0) {
    return {
      valid: false,
      reason: `Cấu trúc cột hoặc thứ tự cột không khớp với tệp chuẩn (${mismatches.join('; ')}).`
    };
  }

  if (candidateCols.length < masterCols.length) {
    const missing = masterCols.slice(candidateCols.length, candidateCols.length + 3).join(', ');
    const more = masterCols.length - candidateCols.length > 3 ? '...' : '';
    return {
      valid: false,
      reason: `Tệp mới bị thiếu ${masterCols.length - candidateCols.length} cột so với tệp chuẩn (${missing}${more}).`
    };
  }

  if (candidateCols.length > masterCols.length) {
    const extra = candidateCols.slice(masterCols.length, masterCols.length + 3).join(', ');
    const more = candidateCols.length - masterCols.length > 3 ? '...' : '';
    return {
      valid: false,
      reason: `Tệp mới bị thừa ${candidateCols.length - masterCols.length} cột so với tệp chuẩn (${extra}${more}).`
    };
  }

  return { valid: true, reason: '' };
}

function updateCompareMasterBadgeUI() {
  [1, 2].forEach(s => {
    const badge = document.getElementById(`compareMasterBadge${s}`);
    if (badge) {
      badge.style.display = (compareMasterSlot === s && compareSlotFiles[s]) ? 'inline-flex' : 'none';
    }
  });
}

function handleCompareDragOver(event, slot) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  const dz = document.getElementById(`compareDropzone${slot}`);
  if (dz) dz.classList.add('dragover');
}

function handleCompareDragLeave(event, slot) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  const dz = document.getElementById(`compareDropzone${slot}`);
  if (dz) dz.classList.remove('dragover');
}

function handleCompareDrop(event, slot) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  const dz = document.getElementById(`compareDropzone${slot}`);
  if (dz) dz.classList.remove('dragover');

  const files = event && event.dataTransfer ? event.dataTransfer.files : null;
  if (files && files.length > 0) {
    setCompareSlotFile(slot, files[0]);
  }
}

function handleCompareFileInput(event, slot) {
  const input = event && event.target ? event.target : null;
  const file = input && input.files && input.files.length > 0 ? input.files[0] : null;
  if (file) {
    setCompareSlotFile(slot, file);
  }
}

async function extractColumnsFromCompareFile(file) {
  if (!file) return [];
  const fileName = String(file.name || '').toLowerCase();
  const yieldMain = (typeof ProcessingOverlay !== 'undefined' && ProcessingOverlay.yieldToMain)
    ? () => ProcessingOverlay.yieldToMain()
    : () => Promise.resolve();

  try {
    if (fileName.endsWith('.json')) {
      const text = await file.text();
      if (typeof ProcessingOverlay !== 'undefined' && ProcessingOverlay.update) {
        ProcessingOverlay.update({ stage: `Đang đọc cấu trúc cột từ "${file.name}"...`, percent: 50 });
      }
      await yieldMain();
      const parsed = JSON.parse(text);
      const cols = [];
      const seen = new Set();

      if (Array.isArray(parsed) && parsed.length > 0) {
        if (Array.isArray(parsed[0])) {
          parsed[0].forEach(c => {
            const name = String(c ?? '').trim();
            if (name && !seen.has(name)) {
              seen.add(name);
              cols.push(name);
            }
          });
        } else if (typeof parsed[0] === 'object' && parsed[0] !== null) {
          parsed.slice(0, 20).forEach(obj => {
            if (obj && typeof obj === 'object') {
              Object.keys(obj).forEach(k => {
                const name = String(k || '').trim();
                if (name && !seen.has(name)) {
                  seen.add(name);
                  cols.push(name);
                }
              });
            }
          });
        }
      }
      return cols;
    }

    if (typeof XLSX === 'undefined') {
      return [];
    }

    const buffer = await file.arrayBuffer();
    if (typeof ProcessingOverlay !== 'undefined' && ProcessingOverlay.update) {
      ProcessingOverlay.update({ stage: `Đang đọc cấu trúc cột từ "${file.name}"...`, percent: 50 });
    }
    await yieldMain();
    const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array', sheetRows: 10 });
    const firstSheetName = workbook.SheetNames && workbook.SheetNames[0];
    if (!firstSheetName) return [];

    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    if (!rows || rows.length === 0) return [];

    // Lấy hàng đầu tiên có ít nhất 1 ô chứa tên cột hợp lệ
    let headerRow = rows[0];
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      if (Array.isArray(rows[i]) && rows[i].some(cell => String(cell ?? '').trim() !== '')) {
        headerRow = rows[i];
        break;
      }
    }

    const cols = [];
    const seen = new Set();
    if (Array.isArray(headerRow)) {
      headerRow.forEach(cell => {
        const name = String(cell ?? '').trim();
        if (name && !seen.has(name)) {
          seen.add(name);
          cols.push(name);
        }
      });
    }
    return cols;
  } catch (err) {
    console.warn('Lỗi khi đọc cột từ tệp so sánh:', err);
    return [];
  }
}

async function setCompareSlotFile(slot, file) {
  if (!file) return;

  const hasOverlay = (typeof ProcessingOverlay !== 'undefined' && ProcessingOverlay.show);
  if (hasOverlay) {
    ProcessingOverlay.show(`Đang nạp File ${slot}`, `Đang đọc tệp: ${file.name}...`, 15);
    if (ProcessingOverlay.yieldToMain) {
      await ProcessingOverlay.yieldToMain();
    }
  }

  try {
    // Trích xuất danh sách cột từ tệp vừa thêm trước khi quyết định chấp nhận hay từ chối
    const cols = await extractColumnsFromCompareFile(file);
    const input = document.getElementById(`compareFileInput${slot}`);

    if (!cols || cols.length === 0) {
      if (input) input.value = '';
      if (typeof showToast === 'function') {
        showToast(`Tệp "${file.name}" không có dòng tiêu đề cột hợp lệ!`, 'error');
      }
      return;
    }

    if (typeof ProcessingOverlay !== 'undefined' && ProcessingOverlay.update) {
      ProcessingOverlay.update({ stage: 'Đang kiểm tra quy chuẩn cột...', percent: 85 });
      if (ProcessingOverlay.yieldToMain) {
        await ProcessingOverlay.yieldToMain();
      }
    }

    const otherSlot = (slot === 1) ? 2 : 1;
    const hasOtherFile = !!compareSlotFiles[otherSlot];

    if (!hasOtherFile) {
      // Ô kia đang trống -> File vừa đưa vào trở thành File chuẩn quy tắc ban đầu
      compareMasterSlot = slot;
    } else {
      // Ô kia đang có file -> Ô kia giữ vai trò chuẩn quy tắc, file mới phải tuân thủ 100%
      compareMasterSlot = otherSlot;
      const check = validateCompareColumnsMatch(compareSlotColumns[otherSlot], cols);
      if (!check.valid) {
        if (input) input.value = '';
        if (typeof showToast === 'function') {
          showToast(`Không thể nạp "${file.name}": ${check.reason}`, 'error');
        }
        return;
      }
    }

    compareSlotFiles[slot] = file;
    compareSlotColumns[slot] = cols;

    const nameBox = document.getElementById(`compareFileNameBox${slot}`);
    const nameText = document.getElementById(`compareFileNameText${slot}`);
    const clearBtn = document.getElementById(`compareFileClearBtn${slot}`);
    if (nameText) {
      nameText.textContent = file.name;
    }
    if (nameBox) {
      nameBox.title = file.name;
      nameBox.classList.remove('is-empty');
      nameBox.classList.add('has-file');
    }
    if (clearBtn) {
      clearBtn.style.display = 'inline-flex';
    }

    updateCompareMasterBadgeUI();
    syncSelectedColumnsWithAvailable();

    const modal = document.getElementById('compareColumnsModal');
    if (modal && modal.classList.contains('open')) {
      renderCompareColumnsModal();
    }
  } finally {
    if (typeof ProcessingOverlay !== 'undefined' && ProcessingOverlay.hide) {
      ProcessingOverlay.hide();
    }
  }
}

function clearCompareSlotFile(slot, event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  compareSlotFiles[slot] = null;
  compareSlotColumns[slot] = [];

  const otherSlot = (slot === 1) ? 2 : 1;
  if (compareSlotFiles[otherSlot]) {
    compareMasterSlot = otherSlot;
  } else {
    compareMasterSlot = null;
  }

  const input = document.getElementById(`compareFileInput${slot}`);
  if (input) input.value = '';

  const nameBox = document.getElementById(`compareFileNameBox${slot}`);
  const nameText = document.getElementById(`compareFileNameText${slot}`);
  const clearBtn = document.getElementById(`compareFileClearBtn${slot}`);
  if (nameText) {
    nameText.textContent = `Chưa chọn tệp ${slot}`;
  }
  if (nameBox) {
    nameBox.title = 'Chưa có tệp nào được chọn';
    nameBox.classList.remove('has-file');
    nameBox.classList.add('is-empty');
  }
  if (clearBtn) {
    clearBtn.style.display = 'none';
  }

  updateCompareMasterBadgeUI();
  syncSelectedColumnsWithAvailable();
  const modal = document.getElementById('compareColumnsModal');
  if (modal && modal.classList.contains('open')) {
    renderCompareColumnsModal();
  }
}

function getMergedCompareColumns() {
  const merged = [];
  const seen = new Set();

  [1, 2].forEach(slot => {
    const cols = compareSlotColumns[slot] || [];
    cols.forEach(col => {
      const name = String(col || '').trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        merged.push(name);
      }
    });
  });

  return merged;
}

function syncSelectedColumnsWithAvailable() {
  const availableSet = new Set(getMergedCompareColumns());
  compareSelectedColumns = compareSelectedColumns.filter(col => availableSet.has(col));
  updateCompareSelectColsButtonUI();
}

function updateCompareSelectColsButtonUI() {
  const badge = document.getElementById('compareSelectColsCountBadge');
  if (badge) {
    if (compareSelectedColumns.length > 0) {
      badge.textContent = `(${compareSelectedColumns.length})`;
      badge.style.display = 'inline';
    } else {
      badge.textContent = '';
      badge.style.display = 'none';
    }
  }
}

// ========================================================
// POPUP "LỰA CHỌN CỘT"
// ========================================================
function openCompareColumnsModal() {
  const modal = document.getElementById('compareColumnsModal');
  if (!modal) return;
  compareColSearchQuery = '';
  const searchInput = document.getElementById('compareColSearchInput');
  if (searchInput) searchInput.value = '';
  renderCompareColumnsModal();
  modal.classList.add('open');
}

function closeCompareColumnsModal() {
  const modal = document.getElementById('compareColumnsModal');
  if (modal) modal.classList.remove('open');
}

function filterCompareColumnsCatalog(query) {
  compareColSearchQuery = String(query || '').trim().toLowerCase();
  renderCompareColumnsModal();
}

function toggleCompareColumn(colName) {
  const idx = compareSelectedColumns.indexOf(colName);
  if (idx === -1) {
    compareSelectedColumns.push(colName);
  } else {
    compareSelectedColumns.splice(idx, 1);
  }
  updateCompareSelectColsButtonUI();
  renderCompareColumnsModal();
}

function removeCompareColumn(colName, event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  const idx = compareSelectedColumns.indexOf(colName);
  if (idx !== -1) {
    compareSelectedColumns.splice(idx, 1);
    updateCompareSelectColsButtonUI();
    renderCompareColumnsModal();
  }
}

function clearAllCompareSelectedColumns() {
  compareSelectedColumns = [];
  updateCompareSelectColsButtonUI();
  renderCompareColumnsModal();
}

function escapeCompareHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildOrderBadgeHtml(orderNumber, colName, isSelected = true) {
  const safeCol = escapeCompareHtml(colName);
  const removeSvg = `
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true">
      <line x1="6" y1="6" x2="18" y2="18"></line>
      <line x1="18" y1="6" x2="6" y2="18"></line>
    </svg>
  `;

  if (!isSelected) {
    return `
      <span class="compare-col-order-badge is-empty-slot" aria-hidden="true"></span>
    `;
  }

  return `
    <span class="compare-col-order-badge"
          title="Bỏ chọn cột này"
          onclick="removeCompareColumn(this.dataset.col, event)"
          data-col="${safeCol}">
      <span class="badge-num">${orderNumber}</span>
      <span class="badge-remove" aria-hidden="true">${removeSvg}</span>
    </span>
  `;
}

function renderCompareColumnsModal() {
  const modalBody = document.querySelector('#compareColumnsModal .compare-cols-modal-body');
  const prevScrollTop = modalBody ? modalBody.scrollTop : 0;

  const selectedContainer = document.getElementById('compareSelectedColsContainer');
  const allContainer = document.getElementById('compareAllColsContainer');
  const selectedCountEl = document.getElementById('compareSelectedColsCount');
  const allCountEl = document.getElementById('compareAllColsCount');

  const allCols = getMergedCompareColumns();
  if (selectedCountEl) selectedCountEl.textContent = compareSelectedColumns.length;
  if (allCountEl) allCountEl.textContent = allCols.length;

  // 1. Render phần trên: Cột được lựa chọn (nét liền, nền màu chủ đạo, số thứ tự ở sau, hover số hiện x)
  if (selectedContainer) {
    if (compareSelectedColumns.length === 0) {
      selectedContainer.innerHTML = `<div class="compare-cols-empty-hint">Chưa có cột nào được lựa chọn. Hãy bấm vào các ô cột ở danh sách bên dưới để chọn.</div>`;
    } else {
      selectedContainer.innerHTML = compareSelectedColumns.map((col, idx) => {
        const safeCol = escapeCompareHtml(col);
        return `
          <div class="compare-col-chip is-selected-chip" data-col="${safeCol}">
            <span class="compare-col-chip-label">${safeCol}</span>
            ${buildOrderBadgeHtml(idx + 1, col, true)}
          </div>
        `;
      }).join('');
    }
  }

  // 2. Render phần dưới: Danh sách các cột (ô bo nét đứt, luôn có sẵn ô tròn nhỏ rỗng ở sau để tránh nhảy layout)
  if (allContainer) {
    if (allCols.length === 0) {
      allContainer.innerHTML = `<div class="compare-cols-empty-hint">Chưa có dữ liệu cột. Vui lòng bỏ tệp Excel, CSV hoặc JSON vào 2 ô phía trên trước.</div>`;
    } else {
      const q = compareColSearchQuery;
      const filteredCols = q
        ? allCols.filter(c => {
            if (typeof matchVietnameseSearch === 'function') {
              return matchVietnameseSearch(c, q);
            }
            return c.toLowerCase().includes(q);
          })
        : allCols;

      if (filteredCols.length === 0) {
        allContainer.innerHTML = `<div class="compare-cols-empty-hint">Không tìm thấy cột nào khớp với "<strong>${escapeCompareHtml(q)}</strong>".</div>`;
      } else {
        allContainer.innerHTML = filteredCols.map(col => {
          const orderIdx = compareSelectedColumns.indexOf(col);
          const isSelected = orderIdx !== -1;
          const safeCol = escapeCompareHtml(col);
          const badgeHtml = buildOrderBadgeHtml(isSelected ? orderIdx + 1 : '', col, isSelected);

          return `
            <div class="compare-col-chip is-catalog-chip ${isSelected ? 'is-active' : ''}"
                 data-col="${safeCol}"
                 onclick="toggleCompareColumn(this.dataset.col)"
                 title="${isSelected ? 'Nhấn để bỏ chọn cột này' : 'Nhấn để chọn cột này'}">
              <span class="compare-col-chip-label">${safeCol}</span>
              ${badgeHtml}
            </div>
          `;
        }).join('');
      }
    }
  }

  if (modalBody) {
    modalBody.scrollTop = prevScrollTop;
  }
}

// ========================================================
// POPUP "LỰA CHỌN CHẾ ĐỘ SO SÁNH" (BIỂU ĐỒ VENN + LẤY / LOẠI)
// ========================================================
const compareSelectedVennRegions = new Set(); // 'only1' | 'both' | 'only2'

function updateCompareVennRegionsUI() {
  const regionMap = {
    only1: { elId: 'compareVennRegionOnly1', textId: 'compareVennTextOnly1', shortLabel: 'File 1', label: 'Chỉ File 1' },
    both: { elId: 'compareVennRegionBoth', textId: 'compareVennTextBoth', shortLabel: 'Chung', label: 'Chung File 1 & File 2' },
    only2: { elId: 'compareVennRegionOnly2', textId: 'compareVennTextOnly2', shortLabel: 'File 2', label: 'Chỉ File 2' }
  };

  const hasAnySelection = compareSelectedVennRegions.size > 0;
  const svgEl = document.getElementById('compareVennSvg');
  if (svgEl) {
    svgEl.classList.toggle('has-any-selection', hasAnySelection);
  }

  Object.entries(regionMap).forEach(([key, info]) => {
    const el = document.getElementById(info.elId);
    const textEl = document.getElementById(info.textId);
    const isSelected = compareSelectedVennRegions.has(key);

    if (el) {
      el.classList.toggle('is-selected', isSelected);
      el.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      // Đưa vùng đang chọn lên cuối trong SVG (trước các thẻ text) để nét đứt không bị vùng khác che mất
      if (isSelected && el.parentNode) {
        const firstText = el.parentNode.querySelector('text');
        if (firstText) {
          el.parentNode.insertBefore(el, firstText);
        }
      }
    }

    if (textEl) {
      textEl.textContent = isSelected ? `✓ ${info.shortLabel}` : info.shortLabel;
      textEl.classList.toggle('is-dimmed', hasAnySelection && !isSelected);
    }
  });

  const hintEl = document.getElementById('compareVennSelectedHint');
  if (hintEl) {
    if (!hasAnySelection) {
      hintEl.textContent = 'Bấm trực tiếp vào từng vùng trên biểu đồ để chọn (có thể chọn nhiều vùng)';
    } else {
      const names = ['only1', 'both', 'only2']
        .filter(k => compareSelectedVennRegions.has(k))
        .map(k => regionMap[k].label);
      hintEl.innerHTML = `Đang chọn: <strong>${names.join(' + ')}</strong>`;
    }
  }
}

function toggleCompareVennRegion(regionKey) {
  if (!['only1', 'both', 'only2'].includes(regionKey)) return;
  if (compareSelectedVennRegions.has(regionKey)) {
    compareSelectedVennRegions.delete(regionKey);
  } else {
    compareSelectedVennRegions.add(regionKey);
  }
  updateCompareVennRegionsUI();
}

let compareActionMode = null; // 'include' (Lấy dữ liệu) | 'exclude' (Loại dữ liệu) | null

function updateCompareActionModeUI() {
  const btnInc = document.getElementById('btnCompareModeInclude');
  const btnExc = document.getElementById('btnCompareModeExclude');
  if (btnInc) {
    btnInc.classList.toggle('is-active', compareActionMode === 'include');
    btnInc.classList.toggle('is-dimmed', compareActionMode === 'exclude');
  }
  if (btnExc) {
    btnExc.classList.toggle('is-active', compareActionMode === 'exclude');
    btnExc.classList.toggle('is-dimmed', compareActionMode === 'include');
  }
}

function selectCompareActionMode(mode) {
  if (mode !== 'include' && mode !== 'exclude') return;
  compareActionMode = mode;
  updateCompareActionModeUI();
}

function openCompareModeModal() {
  const modal = document.getElementById('compareModeModal');
  if (!modal) return;

  const lbl1 = document.getElementById('compareVennLabel1');
  const lbl2 = document.getElementById('compareVennLabel2');
  if (lbl1) {
    lbl1.textContent = compareSlotFiles[1]
      ? `File 1: ${compareSlotFiles[1].name}`
      : 'File 1: Chưa chọn tệp';
  }
  if (lbl2) {
    lbl2.textContent = compareSlotFiles[2]
      ? `File 2: ${compareSlotFiles[2].name}`
      : 'File 2: Chưa chọn tệp';
  }

  updateCompareVennRegionsUI();
  updateCompareActionModeUI();
  modal.classList.add('open');
}

function closeCompareModeModal() {
  const modal = document.getElementById('compareModeModal');
  if (modal) modal.classList.remove('open');
}

// ========================================================
// LỊCH SỬ LỌC ĐỘC LẬP CHO TAB SO SÁNH FILE
// ========================================================
let compareResultDataset = []; // Dữ liệu kết quả đang hiển thị trên bảng so sánh
let compareFilterHistoryList = []; // Danh sách các dòng bị loại / xóa tại tab So sánh File
let compareHistorySelectedIds = new Set();
let compareHistorySelectedReasons = null; // null = chọn tất cả
let compareHistorySearchQuery = '';
let compareHistoryCurrentPage = 1;
let compareHistoryPageSize = 50;

function updateCompareHistoryButtonUI() {
  const countEl = document.getElementById('compareHistoryCount');
  if (countEl) {
    countEl.textContent = compareFilterHistoryList.length.toLocaleString();
  }
}

function openCompareHistoryModal() {
  const modal = document.getElementById('compareHistoryModal');
  if (!modal) return;
  renderCompareHistoryTable();
  modal.classList.add('open');
}

function closeCompareHistoryModal() {
  const modal = document.getElementById('compareHistoryModal');
  if (modal) modal.classList.remove('open');
  const menu = document.getElementById('compareHistoryReasonDropdownMenu');
  if (menu) menu.style.display = 'none';
}

function onCompareHistorySearchInput(val) {
  compareHistorySearchQuery = String(val || '').trim().toLowerCase();
  compareHistoryCurrentPage = 1;
  renderCompareHistoryTable();
}

function toggleCompareHistoryReasonDropdown(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('compareHistoryReasonDropdownMenu');
  if (!menu) return;
  menu.style.display = (menu.style.display === 'flex' || menu.style.display === 'block') ? 'none' : 'flex';
}

function toggleCompareHistoryReasonFilter(reasonKey, isChecked, e) {
  if (e) e.stopPropagation();
  const allKeys = getCompareHistoryReasonKeys();
  if (!compareHistorySelectedReasons) {
    compareHistorySelectedReasons = new Set(allKeys);
  }
  if (isChecked) compareHistorySelectedReasons.add(reasonKey);
  else compareHistorySelectedReasons.delete(reasonKey);
  compareHistoryCurrentPage = 1;
  renderCompareHistoryTable();
}

function selectAllCompareHistoryReasons(e) {
  if (e) e.stopPropagation();
  compareHistorySelectedReasons = new Set(getCompareHistoryReasonKeys());
  compareHistoryCurrentPage = 1;
  renderCompareHistoryTable();
}

function deselectAllCompareHistoryReasons(e) {
  if (e) e.stopPropagation();
  compareHistorySelectedReasons = new Set();
  compareHistoryCurrentPage = 1;
  renderCompareHistoryTable();
}

function getCompareHistoryReasonKeys() {
  const keys = new Set();
  compareFilterHistoryList.forEach(entry => {
    keys.add(String(entry.reason || 'Khác').trim() || 'Khác');
  });
  return Array.from(keys);
}

function updateCompareHistoryReasonDropdownUI(reasonCounts) {
  const container = document.getElementById('compareHistoryReasonList');
  const btnText = document.getElementById('compareHistoryReasonBtnText');
  const summaryText = document.getElementById('compareHistoryReasonSummaryText');
  if (!container) return;

  const allKeys = Object.keys(reasonCounts);
  if (!compareHistorySelectedReasons) {
    compareHistorySelectedReasons = new Set(allKeys);
  }
  const selectedCount = allKeys.filter(k => compareHistorySelectedReasons.has(k)).length;

  if (btnText) {
    if (allKeys.length === 0 || selectedCount === allKeys.length) {
      btnText.textContent = `🏷️ Nguyên nhân: Tất cả (${allKeys.length}) ▾`;
    } else {
      btnText.textContent = `🏷️ Nguyên nhân: ${selectedCount}/${allKeys.length} ▾`;
    }
  }

  let totalLines = 0;
  allKeys.forEach(k => {
    if (compareHistorySelectedReasons.has(k)) totalLines += (reasonCounts[k] || 0);
  });
  if (summaryText) {
    summaryText.innerHTML = `Đang chọn: <strong>${selectedCount}/${allKeys.length}</strong> lý do (<strong>${totalLines.toLocaleString()}</strong> dòng)`;
  }

  if (allKeys.length === 0) {
    container.innerHTML = '<div style="padding: 12px; text-align: center; color: var(--text-muted); font-size: 0.8rem;">Không có nguyên nhân nào</div>';
    return;
  }

  container.innerHTML = allKeys.map((key, idx) => {
    const isChecked = compareHistorySelectedReasons.has(key);
    const safeId = `chkCmpHistReason_${idx}`;
    return `
      <div class="history-reason-item">
        <div class="history-reason-item-left">
          <input type="checkbox" id="${safeId}" data-reason="${escapeCompareHtml(key)}" ${isChecked ? 'checked' : ''} onchange="toggleCompareHistoryReasonFilter(this.dataset.reason, this.checked, event)">
          <label for="${safeId}" style="cursor: pointer; user-select: none; font-weight: 600;">${escapeCompareHtml(key)}</label>
        </div>
        <span class="history-reason-count-badge">${(reasonCounts[key] || 0).toLocaleString()} dòng</span>
      </div>
    `;
  }).join('');
}

function getFilteredCompareHistoryItems() {
  let items = compareFilterHistoryList.slice();
  if (compareHistorySelectedReasons) {
    items = items.filter(entry => {
      const k = String(entry.reason || 'Khác').trim() || 'Khác';
      return compareHistorySelectedReasons.has(k);
    });
  }
  if (compareHistorySearchQuery) {
    const q = compareHistorySearchQuery;
    items = items.filter(entry => {
      const rowText = Array.isArray(entry.cells) ? entry.cells.join(' ') : JSON.stringify(entry.row || {});
      const target = `${rowText} ${entry.sourceLabel || ''} ${entry.reason || ''}`.toLowerCase();
      return target.includes(q);
    });
  }
  return items;
}

function getCompareHistoryColumns() {
  if (compareMasterSlot && Array.isArray(compareSlotColumns[compareMasterSlot]) && compareSlotColumns[compareMasterSlot].length > 0) {
    return compareSlotColumns[compareMasterSlot];
  }
  const merged = getMergedCompareColumns();
  if (merged.length > 0) return merged;
  const firstWithCols = compareFilterHistoryList.find(e => Array.isArray(e.headers) && e.headers.length > 0);
  return firstWithCols ? firstWithCols.headers : [];
}

function extractCompareRowPreviewMeta(cols, cells) {
  let name = '';
  let cat = '';
  let addr = '';
  if (Array.isArray(cols) && Array.isArray(cells)) {
    cols.forEach((h, i) => {
      const k = normalizeCompareColKey(h);
      const val = String(cells[i] ?? '').trim();
      if (!val) return;
      if (!name && (k.includes('tên') || k === 'name' || k === 'title' || k === 'restaurant_name' || k === 'hotel_name')) {
        name = val;
      } else if (!cat && (k.includes('category') || k.includes('loại') || k.includes('danh mục'))) {
        cat = val;
      } else if (!addr && (k.includes('address') || k.includes('địa chỉ'))) {
        addr = val;
      }
    });
    if (!name && cells[0]) name = String(cells[0] ?? '').trim();
  }
  return { name, cat, addr };
}

function isCompareUrlCell(colHeader, val) {
  const s = String(val ?? '').trim();
  if (!s) return false;
  const hk = normalizeCompareColKey(colHeader);
  const isUrlHeader = hk === 'url' || hk.includes('maps') || hk.includes('link');
  const looksLikeUrl = /^https?:\/\//i.test(s) || /google\.com\/maps|maps\.google\.|goo\.gl\/maps/i.test(s);
  return looksLikeUrl || (isUrlHeader && s.includes('.'));
}

function renderCompareDataCellHtml(val, colHeader, rowId, rowMeta, isFirstCol) {
  const cls = isFirstCol ? 'compare-col-first' : 'compare-col-data';
  const strVal = String(val ?? '');
  if (isCompareUrlCell(colHeader, strVal)) {
    const trimmed = strVal.trim().replace(/^'+/, '');
    const linkHref = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return `<td class="${cls} col-maps" style="text-align: center;"><a class="cell-link" data-maps-preview="1" data-row-id="${escapeCompareHtml(rowId)}" data-maps-name="${escapeCompareHtml(rowMeta.name)}" data-maps-cat="${escapeCompareHtml(rowMeta.cat)}" data-maps-addr="${escapeCompareHtml(rowMeta.addr)}" href="${escapeCompareHtml(linkHref)}" target="_blank" rel="noreferrer">📍 Mở Maps</a></td>`;
  }
  return `<td class="${cls}" title="${escapeCompareHtml(strVal)}">${escapeCompareHtml(strVal)}</td>`;
}

function renderCompareHistoryTable() {
  updateCompareHistoryButtonUI();

  const totalBadge = document.getElementById('compareHistoryTotalBadge');
  const countAll = document.getElementById('compareHistCountAll');
  if (totalBadge) totalBadge.textContent = `${compareFilterHistoryList.length.toLocaleString()} mục`;
  if (countAll) countAll.textContent = compareFilterHistoryList.length.toLocaleString();

  const reasonCounts = {};
  compareFilterHistoryList.forEach(entry => {
    const k = String(entry.reason || 'Khác').trim() || 'Khác';
    reasonCounts[k] = (reasonCounts[k] || 0) + 1;
  });
  updateCompareHistoryReasonDropdownUI(reasonCounts);

  const filtered = getFilteredCompareHistoryItems();
  const tbody = document.getElementById('compareHistoryTableBody');
  const thead = document.getElementById('compareHistoryTableHead');
  const emptyState = document.getElementById('compareHistoryEmptyState');
  const tableEl = document.getElementById('compareHistoryTable');
  const paginationBar = document.getElementById('compareHistoryPaginationBar');

  const cols = getCompareHistoryColumns();
  if (thead) {
    const colHeadersHtml = cols.length > 0
      ? cols.map((c, cIdx) => {
          const cls = cIdx === 0 ? 'compare-col-first' : 'compare-col-data';
          return `<th class="${cls}">${escapeCompareHtml(c)}</th>`;
        }).join('')
      : '<th class="compare-col-first">Dữ liệu</th>';
    thead.innerHTML = `
      <tr>
        <th class="col-checkbox" style="width: 44px; text-align: center;">
          <input type="checkbox" id="compareHistorySelectAll" onchange="toggleSelectAllCompareHistory(this.checked)">
        </th>
        <th class="col-stt" style="width: 60px; text-align: center;">STT</th>
        ${colHeadersHtml}
        <th style="width: 110px; text-align: center;">Nguồn tệp</th>
        <th style="min-width: 170px;">Nguyên nhân</th>
        <th style="width: 110px; text-align: center;">Thao tác</th>
      </tr>
    `;
  }

  const showingCountEl = document.getElementById('compareHistoryShowingCount');
  if (showingCountEl) showingCountEl.textContent = filtered.length.toLocaleString();

  if (filtered.length === 0) {
    if (tbody) tbody.innerHTML = '';
    if (tableEl) tableEl.style.display = 'none';
    if (emptyState) emptyState.style.display = 'flex';
    if (paginationBar) paginationBar.style.display = 'none';
    updateCompareHistoryBulkUI();
    return;
  }

  if (tableEl) tableEl.style.display = 'table';
  if (emptyState) emptyState.style.display = 'none';

  const effectiveSize = (compareHistoryPageSize === 'all') ? Math.max(1, filtered.length) : (Number(compareHistoryPageSize) || 50);
  const totalPages = Math.max(1, Math.ceil(filtered.length / effectiveSize));
  if (compareHistoryCurrentPage > totalPages) compareHistoryCurrentPage = totalPages;
  const startIdx = (compareHistoryCurrentPage - 1) * effectiveSize;
  const endIdx = Math.min(startIdx + effectiveSize, filtered.length);
  const pageItems = filtered.slice(startIdx, endIdx);

  if (tbody) {
    tbody.innerHTML = pageItems.map((entry, idx) => {
      const stt = startIdx + idx + 1;
      const isChecked = compareHistorySelectedIds.has(String(entry.id));
      const cells = Array.isArray(entry.cells) ? entry.cells : [];
      const rowMeta = extractCompareRowPreviewMeta(cols, cells);
      const dataColsHtml = cols.length > 0
        ? cols.map((colName, cIdx) => renderCompareDataCellHtml(cells[cIdx] ?? '', colName, entry.id, rowMeta, cIdx === 0)).join('')
        : `<td class="compare-col-first">${escapeCompareHtml(cells.join(' | '))}</td>`;

      return `
        <tr data-id="${escapeCompareHtml(entry.id)}">
          <td class="col-checkbox" style="text-align: center;">
            <input type="checkbox" class="compare-hist-row-cb" data-id="${escapeCompareHtml(entry.id)}" ${isChecked ? 'checked' : ''} onchange="toggleCompareHistoryRow('${escapeCompareHtml(entry.id)}', this.checked)">
          </td>
          <td class="col-stt" style="text-align: center; font-weight: 700; color: var(--text-muted);">${stt}</td>
          ${dataColsHtml}
          <td style="text-align: center;"><span class="cell-cat">${escapeCompareHtml(entry.sourceLabel || 'File 1')}</span></td>
          <td><span class="history-reason-badge">${escapeCompareHtml(entry.reason || 'Đã lọc')}</span></td>
          <td style="text-align: center; white-space: nowrap;">
            <button type="button" class="btn-tiny" onclick="restoreCompareHistoryItem('${escapeCompareHtml(entry.id)}')" title="Khôi phục dòng này">↩️</button>
            <button type="button" class="btn-tiny btn-tiny-muted" onclick="deleteCompareHistoryItem('${escapeCompareHtml(entry.id)}')" title="Xóa vĩnh viễn">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  if (paginationBar) {
    paginationBar.style.display = 'flex';
    const startEl = document.getElementById('compareHistoryPageStart');
    const endEl = document.getElementById('compareHistoryPageEnd');
    const totalEl = document.getElementById('compareHistoryTotalItems');
    const jumpInput = document.getElementById('compareHistoryPageJumpInput');
    const totalPagesEl = document.getElementById('compareHistoryTotalPages');
    const btnFirst = document.getElementById('btnCompareHistoryFirstPage');
    const btnPrev = document.getElementById('btnCompareHistoryPrevPage');
    const btnNext = document.getElementById('btnCompareHistoryNextPage');
    const btnLast = document.getElementById('btnCompareHistoryLastPage');

    if (startEl) startEl.textContent = startIdx + 1;
    if (endEl) endEl.textContent = endIdx;
    if (totalEl) totalEl.textContent = filtered.length.toLocaleString();
    if (jumpInput) {
      jumpInput.value = compareHistoryCurrentPage;
      jumpInput.max = totalPages;
    }
    if (totalPagesEl) totalPagesEl.textContent = totalPages.toLocaleString();
    if (btnFirst) btnFirst.disabled = compareHistoryCurrentPage <= 1;
    if (btnPrev) btnPrev.disabled = compareHistoryCurrentPage <= 1;
    if (btnNext) btnNext.disabled = compareHistoryCurrentPage >= totalPages;
    if (btnLast) btnLast.disabled = compareHistoryCurrentPage >= totalPages;
  }

  updateCompareHistoryBulkUI();
}

function goToCompareHistoryPage(page) {
  compareHistoryCurrentPage = Math.max(1, Number(page) || 1);
  renderCompareHistoryTable();
}

function changeCompareHistoryPage(delta) {
  goToCompareHistoryPage(compareHistoryCurrentPage + Number(delta || 0));
}

function goToCompareHistoryLastPage() {
  const filtered = getFilteredCompareHistoryItems();
  const effectiveSize = (compareHistoryPageSize === 'all') ? Math.max(1, filtered.length) : (Number(compareHistoryPageSize) || 50);
  const totalPages = Math.max(1, Math.ceil(filtered.length / effectiveSize));
  goToCompareHistoryPage(totalPages);
}

function changeCompareHistoryPageSize(size) {
  compareHistoryPageSize = (size === 'all') ? 'all' : (Number(size) || 50);
  compareHistoryCurrentPage = 1;
  renderCompareHistoryTable();
}

function toggleCompareHistoryRow(id, isChecked) {
  if (isChecked) compareHistorySelectedIds.add(String(id));
  else compareHistorySelectedIds.delete(String(id));
  updateCompareHistoryBulkUI();
}

function toggleSelectAllCompareHistory(isChecked) {
  const filtered = getFilteredCompareHistoryItems();
  const startIdx = (compareHistoryCurrentPage - 1) * compareHistoryPageSize;
  const pageItems = filtered.slice(startIdx, startIdx + compareHistoryPageSize);
  pageItems.forEach(entry => {
    if (isChecked) compareHistorySelectedIds.add(String(entry.id));
    else compareHistorySelectedIds.delete(String(entry.id));
  });
  renderCompareHistoryTable();
}

function updateCompareHistoryBulkUI() {
  const btn = document.getElementById('btnCompareHistoryBulkDelete');
  if (btn) {
    if (compareHistorySelectedIds.size > 0) {
      btn.style.display = 'inline-flex';
      btn.textContent = `🗑️ Xóa đã chọn (${compareHistorySelectedIds.size})`;
    } else {
      btn.style.display = 'none';
    }
  }
}

function addItemsToCompareHistory(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return;
  entries.forEach((entry, i) => {
    compareFilterHistoryList.push({
      id: entry.id || `cmphist_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}`,
      cells: entry.cells || [],
      headers: entry.headers || [],
      sourceLabel: entry.sourceLabel || 'File 1',
      reason: entry.reason || 'Đã lọc',
      timestamp: new Date().toLocaleTimeString('vi-VN')
    });
  });
  updateCompareHistoryButtonUI();
}

function restoreCompareHistoryItem(id) {
  const idx = compareFilterHistoryList.findIndex(e => String(e.id) === String(id));
  if (idx === -1) return;
  const [entry] = compareFilterHistoryList.splice(idx, 1);
  compareHistorySelectedIds.delete(String(id));
  compareResultDataset.push(entry);
  renderCompareHistoryTable();
  renderCompareResultTable();
  if (typeof showToast === 'function') {
    showToast('Đã khôi phục 1 dòng trở lại bảng so sánh!', 'success');
  }
}

function restoreAllCompareHistoryItems() {
  const filtered = getFilteredCompareHistoryItems();
  if (filtered.length === 0) return;
  const restoreSet = new Set(filtered.map(e => String(e.id)));
  compareFilterHistoryList = compareFilterHistoryList.filter(e => {
    if (restoreSet.has(String(e.id))) {
      compareResultDataset.push(e);
      compareHistorySelectedIds.delete(String(e.id));
      return false;
    }
    return true;
  });
  renderCompareHistoryTable();
  renderCompareResultTable();
  if (typeof showToast === 'function') {
    showToast(`Đã khôi phục ${filtered.length} dòng trở lại bảng so sánh!`, 'success');
  }
}

function deleteCompareHistoryItem(id) {
  compareFilterHistoryList = compareFilterHistoryList.filter(e => String(e.id) !== String(id));
  compareHistorySelectedIds.delete(String(id));
  renderCompareHistoryTable();
}

function bulkDeleteCompareHistoryItems() {
  if (compareHistorySelectedIds.size === 0) return;
  const count = compareHistorySelectedIds.size;
  compareFilterHistoryList = compareFilterHistoryList.filter(e => !compareHistorySelectedIds.has(String(e.id)));
  compareHistorySelectedIds.clear();
  renderCompareHistoryTable();
  if (typeof showToast === 'function') {
    showToast(`Đã xóa vĩnh viễn ${count} dòng khỏi lịch sử lọc!`, 'info');
  }
}

function clearAllCompareHistoryData() {
  if (compareFilterHistoryList.length === 0) return;
  compareFilterHistoryList = [];
  compareHistorySelectedIds.clear();
  compareHistorySelectedReasons = null;
  renderCompareHistoryTable();
  if (typeof showToast === 'function') {
    showToast('Đã xóa sạch toàn bộ lịch sử lọc của tab So sánh File!', 'info');
  }
}

function copyCompareTsvUsingTextarea(text, count, colDesc) {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (typeof showToast === 'function') {
      if (successful) {
        showToast(`Đã sao chép thành công ${count.toLocaleString()} hàng dữ liệu (${colDesc}) vào Clipboard!`, 'success');
      } else {
        showToast('Không thể tự động sao chép! Trình duyệt chặn quyền truy cập Clipboard.', 'error');
      }
    }
  } catch (err) {
    if (typeof showToast === 'function') {
      showToast('Lỗi khi sao chép vào Clipboard: ' + (err.message || err), 'error');
    }
  }
}

function copyCompareTsvToClipboard(tsvText, rowCount, colDesc) {
  if (typeof showToast === 'function') {
    showToast(`Đang sao chép ${rowCount.toLocaleString()} hàng dữ liệu (${colDesc}) vào Clipboard...`, 'info');
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(tsvText).then(() => {
      if (typeof showToast === 'function') {
        showToast(`Đã sao chép thành công ${rowCount.toLocaleString()} hàng dữ liệu (${colDesc}) vào Clipboard!`, 'success');
      }
    }).catch(() => {
      copyCompareTsvUsingTextarea(tsvText, rowCount, colDesc);
    });
  } else {
    copyCompareTsvUsingTextarea(tsvText, rowCount, colDesc);
  }
}

function copyCompareResultData() {
  if (!compareResultDataset || compareResultDataset.length === 0) {
    if (typeof showToast === 'function') {
      showToast('Không có dữ liệu trong bảng để sao chép!', 'warning');
    }
    return;
  }

  const cols = (compareResultHeaders && compareResultHeaders.length > 0)
    ? compareResultHeaders
    : ((compareResultDataset[0] && Array.isArray(compareResultDataset[0].headers)) ? compareResultDataset[0].headers : []);

  const colCount = cols.length > 0
    ? cols.length
    : (Array.isArray(compareResultDataset[0].cells) ? compareResultDataset[0].cells.length : 0);

  const lines = compareResultDataset.map(row => {
    const cells = Array.isArray(row.cells) ? row.cells : [];
    const rowVals = [];
    for (let c = 0; c < colCount; c++) {
      const raw = (cells[c] !== undefined && cells[c] !== null) ? String(cells[c]) : '';
      rowVals.push(raw.replace(/\t/g, ' ').replace(/\r?\n/g, ' ').trim());
    }
    return rowVals.join('\t');
  });

  const tsvText = lines.join('\r\n');
  copyCompareTsvToClipboard(tsvText, compareResultDataset.length, `${colCount} cột`);
}

function copyCompareHistoryData() {
  const filtered = getFilteredCompareHistoryItems();
  if (filtered.length === 0) {
    if (typeof showToast === 'function') showToast('Không có dữ liệu trong bảng lịch sử để sao chép!', 'warning');
    return;
  }
  const cols = getCompareHistoryColumns();
  const dataColCount = cols.length > 0
    ? cols.length
    : (Array.isArray(filtered[0].cells) ? filtered[0].cells.length : 0);
  const totalColCount = dataColCount + 2; // + Nguồn tệp + Nguyên nhân

  const lines = filtered.map(entry => {
    const cells = Array.isArray(entry.cells) ? entry.cells : [];
    const rowVals = [];
    for (let c = 0; c < dataColCount; c++) {
      const raw = (cells[c] !== undefined && cells[c] !== null) ? String(cells[c]) : '';
      rowVals.push(raw.replace(/\t/g, ' ').replace(/\r?\n/g, ' ').trim());
    }
    rowVals.push(String(entry.sourceLabel || '').replace(/\t/g, ' ').replace(/\r?\n/g, ' ').trim());
    rowVals.push(String(entry.reason || '').replace(/\t/g, ' ').replace(/\r?\n/g, ' ').trim());
    return rowVals.join('\t');
  });

  const tsvText = lines.join('\r\n');
  copyCompareTsvToClipboard(tsvText, filtered.length, `${totalColCount} cột`);
}

if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', (e) => {
    const wrapper = document.getElementById('compareHistoryReasonDropdownWrapper');
    const menu = document.getElementById('compareHistoryReasonDropdownMenu');
    if (wrapper && menu && (!e.target || !wrapper.contains(e.target))) {
      menu.style.display = 'none';
    }
  });
}

// ========================================================
// THỰC THI SO SÁNH & HIỂN THỊ BẢNG KẾT QUẢ (LẤY / LOẠI DỮ LIỆU)
// ========================================================
let compareResultHeaders = [];
let compareCurrentPage = 1;
let comparePageSize = 50;

function normalizeCompareCellValue(val) {
  let s = String(val ?? '');
  if (typeof s.normalize === 'function') s = s.normalize('NFC');
  s = s
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim()
    .replace(/^'+/, '')
    .replace(/\s+/g, ' ');

  if (/^https?:\/\//i.test(s)) {
    if (/google\.com\/maps|maps\.google\./i.test(s)) {
      const placeIdMatch = s.match(/!19s([^!?&#/]+)/i);
      if (placeIdMatch && placeIdMatch[1]) {
        return `gmaps_pid:${placeIdMatch[1].toLowerCase()}`;
      }
      const featureIdMatch = s.match(/!1s(0x[0-9a-f]+:0x[0-9a-f]+)/i);
      if (featureIdMatch && featureIdMatch[1]) {
        return `gmaps_fid:${featureIdMatch[1].toLowerCase()}`;
      }
    }

    const qIdx = s.indexOf('?');
    if (qIdx !== -1) {
      const base = s.slice(0, qIdx);
      const query = s.slice(qIdx + 1)
        .split('&')
        .filter(part => part && !/^g_ep=/i.test(part))
        .join('&');
      s = query ? `${base}?${query}` : base;
    }
  }

  return s.toLocaleLowerCase('vi-VN');
}

async function extractFullRowsFromCompareFile(file, expectedHeaders) {
  if (!file) return [];
  const fileName = String(file.name || '').toLowerCase();
  const yieldMain = (typeof ProcessingOverlay !== 'undefined' && ProcessingOverlay.yieldToMain)
    ? () => ProcessingOverlay.yieldToMain()
    : () => Promise.resolve();

  try {
    if (fileName.endsWith('.json')) {
      const text = await file.text();
      await yieldMain();
      const parsed = JSON.parse(text);
      await yieldMain();
      if (!Array.isArray(parsed) || parsed.length === 0) return [];

      if (Array.isArray(parsed[0])) {
        return parsed.slice(1).map(row => expectedHeaders.map((_, idx) => row[idx] ?? ''));
      }
      if (typeof parsed[0] === 'object' && parsed[0] !== null) {
        const headerKeys = expectedHeaders.map(h => normalizeCompareColKey(h));
        const out = [];
        for (let i = 0; i < parsed.length; i++) {
          const obj = parsed[i];
          const objKeyMap = new Map();
          Object.keys(obj || {}).forEach(k => objKeyMap.set(normalizeCompareColKey(k), obj[k]));
          out.push(headerKeys.map(hk => objKeyMap.get(hk) ?? ''));
          if (i > 0 && i % 5000 === 0) await yieldMain();
        }
        return out;
      }
      return [];
    }

    if (typeof XLSX === 'undefined') return [];
    const buffer = await file.arrayBuffer();
    await yieldMain();
    const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array', cellDates: false, raw: false });
    await yieldMain();
    const firstSheet = workbook.SheetNames && workbook.SheetNames[0];
    if (!firstSheet) return [];

    const sheet = workbook.Sheets[firstSheet];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    await yieldMain();
    if (!rows || rows.length === 0) return [];

    let headerRowIdx = 0;
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      if (Array.isArray(rows[i]) && rows[i].some(cell => String(cell ?? '').trim() !== '')) {
        headerRowIdx = i;
        break;
      }
    }

    const headerRow = rows[headerRowIdx] || [];
    const headerPosMap = new Map();
    headerRow.forEach((cell, colIdx) => {
      const k = normalizeCompareColKey(cell);
      if (k && !headerPosMap.has(k)) {
        headerPosMap.set(k, colIdx);
      }
    });
    const headerColIndices = expectedHeaders.map((h, idx) => {
      const found = headerPosMap.get(normalizeCompareColKey(h));
      return found !== undefined ? found : idx;
    });

    const out = [];
    for (let i = headerRowIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (Array.isArray(r) && r.some(cell => String(cell ?? '').trim() !== '')) {
        out.push(headerColIndices.map(colIdx => r[colIdx] ?? ''));
      }
      if (i > 0 && i % 5000 === 0) await yieldMain();
    }
    return out;
  } catch (err) {
    console.warn('Lỗi đọc dữ liệu từ tệp so sánh:', err);
    return [];
  }
}

function buildCompareOutcome(only1Rows, bothRowsFile1, bothRowsFile2, only2Rows, headers, selectedRegions, actionMode) {
  const selOnly1 = selectedRegions.has('only1');
  const selBoth = selectedRegions.has('both');
  const selOnly2 = selectedRegions.has('only2');

  const resultRows = [];
  const excludedHistoryEntries = [];

  const pushMergedMainRow = (item, labelOverride) => {
    resultRows.push({
      id: `cmpres_${item.sourceSlot}_${item.rowIdx}_${Math.random().toString(36).slice(2, 7)}`,
      cells: item.cells,
      headers: headers,
      sourceLabel: labelOverride || item.sourceLabel
    });
  };

  const iterateDeduplicatedShared = (shared1, shared2, onUniqueItem) => {
    const seenSharedKeys = new Set();
    shared1.forEach(item => {
      if (!seenSharedKeys.has(item.key)) {
        seenSharedKeys.add(item.key);
        onUniqueItem(item);
      }
    });
    shared2.forEach(item => {
      if (!seenSharedKeys.has(item.key)) {
        seenSharedKeys.add(item.key);
        onUniqueItem(item);
      }
    });
  };

  if (actionMode === 'include') {
    // CHẾ ĐỘ LẤY DỮ LIỆU: Chỉ đưa các vùng được chọn ra bảng chính (phần chung gộp lại thành 1 dòng duy nhất)
    if (selOnly1) {
      only1Rows.forEach(item => pushMergedMainRow(item, 'File 1'));
    }
    if (selBoth) {
      iterateDeduplicatedShared(bothRowsFile1, bothRowsFile2, item => pushMergedMainRow(item, 'File 1 & File 2'));
    }
    if (selOnly2) {
      only2Rows.forEach(item => pushMergedMainRow(item, 'File 2'));
    }
  } else {
    // CHẾ ĐỘ LOẠI DỮ LIỆU:
    // - Vùng được chọn bị loại và đưa vào Lịch sử lọc (riêng phần chung gộp 2 file thành 1 dòng duy nhất)
    // - Vùng không bị chọn hiển thị ra bảng chính
    if (selOnly1) {
      only1Rows.forEach(item => {
        excludedHistoryEntries.push({
          cells: item.cells,
          headers: headers,
          sourceLabel: 'File 1',
          reason: 'Loại chỉ File 1 (File 1)'
        });
      });
    } else {
      only1Rows.forEach(item => pushMergedMainRow(item, 'File 1'));
    }

    if (selBoth) {
      iterateDeduplicatedShared(bothRowsFile1, bothRowsFile2, item => {
        excludedHistoryEntries.push({
          cells: item.cells,
          headers: headers,
          sourceLabel: 'File 1 & File 2',
          reason: 'Loại phần chung (File 1 & File 2)'
        });
      });
    } else {
      iterateDeduplicatedShared(bothRowsFile1, bothRowsFile2, item => pushMergedMainRow(item, 'File 1 & File 2'));
    }

    if (selOnly2) {
      only2Rows.forEach(item => {
        excludedHistoryEntries.push({
          cells: item.cells,
          headers: headers,
          sourceLabel: 'File 2',
          reason: 'Loại chỉ File 2 (File 2)'
        });
      });
    } else {
      only2Rows.forEach(item => pushMergedMainRow(item, 'File 2'));
    }
  }

  return {
    resultRows,
    excludedHistoryEntries,
    stats: {
      only1: only1Rows.length,
      both1: bothRowsFile1.length,
      both2: bothRowsFile2.length,
      only2: only2Rows.length
    }
  };
}

/**
 * Tính toán kết quả so sánh giữa rows1 (File 1) và rows2 (File 2) theo:
 * - selectedCols: Danh sách tên cột tiêu chí từ Cấu hình so
 * - selectedRegions: Set các vùng Venn ('only1' | 'both' | 'only2')
 * - actionMode: 'include' (Lấy dữ liệu) | 'exclude' (Loại dữ liệu)
 */
function runCompareComputation(rows1, rows2, headers, selectedCols, selectedRegions, actionMode) {
  const headerIndexMap = new Map();
  headers.forEach((h, i) => headerIndexMap.set(normalizeCompareColKey(h), i));

  const targetColIndices = selectedCols
    .map(c => headerIndexMap.get(normalizeCompareColKey(c)))
    .filter(idx => idx !== undefined);

  const buildCompositeKey = (cells) => {
    const parts = [];
    for (const colIdx of targetColIndices) {
      const norm = normalizeCompareCellValue(cells[colIdx]);
      // Quy tắc ô trống: Nếu có bất kỳ cột tiêu chí nào trống -> không tính là khớp trùng
      if (!norm) return null;
      parts.push(norm);
    }
    return parts.join('\u0001');
  };

  const keys1 = new Set();
  const tagged1 = rows1.map((cells, i) => {
    const key = buildCompositeKey(cells);
    if (key !== null) keys1.add(key);
    return { rowIdx: i, cells, key, sourceSlot: 1, sourceLabel: 'File 1' };
  });

  const keys2 = new Set();
  const tagged2 = rows2.map((cells, i) => {
    const key = buildCompositeKey(cells);
    if (key !== null) keys2.add(key);
    return { rowIdx: i, cells, key, sourceSlot: 2, sourceLabel: 'File 2' };
  });

  const only1Rows = [];
  const bothRowsFile1 = [];
  const bothRowsFile2 = [];
  const only2Rows = [];

  tagged1.forEach(item => {
    if (item.key !== null && keys2.has(item.key)) bothRowsFile1.push(item);
    else only1Rows.push(item);
  });

  tagged2.forEach(item => {
    if (item.key !== null && keys1.has(item.key)) bothRowsFile2.push(item);
    else only2Rows.push(item);
  });

  return buildCompareOutcome(only1Rows, bothRowsFile1, bothRowsFile2, only2Rows, headers, selectedRegions, actionMode);
}

async function runCompareComputationAsync(rows1, rows2, headers, selectedCols, selectedRegions, actionMode) {
  const hasChunkRunner = (typeof ProcessingOverlay !== 'undefined' && typeof ProcessingOverlay.runChunked === 'function');
  if (!hasChunkRunner) {
    return runCompareComputation(rows1, rows2, headers, selectedCols, selectedRegions, actionMode);
  }

  const headerIndexMap = new Map();
  headers.forEach((h, i) => headerIndexMap.set(normalizeCompareColKey(h), i));

  const targetColIndices = selectedCols
    .map(c => headerIndexMap.get(normalizeCompareColKey(c)))
    .filter(idx => idx !== undefined);

  const buildCompositeKey = (cells) => {
    const parts = [];
    for (const colIdx of targetColIndices) {
      const norm = normalizeCompareCellValue(cells[colIdx]);
      if (!norm) return null;
      parts.push(norm);
    }
    return parts.join('\u0001');
  };

  const keys1 = new Set();
  const tagged1 = new Array(rows1.length);
  await ProcessingOverlay.runChunked(rows1, {
    stagePrefix: 'Đang lập khóa so sánh File 1',
    processItem: (cells, i) => {
      const key = buildCompositeKey(cells);
      if (key !== null) keys1.add(key);
      tagged1[i] = { rowIdx: i, cells, key, sourceSlot: 1, sourceLabel: 'File 1' };
    }
  });

  const keys2 = new Set();
  const tagged2 = new Array(rows2.length);
  await ProcessingOverlay.runChunked(rows2, {
    stagePrefix: 'Đang lập khóa so sánh File 2',
    processItem: (cells, i) => {
      const key = buildCompositeKey(cells);
      if (key !== null) keys2.add(key);
      tagged2[i] = { rowIdx: i, cells, key, sourceSlot: 2, sourceLabel: 'File 2' };
    }
  });

  const only1Rows = [];
  const bothRowsFile1 = [];
  const bothRowsFile2 = [];
  const only2Rows = [];

  await ProcessingOverlay.runChunked(tagged1, {
    stagePrefix: 'Đang phân loại dữ liệu File 1',
    processItem: (item) => {
      if (item.key !== null && keys2.has(item.key)) bothRowsFile1.push(item);
      else only1Rows.push(item);
    }
  });

  await ProcessingOverlay.runChunked(tagged2, {
    stagePrefix: 'Đang phân loại dữ liệu File 2',
    processItem: (item) => {
      if (item.key !== null && keys1.has(item.key)) bothRowsFile2.push(item);
      else only2Rows.push(item);
    }
  });

  ProcessingOverlay.update({ stage: 'Đang tổng hợp kết quả hiển thị...', percent: 95 });
  await ProcessingOverlay.yieldToMain();

  return buildCompareOutcome(only1Rows, bothRowsFile1, bothRowsFile2, only2Rows, headers, selectedRegions, actionMode);
}

async function executeCompareFiles() {
  if (!compareSlotFiles[1] || !compareSlotFiles[2]) {
    if (typeof showToast === 'function') {
      showToast('Vui lòng chọn đầy đủ cả File 1 và File 2 trước khi thực hiện so sánh!', 'warning');
    }
    return;
  }

  if (!Array.isArray(compareSelectedColumns) || compareSelectedColumns.length === 0) {
    if (typeof showToast === 'function') {
      showToast('Vui lòng mở "Cấu hình so" và chọn ít nhất 1 cột tiêu chí để so sánh!', 'warning');
    }
    return;
  }

  if (compareSelectedVennRegions.size === 0) {
    if (typeof showToast === 'function') {
      showToast('Vui lòng bấm chọn ít nhất 1 vùng trên biểu đồ (File 1, Chung hoặc File 2)!', 'warning');
    }
    return;
  }

  if (compareActionMode !== 'include' && compareActionMode !== 'exclude') {
    if (typeof showToast === 'function') {
      showToast('Vui lòng chọn cơ chế "Lấy dữ liệu" hoặc "Loại dữ liệu"!', 'warning');
    }
    return;
  }

  const masterHeaders = (compareMasterSlot && Array.isArray(compareSlotColumns[compareMasterSlot]) && compareSlotColumns[compareMasterSlot].length > 0)
    ? compareSlotColumns[compareMasterSlot]
    : getMergedCompareColumns();

  closeCompareModeModal();

  if (typeof ProcessingOverlay !== 'undefined' && ProcessingOverlay.show) {
    ProcessingOverlay.show('Đang so sánh dữ liệu 2 tệp', `Đang đọc tệp 1: ${compareSlotFiles[1].name}...`, 0);
    await ProcessingOverlay.yieldToMain();
  }

  try {
    const rows1 = await extractFullRowsFromCompareFile(compareSlotFiles[1], masterHeaders);

    if (typeof ProcessingOverlay !== 'undefined' && ProcessingOverlay.update) {
      ProcessingOverlay.update({ stage: `Đang đọc tệp 2: ${compareSlotFiles[2].name}...` });
      await ProcessingOverlay.yieldToMain();
    }
    const rows2 = await extractFullRowsFromCompareFile(compareSlotFiles[2], masterHeaders);

    const outcome = await runCompareComputationAsync(
      rows1,
      rows2,
      masterHeaders,
      compareSelectedColumns,
      compareSelectedVennRegions,
      compareActionMode
    );

    compareResultHeaders = masterHeaders;
    compareResultDataset = outcome.resultRows;
    compareCurrentPage = 1;

    if (compareActionMode === 'exclude' && outcome.excludedHistoryEntries.length > 0) {
      addItemsToCompareHistory(outcome.excludedHistoryEntries);
    }

    if (typeof ProcessingOverlay !== 'undefined' && ProcessingOverlay.update) {
      ProcessingOverlay.update({ stage: 'Đang hiển thị kết quả lên bảng...', percent: 99 });
      await ProcessingOverlay.yieldToMain();
    }

    renderCompareResultTable();

    if (typeof showToast === 'function') {
      if (compareActionMode === 'include') {
        showToast(`Đã lấy ${outcome.resultRows.length.toLocaleString()} dòng dữ liệu hiển thị ra bảng chính!`, 'success');
      } else {
        showToast(`Đã loại ${outcome.excludedHistoryEntries.length.toLocaleString()} dòng vào Lịch sử lọc; giữ lại ${outcome.resultRows.length.toLocaleString()} dòng trên bảng chính!`, 'success');
      }
    }
  } catch (err) {
    console.error('Lỗi khi so sánh dữ liệu:', err);
    if (typeof showToast === 'function') {
      showToast('Có lỗi xảy ra khi so sánh tệp: ' + (err && err.message ? err.message : 'Không xác định'), 'error');
    }
  } finally {
    if (typeof ProcessingOverlay !== 'undefined' && ProcessingOverlay.hide) {
      ProcessingOverlay.hide();
    }
  }
}

function renderCompareResultTable() {
  const emptyState = document.getElementById('compareEmptyState');
  const tableEl = document.getElementById('compareDataTable');
  const thead = document.getElementById('compareTableHead');
  const tbody = document.getElementById('compareTableBody');
  const paginationBar = document.getElementById('comparePaginationBar');

  if (!compareResultDataset || compareResultDataset.length === 0) {
    if (tableEl) tableEl.style.display = 'none';
    if (emptyState) emptyState.style.display = 'flex';
    if (paginationBar) paginationBar.style.display = 'none';
    return;
  }

  const cols = (compareResultHeaders && compareResultHeaders.length > 0)
    ? compareResultHeaders
    : ((compareResultDataset[0] && Array.isArray(compareResultDataset[0].headers)) ? compareResultDataset[0].headers : []);

  if (thead) {
    const dataHeaders = cols.map((c, cIdx) => {
      const cls = cIdx === 0 ? 'compare-col-first' : 'compare-col-data';
      return `<th class="${cls}">${escapeCompareHtml(c)}</th>`;
    }).join('');
    thead.innerHTML = `
      <tr>
        <th class="col-stt" style="width: 60px; text-align: center;">STT</th>
        ${dataHeaders}
        <th style="width: 120px; text-align: center;">Nguồn tệp</th>
        <th style="width: 90px; text-align: center;">Thao tác</th>
      </tr>
    `;
  }

  const effectiveSize = (comparePageSize === 'all') ? Math.max(1, compareResultDataset.length) : (Number(comparePageSize) || 50);
  const totalPages = Math.max(1, Math.ceil(compareResultDataset.length / effectiveSize));
  if (compareCurrentPage > totalPages) compareCurrentPage = totalPages;
  const startIdx = (compareCurrentPage - 1) * effectiveSize;
  const endIdx = Math.min(startIdx + effectiveSize, compareResultDataset.length);
  const pageItems = compareResultDataset.slice(startIdx, endIdx);

  if (tbody) {
    tbody.innerHTML = pageItems.map((row, idx) => {
      const stt = startIdx + idx + 1;
      const cells = Array.isArray(row.cells) ? row.cells : [];
      const rowMeta = extractCompareRowPreviewMeta(cols, cells);
      const dataTds = cols.map((colName, cIdx) =>
        renderCompareDataCellHtml(cells[cIdx] ?? '', colName, row.id, rowMeta, cIdx === 0)
      ).join('');
      return `
        <tr data-id="${escapeCompareHtml(row.id)}">
          <td class="col-stt" style="text-align: center; font-weight: 700; color: var(--text-muted);">${stt}</td>
          ${dataTds}
          <td style="text-align: center;"><span class="cell-cat">${escapeCompareHtml(row.sourceLabel || '')}</span></td>
          <td style="text-align: center;">
            <button type="button" class="btn-tiny btn-tiny-muted" onclick="deleteCompareResultRow('${escapeCompareHtml(row.id)}')" title="Xóa dòng này vào Lịch sử lọc">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  if (tableEl) tableEl.style.display = 'table';
  if (emptyState) emptyState.style.display = 'none';

  if (paginationBar) {
    paginationBar.style.display = 'flex';
    const startEl = document.getElementById('comparePageStart');
    const endEl = document.getElementById('comparePageEnd');
    const totalEl = document.getElementById('comparePageTotal');
    const jumpInput = document.getElementById('comparePageJumpInput');
    const totalPagesEl = document.getElementById('compareTotalPages');
    const btnFirst = document.getElementById('btnCompareFirstPage');
    const btnPrev = document.getElementById('btnComparePrevPage');
    const btnNext = document.getElementById('btnCompareNextPage');
    const btnLast = document.getElementById('btnCompareLastPage');

    if (startEl) startEl.textContent = startIdx + 1;
    if (endEl) endEl.textContent = endIdx;
    if (totalEl) totalEl.textContent = compareResultDataset.length.toLocaleString();
    if (jumpInput) {
      jumpInput.value = compareCurrentPage;
      jumpInput.max = totalPages;
    }
    if (totalPagesEl) totalPagesEl.textContent = totalPages.toLocaleString();
    if (btnFirst) btnFirst.disabled = compareCurrentPage <= 1;
    if (btnPrev) btnPrev.disabled = compareCurrentPage <= 1;
    if (btnNext) btnNext.disabled = compareCurrentPage >= totalPages;
    if (btnLast) btnLast.disabled = compareCurrentPage >= totalPages;
  }
}

function goToComparePage(page) {
  compareCurrentPage = Math.max(1, Number(page) || 1);
  renderCompareResultTable();
}

function changeComparePage(delta) {
  goToComparePage(compareCurrentPage + Number(delta || 0));
}

function goToCompareLastPage() {
  const effectiveSize = (comparePageSize === 'all') ? Math.max(1, compareResultDataset.length) : (Number(comparePageSize) || 50);
  const totalPages = Math.max(1, Math.ceil(compareResultDataset.length / effectiveSize));
  goToComparePage(totalPages);
}

function changeComparePageSize(size) {
  comparePageSize = (size === 'all') ? 'all' : (Number(size) || 50);
  compareCurrentPage = 1;
  renderCompareResultTable();
}

function deleteCompareResultRow(id) {
  const idx = compareResultDataset.findIndex(r => String(r.id) === String(id));
  if (idx === -1) return;
  const [removed] = compareResultDataset.splice(idx, 1);
  addItemsToCompareHistory([{
    cells: removed.cells,
    headers: removed.headers,
    sourceLabel: removed.sourceLabel || 'File 1',
    reason: 'Xóa thủ công tại bảng'
  }]);
  renderCompareResultTable();
}

if (typeof window !== 'undefined') {
  window.compareSlotFiles = compareSlotFiles;
  window.compareSlotColumns = compareSlotColumns;
  window.getCompareMasterSlot = () => compareMasterSlot;
  window.validateCompareColumnsMatch = validateCompareColumnsMatch;
  window.getMergedCompareColumns = getMergedCompareColumns;
  window.openCompareColumnsModal = openCompareColumnsModal;
  window.closeCompareColumnsModal = closeCompareColumnsModal;
  window.openCompareModeModal = openCompareModeModal;
  window.closeCompareModeModal = closeCompareModeModal;
  window.selectCompareActionMode = selectCompareActionMode;
  window.executeCompareFiles = executeCompareFiles;
  window.runCompareComputation = runCompareComputation;
  window.renderCompareResultTable = renderCompareResultTable;
  window.deleteCompareResultRow = deleteCompareResultRow;
  window.toggleCompareVennRegion = toggleCompareVennRegion;
  window.getSelectedCompareVennRegions = () => Array.from(compareSelectedVennRegions);
  window.toggleCompareColumn = toggleCompareColumn;
  window.removeCompareColumn = removeCompareColumn;
  window.clearAllCompareSelectedColumns = clearAllCompareSelectedColumns;
  window.openCompareHistoryModal = openCompareHistoryModal;
  window.closeCompareHistoryModal = closeCompareHistoryModal;
  window.addItemsToCompareHistory = addItemsToCompareHistory;
  window.restoreCompareHistoryItem = restoreCompareHistoryItem;
  window.restoreAllCompareHistoryItems = restoreAllCompareHistoryItems;
  window.deleteCompareHistoryItem = deleteCompareHistoryItem;
  window.bulkDeleteCompareHistoryItems = bulkDeleteCompareHistoryItems;
  window.clearAllCompareHistoryData = clearAllCompareHistoryData;
  window.copyCompareHistoryData = copyCompareHistoryData;
  window.copyCompareResultData = copyCompareResultData;
  window.updateCompareHistoryButtonUI = updateCompareHistoryButtonUI;
}
