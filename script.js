// منوی موبایل
const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');

if (menuBtn && navLinks) {
  menuBtn.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
    menuBtn.setAttribute('aria-label', isOpen ? 'بستن منو' : 'باز کردن منو');
  });

  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', 'باز کردن منو');
    });
  });

  document.addEventListener('click', event => {
    if (!navLinks.contains(event.target) && !menuBtn.contains(event.target)) {
      navLinks.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', 'باز کردن منو');
    }
  });
}

// سال جاری در فوتر
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// نمایش نرم بخش‌ها هنگام اسکرول
const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealItems.forEach(item => revealObserver.observe(item));
} else {
  revealItems.forEach(item => item.classList.add('visible'));
}

// افکت سه‌بعدی ملایم کارت‌ها؛ فقط روی دستگاه‌های دارای ماوس
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
if (canHover) {
  document.querySelectorAll('.tilt-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      const rotateY = (x - 0.5) * 7;
      const rotateX = (0.5 - y) * 7;
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-3px)`;
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}

// مشخص کردن لینک منوی مربوط به بخش قابل مشاهده
const sections = document.querySelectorAll('main section[id]');
if ('IntersectionObserver' in window && sections.length) {
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks?.querySelectorAll('a').forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
        });
      }
    });
  }, { rootMargin: '-35% 0px -55% 0px' });
  sections.forEach(section => sectionObserver.observe(section));
}

// باز و بسته کردن متن مقالات
const articleToggles = document.querySelectorAll('.article-toggle');
if (articleToggles.length) {
  articleToggles.forEach(button => {
    const setLabel = open => {
      button.setAttribute('aria-expanded', String(open));
      button.firstChild.textContent = open ? 'بستن مطلب ' : 'ادامه مطلب ';
    };
    button.addEventListener('click', () => {
      const card = button.closest('.article-card');
      const isOpen = card.classList.toggle('is-open');
      setLabel(isOpen);
    });
  });
}

// آمار زنده سایت: تعداد آنلاین و بازدید امروز
const onlineCountEl = document.getElementById('onlineCount');
const todayCountEl = document.getElementById('todayCount');

if (onlineCountEl && todayCountEl) {
  const API_BASE = window.SB_API_BASE || (location.protocol === 'file:' ? 'http://127.0.0.1:3000' : '');
  const liveSection = document.querySelector('.live-section');
  let statsSeen = false;
  const formatNumber = value => Number(value).toLocaleString('fa-IR');

  const randomId = () => {
    const part = Math.random().toString(36).slice(2, 10);
    return `${Date.now().toString(36)}-${part}`;
  };

  // شناسه هر تب برای شمارش آنلاین
  const tabId = randomId();

  // شناسه هر مرورگر برای شمارش بازدید روزانه؛ با رفرش عوض نمی‌شود
  let visitorId = '';
  try {
    visitorId = localStorage.getItem('sb_visitor_id') || '';
    if (!visitorId) {
      visitorId = randomId();
      localStorage.setItem('sb_visitor_id', visitorId);
    }
  } catch {
    visitorId = randomId();
  }

  async function sendStats(path, payload) {
    try {
      const res = await fetch(API_BASE + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  function showStats(data) {
    if (!data) {
      // اگر سرور آمار در دسترس نبود (مثلاً میزبان استاتیک)، بخش آمار پنهان می‌شود
      if (!statsSeen && liveSection) liveSection.classList.add('is-hidden');
      return;
    }
    statsSeen = true;
    if (typeof data.online === 'number') onlineCountEl.textContent = formatNumber(data.online);
    if (typeof data.today === 'number') todayCountEl.textContent = formatNumber(data.today);
  }

  async function heartbeat() {
    showStats(await sendStats('/api/heartbeat', { sid: tabId, vid: visitorId }));
  }

  heartbeat();
  setInterval(heartbeat, 15000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) heartbeat();
  });
  window.addEventListener('pagehide', () => {
    const body = JSON.stringify({ sid: tabId });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(API_BASE + '/api/leave', new Blob([body], { type: 'application/json' }));
    } else {
      fetch(API_BASE + '/api/leave', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
    }
  });
}

// دستیار هوش مصنوعی SBStudio
const aiWidget = document.getElementById('aiWidget');
if (aiWidget) {
  const aiPanel = document.getElementById('aiPanel');
  const aiToggle = document.getElementById('aiToggle');
  const aiClose = document.getElementById('aiClose');
  const aiMessages = document.getElementById('aiMessages');
  const aiSuggestions = document.getElementById('aiSuggestions');
  const aiForm = document.getElementById('aiForm');
  const aiInput = document.getElementById('aiInput');
  const aiSend = document.getElementById('aiSend');
  const aiToggleLabel = document.getElementById('aiToggleLabel');

  // اگر صفحه با دوبار کلیک (file://) باز شود، درخواست به سرور محلی فرستاده می‌شود
  const API_BASE = window.SB_API_BASE || (location.protocol === 'file:' ? 'http://127.0.0.1:3000' : '');
  const API_URL = API_BASE + '/api/chat';

  const WELCOME = 'سلام! من دستیار هوش مصنوعی SBStudio هستم. درباره خدمات، فرایند همکاری یا راه‌های تماس سؤالت را بپرس.';
  const ERROR_TEXT = 'الان نتوانستم جواب بدهم. لطفاً دوباره امتحان کن یا در تلگرام پیام بده: t.me/SBStudio128';
  const OFFLINE_TEXT = 'دستیار هوشمند الان در دسترس نیست. لطفاً بعداً امتحان کن یا در تلگرام پیام بده: t.me/SBStudio128';
  const history = [{ role: 'assistant', content: WELCOME }];
  let isBusy = false;

  function addBubble(role, text) {
    const bubble = document.createElement('div');
    bubble.className = `ai-bubble ai-bubble-${role}`;
    bubble.textContent = text;
    aiMessages.appendChild(bubble);
    aiMessages.scrollTop = aiMessages.scrollHeight;
    return bubble;
  }

  function showTyping() {
    const typing = document.createElement('div');
    typing.className = 'ai-bubble ai-bubble-assistant ai-typing';
    typing.innerHTML = '<span></span><span></span><span></span>';
    aiMessages.appendChild(typing);
    aiMessages.scrollTop = aiMessages.scrollHeight;
    return typing;
  }

  function addRetry(bubble, text) {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'ai-retry';
    retry.textContent = 'تلاش دوباره';
    retry.addEventListener('click', () => {
      if (isBusy) return;
      bubble.remove();
      sendMessage(text);
    });
    bubble.appendChild(retry);
  }

  function setOpen(open) {
    aiWidget.classList.toggle('open', open);
    aiToggle.setAttribute('aria-expanded', String(open));
    aiToggle.setAttribute('aria-label', open ? 'بستن دستیار هوش مصنوعی' : 'باز کردن دستیار هوش مصنوعی');
    if (aiToggleLabel) aiToggleLabel.textContent = open ? 'بستن گفت‌وگو' : 'دستیار هوشمند';
    aiPanel.setAttribute('aria-hidden', String(!open));
    if (open) setTimeout(() => aiInput.focus(), 150);
  }

  async function sendMessage(text) {
    const content = text.trim().slice(0, 1000);
    if (!content || isBusy) return;
    isBusy = true;
    aiInput.value = '';
    aiInput.style.height = '';
    aiSend.disabled = true;
    aiSuggestions.classList.add('is-hidden');
    addBubble('user', content);
    history.push({ role: 'user', content });
    const typing = showTyping();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-10) }),
        signal: controller.signal
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) {
        const err = new Error(data.error || 'bad_response');
        err.status = res.status;
        throw err;
      }
      typing.remove();
      addBubble('assistant', data.reply);
      history.push({ role: 'assistant', content: data.reply });
    } catch (error) {
      typing.remove();
      const isNetwork = error.name === 'TypeError' || error.name === 'AbortError';
      const bubble = addBubble('assistant ai-bubble-error', isNetwork ? OFFLINE_TEXT : ERROR_TEXT);
      addRetry(bubble, content);
      // پیام ناموفق از تاریخچه حذف می‌شود تا در ارسال بعدی دوباره فرستاده نشود
      history.pop();
    } finally {
      clearTimeout(timer);
      isBusy = false;
      aiSend.disabled = false;
      aiInput.focus();
    }
  }

  addBubble('assistant', WELCOME);

  aiToggle.addEventListener('click', () => setOpen(!aiWidget.classList.contains('open')));
  aiClose.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && aiWidget.classList.contains('open')) setOpen(false);
  });

  aiSuggestions.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => sendMessage(button.textContent));
  });

  aiInput.addEventListener('input', () => {
    aiInput.style.height = 'auto';
    aiInput.style.height = `${Math.min(aiInput.scrollHeight, 110)}px`;
  });

  aiInput.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage(aiInput.value);
    }
  });

  aiForm.addEventListener('submit', event => {
    event.preventDefault();
    sendMessage(aiInput.value);
  });
}
