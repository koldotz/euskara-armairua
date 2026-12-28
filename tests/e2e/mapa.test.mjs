// Nire mapa (mapa.html): sin progreso avisa y todo sale gris; con progreso guardado por
// las herramientas (Jokoa, pesos de fallos, Lan-mahaia, plan, tarjetas y Mintzamena),
// cada casilla toma su color, el resumen cuenta bien, un estado se resalta, la ficha dice
// de dónde sale el color y lleva a practicarlo, y el móvil no se desborda.
export default async function(t){
  const p = await t.tab({ width: 1280, height: 900 });
  const J = async expr => JSON.parse(await p.ev('JSON.stringify(' + expr + ')'));
  const state = id => p.ev(`(document.querySelector('.k[data-id="${id}"]') || {}).className || ''`);

  // ── vacío
  await p.go(t.base + '/mapa.html', 2500);
  const e0 = await J(`({ empty: !document.getElementById('empty').hidden, tiles: document.querySelectorAll('.k').length, grey: document.querySelectorAll('.k.e-hasi').length,
    groups: [...document.querySelectorAll('.tl')].map(s => s.id), kat: !document.getElementById('noKat') })`);
  t.ok(e0.empty && e0.tiles > 150 && e0.tiles === e0.grey, 'sin progreso: aviso de mapa vacío y las ' + e0.tiles + ' casillas en gris');
  t.ok(e0.groups.join() === 'tl-kasuak,tl-aditza,tl-gramatika,tl-esaldia,tl-hitzak,tl-mintzamena' && e0.kat, 'seis grupos y el catálogo de Lan-mahaia cargado');

  // ── con progreso de varias herramientas
  const lmId = await p.ev(`fetch('lan-mahaia/katalogoa.json').then(r => r.json()).then(k => k.items.find(i => (i.tp || []).includes(10)).id)`);
  await p.ev(`(function(){
    localStorage.setItem('euskara-jokoa-orokorra', JSON.stringify({ v:1, el:{ 'k:nor':'6|111111', 'k:nork':'3|101', 't:oa':'5|11111' }, w:{}, s:{} }));
    localStorage.setItem('euskara-pisuak', JSON.stringify({ v:1, k:{ nori:2.5 }, g:{} }));
    localStorage.setItem('euskara-lanmahaia-eginak', JSON.stringify({ ${JSON.stringify(lmId)}: { ok:5, n:5 } }));
    localStorage.setItem('euskara-28-v1', JSON.stringify({ done:{ '0-0':true } }));
    localStorage.setItem('hitzen-kutxa-v1', JSON.stringify({ '0':{ b:4, d:0, ef:2.5, iv:8, n:3, lp:0 } }));
    localStorage.setItem('mintzamena-a1-v1', JSON.stringify({ done:{ o02:Date.now() } }));
  })()`);
  await p.go(t.base + '/mapa.html', 2500);
  const cls = { nor: await state('k:nor'), nork: await state('k:nork'), nori: await state('k:nori'), oa: await state('t:oa'), g10: await state('g:10'), g1: await state('g:1'), t0: await state('hz:0'), o02: await state('mz:o02') };
  t.ok(/e-finkatu/.test(cls.nor) && /e-finkatu/.test(cls.oa), 'NOR y el presente perfecto, dominados en Jokoa: asentados');
  t.ok(/e-lantzen/.test(cls.nork) && /e-zail/.test(cls.nori), 'NORK practicando (3 respuestas) y NORI se resiste (2,5 fallos pendientes)');
  t.ok(/e-finkatu/.test(cls.g10), '§10 UKAN con 5 de 5 huecos en Lan-mahaia: asentado');
  t.ok(/e-ikusi/.test(cls.g1) && /e-lantzen/.test(cls.t0) && /e-lantzen/.test(cls.o02), 'la teoría del día 1 deja §1 en «visto»; una tarjeta y una situación trabajadas, en «practicando»');
  const sum = await J(`({ empty: !document.getElementById('empty').hidden, legend: [...document.querySelectorAll('#legend button')].map(b => b.dataset.f + ':' + b.querySelector('b').textContent),
    real: ['finkatu','lantzen','ikusi','zail','hasi'].map(e => e + ':' + document.querySelectorAll('.k.e-' + e).length), segs: document.querySelectorAll('#sbar i').length })`);
  t.ok(!sum.empty && sum.legend.join() === sum.real.join() && sum.segs === 5, 'el resumen cuenta lo que se ve (' + sum.legend.join(' ') + ')');

  // ── resaltar un estado
  await p.ev(`document.querySelector('#legend button[data-f="zail"]').click()`); await p.sleep(100);
  const f = await J(`({ dim: document.querySelectorAll('.k.dim').length, lit: [...document.querySelectorAll('.k:not(.dim)')].map(k => k.dataset.id), pressed: document.querySelector('#legend button[data-f="zail"]').getAttribute('aria-pressed') })`);
  t.ok(f.lit.join() === 'k:nori' && f.pressed === 'true' && f.dim > 100, '«Zaila» deja a la vista solo lo que se resiste (NORI)');
  await p.ev(`document.querySelector('#legend button[data-f="zail"]').click()`); await p.sleep(100);
  t.ok(await p.ev(`!document.querySelector('.k.dim')`), 'al volver a tocarlo se ve todo');

  // ── la ficha
  await p.ev(`document.querySelector('.k[data-id="g:10"]').click()`); await p.sleep(150);
  const d = await J(`({ h: document.querySelector('#detBody h3').textContent, li: [...document.querySelectorAll('#detBody li')].map(l => l.textContent), go: document.querySelector('#detBody .go').getAttribute('href'), cur: document.querySelector('.k[data-id="g:10"]').getAttribute('aria-current') })`);
  t.ok(d.h === '§10' && d.li.some(x => /Lan-mahaia: 1 ejercicio, 5 de 5 huecos bien/.test(x)) && d.go === 'geruzak.html#s10' && d.cur === 'true', 'la ficha de §10 dice de dónde sale su color y lleva a Geruzak');
  await p.ev(`document.getElementById('detX').click()`); await p.sleep(100);
  t.ok(await p.ev(`document.getElementById('detBody').hidden && !document.querySelector('.k[aria-current]')`), '× cierra la ficha');

  // ── otra pestaña guarda progreso: el mapa se repinta
  await p.ev(`localStorage.setItem('euskara-pisuak', JSON.stringify({ v:1, k:{}, g:{} })); window.dispatchEvent(new StorageEvent('storage'))`); await p.sleep(150);
  t.ok(/e-lantzen|e-hasi/.test(await state('k:nori')) && !/e-zail/.test(await state('k:nori')), 'si cambia lo guardado, el mapa se recalcula (NORI ya no se resiste)');
  t.ok(!p.errs.length, 'sin errores de JavaScript' + (p.errs.length ? ' — ' + p.errs.slice(0, 2).join(' | ') : ''));
  await p.close();

  // ── móvil: la ficha como hoja inferior, sin desbordamiento
  const m = await t.tab({ width: 360, height: 760, mobile: true });
  await m.go(t.base + '/mapa.html', 2500);
  const m0 = await m.ev(`document.getElementById('det').classList.contains('off') && getComputedStyle(document.getElementById('det')).display === 'none'`);
  await m.ev(`document.querySelector('.k[data-id="k:nor"]').click()`); await m.sleep(150);
  const m1 = JSON.parse(await m.ev(`JSON.stringify({ pos: getComputedStyle(document.getElementById('det')).position, w: document.documentElement.scrollWidth, vw: innerWidth })`));
  t.ok(m0 && m1.pos === 'fixed' && m1.w <= m1.vw, 'en el móvil la ficha aparece abajo al tocar una casilla y nada se desborda');
  t.ok(!m.errs.length, 'móvil sin errores de JavaScript' + (m.errs.length ? ' — ' + m.errs.slice(0, 2).join(' | ') : ''));
  await m.close();
}
