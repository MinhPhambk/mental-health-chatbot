/* ============================================================
   An Yên · common.js
   Chứa: Store, App utilities, mobile menu, settings modal
   Load trên mọi trang (qua base.html)
============================================================ */
'use strict';

// =============================================================
// STORE — Lớp bao quanh localStorage
// =============================================================
const Store = {
  prefix: 'anyen:',
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(this.prefix + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch { return fallback; }
  },
  set(key, value) {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(value));
    } catch (e) { console.warn('Lưu thất bại:', e); }
  },
  remove(key) { localStorage.removeItem(this.prefix + key); },
};

// =============================================================
// APP — Tiện ích dùng chung
// =============================================================
const App = {
  init() {
    this.bindMobileMenu();
    this.bindSettings();
  },

  bindMobileMenu() {
    const burger = document.getElementById('burgerBtn');
    const scrim = document.getElementById('scrim');
    const sidebar = document.getElementById('sidebar');
    if (!burger || !scrim || !sidebar) return;

    burger.addEventListener('click', () => {
      sidebar.classList.add('open');
      scrim.classList.add('open');
    });
    scrim.addEventListener('click', () => this.closeMobileMenu());
  },

  closeMobileMenu() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('scrim')?.classList.remove('open');
  },

  bindSettings() {
    const modal = document.getElementById('settingsModal');
    const btn = document.getElementById('settingsBtn');
    const closeBtn = document.getElementById('closeSettings');
    const status = document.getElementById('serverStatus');
    if (!modal || !btn) return;

    btn.addEventListener('click', async () => {
      this.closeMobileMenu();
      modal.classList.add('open');
      // Kiểm tra trạng thái máy chủ
      if (status) {
        status.textContent = 'Đang kiểm tra…';
        status.style.color = 'var(--ink-mute)';
        try {
          const r = await fetch('/api/health');
          const d = await r.json();
          if (d.ok && d.rag_ready) {
            status.textContent = '✓ Máy chủ hoạt động · RAG sẵn sàng';
            status.style.color = 'var(--good)';
          } else if (d.ok) {
            status.textContent = '⚠ Máy chủ chạy nhưng chưa có tài liệu';
            status.style.color = 'var(--warn)';
          } else {
            status.textContent = '✗ Máy chủ phản hồi bất thường';
            status.style.color = 'var(--crisis)';
          }
        } catch (e) {
          status.textContent = '✗ Không kết nối được máy chủ';
          status.style.color = 'var(--crisis)';
        }
      }
    });
    closeBtn?.addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', e => {
      if (e.target === modal) modal.classList.remove('open');
    });
  },

  // ---------- Helpers dùng chung ----------
  formatDate(iso) {
    const d = new Date(iso);
    const today = new Date(); today.setHours(0,0,0,0);
    const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
    const target = new Date(d); target.setHours(0,0,0,0);
    if (target.getTime() === today.getTime())
      return 'Hôm nay, ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    if (target.getTime() === yesterday.getTime())
      return 'Hôm qua, ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  },

  escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
