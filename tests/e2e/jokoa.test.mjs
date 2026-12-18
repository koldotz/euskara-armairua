// Jokoa · orokorra (jokoa.html): los 19 juegos con sus tres niveles se abren y se
// contestan bien y mal; la siguiente pregunta sale al momento (sin los 5–6 s de
// espera del Jokoa del A1); lo fallado vuelve; el progreso queda en
// euskara-jokoa-orokorra y la lista de preparación lo enseña; los saios de
// «lo más flojo» y de examen terminan con un resumen por elemento; y en el
// móvil nada se sale de la pantalla. Hizkiak: la letra pasada vuelve al final y
// el tiempo es opcional. Ordu Asmatu: el reloj, la hora digital y lo que falta al
// escribir (la parte del día). Hitz bikiak, Alderantziz y Bikoteak: la pareja con
// la definición del EEH (o el aviso ⚠ de Claude), el signo = / ↔ al acertar y las
// dos palabras de más. El dado de la cabecera: rueda 5 s entre los iconos de los 19
// juegos y abre el que sale. Con JK_SHOTS=<carpeta> guarda capturas.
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
    // la casilla exacta primero: una forma puede estar en dos (jantziak = NORK singular y NOR plural) y con el número fijo valdría solo la suya
    var exact = (it.ok.z ? it.ok.z + '.' : '') + it.ok.k, same = function(x){ return (it.taula[x] || '').toLowerCase() === it.ok.f.toLowerCase(); };
    var g = same(exact) ? exact : Object.keys(it.taula).filter(same)[0], k2 = g.indexOf('.') >= 0 ? g.split('.')[1] : g, z = g.indexOf('.') >= 0 ? g.split('.')[0] : '';
    if (!ok){ var other = Object.keys(it.taula).filter(function(x){ return (it.taula[x] || '').toLowerCase() !== it.ok.f.toLowerCase() && (x.indexOf('.') < 0 ? '' : x.split('.')[0]) === (it.zFixed == null ? z : it.zFixed); })[0]; if (other){ k2 = other.indexOf('.') >= 0 ? other.split('.')[1] : other; } }
    q('#q .leaf[data-leaf="' + k2 + '"]').click(); if (it.zFixed == null && z) q('#q [data-z="' + z + '"]').click();
    q('#q [data-a="adarra"]').click(); return it.mota;
  }
  if (it.mota === 'hizkiak'){
    var guard = 0;
    while (!JOKOA_UI.G().done && guard++ < 80){
      var L = it.letrak[it._i];
      if (it.aukerak){ var kk = L.aukerak.indexOf(L.eu); q('#q [data-hzo="' + (ok ? kk : (kk + 1) % L.aukerak.length) + '"]').click(); }
      else { q('#hz').value = ok ? L.eu : 'xxxxx'; q('#q form.hz').requestSubmit(); }
    }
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
  t.ok(grid.n === 19 && grid.nuevos === 13 && grid.lv === 57, '19 juegos (6 del Jokoa sin los de oído + 13 nuevos, con Lokuzioak, Hizkiak, Hizki-aukerak, Azalpenak, Ordu Asmatu, Hitz bikiak, Alderantziz y Bikoteak), cada uno con Erraza, Ertaina y Zaila');
  t.ok(grid.sin === 0 && !grid.vacios.length, 'cada nivel dice cuántas preguntas tiene y ninguno está vacío con A1–A2 y todas las fuentes' + (grid.vacios.length ? ' — vacíos: ' + grid.vacios.join(', ') : ''));
  t.ok(await p.ev(`!document.querySelector('.jc').textContent.match(/XP|racha|insignia/i) && !document.body.textContent.match(/\\bXP\\b|🔥|insignias? ganad/i)`), 'sin XP, rachas ni insignias en la página');
  if (shots) await p.shot(path.join(shots, 'jokoak.png'));

  // ── el dado de la cabecera
  let dd = null;
  for (let i = 0; i < 50 && !(dd && dd.ready); i++) { dd = JSON.parse(await p.ev(`JSON.stringify(JOKOA_UI.dado())`)); if (!dd.ready) await p.sleep(200); }
  const ddv = JSON.parse(await p.ev(`(function(){ var E = JOKOA_UI.E(), b = document.getElementById('dado'), r = b.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), f = el && el.closest('.dado-f');
    return JSON.stringify({ ids: E.JOKOAK.map(function(j){ return j.id; }), ic: f ? f.textContent : null, want: E.BYID[JOKOA_UI.dado().g].ic, eu: E.BYID[JOKOA_UI.dado().g].eu, sides: [].slice.call(document.querySelectorAll('.dado-f')).filter(function(x){ return x !== f && x.textContent; }).length,
      cap: document.getElementById('dadoC').textContent, lbl: b.getAttribute('aria-label'), lead: document.querySelectorAll('.wrap > header p.lead').length, htxt: (function(){ var h = document.querySelector('.wrap > header').cloneNode(true); h.querySelector('#dado').remove(); return h.textContent.replace(/\\s+/g, ' ').trim(); })(),
      a1: !!document.querySelector('footer a[href="a1.html#jokoa"]') }); })()`));
  t.ok(dd.ready && dd.ms >= 4900 && dd.ms <= 6500 && dd.ikusiak.length === ddv.ids.length && new Set(dd.ikusiak).size === ddv.ids.length && dd.ikusiak[dd.ikusiak.length - 1] === dd.g,
    'el dado rueda ' + (dd.ms / 1000).toFixed(1) + ' s y por delante pasan los ' + ddv.ids.length + ' iconos de los juegos, una vez cada uno; el último es el que sale (' + dd.g + ')');
  t.ok(ddv.ic === ddv.want && !ddv.sides && ddv.cap === ddv.eu && ddv.lbl.indexOf(ddv.eu) >= 0, 'al pararse, la cara de delante (la que se toca) es la del juego que ha salido, ' + ddv.want + ' ' + ddv.eu + ', con su nombre al lado; los lados, en blanco');
  t.ok(!ddv.lead && ddv.htxt === 'Tresnak · jokoak Jokoa · orokorra ' + ddv.eu && ddv.a1, 'la cabecera ya no tiene la descripción: solo el título y el dado; el enlace a A1 · Jokoa pasa al pie');
  if (shots) await p.shot(path.join(shots, 'dadoa.png'));
  await p.ev(`document.getElementById('dado').click()`); await p.sleep(250);
  const ddh = JSON.parse(await p.ev(`JSON.stringify({ h: location.hash, play: !document.getElementById('play').hidden, g: JOKOA_UI.G() && JOKOA_UI.G().g })`));
  t.ok(new RegExp('^#j-' + dd.g + '-[012]$').test(ddh.h) && ddh.play && ddh.g === dd.g, 'al tocar el dado se abre ese juego (' + ddh.h + ')');
  await p.ev(`location.hash = 'jokoak'`); await p.sleep(250);
  const dd2 = JSON.parse(await p.ev(`JSON.stringify(JOKOA_UI.dado())`));
  await p.ev(`document.getElementById('dado').click()`); await p.sleep(100);
  t.ok(!dd2.ready && dd2.g !== dd.g && /^#?jokoak$/.test(await p.ev(`location.hash`)), 'al volver de la partida el dado rueda otra vez (y no repite el juego), y mientras rueda tocarlo no hace nada');

  // ── todos los juegos y niveles: bien y mal
  const fails = [], slow = [];
  const JK = ['lotu', 'osatu', 'zein', 'ordena', 'egia', 'sailkatu', 'denbora', 'ispilua', 'zuhaitza', 'adarra', 'puzzlea', 'lokuzioak', 'hizkiak', 'hizkiaukerak', 'azalpenak', 'orduak', 'sinonimoak', 'antonimoak', 'bikoteak'];
  for (const g of JK) {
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
  t.ok(!fails.length, 'los ' + JK.length * 3 + ' juegos-nivel se contestan bien y mal y enseñan su corrección' + (fails.length ? ' — ' + fails.slice(0, 3).join(' | ') : ''));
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

  // ── Ordu Asmatu: el reloj de agujas, la frase con su hueco y la hora digital con la parte del día
  await p.ev(`location.hash = 'j-orduak-0'`); await p.sleep(150);
  const or0 = JSON.parse(await p.ev(`(function(){ var it = JOKOA_UI.G().it, hh = document.querySelector('#q .jk-clk .hh'), mh = document.querySelector('#q .jk-clk .mh');
    var ang = function(el){ return +/rotate\\(([\\d.]+)/.exec(el.getAttribute('transform'))[1]; };
    return JSON.stringify({ n: document.querySelectorAll('#q .jk-clk').length, digi: !!document.querySelector('#q .jk-digi'), hh: ang(hh), mh: ang(mh), h: it.ordua.h, m: it.ordua.m, q: document.querySelector('#q .jk-prompt').textContent, o: document.querySelectorAll('#q .jk-opt').length }); })()`));
  t.ok(or0.n === 1 && !or0.digi && Math.abs(or0.mh - or0.m * 6) < 0.01 && Math.abs(or0.hh - ((or0.h % 12) + or0.m / 60) * 30) < 0.1 && or0.q === 'Zer ordu da?' && or0.o === 4,
    'Ordu Asmatu · el reloj: las agujas marcan la hora de la pregunta (' + or0.h + ':' + String(or0.m).padStart(2, '0') + '), sin la hora digital, con cuatro opciones');
  await p.ev(`(${ANSWER})(false)`);
  t.ok(await p.ev(`document.querySelectorAll('#fb .why li').length >= 3 && /Reglas: .*Euskaltzaindia/.test(document.getElementById('fb').textContent)`), 'Ordu Asmatu: al fallar explica cada trampa (error de las fichas u otra hora) y cita las reglas');
  if (shots) await p.shot(path.join(shots, 'orduak-erlojua.png'));
  await p.ev(`location.hash = 'j-orduak-1'`); await p.sleep(150);
  const or1 = JSON.parse(await p.ev(`(function(){ var it = JOKOA_UI.G().it; return JSON.stringify({ blank: !!document.querySelector('#q .jk-q .blank'), clk: !!document.querySelector('#q .jk-clk'), t: it.seed.t }); })()`));
  await p.ev(`(${ANSWER})(true)`);
  t.ok(or1.blank && (or1.clk || or1.t === 'zifra') && await p.ev(`(function(){ var it = JOKOA_UI.G().it; return document.querySelector('#q .jk-q').textContent.replace(/\\s+/g, ' ').trim() === it.eu.replace(/\\s+/g, ' ').trim() && /or\\.|·/.test(document.querySelector('#fb .src').textContent); })()`),
    'Ordu Asmatu · la frase: el hueco con el reloj; al contestar se ve la frase entera y su fuente');
  await p.ev(`document.querySelector('#nx [data-a="next"]').click()`);
  await p.ev(`location.hash = 'j-orduak-2'`); await p.sleep(150);
  let dg = null;
  for (let i = 0; i < 30 && !dg; i++) {
    dg = JSON.parse(await p.ev(`(function(){ var it = JOKOA_UI.G().it; return it.seed.t === 'digitala' ? JSON.stringify({ d: (document.querySelector('#q .jk-digi') || {}).textContent, h24: it.ordua.h24, m: it.ordua.m, ok: it.ok[0] }) : 'null'; })()`));
    if (!dg) { await p.ev(`(${ANSWER})(true)`); await p.ev(`document.querySelector('#nx [data-a="next"]').click()`); }
  }
  t.ok(dg && dg.d === String(dg.h24).padStart(2, '0') + ':' + String(dg.m).padStart(2, '0'), 'Ordu Asmatu · escribir: la hora digital de 24 horas (' + (dg && dg.d) + ')');
  if (dg) {
    await p.ev(`(function(){ var it = JOKOA_UI.G().it; document.getElementById('wr').value = it.ok[0].split(' ').slice(1).join(' '); document.querySelector('#q form.wr').requestSubmit(); })()`);
    t.ok(await p.ev(`/near/.test(document.querySelector('#fb .verdict').className) && /Falta la parte del día/.test(document.getElementById('fb').textContent)`), 'Ordu Asmatu · escribir: sin la parte del día dice «casi» y qué falta (' + dg.ok + ')');
    if (shots) await p.shot(path.join(shots, 'orduak-idatzi.png'));
  }
  await p.ev(`location.hash = 'prestaketa'`); await p.sleep(200);
  t.ok(await p.ev(`(function(){ var s = [].slice.call(document.querySelectorAll('#chk section')).filter(function(x){ return /Orduak · la hora/.test(x.textContent); })[0]; return !!s && s.querySelectorAll('.cr').length === 10 && !!s.querySelector('.ckst-mid, .ckst-ok'); })()`), 'Ordu Asmatu: la lista de preparación tiene su apartado «Orduak · la hora» (10 elementos) y ya marca lo jugado');

  // ── Hitz bikiak, Alderantziz y Bikoteak
  await p.ev(`location.hash = 'j-sinonimoak-0'`); await p.sleep(150);
  const hb0 = JSON.parse(await p.ev(`(function(){ var it = JOKOA_UI.G().it; return JSON.stringify({ q: document.querySelector('#q').textContent, o: document.querySelectorAll('#q .jk-opt').length, m: it.hb.m }); })()`));
  await p.ev(`(${ANSWER})(false)`);
  const hbF = JSON.parse(await p.ev(`(function(){ var fb = document.getElementById('fb'); return JSON.stringify({ t: fb.textContent, ev: fb.querySelectorAll('.hb .hb-ev li').length, a: !!fb.querySelector('.hb .src a[href*="creativecommons"]') }); })()`));
  t.ok(/sinonimoa/.test(hb0.q) && hb0.o === 4 && hb0.m === 's' && /=/.test(hbF.t) && hbF.ev >= 1 && hbF.a && /Egungo Euskararen Hiztegia|EEH/.test(hbF.t),
    'Hitz bikiak: cuatro opciones; al contestar, la pareja con «=», la definición del EEH que la une y la cita con su licencia CC BY 4.0');
  if (shots) await p.shot(path.join(shots, 'sinonimoak.png'));
  await p.ev(`document.querySelector('#nx [data-a="next"]').click()`);
  // una pareja de Claude: lleva el aviso ⚠
  await p.ev(`location.hash = 'j-antonimoak-0'`); await p.sleep(150);
  let clHb = false;
  for (let i = 0; i < 60 && !clHb; i++) {
    clHb = await p.ev(`JOKOA_DATA.J.hb.P[JOKOA_UI.G().it.hb.pi][3] === 'cl'`);
    if (!clHb) { await p.ev(`(${ANSWER})(true)`); await p.ev(`document.querySelector('#nx [data-a="next"]').click()`); }
  }
  if (clHb) await p.ev(`(${ANSWER})(true)`);
  t.ok(clHb && await p.ev(`/↔/.test(document.getElementById('fb').textContent) && !!document.querySelector('#fb .hb-cl') && /⚠/.test(document.querySelector('#fb .hb-cl').textContent)`), 'Alderantziz: los opuestos de Claude llevan el aviso ⚠ en la corrección');
  if (clHb) await p.ev(`document.querySelector('#nx [data-a="next"]').click()`);
  // Bikoteak: al acertar cada pareja, su signo; en Zaila sobran dos palabras
  await p.ev(`location.hash = 'j-bikoteak-2'`); await p.sleep(150);
  const bk = JSON.parse(await p.ev(`(function(){ var it = JOKOA_UI.G().it, all = function(s){ return [].slice.call(document.querySelectorAll(s)); };
    var r0 = all('#q .jk-tile[data-l="r"]').length, d = all('#q .jk-tile[data-l="r"][data-i="-1"]').length, hint = document.getElementById('q').textContent;
    it.pairs.forEach(function(p, i){ document.querySelector('#q .jk-tile[data-l="l"][data-i="' + i + '"]').click(); document.querySelector('#q .jk-tile[data-l="r"][data-i="' + i + '"]').click(); });
    var rel = it.pairs.map(function(p, i){ return document.querySelector('#q .jk-tile[data-l="r"][data-i="' + i + '"]').getAttribute('data-rel') === (p.rel === 's' ? '=' : '↔'); });
    return JSON.stringify({ n: it.pairs.length, r0: r0, d: d, hint: /sobran 2/.test(hint), rel: rel.every(Boolean), li: all('#fb .hb-l > li').length, sob: /Sobraban/.test(document.getElementById('fb').textContent), v: document.querySelector('#fb .verdict').className }); })()`));
  t.ok(bk.n === 6 && bk.r0 === 8 && bk.d === 2 && bk.hint && bk.rel && bk.li === 6 && bk.sob && /ok/.test(bk.v),
    'Bikoteak · Zaila: seis parejas y dos palabras de más; al acertar cada pareja sale = o ↔, y la corrección explica las seis y dice qué sobraba' + (bk.rel ? '' : ' — ' + JSON.stringify(bk)));
  if (shots) await p.shot(path.join(shots, 'bikoteak-zaila.png'));
  await p.ev(`document.querySelector('#nx [data-a="next"]').click()`);
  await p.ev(`location.hash = 'prestaketa'`); await p.sleep(200);
  t.ok(await p.ev(`(function(){ var s = [].slice.call(document.querySelectorAll('#chk section')).filter(function(x){ return /Hitz-harremanak/.test(x.textContent); })[0]; return !!s && s.querySelectorAll('.cr').length === 8 && !!s.querySelector('.ckst-mid, .ckst-ok'); })()`), 'Hitz bikiak: la lista de preparación tiene su apartado «Hitz-harremanak» (8 elementos) y ya marca lo jugado');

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
  // las dos pistas, una detrás de otra; se quedan si la letra vuelve y la siguiente letra empieza sin ellas
  await p.ev(`location.hash = 'jokoak'`); await p.sleep(150); await p.ev(`location.hash = 'j-hizkiak-1'`); await p.sleep(250);
  const pz = JSON.parse(await p.ev(`(function(){
    var it = JOKOA_UI.G().it, q = function(s){ return document.querySelector(s); }, first = it._i, L = it.letrak[first], o = {};
    var btn = function(){ var b = q('#hzpista [data-a="hz-pista"]'); return b ? b.textContent : ''; };
    o.b0 = btn(); o.px0 = !!q('#hzpista .hz-px');
    q('#hzpista [data-a="hz-pista"]').click();
    o.px = (q('#hzpista .hz-px') || {}).textContent || ''; o.x = L.x; o.b1 = btn(); o.pt1 = !!q('#hzpista .hz-pt');
    q('#hz').dispatchEvent(new KeyboardEvent('keydown', { key:'?', bubbles:true }));
    var cells = [].slice.call(document.querySelectorAll('#hzpista .hz-pt i'));
    o.n = cells.length; o.len = L.eu.replace(/\\s+/g, '').length; o.pat = cells.map(function(c){ return c.textContent || '_'; }).join('');
    o.want = L.eu.replace(/\\s+/g, '').split('').map(function(ch){ return [L.l, L.x].indexOf(ch.toLowerCase()) >= 0 ? ch.toUpperCase() : '_'; }).join('');
    o.b2 = btn(); o.pn = (q('#hzpista .hz-pn') || {}).textContent || ''; o.focus = document.activeElement && document.activeElement.id;
    q('#hz').value = ''; q('#q form.hz').requestSubmit();
    o.next = !q('#hzpista .hz-px') && /Pista 1/.test(btn());
    var guard = 0; while (!JOKOA_UI.G().done && it._i !== first && guard++ < 40){ q('#hz').value = it.letrak[it._i].eu; q('#q form.hz').requestSubmit(); }
    o.back = it._i === first && document.querySelectorAll('#hzpista .hz-pt i').length === o.n;
    q('#hz').value = L.eu; q('#q form.hz').requestSubmit();
    o.fbP = /con 2 pistas/.test(q('#hzfb').textContent) || (JOKOA_UI.G().done);
    if (!JOKOA_UI.G().done) q('#q [data-a="hz-amaitu"]').click();
    o.verd = (q('#fb .verdict') || {}).textContent || ''; o.sum = [].slice.call(document.querySelectorAll('#fb .hz-sum li')).filter(function(li){ return /💡 2/.test(li.textContent); }).length;
    return JSON.stringify(o);
  })()`));
  t.ok(/Pista 1/.test(pz.b0) && !pz.px0 && pz.px.indexOf(pz.x.toUpperCase()) >= 0 && /Pista 2/.test(pz.b1) && !pz.pt1, 'Hizkiak · pista 1: al pedirla dice otra letra que lleva la respuesta, y el botón pasa a la pista 2 (' + pz.px.trim() + ')');
  t.ok(pz.n === pz.len && pz.pat === pz.want && !pz.b2 && /letras/.test(pz.pn) && pz.focus === 'hz', 'Hizkiak · pista 2 (también con «?»): una casilla por letra, con la de la regla y la de la pista 1 en su sitio; no hay más pistas y el cursor sigue en la casilla (' + pz.pat + ' · ' + pz.pn + ')' + (pz.n === pz.len && pz.pat === pz.want && !pz.b2 && pz.focus === 'hz' ? '' : ' — ' + JSON.stringify({ n: pz.n, len: pz.len, want: pz.want, b2: pz.b2, focus: pz.focus })));
  t.ok(pz.next && pz.back && pz.fbP && /pistas en 1/.test(pz.verd) && pz.sum === 1, 'Hizkiak: la siguiente letra empieza sin pistas, la letra pasada vuelve con las suyas y el resumen marca la letra hecha con pista' + (pz.next && pz.back ? '' : ' — ' + JSON.stringify(pz)));
  {
    await p.ev(`location.hash = 'jokoak'`); await p.sleep(150); await p.ev(`location.hash = 'j-hizkiak-1'`); await p.sleep(250);
    const two = JSON.parse(await p.ev(`(function(){
      var it = JOKOA_UI.G().it, L = it.letrak[it._i], b = document.querySelector('#hzpista');
      L.eu = 'berrogeita hamahiru'; L.l = 'h'; L.x = 'r'; it._p[it._i] = 1; b.querySelector('[data-a="hz-pista"]').click();
      return JSON.stringify({ w: [].slice.call(b.querySelectorAll('.hz-pw')).map(function(w){ return [].slice.call(w.querySelectorAll('i')).map(function(c){ return c.textContent || '_'; }).join(''); }), pn: (b.querySelector('.hz-pn') || {}).textContent });
    })()`));
    t.ok(two.w.join(' ') === '__RR______ H___H_R_' && /18 letras en 2 palabras \(10 \+ 8\)/.test(two.pn), 'Hizkiak · pista 2 con dos palabras: cada palabra va aparte y se dice el largo de cada una (' + two.w.join(' ') + ' · ' + two.pn + ')');
  }
  // ── la explicación de cada letra: al contestar sale debajo; con frase, sus piezas, los hilos del auxiliar y las líneas
  await p.ev(`location.hash = 'jokoak'`); await p.sleep(150); await p.ev(`location.hash = 'j-hizkiak-2'`); await p.sleep(250);
  const az = JSON.parse(await p.ev(`(function(){
    var it = JOKOA_UI.G().it, E = JOKOA_UI.E(), q = function(s){ return document.querySelector(s); }, o = { kasu:null, fr:null };
    var guard = 0;
    while (!JOKOA_UI.G().done && guard++ < 30 && (!o.kasu || !o.fr)){
      var i = it._i, L = it.letrak[i], A = E.hzAzalpena(L), wrong = !o.kasu && L.c === 'kasu';
      q('#hz').value = wrong ? 'xxxxx' : L.eu; q('#q form.hz').requestSubmit();
      var box = q('#hzaz'), dts = [].slice.call(box.querySelectorAll('.hz-azg dt')).map(function(d){ return d.textContent; });
      if (L.c === 'kasu' && !o.kasu) o.kasu = { dts: dts, fm: (box.querySelector('.hz-fm') || {}).textContent, eu: L.eu, head: (box.querySelector('.hz-azh') || {}).textContent };
      if (A.esaldia && !o.fr){
        var hasMirror = !!box.querySelector('.hz-azs .mirror i[data-tag]'), linked = [].slice.call(box.querySelectorAll('.hz-azs .mirror i[data-tag]')).some(function(t){ return !!box.querySelector('.hz-azs .pz[data-case="' + t.dataset.tag + '"]'); });
        o.fr = { mk: box.querySelectorAll('.hz-azs .pz.mk').length, marks: A.esaldia.marks.length, pz: box.querySelectorAll('.hz-azs .pz').length, lines: [].slice.call(box.querySelectorAll('.hz-azs .ex-g b')).map(function(b){ return b.textContent; }), paths: box.querySelectorAll('.hz-azs svg.wires path').length, linked: linked, es: !!box.querySelector('.hz-azs .ex-es') === !!A.esaldia.es };
      }
    }
    return JSON.stringify(o);
  })()`));
  t.ok(az.kasu && ['Pregunta', 'Caso', 'Número', 'Forma'].every(x => az.kasu.dts.includes(x)) && az.kasu.fm.replace('-', '') === az.kasu.eu && /has escrito «xxxxx»/.test(az.kasu.head), 'Hizkiak: al fallar una forma declinada, la explicación recuerda la pregunta, el caso, el número y la forma como raíz + terminación (' + (az.kasu ? az.kasu.fm : '—') + ')');
  t.ok(az.fr && az.fr.mk === az.fr.marks && az.fr.pz > 1 && az.fr.lines.length >= 1 && az.fr.es && (!az.fr.linked || az.fr.paths > 0), 'Hizkiak: con frase del banco, sus piezas con la palabra marcada, la traducción, las líneas (' + (az.fr ? az.fr.lines.join(', ') : '—') + ') y los hilos del auxiliar' + (az.fr ? '' : ' — ninguna letra con frase en 30'));

  // ── Azalpenak: la definición del EEH debajo de la rueda (palabra tapada), pista fácil ⚠ Claude, cuántas letras y la explicación con la fuente
  await p.ev(`location.hash = 'jokoak'`); await p.sleep(150); await p.ev(`location.hash = 'j-azalpenak-1'`); await p.sleep(250);
  const ap = JSON.parse(await p.ev(`(function(){
    var it = JOKOA_UI.G().it, q = function(s){ return document.querySelector(s); }, L = it.letrak[it._i], o = {};
    var btn = function(){ var b = q('#hzpista [data-a="hz-pista"]'); return b ? b.textContent : ''; };
    o.az = !!it.az; o.def = (q('#hzdef .hz-dq') || {}).textContent || ''; o.eu = L.eu; o.src = (q('#hzdef .hz-dsrc') || {}).textContent || '';
    o.cat = (q('#hzc .hz-cat') || {}).textContent || ''; o.b0 = btn();
    q('#hzpista [data-a="hz-pista"]').click();
    o.lag = (q('#hzpista .hz-lag') || {}).textContent || ''; o.lagOk = o.lag.indexOf(L.lag) >= 0 && /⚠ Claude/.test(o.lag); o.b1 = btn();
    q('#hzpista [data-a="hz-pista"]').click();
    o.cells = document.querySelectorAll('#hzpista .hz-pt i').length; o.len = L.eu.replace(/\\s+/g, '').length; o.b2 = btn();
    // 🧠 Análisis: otra pista, con la palabra tapada; abrirla cuenta como pista
    var an = q('#hzpista [data-a="hz-analisia"]'); o.anB = an ? an.textContent : ''; if (an) an.click();
    var pan = q('#hzan .hz-anw.estali'), toks = pan ? pan.textContent.toLowerCase().split(/[^a-zñü]+/) : [];
    o.anOpen = !!pan && (q('#hzpista [data-a="hz-analisia"]') || {}).getAttribute('aria-expanded') === 'true';
    o.anSecs = pan ? [].slice.call(pan.querySelectorAll('.an-s')).map(function(x){ return x.className.replace('an-s an-s-', ''); }) : [];
    o.anLeak = toks.indexOf(L.eu.toLowerCase()) >= 0; o.anMask = pan ? pan.querySelectorAll('.hz-mask').length : 0;
    o.anAd = pan ? pan.querySelectorAll('.an-ad li:not(.an-hom)').length : 0; o.anHau = pan ? pan.querySelectorAll('.an-ad li.hau').length : 0;
    o.anNet = !!(pan && pan.querySelector('.an-net')); o.anPz = !!(pan && pan.querySelector('.an-s-fr .pz.mk .hz-mask, .an-s-fr .hz-azp .hz-mask'));
    q('#hz').value = 'xxxxx'; q('#q form.hz').requestSubmit();
    var box = q('#hzaz');
    o.fbTxt = (box.querySelector('.hz-azh') || {}).textContent || '';
    var and = box.querySelector('details.hz-and'); o.and = !!and && and.open && and.textContent.toLowerCase().indexOf(L.eu.toLowerCase()) >= 0 && !and.querySelector('.hz-mask') && !and.querySelector('.an-s-fr') && !!box.querySelector('.hz-azs .pz.mk, .hz-azs .hz-azp mark');
    o.dts = [].slice.call(box.querySelectorAll('.hz-azg dt')).map(function(d){ return d.textContent; });
    o.fr = !!box.querySelector('.hz-azs .pz.mk, .hz-azs .hz-azp mark'); o.boxSrc = (box.querySelector('.hz-az > .src') || {}).textContent || '';
    o.next = it._st[0] === 'no' && (q('#hzdef .hz-dq') || {}).textContent !== o.def;
    var guard = 0; while (!JOKOA_UI.G().done && guard++ < 40){ q('#hz').value = it.letrak[it._i].eu; q('#q form.hz').requestSubmit(); }
    o.done = JOKOA_UI.G().done; o.det = document.querySelectorAll('#fb .hz-sum li > details').length; o.n = it.letrak.length; o.detAn = document.querySelectorAll('#fb .hz-sum details.hz-and').length;
    o.sumSrc = [].slice.call(document.querySelectorAll('#fb > .src, #fb .src')).map(function(x){ return x.textContent; }).join(' ');
    return JSON.stringify(o);
  })()`));
  t.ok(ap.az && ap.def.length > 5 && ap.def.toLowerCase().indexOf(ap.eu.toLowerCase()) < 0 && /EEH/.test(ap.src) && /CC BY 4\.0/.test(ap.src) && /·/.test(ap.cat), 'Azalpenak: la definición del EEH sale debajo de la rueda sin la palabra (tapada), con el tipo de palabra en el centro y la fuente con su licencia (' + ap.cat + ')');
  t.ok(/más fácil/.test(ap.b0) && ap.lagOk && /Pista 2/.test(ap.b1) && ap.cells === ap.len && !ap.b2, 'Azalpenak · pistas: la 1 es la explicación fácil A1–A2 marcada ⚠ Claude y la 2 dice cuántas letras (' + ap.lag.replace(/\s+/g, ' ').trim().slice(0, 70) + ')' + (/más fácil/.test(ap.b0) && ap.lagOk && /Pista 2/.test(ap.b1) && ap.cells === ap.len && !ap.b2 ? '' : ' — ' + JSON.stringify({ b0: ap.b0, b1: ap.b1, b2: ap.b2, cells: ap.cells, len: ap.len, eu: ap.eu, lagOk: ap.lagOk })));
  t.ok(['Definición', 'Pista fácil', 'Palabra'].every(x => ap.dts.includes(x)) && ap.fr && /CC BY 4\.0/.test(ap.boxSrc) && ap.next, 'Azalpenak: al contestar, la explicación trae la definición entera, la pista fácil, la palabra en castellano y una frase del banco con la palabra marcada; la siguiente letra cambia la definición');
  t.ok(/Análisis/.test(ap.anB) && ap.anOpen && ['sk', 'eeh', 'fr'].every(x => ap.anSecs.includes(x)) && !ap.anLeak && ap.anMask > 0 && ap.anAd >= 1 && ap.anHau === 1 && ap.anPz && /💡 3/.test(ap.fbTxt),
    'Azalpenak · 🧠 Análisis: otra pista antes de contestar, con la palabra tapada (▢▢▢ ×' + ap.anMask + '): clasificación, todas las acepciones del EEH con sus claves (' + ap.anAd + ', la de la rueda marcada), ' + ap.anSecs.join(' · ') + ' y la frase en piezas; cuenta como pista' + (ap.anOpen && !ap.anLeak && ap.anPz && /💡 3/.test(ap.fbTxt) ? '' : ' — ' + JSON.stringify({ anB: ap.anB, anOpen: ap.anOpen, anSecs: ap.anSecs, anLeak: ap.anLeak, anPz: ap.anPz, fb: ap.fbTxt })));
  t.ok(ap.and, 'Azalpenak: al contestar, debajo de la frase (que se mantiene) sale el análisis completo con la palabra marcada, abierto si se pidió la pista');
  t.ok(ap.done && ap.det === ap.n && ap.detAn === ap.n && /EEH/.test(ap.sumSrc), 'Azalpenak: el resumen trae la explicación de cada letra, con su análisis, y la fuente');
  if (shots) await p.shot(path.join(shots, 'azalpenak-resumen.png'));
  if (shots) { await p.ev(`location.hash = 'jokoak'`); await p.sleep(150); await p.ev(`location.hash = 'j-azalpenak-0'`); await p.sleep(250); await p.ev(`document.querySelector('#hzpista [data-a="hz-pista"]').click()`); await p.sleep(100); await p.shot(path.join(shots, 'azalpenak.png'));
    await p.ev(`document.querySelector('#hzpista [data-a="hz-analisia"]').click()`); await p.sleep(150);
    for (const [k, sel] of [['1', '#hzan .an-s-sk'], ['2', '#hzan .an-s-dk, #hzan .an-s-ad, #hzan .an-s-izl'], ['3', '#hzan .an-s-ne, #hzan .an-s-fr']]) { await p.ev(`(function(){ var e = document.querySelector('${sel}'); if (e) e.scrollIntoView({ block:'start' }); })()`); await p.sleep(80); await p.shot(path.join(shots, 'azalpenak-analisia-' + k + '.png')); } }

  // ── Hizki-aukerak: cuatro opciones, teclas 1–4, «Tu opción» al fallar y el resumen con la explicación de cada letra
  await p.ev(`location.hash = 'jokoak'`); await p.sleep(150); await p.ev(`location.hash = 'j-hizkiaukerak-1'`); await p.sleep(250);
  const ha = JSON.parse(await p.ev(`(function(){
    var it = JOKOA_UI.G().it, q = function(s){ return document.querySelector(s); }, o = {};
    o.btn = document.querySelectorAll('#hzopts [data-hzo]').length; o.input = !!q('#hz'); o.pista = !!q('#hzpista');
    var L = it.letrak[it._i], first = it._i, kk = L.aukerak.indexOf(L.eu), bad = (kk + 1) % L.aukerak.length;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: String(bad + 1), bubbles:true }));
    o.moved = it._i !== first && it._st[first] === 'no';
    o.tu = [].slice.call(document.querySelectorAll('#hzaz .hz-azg dt')).some(function(d){ return d.textContent === 'Tu opción'; });
    o.tuTxt = (function(){ var dd = [].slice.call(document.querySelectorAll('#hzaz .hz-azg dt')).filter(function(d){ return d.textContent === 'Tu opción'; })[0]; return dd ? dd.nextElementSibling.textContent : ''; })();
    o.fb = q('#hzfb').textContent;
    var guard = 0; while (!JOKOA_UI.G().done && guard++ < 40){ var M = it.letrak[it._i]; q('#q [data-hzo="' + M.aukerak.indexOf(M.eu) + '"]').click(); }
    o.done = JOKOA_UI.G().done; o.det = document.querySelectorAll('#fb .hz-sum details').length; o.n = it.letrak.length;
    var d = document.querySelector('#fb .hz-sum details'); d.open = true;
    return JSON.stringify(o);
  })()`));
  await p.sleep(100);
  const opened = JSON.parse(await p.ev(`(function(){ var li = document.querySelector('#fb .hz-sum li'); return JSON.stringify({ open: li.classList.contains('open'), az: !!li.querySelector('.hz-az .hz-azg'), head: !!li.querySelector('.hz-azh') }); })()`));
  t.ok(ha.btn === 4 && !ha.input && !ha.pista, 'Hizki-aukerak: cuatro opciones por letra, sin casilla para escribir ni pistas');
  t.ok(ha.moved && ha.tu && /has elegido/.test(ha.fb), 'Hizki-aukerak: con la tecla de una opción mala se corrige, pasa a la siguiente letra y la explicación dice qué era tu opción (' + ha.tuTxt.trim() + ')');
  t.ok(ha.done && ha.det === ha.n && opened.open && opened.az && !opened.head, 'Hizki-aukerak: el resumen trae la explicación de cada letra; al abrir una ocupa toda la fila');
  if (shots) await p.shot(path.join(shots, 'hizkiaukerak-resumen.png'));
  if (shots) { await p.ev(`location.hash = 'jokoak'`); await p.sleep(150); await p.ev(`location.hash = 'j-hizkiaukerak-2'`); await p.sleep(250);
    await p.ev(`(function(){ var it = JOKOA_UI.G().it, E = JOKOA_UI.E(); for (var g = 0; g < 25; g++){ var L = it.letrak[it._i], A = E.hzAzalpena(L); var kk = L.aukerak.indexOf(L.eu); document.querySelector('#q [data-hzo="' + (A.esaldia ? (kk + 1) % 4 : kk) + '"]').click(); if (A.esaldia) break; } })()`); await p.sleep(150);
    await p.shot(path.join(shots, 'hizkiaukerak.png')); }

  if (shots) { await p.ev(`location.hash = 'jokoak'`); await p.sleep(150); await p.ev(`location.hash = 'j-hizkiak-1'`); await p.sleep(250); await p.ev(`(function(){ var b = document.querySelector('#hzpista [data-a="hz-pista"]'); b.click(); document.querySelector('#hzpista [data-a="hz-pista"]').click(); })()`); await p.sleep(100); await p.shot(path.join(shots, 'hizkiak-pistak.png')); }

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
  // ── Txapeldun: la macro partida a la carta (pestaña propia y botón junto al examen de prueba)
  await p.ev(`location.hash = 'jokoak'`); await p.sleep(150);
  const txBtn = await p.ev(`!!document.querySelector('#jhome a[href="#txapeldun"]')`);
  await p.ev(`location.hash = 'txapeldun'`); await p.sleep(300);
  const tx0 = JSON.parse(await p.ev(`(function(){ var q = function(s){ return document.querySelector(s); };
    return JSON.stringify({ tab: !!q('nav.tabs a[data-v="txapeldun"][aria-current="page"]'), view: !q('#v-txapeldun').hidden && q('#v-jokoak').hidden, segs: document.querySelectorAll('#txap .seg').length,
      kas: document.querySelectorAll('#txap [data-tx-t^="k:"]').length, cat: document.querySelectorAll('#txap [data-tx-t^="c:"]').length, den: document.querySelectorAll('#txap [data-tx-t^="t:"]').length, range: !!q('#txN'), sum: (q('#txsum') || {}).textContent || '' }); })()`));
  t.ok(txBtn && tx0.tab && tx0.view && tx0.segs >= 3 && tx0.kas >= 15 && tx0.cat >= 5 && tx0.den === 6 && tx0.range && /pruebas/.test(tx0.sum),
    'Txapeldun: pestaña propia (y botón junto al examen de prueba) con juegos al azar o elegidos, dificultad, número de pruebas, tiempo y temas: ' + tx0.kas + ' casos, ' + tx0.cat + ' tipos de palabra y 6 tiempos verbales');
  await p.ev(`(function(){ var q = function(s){ return document.querySelector(s); };
    q('[data-tx-modua="aukeratu"]').click();
    window.__txG = { n: document.querySelectorAll('#txap .tx-g').length, gurp: ['hizkiak', 'hizkiaukerak', 'azalpenak'].some(function(g){ return !!q('[data-tx-j="' + g + '"]'); }), help: /ruedas de letras[^.]*no entran/.test(q('#txap').textContent) };
    q('[data-tx-all="0"]').click();
    ['zuhaitza', 'adarra', 'sailkatu', 'osatu'].forEach(function(g){ q('[data-tx-j="' + g + '"]').click(); });
    q('[data-tx-maila="1"]').click(); q('[data-tx-denbora="5"]').click();
    var r = q('#txN'); r.value = 6; r.dispatchEvent(new Event('input', { bubbles:true }));
    q('[data-tx-t="k:non"]').click(); q('[data-tx-t="k:nora"]').click(); })()`); await p.sleep(100);
  const txc = JSON.parse(await p.ev(`JSON.stringify(JSON.parse(localStorage.getItem('armairua-jokoa-ui')).txap)`));
  const txGs = JSON.parse(await p.ev(`JSON.stringify(window.__txG)`));
  t.ok(txGs.n === 16 && !txGs.gurp && txGs.help, 'Txapeldun: para elegir salen 16 juegos, sin las tres ruedas de letras, y la página dice por qué' + (txGs.n === 16 ? '' : ' — ' + txGs.n));
  if (shots) { await p.shot(path.join(shots, 'txapeldun.png')); await p.ev(`document.querySelector('#txap .tx-f.tx-wide:last-of-type').scrollIntoView({ block:'start' })`); await p.sleep(80); await p.shot(path.join(shots, 'txapeldun-temas.png')); }
  await p.ev(`document.querySelector('[data-tx="hasi"]').click()`); await p.sleep(300);
  const tx1 = JSON.parse(await p.ev(`(function(){ var G = JOKOA_UI.G(); return JSON.stringify({ play: !document.getElementById('play').hidden, n: G.plan.length,
    games: G.plan.every(function(x){ return ['zuhaitza', 'adarra', 'sailkatu', 'osatu'].indexOf(x[0]) >= 0; }), topics: G.plan.every(function(x){ return x[2] === 'k:non' || x[2] === 'k:nora'; }),
    tags: G.it.tags.indexOf(G.plan[0][2]) >= 0, clock: (document.getElementById('txclock') || {}).textContent || '', head: document.getElementById('ph').textContent }); })()`));
  t.ok(txc.modua === 'aukeratu' && txc.jokoak.length === 4 && txc.n === 6 && txc.maila === 1 && txc.denbora === 5 && txc.gaiak.length === 2 && tx1.play && tx1.n === 6 && tx1.games && tx1.topics && tx1.tags && /⏱ [45]:\d\d/.test(tx1.clock) && /NON|NORA/.test(tx1.head),
    'Txapeldun: la configuración se guarda y la partida respeta los juegos elegidos, el número de pruebas, los temas (NON, NORA) y lleva reloj (' + tx1.clock + ')' + (tx1.games && tx1.topics ? '' : ' — ' + JSON.stringify(tx1)));
  if (shots) await p.shot(path.join(shots, 'txapeldun-partida.png'));
  for (let i = 0; i < tx1.n; i++) { await p.ev(`(${ANSWER})(true)`); await p.ev(`document.querySelector('#nx [data-a="next"]').click()`); }
  if (shots) { await p.ev(`window.scrollTo(0, 0)`); await p.shot(path.join(shots, 'txapeldun-medalla.png')); }
  const tx2 = JSON.parse(await p.ev(`JSON.stringify({ rep: (document.querySelector('#q .tx-rep') || {}).textContent || '', back: (document.querySelector('#ph .back') || {}).getAttribute('href'), again: !!document.querySelector('#q [data-tx="berriro"]'), hist: JSON.parse(localStorage.getItem('armairua-jokoa-ui')).txapH.length })`));
  t.ok(/100 %/.test(tx2.rep) && /🥇/.test(tx2.rep) && /6 de 6/.test(tx2.rep) && tx2.back === '#txapeldun' && tx2.again && tx2.hist >= 1, 'Txapeldun: todo bien da la medalla de oro, el 100 % y el tiempo, «Jokatu berriro» y la partida pasa a las últimas');
  await p.ev(`document.querySelector('#q [data-tx="berriro"]').click()`); await p.sleep(300);
  await p.ev(`(function(){ var G = JOKOA_UI.G(); G.txap.t0 = Date.now() - 299500; })()`); await p.sleep(1800);
  t.ok(await p.ev(`/se acabó el tiempo/.test((document.querySelector('#q .tx-rep') || {}).textContent || '')`), 'Txapeldun: al acabarse el tiempo la partida se cierra sola con su resumen');
  await p.ev(`location.hash = 'txapeldun'`); await p.sleep(300);
  const tx3 = await p.ev(`document.querySelectorAll('#txap .tx-hist li').length`);
  await p.ev(`document.querySelector('[data-tx="sorpresa"]').click()`); await p.sleep(400);
  t.ok(tx3 >= 2 && await p.ev(`!!(JOKOA_UI.G() && JOKOA_UI.G().plan && JOKOA_UI.G().plan.length >= 5 && !document.getElementById('play').hidden)`), 'Txapeldun: las últimas partidas salen en la pestaña y «Sorpresa» monta y empieza una partida al azar');
  await p.ev(`(function(){ var t = JSON.parse(localStorage.getItem('armairua-jokoa-ui')); t.txap = { modua:'ausaz', jokoak:[], maila:'goraka', n:15, denbora:0, gaiak:[] }; localStorage.setItem('armairua-jokoa-ui', JSON.stringify(t)); })()`);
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
  for (const h of ['jokoak', 'j-zuhaitza-2', 'j-adarra-2', 'j-puzzlea-2', 'j-lotu-1', 'j-zein-2', 'j-ordena-2', 'j-lokuzioak-0', 'j-lokuzioak-2', 'j-hizkiak-2', 'j-hizkiaukerak-2', 'j-azalpenak-2', 'j-orduak-0', 'j-orduak-1', 'j-orduak-2', 'j-sinonimoak-0', 'j-antonimoak-2', 'j-bikoteak-2', 'prestaketa', 'txapeldun']) {
    await m.ev(`location.hash = '${h}'`); await m.sleep(250);
    if (h === 'txapeldun') await m.ev(`(function(){ var b = document.querySelector('[data-tx-modua="aukeratu"]'); if (b) b.click(); })()`);
    if (/^j-/.test(h)) { await m.ev(`(${ANSWER})(false)`); await m.sleep(100); }
    const o = await m.ev(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
    if (o > 0) over.push(h + ' +' + o + 'px');
    if (/hizki|azalpen|bikote/.test(h)) {     // el resumen con todas las explicaciones abiertas
      await m.ev(`document.querySelectorAll('#fb .hz-sum details, #fb .hb-l details').forEach(function(d){ d.open = true; })`); await m.sleep(150);
      const o2 = await m.ev(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
      if (o2 > 0) over.push(h + ' (explicaciones abiertas) +' + o2 + 'px');
    }
  }
  t.ok(!over.length, 'a 320 px, ni el dado, ni el árbol, ni el puzzle, ni el anillo de Lokuzioak, ni las dos ruedas ni Bikoteak con sus explicaciones abiertas, ni la lista se salen de la pantalla' + (over.length ? ' — ' + over.join(', ') : ''));
  {
    await m.ev(`location.hash = 'jokoak'`); await m.sleep(150); await m.ev(`location.hash = 'j-hizkiak-1'`); await m.sleep(250);
    const fit = JSON.parse(await m.ev(`(function(){ var w = document.querySelector('#q .hz-wheel').getBoundingClientRect(), ls = [...document.querySelectorAll('#q .hz-l')].map(function(b){ return b.getBoundingClientRect(); }); return JSON.stringify({ w: w.width, out: ls.filter(function(r){ return r.left < 0 || r.right > document.documentElement.clientWidth; }).length, n: ls.length }); })()`));
    t.ok(fit.n >= 20 && fit.out === 0, 'a 320 px la rueda de Hizkiak cabe entera (' + Math.round(fit.w) + ' px, ' + fit.n + ' letras)');
    // la pista 2 de la respuesta más larga posible (24 letras) cabe en una línea
    const longw = JSON.parse(await m.ev(`(function(){
      var it = JOKOA_UI.G().it, L = it.letrak[it._i], b = document.querySelector('#hzpista');
      L.eu = 'kontsumitzailearengandik'; L.l = 'k'; L.x = 'r'; it._p[it._i] = 1;     // como si ya hubiera pedido la 1.ª: el clic pide la 2.ª
      b.querySelector('[data-a="hz-pista"]').click();
      var pt = b.querySelector('.hz-pt').getBoundingClientRect(), cells = [].slice.call(b.querySelectorAll('.hz-pt i')).map(function(c){ return c.getBoundingClientRect(); });
      return JSON.stringify({ n: cells.length, lines: new Set(cells.map(function(r){ return Math.round(r.top); })).size, out: pt.right > document.documentElement.clientWidth || pt.left < 0, fs: parseFloat(getComputedStyle(b.querySelector('.hz-pt')).fontSize), sw: document.documentElement.scrollWidth - document.documentElement.clientWidth });
    })()`));
    if (shots) { await m.ev(`document.getElementById('hzpista').scrollIntoView({ block:'center' })`); await m.sleep(100); await m.shot(path.join(shots, 'movil-hizkiak-pistak.png')); }
    t.ok(longw.n === 24 && longw.lines === 1 && !longw.out && longw.sw <= 0 && longw.fs >= 10, 'a 320 px la pista 2 de kontsumitzailearengandik (24 letras) cabe en una línea (' + longw.fs + ' px)' + (longw.lines === 1 ? '' : ' — ' + JSON.stringify(longw)));
  }
  if (shots) { await m.ev(`location.hash = 'j-adarra-2'`); await m.sleep(250); await m.shot(path.join(shots, 'movil-adarra.png')); await m.ev(`location.hash = 'j-hizkiak-1'`); await m.sleep(250); await m.shot(path.join(shots, 'movil-hizkiak.png')); await m.ev(`location.hash = 'j-lokuzioak-0'`); await m.sleep(250); await m.shot(path.join(shots, 'movil-gurpila.png')); }
  t.ok(!m.errs.length, 'móvil: sin errores de JavaScript' + (m.errs.length ? ' — ' + m.errs.slice(0, 2).join(' | ') : ''));
  await m.close();
}
