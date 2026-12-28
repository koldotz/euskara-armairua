// Nire mapa (armairua-mapa.js): reúne por concepto lo que guardan las herramientas.
// Comprueba que estén todos los conceptos ya integrados (17 casos, el verbo, los 20
// temas de Geruzak, la frase y la hora, los temas de palabras y las 47 situaciones
// de Mintzamena); que sin progreso todo salga «sin empezar»; las cinco reglas de
// color con cada fuente (Jokoa con su misma regla de dominado, los pesos de fallos,
// Lan-mahaia por tema y por situación, el plan y las tarjetas con sus fichas
// compartidas); y que cada casilla enlace a algo que existe.
import fs from 'fs';
import path from 'path';
import vm from 'vm';

export default async function(t){
  const R = f => fs.readFileSync(path.join(t.root, f), 'utf8');
  const c = {}; c.window = c; vm.createContext(c);
  for (const f of ['armairua-jokoa-data.js', 'armairua-orduak.js', 'armairua-jokoa-motorra.js', 'armairua-a1-plan.js', 'armairua-a1-data.js', 'armairua-a1-mintzamena-data.js', 'armairua-mapa.js'])
    vm.runInContext(R(f), c, { filename: f });
  vm.runInContext('this.A1_PLAN = A1_PLAN; this.A1_DATA = A1_DATA; this.A1_MINTZAMENA = A1_MINTZAMENA;', c);
  const M = c.MAPA, E = c.JOKOA_MOTORRA.sortu(c.JOKOA_DATA), KAT = JSON.parse(R('lan-mahaia/katalogoa.json'));
  const run = (o = {}) => M.kalkulatu({
    jokoa: E.zerrenda(o.jst || null), pisuak: o.pis || {},
    lanmahaia: { items: KAT.items, done: o.lm || {} },
    plana: { P: c.A1_PLAN, done: o.plan || {} },
    hiztegia: { D: c.A1_DATA, st: o.hz || {} },
    mintzamena: { M: c.A1_MINTZAMENA, done: o.mz || {} }
  });
  const all = r => r.taldeak.flatMap(tl => tl.azpi.flatMap(a => a.kontzeptuak));
  const get = (r, id) => all(r).find(k => k.id === id);

  // ── todo lo integrado, y vacío sin progreso
  const r0 = run(), ids = r0.taldeak.map(tl => tl.id);
  t.ok(ids.join() === 'kasuak,aditza,gramatika,esaldia,hitzak,mintzamena', 'seis grupos en orden (' + ids.join(', ') + ')');
  const n = id => r0.taldeak.find(tl => tl.id === id).azpi.reduce((s, a) => s + a.kontzeptuak.length, 0);
  t.ok(n('kasuak') === 17 && n('aditza') === 21 && n('gramatika') === 20, 'los 17 casos, 21 piezas del verbo (tiempos, marcos, personas y lokuzioak) y los 20 temas de Geruzak');
  t.ok(n('mintzamena') === 47, 'las 47 situaciones de Mintzamena (' + n('mintzamena') + ')');
  const temas = r0.taldeak.find(tl => tl.id === 'hitzak').azpi.filter(a => /^Hiztegia A1/.test(a.eu)).reduce((s, a) => s + a.kontzeptuak.length, 0);
  t.ok(temas === c.A1_DATA.t.length, 'cada tema de las tarjetas del A1 tiene su casilla (' + temas + ' de ' + c.A1_DATA.t.length + ')');
  t.ok(r0.hutsik && r0.laburpena.hasi === r0.guztira && r0.guztira > 150, 'sin progreso, los ' + r0.guztira + ' conceptos salen «sin empezar» y el mapa avisa de que está vacío');
  t.ok(new Set(all(r0).map(k => k.id)).size === r0.guztira, 'cada concepto tiene un id propio');

  // ── Jokoa: la misma regla que su lista de preparación
  const jst = { el: { 'k:nor': '6|111111', 'k:nork': '3|101', 'k:nori': '5|10100', 't:oa': '9|11111111' }, w: {}, s: {} };
  const z = E.zerrenda(jst), r1 = run({ jst });
  const rows = z.kasuak.flatMap(f => f.rows).concat(z.aditza.flatMap(g => g.rows));
  const same = rows.every(row => { const k = get(r1, row.tag); return row.st === '✓' ? k.egoera === 'finkatu' : row.st === '◐' ? ['lantzen', 'zail'].includes(k.egoera) : k.egoera === 'hasi'; });
  t.ok(same, 'lo dominado en Jokoa sale asentado, lo empezado practicando (o resistiéndose) y lo demás sin empezar');
  t.ok(get(r1, 'k:nor').egoera === 'finkatu' && get(r1, 'k:nork').egoera === 'lantzen' && get(r1, 'k:nori').egoera === 'zail', 'NOR asentado (6 de 6), NORK practicando (3 respuestas) y NORI se resiste (2 de 5)');
  t.ok(get(r1, 'k:nor').lotura === 'kasuen-zuhaitza.html#nor' && /Jokoa: 6 respuestas/.test(get(r1, 'k:nor').iturriak[0]), 'la ficha dice de dónde sale el color y enlaza al caso en Kasuen zuhaitza');

  // ── pesos de fallos (Sarea mintzatzen, Lan-mahaia, Jokoa)
  const r2 = run({ jst, pis: { k: { nor: 2.5, noren: 1 }, g: { 15: 2 } } });
  t.ok(get(r2, 'k:nor').egoera === 'zail', 'con 2 o más fallos pendientes, hasta lo dominado en Jokoa sale «se resiste»');
  t.ok(get(r2, 'k:noren').egoera === 'lantzen' && get(r2, 'g:15').egoera === 'zail', 'un fallo pendiente sin más datos es «practicando»; un tema con 2 fallos se resiste');

  // ── Lan-mahaia por tema de Geruzak y por situación de Mintzamena
  const t10 = KAT.items.filter(i => (i.tp || []).includes(10)).slice(0, 2), lm = {};
  t10.forEach(i => { lm[i.id] = { ok: 3, n: 3 }; });
  lm['mz:o01:1'] = { ok: 1, n: 1 }; lm['idatzi'] = { ok: 2, n: 3 }; lm['no-existe'] = { ok: 1, n: 1 };
  const r3 = run({ lm });
  t.ok(get(r3, 'g:10').egoera === 'finkatu' && /Lan-mahaia: 2 ejercicios, 6 de 6/.test(get(r3, 'g:10').iturriak.join()), '§10 UKAN: 6 huecos de 6 en 2 ejercicios → asentado');
  t.ok(get(r3, 'mz:o01').egoera === 'lantzen', 'el ejercicio de Mintzamena cuenta en su situación (o01)');
  t.ok(all(r3).filter(k => k.egoera !== 'hasi').length === all(r3).filter(k => k.iturriak.length).length, 'las claves que no son ejercicios del catálogo no colorean nada');

  // ── el plan: teoría = visto; ejercicio del día = practicando en sus temas
  const d8 = c.A1_PLAN.days.findIndex(d => d.n === 8), tasks = c.A1_PLAN.days[d8].tasks;
  const iT = tasks.findIndex(x => x.k === 'teoria'), iA = tasks.findIndex(x => x.k === 'ariketa');
  const r4 = run({ plan: { [d8 + '-' + iT]: true } }), r5 = run({ plan: { [d8 + '-' + iT]: true, [d8 + '-' + iA]: true } });
  t.ok(get(r4, 'g:10').egoera === 'ikusi' && get(r4, 'g:9').egoera === 'hasi', 'la teoría del día 8 deja §10 en «visto», y nada más');
  t.ok(get(r5, 'g:10').egoera === 'lantzen', 'con el ejercicio del día hecho, §10 pasa a «practicando»');

  // ── tarjetas: las palabras repetidas comparten ficha; caja 3 o más = asentada
  const W = c.A1_DATA.w, key = w => w.eu.toLowerCase().trim() + '|' + w.es.toLowerCase().trim(), first = {};
  let dup = null; for (const w of W) { const k = key(w); if (first[k] != null && W[first[k]].t !== w.t) { dup = [W[first[k]], w]; break; } if (first[k] == null) first[k] = w.i; }
  const hz = {}; if (dup) hz[dup[0].i] = { b: 3, lp: 0 };
  const r6 = run({ hz });
  t.ok(dup && get(r6, 'hz:' + dup[1].t).iturriak.length && get(r6, 'hz:' + dup[0].t).lab.startsWith('1 /'), 'una palabra en dos temas («' + (dup && dup[0].eu) + '») cuenta en los dos con una sola ficha');
  const st0 = {}; W.filter(w => w.t === 0).forEach(w => { const k = first[key(w)]; st0[k] = { b: 4, lp: 0 }; });
  t.ok(get(run({ hz: st0 }), 'hz:0').egoera === 'finkatu', 'un tema con todas sus palabras en caja 3 o más sale asentado');
  const hard = {}; W.filter(w => w.t === 1).slice(0, 8).forEach(w => { hard[first[key(w)]] = { b: 1, lp: 3 }; });
  t.ok(get(run({ hz: hard }), 'hz:1').egoera === 'zail', 'muchas palabras difíciles (falladas 2 o más veces) → el tema se resiste');

  // ── cada casilla enlaza a algo que existe
  const kz = JSON.parse(R('kasuen-zuhaitza.html').match(/<script type="application\/json" id="kasuak-data">([\s\S]*?)<\/script>/)[1]).CASES.map(x => x.id);
  const ger = R('geruzak.html'), mzIds = new Set(c.A1_MINTZAMENA.b.flatMap(b => b.s.map(s => s.id)));
  const badL = all(r0).filter(k => {
    const [file, h] = k.lotura.split('#');
    if (!fs.existsSync(path.join(t.root, file))) return true;
    if (file === 'kasuen-zuhaitza.html') return !kz.includes(h);
    if (file === 'geruzak.html') return !ger.includes('<section id="' + h + '">');
    if (file === 'a1.html') return !(h === 'hiztegia' || (h.startsWith('mz-') && mzIds.has(h.slice(3))));
    if (file === 'jokoa.html') return h !== 'prestaketa';
    if (file === 'hitz-motorra.html') return h !== 'mapa';
    return true;
  });
  t.ok(!badL.length, 'las ' + r0.guztira + ' casillas enlazan a una página y un ancla que existen' + (badL.length ? ' — mal: ' + badL.slice(0, 3).map(k => k.id + '→' + k.lotura).join(' | ') : ''));
}
