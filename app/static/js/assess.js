/* ============================================================
   An Yên · assess.js — PHQ-9, GAD-7, PSS-10
============================================================ */
'use strict';

const Assess = {
  CHOICES_PHQ_GAD: [
    { value: 0, label: 'Không bao giờ' },
    { value: 1, label: 'Một vài ngày' },
    { value: 2, label: 'Hơn nửa số ngày' },
    { value: 3, label: 'Gần như mỗi ngày' },
  ],
  CHOICES_PSS: [
    { value: 0, label: 'Không bao giờ' },
    { value: 1, label: 'Hầu như không' },
    { value: 2, label: 'Thỉnh thoảng' },
    { value: 3, label: 'Khá thường xuyên' },
    { value: 4, label: 'Rất thường xuyên' },
  ],

  TESTS: {
    phq9: {
      name: 'PHQ-9 · Sàng lọc trầm cảm',
      prompt: 'Trong 2 tuần qua, bạn có thường xuyên gặp các vấn đề sau không?',
      questions: [
        'Ít hứng thú hoặc niềm vui khi làm việc gì đó',
        'Cảm thấy buồn chán, trầm cảm, hoặc tuyệt vọng',
        'Khó ngủ, ngủ không ngon giấc, hoặc ngủ quá nhiều',
        'Cảm thấy mệt mỏi hoặc thiếu năng lượng',
        'Chán ăn hoặc ăn quá nhiều',
        'Cảm thấy bản thân tệ, thất bại, hoặc làm gia đình thất vọng',
        'Khó tập trung vào việc gì đó, ví dụ đọc báo hay xem TV',
        'Di chuyển hoặc nói chuyện chậm chạp đến mức người khác nhận ra. Hoặc ngược lại, bồn chồn không thể ngồi yên',
        'Có suy nghĩ rằng tốt hơn nên chết đi hoặc tự làm hại bản thân',
      ],
      choices: 'CHOICES_PHQ_GAD',
      maxScore: 27,
      levels: [
        { max: 4,  name: 'Tối thiểu hoặc không có dấu hiệu', desc: 'Bạn đang có sức khỏe tinh thần ổn định ở thời điểm này. Hãy tiếp tục duy trì các thói quen tốt.' },
        { max: 9,  name: 'Nhẹ', desc: 'Có một vài dấu hiệu nhẹ. Hãy chú ý đến giấc ngủ, vận động và kết nối với người thân.' },
        { max: 14, name: 'Trung bình', desc: 'Có dấu hiệu trầm cảm mức trung bình. Bạn nên cân nhắc gặp chuyên gia tâm lý để được hỗ trợ.' },
        { max: 19, name: 'Trung bình nặng', desc: 'Các dấu hiệu khá rõ rệt. Khuyến nghị gặp chuyên gia tâm lý hoặc bác sĩ chuyên khoa sớm.' },
        { max: 27, name: 'Nặng', desc: 'Các dấu hiệu nghiêm trọng. Vui lòng tìm gặp bác sĩ tâm thần hoặc chuyên gia tâm lý càng sớm càng tốt.' },
      ],
      flagIndex: 8,
    },
    gad7: {
      name: 'GAD-7 · Sàng lọc lo âu',
      prompt: 'Trong 2 tuần qua, bạn có thường xuyên gặp các vấn đề sau không?',
      questions: [
        'Cảm thấy hồi hộp, lo lắng, hoặc căng thẳng',
        'Không thể ngừng hoặc kiểm soát sự lo lắng',
        'Lo lắng quá nhiều về những điều khác nhau',
        'Khó thư giãn',
        'Bồn chồn đến mức khó ngồi yên',
        'Trở nên dễ bực bội hoặc cáu kỉnh',
        'Cảm thấy sợ hãi như có điều gì tồi tệ sắp xảy ra',
      ],
      choices: 'CHOICES_PHQ_GAD',
      maxScore: 21,
      levels: [
        { max: 4,  name: 'Tối thiểu', desc: 'Mức lo âu trong giới hạn bình thường.' },
        { max: 9,  name: 'Nhẹ', desc: 'Lo âu mức nhẹ. Các kỹ thuật thư giãn, thở sâu có thể giúp ích.' },
        { max: 14, name: 'Trung bình', desc: 'Lo âu rõ rệt. Khuyến nghị gặp chuyên gia tâm lý để được hướng dẫn.' },
        { max: 21, name: 'Nặng', desc: 'Lo âu nghiêm trọng. Hãy tìm gặp chuyên gia tâm lý hoặc bác sĩ chuyên khoa.' },
      ],
    },
    pss10: {
      name: 'PSS-10 · Cảm nhận căng thẳng',
      prompt: 'Trong tháng qua, bạn cảm thấy hoặc nghĩ như thế nào về các điều sau?',
      questions: [
        'Bạn cảm thấy buồn bã bởi điều gì đó xảy ra bất ngờ',
        'Bạn cảm thấy không thể kiểm soát những điều quan trọng trong cuộc sống',
        'Bạn cảm thấy lo lắng và căng thẳng',
        'Bạn cảm thấy tự tin về khả năng giải quyết các vấn đề cá nhân',
        'Bạn cảm thấy mọi việc diễn ra theo ý mình',
        'Bạn cảm thấy không thể đối phó với tất cả việc phải làm',
        'Bạn có thể kiểm soát những phiền toái trong cuộc sống',
        'Bạn cảm thấy mình ở thế chủ động',
        'Bạn cảm thấy tức giận vì những điều ngoài tầm kiểm soát',
        'Bạn cảm thấy khó khăn chất đống đến mức không thể vượt qua',
      ],
      choices: 'CHOICES_PSS',
      maxScore: 40,
      reverseIdx: [3, 4, 6, 7],
      levels: [
        { max: 13, name: 'Căng thẳng thấp', desc: 'Bạn đang quản lý căng thẳng khá tốt.' },
        { max: 26, name: 'Căng thẳng trung bình', desc: 'Mức căng thẳng phổ biến. Hãy đảm bảo dành thời gian nghỉ ngơi đủ.' },
        { max: 40, name: 'Căng thẳng cao', desc: 'Bạn đang gặp căng thẳng đáng kể. Cân nhắc tâm sự với người thân hoặc gặp chuyên gia.' },
      ],
    },
  },

  init() {
    document.querySelectorAll('.assess-card').forEach(card => {
      card.addEventListener('click', () => this.startTest(card.dataset.test));
    });
    this.renderHome();
  },

  renderHome() {
    document.getElementById('assessHome').classList.remove('hidden');
    document.getElementById('assessRunner').classList.add('hidden');

    const hist = Store.get('assess.history', []);
    const $hist = document.getElementById('assessHistory');
    if (hist.length === 0) {
      $hist.innerHTML = '<p class="text-mute text-sm">Bạn chưa làm bài đánh giá nào. Hãy thử một bài ở trên.</p>';
      return;
    }
    $hist.innerHTML = hist.slice().reverse().slice(0, 15).map(r => `
      <div class="history-row">
        <span>${App.escapeHtml(this.TESTS[r.test].name)}</span>
        <span class="text-soft">${App.formatDate(r.at)}</span>
        <span class="score">${r.score}/${this.TESTS[r.test].maxScore}</span>
        <span class="tag ${this.tagClass(r.level)}">${App.escapeHtml(r.levelName)}</span>
      </div>
    `).join('');
  },

  tagClass(levelIdx) {
    return ['tag-good', 'tag-good', 'tag-warn', 'tag-warn', 'tag-crisis'][levelIdx] || 'tag-warn';
  },

  startTest(testId) {
    const test = this.TESTS[testId];
    if (!test) return;
    const choices = this[test.choices];
    const state = { testId, answers: new Array(test.questions.length).fill(null) };

    document.getElementById('assessHome').classList.add('hidden');
    const runner = document.getElementById('assessRunner');
    runner.classList.remove('hidden');

    runner.innerHTML = `
      <button class="btn btn-ghost" id="assessBack" style="margin-bottom:14px;">← Quay lại</button>
      <div class="card-soft">
        <p class="card-title">${App.escapeHtml(test.name)}</p>
        <p class="card-desc">${App.escapeHtml(test.prompt)}</p>
      </div>
      <div id="assessQuestions"></div>
      <button class="btn btn-primary btn-block" id="assessSubmit" disabled style="margin-top:16px;">Xem kết quả</button>
    `;

    document.getElementById('assessBack').addEventListener('click', () => this.renderHome());

    const $q = document.getElementById('assessQuestions');
    $q.innerHTML = test.questions.map((q, i) => `
      <div class="question" data-qidx="${i}">
        <div class="question-num">Câu ${i + 1} / ${test.questions.length}</div>
        <div class="question-text">${App.escapeHtml(q)}</div>
        <div class="choices">
          ${choices.map(c => `
            <button class="choice" data-value="${c.value}">
              <span class="choice-num">${c.value}</span>
              <span>${App.escapeHtml(c.label)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `).join('');

    $q.querySelectorAll('.question').forEach(qEl => {
      const qIdx = parseInt(qEl.dataset.qidx, 10);
      qEl.querySelectorAll('.choice').forEach(ch => {
        ch.addEventListener('click', () => {
          qEl.querySelectorAll('.choice').forEach(c => c.classList.remove('selected'));
          ch.classList.add('selected');
          state.answers[qIdx] = parseInt(ch.dataset.value, 10);
          const allAnswered = state.answers.every(a => a !== null);
          document.getElementById('assessSubmit').disabled = !allAnswered;
        });
      });
    });

    document.getElementById('assessSubmit').addEventListener('click', () => this.finishTest(state));
  },

  finishTest(state) {
    const test = this.TESTS[state.testId];
    let score = 0;
    state.answers.forEach((a, i) => {
      if (test.reverseIdx && test.reverseIdx.includes(i)) {
        score += 4 - a;
      } else {
        score += a;
      }
    });

    let levelIdx = 0;
    for (let i = 0; i < test.levels.length; i++) {
      if (score <= test.levels[i].max) { levelIdx = i; break; }
    }
    const level = test.levels[levelIdx];

    const hist = Store.get('assess.history', []);
    hist.push({
      id: Date.now(),
      test: state.testId,
      score,
      level: levelIdx,
      levelName: level.name,
      at: new Date().toISOString(),
    });
    Store.set('assess.history', hist);

    const flagAlert = (test.flagIndex !== undefined && state.answers[test.flagIndex] >= 1);

    const runner = document.getElementById('assessRunner');
    runner.innerHTML = `
      <button class="btn btn-ghost" id="assessBack2" style="margin-bottom:14px;">← Về danh sách bài đánh giá</button>
      <div class="assess-result">
        <p class="text-mute text-sm" style="letter-spacing:0.18em; text-transform:uppercase;">${App.escapeHtml(test.name)}</p>
        <div class="assess-result-score">${score}<span class="assess-result-max"> / ${test.maxScore}</span></div>
        <div class="assess-result-level">${App.escapeHtml(level.name)}</div>
        <p class="assess-result-desc">${App.escapeHtml(level.desc)}</p>
      </div>

      ${flagAlert ? `
        <div class="banner banner-crisis">
          <span class="banner-icon">🆘</span>
          <div class="banner-text">
            <strong>Lưu ý quan trọng:</strong> Bạn đã trả lời rằng có suy nghĩ về việc tự làm hại
            bản thân. Đây là tín hiệu cần được hỗ trợ chuyên nghiệp. Hãy gọi
            <a href="tel:1800599920" style="color:inherit;font-weight:600;">1800-599-920</a>
            (Ngày Mai) hoặc tìm gặp chuyên gia tâm lý sớm nhất có thể. Bạn không đơn độc.
          </div>
        </div>
      ` : ''}

      <div class="card-soft">
        <p class="card-title">Định nghĩa các mức điểm</p>
        <p class="card-desc">Thang ${App.escapeHtml(test.name)} — mức của bạn được tô đậm.</p>
        <div class="score-legend">
          ${test.levels.map((lv, i) => {
            const min = i === 0 ? 0 : test.levels[i - 1].max + 1;
            return `
              <div class="score-legend-row ${i === levelIdx ? 'current' : ''}">
                <span class="score-legend-range">${min}–${lv.max}</span>
                <div class="score-legend-body">
                  <span class="score-legend-name">${App.escapeHtml(lv.name)}</span>
                  <span class="score-legend-desc">${App.escapeHtml(lv.desc)}</span>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>

      <div class="card-soft">
        <p class="card-title">Bước tiếp theo bạn có thể làm</p>
        <ul style="margin: 8px 0 0 20px; font-size: 14px; color: var(--ink-soft); line-height: 1.7;">
          <li>Ghi lại kết quả này để theo dõi diễn biến qua thời gian.</li>
          <li>Thử các <a href="/tools">bài tập thực hành</a> để giảm căng thẳng tức thì.</li>
          <li>Trò chuyện với <a href="/">An</a> nếu muốn được lắng nghe.</li>
          ${levelIdx >= 2 ? '<li><strong>Cân nhắc gặp chuyên gia tâm lý hoặc bác sĩ chuyên khoa.</strong></li>' : ''}
        </ul>
      </div>

      <p class="text-mute text-sm text-center" style="margin-top:20px;">
        Kết quả này chỉ mang tính sàng lọc, không thay thế chẩn đoán của chuyên gia.
      </p>
    `;

    document.getElementById('assessBack2').addEventListener('click', () => this.renderHome());
  },
};

document.addEventListener('DOMContentLoaded', () => Assess.init());
