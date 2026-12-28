// Gramatika bilatu · «Aditzak · kasuak» (gramatika.html#aditzak): la tabla dinámica
// verbo → caso. Sin filtros salen los verbos con complementos; el buscador encuentra
// el verbo también en castellano; la ficha dice el auxiliar (el de batua cuando el
// Hiztegia difiere), el caso de cada complemento con su declinación y la frase; el
// caso abre su declinación y filtra la tabla, que se cruza con el auxiliar; #a-<verbo>
// entra directo en la ficha; el buscador de formas enlaza a la tabla; en el móvil la
// tabla se desplaza sola, sin desbordar la página. Con GA_SHOTS=<carpeta> guarda capturas.
import path from 'path';

export default async function(t){
  const shots = process.env.GA_SHOTS;
  const p = await t.tab({ width: 1280, height: 900 });
  const J = async expr => JSON.parse(await p.ev('JSON.stringify(' + expr + ')'));
  const rows = `[...document.querySelectorAll('#akTable tbody tr[data-id]')].map(r => r.dataset.id)`;

  // ── entrada en la pestaña
  await p.go(t.base + '/gramatika.html#aditzak', 2000);
  const d0 = await J(`({ vis: !document.getElementById('v-aditzak').hidden, bil: document.getElementById('v-bilatu').hidden, tab: (document.querySelector('.gb-tabs a[aria-current]') || {}).dataset.v,
    rows: ${rows}.length, withO: ADITZ_KASUAK.aditzak.filter(v => v.o).length, total: ADITZ_KASUAK.aditzak.length, heads: [...document.querySelectorAll('#akTable .kh')].map(b => b.textContent).join(' '),
    count: document.getElementById('akCount').textContent, panel: document.getElementById('akPanel').children.length })`);
  t.ok(d0.vis && d0.bil && d0.tab === 'aditzak', '#aditzak abre la pestaña nueva y deja las otras dos ocultas');
  t.ok(d0.rows === d0.withO && d0.withO >= 80 && d0.total === 385, 'sin filtros: los ' + d0.withO + ' verbos con complementos de los ' + d0.total + ' del Hiztegia (' + d0.count + ')');
  t.ok(d0.heads === 'NOR NORK NORI NOREN NOREKIN NORENTZAT -Z NON NORA NONDIK NORENGANA' && d0.panel === 0, 'once columnas de casos, agrupadas como en Kasuen zuhaitza, y sin ficha abierta');
  if (shots) await p.shot(path.join(shots, 'tabla.png'));

  // ── buscar en castellano y elegir el verbo
  await p.ev(`(() => { const q = document.getElementById('aq'); q.value = 'esperar'; q.dispatchEvent(new Event('input')); })()`); await p.sleep(100);
  const s1 = await J(rows);
  t.ok(s1.includes('a-itxaron') && s1.includes('a-itxoin') && s1.includes('a-espero-izan'), 'escribir «esperar» busca en los 385 verbos: itxaron, itxoin, espero izan… (' + s1.join(', ') + ')');
  await p.ev(`(() => { const q = document.getElementById('aq'); q.value = 'itxaron'; q.dispatchEvent(new Event('input')); q.dispatchEvent(new Event('change')); })()`); await p.sleep(200);
  const f1 = await J(`(() => { const f = document.getElementById('akFitxa'); const o = f && f.querySelector('.ak-o'); return { h: f && f.querySelector('h2').textContent, b: [...(f ? f.querySelectorAll('.ak-b.m') : [])].map(x => x.textContent),
    note: (f.querySelector('.ak-note') || {}).textContent || '', k: o && o.querySelector('.kb').textContent, mark: o && o.querySelector('mark.f').textContent, dc: o && o.querySelector('.dc').textContent,
    itb: !!(o && o.querySelector('.itb-claude')), eeh: /EEH/.test(f.textContent), hash: location.hash, on: (document.querySelector('#akTable tr.on') || {}).dataset?.id }; })()`);
  t.ok(f1.h === 'itxaron' && f1.b.join() === 'NOR-NORI-NORK' && /Hiztegia lo marca NOR-NORI/.test(f1.note) && f1.eeh, 'itxaron: auxiliar de batua NOR-NORI-NORK, con el aviso de que el Hiztegia dice NOR-NORI y el dato del EEH');
  t.ok(f1.k === 'NORI' && f1.mark === 'lagunari' && /sing\. lagunari · pl\. lagunei/.test(f1.dc) && f1.itb, 'el complemento: NORI, la palabra resaltada en la frase, su declinación (lagunari · lagunei) y la marca ⚠ Claude');
  t.ok(f1.hash === '#a-itxaron' && f1.on === 'a-itxaron', 'la dirección pasa a #a-itxaron y la fila queda marcada');
  if (shots) await p.shot(path.join(shots, 'ficha-itxaron.png'));

  // ── el caso: su declinación y el filtro (sin el texto del buscador, que también filtra)
  await p.ev(`(() => { const q = document.getElementById('aq'); q.value = ''; q.dispatchEvent(new Event('input')); })()`); await p.sleep(100);
  await p.ev(`document.querySelector('#akFitxa .ak-o .kb').click()`); await p.sleep(200);
  const k1 = await J(`(() => { const c = document.getElementById('akKasua'); const r = [...document.querySelectorAll('#akTable tbody tr[data-id]')];
    const col = [...document.querySelectorAll('#akTable .kh')].findIndex(b => b.dataset.k === 'nori') + 2;
    return { h: c && c.querySelector('h3').textContent, suf: c && c.querySelector('table').textContent, pressed: document.querySelector('#akKasuak [data-k="nori"]').getAttribute('aria-pressed'),
      n: r.length, all: r.every(x => x.children[col].children.length > 0), fitxa: !!document.getElementById('akFitxa') }; })()`);
  t.ok(k1.h === 'dativo' && /-ari/.test(k1.suf) && /-ei/.test(k1.suf) && k1.fitxa, 'tocar NORI abre su declinación (dativo: -ari / -ei) debajo de la ficha');
  t.ok(k1.pressed === 'true' && k1.n > 20 && k1.all, 'y la tabla se queda con los ' + k1.n + ' verbos que llevan NORI');

  // ── cruzar caso y auxiliar
  await p.ev(`document.querySelector('#akKasuak [data-k="norekin"]').click()`); await p.sleep(100);
  await p.ev(`document.querySelector('#akMarkoak [data-m="nork"]').click()`); await p.sleep(100);
  const x1 = await J(`({ ids: ${rows}, aux: [...document.querySelectorAll('#akTable tbody tr[data-id]')].map(r => r.children[1].textContent) })`);
  t.ok(x1.ids.includes('a-hitz-egin') && x1.ids.includes('a-ordaindu') && !x1.ids.includes('a-ezkondu') && x1.aux.every(a => /^NOR-NORK/.test(a)), 'NOREKIN + NOR-NORK: hitz egin, ordaindu… y no ezkondu, que es NOR (' + x1.ids.length + ' verbos)');
  await p.ev(`document.querySelector('#akMarkoak [data-m="nor"]').click()`); await p.sleep(100);
  const x2 = await J(rows);
  t.ok(x2.includes('a-ezkondu') && x2.includes('a-mintzatu') && !x2.includes('a-hitz-egin'), 'NOREKIN + NOR: ezkondu, mintzatu… (' + x2.join(', ') + ')');
  await p.ev(`document.querySelector('#akKasuak [data-k=""]').click(); document.querySelector('#akMarkoak [data-m=""]').click()`); await p.sleep(100);

  // ── los 385 y una casilla de la tabla
  await p.ev(`(() => { const q = document.getElementById('aq'); q.value = ''; q.dispatchEvent(new Event('input')); const a = document.getElementById('akAll'); a.checked = true; a.dispatchEvent(new Event('change')); })()`); await p.sleep(150);
  t.ok((await J(rows)).length === 385, 'con «Los 385 verbos» salen todos');
  await p.ev(`document.querySelector('#akTable tr[data-id="a-joan"] .mo.k-norengana').click()`); await p.sleep(250);
  const j1 = await J(`({ h: document.querySelector('#akFitxa h2').textContent, on: (document.querySelector('#akFitxa .ak-o.on .kb') || {}).textContent, mark: (document.querySelector('#akFitxa .ak-o.on mark') || {}).textContent })`);
  t.ok(j1.h === 'joan' && j1.on === 'NORENGANA' && j1.mark === 'medikuarengana', 'la casilla -gana de joan abre su ficha con ese complemento resaltado (medikuarengana)');

  // ── entrada directa y el buscador de formas
  await p.go(t.base + '/gramatika.html#a-pentsatu', 1800);
  const d1 = await J(`({ vis: !document.getElementById('v-aditzak').hidden, h: (document.querySelector('#akFitxa h2') || {}).textContent, mark: (document.querySelector('#akFitxa mark.f') || {}).textContent, ok: ARMAIRUA_HASH_OK('a-pentsatu') && !ARMAIRUA_HASH_OK('a-no-existe') })`);
  t.ok(d1.vis && d1.h === 'pentsatu' && d1.mark === 'zutaz' && d1.ok, '#a-pentsatu entra directo en la ficha (zutaz pentsatu) y solo valen anclas de verbos que existen');
  await p.go(t.base + '/gramatika.html', 1500);
  await p.ev(`(() => { const q = document.getElementById('q'); q.value = 'itxaron'; q.dispatchEvent(new Event('input')); })()`); await p.sleep(150);
  const h1 = await J(`({ vis: !document.getElementById('akHit').hidden, href: (document.querySelector('#akHit a') || {}).getAttribute?.('href'), txt: document.getElementById('akHit').textContent, cards: document.querySelectorAll('#results .card').length })`);
  t.ok(h1.vis && h1.href === '#a-itxaron' && /NORI/.test(h1.txt), 'en el buscador de formas, «itxaron» avisa de la tabla: itxaron · NORI (' + h1.txt + ')');
  await p.ev(`document.querySelector('#akHit a').click()`); await p.sleep(300);
  t.ok(await p.ev(`!document.getElementById('v-aditzak').hidden && document.querySelector('#akFitxa h2').textContent === 'itxaron'`), 'y el enlace lleva a su ficha');
  t.ok(p.errs.length === 0, 'sin errores en la consola' + (p.errs.length ? ': ' + p.errs.join(' | ') : ''));
  await p.close();

  // ── móvil
  const m = await t.tab({ width: 390, height: 844, mobile: true });
  await m.go(t.base + '/gramatika.html#a-joan', 2000);
  const mv = JSON.parse(await m.ev(`JSON.stringify({ sw: document.scrollingElement.scrollWidth, iw: innerWidth, tw: document.querySelector('.ak-wrap').scrollWidth, cw: document.querySelector('.ak-wrap').clientWidth, h: (document.querySelector('#akFitxa h2') || {}).textContent })`));
  t.ok(mv.sw <= mv.iw && mv.tw > mv.cw && mv.h === 'joan', 'en el móvil la página no se desborda (' + mv.sw + ' px) y la tabla se desplaza dentro de su caja (' + mv.tw + ' de ' + mv.cw + ' px)');
  if (shots) await m.shot(path.join(shots, 'movil-joan.png'));
  t.ok(m.errs.length === 0, 'móvil: sin errores en la consola' + (m.errs.length ? ': ' + m.errs.join(' | ') : ''));
  await m.close();
}
