/**
 * COMPARE FILES MODULE (TAB SO SÁNH FILE)
 * Quản lý nạp 2 tệp, trích xuất danh sách cột tổng hợp và popup Lựa chọn cột
 */

const compareSlotFiles = { 1: null, 2: null };
const compareSlotColumns = { 1: [], 2: [] };
let compareSelectedColumns = []; // Danh sách tên cột theo thứ tự được chọn (1, 2, 3...)
let compareColSearchQuery = '';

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

  try {
    if (fileName.endsWith('.json')) {
      const text = await file.text();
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
  compareSlotFiles[slot] = file;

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

  // Trích xuất danh sách cột từ tệp vừa thêm
  const cols = await extractColumnsFromCompareFile(file);
  compareSlotColumns[slot] = cols;
  syncSelectedColumnsWithAvailable();

  const modal = document.getElementById('compareColumnsModal');
  if (modal && modal.classList.contains('open')) {
    renderCompareColumnsModal();
  }
}

function clearCompareSlotFile(slot, event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  compareSlotFiles[slot] = null;
  compareSlotColumns[slot] = [];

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

if (typeof window !== 'undefined') {
  window.compareSlotFiles = compareSlotFiles;
  window.compareSlotColumns = compareSlotColumns;
  window.getMergedCompareColumns = getMergedCompareColumns;
  window.openCompareColumnsModal = openCompareColumnsModal;
  window.closeCompareColumnsModal = closeCompareColumnsModal;
  window.toggleCompareColumn = toggleCompareColumn;
  window.removeCompareColumn = removeCompareColumn;
  window.clearAllCompareSelectedColumns = clearAllCompareSelectedColumns;
}
