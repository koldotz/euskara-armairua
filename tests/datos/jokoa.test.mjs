// Jokoa · orokorra (armairua-jokoa-data.js + armairua-jokoa-motorra.js): el banco
// solo trae frases de las fuentes indexadas (Mintzamena, Ostalaritza y los
// documentos de Hitz-motorra) con su traducción marcada; las piezas y las
// tablas de formas cuadran; cada juego y nivel da preguntas válidas con todos
// los filtros, deprisa; la respuesta buena se corrige como buena; y la lista de
// preparación pasa de ⬜ a ◐ y a ✓ con la regla escrita (5 intentos, 80 %).
import fs from 'fs';
import path from 'path';
import vm from 'vm';

export default async function(t){
  const R = f => fs.readFileSync(path.join(t.root, f), 'utf8');
  const c = {}; c.window = c; vm.createContext(c);
  for (const f of ['armairua-jokoa-data.js', 'armairua-jokoa-motorra.js', 'armairua-a1-mintzamena-data.js', 'armairua-a2-ostalaritza-data.js', 'armairua-hitz-esaldiak.js']) vm.runInContext(R(f), c, { filename: f });
  { const a1 = R('a1.html'), i = a1.indexOf('window.MZ = (function(){'); vm.runInContext(a1.slice(i, a1.indexOf('</script>', i)), c); }
  const D = c.JOKOA_DATA;
  const clean = s => String(s == null ? '' : s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  // ── procedencia
  const mz = new Set(c.MZ.pairs.filter(p => !p.w).map(p => clean(p.eu)));
  const os = new Set(); c.A2_OSTALARITZA.units.forEach(u => (u.dial || []).forEach(d => { if (Array.isArray(d) && typeof d[1] === 'string') os.add(clean(d[1])); }));
  const dok = new Map(); for (const ts of Object.values(c.HITZ_ESALDIAK.e)) for (const arr of Object.values(ts)) arr.forEach(f => dok.set(clean(f[0]), f));
  const lost = D.S.filter(s => { const g = D.I[s[3]][2]; return g === 'mz' ? !mz.has(s[0]) : g === 'os' ? !os.has(s[0]) : g === 'dok' ? !dok.has(s[0]) : true; });
  t.ok(D.I.every(x => ['mz', 'os', 'dok'].includes(x[2])), 'las frases vienen solo de Mintzamena, Ostalaritza y los documentos de Hitz-motorra (' + D.I.length + ' fuentes)');
  t.ok(!lost.length, `cada una de las ${D.S.length} frases está tal cual en su fuente` + (lost.length ? ' — no encontradas: ' + lost.slice(0, 3).map(s => s[0]).join(' | ') : ''));
  const badCl = D.S.filter(s => D.I[s[3]][2] === 'dok' && (dok.get(s[0])[4] === 1) !== (s[2] === 1));
  t.ok(!badCl.length && D.S.filter(s => D.I[s[3]][2] !== 'dok').every(s => s[2] === 0), 'la marca ⚠ de traducción de Claude coincide con la de Hitz-motorra, y las de los libros no la llevan');
  t.ok(D.V.every(v => v[1] && ['bk', 'mz', 'os'].includes(v[6]) && (v[6] === 'bk' ? v[2] === 1 : v[2] === 0)), `las ${D.V.length} palabras traen traducción; las del Hiztegia van marcadas como de Claude`);

  // ── piezas y tablas
  const okText = D.A.every((a, si) => !a || a.map(p => p[0] + p[4]).join(' ').toLowerCase() === D.S[si][0].toLowerCase().replace(/^[¿¡]/, ''));
  t.ok(okText, 'las piezas de cada frase vuelven a dar la frase exacta');
  const refsOk = D.A.every(a => !a || a.every(p => p.length < 6 || (p[1] === 'aditza' ? !!D.VT[p[5]] : !!D.FT[p[5]])) && a.every(p => p[1] !== 'aux' || typeof p[3] === 'number'));
  t.ok(refsOk, 'cada pieza apunta a una tabla de formas o de verbo que existe, y cada auxiliar a su fila de la tabla');
  const E = c.JOKOA_MOTORRA.sortu(D);
  const decOk = D.A.every(a => !a || a.every(p => p.length < 6 || p[1] === 'aditza' || E.formak(p[5]).some(o => o.f.toLowerCase() === p[0].toLowerCase())));
  t.ok(decOk, 'la forma de cada nombre declinado está en su tabla (las ' + D.FT.length + ' tablas se leen bien)');
  t.ok(D.J.var.every(([si, vs]) => vs.every(v => D.A[si] && D.A[si][v[0]] && v[1].toLowerCase() !== D.A[si][v[0]][0].toLowerCase())), 'las variantes con error cambian de verdad una pieza de su frase');

  // ── lo que el analizador lee mal y el banco deja fuera
  const POST = /^(arte|gabe|buruz|aurrean|ondoan|gainean|artean|bezala|baino)$/i;
  const LEX = /^(begira|orduan|moduan|pozik|aldiz|mesedez|faborez|kontuz|adibidez|izenean|dudan|duen)$/i;
  const caseBad = [];
  D.A.forEach((a, si) => a && a.forEach((p, j) => {
    if (p.length < 6 || p[1] === 'aditza') return;
    if (LEX.test(p[0])) caseBad.push(p[0] + ' (' + D.S[si][0] + ')');
    else if (a[j + 1] && POST.test(a[j + 1][0])) caseBad.push(p[0] + ' ' + a[j + 1][0]);
  }));
  t.ok(!caseBad.length, 'sin preguntas de caso en formas fijas (begira, orduan, mesedez…) ni delante de una posposición (ostegunera arte)' + (caseBad.length ? ' — ' + caseBad.slice(0, 4).join(' | ') : ''));
  const zuen = []; D.A.forEach((a, si) => a && a.forEach((p, j) => { if (/^zuen$/i.test(p[0]) && a[j - 1] && a[j - 1][1] === 'aditza' && p[1] !== 'aux') zuen.push(D.S[si][0]); }));
  t.ok(!zuen.length, '«zuen» detrás del verbo es el auxiliar («jo zuen»), no «vuestro»' + (zuen.length ? ' — ' + zuen[0] : ''));
  const denBad = D.J.den.filter(([si, vj, aj]) => { const a = D.A[si]; if (aj < 0) return false; const lo = Math.min(vj, aj), hi = Math.max(vj, aj);
    return a.slice(lo + 1, hi).some(p => p[1] === 'aux') || (aj < vj && !(a[aj - 1] && /^ez$/i.test(a[aj - 1][0]))); });
  t.ok(!denBad.length, `Denbora-makina: el auxiliar de cada verbo es el suyo (detrás, o delante solo con «ez»), en las ${D.J.den.length} frases` + (denBad.length ? ' — ' + D.S[denBad[0][0]][0] : ''));
  const kopBad = D.J.rol.filter(([si, j, r]) => { const a = D.A[si]; return r === 'subj' && a[j][1].replace('+', '') === 'nor' && !a.some(p => p[1] === 'aditza' && !/^izan/i.test(p[0]) && !/(t|tz)e(a|ak|ko|ra|an|ari|rik)$/i.test(p[0])) && a.filter(p => p[1] === 'aux').length === 1 && (D.AX[a.find(p => p[1] === 'aux')[3]] || [])[1] === 'nor' && !(D.AX[a.find(p => p[1] === 'aux')[3]] || [])[7]; });   // dago, dabil: no son copulativas
  t.ok(!kopBad.length, 'Sailkatu · función: en las copulativas el NOR no se da como sujeto (puede ser el atributo)' + (kopBad.length ? ' — ' + D.S[kopBad[0][0]][0] : ''));

  // ── preguntas
  const lc = s => String(s).toLowerCase(), probs = [];
  let n = 0, slow = 0;
  for (const maila of ['A1', 'A2', 'B1']) for (const it of ['denak', 'mz', 'os', 'dok', 'bk']) {
    E.iragazi({ maila, iturria: it });
    for (const j of E.JOKOAK) for (const lv of [0, 1, 2]) {
      const cnt = E.zenbat(j.id, lv);
      for (let k = 0; k < Math.min(cnt, 25); k++) {
        const t0 = performance.now(), q = E.galdera(j.id, lv); if (performance.now() - t0 > 20) slow++;
        n++;
        const w = `${maila}/${it}/${j.id}${lv}`;
        if (!q) { probs.push(w + ' sin pregunta'); break; }
        let right;
        if (q.mota === 'aukera') { const o = q.aukerak.map(lc); if (new Set(o).size !== o.length) probs.push(w + ' opciones repetidas'); right = q.ok; }
        else if (q.mota === 'egia') right = q.ok;
        else if (q.mota === 'idatzi') right = q.ok[0];
        else if (q.mota === 'ordenatu') right = q.toks;
        else if (q.mota === 'lotu') { right = q.pairs.map(() => true); if (new Set(q.pairs.map(p => lc(p.l))).size !== q.pairs.length || new Set(q.pairs.map(p => lc(p.r))).size !== q.pairs.length) probs.push(w + ' parejas repetidas'); }
        else if (q.mota === 'zuhaitza') right = { fam: q.ok.fam, k: q.ok.k, z: q.ok.z };
        else if (q.mota === 'adarra') right = { g: Object.keys(q.taula).find(g => lc(q.taula[g]) === lc(q.ok.f)) };
        else if (q.mota === 'puzzlea') right = q.chips.map(ch => ({ f: ch.ok, ok: ch.ok }));
        if (!E.zuzendu(q, right).ok) probs.push(w + ' la respuesta buena no se acepta (' + q.mota + ')');
      }
    }
  }
  E.iragazi({ maila: 'B1', iturria: 'denak' });
  const empty = E.JOKOAK.flatMap(j => [0, 1, 2].filter(lv => !E.zenbat(j.id, lv)).map(lv => j.id + lv));
  t.ok(!empty.length, 'con todas las fuentes, los 11 juegos tienen preguntas en sus tres niveles' + (empty.length ? ' — vacíos: ' + empty.join(', ') : ''));
  t.ok(!probs.length, `${n} preguntas de todos los juegos, niveles y filtros: opciones sin repetir y la respuesta buena aceptada` + (probs.length ? ' — ' + [...new Set(probs)].slice(0, 4).join(' | ') : ''));
  t.ok(slow === 0, 'cada pregunta se monta en menos de 20 ms (sin análisis en el navegador)');
  const ks = new Set(E._pool('sailkatu', 0).map(s => s.k));
  t.ok(['nor', 'nork', 'nori', 'noren', 'norekin', 'norentzat', 'zerez', 'non', 'nongo', 'nondik', 'nora', 'norako', 'norengan', 'norengana', 'norengandik', 'rik'].every(k => ks.has(k)), 'Sailkatu · Erraza tiene formas sueltas de los 16 casos que se ven sin frase (MUGAGABE sale en frase)');

  // ── la lista de preparación
  let st = E.fix(null);
  const q = E.galdera('sailkatu', 1, { fokua: 'k:nora' });
  t.ok(q && q.tags.includes('k:nora'), 'se puede pedir una pregunta de un elemento concreto (NORA)');
  st = E.erregistratu(st, q, { ok: true });
  let row = () => E.zerrenda(st).kasuak.flatMap(f => f.rows).find(r => r.tag === 'k:nora');
  t.ok(row().st === '◐' && row().n === 1, 'tras un intento, NORA queda en marcha (◐)');
  for (let i = 0; i < 4; i++) st = E.erregistratu(st, q, { ok: true });
  t.ok(row().st === '✓', 'cinco aciertos: NORA dominado (✓)');
  st = E.erregistratu(st, q, { ok: false }); st = E.erregistratu(st, q, { ok: false });
  t.ok(row().st === '◐' && row().bai === 5 && row().azk === 7, 'dos fallos lo bajan a ◐ (5 de los 7 últimos < 80 %)');
  const z = E.zerrenda(st);
  t.ok(z.kasuak.length === 5 && z.aditza.length === 3 && z.esaldia.length === 5 && z.eremuak.length > 10 && z.iturriak.length === D.I.length, 'la lista tiene casos (5 familias), verbo, frase, campos por nivel y fuentes');
  t.ok(z.iturriak.find(r => r.tag === 'i:' + D.I[D.S[q.info.si][3]][0]).ondo === 1, 'la frase acertada cuenta en su fuente');
  t.ok(!JSON.stringify(st).match(/xp|izarra|domina|badge|streak/i), 'el progreso no guarda puntos, rachas ni insignias');
  const plan = E.plana('azterketa', st);
  t.ok(plan.length >= 15, 'el saio de examen mezcla ' + plan.length + ' preguntas de juegos distintos');
}
