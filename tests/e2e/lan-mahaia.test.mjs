// Lan-mahaia (lan-mahaia.html): el catálogo carga con sus fuentes, los filtros
// funcionan, cada ejercicio de Aisa que se hace en la página sale bien con sus
// soluciones (y uno mal sale mal), las imágenes de Aisa cargan, «Idatzi zeuk»
// corrige con el analizador y lo hecho se guarda en las claves que viajan con
// el perfil (euskara-lanmahaia-eginak y, los pesos, euskara-pisuak).
import fs from 'fs';
import path from 'path';

/* abre un ejercicio de Aisa desde el catálogo, buscándolo por su enunciado */
const OPEN = `async function(q, play){
  var w = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };
  location.hash = 'ariketak'; await w(20);
  var s = document.getElementById('f-src'); s.value = 'aisa'; s.dispatchEvent(new Event('change'));
  var pl = document.getElementById('f-play'); pl.checked = !!play; pl.dispatchEvent(new Event('change'));
  var f = document.getElementById('f-q'); f.value = q; f.dispatchEvent(new Event('input'));
  var b = document.querySelector('#f-list .row-it .btn.primary'); if (!b) return false;
  b.click(); await w(20); return true;
}`;
const SET = `function(id, v){ var e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles:true })); }`;

export default async function(t){
  const K = JSON.parse(fs.readFileSync(path.join(t.root, 'lan-mahaia', 'katalogoa.json'), 'utf8')).items;
  const A = K.filter(i => i.src === 'aisa' && i.play);
  const p = await t.tab({ width:1280, height:900 });
  await p.go(t.base + '/lan-mahaia.html', 300);
  await p.ev(`localStorage.removeItem('euskara-lanmahaia-eginak'); localStorage.removeItem('euskara-lanmahaia-pisuak'); localStorage.removeItem('euskara-pisuak')`);
  await p.go(t.base + '/lan-mahaia.html', 2500);
  await p.ev(`window.__open = ${OPEN}; window.__set = ${SET}`);

  // portada: las fuentes con sus cifras y unas recomendaciones aunque no haya fallos todavía
  const src = await p.ev(`document.querySelectorAll('#g-src .src').length`);
  t.ok(src === 8, 'Gaur muestra las 8 fuentes del catálogo (' + src + ')');
  t.ok(await p.ev(`document.querySelectorAll('#g-recs .rec').length >= 3`), 'Hoy te toca propone ejercicios aunque no haya fallos guardados');
  t.ok(await p.ev(`!document.querySelector('nav.tabs a[href="#bidea"]') && !document.getElementById('v-bidea')`), 'sin la vista de propuesta de la maqueta');

  // catálogo y filtros
  await p.ev(`location.hash = 'ariketak'`); await p.sleep(200);
  t.ok(new RegExp(K.length.toLocaleString('es').replace('.', '\\.')).test(await p.ev(`document.getElementById('f-count').textContent`)), 'el catálogo cuenta las ' + K.length + ' entradas');
  await p.ev(`__open('', true)`);
  const n = await p.ev(`document.getElementById('f-count').textContent`);
  t.ok(new RegExp('\\b' + A.length + '\\b').test(n), 'filtro Aisa + «solo los que se hacen aquí» → ' + A.length + ' (' + n + ')');
  t.ok(!K.some(i => /entzumena/.test(i.sk.join()) || i.au), 'el catálogo no tiene ejercicios de audio ni vídeo');
  t.ok(!K.some(i => i.link && /koldotz\.github\.io\/euskara-armairua/.test(i.link)), 'los enlaces al propio sitio son relativos');

  // cada ejercicio de Aisa con sus soluciones
  const fails = [];
  for (const it of A) {
    if (!await p.ev(`__open(${JSON.stringify(it.title)}, true)`)) { fails.push(it.id + ' no aparece'); continue; }
    if (it.m === 'idatzi') {
      const r = await p.ev(`(async function(){ var ta = document.querySelector('#p-box textarea'); if (!ta) return 'sin textarea'; ta.value = ${JSON.stringify(it.model || 'Gaur etxean nago.')}; document.querySelector('#p-box .go-free').click(); await new Promise(function(r){ setTimeout(r, 120); }); return document.querySelectorAll('#p-box .kz').length; })()`);
      if (!(r > 0)) fails.push(it.id + ' idatzi: ' + r);
      continue;
    }
    let fill;
    if (it.m === 'elk') fill = `var me = [].map.call(document.querySelectorAll('#p-box .dl .ln'), function(l){ return !!l.querySelector('input'); }), k = 0, D = ${JSON.stringify(it.dial.map(d => d[1]))};
      D.forEach(function(x, j){ if (me[j]){ __set('d-' + j, x); k++; } }); window.__k = k;`;
    else fill = `var S = ${JSON.stringify(it.sol.map(String))}; S.forEach(function(x, j){ __set('p-' + j, x); }); window.__k = S.length;`;
    const r = await p.ev(`(async function(){ ${fill} document.querySelector('#p-box .go').click(); await new Promise(function(r){ setTimeout(r, 30); }); var res = document.querySelector('#p-box .res'); return res ? res.textContent : 'sin resultado'; })()`);
    const k = await p.ev(`window.__k`);
    if (!String(r).startsWith(k + ' de ' + k)) fails.push(it.id + ' ' + r);
  }
  t.ok(!fails.length, 'los ' + A.length + ' ejercicios de Aisa salen bien con sus soluciones' + (fails.length ? ' — ' + fails.slice(0, 4).join(' | ') : ''));

  // uno mal: el modelo de Omar con respuestas equivocadas
  await p.ev(`__open('Omarren ereduaren', false)`);
  const neg = await p.ev(`(async function(){ __set('p-0', 'Senegalgoa'); __set('p-1', 'Irurtzunan'); __set('p-2', 'Venezuelako'); document.querySelector('#p-box .go').click(); await new Promise(function(r){ setTimeout(r, 30); }); return document.querySelector('#p-box .res').textContent; })()`);
  t.ok(/^\d+ de \d+/.test(neg) && !/^(\d+) de \1/.test(neg), 'con fallos no sale todo bien (' + neg.slice(0, 40) + ')');

  // lo hecho se guarda en las claves del perfil
  const done = await p.ev(`Object.keys(JSON.parse(localStorage.getItem('euskara-lanmahaia-eginak') || '{}')).length`);
  t.ok(done >= A.length - 5, 'lo hecho queda en euskara-lanmahaia-eginak (' + done + ')');
  t.ok(await p.ev(`Object.keys((JSON.parse(localStorage.getItem('euskara-pisuak') || '{}').g) || {}).length > 0`), 'los fallos suben sus temas en euskara-pisuak, la cuenta compartida con Sarea mintzatzen');

  // las imágenes recortadas de Aisa cargan
  const conImg = K.filter(i => i.img && i.play);
  const badImg = [];
  for (const it of conImg) {
    await p.ev(`__open(${JSON.stringify(it.title)}, true)`);
    const r = await p.ev(`(async function(){ var im = [].slice.call(document.querySelectorAll('#p-box .figs img')); for (var i = 0; i < 50 && !im.every(function(x){ return x.complete; }); i++) await new Promise(function(r){ setTimeout(r, 60); }); return im.length + ':' + im.filter(function(x){ return x.naturalWidth > 0; }).length; })()`);
    const [a, b] = String(r).split(':').map(Number);
    if (!a || a !== b || a !== it.img.length) badImg.push(it.id + ' ' + r);
  }
  t.ok(!badImg.length, 'las imágenes de los ' + conImg.length + ' ejercicios con recorte cargan' + (badImg.length ? ' — ' + badImg.slice(0, 4).join(' | ') : ''));

  // simulacro: monta un plan con botones
  await p.ev(`location.hash = 'simulakroa'`); await p.sleep(150);
  await p.ev(`document.getElementById('s-go').click()`); await p.sleep(100);
  t.ok(await p.ev(`document.querySelectorAll('#s-plan .blk li').length > 3 && document.querySelectorAll('#s-plan .blk li .btn').length > 3`), 'el simulacro monta bloques con un botón por ejercicio');

  t.ok(!p.errs.length, 'sin errores de JavaScript' + (p.errs.length ? ' — ' + p.errs.slice(0, 2).join(' | ') : ''));
  await p.close();
}
