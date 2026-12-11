const UA = 'Mozilla/5.0 (compatible; PanelNoticias/1.0)';

async function getJson(url) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 8000);
  try {
    const r = await fetch(url, { signal: ac.signal, headers: { 'user-agent': UA, accept: 'application/json' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

const ORDEN = [
  ['oficial', 'Oficial'],
  ['blue', 'Blue'],
  ['bolsa', 'MEP'],
  ['contadoconliqui', 'CCL'],
  ['mayorista', 'Mayorista'],
  ['tarjeta', 'Tarjeta'],
  ['cripto', 'Cripto'],
];

async function dolares() {
  const data = await getJson('https://dolarapi.com/v1/dolares');
  const byCasa = Object.fromEntries(data.map((d) => [d.casa, d]));
  return ORDEN.filter(([k]) => byCasa[k]).map(([k, nombre]) => ({
    k,
    nombre,
    compra: byCasa[k].compra ?? null,
    venta: byCasa[k].venta ?? null,
    fecha: byCasa[k].fechaActualizacion || null,
  }));
}

async function riesgo() {
  const d = await getJson('https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais/ultimo');
  return { valor: d.valor, fecha: d.fecha };
}

// Yahoo Finance ^MERV (con demora). Desde oct-2026 el índice pasó a ser MSCI Merval:
// si Yahoo no lo actualiza, el panel lo muestra como desactualizado según `ts`.
async function merval() {
  const d = await getJson('https://query1.finance.yahoo.com/v8/finance/chart/%5EMERV?interval=1d&range=5d');
  const m = d.chart.result[0].meta;
  const valor = m.regularMarketPrice;
  const prev = m.chartPreviousClose ?? m.previousClose;
  return {
    valor,
    var: prev ? ((valor - prev) / prev) * 100 : null,
    ts: m.regularMarketTime ? m.regularMarketTime * 1000 : null,
  };
}

module.exports = async (req, res) => {
  const [d, r, m] = await Promise.allSettled([dolares(), riesgo(), merval()]);
  const errores = [];
  const val = (p, nombre) => {
    if (p.status === 'fulfilled') return p.value;
    errores.push(nombre + ': ' + p.reason.message);
    return null;
  };
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    generatedAt: Date.now(),
    dolares: val(d, 'dólares') || [],
    riesgo: val(r, 'riesgo país'),
    merval: val(m, 'Merval'),
    errores,
  });
};
