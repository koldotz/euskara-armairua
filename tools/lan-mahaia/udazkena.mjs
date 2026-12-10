// Integra en euskara-armairua el artifact «Lan mahaia · Udazkena» (fichas de clase del
// euskaltegi, otoño 2026, y Arian A1 con ejercicios propios) como lan-mahaia-udazkena.html,
// la pestaña «Udazkena» de Lan-mahaia (la misma cabecera y las mismas pestañas que lan-mahaia.html).
// La fuente es la copia del artifact, fuera del repositorio público:
//   node tools/lan-mahaia/udazkena.mjs docs/informes/lan-mahaia-udazkena/index.html .
// Qué hace:
//   - pone la cabecera, la pantalla de perfil y los scripts del sitio (los de Buruko neurona);
//   - el progreso pasa a «euskara-udazkena-prog», que viaja con el perfil (armairua-cloud.js);
//   - quita lo que solo funciona dentro de claude.ai (botones «… con Claude»);
//   - NO publica los temas 2 y 9 de «DBH 1 Gramatika» (Xamar, Orekan · Pamiela, libro comercial)
//     ni el texto de los artículos de prensa y de HABE: de esos quedan las casillas y la clave,
//     y el texto se lee en el documento propio (norma de procedencia del proyecto).
// Editar lan-mahaia-udazkena.html a mano se pierde en la siguiente importación.
import fs from 'fs';
import path from 'path';

const [, , SRC, REPO] = process.argv;
if (!SRC || !REPO) { console.error('uso: node tools/lan-mahaia/udazkena.mjs <index.html del artifact> <repo>'); process.exit(1); }

function rep(s, from, to, what){
  const n = typeof from === 'string' ? s.split(from).length - 1 : (s.match(new RegExp(from.source, from.flags.includes('g') ? from.flags : from.flags + 'g')) || []).length;
  if (n !== 1) throw new Error((what || String(from).slice(0, 60)) + ': se esperaba 1 coincidencia y hay ' + n);
  return s.replace(from, typeof to === 'function' ? to : () => to);
}

let h = fs.readFileSync(SRC, 'utf8');
const BN = fs.readFileSync(path.join(REPO, 'buruko-neurona.html'), 'utf8');

/* ── 1. Contenido que no se publica ── */

// DBH 1 · temas 2 y 9: libro de texto comercial → fuera entero (sus palabras sueltas siguen en el glosario)
h = rep(h, /\/\* ── DBH 1 · 2\. gaia ── \*\/[\s\S]*?(?=\/\* ── ELKAR ── \*\/)/, '', 'bloque DBH 1');
h = rep(h, 'ELKAR y la gramática DBH 1 (temas 2 y 9). */', 'y ELKAR. */', 'comentario de la cuarta entrega');

// lecturas de prensa y HABE: el texto se cambia por una hoja de casillas
function strArr(lit){ return [...lit.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, "'")); }
function arrayEnd(s, i){ // i = índice del '['; devuelve el índice del ']' que lo cierra
  let q = null;
  for (let j = i + 1; j < s.length; j++){
    const c = s[j];
    if (q){ if (c === '\\') j++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === ']') return j;
  }
  throw new Error('array sin cerrar');
}
const LECTURAS = ['cap', 'gern', 'esku', 'zar', 'leg', 'loa', 'beh', 'nes'];
for (const id of LECTURAS){
  const m = h.match(new RegExp(`\\{id: ?'${id}', `));
  if (!m) throw new Error('no se encontró la lectura ' + id);
  const t = h.indexOf('text:', m.index), a = h.indexOf('[', t), z = arrayEnd(h, a);
  const head = h.slice(m.index, t), lit = h.slice(a, z + 1);
  const file = (head.match(/file: ?'([^']*)'/) || [])[1], src = (head.match(/src: ?'([^']*)'/) || [])[1];
  if (!file || !src) throw new Error(id + ': sin file o src');
  const lines = strArr(lit), title = lines[0].replace(/^## /, '');
  const gaps = [...new Set([...lit.matchAll(/\{(\d+)\}/g)].map(x => x[1]))];
  const note = `El texto está en tu documento «${file}» (${src}). Tiene derechos de autor y aquí no se reproduce: ábrelo al lado y ${gaps.length ? 'elige la respuesta de cada hueco' : 'responde'}.`;
  const stub = ['## ' + title, note, ...gaps.map(n => n === '0' ? 'Ejemplo · {0}' : `Hueco ${n} · {${n}}`)];
  h = h.slice(0, a) + JSON.stringify(stub) + h.slice(z + 1);
}

/* ── 2. Cabecera del sitio, perfil y textos ── */
const hubCss = BN.split('\n').filter(l => /^(\.hub|\.gate|@media \(max-width:860px\)\{:root\{--topbar)/.test(l));
if (hubCss.length < 20) throw new Error('no se encontró el CSS de la cabecera en buruko-neurona.html');
const gate = BN.match(/<div class="gate" id="gate" hidden>[\s\S]*?\n<\/div>\n/);
const hubJs = BN.match(/<script>\n\/\* ── perfil \(compartido con A1\/A2\) ── \*\/[\s\S]*?<\/script>\n/);
if (!gate || !hubJs) throw new Error('no se encontró la pantalla de perfil en buruko-neurona.html');

h = rep(h, /^<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n(<meta name="viewport"[^\n]*>)\n<title>Lan mahaia · Udazkena<\/title>\n/, (_, vp) => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
${vp}
<meta name="description" content="Euskara Armairua — Lan-mahaia · Udazkena: las fichas de clase del euskaltegi de este otoño (A1 y B1) y Arian A1, convertidas en ejercicios que se corrigen solos, con la infografía de casos, el motor de auxiliares y el glosario.">
<meta name="theme-color" content="#171B18">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-192.png">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="icon" href="icon-192.png" type="image/png" sizes="192x192">
<title>Lan-mahaia · Udazkena</title>
`, 'cabecera');

h = rep(h, '\n</style>\n</head>\n<body>\n', `
/* cabecera del sitio y pantalla de perfil (las de Buruko neurona) */
:root{--topbar:66px;--shadow:0 1px 2px rgba(23,27,24,.06), 0 8px 24px -14px rgba(23,27,24,.28)}
${hubCss.join('\n')}
.hub{margin-left:calc(-1*var(--gut-l));margin-right:calc(-1*var(--gut-r))}
.snav{top:var(--topbar)}
html{scroll-padding-top:calc(var(--topbar) + var(--nav-h) + 16px)}
.side{top:calc(var(--topbar) + var(--nav-h) + 16px);max-height:calc(100vh - var(--topbar) - var(--nav-h) - 32px)}
/* móvil: que la columna no crezca con las filas de botones (desbordaba 314 px a 390 px) */
main,.blk,.filt,.ws,.ws-h,.out,.panel,.info,.ccard,.card-f{grid-template-columns:minmax(0,1fr)}
.ws-h .tag{white-space:normal}
.blk-h > *,.seg,.fsel{min-width:0;max-width:100%}
.fsel select.tx{min-width:0;max-width:100%;flex:1 1 auto}
/* pestañas de Lan-mahaia: las mismas que en lan-mahaia.html */
.lm-tabs{display:flex;gap:4px;flex-wrap:wrap;margin-top:8px;border-bottom:1px solid var(--line);font-family:var(--f-ui)}
.lm-tabs a{padding:9px 13px;border:1px solid transparent;border-bottom:none;border-radius:var(--r) var(--r) 0 0;color:var(--muted);text-decoration:none;font-weight:500;margin-bottom:-1px}
.lm-tabs a:hover{color:var(--ink)}
.lm-tabs a[aria-current="page"]{background:var(--surface);border-color:var(--line);color:var(--ink)}
/* lo que solo funciona dentro de claude.ai */
.btn.ai{display:none!important}
</style>
</head>
<body>
<div class="hub"><div class="in">
  <div class="brand"><a href="index.html#tresnak" title="Tresnak · Armairura itzuli"><span class="home" aria-hidden="true">‹</span><b>Euskara <em>armairua</em></b></a><span>Tresnak · Lan-mahaia</span></div>
  <div class="ctx"><i>🛠️</i>Ariketen mahaia</div>
  <div class="spacer"></div>
  <button type="button" class="who" id="who" data-state="local" aria-label="Perfil"><span class="dot"></span><span class="stack"><b class="nm">Sin perfil</b><span class="st">Solo en este navegador</span></span></button>
</div></div>
`, 'fin del estilo');

h = rep(h, '<a href="https://koldotz.github.io/euskara-armairua/index.html" target="_blank" rel="noopener">Euskara Armairua</a><span aria-hidden="true">/</span><span>Lan mahaia</span>',
  '<a href="index.html#tresnak">Euskara Armairua</a><span aria-hidden="true">/</span><a href="lan-mahaia.html">Lan-mahaia</a>', 'migas');
h = rep(h, /<p class="intro">Los veintiséis documentos de clase[^<]*<\/p>/,
  '<p class="intro">Los documentos de clase de este otoño (gramática A1, exámenes, lecturas y audios B1 y la hoja de ELKAR) y las doce unidades de Arian A1 con ejercicios propios, convertidos en ejercicios que se corrigen solos. Con la infografía de casos, un motor de auxiliares y declinación, un revisor de frases y un buscador de frases, todo con los colores de Kasuen zuhaitza. De las lecturas de prensa solo están las casillas y la clave: el texto se lee en tu documento.</p>', 'entradilla');
h = rep(h, /<span class="save" id="save" data-m="local"><i><\/i><span>Guardado en este navegador<\/span><\/span><a href="https:\/\/claude\.ai\/artifact\/4QV4TTtHHzWCoYDPhKAbDm"[^>]*>Kasuen zuhaitza ↗<\/a><a href="https:\/\/claude\.ai\/artifact\/RAdFhf57jZQgW6NbGuWJo1"[^>]*>Aditz trinkoen sarea ↗<\/a><a href="https:\/\/claude\.ai\/artifact\/Nj3GTMjEUHeNZidgXwULjw"[^>]*>Buruko neurona ↗<\/a>/,
  '<span class="save" id="save" data-m="local"><i></i><span>Se guarda en este navegador y viaja con tu perfil</span></span><a href="kasuen-zuhaitza.html">Kasuen zuhaitza</a><a href="buruko-neurona.html">Buruko neurona</a>', 'enlaces de la cabecera');
h = rep(h, 'El análisis sin conexión colorea los casos y comprueba el auxiliar; «Revisar con Claude» corrige la frase entera y explica los errores.',
  'El análisis colorea los casos y comprueba la concordancia del auxiliar (orientativo, ⚠ Claude).', 'revisor');
h = rep(h, 'Mientras escribes, busca en las frases de tus fichas y en el glosario. «Traducir con Claude» traduce cualquier frase y la analiza por casos.',
  'Mientras escribes, busca en las frases de tus fichas y en el glosario y analiza palabra a palabra (orientativo).', 'traductor');
h = rep(h, 'Elige una frase de tus fichas o traduce con Claude.', 'Elige una frase de tus fichas.');
h = rep(h, 'No veo problemas de concordancia en el auxiliar. Para una revisión completa, usa Claude.', 'No veo problemas de concordancia en el auxiliar.');
h = rep(h, /\ngetSample\(\)\.then\(s => \{ if \(!s\) \{[^\n]*\n/, '\n', 'aviso de Claude');
h = rep(h, 'Inventa cinco profesiones con un adjetivo cada una. Revisión con Claude.', 'Inventa cinco profesiones con un adjetivo cada una y compáralas con el ejemplo.');
h = rep(h, ', ELKAR, DBH 1 Gramatika 2. eta 9. gaiak (Xamar, Orekan · Pamiela); y Arian A1, ikaslearen liburua (Elkar): temario y vocabulario de las 12 unidades, con ejercicios propios.',
  ', ELKAR; y Arian A1, ikaslearen liburua (Elkar): temario y vocabulario de las 12 unidades, con ejercicios y textos propios. Los artículos de prensa y de HABE no se reproducen: se trabajan con el documento al lado. Las claves que los documentos no traen, el análisis automático y las traducciones son ⚠ Claude.', 'pie');
h = rep(h, '\n</header>\n\n<nav class="snav"', `
  <nav class="lm-tabs" aria-label="Lan-mahaia"><a href="lan-mahaia.html#gaur">Gaur · hoy</a><a href="lan-mahaia.html#ariketak">Ariketak · catálogo</a><a href="lan-mahaia.html#egin">Egin · hacer</a><a href="lan-mahaia.html#simulakroa">Simulakroa</a><a href="lan-mahaia-udazkena.html" aria-current="page">Udazkena · otoño</a></nav>
</header>

<nav class="snav"`, 'pestañas de Lan-mahaia');
h = h.replace(/'udazkena-prog'/g, "'euskara-udazkena-prog'");
if ((h.match(/'euskara-udazkena-prog'/g) || []).length !== 2) throw new Error('clave de progreso: se esperaban 2');

// pantalla de perfil, banco de perfiles y service worker al final
h = rep(h, /<\/script>\n<\/body>\n<\/html>\s*$/, '</script>\n\n' + gate[0] + '\n' + hubJs[0] + `<script src="config.js"></script>
<script src="armairua-cloud.js"></script>
<script>if('serviceWorker' in navigator){ window.addEventListener('load', function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); }); }</script>
</body>
</html>
`, 'final de la página');

/* ── 3. Comprobaciones ── */
const prohibido = ['claude.ai/artifact', 'koldotz.github.io', 'Pamiela', 'DBH', 'dbh2', 'dbh9',
  'Dantza eta borroka', 'Espainiako gerra baino arinagotik', 'Manuel Izquierdo', 'klaxon hotsak', 'Alde batetik, museoa bera',
  'Gaua lo hartu ezinik pasatzea', 'Behobia-Donostia lasterketa jokatzeko', 'Zabalduta dago neskei'];
const resto = prohibido.filter(x => h.includes(x));
if (resto.length) throw new Error('queda contenido que no se publica: ' + resto.join(', '));
for (const id of ['katalogoa', 'kasuak', 'ariketak', 'motorra', 'zuzentzailea', 'itzultzailea', 'hiztegia', 'gate', 'who'])
  if (!h.includes(`id="${id}"`)) throw new Error('falta #' + id);
if (!h.includes('class="lm-tabs"')) throw new Error('faltan las pestañas de Lan-mahaia');
const out = path.join(REPO, 'lan-mahaia-udazkena.html');
fs.writeFileSync(out, h);
console.log('escrito', out, h.length, 'bytes ·', LECTURAS.length, 'lecturas como hoja de casillas · DBH 1 fuera');
