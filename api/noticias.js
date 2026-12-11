const { parseFeed, decode } = require('../lib/rss');
const { PANELS, mk } = require('../lib/sources');

const UA = 'Mozilla/5.0 (compatible; PanelNoticias/1.0)';
const PER_SOURCE = 12;
const PER_PANEL = 150;
const MAX_EXTRAS = 10;
const MAX_AGE_MS = 7 * 24 * 3600 * 1000;
const DEADLINE_MS = 40000;
const RANK_STEP_MS = 10 * 60 * 1000; // orden de portada para titulares sin fecha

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
      headers: { 'user-agent': UA, accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html, */*', 'accept-language': 'es-AR,es;q=0.9' },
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
const pathOf = (u) => {
  try {
    return new URL(u).pathname.toLowerCase();
  } catch {
    return '';
  }
};

// Un feed sirve para la sección si su propia URL nombra la sección, o si al menos 3 de sus
// notas cuelgan de la ruta de la sección (en ese caso se queda solo con esas).
function acceptFor(src) {
  const prefix = src.path.toLowerCase();
  const slug = prefix.split('/').filter(Boolean).pop() || '';
  return (items, feedUrl) => {
    if (!prefix) return items.length ? items : null;
    if (slug && feedUrl.toLowerCase().includes(slug)) return items;
    const f = items.filter((i) => pathOf(i.u).startsWith(prefix));
    return f.length >= 3 ? f : null;
  };
}

function declaredFeeds(html, site) {
  return [...html.matchAll(/<link\b[^>]*>/gi)]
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
}

// Titulares leídos de los links de la página de la sección.
const SKIP_FIRST_SEG = new Set(['tag', 'tags', 'tema', 'temas', 'autor', 'autores', 'categoria', 'categorias', 'seccion', 'secciones', 'etiqueta', 'author', 'category', 'topic', 'search', 'buscar', 'suscribite', 'newsletter']);
function scrapeLinks(html, src) {
  const base = src.domain;
  const prefix = src.path.toLowerCase();
  const out = [];
  const seenU = new Set();
  const seenT = new Set();
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = (m[1].match(/href=["']([^"'#]+)/i) || [])[1];
    if (!href || /^(mailto|tel|javascript):/i.test(href)) continue;
    let u;
    try {
      u = new URL(decode(href), src.site);
    } catch {
      continue;
    }
    const host = u.hostname.replace(/^www\./, '');
    if (host !== base && !host.endsWith('.' + base)) continue;
    const segs = u.pathname.split('/').filter(Boolean);
    if (!segs.length || SKIP_FIRST_SEG.has(segs[0].toLowerCase())) continue;
    const last = segs[segs.length - 1];
    if (last.length < 12 || !/[-\d]/.test(last)) continue; // las notas tienen un "slug" largo
    if (u.pathname.toLowerCase().replace(/\/+$/, '') === prefix) continue;
    const title = decode(m[2]);
    const words = title.split(' ').length;
    if (title.length < 25 || title.length > 220 || words < 5) continue;
    const key = u.origin + u.pathname;
    const tk = title.toLowerCase();
    if (seenU.has(key) || seenT.has(tk)) continue;
    seenU.add(key);
    seenT.add(tk);
    out.push({ t: title, u: u.href, d: null });
    if (out.length >= 30) break;
  }
  return out;
}

function googleUrl(q) {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=es-419&gl=AR&ceid=AR:es-419`;
}

// Google News agrega " - Medio" al final del título.
function cleanGoogleTitle(t) {
  const i = t.lastIndexOf(' - ');
  return i > 20 ? t.slice(0, i) : t;
}

async function loadSource(src) {
  const errors = [];
  const accept = acceptFor(src);
  const pageP = fetchText(src.site, 7000).then((h) => ({ h }), (e) => ({ h: '', e }));
  const attempt = async (label, fn) => {
    try {
      return await fn();
    } catch (e) {
      errors.push(label + ': ' + (e.errors ? 'sin resultados' : e.message));
      return null;
    }
  };
  const viaFeed = async (url) => {
    const items = accept(await readFeed(url, 6000), url);
    if (!items) throw new Error('el feed no es de la sección');
    return { items, feed: url };
  };

  // 1) RSS conocido de la sección
  for (const url of src.rss) {
    const r = await attempt('rss', () => viaFeed(url));
    if (r) return { ...r, via: 'rss', errors };
  }

  // 2) RSS declarado en la página o ubicaciones típicas
  const page = await pageP;
  if (page.e) errors.push('página: ' + page.e.message);
  const html = page.h;
  if (html && looksLikeFeed(html)) {
    const items = parseFeed(html);
    if (items.length) return { items, feed: src.site, via: 'rss', errors };
  }
  const origin = new URL(src.site).origin;
  const bare = src.site.replace(/\/+$/, '');
  const scoped = /\.html?$/i.test(bare) ? [] : [bare + '/feed/', bare + '/feed', bare + '/rss'];
  const common = ['/feed/', '/rss', '/rss.xml', '/.rss'].map((p) => origin + p);
  const cands = [...new Set([...declaredFeeds(html, src.site).slice(0, 4), ...scoped, ...common])];
  const d = await attempt('rss', () => Promise.any(cands.map((u) => viaFeed(u))));
  if (d) return { ...d, via: 'descubierto', errors };

  // 3) Titulares de la propia página de la sección
  const links = scrapeLinks(html, src);
  if (links.length >= 3) return { items: links, feed: src.site, via: 'pagina', errors };
  if (html) errors.push('página: no se reconocieron titulares');

  // 4) Google News filtrado por la sección
  const g = await attempt('google', async () => {
    const q = `site:${src.domain}${src.path} when:7d`;
    const items = (await readFeed(googleUrl(q))).map((i) => ({ ...i, t: cleanGoogleTitle(i.t) }));
    return { items, feed: null, via: 'google' };
  });
  return g ? { ...g, errors } : { items: [], via: null, feed: null, errors };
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
      .map((m) => ({ ...mk(m.url), name: m.name.slice(0, 40), extra: true }));
  }
  return out;
}

const normTitle = (t) =>
  t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const detalle = (r) => {
  if (r.via === 'rss' || r.via === 'descubierto') return 'RSS: ' + r.feed;
  if (r.via === 'pagina') return 'Leído de la página de la sección';
  if (r.via === 'google') return 'Google News (' + r.errors.join(' | ') + ')';
  return r.errors.join(' | ') || 'sin datos';
};

module.exports = async (req, res) => {
  const now = Date.now();
  const extras = sanitizeExtras(req.body);
  const cache = new Map(); // una misma sección se descarga una sola vez por pedido
  const job = (src) => {
    if (!cache.has(src.site)) cache.set(src.site, withDeadline(loadSource(src), DEADLINE_MS));
    return cache.get(src.site);
  };

  const status = [];
  const panels = {};

  await Promise.all(
    Object.entries(PANELS).map(async ([panel, base]) => {
      const sources = [...base, ...(extras[panel] || [])];
      const results = await Promise.all(sources.map(job));
      const seen = new Set();
      const all = [];
      sources.forEach((src, idx) => {
        const r = results[idx];
        status.push({
          panel,
          medio: src.name + (src.path ? ' ' + src.path : '') + (src.extra ? ' (agregado)' : ''),
          ok: r.items.length > 0,
          via: r.via,
          n: Math.min(r.items.length, PER_SOURCE),
          detalle: detalle(r),
        });
        r.items
          .map((i, rank) => ({ ...i, k: i.d ?? now - (rank + 1) * RANK_STEP_MS }))
          .filter((i) => !i.d || now - i.d < MAX_AGE_MS)
          .sort((a, b) => b.k - a.k)
          .slice(0, PER_SOURCE)
          .forEach((i) => {
            const key = normTitle(i.t);
            if (!key || seen.has(key)) return;
            seen.add(key);
            all.push({ t: i.t, u: i.u, s: src.name, d: i.d, k: i.k });
          });
      });
      all.sort((a, b) => b.k - a.k);
      panels[panel] = all.slice(0, PER_PANEL).map(({ k, ...rest }) => rest);
    })
  );

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ generatedAt: now, panels, status });
};
