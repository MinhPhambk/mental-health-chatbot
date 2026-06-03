/* ============================================================
   An Yên · safety.js — Hotline + Kế hoạch an toàn
============================================================ */
'use strict';

const Safety = {
  HOTLINES: [
    {
      name: 'Ngày Mai · Đường dây nóng phòng chống tự tử',
      phone: '1800-599-920',
      hours: 'Thứ 4 đến Chủ nhật, 13:00 – 20:30',
      note: 'Miễn phí · Ẩn danh · Không phán xét',
      icon: '☎️',
      featured: true,
    },
    {
      name: 'Tổng đài Quốc gia Bảo vệ Trẻ em',
      phone: '111',
      hours: '24/7',
      note: 'Miễn phí · Dành cho trẻ em và vị thành niên',
      icon: '🛡️',
    },
    {
      name: 'Cấp cứu y tế',
      phone: '115',
      hours: '24/7',
      note: 'Khi có nguy hiểm đến tính mạng',
      icon: '🚑',
    },
    {
      name: 'Công an',
      phone: '113',
      hours: '24/7',
      note: 'Khi có nguy hiểm về an ninh hoặc bạo lực',
      icon: '🚓',
    },
  ],

  SECTIONS: [
    {
      key: 'warningSigns',
      title: 'Dấu hiệu cảnh báo của tôi',
      hint: 'Những thay đổi trong suy nghĩ, cảm xúc, cơ thể hay hành vi báo hiệu mình đang đi xuống. Ví dụ: mất ngủ, suy nghĩ tiêu cực lặp lại, muốn xa lánh mọi người.',
      placeholder: 'Khi mình bắt đầu…',
    },
    {
      key: 'copingStrategies',
      title: 'Cách tự xoa dịu mà mình có thể làm một mình',
      hint: 'Những hoạt động đơn giản giúp mình bình tĩnh lại. Ví dụ: nghe nhạc cụ thể, đi bộ, viết nhật ký, tắm nước ấm, bài tập thở.',
      placeholder: '1. Nghe playlist…\n2. Đi bộ 10 phút…',
    },
    {
      key: 'distractionPeople',
      title: 'Người và nơi giúp mình giải khuây',
      hint: 'Không cần kể chuyện — chỉ cần ở bên ai đó hoặc đến nơi nào đó để chuyển hướng tâm trí.',
      placeholder: 'Bạn A · Quán cà phê quen…',
    },
    {
      key: 'supportPeople',
      title: 'Người mình có thể nhờ giúp đỡ khi cần',
      hint: 'Tên + số điện thoại của 2–3 người mình tin tưởng và có thể gọi khi khó khăn.',
      placeholder: 'Mẹ · 09xxx · …',
    },
    {
      key: 'professionals',
      title: 'Chuyên gia và dịch vụ có thể liên hệ',
      hint: 'Bác sĩ tâm lý, phòng khám, đường dây nóng. (Đường dây nóng đã được liệt kê ở trên.)',
      placeholder: 'Bác sĩ X · 09xxx · …',
    },
    {
      key: 'safeEnvironment',
      title: 'Bảo vệ môi trường xung quanh mình',
      hint: 'Cất gọn các vật có thể gây hại. Nhờ người thân giữ giúp nếu cần. Tránh ở một mình trong khoảnh khắc khó khăn.',
      placeholder: 'Nhờ bạn cùng phòng giữ…',
    },
  ],

  init() {
    this.render();
  },

  render() {
    const $hl = document.getElementById('hotlineList');
    $hl.innerHTML = this.HOTLINES.map(h => `
      <div class="hotline-card ${h.featured ? 'featured' : ''}">
        <span class="hotline-icon">${h.icon}</span>
        <div class="hotline-body">
          <div class="hotline-name">${App.escapeHtml(h.name)}</div>
          <a href="tel:${h.phone.replace(/\D/g,'')}" class="hotline-phone">${h.phone}</a>
          <div class="hotline-meta">${App.escapeHtml(h.hours)} · ${App.escapeHtml(h.note)}</div>
        </div>
      </div>
    `).join('');

    const plan = Store.get('safety.plan', {});
    const $plan = document.getElementById('safetyPlan');
    $plan.innerHTML = this.SECTIONS.map((s, i) => `
      <div class="safety-section">
        <div class="safety-section-num">Mục ${(i + 1).toString().padStart(2, '0')}</div>
        <div class="safety-section-title">${App.escapeHtml(s.title)}</div>
        <div class="safety-section-hint">${App.escapeHtml(s.hint)}</div>
        <textarea class="textarea" data-k="${s.key}" rows="3"
          placeholder="${App.escapeHtml(s.placeholder)}">${App.escapeHtml(plan[s.key] || '')}</textarea>
      </div>
    `).join('');

    $plan.querySelectorAll('textarea[data-k]').forEach(t => {
      t.addEventListener('input', () => {
        const cur = Store.get('safety.plan', {});
        cur[t.dataset.k] = t.value;
        Store.set('safety.plan', cur);
      });
    });
  },
};

document.addEventListener('DOMContentLoaded', () => Safety.init());
