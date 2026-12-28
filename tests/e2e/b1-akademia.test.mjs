// Akademia (b1.html): Irakasle lleva de una sesión a la siguiente, se pasa con
// 10 de 12, los fallos vuelven al repaso, los simulacros puntúan con el baremo
// oficial y el progreso queda guardado.
const KEY = 'euskara-b1-akademia';

/* resuelve el ejercicio en pantalla; con mal = true, lo falla */
const EGIN = `window.__egin = function(mal){
  var c = document.querySelector('#card'), nx = document.querySelector('#nx');
  if (!c || !c.querySelector('.q')) return 'fin';
  var q = c.querySelector('.q').textContent.replace(/\\u00a0/g, '___'), it = null;
  B1_IKASGAIAK.forEach(function(l){ l.it.forEach(function(x){
    if (x[1] !== q) return;
    if (x[0] === 'a') { var o = [].map.call(c.querySelectorAll('.opts .opt'), function(b){ return b.textContent; }); if (!o.length || o.slice().sort().join() !== x[2].slice().sort().join()) return; }
    if ((x[0] === 'h') !== !!c.querySelector('#in')) return;
    it = x; }); });
  if (!it) return 'desconocido: ' + q;
  if (it[0] === 'a') { [].slice.call(c.querySelectorAll('.opt')).filter(function(b){ return b.textContent === it[2][mal ? 1 : 0]; })[0].click(); }
  if (it[0] === 'h') { c.querySelector('#in').value = mal ? 'xxx' : it[2].split('|')[0]; c.querySelector('form').requestSubmit(); }
  if (it[0] === 'o') { var ws = it[2].split('|')[0].split(' '); if (mal) ws.reverse(); ws.forEach(function(w){ [].slice.call(c.querySelectorAll('.in .opt')).filter(function(b){ return b.textContent === w.replace(/,$/, ''); })[0].click(); }); c.querySelector('#chk').click(); }
  nx = document.querySelector('#nx'); var good = !!c.querySelector('.fb .g'); if (nx && !nx.hidden) nx.click(); return good ? 'ondo' : 'gaizki';
};`;

export default async function(t){
  const p = await t.tab({ width: 1100, height: 900 });
  const go = async h => { await p.ev(`location.hash = '${h}'`); await p.sleep(150); };
  const J = async e => JSON.parse(await p.ev(`JSON.stringify(${e})`));
  await p.go(t.base + '/b1.html', 1500);
  await p.ev(EGIN);

  t.ok(await p.ev(`document.querySelectorAll('.fly a').length`) === 44, 'hay 44 sesiones');
  t.ok(/prueba de nivel/i.test(await p.ev(`document.querySelector('#app').textContent`)), 'la primera vez ofrece la prueba de nivel');

  // lección con 3 fallos: no pasa (9 de 12) y los fallos quedan para mañana
  await go('froga-g01');
  let r = await J(`(function(){ var o = [], n = 0, x; while ((x = __egin(n < 3)) !== 'fin' && n < 40) { o.push(x); n++; } return o; })()`);
  t.ok(r.length === 15 && r.slice(0, 3).every(x => x === 'gaizki') && r.slice(3).every(x => x === 'ondo'), 'los tres fallados se repiten al final (' + r.length + ' respuestas)');
  let s = await J(`JSON.parse(localStorage.getItem('${KEY}'))`);
  t.ok(s.g.g01.b === 9 && !s.g.g01.ok, 'con 9 de 12 no se pasa');
  t.ok(Object.keys(s.srs).length === 3, 'los tres fallos entran en el repaso');

  // segunda vez, todo bien: pasa
  await go('ikasgaia-g01'); await go('froga-g01');
  r = await J(`(function(){ var o = [], n = 0, x; while ((x = __egin(false)) !== 'fin' && n < 40) { o.push(x); n++; } return o; })()`);
  s = await J(`JSON.parse(localStorage.getItem('${KEY}'))`);
  t.ok(r.length === 12 && s.g.g01.ok === 1 && s.g.g01.b === 12, 'con 12 de 12 la lección queda hecha');

  // todas las lecciones se pueden resolver con sus propias soluciones
  const mal = [];
  for (let i = 2; i <= 32; i++) {
    const id = 'g' + String(i).padStart(2, '0'); await p.ev(`location.hash = 'froga-${id}'`); await p.sleep(40);
    const o = await J(`(function(){ var o = [], n = 0, x; while ((x = __egin(false)) !== 'fin' && n < 40) { o.push(x); n++; } return o; })()`);
    if (o.length !== 12 || o.some(x => x !== 'ondo')) mal.push(id + ': ' + o.filter(x => x !== 'ondo').join(','));
  }
  t.ok(!mal.length, 'las 32 lecciones se completan con sus soluciones' + (mal.length ? ' — ' + mal.slice(0, 3).join(' | ') : ''));

  // repaso: adelantar los fallos a hoy y acertarlos los aleja 3 días
  await p.ev(`(function(){ var s = JSON.parse(localStorage.getItem('${KEY}')); s = Object.assign(s, { srs: { 'g05:0': { b: 0, d: '2020-01-01' } } }); localStorage.setItem('${KEY}', JSON.stringify(s)); })()`);
  await p.go(t.base + '/b1.html?r=1#errepasoa', 1200); await p.ev(EGIN);
  t.ok(await p.ev(`__egin(false)`) === 'ondo', 'el repaso saca el fallo pendiente');
  s = await J(`JSON.parse(localStorage.getItem('${KEY}'))`);
  t.ok(s.srs['g05:0'].b === 1 && s.srs['g05:0'].d > '2020-01-01', 'acertado, vuelve más tarde');

  // sesión 1: falta la tabla y la pieza de examen; al hacerlas, Irakasle pasa a la 2
  await go('taula-g01');
  await p.ev(`[].forEach.call(document.querySelectorAll('td input'), function(x){ x.value = x.dataset.r; }); document.querySelector('#ok').click()`);
  await go('ariketa-a2-lot1');
  await p.ev(`(function(){ var a = B1_AZTERKETA.ariketak.filter(function(x){ return x.id === 'a2-lot1'; })[0]; [].forEach.call(document.querySelectorAll('select[data-i]'), function(e){ e.value = a.q[e.dataset.i][1]; }); document.querySelector('#ok').click(); })()`);
  s = await J(`JSON.parse(localStorage.getItem('${KEY}'))`);
  t.ok(s.a['a2-lot1'].p === 100, 'la pieza de examen se corrige y se guarda');
  t.ok(await p.ev(`B1_AKADEMIA.unekoa()`) === 1, 'Irakasle pasa a la sesión 2');

  // simulacro B1: lectura toda bien = 20 puntos, con el peso de cada ejercicio
  await go('zatia-B1-1-irk');
  await p.ev(`(function(){ var A = {}; B1_AZTERKETA.ariketak.forEach(function(a){ A[a.id] = a; }); [].forEach.call(document.querySelectorAll('select[data-i]'), function(e){ e.value = A['sb1-i1'].op[e.dataset.i][0]; }); [].forEach.call(document.querySelectorAll('fieldset input[value="0"]'), function(e){ e.checked = true; }); document.querySelector('#ok').click(); })()`);
  s = await J(`JSON.parse(localStorage.getItem('${KEY}'))`);
  t.ok(s.sim['B1-1'].irk === 20, 'la lectura perfecta da 20 puntos');

  // baremo: se escribe la nota y se pide el veredicto
  const epaia = async (k, o) => { await p.ev(`(function(){ var s = JSON.parse(localStorage.getItem('${KEY}')); s.sim['${k}'] = ${JSON.stringify(o)}; localStorage.setItem('${KEY}', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', { key: '${KEY}' })); })()`); return J(`B1_AKADEMIA.epaia('${k}')`); };
  t.ok((await epaia('A2-1', { irk: 13, ent: 13, idz: 13, min: 13 })).ok, 'A2: 52 de 80 con todas por encima de 10, apto');
  t.ok(!(await epaia('A2-1', { irk: 20, ent: 20, idz: 9, min: 20 })).ok, 'A2: con un 9 en una parte, no apto');
  t.ok(!(await epaia('A2-1', { irk: 12, ent: 13, idz: 13, min: 13 })).ok, 'A2: 51 de 80, no apto');
  t.ok((await epaia('B1-1', { irk: 10, ent: 10, idz: 15, min: 15 })).ok, 'B1: los mínimos justos, apto');
  t.ok((await epaia('B1-1', { irk: 10, ent: 10, idz: 14, min: 17 })).ok, 'B1: 14 en la escrita con 17 en la oral, apto');
  t.ok(!(await epaia('B1-1', { irk: 10, ent: 10, idz: 14, min: 16 })).ok, 'B1: 14 en la escrita con 16 en la oral, no apto');

  // redacción: cuenta palabras, guarda el borrador y avisa del error de «ari dut»
  await go('ariketa-b1-ida1');
  await p.ev(`(function(){ var x = document.querySelector('textarea'); x.value = 'Kaixo Ane, liburu bat irakurtzen ari dut eta oso ona da, zinez.'; x.dispatchEvent(new Event('input')); })()`);
  await p.sleep(800);
  t.ok(/^12 palabras/.test(await p.ev(`document.querySelector('.cnt').textContent`)), 'cuenta las palabras');
  t.ok(/ari dut/.test(await p.ev(`localStorage.getItem('${KEY}')`)), 'el borrador se guarda solo');
  await p.ev(`document.querySelector('#ok').click()`);
  t.ok(/ari va con/.test(await p.ev(`document.querySelector('.post').textContent`)), 'avisa de «ari dut»');

  t.ok(!p.errs.length, 'sin errores de JavaScript' + (p.errs.length ? ' — ' + p.errs.slice(0, 2).join(' | ') : ''));
  await p.close();
}
