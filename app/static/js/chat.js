/* ============================================================
   An Yên · chat.js
   Chat với backend qua SSE streaming
============================================================ */
'use strict';

const Chat = {
  conversation: [],
  isStreaming: false,

  init() {
    if (typeof marked !== 'undefined') {
      marked.setOptions({ breaks: true, gfm: true });
    }

    this.$messages = document.getElementById('messages');
    this.$welcome = document.getElementById('welcome');
    this.$input = document.getElementById('chatInput');
    this.$sendBtn = document.getElementById('sendBtn');
    this.$composer = document.getElementById('composer');

    this.conversation = Store.get('chat.history', []);
    if (this.conversation.length > 0) {
      this.$welcome.classList.add('hidden');
      this.conversation.forEach(m => this.renderMsg(m));
    }

    document.querySelectorAll('.suggested-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.$input.value = btn.dataset.prompt;
        this.autosize();
        this.send();
      });
    });

    this.$input.addEventListener('input', () => this.autosize());
    this.$input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.send(); }
    });
    this.$composer.addEventListener('submit', () => this.send());

    document.getElementById('resetChatLink').addEventListener('click', e => {
      e.preventDefault();
      if (this.conversation.length === 0) return;
      if (!confirm('Bắt đầu cuộc trò chuyện mới? Tin nhắn hiện tại sẽ bị xóa.')) return;
      this.conversation = [];
      Store.remove('chat.history');
      this.$messages.innerHTML = '';
      this.$welcome.classList.remove('hidden');
    });
  },

  autosize() {
    this.$input.style.height = 'auto';
    this.$input.style.height = Math.min(this.$input.scrollHeight, 160) + 'px';
  },

  async send() {
    if (this.isStreaming) return;
    const text = this.$input.value.trim();
    if (!text) return;

    this.$welcome.classList.add('hidden');
    this.$input.value = '';
    this.autosize();

    const userMsg = { role: 'user', content: text };
    this.conversation.push(userMsg);
    this.renderMsg(userMsg);
    this.save();
    if (typeof Badges !== 'undefined') Badges.log('chat');

    const el = this.renderMsg({ role: 'assistant', content: '' }, true);
    const body = el.querySelector('.msg-body');
    body.innerHTML = '<div class="typing"><span></span><span></span><span></span></div>';

    this.isStreaming = true;
    this.$sendBtn.disabled = true;
    let accumulated = '';
    let sources = [];
    let isCrisis = false;

    try {
      // Backend cùng origin → chỉ cần đường dẫn tương đối
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: this.conversation.slice(0, -1).map(m => ({ role: m.role, content: m.content })),
        }),
      });
      if (!resp.ok) throw new Error(`Máy chủ trả ${resp.status}`);

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const evt of events) {
          if (!evt.trim()) continue;
          let name = 'message', data = '';
          for (const line of evt.split('\n')) {
            if (line.startsWith('event: ')) name = line.slice(7).trim();
            else if (line.startsWith('data: ')) data += line.slice(6);
          }
          if (!data) continue;
          let payload;
          try { payload = JSON.parse(data); } catch { continue; }

          if (name === 'crisis') {
            isCrisis = true;
            el.classList.remove('assistant');
            el.classList.add('crisis');
            el.querySelector('.msg-role').textContent = 'Hỗ trợ khẩn cấp';
            body.innerHTML = '';
          } else if (name === 'sources') {
            sources = payload.sources || [];
          } else if (name === 'token') {
            if (body.querySelector('.typing')) body.innerHTML = '';
            accumulated += payload.text || '';
            body.innerHTML = marked.parse(accumulated);
            this.scrollToBottom();
          } else if (name === 'error') {
            body.innerHTML = `<em style="color: var(--crisis);">Đã có lỗi: ${App.escapeHtml(payload.message)}</em>`;
          } 
        }
      }

      if (accumulated) {
        this.conversation.push({ role: 'assistant', content: accumulated });
        this.save();
      }
    } catch (err) {
      body.innerHTML = `<em style="color: var(--crisis);">
        Không kết nối được máy chủ: ${App.escapeHtml(err.message)}.<br>
        Hãy kiểm tra terminal chạy uvicorn.
      </em>`;
    } finally {
      this.isStreaming = false;
      this.$sendBtn.disabled = false;
      this.$input.focus();
    }
  },

  renderMsg(msg, returnEl = false) {
    const el = document.createElement('div');
    el.className = `msg ${msg.role}`;
    const role = document.createElement('div');
    role.className = 'msg-role';
    role.textContent = msg.role === 'user' ? 'Bạn' : 'An';
    const body = document.createElement('div');
    body.className = 'msg-body';
    if (msg.role === 'assistant')
      body.innerHTML = msg.content ? marked.parse(msg.content) : '';
    else
      body.textContent = msg.content;
    el.appendChild(role);
    el.appendChild(body);
    this.$messages.appendChild(el);
    if (returnEl) return el;
    this.scrollToBottom();
  },

  scrollToBottom() {
    requestAnimationFrame(() => {
      this.$messages.scrollTop = this.$messages.scrollHeight;
    });
  },

  save() {
    Store.set('chat.history', this.conversation.slice(-50));
  },
};

document.addEventListener('DOMContentLoaded', () => Chat.init());
