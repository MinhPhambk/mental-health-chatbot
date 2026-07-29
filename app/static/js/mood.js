/* ============================================================
   An Yên · mood.js — Theo dõi tâm trạng
============================================================ */
'use strict';

const Mood = {
  selected: null,

  init() {
    this.$picker = document.getElementById('moodPicker');
    this.$note = document.getElementById('moodNote');
    this.$saveBtn = document.getElementById('moodSaveBtn');

    this.$picker.querySelectorAll('.mood-option').forEach(opt => {
      opt.addEventListener('click', () => {
        this.$picker.querySelectorAll('.mood-option').forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        this.selected = parseInt(opt.dataset.mood, 10);
        this.$saveBtn.disabled = false;
      });
    });

    this.$saveBtn.addEventListener('click', () => this.save());
    this.render();
  },

  emoji(level) {
    return ['', '😞', '😕', '😐', '🙂', '😊'][level] || '😐';
  },

  label(level) {
    return ['', 'Rất tệ', 'Tệ', 'Bình thường', 'Tốt', 'Rất tốt'][level] || '';
  },

  save() {
    if (!this.selected) return;
    const note = this.$note.value.trim();
    const logs = Store.get('mood.logs', []);
    logs.push({
      id: Date.now(),
      level: this.selected,
      note: note,
      at: new Date().toISOString(),
    });
    Store.set('mood.logs', logs);

    // Huy hiệu: Mood Check (suy ra từ mood.logs) + nhật ký nếu có ghi chú
    if (typeof Badges !== 'undefined') {
      if (note) Badges.log('journal'); else Badges.renderAll();
    }

    this.$picker.querySelectorAll('.mood-option').forEach(o => o.classList.remove('selected'));
    this.$note.value = '';
    this.selected = null;
    this.$saveBtn.disabled = true;

    const original = this.$saveBtn.textContent;
    this.$saveBtn.textContent = '✓ Đã lưu';
    setTimeout(() => { this.$saveBtn.textContent = original; }, 1400);

    this.render();
  },

  render() {
    this.renderChart();
    this.renderList();
  },

  renderChart() {
    const logs = Store.get('mood.logs', []);
    const svg = document.getElementById('moodSvg');
    const sub = document.getElementById('moodChartSub');

    if (logs.length === 0) {
      svg.innerHTML = '';
      sub.textContent = 'Chưa có dữ liệu — hãy ghi lại tâm trạng đầu tiên.';
      return;
    }

    const now = new Date(); now.setHours(0,0,0,0);
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now); d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayLogs = logs.filter(l => l.at.slice(0, 10) === key);
      const avg = dayLogs.length === 0 ? null :
        dayLogs.reduce((s, l) => s + l.level, 0) / dayLogs.length;
      days.push({ date: d, avg });
    }

    sub.textContent = `Bạn đã ghi nhận ${logs.length} lần. Trung bình gần đây: ` +
      this.label(Math.round(logs.slice(-7).reduce((s,l) => s+l.level, 0) / Math.min(logs.length, 7))) + '.';

    const W = 600, H = 200, PAD_X = 24, PAD_TOP = 20, PAD_BOTTOM = 30;
    const innerW = W - PAD_X * 2;
    const innerH = H - PAD_TOP - PAD_BOTTOM;
    const xStep = innerW / 13;
    const yFor = level => PAD_TOP + innerH - ((level - 1) / 4) * innerH;

    let parts = [];
    for (let lv = 1; lv <= 5; lv++) {
      const y = yFor(lv);
      parts.push(`<line x1="${PAD_X}" y1="${y}" x2="${W - PAD_X}" y2="${y}" stroke="var(--line-soft)" stroke-width="1"/>`);
    }
    let path = '';
    let firstSet = false;
    days.forEach((d, i) => {
      if (d.avg === null) return;
      const x = PAD_X + i * xStep;
      const y = yFor(d.avg);
      path += firstSet ? `L${x},${y} ` : `M${x},${y} `;
      firstSet = true;
    });
    if (path)
      parts.push(`<path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`);

    days.forEach((d, i) => {
      const x = PAD_X + i * xStep;
      if (d.avg !== null) {
        const y = yFor(d.avg);
        parts.push(`<circle cx="${x}" cy="${y}" r="4" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/>`);
      }
      if (i % 3 === 0 || i === 13) {
        const lbl = d.date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
        parts.push(`<text x="${x}" y="${H - 10}" font-size="10" fill="var(--ink-mute)" text-anchor="middle" font-family="Geist">${lbl}</text>`);
      }
    });

    svg.innerHTML = parts.join('\n');
  },

  renderList() {
    const list = document.getElementById('moodLogList');
    const logs = Store.get('mood.logs', []).slice().reverse().slice(0, 20);
    if (logs.length === 0) {
      list.innerHTML = '<p class="text-mute text-sm">Chưa có ghi chép nào.</p>';
      return;
    }
    list.innerHTML = logs.map(l => `
      <div class="mood-log-item">
        <span class="emoji">${this.emoji(l.level)}</span>
        <div class="meta">
          <div class="date">${App.formatDate(l.at)} · ${this.label(l.level)}</div>
          ${l.note ? `<div class="note">${App.escapeHtml(l.note)}</div>` : ''}
        </div>
        <button class="del" data-id="${l.id}">Xóa</button>
      </div>
    `).join('');
    list.querySelectorAll('.del').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!confirm('Xóa ghi chép này?')) return;
        const all = Store.get('mood.logs', []);
        Store.set('mood.logs', all.filter(l => l.id !== parseInt(btn.dataset.id, 10)));
        this.render();
      });
    });
  },
};

document.addEventListener('DOMContentLoaded', () => Mood.init());
