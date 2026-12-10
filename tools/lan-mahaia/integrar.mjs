// Integra en euskara-armairua la maqueta «Lan-mahaia» (mesa de trabajo de ejercicios).
// La maqueta y su generador (build.mjs, datos de Aisa) viven fuera del repositorio.
// Uso: node tools/lan-mahaia/integrar.mjs <carpeta-de-la-maqueta> .
//   <carpeta>/index.html        página del artifact (sin esqueleto <html>)
//   <carpeta>/katalogoa.json    catálogo generado por build.mjs
//   <carpeta>/testu-librea.js   analizador de texto libre («Idatzi zeuk»)
//   <carpeta>/img/*.jpg         recortes de Aisa
// Escribe: lan-mahaia.html, lan-mahaia/katalogoa.json, lan-mahaia/img/, armairua-testu-librea.js
// La quinta pestaña, «Udazkena», es lan-mahaia-udazkena.html (tools/lan-mahaia/udazkena.mjs), con la misma cabecera.
import fs from 'fs';
import path from 'path';

const [, , S, REPO] = process.argv;
if (!S || !REPO) { console.error('uso: node tools/lan-mahaia/integrar.mjs <carpeta-de-la-maqueta> <repo>'); process.exit(1); }
const OUT = path.join(REPO, 'lan-mahaia');
const SITE = 'https://koldotz.github.io/euskara-armairua/';

/* sustitución que tiene que aplicarse exactamente una vez */
function rep(s, from, to, what){
  const n = typeof from === 'string' ? s.split(from).length - 1 : (s.match(new RegExp(from.source, from.flags.includes('g') ? from.flags : from.flags + 'g')) || []).length;
  if (n !== 1) throw new Error((what || String(from).slice(0, 60)) + ': se esperaba 1 coincidencia y hay ' + n);
  return s.replace(from, to);
}

/* ── 1. Catálogo: enlaces del propio sitio en relativo, imágenes en lan-mahaia/img ── */
const K = JSON.parse(fs.readFileSync(path.join(S, 'katalogoa.json'), 'utf8'));
let nimg = 0;
K.items.forEach(i => {
  if (i.link && i.link.startsWith(SITE)) i.link = i.link.slice(SITE.length);
  if (i.img) i.img = i.img.map(src => { nimg++; if (!src.startsWith('img/')) throw new Error('imagen rara: ' + src); return 'lan-mahaia/' + src; });
});
fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'katalogoa.json'), JSON.stringify(K));
const imgs = fs.readdirSync(path.join(S, 'img')).filter(f => f.endsWith('.jpg'));
for (const f of fs.readdirSync(path.join(OUT, 'img'))) if (!imgs.includes(f)) fs.unlinkSync(path.join(OUT, 'img', f));
imgs.forEach(f => fs.copyFileSync(path.join(S, 'img', f), path.join(OUT, 'img', f)));
const used = new Set(K.items.flatMap(i => i.img || []).map(s => path.basename(s)));
const sobran = imgs.filter(f => !used.has(f)), faltan = [...used].filter(f => !imgs.includes(f));
if (faltan.length) throw new Error('faltan imágenes: ' + faltan.join(', '));
console.log('catálogo', K.items.length, 'entradas ·', nimg, 'referencias a', used.size, 'imágenes' + (sobran.length ? ' · sin usar: ' + sobran.join(', ') : ''));

/* ── 2. Analizador de texto libre ── */
let tl = fs.readFileSync(path.join(S, 'testu-librea.js'), 'utf8');
tl = rep(tl, '/* Testu librea · prototipo:', '/* Testu librea (Lan-mahaia · «Idatzi zeuk», ⚠ Claude, en pruebas):');
fs.writeFileSync(path.join(REPO, 'armairua-testu-librea.js'), tl);

/* ── 3. La página ── */
let h = fs.readFileSync(path.join(S, 'index.html'), 'utf8');
const BN = fs.readFileSync(path.join(REPO, 'buruko-neurona.html'), 'utf8');

// cabecera del sitio, pantalla de perfil y su script: los mismos que Buruko neurona
const hubCss = BN.split('\n').filter(l => /^(\.hub|\.gate|@media \(max-width:860px\)\{:root\{--topbar)/.test(l));
if (hubCss.length < 20) throw new Error('no se encontró el CSS de la cabecera en buruko-neurona.html');
const gate = BN.match(/<div class="gate" id="gate" hidden>[\s\S]*?\n<\/div>\n/);
const hubJs = BN.match(/<script>\n\/\* ── perfil \(compartido con A1\/A2\) ── \*\/[\s\S]*?<\/script>\n/);
if (!gate || !hubJs) throw new Error('no se encontró la pantalla de perfil en buruko-neurona.html');

const head = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="Euskara Armairua — Lan-mahaia: todos los ejercicios de armairua y arian-a1 en un catálogo con filtros; Aisa, Ostalaritza y Mintzamena se hacen aquí mismo con corrección.">
<meta name="theme-color" content="#171B18">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-192.png">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="icon" href="icon-192.png" type="image/png" sizes="192x192">
<title>Lan-mahaia</title>`;
h = rep(h, /^<title>Lan-mahaia<\/title>\n<meta name="claude:viewport-fit-sides" content="cover">\n/, head + '\n', 'cabecera');
h = rep(h, '\n</style>\n\n<div class="wrap">', `
/* cabecera del sitio y pantalla de perfil (las de Buruko neurona) */
:root{--topbar:66px}
[hidden]:not([hidden=until-found]){display:none!important}
${hubCss.join('\n')}
</style>
</head>
<body>
<div class="hub"><div class="in">
  <div class="brand"><a href="index.html#tresnak" title="Tresnak · Armairura itzuli"><span class="home" aria-hidden="true">‹</span><b>Euskara <em>armairua</em></b></a><span>Tresnak · Lan-mahaia</span></div>
  <div class="ctx"><i>🛠️</i>Ariketen mahaia</div>
  <div class="spacer"></div>
  <button type="button" class="who" id="who" data-state="local" aria-label="Perfil"><span class="dot"></span><span class="stack"><b class="nm">Sin perfil</b><span class="st">Solo en este navegador</span></span></button>
</div></div>

<div class="wrap">`, 'fin del estilo');

// textos de maqueta → textos de la web
h = rep(h, '<div class="eyebrow">Maqueta · armairua</div>', '<div class="eyebrow">Tresnak · ariketen mahaia</div>');
h = rep(h, /<p class="lead">Una sola mesa de trabajo[^<]*<\/p>/, '<p class="lead">Una sola mesa de trabajo para los ejercicios de armairua y de arian-a1: un catálogo con filtros, los que se pueden hacer aquí mismo con corrección (Aisa, Ostalaritza y Mintzamena), tus fallos guiando lo siguiente y simulacros montados con todo ello. Los de los libros se abren en su web.</p>\n    <p class="lead">En la pestaña <a href="lan-mahaia-udazkena.html"><b>Udazkena</b></a>, las fichas de clase de este otoño (A1 y B1) y Arian A1, con la infografía de casos, el motor de auxiliares y el glosario.</p>', 'entradilla');
h = rep(h, '\n    <a href="#bidea" data-v="bidea">Por dónde empezar</a>', '', 'pestaña Bidea');
// Udazkena (lan-mahaia-udazkena.html) es la quinta pestaña de Lan-mahaia: misma cabecera y mismas pestañas en las dos páginas
h = rep(h, '<a href="#simulakroa" data-v="simulakroa">Simulakroa</a>', '<a href="#simulakroa" data-v="simulakroa">Simulakroa</a>\n    <a href="lan-mahaia-udazkena.html" data-v="udazkena">Udazkena · otoño</a>', 'pestaña Udazkena');
h = rep(h, /\n  <!-- BIDEA -->[\s\S]*?\n  <\/section>\n/, '', 'vista Bidea');
h = rep(h, '<span class="eyebrow">Nire akatsak · por tema de Geruzak</span>', '<span class="eyebrow">Tus fallos · por tema de Geruzak</span>');
h = rep(h, /<p class="lbl" style="margin-top:10px">Ejemplo: empieza con fallos[^<]*<\/p>/, '<p class="lbl" style="margin-top:10px">Cada fallo en «Egin» sube su tema y cada acierto lo baja; también los de <a href="sarea-mintzatzen.html#gidoia">Sarea mintzatzen</a>, porque la cuenta es la misma. «Hoy te toca» empieza por los temas más altos.</p>', 'nota de los fallos');
h = rep(h, '>Volver al ejemplo</button>', '>Empezar de cero</button>');
h = rep(h, "suben sus temas en Nire akatsak.' : '. Bajan sus temas en Nire akatsak.')", "suben sus temas en «Gaur».' : '. Bajan sus temas en «Gaur».')", 'mensaje de corrección');
h = rep(h, '<span class="lbl">Con el mismo reloj, pausa y entrega que ya tienen los simulacros del cuaderno.</span>', '<span class="lbl">Un plan orientativo por destreza y tiempo, con ejercicios del catálogo.</span>');
h = rep(h, /<p>Hoy los 3 simulacros del cuaderno son propios \(⚠ Claude\) y coinciden un 0 % con los exámenes de tu carpeta\. /, '<p>Los 3 simulacros del cuaderno son propios (⚠ Claude). ', 'origen de los simulacros');
h = rep(h, /\n        <p class="lbl" style="margin-top:10px">Siguiente paso posible, a decidir:[^<]*<\/p>/, '', 'paso a decidir');
h = rep(h, 'transcrito de tus PDF', 'transcrito de los PDF del curso');
h = rep(h, 'analizador de texto (prototipo).', 'analizador de texto (⚠ Claude, en pruebas). Los recortes de Aisa son del libro; los números en círculo verde los ha puesto Claude.');
h = rep(h, '<span>Maqueta del 24-11-2026. Lo que se marca aquí se guarda solo en este navegador.</span>', '<span>Lo que haces aquí se guarda en este navegador y, si entras con tu perfil, viaja con él a tus otros dispositivos.</span>', 'pie');
h = rep(h, "prov:'⚠ Claude · 0 % en tus exámenes'", "prov:'⚠ Claude'");

// script: vistas, progreso con el perfil, enlaces del propio sitio, arranque sin la vista Bidea
h = rep(h, "var VIEWS = ['gaur', 'ariketak', 'egin', 'simulakroa', 'bidea'];", "var VIEWS = ['gaur', 'ariketak', 'egin', 'simulakroa'];\n  window.ARMAIRUA_HASH_OK = function(v){ return VIEWS.indexOf(v) >= 0; };");
h = rep(h, 'var BASE = { 13:3, 12:2, 17:1 };', 'var BASE = {};');
h = h.replace(/'lan-mahaia-(pisuak|eginak)'/g, "'euskara-lanmahaia-$1'");
if ((h.match(/'euskara-lanmahaia-/g) || []).length !== 4) throw new Error('claves de progreso: se esperaban 4');
// pesos por tema compartidos con Sarea mintzatzen (armairua-pisuak.js, «euskara-pisuak»); la primera vez recoge los de Lan-mahaia
h = rep(h, "var W = store('euskara-lanmahaia-pisuak') || Object.assign({}, BASE);", "var W = window.PISUAK ? PISUAK.gaiak(store('euskara-lanmahaia-pisuak')) : (store('euskara-lanmahaia-pisuak') || Object.assign({}, BASE));", 'pesos compartidos (lectura)');
h = rep(h, "function saveW(){ store('euskara-lanmahaia-pisuak', W);", "function saveW(){ if (window.PISUAK) PISUAK.gordeGaiak(W); else store('euskara-lanmahaia-pisuak', W);", 'pesos compartidos (escritura)');
h = rep(h, '<script src="armairua-buruko-neurona-data.js"></script>', '<script src="armairua-pisuak.js"></script>\n<script src="armairua-buruko-neurona-data.js"></script>', 'script de los pesos');
h = rep(h, "    if (t1){\n", `    if (!t1){
      picks.push([dayPick(cand(function(i){ return i.play && i.m !== 'elk'; }), 1), 'Para empezar: el ejercicio del día']);
      picks.push([dayPick(cand(function(i){ return i.play && i.m === 'elk'; }), 2), 'Un diálogo: tú haces uno de los papeles']);
    }
    if (t1){
`, 'recomendaciones sin fallos');
h = rep(h, "var a = el('a', 'btn small', 'Abrir en ' + (SRC[i.src] ? SRC[i.src].site : '') + ' ↗'); a.href = i.link; a.target = '_blank'; a.rel = 'noopener'; return a;",
  "var ext = /^https?:/.test(i.link), a = el('a', 'btn small', 'Abrir en ' + (SRC[i.src] ? SRC[i.src].site : '') + (ext ? ' ↗' : '')); a.href = i.link; if (ext){ a.target = '_blank'; a.rel = 'noopener'; } return a;", 'botón de enlace');
h = rep(h, "var li = el('li'); li.textContent = SRC[i.src].eu + ' · ' + short(i.title, 70) + ' (~' + m + ' min)'; ul.appendChild(li); }",
  "var li = el('li'); li.appendChild(document.createTextNode(SRC[i.src].eu + ' · ' + short(i.title, 70) + ' (~' + m + ' min) ')); li.appendChild(actionBtn(i)); ul.appendChild(li); }", 'plan del simulacro');
h = rep(h, "'En la web, «Empezar» abriría estos bloques uno tras otro con el reloj, sin soluciones hasta entregar, y la nota iría al plan.'", "'Haz los bloques en orden y con el reloj delante: los que se hacen aquí se abren con «Egin aquí» y los de los libros, en su web.'");
h = rep(h, /\n    \$\('b-n1'\)[^\n]*\n    \$\('b-aisa'\)[^\n]*\n    \$\('b-ost'\)[^\n]*/, '', 'cifras de Bidea');
h = rep(h, "fetch('katalogoa.json')", "fetch('lan-mahaia/katalogoa.json')");
h = rep(h, '<script src="testu-librea.js"></script>', '<script src="armairua-testu-librea.js"></script>');

// pantalla de perfil, banco de perfiles y service worker al final
h = h.trimEnd();
if (!h.endsWith('</script>')) throw new Error('final de la página inesperado');
h += '\n\n' + gate[0] + '\n' + hubJs[0] + `<script src="config.js"></script>
<script src="armairua-cloud.js"></script>
<script>if('serviceWorker' in navigator){ window.addEventListener('load', function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); }); }</script>
</body>
</html>
`;

// comprobaciones
const resto = h.match(/claude\.ai\/artifact|koldotz\.github\.io\/euskara-armairua|[Mm]aqueta|b-n1|[#"'-]bidea\b/g);
if (resto) throw new Error('quedan restos de la maqueta: ' + [...new Set(resto)].join(', '));
for (const id of ['g-src', 'g-recs', 'f-list', 'p-box', 's-go', 'gate', 'who']) if (!h.includes(`id="${id}"`)) throw new Error('falta #' + id);
fs.writeFileSync(path.join(REPO, 'lan-mahaia.html'), h);
console.log('escrito lan-mahaia.html', h.length, '· armairua-testu-librea.js', tl.length, '·', imgs.length, 'imágenes');
