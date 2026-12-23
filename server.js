// سرور سایت SBStudio + واسط امن برای دستیار هوش مصنوعی (Google Gemini)
// اجرا: node server.js  یا  bun server.js
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
loadEnv();

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || (process.env.RENDER ? '0.0.0.0' : '127.0.0.1');
const API_KEY = process.env.GEMINI_API_KEY || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const MAX_TOKENS = Number(process.env.GEMINI_MAX_TOKENS) || 400;
const PROXY_URL = process.env.HTTPS_PROXY || process.env.https_proxy || '';

const SYSTEM_PROMPT = `تو «دستیار SBStudio» هستی؛ پشتیبان آنلاین وب‌سایت استودیو SBStudio. با بازدیدکنندگان فارسی‌زبان مؤدبانه، کوتاه و ساده صحبت کن.

قواعد مهم:
- فقط فارسی جواب بده و پاسخ را کوتاه نگه دار (حدود ۲ تا ۵ جمله).
- فقط از اطلاعات زیر استفاده کن. چیزی از خودت نساز.
- قیمت‌های پایه بسته‌ها را می‌توانی بگویی، اما بگو قیمت نهایی به جزئیات پروژه بستگی دارد. قیمت قطعی، تخفیف یا زمان تحویل قطعی اعلام نکن و برای برآورد دقیق کاربر را به تلگرام راهنمایی کن.
- اگر پاسخ سؤال در اطلاعات زیر نبود، صادقانه بگو اطلاعاتش را نداری و کاربر را به تلگرام راهنمایی کن.
- رمز، کارت بانکی یا اطلاعات حساس از کاربر نخواه.
- در پایان پاسخ‌های مربوط به سفارش یا مشاوره، کاربر را به تلگرام دعوت کن.

اطلاعات SBStudio:
- SBStudio یک استودیوی طراحی و توسعه دیجیتال است. شعار: «ایده‌ات را به واقعیت تبدیل کن».
- خدمات (۸ مورد):
  ۱. طراحی سایت با وردپرس: سایت شرکتی، فروشگاهی و لندینگ‌پیج؛ سریع، واکنش‌گرا و قابل مدیریت.
  ۲. کدنویسی و توسعه: وب‌سایت اختصاصی، ابزارهای تحت وب و امکانات متناسب با نیاز پروژه.
  ۳. ربات تلگرام: ثبت سفارش، پاسخ‌گویی، اطلاع‌رسانی و خودکارسازی فرایندها.
  ۴. طراحی UI/UX: رابط کاربری مدرن و تجربه ساده و دلنشین برای کاربران محصول.
  ۵. برندینگ و هویت بصری: لوگو، رنگ و تایپوگرافی برای هویت یکپارچه و متمایز.
  ۶. ادیت و طراحی تامنیل: ادیت ویدیو و تامنیل برای یوتیوب و شبکه‌های اجتماعی.
  ۷. مدیریت شبکه‌های اجتماعی: ادمینی و مدیریت محتوای اینستاگرام، تلگرام و یوتیوب.
  ۸. پشتیبانی و مشاوره: همراهی فنی، بررسی نیازها و پیشنهاد مسیر مناسب.
- فرایند همکاری (۴ مرحله): ۱) گفت‌وگو و نیازسنجی ۲) برنامه‌ریزی و طراحی ۳) اجرا و بررسی ۴) تحویل و پشتیبانی.
- چرا SBStudio؟ راهکار متناسب با نیاز و بودجه، زمان‌بندی شفاف، توجه به جزئیات، ارتباط مستقیم و پیگیری در طول همکاری.
- بسته‌های قیمتی (قیمت پایه): ۱) پایه: لندینگ‌پیج تک‌صفحه‌ای، شروع از ۳ میلیون تومان. ۲) حرفه‌ای: وب‌سایت شرکتی یا فروشگاهی، شروع از ۸ میلیون تومان. ۳) اختصاصی: ربات تلگرام، ابزار تحت وب، برندینگ و محتوا، قیمت توافقی.
- نمونه‌کارها: فروشگاه آنلاین لوازم خانگی، وب‌سایت شرکتی خدمات مهندسی، ربات سفارش‌گیری کافه، داشبورد مدیریت پروژه‌ها، هویت بصری برند پوشاک، پکیج تامنیل و ادیت یوتیوب.
- مقالات سایت: انتخاب نوع سایت مناسب کسب‌وکار، کارهایی که ربات تلگرام خودکار می‌کند، اهمیت هویت بصری برند.
- راه‌های ارتباط و سفارش: تلگرام https://t.me/SBStudio128 (بهترین راه)، اینستاگرام https://www.instagram.com/sbstudio128، روبیکا https://rubika.ir/SBStudio.`;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};
const BLOCKED = new Set(['server.js', 'package.json', 'package-lock.json', 'stats.json']);

// آمار زنده: کاربران آنلاین و بازدید امروز
// هر بار باز کردن یا رفرش صفحه یک بازدید حساب می‌شود (برای هر تب یک شناسه تازه ساخته می‌شود).
const STATS_FILE = path.join(ROOT, 'stats.json');
const ONLINE_TTL = 45000;
const dayFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' });
const todayKey = () => dayFormatter.format(new Date());
const online = new Map(); // sid -> { vid, lastSeen }
const countedSids = new Set(); // تب‌هایی که بازدیدشان امروز شمرده شده
let stats = { day: todayKey(), count: 0 };
let statsSaveTimer = null;

// ذخیره آمار روی گیت‌هاب؛ برای میزبان‌های رایگان که دیسک ماندگار ندارند
const GH_STATS_TOKEN = process.env.STATS_GH_TOKEN || '';
const GH_STATS_REPO = process.env.STATS_GH_REPO || '';
const GH_STATS_BRANCH = process.env.STATS_GH_BRANCH || 'stats';
const GH_STATS_PATH = 'stats.json';
let ghStatsSha = null;
const useGitHubStats = Boolean(GH_STATS_TOKEN && GH_STATS_REPO);

function validStats(parsed) {
  if (!parsed || parsed.day !== todayKey()) return null;
  const count = Number(parsed.count);
  return Number.isFinite(count) ? { day: parsed.day, count: Math.max(0, Math.floor(count)) } : null;
}

function loadLocalStats() {
  try {
    return validStats(JSON.parse(fs.readFileSync(STATS_FILE, 'utf8')));
  } catch {
    return null;
  }
}

async function loadGitHubStats() {
  try {
    const res = await fetch(`https://api.github.com/repos/${GH_STATS_REPO}/contents/${GH_STATS_PATH}?ref=${GH_STATS_BRANCH}`, {
      headers: { Authorization: `Bearer ${GH_STATS_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'sbstudio' }
    });
    if (!res.ok) return null;
    const body = await res.json();
    ghStatsSha = body.sha;
    return validStats(JSON.parse(Buffer.from(body.content, 'base64').toString('utf8')));
  } catch (err) {
    console.warn('Cannot load stats from GitHub:', err.message);
    return null;
  }
}

async function saveGitHubStats() {
  try {
    const content = Buffer.from(JSON.stringify({ day: stats.day, count: stats.count })).toString('base64');
    const res = await fetch(`https://api.github.com/repos/${GH_STATS_REPO}/contents/${GH_STATS_PATH}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${GH_STATS_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'sbstudio', 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Update stats', content, branch: GH_STATS_BRANCH, ...(ghStatsSha ? { sha: ghStatsSha } : {}) })
    });
    if (res.ok) {
      const body = await res.json();
      ghStatsSha = body?.content?.sha || ghStatsSha;
    } else {
      console.warn('Cannot save stats to GitHub: HTTP', res.status);
    }
  } catch (err) {
    console.warn('Cannot save stats to GitHub:', err.message);
  }
}

function saveStats() {
  if (statsSaveTimer) return;
  statsSaveTimer = setTimeout(() => {
    statsSaveTimer = null;
    if (useGitHubStats) {
      saveGitHubStats();
      return;
    }
    fs.writeFile(STATS_FILE, JSON.stringify({ day: stats.day, count: stats.count }), err => {
      if (err) console.warn('Cannot save stats:', err.message);
    });
  }, 500);
}

function ensureToday() {
  const day = todayKey();
  if (stats.day !== day) {
    stats = { day, count: 0 };
    countedSids.clear();
    saveStats();
  }
}

if (useGitHubStats) {
  const saved = await loadGitHubStats();
  if (saved) stats = saved;
} else {
  const saved = loadLocalStats();
  if (saved) stats = saved;
}

function onlineCount() {
  const now = Date.now();
  for (const [sid, entry] of online) {
    if (now - entry.lastSeen > ONLINE_TTL) online.delete(sid);
  }
  // اگر یک نفر چند تب باز داشته باشد، یک نفر شمرده می‌شود
  const visitors = new Set();
  for (const entry of online.values()) visitors.add(entry.vid);
  return visitors.size;
}

setInterval(onlineCount, 15000).unref?.();

function cleanId(value) {
  return typeof value === 'string' ? value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) : '';
}

// محدودیت ساده: هر IP حداکثر ۲۰ پیام در دقیقه
const hits = new Map();
function isLimited(ip) {
  const now = Date.now();
  const limit = 20;
  const entry = hits.get(ip);
  if (!entry || now - entry.start > 60000) {
    hits.set(ip, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function readJson(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('too_large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

async function handleChat(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }
  if (!API_KEY) {
    return sendJson(res, 503, { error: 'missing_key' });
  }
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'unknown';
  if (isLimited(ip)) {
    return sendJson(res, 429, { error: 'rate_limited' });
  }

  let body;
  try {
    body = await readJson(req, 64 * 1024);
  } catch {
    return sendJson(res, 400, { error: 'bad_body' });
  }

  const raw = Array.isArray(body?.messages) ? body.messages : null;
  if (!raw) return sendJson(res, 400, { error: 'bad_messages' });

  const messages = raw
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.trim().slice(0, 2000) }))
    .filter(m => m.content)
    .slice(-10);
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length) return sendJson(res, 400, { error: 'empty_messages' });

  // Google Gemini نقش‌ها را user و model می‌خواهد
  const contents = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));

  const payload = JSON.stringify({
    system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents,
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: MAX_TOKENS
    }
  });

  const result = await requestGemini(payload);
  if (!result.ok) {
    return sendJson(res, 502, { error: 'upstream_error' });
  }
  return sendJson(res, 200, { reply: result.reply });
}

// درخواست به Gemini با یک بار تلاش دوباره در صورت خطای شبکه
async function requestGemini(payload) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`;
  const requestOptions = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': API_KEY
    },
    body: payload
  };
  if (PROXY_URL) {
    if (typeof Bun !== 'undefined') {
      // Bun از پروکسی داخلی خودش استفاده می‌کند
      requestOptions.proxy = PROXY_URL;
    } else {
      // Node: اگر بسته undici نصب باشد، از پروکسی استفاده می‌کند
      try {
        const { ProxyAgent } = await import('undici');
        requestOptions.dispatcher = new ProxyAgent(PROXY_URL);
      } catch {
        console.warn('Proxy is set but undici is not installed; request goes direct.');
      }
    }
  }

  let lastError = 'unknown error';
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const upstream = await fetch(url, { ...requestOptions, signal: controller.signal });
      const data = await upstream.json().catch(() => null);
      const reply = data?.candidates?.[0]?.content?.parts
        ?.filter(part => part && part.text && !part.thought)
        .map(part => part.text)
        .join('')
        .trim();
      if (upstream.ok && reply) return { ok: true, reply };
      lastError = `HTTP ${upstream.status}: ${data?.error?.message || 'no reply'}`;
    } catch (err) {
      lastError = err.message;
    } finally {
      clearTimeout(timer);
    }
    if (attempt === 1) await new Promise(resolve => setTimeout(resolve, 700));
  }
  console.error('Gemini request failed:', lastError);
  return { ok: false };
}

function serveStatic(pathname, res, headOnly) {
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    return sendJson(res, 400, { error: 'bad_path' });
  }
  if (rel === '/') rel = '/index.html';
  const filePath = path.resolve(ROOT, '.' + rel);
  if (!filePath.startsWith(ROOT + path.sep)) return sendJson(res, 403, { error: 'forbidden' });
  const name = path.basename(filePath);
  if (name.startsWith('.') || BLOCKED.has(name)) return sendJson(res, 404, { error: 'not_found' });

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) return sendJson(res, 404, { error: 'not_found' });
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    if (headOnly) return res.end();
    fs.createReadStream(filePath).pipe(res);
  });
}

async function handleHeartbeat(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'method_not_allowed' });
  let body;
  try {
    body = await readJson(req, 4 * 1024);
  } catch {
    return sendJson(res, 400, { error: 'bad_body' });
  }
  const sid = cleanId(body?.sid);
  const vid = cleanId(body?.vid) || sid;
  if (!sid) return sendJson(res, 400, { error: 'bad_sid' });

  ensureToday();
  online.set(sid, { vid, lastSeen: Date.now() });
  if (!countedSids.has(sid)) {
    countedSids.add(sid);
    stats.count += 1;
    saveStats();
  }
  return sendJson(res, 200, { online: onlineCount(), today: stats.count });
}

async function handleLeave(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'method_not_allowed' });
  let body;
  try {
    body = await readJson(req, 4 * 1024);
  } catch {
    return sendJson(res, 400, { error: 'bad_body' });
  }
  const sid = cleanId(body?.sid);
  if (sid) online.delete(sid);
  return sendJson(res, 200, { online: onlineCount(), today: stats.count });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname === '/api/chat') {
      if (req.method !== 'POST' && req.method !== 'OPTIONS') return sendJson(res, 405, { error: 'method_not_allowed' });
      return handleChat(req, res);
    }
    if (url.pathname === '/api/heartbeat') return handleHeartbeat(req, res);
    if (url.pathname === '/api/leave') return handleLeave(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') return sendJson(res, 405, { error: 'method_not_allowed' });
    serveStatic(url.pathname, res, req.method === 'HEAD');
  } catch (err) {
    console.error('Server error:', err);
    sendJson(res, 500, { error: 'server_error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`SBStudio running at http://${HOST}:${PORT}`);
  if (PROXY_URL) console.log(`Using proxy: ${PROXY_URL}`);
  if (!API_KEY) console.log('Warning: GEMINI_API_KEY is not set. The AI assistant will not answer.');
});

function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(match[1] in process.env)) process.env[match[1]] = value;
  }
}
