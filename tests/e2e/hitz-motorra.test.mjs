// Hitz-motorra (hitz-motorra.html): el mapa agrupa los verbos por auxiliar, la
// ficha enseña las formas, «+ todas» y la bandeja crean un grupo con sus tablas,
// la ruta marca palabras y suma experiencia, y todo queda en euskara-hitz-motorra
// (que viaja con el perfil) tras recargar. Con HM_SHOTS=<carpeta> guarda capturas.
import path from 'path';

export default async function(t){
  const shots = process.env.HM_SHOTS;
  const p = await t.tab({ width:1280, height:900 });
  await p.go(t.base + '/hitz-motorra.html', 300);
  await p.ev(`localStorage.removeItem('euskara-hitz-motorra')`);
  await p.go(t.base + '/hitz-motorra.html', 2500);

  // mapa: verbos por auxiliar
  const heads = await p.ev(`[...document.querySelectorAll('#main .cl h3')].map(h => h.textContent).join('|')`);
  t.ok(/^NORIntransitivos\|NOR-NORKTransitivos\|NOR-NORICon dativo\|NOR-NORI-NORKDitransitivos/.test(heads), 'los verbos salen agrupados por auxiliar: intransitivos, transitivos, NOR-NORI, NOR-NORI-NORK (' + heads.slice(0, 80) + ')');
  t.ok(await p.ev(`document.querySelectorAll('#kats .kat').length === 12`), 'las 12 categorías en la columna lateral');
  if (shots) await p.shot(path.join(shots, 'mapa.png'));

  // filtro de frases encima de la agrupación
  const fr0 = JSON.parse(await p.ev(`JSON.stringify({ seg: !!document.getElementById('frseg'), n: document.querySelectorAll('#main .w').length })`));
  await p.ev(`document.querySelector('[data-fr="bai"]').click()`); await p.sleep(150);
  const frB = JSON.parse(await p.ev(`JSON.stringify({ n: document.querySelectorAll('#main .w').length, all: [...document.querySelectorAll('#main .w')].every(b => b.classList.contains('hx')), heads: [...document.querySelectorAll('#main .cl h3')].map(h => h.textContent).join('|'), faz: document.querySelector('[data-faz][aria-pressed="true"]').dataset.faz })`));
  t.ok(fr0.seg && frB.n > 0 && frB.n < fr0.n && frB.all, '«Con frases» deja solo los verbos que tienen frases (' + frB.n + ' de ' + fr0.n + ')');
  t.ok(/^NORIntransitivos/.test(frB.heads) && frB.faz === 'aux', 'y respeta la agrupación elegida (por auxiliar)');
  await p.ev(`document.querySelector('[data-faz="mota"]').click()`); await p.sleep(150);
  const frM = JSON.parse(await p.ev(`JSON.stringify({ fr: document.querySelector('[data-fr][aria-pressed="true"]').dataset.fr, all: [...document.querySelectorAll('#main .w')].every(b => b.classList.contains('hx')) })`));
  t.ok(frM.fr === 'bai' && frM.all, 'al cambiar a «Tipo de verbo» el filtro sigue puesto');
  if (shots) await p.shot(path.join(shots, 'filtro-frases.png'));
  await p.ev(`document.querySelector('[data-fr="ez"]').click()`); await p.sleep(150);
  t.ok(await p.ev(`[...document.querySelectorAll('#main .w')].every(b => !b.classList.contains('hx'))`), '«Sin frases» deja los que no tienen');
  await p.ev(`document.querySelector('[data-fr="denak"]').click()`); await p.ev(`document.querySelector('[data-faz="aux"]').click()`); await p.sleep(150);

  // ficha con formas
  await p.ev(`[...document.querySelectorAll('#main .w')].find(b => b.textContent === 'etorri').click()`); await p.sleep(150);
  t.ok(await p.ev(`!document.getElementById('drawer').hidden && /etorri naiz/.test(document.getElementById('drawer').textContent)`), 'la ficha de etorri enseña «etorri naiz» con su auxiliar');
  t.ok(await p.ev(`/nator/.test(document.getElementById('drawer').textContent)`), 'y su tabla sintética (nator…)');
  if (shots) await p.shot(path.join(shots, 'ficha-verbo.png'));
  // frases de los documentos bajo la ficha, analizadas con el motor
  await p.sleep(400);
  const ex = JSON.parse(await p.ev(`JSON.stringify({ n: document.querySelectorAll('#exs .ex').length, pz: document.querySelectorAll('#exs .ex .pz').length, aux: document.querySelectorAll('#exs .ex .pz.k-aux .mirror i').length, gram: [...document.querySelectorAll('#exs .ex-g')].every(u => /Tiempo/.test(u.textContent)), ts: [...document.querySelectorAll('#exs .ext')].map(s => s.id).join(','), cnt: document.querySelectorAll('#drawer td.cnt a').length })`));
  t.ok(ex.n > 0 && ex.pz > ex.n * 2, 'etorri: frases de los documentos con sus piezas (' + ex.n + ' frases, ' + ex.pz + ' piezas, tiempos ' + ex.ts + ')');
  t.ok(ex.aux > 0 && ex.gram, 'cada frase explica el tiempo y el auxiliar se lee como espejo de sus argumentos');
  t.ok(ex.cnt > 0, 'la tabla de tiempos dice cuántas frases hay de cada tiempo');
  t.ok(await p.ev(`[...document.querySelectorAll('#exs .ex')].every(c => { const e = c.querySelector('.ex-es'); return e && e.textContent.trim() && e.previousElementSibling.classList.contains('pcs') && !e.querySelector('.pz'); })`), 'cada frase lleva debajo su traducción al castellano, sola y sin piezas');
  await p.ev(`document.querySelector('#drawer td.cnt a').click()`); await p.sleep(400);
  if (shots) { await p.ev(`document.querySelector('#exs').scrollIntoView()`); await p.sleep(300); await p.shot(path.join(shots, 'ficha-frases.png')); }
  await p.ev(`document.querySelector('.kat[data-c="iz"]').click()`); await p.sleep(150);
  await p.ev(`[...document.querySelectorAll('#main .w')].find(b => b.textContent === 'etxe').click()`); await p.sleep(150);
  t.ok(await p.ev(`/etxetik/.test(document.getElementById('drawer').textContent) && /etxeetan/.test(document.getElementById('drawer').textContent)`), 'la ficha de etxe enseña su declinación (etxetik, etxeetan)');
  await p.ev(`document.getElementById('dx').click()`);

  // grupo: «+ todas» en un bloque y guardar
  await p.ev(`document.querySelector('.kat[data-c="ad"]').click()`); await p.sleep(150);
  await p.ev(`document.querySelectorAll('#main .addall')[3].click()`); await p.sleep(150);
  t.ok(await p.ev(`!document.getElementById('tray').hidden && /19 seleccionadas/.test(document.getElementById('tray').textContent)`), '«+ todas» en NOR-NORI-NORK llena la bandeja con sus 19 verbos');
  await p.ev(`document.getElementById('tname').value = 'Ditransitivos'; document.getElementById('tsave').click()`); await p.sleep(250);
  t.ok(await p.ev(`location.hash === '#taldeak' && /Ditransitivos/.test(document.querySelector('.glist').textContent) && /emango/.test(document.getElementById('gdet').textContent)`), 'el grupo guardado abre su tabla de formas (eman → emango)');
  if (shots) await p.shot(path.join(shots, 'taldeak.png'));

  // ruta: marcar palabras del día 1
  await p.ev(`location.hash = 'bidea'`); await p.sleep(300);
  t.ok(await p.ev(`document.querySelectorAll('#days .day').length === 30`), 'la ruta tiene 30 días');
  await p.ev(`document.querySelectorAll('#dayp .card .ok')[0].click()`); await p.sleep(150);
  await p.ev(`document.querySelectorAll('#dayp .card .ok')[1].click()`); await p.sleep(150);
  t.ok(await p.ev(`/^20$/.test(document.querySelector('.bfig b').textContent)`), 'dos palabras sabidas = 20 puntos de experiencia');
  if (shots) await p.shot(path.join(shots, 'bidea.png'));

  // persistencia
  await p.go(t.base + '/hitz-motorra.html#bidea', 2500);
  const st = JSON.parse(await p.ev(`localStorage.getItem('euskara-hitz-motorra')`));
  t.ok(Object.keys(st.taldeak).length === 1 && Object.keys(st.ikasi).length === 2 && st.bidea.egunak === 30, 'grupo, progreso y ruta quedan guardados en euskara-hitz-motorra');
  t.ok(await p.ev(`document.querySelectorAll('#dayp .card.done').length === 2`), 'tras recargar, las dos palabras siguen marcadas');
  t.ok(!p.errs.length, 'sin errores de JavaScript' + (p.errs.length ? ' — ' + p.errs.slice(0, 2).join(' | ') : ''));
  await p.close();

  // móvil
  const m = await t.tab({ width:390, height:844, mobile:true });
  await m.go(t.base + '/hitz-motorra.html', 2500);
  await m.ev(`document.querySelector('.kat[data-c="iz"]').click()`); await m.sleep(200);
  await m.ev(`[...document.querySelectorAll('#main .w')].find(b => b.textContent === 'etxe').click()`); await m.sleep(200);
  t.ok(await m.ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`), 'móvil: sin desbordamiento con la ficha abierta');
  if (shots) await m.shot(path.join(shots, 'movil.png'));
  await m.ev(`document.querySelector('.kat[data-c="ad"]').click()`); await m.sleep(200);
  await m.ev(`[...document.querySelectorAll('#main .w')].find(b => b.textContent === 'etorri').click()`); await m.sleep(600);
  t.ok(await m.ev(`document.querySelectorAll('#exs .ex').length > 0 && document.documentElement.scrollWidth <= document.documentElement.clientWidth`), 'móvil: la ficha de etorri con sus frases no desborda');
  if (shots) { await m.ev(`document.querySelector('#exs').scrollIntoView()`); await m.sleep(300); await m.shot(path.join(shots, 'movil-frases.png')); }
  t.ok(!m.errs.length, 'móvil: sin errores de JavaScript');
  await m.close();
}
