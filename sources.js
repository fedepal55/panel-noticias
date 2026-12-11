// Fuentes por panel. `url` es el RSS propio del medio; si falla o viene vacío,
// se usa automáticamente Google News RSS filtrado por dominio.
// Para editar: agregá, quitá o corregí líneas acá, no hace falta tocar nada más.

const SOC = ' (sociedad OR policiales OR educación OR salud OR justicia)';

const M = {
  clarin: { name: 'Clarín', domain: 'clarin.com' },
  lanacion: { name: 'La Nación', domain: 'lanacion.com.ar' },
  lpo: { name: 'La Política Online', domain: 'lapoliticaonline.com' },
  ambito: { name: 'Ámbito', domain: 'ambito.com' },
  cronista: { name: 'El Cronista', domain: 'cronista.com' },
  perfil: { name: 'Perfil', domain: 'perfil.com' },
  parlamentario: { name: 'Parlamentario', domain: 'parlamentario.com' },
  infobae: { name: 'Infobae', domain: 'infobae.com' },
  pagina12: { name: 'Página12', domain: 'pagina12.com.ar' },
  destape: { name: 'El Destape', domain: 'eldestapeweb.com' },
  eldiarioar: { name: 'elDiarioAR', domain: 'eldiarioar.com' },
  eldia: { name: 'El Día', domain: 'eldia.com' },
  c0221: { name: '0221', domain: '0221.com.ar' },
  letrap: { name: 'Letra P', domain: 'letrap.com.ar' },
  infocielo: { name: 'Infocielo', domain: 'infocielo.com' },
  dib: { name: 'DIB', domain: 'dib.com.ar' },
  editor: { name: 'El Editor Platense', domain: 'eleditorplatense.com' },
  infolaplata: { name: 'INFOLAPLATA', domain: 'infolaplata.com.ar' },
  bae: { name: 'BAE Negocios', domain: 'baenegocios.com' },
  economista: { name: 'El Economista', domain: 'eleconomista.com.ar' },
};

const s = (key, url, q) => ({ ...M[key], url: url || null, q: q || null });

const PANELS = {
  nacionales: [
    s('clarin', 'https://www.clarin.com/rss/politica/'),
    s('lanacion', 'https://www.lanacion.com.ar/arc/outboundfeeds/rss/category/politica/?outputType=xml'),
    s('lpo', 'https://www.lapoliticaonline.com/files/rss/ultimasnoticias.xml'),
    s('ambito', 'https://www.ambito.com/rss/pages/nacional.xml'),
    s('cronista', 'https://www.cronista.com/files/rss/politica.xml'),
    s('perfil', 'https://www.perfil.com/feed'),
    s('parlamentario', 'https://www.parlamentario.com/rss.php'),
    s('infobae', 'https://www.infobae.com/arc/outboundfeeds/rss/category/politica/?outputType=xml'),
    s('pagina12', 'https://www.pagina12.com.ar/rss/secciones/el-pais/notas'),
    s('destape', 'https://www.eldestapeweb.com/feed'),
    s('eldiarioar', 'https://www.eldiarioar.com/rss/'),
  ],
  bonaerenses: [
    s('eldia', 'https://www.eldia.com/.rss'),
    s('c0221', 'https://www.0221.com.ar/feed'),
    s('letrap', 'https://www.letrap.com.ar/rss'),
    s('infocielo', 'https://infocielo.com/rss'),
    s('dib', 'https://dib.com.ar/feed/'),
  ],
  platenses: [
    s('eldia', 'https://www.eldia.com/.rss'),
    s('c0221', 'https://www.0221.com.ar/feed'),
    s('editor', 'https://www.eleditorplatense.com/feed'),
    s('infolaplata', 'https://infolaplata.com.ar/feed'),
  ],
  economia: [
    s('ambito', 'https://www.ambito.com/rss/pages/economia.xml'),
    s('cronista', 'https://www.cronista.com/files/rss/economia.xml'),
    s('bae', 'https://www.baenegocios.com/rss/'),
    s('economista', 'https://eleconomista.com.ar/feed/'),
  ],
  // Sociedad: todos los medios de Nacionales, Bonaerenses y Platenses, salvo los económicos.
  // Con RSS de sección cuando se conoce; si no, búsqueda por dominio con términos de sociedad.
  sociedad: [
    s('clarin', 'https://www.clarin.com/rss/sociedad/'),
    s('lanacion', 'https://www.lanacion.com.ar/arc/outboundfeeds/rss/category/sociedad/?outputType=xml'),
    s('lpo', null, SOC),
    s('perfil', null, SOC),
    s('parlamentario', null, SOC),
    s('infobae', 'https://www.infobae.com/arc/outboundfeeds/rss/category/sociedad/?outputType=xml'),
    s('pagina12', 'https://www.pagina12.com.ar/rss/secciones/sociedad/notas'),
    s('destape', null, SOC),
    s('eldiarioar', null, SOC),
    s('eldia', null, SOC),
    s('c0221', null, SOC),
    s('letrap', null, SOC),
    s('infocielo', null, SOC),
    s('dib', null, SOC),
    s('editor', null, SOC),
    s('infolaplata', null, SOC),
  ],
};

module.exports = { PANELS };
