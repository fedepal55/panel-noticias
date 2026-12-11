// Medios del panel. Para cada uno alcanza con la dirección del sitio (`site`):
// el servidor busca solo su RSS. Si ya se conoce el RSS, se pone en `rss` y se usa directo.
// Si no hay RSS utilizable, se usa Google News filtrado por dominio.
// Para editar: agregá, quitá o corregí líneas acá.

const SOC = ' (sociedad OR policiales OR educación OR salud OR justicia)';

// soc: RSS de la sección Sociedad (si se conoce). socSite: página de la sección, para detectar su RSS.
const M = {
  clarin: { name: 'Clarín', site: 'https://www.clarin.com/', soc: 'https://www.clarin.com/rss/sociedad/' },
  lanacion: { name: 'La Nación', site: 'https://www.lanacion.com.ar/', soc: 'https://www.lanacion.com.ar/arc/outboundfeeds/rss/category/sociedad/?outputType=xml' },
  lpo: { name: 'La Política Online', site: 'https://www.lapoliticaonline.com/' },
  ambito: { name: 'Ámbito', site: 'https://www.ambito.com/', eco: true },
  cronista: { name: 'El Cronista', site: 'https://www.cronista.com/', eco: true },
  perfil: { name: 'Perfil', site: 'https://www.perfil.com/' },
  parlamentario: { name: 'Parlamentario', site: 'https://www.parlamentario.com/' },
  infobae: { name: 'Infobae', site: 'https://www.infobae.com/', soc: 'https://www.infobae.com/arc/outboundfeeds/rss/category/sociedad/?outputType=xml' },
  pagina12: { name: 'Página12', site: 'https://www.pagina12.com.ar/', soc: 'https://www.pagina12.com.ar/rss/secciones/sociedad/notas', socSite: 'https://www.pagina12.com.ar/sociedad/' },
  destape: { name: 'El Destape', site: 'https://www.eldestapeweb.com/' },
  eldiarioar: { name: 'elDiarioAR', site: 'https://www.eldiarioar.com/' },

  eldia: { name: 'El Día', site: 'https://www.eldia.com/' },
  c0221: { name: '0221', site: 'https://www.0221.com.ar/' },
  editor: { name: 'El Editor Platense', site: 'https://eleditorplatense.com/' },
  infolaplata: { name: 'INFOLAPLATA', site: 'https://infolaplata.com/' },

  lacapital: { name: 'La Capital MdP', site: 'https://www.lacapitalmdp.com/' },
  lanueva: { name: 'La Nueva', site: 'https://www.lanueva.com/' },
  laverdad: { name: 'La Verdad', site: 'https://laverdadonline.com/' },
  olavarria: { name: 'Olavarría Hoy', site: 'https://www.olavarriahoy.com.ar/' },
  infocielo: { name: 'Infocielo', site: 'https://www.infocielo.com/' },
  letrap: { name: 'Letra P', site: 'https://www.letrap.com.ar/' },
  tandil: { name: 'El Diario de Tandil', site: 'https://www.eldiariodetandil.com/' },
  dib: { name: 'DIB', site: 'https://dib.com.ar/' },

  el9: { name: 'Diario El 9 de Julio', site: 'https://www.diarioel9dejulio.com.ar/' },
  extra: { name: 'Semanario Extra', site: 'https://www.semanarioextra.com.ar/' },
  cadena9: { name: 'Cadena Nueve', site: 'https://www.cadenanueve.com/' },
  tiempo: { name: 'Tiempo Digital', site: 'https://www.diariotiempodigital.com/' },

  bae: { name: 'BAE Negocios', site: 'https://www.baenegocios.com/', eco: true },
  economista: { name: 'El Economista', site: 'https://eleconomista.com.ar/', eco: true },
};

const hostOf = (site) => new URL(site).hostname.replace(/^www\./, '');
const s = (key, rss) => ({ ...M[key], domain: hostOf(M[key].site), rss: rss || null });

const PANELS = {
  nacionales: [
    s('clarin', 'https://www.clarin.com/rss/politica/'),
    s('lanacion', 'https://www.lanacion.com.ar/arc/outboundfeeds/rss/category/politica/?outputType=xml'),
    s('lpo', 'https://www.lapoliticaonline.com/files/rss/ultimasnoticias.xml'),
    s('ambito', 'https://www.ambito.com/rss/pages/nacional.xml'),
    s('cronista'),
    s('perfil', 'https://www.perfil.com/feed'),
    s('parlamentario', 'https://www.parlamentario.com/rss.php'),
    s('infobae', 'https://www.infobae.com/arc/outboundfeeds/rss/category/politica/?outputType=xml'),
    s('pagina12', 'https://www.pagina12.com.ar/rss/secciones/el-pais/notas'),
    s('destape', 'https://www.eldestapeweb.com/feed'),
    s('eldiarioar', 'https://www.eldiarioar.com/rss/'),
  ],
  bonaerenses: [
    s('lacapital'),
    s('lanueva'),
    s('laverdad'),
    s('olavarria'),
    s('infocielo', 'https://infocielo.com/rss'),
    s('letrap'),
    s('tandil'),
    s('dib'),
  ],
  platenses: [
    s('eldia', 'https://www.eldia.com/.rss'),
    s('c0221'),
    s('editor'),
    s('infolaplata'),
  ],
  nuevedejulio: [s('el9'), s('extra'), s('cadena9'), s('tiempo')],
  economia: [
    s('ambito', 'https://www.ambito.com/rss/pages/economia.xml'),
    s('cronista'),
    s('bae'),
    s('economista', 'https://eleconomista.com.ar/feed/'),
  ],
};

// Sociedad: todos los medios de las demás pestañas, salvo los económicos.
const seen = new Set();
PANELS.sociedad = [];
for (const key of ['nacionales', 'bonaerenses', 'platenses', 'nuevedejulio']) {
  for (const src of PANELS[key]) {
    if (src.eco || seen.has(src.name)) continue;
    seen.add(src.name);
    PANELS.sociedad.push(src);
  }
}

module.exports = { PANELS, SOC };
