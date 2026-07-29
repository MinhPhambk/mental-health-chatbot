/* ============================================================
   An Yên · relax.js — Góc thư giãn
   Âm thanh tổng hợp bằng Web Audio API (không cần file ngoài):
   nhạc nhẹ, mưa, biển, tiếng rừng, white noise + hẹn giờ 5 phút.
============================================================ */
'use strict';

const Relax = {
  ctx: null,
  master: null,
  current: null,     // key đang phát
  stopFn: null,      // hàm dừng âm thanh hiện tại
  countdown: null,   // interval hẹn giờ
  remain: 0,

  ICONS: {
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    rain: '<path d="M20 16.2A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/><line x1="8" y1="19" x2="8" y2="21"/><line x1="8" y1="13" x2="8" y2="15"/><line x1="16" y1="19" x2="16" y2="21"/><line x1="16" y1="13" x2="16" y2="15"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="12" y1="15" x2="12" y2="17"/>',
    ocean: '<path d="M2 8q2.5 -3 5 0t5 0 5 0 5 0"/><path d="M2 13q2.5 -3 5 0t5 0 5 0 5 0"/><path d="M2 18q2.5 -3 5 0t5 0 5 0 5 0"/>',
    forest: '<path d="M12 3 8.5 9H11l-3.5 6h9L13 9h2.5z"/><line x1="12" y1="15" x2="12" y2="21"/>',
    whitenoise: '<line x1="4" y1="10" x2="4" y2="14"/><line x1="8" y1="7" x2="8" y2="17"/><line x1="12" y1="4" x2="12" y2="20"/><line x1="16" y1="7" x2="16" y2="17"/><line x1="20" y1="10" x2="20" y2="14"/>',
  },

  SOUNDS: {
    music:      { tint: 'music',      name: 'Nhạc nhẹ',      desc: 'Giai điệu ambient êm dịu' },
    rain:       { tint: 'rain',       name: 'Âm thanh mưa',  desc: 'Tiếng mưa rơi đều, xoa dịu' },
    ocean:      { tint: 'ocean',      name: 'Âm thanh biển', desc: 'Sóng biển vỗ bờ chậm rãi' },
    forest:     { tint: 'forest',     name: 'Tiếng rừng',    desc: 'Gió, lá xào xạc và tiếng chim' },
    whitenoise: { tint: 'whitenoise', name: 'White Noise',   desc: 'Tiếng ồn trắng giúp tập trung' },
  },

  _svg(key) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
      stroke-linecap="round" stroke-linejoin="round">${this.ICONS[key] || ''}</svg>`;
  },

  init() {
    const grid = document.getElementById('relaxGrid');
    grid.innerHTML = Object.entries(this.SOUNDS).map(([key, s]) => `
      <button class="relax-card" data-sound="${key}">
        <span class="relax-card-disc tint-${s.tint}">${this._svg(key)}</span>
        <span class="relax-card-name">${App.escapeHtml(s.name)}</span>
        <span class="relax-card-desc">${App.escapeHtml(s.desc)}</span>
      </button>`).join('');

    grid.querySelectorAll('.relax-card').forEach(card => {
      card.addEventListener('click', () => this.toggle(card.dataset.sound));
    });

    document.getElementById('relax5min').addEventListener('click', () => this.start5min());
    document.getElementById('relaxStop').addEventListener('click', () => this.fullStop());

    const vol = document.getElementById('relaxVol');
    vol.addEventListener('input', () => {
      if (this.master) this.master.gain.value = vol.value / 100 * 0.9;
    });

    this.updateUI();
  },

  // ---------- Audio context ----------
  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = document.getElementById('relaxVol').value / 100 * 0.9;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },

  noiseBuffer(kind) {
    const ctx = this.ctx, len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    if (kind === 'brown') {
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      }
    } else if (kind === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.0990460;
        b1 = 0.96300 * b1 + w * 0.2965164;
        b2 = 0.57000 * b2 + w * 1.0526913;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.15;
      }
    } else {
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return buf;
  },

  _src(kind) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuffer(kind);
    s.loop = true;
    return s;
  },

  // ---------- Từng khung âm thanh ----------
  build_whitenoise() {
    const ctx = this.ctx, src = this._src('white');
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 11000;
    const g = ctx.createGain(); g.gain.value = 0.22;
    src.connect(lp); lp.connect(g); g.connect(this.master); src.start();
    return () => { try { src.stop(); } catch (e) {} };
  },

  build_rain() {
    const ctx = this.ctx, src = this._src('white');
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7500;
    const g = ctx.createGain(); g.gain.value = 0.45;
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this.master); src.start();
    return () => { try { src.stop(); } catch (e) {} };
  },

  build_ocean() {
    const ctx = this.ctx, src = this._src('brown');
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650;
    const g = ctx.createGain(); g.gain.value = 0.32;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.1;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.22;
    lfo.connect(lfoGain); lfoGain.connect(g.gain);
    src.connect(lp); lp.connect(g); g.connect(this.master); src.start(); lfo.start();
    return () => { try { src.stop(); lfo.stop(); } catch (e) {} };
  },

  build_forest() {
    const ctx = this.ctx, src = this._src('pink');
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300;
    const g = ctx.createGain(); g.gain.value = 0.22;
    src.connect(lp); lp.connect(g); g.connect(this.master); src.start();
    let stopped = false, timer = null;
    const chirp = () => {
      if (stopped) return;
      this._bird();
      timer = setTimeout(chirp, 1400 + Math.random() * 4200);
    };
    timer = setTimeout(chirp, 900);
    return () => { stopped = true; clearTimeout(timer); try { src.stop(); } catch (e) {} };
  },

  _bird() {
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    const f = 1800 + Math.random() * 1400;
    o.frequency.setValueAtTime(f, t);
    o.frequency.linearRampToValueAtTime(f * 1.15, t + 0.08);
    o.frequency.linearRampToValueAtTime(f * 0.9, t + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.25);
  },

  build_music() {
    const ctx = this.ctx;
    const pad = ctx.createGain(); pad.gain.value = 0; pad.connect(this.master);
    pad.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 3);
    const freqs = [220.00, 261.63, 329.63, 392.00]; // Am7 mềm
    const oscs = [];
    freqs.forEach(f => {
      [f, f * 1.003].forEach(fr => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr;
        const g = ctx.createGain(); g.gain.value = 0.22;
        o.connect(g); g.connect(pad); o.start(); oscs.push(o);
      });
    });
    const scale = [440, 523.25, 587.33, 659.25, 783.99];
    let stopped = false, timer = null;
    const note = () => {
      if (stopped) return;
      this._pluck(scale[Math.floor(Math.random() * scale.length)]);
      timer = setTimeout(note, 2400 + Math.random() * 3200);
    };
    timer = setTimeout(note, 1800);
    return () => {
      stopped = true; clearTimeout(timer);
      const t = ctx.currentTime;
      try {
        pad.gain.cancelScheduledValues(t);
        pad.gain.setValueAtTime(pad.gain.value, t);
        pad.gain.linearRampToValueAtTime(0, t + 0.6);
        oscs.forEach(o => o.stop(t + 0.7));
      } catch (e) {}
    };
  },

  _pluck(f) {
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    o.connect(lp); lp.connect(g); g.connect(this.master); o.start(t); o.stop(t + 2.3);
  },

  // ---------- Điều khiển ----------
  play(key) {
    this.ensureCtx();
    this._stopSound();
    const build = this['build_' + key];
    if (!build) return;
    this.stopFn = build.call(this);
    this.current = key;
    this.updateUI();
  },

  _stopSound() {
    if (this.stopFn) { try { this.stopFn(); } catch (e) {} this.stopFn = null; }
    this.current = null;
  },

  toggle(key) {
    if (this.current === key) this.fullStop();
    else this.play(key);
  },

  fullStop() {
    this._stopSound();
    this._clearCountdown();
    this.updateUI();
  },

  start5min() {
    this.ensureCtx();
    if (!this.current) this.play(this.SOUNDS.music ? 'music' : 'rain');
    this._startCountdown(5 * 60);
    this.updateUI();
  },

  _startCountdown(sec) {
    this._clearCountdown();
    this.remain = sec;
    this._renderTimer();
    this.countdown = setInterval(() => {
      this.remain--;
      this._renderTimer();
      if (this.remain <= 0) {
        this._clearCountdown();
        this.fullStop();
        Badges.log('relax');
        document.getElementById('relaxNow').textContent =
          '🌿 Hoàn thành 5 phút thư giãn. Bạn đã dành thời gian cho chính mình.';
      }
    }, 1000);
  },

  _clearCountdown() {
    if (this.countdown) { clearInterval(this.countdown); this.countdown = null; }
    this.remain = 0;
    this._renderTimer();
  },

  _renderTimer() {
    const el = document.getElementById('relaxTimer');
    if (!el) return;
    if (this.remain > 0) {
      const m = Math.floor(this.remain / 60), s = this.remain % 60;
      el.textContent = `⏳ Còn ${m}:${String(s).padStart(2, '0')}`;
    } else {
      el.textContent = '';
    }
  },

  updateUI() {
    const playing = !!this.current;
    document.getElementById('relaxOrb').classList.toggle('playing', playing);
    document.getElementById('relaxStop').disabled = !playing && this.remain <= 0;
    const now = document.getElementById('relaxNow');
    if (playing) {
      now.textContent = `Đang phát · ${this.SOUNDS[this.current].name}`;
    } else if (this.remain <= 0) {
      now.textContent = 'Chưa phát âm thanh nào';
    }
    document.querySelectorAll('.relax-card').forEach(c => {
      c.classList.toggle('active', c.dataset.sound === this.current);
    });
  },
};

document.addEventListener('DOMContentLoaded', () => Relax.init());
