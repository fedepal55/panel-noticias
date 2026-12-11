const { parseFeed, decode } = require('../lib/rss');
const { PANELS, SOC } = require('../lib/sources');

const UA = 'Mozilla/5.0 (compatible; PanelNoticias/1.0)';
const PER_SOURCE = 12;
const PER_PANEL = 120;
const MAX_EXTRAS = 10;
const MAX_AGE_MS = 7 * 24 * 3600 * 1000;
const DEADLINE_MS = 40000;

// Solo se pide a sitios públicos (la lista de medios agregados llega desde el navegador).
function isPublic(u) {
  try {
    const x = new URL(u);
    if (!/^https?:$/.test(x.protocol)) return false;
    const h = x.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || h.includes(':')) return false;
    if (/^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return false;
    return true;
  } catch {
    return false;
  }
}

async function fetchText(url, ms = 8000) {
  if (!isPublic(url)) throw new Error('URL no permitida');
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, {
      signal: ac.signal,
      redirect: 'follow',
      headers: { 'user-agent': UA, accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html, */*' },
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } finally {
    clearTimeout(timer);
  }
}

async function readFeed(url, ms) {
  const items = parseFeed(await fetchText(url, ms));
  if (!items.length) throw new Error('sin items');
  return items;
}

const looksLikeFeed = (t) => /<(rss|feed|rdf:RDF)[\s>]/i.test(t.slice(0, 3000));

// Dada la dirección de un sitio (o de un feed), encuentra el RSS y devuelve sus titulares.
async function resolveFeed(site) {
  let html = '';
  try {
    html = await fetchText(site, 6000);
  } catch {}
  if (html && looksLikeFeed(html)) {
    const items = parseFeed(html);
    if (items.length) return { items, feed: site };
  }
  const origin = new URL(site).origin;
  const found = [...html.matchAll(/<link\b[^>]*>/gi)]
    .map((m) => m[0])
    .filter((l) => /type=["']application\/(rss|atom)\+xml["']/i.test(l))
    .map((l) => {
      const h = l.match(/href=["']([^"']+)["']/i);
      try {
        return h ? new URL(decode(h[1]), site).href : null;
      } catch {
        return null;
      }
    })
    .filter((u) => u && !/comment/i.test(u));
  const common = ['/feed/', '/rss', '/rss.xml', '/feed', '/.rss'].map((p) => origin + p);
  const cands = [...new Set([...found.slice(0, 3), ...common])];
  return await Promise.any(cands.map(async (u) => ({ items: await readFeed(u, 5000), feed: u })));
}

function googleUrl(q) {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=es-419&gl=AR&ceid=AR:es-419`;
}

// Google News agrega " - Medio" al final del título.
function cleanGoogleTitle(t) {
  const i = t.lastIndexOf(' - ');
  return i > 20 ? t.slice(0, i) : t;
}

async function loadSource(src, panel) {
  const errors = [];
  const attempt = async (label, fn) => {
    try {
      return await fn();
    } catch (e) {
      errors.push(label + ': ' + (e.errors ? 'no se encontró RSS' : e.message));
      return null;
    }
  };
  let r = null;
  if (panel === 'sociedad') {
    if (src.soc) r = await attempt('rss', async () => ({ items: await readFeed(src.soc), feed: src.soc, via: 'rss' }));
    if (!r && src.socSite) r = await attempt('descubrir', async () => ({ ...(await resolveFeed(src.socSite)), via: 'descubierto' }));
  } else {
    if (src.rss) r = await attempt('rss', async () => ({ items: await readFeed(src.rss), feed: src.rss, via: 'rss' }));
    if (!r && src.site) r = await attempt('descubrir', async () => ({ ...(await resolveFeed(src.site)), via: 'descubierto' }));
  }
  if (!r) {
    r = await attempt('google', async () => {
      const q = `site:${src.domain}${panel === 'sociedad' ? SOC : ''} when:7d`;
      const items = (await readFeed(googleUrl(q))).map((i) => ({ ...i, t: cleanGoogleTitle(i.t) }));
      return { items, feed: null, via: 'google' };
    });
  }
  return r ? { ...r, errors } : { items: [], via: null, feed: null, errors };
}

function withDeadline(p, ms) {
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ items: [], via: null, feed: null, errors: ['tiempo agotado'] }), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

// Medios agregados por el usuario: { panel: [{ name, url }] }
function sanitizeExtras(body) {
  let b = body;
  if (typeof b === 'string') {
    try {
      b = JSON.parse(b);
    } catch {
      b = null;
    }
  }
  const out = {};
  const ex = (b && b.extras) || {};
  for (const panel of Object.keys(PANELS)) {
    const arr = Array.isArray(ex[panel]) ? ex[panel].slice(0, MAX_EXTRAS) : [];
    out[panel] = arr
      .filter((m) => m && typeof m.name === 'string' && typeof m.url === 'string' && m.url.length < 300 && isPublic(m.url))
      .map((m) => {
        const url = new URL(m.url).href;
        return { name: m.name.slice(0, 40), site: url, domain: new URL(url).hostname.replace(/^www\./, ''), rss: null, extra: true };
      });
  }
  return out;
}

const normTitle = (t) =>
  t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const detalle = (r) => {
  if (r.via === 'rss') return 'RSS: ' + r.feed;
  if (r.via === 'descubierto') return 'RSS descubierto: ' + r.feed;
  if (r.via === 'google') return 'Google News' + (r.errors.length ? ' (' + r.errors.join(' | ') + ')' : '');
  return r.errors.join(' | ') || 'sin datos';
};

module.exports = async (req, res) => {
  const now = Date.now();
  const extras = sanitizeExtras(req.body);
  const cache = new Map(); // una misma fuente se descarga una sola vez por pedido
  const job = (src, panel) => {
    const key = [panel === 'sociedad' ? 'S' : 'G', src.rss || '', src.soc || '', src.site || src.domain].join('|');
    if (!cache.has(key)) cache.set(key, withDeadline(loadSource(src, panel), DEADLINE_MS));
    return cache.get(key);
  };

  const status = [];
  const panels = {};

  await Promise.all(
    Object.entries(PANELS).map(async ([panel, base]) => {
      const sources = [...base, ...extras[panel]];
      const results = await Promise.all(sources.map((src) => job(src, panel)));
      const seen = new Set();
      const all = [];
      sources.forEach((src, idx) => {
        const r = results[idx];
        status.push({
          panel,
          medio: src.name + (src.extra ? ' (agregado)' : ''),
          ok: r.items.length > 0,
          via: r.via,
          n: Math.min(r.items.length, PER_SOURCE),
          detalle: detalle(r),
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
