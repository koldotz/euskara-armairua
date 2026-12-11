// Jokoa · orokorra (armairua-jokoa-data.js + armairua-jokoa-motorra.js): el banco
// solo trae frases de las fuentes indexadas (Mintzamena, Ostalaritza y los
// documentos de Hitz-motorra) con su traducción marcada; las piezas y las
// tablas de formas cuadran; cada juego y nivel da preguntas válidas con todos
// los filtros, deprisa; la respuesta buena se corrige como buena; y la lista de
// preparación pasa de ⬜ a ◐ y a ✓ con la regla escrita (5 intentos, 80 %).
// Lokuzioak: las frases de Claude van fuera del banco de frases y con su marca;
// cada auxiliar bueno es del marco de su lokuzio y los falsos no lo repiten;
// las formas del caso salen de las tablas. Hizkiak: cada respuesta de la rueda
// empieza por su letra (o la contiene) y la buena se acepta.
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
        else if (q.mota === 'hizkiak') right = q.letrak.map(L => ({ a: L.eu, ikusi: true }));
        if (!E.zuzendu(q, right).ok) probs.push(w + ' la respuesta buena no se acepta (' + q.mota + ')');
      }
    }
  }
  E.iragazi({ maila: 'B1', iturria: 'denak' });
  const empty = E.JOKOAK.flatMap(j => [0, 1, 2].filter(lv => !E.zenbat(j.id, lv)).map(lv => j.id + lv));
  t.ok(E.JOKOAK.length === 13 && !empty.length, 'con todas las fuentes, los 13 juegos tienen preguntas en sus tres niveles' + (empty.length ? ' — vacíos: ' + empty.join(', ') : ''));
  t.ok(!probs.length, `${n} preguntas de todos los juegos, niveles y filtros: opciones sin repetir y la respuesta buena aceptada` + (probs.length ? ' — ' + [...new Set(probs)].slice(0, 4).join(' | ') : ''));
  t.ok(slow === 0, 'cada pregunta se monta en menos de 20 ms (sin análisis en el navegador)');
  const ks = new Set(E._pool('sailkatu', 0).map(s => s.k));
  t.ok(['nor', 'nork', 'nori', 'noren', 'norekin', 'norentzat', 'zerez', 'non', 'nongo', 'nondik', 'nora', 'norako', 'norengan', 'norengana', 'norengandik', 'rik'].every(k => ks.has(k)), 'Sailkatu · Erraza tiene formas sueltas de los 16 casos que se ven sin frase (MUGAGABE sale en frase)');

  // ── Lokuzioak
  const LK = D.J.lok, sSet = new Set(D.S.map(s => s[0].toLowerCase()));
  const clS = LK.lag.filter(x => x[1] < 0).map(x => x[2].replace('___', D.AX[x[3]][0]));
  t.ok(clS.length > 40 && clS.every(s => !sSet.has(s.toLowerCase())) && LK.kas.every(k => !sSet.has(k[4].toLowerCase())), `Lokuzioak: las ${clS.length + LK.kas.length} frases de Claude no se mezclan con las de las fuentes (D.S sigue siendo solo de fuentes)`);
  const lagBad = LK.lag.filter(x => {
    const L = LK.L[x[0]], ok = D.AX[x[3]], fs = [x[3]].concat(x[4]).map(i => D.AX[i][0].toLowerCase());
    if (new Set(fs).size !== fs.length || x[4].length < 2) return true;
    if (x[1] >= 0) { const p = D.A[x[1]] && D.A[x[1]][x[2]]; if (!p || p[1] !== 'aux' || p[3] !== x[3]) return true; }
    else if (x[2].split('___').length !== 2) return true;
    if (L[3] === 'egon') return !(ok[7] === 'egon' || (ok[1] === 'nor' && !ok[7]));
    return !!ok[7] || L[7].split('|').indexOf(ok[1]) < 0;
  });
  t.ok(!lagBad.length, `Lokuzioak · Laguntzailea: en las ${LK.lag.length} frases el auxiliar bueno es del marco de su lokuzio (bizi naiz, maite dut, zain nago, amari deitu diot) y los falsos son otros` + (lagBad.length ? ' — ' + lagBad.slice(0, 3).map(x => LK.L[x[0]][0]).join(', ') : ''));
  t.ok(LK.lag.filter(x => x[1] >= 0).length >= 50, 'Lokuzioak · Laguntzailea: más de 50 frases reales de las fuentes (' + LK.lag.filter(x => x[1] >= 0).length + ')');
  const out = new Set(['ahal izan', 'ezin izan', 'atsegin izan', 'gogoko izan', 'begiko izan', 'hobe izan', 'itxaron', 'jarraitu', 'ikusi', 'begiratu']);
  t.ok(LK.lag.every(x => !out.has(LK.L[x[0]][0])), 'Lokuzioak · Laguntzailea: sin las lokuzioak de dos auxiliares (atsegin dut / atsegin zait…) ni los verbos que el Hiztegia marca mal (itxaron)');
  const kasBad = LK.kas.filter(k => { const fs = [k[2]].concat(k[3]).map(g => { const o = E.formak(k[1]).find(x => x.g === g); return o ? o.f.toLowerCase() : null; }); return fs.some(f => !f) || new Set(fs).size !== fs.length; });
  t.ok(!kasBad.length && LK.kas.length >= 25, `Lokuzioak · Kasua: las ${LK.kas.length} preguntas de caso tienen la forma buena y las falsas en la tabla del nombre, todas distintas`);
  E.iragazi({ maila: 'B1', iturria: 'denak' });
  let gBad = 0;
  for (let i = 0; i < 120; i++) {
    const q = E.galdera('lokuzioak', 0), L = LK.L.find(l => l[0] === q.eu);
    const right = q.gurpila.zer === 'zatia' ? q.aukerak[q.ok] + ' ' + q.gurpila.erdia : q.gurpila.erdia + ' ' + q.aukerak[q.ok];
    if (!L || right !== L[0]) gBad++;
    if (q.gurpila.zer === 'zatia') q.aukerak.forEach((p, k) => { if (k === q.ok) return; const o = LK.L.find(l => l[4] === p && l[5] === q.gurpila.erdia); if (o && o[1] === L[1]) gBad++; });
  }
  t.ok(!gBad, 'Lokuzioak · Gurpila: la pieza buena con el verbo del centro da la lokuzio pedida y ninguna otra opción significa lo mismo');
  // con una fuente, Gurpila usa las lokuzioak que salen en sus frases: también las que el analizador junta en una pieza («alde egin»)
  const att = it => { E.iragazi({ maila: 'B1', iturria: it }); return E.zenbat('lokuzioak', 0); };
  const nDok = att('dok'), nMz = att('mz'), dokL = new Set(LK.L.filter(l => l[9].split('|').includes('dok')).map(l => l[0]));
  t.ok(nDok >= 10 && nMz >= 8 && dokL.has('alde egin') && dokL.has('lan egin') && dokL.has('lo egin') && !dokL.has('lo egon') && !dokL.has('gauza izan'), `Lokuzioak · Gurpila con una fuente: ${nDok} preguntas con Dokumentuak y ${nMz} con Mintzamena; «Lo gutxi egiten du» cuenta como lo egin y no como lo egon`);
  E.iragazi({ maila: 'B1', iturria: 'denak' });

  // ── Hizkiak
  let hBad = [], hN = 0;
  for (const maila of ['A1', 'B1']) for (const it of ['denak', 'os']) {
    E.iragazi({ maila, iturria: it });
    for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 15; i++) {
      const q = E.galdera('hizkiak', lv); hN++;
      if (q.letrak.length < 20) hBad.push(`${maila}/${it}/${lv}: ${q.letrak.length} letras`);
      const seen = new Set();
      q.letrak.forEach(L => {
        const a = x => x.toLowerCase().replace(/\s+/g, '');
        if (L.ok.some(o => L.arau === 'hasi' ? a(o)[0] !== L.l : a(o).indexOf(L.l) < 0)) hBad.push(L.l + ' ' + L.arau + ' ' + L.ok.join('/'));
        if (!E.hizkia(L, L.eu).ok || E.hizkia(L, 'zzzz').ok) hBad.push('corrección ' + L.eu);
        if (seen.has(a(L.eu))) hBad.push('repetida ' + L.eu); seen.add(a(L.eu));
        if (lv === 0 && L.c === 'kasu') hBad.push('Erraza con forma declinada');
        // las pistas: 1.ª, otra letra que lleva; 2.ª, el largo con la de la regla y la de la 1.ª en todos sus sitios
        const w = a(L.eu), others = [...new Set(w)].filter(ch => ch !== L.l);
        if (L.x ? (L.x === L.l || !w.includes(L.x)) : others.length) hBad.push('pista 1 ' + L.eu + ' → ' + L.x);
        const P1 = E.hzPista(L, 1), P2 = E.hzPista(L, 2), flat = P2.hitzak.flat();
        if (P1.hitzak || P1.x !== L.x) hBad.push('pista 1 da de más ' + L.eu);
        if (P2.luzera !== w.length || flat.length !== w.length || flat.some((ch, j) => (ch ? ch.toLowerCase() : '') !== ([L.l, L.x].includes(w[j]) ? w[j] : ''))) hBad.push('pista 2 ' + L.eu + ' → ' + flat.map(ch => ch || '_').join(''));
        if (L.arau === 'hasi' && !flat[0]) hBad.push('pista 2 sin la inicial ' + L.eu);
        if (P2.hitzak.length !== L.eu.trim().split(/\s+/).length) hBad.push('pista 2 palabras ' + L.eu);
      });
    }
  }
  t.ok(!hBad.length, `Hizkiak: ${hN} ruedas de 20–21 letras; cada respuesta empieza por su letra o la contiene, sin repetirse, y la buena se acepta; la pista 1 da otra letra que lleva y la pista 2 el largo con las letras conocidas en su sitio` + (hBad.length ? ' — ' + hBad.slice(0, 3).join(' | ') : ''));
  {
    E.iragazi({ maila: 'B1', iturria: 'denak' });
    const q = E.galdera('hizkiak', 1);
    const ans = q.letrak.map((L, i) => i < 5 ? { a: L.eu, ikusi: true } : i < 7 ? { a: 'xx', ikusi: true } : i < 8 ? { a: '', ikusi: true } : { a: '', ikusi: false });
    const r = E.zuzendu(q, ans);
    let s2 = E.erregistratu(E.fix(null), q, r);
    const touched = q.letrak.slice(0, 8).flatMap(L => L.tags).filter(tg => !/^w:/.test(tg)), unseen = q.letrak.slice(8).flatMap(L => L.tags).filter(tg => !/^w:/.test(tg) && !touched.includes(tg));
    t.ok(r.bai === 5 && r.huts === 2 && r.pasa === 1 && r.gabe === q.letrak.length - 8 && unseen.every(tg => !s2.el[tg]), 'Hizkiak: la rueda cuenta bien, mal, pasadas y sin ver; las letras que no llegaron a salir no cuentan en la lista');
    const ansP = ans.map((x, i) => Object.assign({}, x, { p: i === 0 ? 2 : i === 5 ? 1 : i === 9 ? 2 : 0 })), rP = E.zuzendu(q, ansP);
    t.ok(rP.bai === 5 && rP.huts === 2 && rP.pistak === 2, 'Hizkiak: acertar con pista sigue contando como bien, y el resumen cuenta las letras con pista (no las que no salieron)');
  }

  // ── la lista de preparación
  E.iragazi({ maila: 'A2', iturria: 'denak' });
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
  t.ok(z.kasuak.length === 5 && z.aditza.length === 4 && z.esaldia.length === 6 && z.eremuak.length > 10 && z.iturriak.length === D.I.length, 'la lista tiene casos (5 familias), verbo (con las lokuzioak), frase (con el caso que pide el verbo), campos por nivel y fuentes');
  t.ok(z.iturriak.find(r => r.tag === 'i:' + D.I[D.S[q.info.si][3]][0]).ondo === 1, 'la frase acertada cuenta en su fuente');
  t.ok(!JSON.stringify(st).match(/xp|izarra|domina|badge|streak/i), 'el progreso no guarda puntos, rachas ni insignias');
  const plan = E.plana('azterketa', st);
  t.ok(plan.length >= 15, 'el saio de examen mezcla ' + plan.length + ' preguntas de juegos distintos');
}
