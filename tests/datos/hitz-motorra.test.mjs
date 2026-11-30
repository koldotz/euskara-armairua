// Hitz-motorra (armairua-hitz-motorra.js): el universo de palabras une las tres
// listas sin perder ninguna; los grupos por faceta cuadran con el Hiztegia; la
// ruta reparte cada palabra una sola vez, en orden A1 → A2 → B1; y el repaso
// espaciado sigue sus intervalos.
import fs from 'fs';
import path from 'path';
import vm from 'vm';

export default async function(t){
  const R = f => fs.readFileSync(path.join(t.root, f), 'utf8');
  const c = {}; c.window = c; vm.createContext(c);
  for (const f of ['armairua-a1-data.js', 'armairua-a2-ostalaritza-data.js', 'armairua-hitz-motorra.js']) vm.runInContext(R(f), c);
  const H = c.HITZ_MOTORRA, hz = JSON.parse(R('bakarka-hiztegia.json'));
  const U = H.eraiki(hz, c.A1_DATA, c.A2_OSTALARITZA);
  const n = H.norm, forms = new Set(U.W.map(w => n(w.eu)));

  // ── universo
  const a1 = c.A1_DATA.w.map(w => n(w.eu)), a2 = [];
  c.A2_OSTALARITZA.units.forEach(u => (u.hz || []).forEach(g => g[2].forEach(x => a2.push(n(x[0])))));
  const lost = [...a1, ...a2, ...hz.entries.map(e => n(e.eu))].filter(w => !forms.has(w));
  t.ok(!lost.length, `las ${U.W.length} fichas cubren todas las palabras de las tres listas (${forms.size} formas distintas)` + (lost.length ? ' — faltan: ' + lost.slice(0, 5).join(', ') : ''));
  t.ok(U.W.filter(w => !w.catInf).length === new Set(hz.entries.map(e => e.cat + ':' + n(e.eu))).size, 'cada entrada del Hiztegia es una ficha con su categoría real');
  t.ok(U.W.every(w => w.catInf === !w.e), 'solo las palabras sin Hiztegia llevan categoría deducida, y ninguna tiene formas inventadas');
  t.ok(U.W.every(w => H.KATS.includes(w.cat) && H.ETAPAK.includes(w.etapa)), 'toda ficha tiene una categoría conocida y una etapa A1, A2 o B1');
  t.ok(U.W.filter(w => w.etapa === 'A1').every(w => w.it.includes('A1')), 'la etapa A1 es exactamente la lista A1');

  // ── facetas
  const verbs = U.W.filter(w => w.cat === 'ad');
  const aux = H.taldekatu(U, verbs, 'aux'), get = id => (aux.find(g => g.id === id) || { words:[] }).words;
  t.ok(aux.reduce((s, g) => s + g.words.length, 0) === verbs.length, 'cada verbo cae en un solo grupo de auxiliar');
  t.ok(get('nor').every(w => w.e.aux.join() === 'nor') && get('nork').every(w => w.e.aux.join() === 'nork'), 'intransitivos = solo NOR y transitivos = solo NOR-NORK, según el Hiztegia');
  t.ok(get('dio').every(w => w.e.aux.includes('dio')) && get('bi').every(w => w.e.aux.includes('nor') && w.e.aux.includes('nork')), 'ditransitivos llevan dio y «los dos auxiliares» llevan nor y nork');
  t.ok(get('ez').every(w => w.catInf), 'sin auxiliar solo quedan verbos de las listas A1/A2 que no están en el Hiztegia');
  for (const k of H.KATS) {
    const ws = U.W.filter(w => w.cat === k);
    for (const [f] of H.fazetak(k)) {
      const gs = H.taldekatu(U, ws, f), seen = new Set(gs.flatMap(g => g.words.map(w => w.k)));
      if (seen.size !== ws.length) { t.ok(false, `${k} · ${f}: hay palabras fuera de los grupos`); break; }
    }
  }
  t.ok(true, 'en todas las categorías y facetas, cada palabra aparece en algún grupo');

  // ── ruta
  for (const egunak of [30, 7, 60]) {
    const p = H.plana(U.W, { hasi:'2026-12-01', egunak });
    const all = p.egunak.flatMap(d => d.hitzak);
    t.ok(p.egunak.length === egunak && all.length === U.W.length && new Set(all).size === all.length, `${egunak} días: cada palabra una sola vez (${p.eguneko} al día)`);
    const ord = p.egunak.map(d => H.ETAPAK.indexOf(d.etapa));
    t.ok(ord.every((v, i) => !i || v >= ord[i - 1]), `${egunak} días: las etapas van en orden A1 → A2 → B1`);
    t.ok(p.egunak.every(d => d.hitzak.every(k => U.by[k].etapa === d.etapa)), `${egunak} días: cada día solo tiene palabras de su etapa`);
  }
  const p30 = H.plana(U.W, { hasi:'2026-12-01', egunak:30 });
  t.ok(p30.egunak[0].data === '2026-12-01' && p30.egunak[29].data === '2026-12-30', 'las fechas de la ruta son días seguidos');
  const a1t = p30.egunak.filter(d => d.etapa === 'A1').flatMap(d => d.hitzak.map(k => U.by[k].a1t));
  t.ok(a1t.every((v, i) => !i || v >= a1t[i - 1]), 'el A1 sigue el orden de temas de la lista del curso');
  t.ok(p30.metak.A1.kop < p30.metak.A2.kop && p30.metak.A2.kop < p30.metak.B1.kop && p30.metak.B1.kop === U.W.length, 'los hitos A1 < A2 < B1 suman el total');
  const sin = H.plana(U.W, { hasi:'2026-12-01', egunak:30, kanpo:['atz', 'lek'] });
  t.ok(!sin.egunak.flatMap(d => d.hitzak).some(k => ['atz', 'lek'].includes(U.by[k].cat)), 'se pueden dejar fuera los sufijos y los lugares');

  // ── repaso espaciado
  const D = 86400000, ik = {};
  H.markatu(ik, 'x', true, 0); t.ok(ik.x.n === 1 && ik.x.d === D && ik.x.t === 0, 'primer acierto: repaso al día siguiente');
  H.markatu(ik, 'x', true, D); t.ok(ik.x.n === 2 && ik.x.d === 4 * D, 'segundo acierto: a los 3 días');
  H.markatu(ik, 'x', false, 4 * D); t.ok(ik.x.n === 0 && ik.x.d === 5 * D && ik.x.t === 0, 'un fallo vuelve a empezar y conserva la fecha en que se aprendió');
  t.ok(H.xp({ a:{ n:1 }, b:{ n:3 }, c:{ n:0 } }) === 10 + 20, 'experiencia: 10 por palabra sabida y 5 por cada repaso acertado');
}
