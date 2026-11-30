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

  // ficha con formas
  await p.ev(`[...document.querySelectorAll('#main .w')].find(b => b.textContent === 'etorri').click()`); await p.sleep(150);
  t.ok(await p.ev(`!document.getElementById('drawer').hidden && /etorri naiz/.test(document.getElementById('drawer').textContent)`), 'la ficha de etorri enseña «etorri naiz» con su auxiliar');
  t.ok(await p.ev(`/nator/.test(document.getElementById('drawer').textContent)`), 'y su tabla sintética (nator…)');
  if (shots) await p.shot(path.join(shots, 'ficha-verbo.png'));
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
  t.ok(!m.errs.length, 'móvil: sin errores de JavaScript');
  await m.close();
}
