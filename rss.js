// Parser RSS/Atom mínimo, sin dependencias.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
      if (e[0] === '#') {
        const c = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(c) ? String.fromCodePoint(c) : m;
      }
      return ENT[e.toLowerCase()] ?? m;
    })
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function tag(block, name) {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? m[1] : '';
}

function getLink(block) {
  // RSS: <link>url</link>
  const plain = decode(tag(block, 'link'));
  if (/^https?:\/\//i.test(plain)) return plain;
  // Atom: <link rel="alternate" href="..."/>
  const links = [...block.matchAll(/<link\b([^>]*)>/gi)].map((m) => m[1]);
  const alt = links.find((a) => /rel=["']alternate["']/i.test(a)) || links.find((a) => !/rel=/i.test(a)) || links[0];
  if (alt) {
    const h = alt.match(/href=["']([^"']+)["']/i);
    if (h) return decode(h[1]);
  }
  const guid = decode(tag(block, 'guid'));
  return /^https?:\/\//i.test(guid) ? guid : '';
}

function parseFeed(xml) {
  const out = [];
  const re = /<(item|entry)[\s>][\s\S]*?<\/\1>/gi;
  for (const m of xml.matchAll(re)) {
    const block = m[0];
    const title = decode(tag(block, 'title'));
    const url = getLink(block);
    if (!title || !/^https?:\/\//i.test(url)) continue;
    const raw = decode(tag(block, 'pubDate') || tag(block, 'published') || tag(block, 'updated') || tag(block, 'dc:date'));
    const ts = Date.parse(raw);
    out.push({ t: title, u: url, d: Number.isFinite(ts) ? ts : null });
  }
  return out;
}

module.exports = { parseFeed, decode };
