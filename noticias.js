const { parseFeed } = require('../lib/rss');
const { PANELS } = require('../lib/sources');

const UA = 'Mozilla/5.0 (compatible; PanelNoticias/1.0)';
const TIMEOUT_MS = 8000;
const PER_SOURCE = 12;
const PER_PANEL = 120;
const MAX_AGE_MS = 3 * 24 * 3600 * 1000;

async function fetchText(url) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, {
      signal: ac.signal,
      redirect: 'follow',
      headers: { 'user-agent': UA, accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' },
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } finally {
    clearTimeout(timer);
  }
}

async function readFeed(url) {
  const items = parseFeed(await fetchText(url));
  if (!items.length) throw new Error('sin items');
  return items;
}

function googleUrl(src) {
  const q = `site:${src.domain}${src.q || ''} when:2d`;
  return `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=es-419&gl=AR&ceid=AR:es-419`;
}

// Google News agrega " - Medio" al final del título.
function cleanGoogleTitle(t) {
  const i = t.lastIndexOf(' - ');
  return i > 20 ? t.slice(0, i) : t;
}

async function loadSource(src) {
  const errors = [];
  if (src.url) {
    try {
      return { items: await readFeed(src.url), via: 'rss', errors };
    } catch (e) {
      errors.push('rss: ' + e.message);
    }
  }
  try {
    const items = (await readFeed(googleUrl(src))).map((i) => ({ ...i, t: cleanGoogleTitle(i.t) }));
    return { items, via: 'google', errors };
  } catch (e) {
    errors.push('google: ' + e.message);
  }
  return { items: [], via: null, errors };
}

const normTitle = (t) =>
  t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

module.exports = async (req, res) => {
  const now = Date.now();
  const cache = new Map(); // una misma fuente (ej. El Día) se descarga una sola vez por pedido
  const job = (src) => {
    const key = (src.url || '') + '|' + (src.q || '') + '|' + src.domain;
    if (!cache.has(key)) cache.set(key, loadSource(src));
    return cache.get(key);
  };

  const status = [];
  const panels = {};

  await Promise.all(
    Object.entries(PANELS).map(async ([panel, sources]) => {
      const results = await Promise.all(sources.map(job));
      const seen = new Set();
      const all = [];
      sources.forEach((src, idx) => {
        const r = results[idx];
        status.push({
          panel,
          medio: src.name,
          ok: r.items.length > 0,
          via: r.via,
          n: Math.min(r.items.length, PER_SOURCE),
          error: r.items.length ? null : r.errors.join(' | '),
          nota: r.via === 'google' && src.url ? 'RSS propio falló, se usó Google News' : null,
        });
        r.items
          .filter((i) => !i.d || now - i.d < MAX_AGE_MS)
          .sort((a, b) => (b.d || 0) - (a.d || 0))
          .slice(0, PER_SOURCE)
          .forEach((i) => {
            const k = normTitle(i.t);
            if (!k || seen.has(k)) return;
            seen.add(k);
            all.push({ t: i.t, u: i.u, s: src.name, d: i.d });
          });
      });
      all.sort((a, b) => (b.d || 0) - (a.d || 0));
      panels[panel] = all.slice(0, PER_PANEL);
    })
  );

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ generatedAt: now, panels, status });
};
