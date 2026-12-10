// Jokoa · orokorra (jokoa.html): los 13 juegos con sus tres niveles se abren y se
// contestan bien y mal; la siguiente pregunta sale al momento (sin los 5–6 s de
// espera del Jokoa del A1); lo fallado vuelve; el progreso queda en
// euskara-jokoa-orokorra y la lista de preparación lo enseña; los saios de
// «lo más flojo» y de examen terminan con un resumen por elemento; y en el
// móvil nada se sale de la pantalla. Hizkiak: la letra pasada vuelve al final y
// el tiempo es opcional. Con JK_SHOTS=<carpeta> guarda capturas.
import path from 'path';

const ANSWER = `function(ok){
  var it = JOKOA_UI.G().it, q = function(s){ return document.querySelector(s); }, all = function(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); };
  if (it.mota === 'aukera'){ var k = ok ? it.ok : (it.ok + 1) % it.aukerak.length; q('#q .jk-opt[data-k="' + k + '"]').click(); return it.mota; }
  if (it.mota === 'egia'){ q('#q .jk-opt[data-v="' + ((ok ? it.ok : !it.ok) ? 1 : 0) + '"]').click(); return it.mota; }
  if (it.mota === 'idatzi'){ q('#wr').value = ok ? it.ok[0] : 'xxxxx'; q('#q form.wr').requestSubmit(); return it.mota; }
  if (it.mota === 'lotu'){
    if (!ok){ var a = q('#q .jk-tile[data-l="l"][data-i="0"]'), b = q('#q .jk-tile[data-l="r"][data-i="1"]'); a.click(); b.click(); }
    it.pairs.forEach(function(p, i){ q('#q .jk-tile[data-l="l"][data-i="' + i + '"]').click(); q('#q .jk-tile[data-l="r"][data-i="' + i + '"]').click(); });
    return it.mota;
  }
  if (it.mota === 'ordenatu'){
    var order = it.toks.map(function(w, k){ return k; }); if (!ok){ var t = order[0]; order[0] = order[1]; order[1] = t; }
    order.forEach(function(k){ var w = it.toks[k]; var b = all('#bank .jk-tok').filter(function(x){ return !x.disabled && x.textContent === w; })[0]; b.click(); });
    return it.mota;
  }
  if (it.mota === 'zuhaitza'){
    var leaf = ok ? it.ok.k : (it.ok.k === 'non' ? 'nora' : 'non');
    q('#q .leaf[data-leaf="' + leaf + '"]').click(); if (it.aukeraZ) q('#q [data-z="' + (it.ok.z || 'sg') + '"]').click(); return it.mota;
  }
  if (it.mota === 'adarra'){
    var g = Object.keys(it.taula).filter(function(x){ return (it.taula[x] || '').toLowerCase() === it.ok.f.toLowerCase(); })[0], k2 = g.indexOf('.') >= 0 ? g.split('.')[1] : g, z = g.indexOf('.') >= 0 ? g.split('.')[0] : '';
    if (!ok){ var other = Object.keys(it.taula).filter(function(x){ return (it.taula[x] || '').toLowerCase() !== it.ok.f.toLowerCase() && (x.indexOf('.') < 0 ? '' : x.split('.')[0]) === (it.zFixed == null ? z : it.zFixed); })[0]; if (other){ k2 = other.indexOf('.') >= 0 ? other.split('.')[1] : other; } }
    q('#q .leaf[data-leaf="' + k2 + '"]').click(); if (it.zFixed == null && z) q('#q [data-z="' + z + '"]').click();
    q('#q [data-a="adarra"]').click(); return it.mota;
  }
  if (it.mota === 'hizkiak'){
    var guard = 0;
    while (!JOKOA_UI.G().done && guard++ < 80){ var L = it.letrak[it._i]; q('#hz').value = ok ? L.eu : 'xxxxx'; q('#q form.hz').requestSubmit(); }
    return it.mota;
  }
  if (it.mota === 'puzzlea'){
    var seq = it.chips.slice(); if (!ok){ var t2 = seq[0]; seq[0] = seq[seq.length - 1]; seq[seq.length - 1] = t2; }
    seq.forEach(function(ch){ var el = q('#bank .chip[data-c="' + ch.j + '"]'); var s = el.querySelector('select'); if (s) s.value = ch.ok; el.click(); });
    q('#q [data-a="puzzlea"]').click(); return it.mota;
  }
  return 'ezer';
}`;

export default async function(t){
  const shots = process.env.JK_SHOTS;
  const p = await t.tab({ width:1280, height:900 });
  await p.go(t.base + '/jokoa.html', 300);
  await p.ev(`localStorage.removeItem('euskara-jokoa-orokorra'); localStorage.removeItem('armairua-jokoa-ui'); localStorage.removeItem('euskara-akatsak-v1')`);
  await p.go(t.base + '/jokoa.html', 1500);

  // ── la cuadrícula
  const grid = JSON.parse(await p.ev(`JSON.stringify({ n: document.querySelectorAll('.jc').length, nuevos: document.querySelectorAll('.jc.new').length, lv: document.querySelectorAll('.jc [data-cnt]').length, sin: [...document.querySelectorAll('.jc .n')].filter(x => x.textContent === '…').length, vacios: [...document.querySelectorAll('.jc .n')].filter(x => x.textContent === '—').map(x => x.closest('[data-cnt]').dataset.cnt) })`));
  t.ok(grid.n === 13 && grid.nuevos === 7 && grid.lv === 39, '13 juegos (6 del Jokoa sin los de oído + 7 nuevos, con Lokuzioak y Hizkiak), cada uno con Erraza, Ertaina y Zaila');
  t.ok(grid.sin === 0 && !grid.vacios.length, 'cada nivel dice cuántas preguntas tiene y ninguno está vacío con A1–A2 y todas las fuentes' + (grid.vacios.length ? ' — vacíos: ' + grid.vacios.join(', ') : ''));
  t.ok(await p.ev(`!document.querySelector('.jc').textContent.match(/XP|racha|insignia/i) && !document.body.textContent.match(/\\bXP\\b|🔥|insignias? ganad/i)`), 'sin XP, rachas ni insignias en la página');
  if (shots) await p.shot(path.join(shots, 'jokoak.png'));

  // ── todos los juegos y niveles: bien y mal
  const fails = [], slow = [];
  for (const g of ['lotu', 'osatu', 'zein', 'ordena', 'egia', 'sailkatu', 'denbora', 'ispilua', 'zuhaitza', 'adarra', 'puzzlea', 'lokuzioak', 'hizkiak']) {
    for (const lv of [0, 1, 2]) {
      await p.ev(`location.hash = 'j-${g}-${lv}'`); await p.sleep(120);
      for (const ok of [true, false]) {
        const r = JSON.parse(await p.ev(`(function(){ try { var m = (${ANSWER})(${ok}); var fb = document.getElementById('fb'); return JSON.stringify({ m: m, shown: !fb.hidden, v: (fb.querySelector('.verdict') || {}).className || '', nx: !document.getElementById('nx').hidden }); } catch (e) { return JSON.stringify({ err: String(e) }); } })()`));
        if (r.err || !r.shown || !r.nx || (ok ? !/ok/.test(r.v) : /\bok\b/.test(r.v))) fails.push(`${g}${lv} ${ok ? 'bien' : 'mal'}: ${JSON.stringify(r)}`);
        // la siguiente, al momento
        const ms = await p.ev(`(function(){ var t0 = performance.now(), id = JOKOA_UI.G().it; document.querySelector('#nx [data-a="next"]').click(); var it = JOKOA_UI.G().it; return it && it !== id && !JOKOA_UI.G().done ? performance.now() - t0 : -1; })()`);
        if (ms < 0 || ms > 150) slow.push(`${g}${lv}: ${ms < 0 ? 'no cambia' : Math.round(ms) + ' ms'}`);
      }
      if (shots && lv === 2) { await p.ev(`(${ANSWER})(false)`); await p.sleep(100); await p.shot(path.join(shots, g + '-zaila.png')); await p.ev(`document.querySelector('#nx [data-a="next"]').click()`); }
    }
  }
  t.ok(!fails.length, 'los 39 juegos-nivel se contestan bien y mal y enseñan su corrección' + (fails.length ? ' — ' + fails.slice(0, 3).join(' | ') : ''));
  t.ok(!slow.length, '«Hurrengoa →» pone la siguiente pregunta en menos de 150 ms en todos (en el A1 se esperaban 5–6 s)' + (slow.length ? ' — ' + slow.slice(0, 4).join(', ') : ''));

  // ── pasar sola al acertar, esperar al fallar
  await p.ev(`location.hash = 'j-zein-0'`); await p.sleep(150);
  const id0 = await p.ev(`JOKOA_UI.G().it.id`);
  await p.ev(`(${ANSWER})(true)`); await p.sleep(1500);
  const id1 = await p.ev(`JOKOA_UI.G().it.id + '|' + JOKOA_UI.G().done`);
  t.ok(id1.split('|')[0] !== id0 && id1.split('|')[1] === 'false', 'al acertar pasa sola a la siguiente en poco más de 1 s');
  const idA = await p.ev(`JOKOA_UI.G().it.id`);
  await p.ev(`(${ANSWER})(false)`); await p.sleep(1500);
  t.ok(await p.ev(`JOKOA_UI.G().it.id === ${JSON.stringify(idA)} && JOKOA_UI.G().done`), 'al fallar se queda en la corrección hasta que tocas «Hurrengoa»');
  await p.ev(`document.querySelector('#nx [data-a="next"]').click()`);
  for (let i = 0; i < 3; i++) { await p.ev(`(${ANSWER})(true)`); await p.ev(`document.querySelector('#nx [data-a="next"]').click()`); }
  t.ok(await p.ev(`JOKOA_UI.G().it.id === ${JSON.stringify(idA)} && JOKOA_UI.G().it.berriz === 1`), 'lo fallado vuelve tres preguntas después');
  await p.ev(`document.getElementById('auto').click()`);
  await p.ev(`(${ANSWER})(true)`); await p.sleep(1500);
  t.ok(await p.ev(`JOKOA_UI.G().done && JSON.parse(localStorage.getItem('armairua-jokoa-ui')).auto === false`), 'con «Pasar sola» apagado espera también al acertar, y la preferencia se guarda');
  await p.ev(`document.querySelector('#nx [data-a="next"]').click()`);
  await p.ev(`document.querySelector('[data-a="amaitu"]').click()`); await p.sleep(150);
  t.ok(await p.ev(`/laburpena/.test(document.getElementById('ph').textContent) && document.querySelectorAll('#q .rr').length > 0`), '«Amaitu» enseña el resumen por elemento, sin puntos');

  // ── Lokuzioak: las frases de Claude llevan su aviso; Gurpila es un anillo
  await p.ev(`location.hash = 'j-lokuzioak-1'`); await p.sleep(150);
  let clSeen = false;
  for (let i = 0; i < 25 && !clSeen; i++) {
    clSeen = await p.ev(`(function(){ var it = JOKOA_UI.G().it; return it.info && it.info.cl === 2 && /frase de Claude/.test(document.getElementById('q').textContent); })()`);
    if (!clSeen) { await p.ev(`(${ANSWER})(true)`); await p.ev(`document.querySelector('#nx [data-a="next"]').click()`); }
  }
  t.ok(clSeen, 'Lokuzioak: las frases de Claude se ven con «⚠ frase de Claude»');
  await p.ev(`location.hash = 'j-lokuzioak-0'`); await p.sleep(150);
  t.ok(await p.ev(`document.querySelectorAll('#q .jk-ring .jk-opt').length >= 3 && !!document.querySelector('#q .ring-c')`), 'Lokuzioak · Gurpila: las opciones van en anillo alrededor de la pieza fija');
  await p.ev(`(${ANSWER})(false)`);
  t.ok(await p.ev(`document.querySelectorAll('#fb .why li').length >= 3`), 'Lokuzioak · Gurpila: al fallar dice qué significa cada opción (lo egin = dormir…)');
  if (shots) await p.shot(path.join(shots, 'lokuzioak-gurpila.png'));

  // ── Hizkiak: la pasada vuelve al final; el tiempo, si se quiere
  await p.ev(`location.hash = 'j-hizkiak-0'`); await p.sleep(200);
  const hz = JSON.parse(await p.ev(`(function(){
    var it = JOKOA_UI.G().it, q = function(s){ return document.querySelector(s); }, first = it._i;
    q('#hz').value = ''; q('#q form.hz').requestSubmit();
    var moved = it._i !== first && it._st[first] === 'pasa', guard = 0;
    while (!JOKOA_UI.G().done && it._i !== first && guard++ < 40){ q('#hz').value = it.letrak[it._i].eu; q('#q form.hz').requestSubmit(); }
    var back = it._i === first && !JOKOA_UI.G().done;
    q('#hz').value = it.letrak[first].eu; q('#q form.hz').requestSubmit();
    return JSON.stringify({ moved: moved, back: back, done: JOKOA_UI.G().done, v: (q('#fb .verdict') || {}).className || '', n: document.querySelectorAll('#fb .hz-sum li').length });
  })()`));
  t.ok(hz.moved && hz.back && hz.done && /\bok\b/.test(hz.v) && hz.n >= 20, 'Hizkiak: la letra pasada vuelve al final de la rueda y, con todas bien, sale el resumen letra a letra' + (hz.done ? '' : ' — ' + JSON.stringify(hz)));
  await p.ev(`document.querySelector('#nx [data-a="next"]').click()`); await p.sleep(100);
  if (shots) await p.shot(path.join(shots, 'hizkiak.png'));
  await p.ev(`(function(){ var s = document.getElementById('hzT'); s.value = '180'; s.dispatchEvent(new Event('change', { bubbles:true })); })()`); await p.sleep(1300);
  const clk = await p.ev(`document.getElementById('hzclock').textContent + '|' + JSON.parse(localStorage.getItem('armairua-jokoa-ui')).hzT`);
  t.ok(/^(2:5\d|3:00)\|180$/.test(clk), 'Hizkiak: el tiempo es opcional; con 3 min corre el reloj y la preferencia se guarda (' + clk + ')');
  await p.ev(`(function(){ var s = document.getElementById('hzT'); s.value = '0'; s.dispatchEvent(new Event('change', { bubbles:true })); })()`);
  await p.ev(`document.querySelector('#q [data-a="hz-amaitu"]').click()`); await p.sleep(100);
  t.ok(await p.ev(`JOKOA_UI.G().done && /sin ver/.test(document.getElementById('fb').textContent)`), 'Hizkiak: «Terminar la rueda» corrige lo hecho y marca las letras sin ver');

  // ── progreso guardado y lista de preparación
  const st = JSON.parse(await p.ev(`localStorage.getItem('euskara-jokoa-orokorra')`));
  t.ok(st && Object.keys(st.el).some(k => /^k:/.test(k)) && Object.keys(st.el).some(k => /^t:/.test(k)) && Object.keys(st.el).some(k => /^x:ordena/.test(k)) && Object.keys(st.w).length > 0, 'el progreso queda en euskara-jokoa-orokorra: casos, tiempos, orden de la frase y palabras');
  t.ok(await p.ev(`Object.keys(JSON.parse(localStorage.getItem('euskara-akatsak-v1') || '{"j":{}}').j).length > 0`), 'lo fallado pasa a «Nire akatsak»');
  t.ok(await p.ev(`Object.keys(JSON.parse(localStorage.getItem('euskara-pisuak') || '{"k":{}}').k).length > 0`), 'y sube el peso de esos casos para Lan-mahaia y Sarea mintzatzen');
  await p.ev(`location.hash = 'prestaketa'`); await p.sleep(300);
  const chk = JSON.parse(await p.ev(`JSON.stringify({ fam: document.querySelectorAll('#chk .fams')[0].querySelectorAll('.cf').length, rows: document.querySelectorAll('#chk .cr').length, mid: document.querySelectorAll('#chk .ckst-mid').length, ehz: document.querySelectorAll('#chk .ehz tbody tr').length, txt: document.getElementById('chk').textContent })`));
  t.ok(chk.fam === 5 && chk.rows > 40 && chk.ehz > 10, 'la lista de preparación: 5 familias de casos, verbo, frase, fuentes y la tabla de campos por nivel (' + chk.rows + ' filas)');
  t.ok(chk.mid > 0 && /dominado: al menos 5 intentos/.test(chk.txt), 'lo practicado sale en marcha (◐) y la regla de «dominado» está escrita');
  if (shots) await p.shot(path.join(shots, 'prestaketa.png'));
  await p.ev(`document.querySelector('#chk [data-fokua="k:nora"]').click()`); await p.sleep(200);
  t.ok(await p.ev(`!document.getElementById('play').hidden && JOKOA_UI.G().plan && JOKOA_UI.G().it.tags.indexOf('k:nora') >= 0`), '«Praktikatu» en NORA abre un saio solo con preguntas de NORA');

  // ── saio de examen
  await p.ev(`location.hash = 'jokoak'`); await p.sleep(150);
  await p.ev(`document.querySelector('#jhome [data-plan="azterketa"]').click()`); await p.sleep(200);
  const total = await p.ev(`JOKOA_UI.G().plan.length`);
  for (let i = 0; i < total; i++) { await p.ev(`(${ANSWER})(${i % 3 !== 0})`); await p.ev(`document.querySelector('#nx [data-a="next"]').click()`); }
  t.ok(total >= 15 && await p.ev(`/laburpena/.test(document.getElementById('ph').textContent) && document.querySelectorAll('#q .rr').length > 3`), 'el saio de examen (' + total + ' preguntas de juegos distintos) acaba con el resumen por elemento');
  // ── filtros
  await p.ev(`location.hash = 'jokoak'`); await p.sleep(150);
  await p.ev(`document.querySelector('[data-iturria="mz"]').click()`); await p.sleep(400);
  t.ok(await p.ev(`/dónde se oye/.test(document.querySelector('.jc[data-j="sailkatu"]').textContent) && JSON.parse(localStorage.getItem('armairua-jokoa-ui')).iturria === 'mz'`), 'con Mintzamena, Sailkatu pasa a «¿dónde se oye?» como en el A1, y el filtro se recuerda');
  await p.ev(`document.querySelector('[data-iturria="denak"]').click()`); await p.sleep(200);
  t.ok(!p.errs.length, 'sin errores de JavaScript' + (p.errs.length ? ' — ' + p.errs.slice(0, 2).join(' | ') : ''));
  await p.close();

  // ── móvil: los juegos más anchos no se salen
  const m = await t.tab({ width:320, height:700, mobile:true });
  await m.go(t.base + '/jokoa.html', 1500);
  const over = [];
  for (const h of ['j-zuhaitza-2', 'j-adarra-2', 'j-puzzlea-2', 'j-lotu-1', 'j-zein-2', 'j-ordena-2', 'j-lokuzioak-0', 'j-lokuzioak-2', 'j-hizkiak-2', 'prestaketa']) {
    await m.ev(`location.hash = '${h}'`); await m.sleep(250);
    if (h !== 'prestaketa') { await m.ev(`(${ANSWER})(false)`); await m.sleep(100); }
    const o = await m.ev(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
    if (o > 0) over.push(h + ' +' + o + 'px');
  }
  t.ok(!over.length, 'a 320 px, ni el árbol, ni el puzzle, ni el anillo de Lokuzioak, ni la rueda de Hizkiak, ni la lista se salen de la pantalla' + (over.length ? ' — ' + over.join(', ') : ''));
  {
    await m.ev(`location.hash = 'jokoak'`); await m.sleep(150); await m.ev(`location.hash = 'j-hizkiak-1'`); await m.sleep(250);
    const fit = JSON.parse(await m.ev(`(function(){ var w = document.querySelector('#q .hz-wheel').getBoundingClientRect(), ls = [...document.querySelectorAll('#q .hz-l')].map(function(b){ return b.getBoundingClientRect(); }); return JSON.stringify({ w: w.width, out: ls.filter(function(r){ return r.left < 0 || r.right > document.documentElement.clientWidth; }).length, n: ls.length }); })()`));
    t.ok(fit.n >= 20 && fit.out === 0, 'a 320 px la rueda de Hizkiak cabe entera (' + Math.round(fit.w) + ' px, ' + fit.n + ' letras)');
  }
  if (shots) { await m.ev(`location.hash = 'j-adarra-2'`); await m.sleep(250); await m.shot(path.join(shots, 'movil-adarra.png')); await m.ev(`location.hash = 'j-hizkiak-1'`); await m.sleep(250); await m.shot(path.join(shots, 'movil-hizkiak.png')); await m.ev(`location.hash = 'j-lokuzioak-0'`); await m.sleep(250); await m.shot(path.join(shots, 'movil-gurpila.png')); }
  t.ok(!m.errs.length, 'móvil: sin errores de JavaScript' + (m.errs.length ? ' — ' + m.errs.slice(0, 2).join(' | ') : ''));
  await m.close();
}
