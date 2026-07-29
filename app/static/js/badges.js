/* ============================================================
   An Yên · badges.js — Huy hiệu / Gamification
   Theo dõi thói quen qua localStorage và hiển thị huy hiệu.
   API: Badges.log('chat'|'mood'|'journal'|'relax')
============================================================ */
'use strict';

const Badges = {
  ICONS: {
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>',
    flower: '<circle cx="12" cy="12" r="2.5"/><path d="M12 4.5a2.6 2.6 0 0 0 0 5.2M12 14.3a2.6 2.6 0 0 0 0 5.2M4.5 12a2.6 2.6 0 0 0 5.2 0M14.3 12a2.6 2.6 0 0 0 5.2 0"/>',
    medal: '<circle cx="12" cy="9" r="6"/><path d="M9 14.5 7.5 22 12 19l4.5 3L15 14.5"/>',
  },

  _svg(key) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
      stroke-linecap="round" stroke-linejoin="round">${this.ICONS[key] || ''}</svg>`;
  },

  _today() { return new Date().toISOString().slice(0, 10); },

  _addDay(key) {
    const days = Store.get(key, []) || [];
    const t = this._today();
    if (!days.includes(t)) { days.push(t); Store.set(key, days); }
  },

  log(type) {
    if (type === 'chat') this._addDay('badges.chatDays');
    else if (type === 'journal') this._addDay('badges.journalDays');
    else if (type === 'relax')
      Store.set('badges.relaxCount', (Store.get('badges.relaxCount', 0) || 0) + 1);
    // 'mood' được suy ra trực tiếp từ mood.logs — chỉ cần vẽ lại
    this.renderAll();
  },

  // Chuỗi ngày liên tiếp kết thúc ở hôm nay (hoặc hôm qua nếu hôm nay chưa có)
  _streak(days) {
    const set = new Set(days || []);
    if (set.size === 0) return 0;
    const iso = d => d.toISOString().slice(0, 10);
    const d = new Date(); d.setHours(0, 0, 0, 0);
    if (!set.has(iso(d))) {
      d.setDate(d.getDate() - 1);
      if (!set.has(iso(d))) return 0;
    }
    let n = 0;
    while (set.has(iso(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  },

  compute() {
    const chatStreak = this._streak(Store.get('badges.chatDays', []));
    const journalDays = (Store.get('badges.journalDays', []) || []).length;
    const moodCount = (Store.get('mood.logs', []) || []).length;
    const relaxCount = Store.get('badges.relaxCount', 0) || 0;
    const defs = [
      { icon: 'flame',  title: 'Bền bỉ trò chuyện', desc: 'Chat 7 ngày liên tiếp', cur: chatStreak, goal: 7 },
      { icon: 'book',   title: 'Người viết nhật ký', desc: 'Viết nhật ký 10 ngày', cur: journalDays, goal: 10 },
      { icon: 'smile',  title: 'Thấu hiểu cảm xúc', desc: 'Mood Check 30 lần', cur: moodCount, goal: 30 },
      { icon: 'flower', title: 'Tĩnh tại', desc: 'Hoàn thành 5 bài tập thư giãn', cur: relaxCount, goal: 5 },
    ];
    return defs.map(b => ({
      ...b,
      earned: b.cur >= b.goal,
      pct: Math.min(100, Math.round((b.cur / b.goal) * 100)),
    }));
  },

  render(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const badges = this.compute();
    const earned = badges.filter(b => b.earned).length;
    el.innerHTML = `
      <div class="badges-head">
        <p class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
          <span class="badges-medal">${this._svg('medal')}</span> Huy hiệu của bạn</p>
        <span class="badges-count">${earned}/${badges.length}</span>
      </div>
      <div class="badges-grid">
        ${badges.map(b => `
          <div class="badge-card ${b.earned ? 'earned' : ''}">
            <div class="badge-emoji">${this._svg(b.icon)}</div>
            <div class="badge-info">
              <div class="badge-title">${App.escapeHtml(b.title)}${b.earned ? ' <span class="badge-check">✓</span>' : ''}</div>
              <div class="badge-desc">${App.escapeHtml(b.desc)}</div>
              <div class="badge-bar"><div class="badge-bar-fill" style="width:${b.pct}%"></div></div>
              <div class="badge-prog">${Math.min(b.cur, b.goal)} / ${b.goal}</div>
            </div>
          </div>`).join('')}
      </div>`;
  },

  renderAll() {
    if (document.getElementById('badgesPanel')) this.render('badgesPanel');
  },
};

document.addEventListener('DOMContentLoaded', () => Badges.renderAll());
