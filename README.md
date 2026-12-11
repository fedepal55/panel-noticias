# Panel de noticias

Panel personal: 5 pestañas de titulares (Nacionales, Bonaerenses, Platenses, Economía, Sociedad), barra de mercado (dólares, Merval, riesgo país) y temas del momento. Sin base de datos, sin variables de entorno, sin dependencias.

## Publicar en Vercel
1. Subir esta carpeta a un repositorio de GitHub (puede ser el del proyecto anterior: reemplazá el contenido).
2. En Vercel: Add New > Project > importar el repositorio. Framework: "Other". Sin configuración extra.
3. Deploy. La URL es pública.

Prueba local: `npx vercel dev`

## Cómo funciona
- `public/index.html`: toda la interfaz. Carga una vez al abrir y luego solo con el botón Actualizar.
- `api/noticias.js`: lee los RSS en paralelo, elimina titulares repetidos y devuelve JSON por panel.
- `api/mercado.js`: dolarapi.com (dólares), argentinadatos.com (riesgo país), Yahoo Finance ^MERV (Merval).
- `lib/sources.js`: lista de medios por panel. Es el único archivo que hay que tocar para agregar, quitar o corregir fuentes.

## Fuentes: qué revisar en la primera corrida
Las URL de RSS propias de cada medio no pudieron verificarse en vivo al construir. Si un RSS falla, se usa automáticamente Google News filtrado por dominio (los links de ese caso pasan por news.google.com). Abajo de la página, "Estado de fuentes" muestra qué medio usó RSS propio, cuál usó respaldo y cuál no devolvió nada. Corregí las URL en `lib/sources.js` según eso.

## Merval
Desde el 19/10/2026 el S&P Merval fue reemplazado por el MSCI Merval. Si Yahoo (^MERV) no lo actualiza, el panel muestra "desactualizado" con la fecha. En ese caso hay que cambiar la fuente en `api/mercado.js`.
