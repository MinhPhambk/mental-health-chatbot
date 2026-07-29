/* ============================================================
   An Yên · tools.js — Bài tập thở, grounding, CBT
============================================================ */
'use strict';

const Tools = {
  breathTimer: null,

  // Bằng chứng khoa học cho từng công cụ
  EVIDENCE: {
    breath478: 'https://pubmed.ncbi.nlm.nih.gov/36480101/',
    boxbreath: 'https://www.verywellhealth.com/box-breathing-8423967',
    grounding: 'https://therapist.com/disorders/anxiety/grounding-techniques-for-anxiety/',
    cbt: 'https://arxiv.org/abs/2603.03862',
  },

  evidenceHtml(url) {
    if (!url) return '';
    return `<a class="evidence-link" href="${url}" target="_blank" rel="noopener">
      📚 Bằng chứng khoa học <span class="evidence-arrow">↗</span></a>`;
  },

  init() {
    document.querySelectorAll('.tool-card').forEach(card => {
      card.addEventListener('click', () => this.openTool(card.dataset.tool));
    });
  },

  renderHome() {
    if (this.breathTimer) { clearTimeout(this.breathTimer); this.breathTimer = null; }
    document.getElementById('toolHome').classList.remove('hidden');
    document.getElementById('toolRunner').classList.add('hidden');
  },

  openTool(toolId) {
    if (this.breathTimer) { clearTimeout(this.breathTimer); this.breathTimer = null; }
    document.getElementById('toolHome').classList.add('hidden');
    const runner = document.getElementById('toolRunner');
    runner.classList.remove('hidden');

    if (toolId === 'breath478') this.renderBreath(runner, 'Thở 4 – 7 – 8', [
      { phase: 'in',   text: 'Hít vào bằng mũi', sec: 4 },
      { phase: 'hold', text: 'Giữ hơi',          sec: 7 },
      { phase: 'out',  text: 'Thở ra bằng miệng', sec: 8 },
    ], this.EVIDENCE.breath478);
    else if (toolId === 'boxbreath') this.renderBreath(runner, 'Thở hình hộp 4–4–4–4', [
      { phase: 'in',   text: 'Hít vào',  sec: 4 },
      { phase: 'hold', text: 'Giữ hơi',  sec: 4 },
      { phase: 'out',  text: 'Thở ra',   sec: 4 },
      { phase: 'hold', text: 'Giữ trống', sec: 4 },
    ], this.EVIDENCE.boxbreath);
    else if (toolId === 'grounding') this.renderGrounding(runner);
    else if (toolId === 'cbt') this.renderCBT(runner);
  },

  renderBreath(runner, title, cycle, evidenceUrl) {
    runner.innerHTML = `
      <button class="btn btn-ghost" id="toolBack" style="margin-bottom:14px;">← Quay lại</button>
      <div class="card-soft">
        <p class="card-title">${App.escapeHtml(title)}</p>
        <p class="card-desc">
          Ngồi thoải mái, lưng thẳng. Đặt tay lên bụng. Đi theo nhịp của vòng tròn dưới đây
          trong 3–5 chu kỳ.
        </p>
        ${this.evidenceHtml(evidenceUrl)}
      </div>
      <div class="breath-stage">
        <div class="breath-circle" id="breathCircle">
          <span class="breath-text" id="breathText">Sẵn sàng</span>
        </div>
        <div class="breath-count" id="breathCount">Chu kỳ 0</div>
      </div>
      <div class="flex-row" style="justify-content:center;">
        <button class="btn btn-primary" id="breathStart">Bắt đầu</button>
        <button class="btn" id="breathStop">Dừng</button>
      </div>
    `;
    document.getElementById('toolBack').addEventListener('click', () => this.renderHome());

    let idx = 0, cycleCount = 0, running = false;
    const $circle = document.getElementById('breathCircle');
    const $text = document.getElementById('breathText');
    const $count = document.getElementById('breathCount');

    const tick = () => {
      if (!running) return;
      const step = cycle[idx];
      $circle.classList.remove('in', 'hold', 'out');
      $circle.classList.add(step.phase);
      $text.textContent = step.text;
      $circle.style.transition = `transform ${step.sec}s cubic-bezier(0.4, 0, 0.6, 1)`;
      this.breathTimer = setTimeout(() => {
        idx = (idx + 1) % cycle.length;
        if (idx === 0) { cycleCount++; $count.textContent = `Chu kỳ ${cycleCount}`; }
        tick();
      }, step.sec * 1000);
    };

    document.getElementById('breathStart').addEventListener('click', () => {
      if (running) return;
      running = true; idx = 0; cycleCount = 1;
      $count.textContent = 'Chu kỳ 1';
      Badges.log('relax');
      tick();
    });
    document.getElementById('breathStop').addEventListener('click', () => {
      running = false;
      if (this.breathTimer) clearTimeout(this.breathTimer);
      $text.textContent = 'Dừng lại'; $circle.classList.remove('in', 'hold', 'out');
    });
  },

  renderGrounding(runner) {
    Badges.log('relax');
    const steps = [
      { n: 5, sense: 'NHÌN', title: '5 thứ bạn có thể nhìn thấy', hint: 'Quan sát xung quanh và gọi tên 5 vật. Nhỏ cũng được — một vết nứt trên tường, hạt bụi trong ánh sáng.' },
      { n: 4, sense: 'NGHE', title: '4 âm thanh bạn có thể nghe', hint: 'Lắng nghe có chủ ý. Tiếng quạt, tiếng xe ngoài đường, hơi thở của chính bạn.' },
      { n: 3, sense: 'CHẠM', title: '3 thứ bạn có thể chạm', hint: 'Cảm nhận chất liệu. Vải áo, mặt bàn, làn da của bạn.' },
      { n: 2, sense: 'NGỬI', title: '2 mùi bạn có thể ngửi', hint: 'Nếu không có mùi rõ, hãy nhớ đến 2 mùi yêu thích.' },
      { n: 1, sense: 'NẾM', title: '1 vị bạn có thể nếm', hint: 'Một ngụm nước, vị trong miệng, hoặc nhớ đến món ăn yêu thích.' },
    ];
    runner.innerHTML = `
      <button class="btn btn-ghost" id="toolBack" style="margin-bottom:14px;">← Quay lại</button>
      <div class="card-soft">
        <p class="card-title">Bài tập 5–4–3–2–1</p>
        <p class="card-desc">
          Khi cảm thấy lo âu hoặc choáng ngợp, bài tập này giúp bạn quay về với hiện tại
          bằng 5 giác quan. Hít một hơi sâu trước khi bắt đầu nhé.
        </p>
        ${this.evidenceHtml(this.EVIDENCE.grounding)}
      </div>
      ${steps.map(s => `
        <div class="grounding-step">
          <div class="grounding-step-num">${s.n}</div>
          <div class="grounding-step-title">${App.escapeHtml(s.title)}</div>
          <div class="grounding-step-desc">${App.escapeHtml(s.hint)}</div>
          <div class="grounding-inputs">
            ${Array.from({ length: s.n }).map((_, j) => `
              <input class="input" type="text" placeholder="${s.sense}: ${j + 1}…" />
            `).join('')}
          </div>
        </div>
      `).join('')}
      <p class="text-mute text-sm text-center" style="margin-top:20px;">
        Khi xong, hãy hít một hơi thật sâu và ghi nhận: bạn đang ở đây, ngay bây giờ.
      </p>
    `;
    document.getElementById('toolBack').addEventListener('click', () => this.renderHome());
  },

  renderCBT(runner) {
    const saved = Store.get('cbt.draft', {});
    runner.innerHTML = `
      <button class="btn btn-ghost" id="toolBack" style="margin-bottom:14px;">← Quay lại</button>
      <div class="card-soft">
        <p class="card-title">Ghi chép suy nghĩ (CBT Thought Record)</p>
        <p class="card-desc">
          Khi một suy nghĩ tiêu cực đang khiến bạn khó chịu, đi qua 7 bước dưới đây có thể
          giúp bạn nhìn nó cân bằng hơn. Bản nháp được tự lưu trên trình duyệt.
        </p>
        ${this.evidenceHtml(this.EVIDENCE.cbt)}
      </div>

      <div class="cbt-step">
        <div class="cbt-step-label"><span class="cbt-step-num">01</span><span class="cbt-step-title">Tình huống</span></div>
        <div class="cbt-step-hint">Chuyện gì đã xảy ra? Ở đâu, khi nào, với ai?</div>
        <textarea class="textarea" data-k="situation" rows="2">${App.escapeHtml(saved.situation || '')}</textarea>
      </div>

      <div class="cbt-step">
        <div class="cbt-step-label"><span class="cbt-step-num">02</span><span class="cbt-step-title">Suy nghĩ tự động</span></div>
        <div class="cbt-step-hint">Suy nghĩ nào lập tức xuất hiện trong đầu bạn?</div>
        <textarea class="textarea" data-k="thought" rows="2">${App.escapeHtml(saved.thought || '')}</textarea>
      </div>

      <div class="cbt-step">
        <div class="cbt-step-label"><span class="cbt-step-num">03</span><span class="cbt-step-title">Cảm xúc lúc đó</span></div>
        <div class="cbt-step-hint">Bạn cảm thấy gì? Cường độ bao nhiêu trên thang 0–10?</div>
        <textarea class="textarea" data-k="emotion" rows="1" placeholder="Ví dụ: Lo lắng, xấu hổ, tức giận…">${App.escapeHtml(saved.emotion || '')}</textarea>
        <div class="intensity-slider">
          <input type="range" min="0" max="10" value="${saved.intensityBefore || 5}" data-k="intensityBefore" />
          <span class="intensity-value" id="ibVal">${saved.intensityBefore || 5}/10</span>
        </div>
      </div>

      <div class="cbt-step">
        <div class="cbt-step-label"><span class="cbt-step-num">04</span><span class="cbt-step-title">Bằng chứng ủng hộ suy nghĩ</span></div>
        <div class="cbt-step-hint">Có sự kiện cụ thể nào ủng hộ cho suy nghĩ đó?</div>
        <textarea class="textarea" data-k="evidenceFor" rows="2">${App.escapeHtml(saved.evidenceFor || '')}</textarea>
      </div>

      <div class="cbt-step">
        <div class="cbt-step-label"><span class="cbt-step-num">05</span><span class="cbt-step-title">Bằng chứng phản bác</span></div>
        <div class="cbt-step-hint">Có sự kiện nào trái ngược? Bạn sẽ nói gì với người bạn nếu họ có suy nghĩ này?</div>
        <textarea class="textarea" data-k="evidenceAgainst" rows="2">${App.escapeHtml(saved.evidenceAgainst || '')}</textarea>
      </div>

      <div class="cbt-step">
        <div class="cbt-step-label"><span class="cbt-step-num">06</span><span class="cbt-step-title">Suy nghĩ cân bằng hơn</span></div>
        <div class="cbt-step-hint">Một cách nhìn khác, vừa thật vừa nhẹ nhàng hơn với bản thân?</div>
        <textarea class="textarea" data-k="balanced" rows="2">${App.escapeHtml(saved.balanced || '')}</textarea>
      </div>

      <div class="cbt-step">
        <div class="cbt-step-label"><span class="cbt-step-num">07</span><span class="cbt-step-title">Cảm xúc bây giờ</span></div>
        <div class="cbt-step-hint">Sau khi đi qua các bước, cường độ cảm xúc còn bao nhiêu?</div>
        <div class="intensity-slider">
          <input type="range" min="0" max="10" value="${saved.intensityAfter || 5}" data-k="intensityAfter" />
          <span class="intensity-value" id="iaVal">${saved.intensityAfter || 5}/10</span>
        </div>
      </div>

      <div class="flex-row" style="margin-top:16px;">
        <button class="btn btn-primary" id="cbtSave">Lưu vào nhật ký</button>
        <button class="btn" id="cbtClear">Xóa nháp</button>
      </div>
      <p class="text-mute text-sm" style="margin-top:12px;">
        Các bản đã lưu được giữ trên trình duyệt của bạn.
      </p>
    `;

    document.getElementById('toolBack').addEventListener('click', () => this.renderHome());

    const state = { ...saved };
    runner.querySelectorAll('[data-k]').forEach(el => {
      el.addEventListener('input', () => {
        state[el.dataset.k] = el.value;
        Store.set('cbt.draft', state);
        if (el.dataset.k === 'intensityBefore')
          document.getElementById('ibVal').textContent = el.value + '/10';
        if (el.dataset.k === 'intensityAfter')
          document.getElementById('iaVal').textContent = el.value + '/10';
      });
    });

    document.getElementById('cbtSave').addEventListener('click', () => {
      const records = Store.get('cbt.records', []);
      records.push({ id: Date.now(), at: new Date().toISOString(), ...state });
      Store.set('cbt.records', records);
      Store.remove('cbt.draft');
      Badges.log('journal');
      alert('Đã lưu ghi chép. Cảm ơn bạn đã dành thời gian cho bản thân. 💙');
      this.renderHome();
    });
    document.getElementById('cbtClear').addEventListener('click', () => {
      if (!confirm('Xóa toàn bộ bản nháp hiện tại?')) return;
      Store.remove('cbt.draft');
      this.renderCBT(runner);
    });
  },
};

document.addEventListener('DOMContentLoaded', () => Tools.init());
