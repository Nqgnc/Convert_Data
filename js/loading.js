/**
 * GLOBAL LOADING OVERLAY & NON-BLOCKING CHUNKED TASK RUNNER
 * Hiển thị tiến độ xử lý thực tế và chia nhỏ tác vụ theo time-budget (~18ms/frame)
 * để tránh đứng máy / crash trình duyệt khi xử lý dữ liệu lớn.
 */

(function (global) {
  const DEFAULT_BUDGET_MS = 18;
  let taskStartTime = 0;
  let elapsedTimer = null;
  let isVisible = false;

  function getEl(id) {
    return document.getElementById(id);
  }

  function formatDuration(ms) {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  }

  function updateElapsedDisplay() {
    const elapsedEl = getEl('loadingModalElapsed');
    if (elapsedEl && taskStartTime > 0) {
      elapsedEl.textContent = formatDuration(Date.now() - taskStartTime);
    }
  }

  function yieldToMain() {
    return new Promise(resolve => {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => setTimeout(resolve, 0));
      } else {
        setTimeout(resolve, 0);
      }
    });
  }

  const ProcessingOverlay = {
    /**
     * Mở popup loading ngay lập tức với thông tin khởi tạo
     */
    show(title = 'Đang xử lý dữ liệu...', stageText = 'Đang khởi tạo...', total = 0) {
      const modal = getEl('globalLoadingModal');
      if (!modal) return;

      const titleEl = getEl('loadingModalTitle');
      const stageEl = getEl('loadingModalStage');
      const percentEl = getEl('loadingModalPercent');
      const fillEl = getEl('loadingProgressFill');
      const countEl = getEl('loadingModalCount');
      const elapsedEl = getEl('loadingModalElapsed');

      taskStartTime = Date.now();
      isVisible = true;

      if (titleEl) titleEl.textContent = title;
      if (stageEl) stageEl.textContent = stageText;
      if (percentEl) percentEl.textContent = '0%';
      if (fillEl) {
        fillEl.style.width = '0%';
        fillEl.classList.remove('is-indeterminate');
        if (!total || total <= 0) {
          fillEl.classList.add('is-indeterminate');
        }
      }
      if (countEl) {
        countEl.textContent = total > 0 ? `0 / ${total.toLocaleString()}` : 'Đang chuẩn bị...';
      }
      if (elapsedEl) elapsedEl.textContent = '0ms';

      modal.classList.add('open');

      if (elapsedTimer) clearInterval(elapsedTimer);
      elapsedTimer = setInterval(updateElapsedDisplay, 150);
    },

    /**
     * Cập nhật tiến độ thực tế trên popup
     * @param {Object} info - { percent, processed, total, stage }
     */
    update(info = {}) {
      if (!isVisible) return;

      const stageEl = getEl('loadingModalStage');
      const percentEl = getEl('loadingModalPercent');
      const fillEl = getEl('loadingProgressFill');
      const countEl = getEl('loadingModalCount');

      if (info.stage !== undefined && stageEl) {
        stageEl.textContent = info.stage;
      }

      let pct = info.percent;
      if (pct === undefined && typeof info.processed === 'number' && typeof info.total === 'number' && info.total > 0) {
        pct = Math.min(100, Math.max(0, Math.round((info.processed / info.total) * 100)));
      }

      if (typeof pct === 'number') {
        if (percentEl) percentEl.textContent = `${pct}%`;
        if (fillEl) {
          fillEl.classList.remove('is-indeterminate');
          fillEl.style.width = `${pct}%`;
        }
      }

      if (typeof info.processed === 'number' && typeof info.total === 'number' && info.total > 0 && countEl) {
        countEl.textContent = `${info.processed.toLocaleString()} / ${info.total.toLocaleString()} dòng`;
      } else if (info.countText !== undefined && countEl) {
        countEl.textContent = info.countText;
      }

      updateElapsedDisplay();
    },

    /**
     * Đóng popup ngay lập tức (không delay giả tạo)
     */
    hide() {
      isVisible = false;
      if (elapsedTimer) {
        clearInterval(elapsedTimer);
        elapsedTimer = null;
      }
      const modal = getEl('globalLoadingModal');
      if (modal) modal.classList.remove('open');
    },

    yieldToMain,

    /**
     * Chạy vòng lặp xử lý mảng lớn theo time-budget (~18ms/lô) để không bao giờ đứng/crash trang.
     * Với dữ liệu nhỏ chạy xong trong <18ms, hàm kết thúc ngay lập tức không gây chậm.
     */
    async runChunked(items, options) {
      const total = Array.isArray(items) ? items.length : 0;
      if (total === 0) return;

      const budgetMs = (options && options.budgetMs) || DEFAULT_BUDGET_MS;
      const processItem = options.processItem;
      const stagePrefix = (options && options.stagePrefix) || 'Đang xử lý dữ liệu';

      let idx = 0;
      while (idx < total) {
        const chunkStart = performance.now();
        while (idx < total && (performance.now() - chunkStart) < budgetMs) {
          processItem(items[idx], idx);
          idx++;
        }

        const pct = Math.round((idx / total) * 100);
        this.update({
          percent: pct,
          processed: idx,
          total,
          stage: `${stagePrefix}... (${idx.toLocaleString()} / ${total.toLocaleString()})`
        });

        // Nhường luồng chính để trình duyệt vẽ lại tiến độ và tránh treo tab
        if (idx < total) {
          await yieldToMain();
        }
      }
    },

    /**
     * Wrapper an toàn đảm bảo luôn đóng loading khi xong hoặc có lỗi
     */
    async runTask(title, stageText, total, asyncFn) {
      this.show(title, stageText, total);
      await yieldToMain();
      try {
        return await asyncFn(this);
      } finally {
        this.hide();
      }
    }
  };

  global.ProcessingOverlay = ProcessingOverlay;
})(window);
