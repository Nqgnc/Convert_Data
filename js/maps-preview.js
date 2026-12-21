/**
 * GOOGLE MAPS HOVER PREVIEW CARD
 * Hiển thị card xem trước thông tin địa điểm & ảnh đại diện khi hover vào nút "Mở Maps".
 */

(function (global) {
  const imageCache = new Map();
  let hideTimer = null;
  let showTimer = null;
  let activeUrl = '';
  let initialized = false;

  function getCard() {
    return document.getElementById('mapsPreviewCard');
  }

  function findRowByIdOrUrl(rowId, url) {
    if (rowId) {
      const idNum = Number(rowId);
      if (typeof hotelDataset !== 'undefined' && Array.isArray(hotelDataset)) {
        const found = hotelDataset.find(r => r.id === idNum || String(r.id) === String(rowId));
        if (found) return found;
      }
      if (typeof filterHistoryList !== 'undefined' && Array.isArray(filterHistoryList)) {
        const found = filterHistoryList.find(r => r.id === idNum || String(r.id) === String(rowId));
        if (found) return found;
      }
    }
    if (url && typeof hotelDataset !== 'undefined' && Array.isArray(hotelDataset)) {
      const cleanUrl = url.trim();
      const found = hotelDataset.find(r => r.cells && (r.cells[27] === cleanUrl || r.cells[25] === cleanUrl));
      if (found) return found;
    }
    return null;
  }

  function shortenMapsUrl(url) {
    if (!url) return '';
    try {
      const u = new URL(url);
      const path = u.pathname.length > 26 ? u.pathname.slice(0, 26) + '...' : u.pathname;
      return `${u.hostname.replace(/^www\./, '')}${path}`;
    } catch (e) {
      return url.length > 38 ? url.slice(0, 38) + '...' : url;
    }
  }

  function setNoImageState(message) {
    const imgEl = document.getElementById('mapsPreviewImg');
    const noImgEl = document.getElementById('mapsPreviewNoImage');
    const noImgText = document.getElementById('mapsPreviewNoImageText');
    if (imgEl) {
      imgEl.style.display = 'none';
      imgEl.removeAttribute('src');
    }
    if (noImgText) noImgText.textContent = message || 'Không có ảnh đại diện';
    if (noImgEl) noImgEl.style.display = 'flex';
  }

  function setImageUrl(src) {
    const imgEl = document.getElementById('mapsPreviewImg');
    const noImgEl = document.getElementById('mapsPreviewNoImage');
    if (!src || !imgEl) {
      setNoImageState('Không có ảnh đại diện');
      return;
    }
    imgEl.onerror = () => setNoImageState('Không có ảnh đại diện');
    imgEl.onload = () => {
      if (noImgEl) noImgEl.style.display = 'none';
      imgEl.style.display = 'block';
    };
    imgEl.src = src;
  }

  function positionCard(anchorEl) {
    const card = getCard();
    if (!card || !anchorEl) return;

    const rect = anchorEl.getBoundingClientRect();
    const cardWidth = 340;
    const cardHeight = card.offsetHeight || 310;
    const margin = 10;

    let left = rect.left + (rect.width / 2) - (cardWidth / 2);
    if (left + cardWidth > window.innerWidth - margin) {
      left = window.innerWidth - cardWidth - margin;
    }
    if (left < margin) left = margin;

    let top = rect.bottom + 8;
    if (top + cardHeight > window.innerHeight - margin) {
      top = rect.top - cardHeight - 8;
    }
    if (top < margin) top = margin;

    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(top)}px`;
  }

  async function resolveMapsImage(url, directImage) {
    if (directImage) {
      setImageUrl(directImage);
      return;
    }

    if (imageCache.has(url)) {
      const cached = imageCache.get(url);
      if (cached) setImageUrl(cached);
      else setNoImageState('Không có ảnh đại diện');
      return;
    }

    // Gọi local preview server (hoạt động cả khi mở qua http://127.0.0.1:8765 lẫn file://)
    const apiBase = (window.location.protocol === 'http:' || window.location.protocol === 'https:')
      ? ''
      : 'http://127.0.0.1:8765';

    setNoImageState('Đang tải ảnh đại diện...');
    try {
      const resp = await fetch(`${apiBase}/api/maps-preview?url=${encodeURIComponent(url)}`);
      if (resp.ok) {
        const data = await resp.json();
        const fetchedImg = data && data.image ? data.image : '';
        imageCache.set(url, fetchedImg);
        if (activeUrl === url) {
          if (fetchedImg) setImageUrl(fetchedImg);
          else setNoImageState('Không có ảnh đại diện');
        }
        return;
      }
    } catch (e) {
      if (activeUrl === url) {
        setNoImageState('Không kết nối được server ảnh (Hãy mở bằng Mo_Trang_Web.bat)');
      }
      return;
    }

    setNoImageState('Không có ảnh đại diện');
  }

  function showPreviewForAnchor(anchorEl) {
    const card = getCard();
    if (!card || !anchorEl) return;

    const url = anchorEl.getAttribute('href') || '';
    const rowId = anchorEl.getAttribute('data-row-id');
    const row = findRowByIdOrUrl(rowId, url);

    activeUrl = url;

    const attrName = anchorEl.getAttribute('data-maps-name') || '';
    const attrCat = anchorEl.getAttribute('data-maps-cat') || '';
    const attrAddr = anchorEl.getAttribute('data-maps-addr') || '';

    const name = row && row.cells
      ? (row.cells[0] || 'Địa điểm chưa có tên')
      : (attrName || 'Địa điểm Google Maps');
    const category = row && row.cells
      ? (row.cells[3] || 'Chưa phân loại')
      : attrCat;
    const address = row && row.cells
      ? (row.cells[24] || 'Chưa có địa chỉ')
      : attrAddr;
    const directImage = row ? (row.previewImage || '') : '';

    const headerTitle = document.getElementById('mapsPreviewHeaderTitle');
    const headerUrl = document.getElementById('mapsPreviewHeaderUrl');
    const nameEl = document.getElementById('mapsPreviewName');
    const catEl = document.getElementById('mapsPreviewCat');
    const addrEl = document.getElementById('mapsPreviewAddr');
    const openLink = document.getElementById('mapsPreviewOpenLink');

    if (headerTitle) headerTitle.textContent = name;
    if (headerUrl) headerUrl.textContent = shortenMapsUrl(url);
    if (nameEl) nameEl.textContent = name;
    if (catEl) {
      catEl.textContent = category;
      catEl.style.display = category ? 'block' : 'none';
    }
    if (addrEl) addrEl.textContent = address;
    if (openLink) openLink.href = url;

    card.classList.add('visible');
    card.setAttribute('aria-hidden', 'false');
    positionCard(anchorEl);

    resolveMapsImage(url, directImage);
  }

  function hidePreviewCard() {
    const card = getCard();
    if (!card) return;
    card.classList.remove('visible');
    card.setAttribute('aria-hidden', 'true');
    activeUrl = '';
  }

  function initMapsPreview() {
    if (initialized) return;
    initialized = true;

    const card = getCard();
    const copyBtn = document.getElementById('mapsPreviewCopyBtn');

    if (copyBtn) {
      copyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!activeUrl) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(activeUrl).then(() => {
            if (typeof showToast === 'function') showToast('Đã sao chép link Google Maps!', 'success');
          }).catch(() => {});
        }
      });
    }

    if (card) {
      card.addEventListener('mouseenter', () => {
        if (hideTimer) {
          clearTimeout(hideTimer);
          hideTimer = null;
        }
      });
      card.addEventListener('mouseleave', () => {
        hideTimer = setTimeout(hidePreviewCard, 180);
      });
    }

    document.addEventListener('mouseover', (e) => {
      const anchor = e.target && e.target.closest ? e.target.closest('a[data-maps-preview="1"], a.cell-link') : null;
      if (!anchor) return;

      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
      if (showTimer) clearTimeout(showTimer);
      showTimer = setTimeout(() => showPreviewForAnchor(anchor), 120);
    });

    document.addEventListener('mouseout', (e) => {
      const anchor = e.target && e.target.closest ? e.target.closest('a[data-maps-preview="1"], a.cell-link') : null;
      if (!anchor) return;

      if (showTimer) {
        clearTimeout(showTimer);
        showTimer = null;
      }
      hideTimer = setTimeout(hidePreviewCard, 180);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMapsPreview);
  } else {
    initMapsPreview();
  }

  global.MapsPreviewCard = { hide: hidePreviewCard };
})(window);
