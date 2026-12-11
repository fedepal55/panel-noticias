// Medios del panel. Cada pestaña es una lista de direcciones de SECCIÓN.
// Para cada una el servidor busca los titulares así, en este orden:
//   1) RSS conocido de esa sección (KNOWN_RSS, abajo)
//   2) RSS declarado en la página o ubicaciones típicas (/feed, /rss), solo si corresponde a la sección
//   3) Titulares leídos directamente de la página de la sección
//   4) Google News filtrado por esa sección
// Para agregar o cambiar un medio, editá las listas de PANELS.

const NAMES = {
  'lanacion.com.ar': 'La Nación',
  'clarin.com': 'Clarín',
  'lapoliticaonline.com': 'La Política Online',
  'perfil.com': 'Perfil',
  'ambito.com': 'Ámbito',
  'infobae.com': 'Infobae',
  'pagina12.com.ar': 'Página12',
  'eldestapeweb.com': 'El Destape',
  'eldiarioar.com': 'elDiarioAR',
  'noticiasargentinas.com': 'Noticias Argentinas',
  'infocielo.com': 'Infocielo',
  'letrap.com.ar': 'Letra P',
  'lacapitalmdp.com': 'La Capital MdP',
  'lanueva.com': 'La Nueva',
  'laverdadonline.com': 'La Verdad',
  'olavarriahoy.com.ar': 'Olavarría Hoy',
  'eldiariodetandil.com': 'El Diario de Tandil',
  'eldia.com': 'El Día',
  '0221.com.ar': '0221',
  'cronista.com': 'El Cronista',
  'baenegocios.com': 'BAE Negocios',
  'diariotiempodigital.com': 'Tiempo Digital',
  'semanarioextra.com.ar': 'Semanario Extra',
  'diarioel9dejulio.com.ar': 'Diario El 9 de Julio',
  'cadenanueve.com': 'Cadena Nueve',
  'latrochadigital.com.ar': 'La Trocha Digital',
  'ijudicial.gob.ar': 'iJudicial',
  'palabrasdelderecho.com.ar': 'Palabras del Derecho',
  'nationalgeographicla.com': 'National Geographic',
  'panamarevista.com': 'Panamá Revista',
  'revistacrisis.com.ar': 'Revista Crisis',
  'revistaanfibia.com': 'Anfibia',
  'elgatoylacaja.com': 'El Gato y la Caja',
  'eldiplo.org': 'Le Monde diplomatique',
  '421.news': '421',
};

const arc = (cat) => `https://www.lanacion.com.ar/arc/outboundfeeds/rss/category/${cat}/?outputType=xml`;
const arcI = (cat) => `https://www.infobae.com/arc/outboundfeeds/rss/category/${cat}/?outputType=xml`;

// Clave: dominio sin "www" + ruta de la sección, en minúsculas.
const KNOWN_RSS = {
  'clarin.com/politica': ['https://www.clarin.com/rss/politica/'],
  'clarin.com/economia': ['https://www.clarin.com/rss/economia/'],
  'clarin.com/sociedad': ['https://www.clarin.com/rss/sociedad/'],
  'lanacion.com.ar/politica': [arc('politica')],
  'lanacion.com.ar/economia': [arc('economia')],
  'lanacion.com.ar/sociedad': [arc('sociedad')],
  'infobae.com/politica': [arcI('politica')],
  'infobae.com/economia': [arcI('economia')],
  'infobae.com/sociedad': [arcI('sociedad')],
  'pagina12.com.ar/el-pais': ['https://www.pagina12.com.ar/rss/secciones/el-pais/notas'],
  'pagina12.com.ar/economia': ['https://www.pagina12.com.ar/rss/secciones/economia/notas'],
  'pagina12.com.ar/sociedad': ['https://www.pagina12.com.ar/rss/secciones/sociedad/notas'],
  'ambito.com/economia': ['https://www.ambito.com/rss/pages/economia.xml'],
  'ambito.com/finanzas': ['https://www.ambito.com/rss/pages/finanzas.xml'],
  'ambito.com/politica': ['https://www.ambito.com/rss/pages/nacional.xml'],
};

function mk(url) {
  const u = new URL(url.trim());
  u.hash = '';
  const host = u.hostname.replace(/^www\./, '');
  const path = u.pathname.replace(/\/+$/, '');
  return {
    name: NAMES[host] || host,
    site: u.href,
    domain: host,
    path,
    rss: KNOWN_RSS[host + path.toLowerCase()] || [],
  };
}

const list = (...urls) => {
  const seen = new Set();
  return urls.map(mk).filter((s) => (seen.has(s.site) ? false : seen.add(s.site)));
};

const PANELS = {
  nacionales: list(
    'https://www.lanacion.com.ar/politica/',
    'https://www.clarin.com/politica',
    'https://www.lapoliticaonline.com/politica/',
    'https://www.perfil.com/politica',
    'https://www.ambito.com/politica',
    'https://www.infobae.com/politica/',
    'https://www.pagina12.com.ar/el-pais/',
    'https://www.eldestapeweb.com/politica',
    'https://www.eldiarioar.com/politica/',
    'https://noticiasargentinas.com/politica'
  ),
  bonaerenses: list(
    'https://www.lapoliticaonline.com/provincia/',
    'https://www.infocielo.com/politica-y-economia',
    'https://www.letrap.com.ar/seccion/politica',
    'https://www.lacapitalmdp.com/categorias/la-ciudad',
    'https://www.lanueva.com/seccion/la-ciudad',
    'https://laverdadonline.com/categoria/junin/',
    'https://olavarriahoy.com.ar/seccion/locales/',
    'https://www.eldiariodetandil.com/politica.html'
  ),
  platenses: list(
    'https://www.eldia.com/la-ciudad',
    'https://www.infocielo.com/la-plata',
    'https://www.0221.com.ar/la-plata'
  ),
  nuevedejulio: list(
    'https://www.diariotiempodigital.com/politica#tab-1',
    'https://www.diariotiempodigital.com/sociedad#tab-5',
    'https://www.diariotiempodigital.com/Policiales#tab-10',
    'https://www.semanarioextra.com.ar/categoria/locales/',
    'https://www.diarioel9dejulio.com.ar/seccion/laciudad',
    'https://www.cadenanueve.com/categoria/general/',
    'https://www.latrochadigital.com.ar/categoria/locales/'
  ),
  economia: list(
    'https://www.infobae.com/economia/',
    'https://www.lapoliticaonline.com/economia/',
    'https://www.pagina12.com.ar/economia/',
    'https://www.lanacion.com.ar/economia/',
    'https://www.clarin.com/economia',
    'https://www.ambito.com/economia',
    'https://www.ambito.com/finanzas',
    'https://www.cronista.com/economia-politica/',
    'https://www.cronista.com/finanzas-mercados/',
    'https://www.baenegocios.com/economia/',
    'https://www.baenegocios.com/finanzas/'
  ),
  sociedad: list(
    'https://www.lanacion.com.ar/sociedad/',
    'https://www.clarin.com/sociedad',
    'https://www.perfil.com/sociedad',
    'https://www.infobae.com/sociedad/',
    'https://www.eldia.com/informacion-general',
    'https://www.pagina12.com.ar/sociedad/',
    'https://www.eldestapeweb.com/sociedad'
  ),
  internacionales: list(
    'https://www.lanacion.com.ar/el-mundo/',
    'https://www.clarin.com/mundo',
    'https://www.lapoliticaonline.com/internacionales/',
    'https://www.perfil.com/internacional',
    'https://www.ambito.com/mundo',
    'https://www.infobae.com/america/',
    'https://www.eldestapeweb.com/internacionales',
    'https://www.eldiarioar.com/mundo/'
  ),
  opinion: list(
    'https://www.lanacion.com.ar/opinion/columnistas/',
    'https://www.clarin.com/opinion',
    'https://www.lapoliticaonline.com/ignacio-fidanza/',
    'https://www.perfil.com/opinion',
    'https://www.ambito.com/opinion',
    'https://www.eldia.com/opinion',
    'https://www.pagina12.com.ar/opinion/',
    'https://www.eldestapeweb.com/opinion'
  ),
  judiciales: list(
    'https://www.lapoliticaonline.com/judiciales/',
    'https://www.infobae.com/judiciales/',
    'https://ijudicial.gob.ar/',
    'https://www.palabrasdelderecho.com.ar/'
  ),
  revistas: list(
    'https://www.nationalgeographicla.com/',
    'https://panamarevista.com/',
    'https://revistacrisis.com.ar/',
    'https://www.clarin.com/revista-enie',
    'https://www.revistaanfibia.com/',
    'https://elgatoylacaja.com/',
    'https://www.eldiplo.org/',
    'https://www.421.news/es/'
  ),
};

module.exports = { PANELS, mk };
