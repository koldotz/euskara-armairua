// Jokoa · orokorra (armairua-jokoa-data.js + armairua-jokoa-motorra.js): el banco
// solo trae frases de las fuentes indexadas (Mintzamena, Ostalaritza y los
// documentos de Hitz-motorra) con su traducción marcada; las piezas y las
// tablas de formas cuadran; cada juego y nivel da preguntas válidas con todos
// los filtros, deprisa; la respuesta buena se corrige como buena; y la lista de
// preparación pasa de ⬜ a ◐ y a ✓ con la regla escrita (5 intentos, 80 %).
// Lokuzioak: las frases de Claude van fuera del banco de frases y con su marca;
// cada auxiliar bueno es del marco de su lokuzio y los falsos no lo repiten;
// las formas del caso salen de las tablas. Hizkiak: cada respuesta de la rueda
// empieza por su letra (o la contiene) y la buena se acepta. Ordu Asmatu: las
// reglas (armairua-orduak.js) dan las formas de las fuentes y marcan sus errores;
// cada frase con horas está en su fuente y sus horas cuadran; ninguna trampa
// es una respuesta buena. Hitz bikiak, Alderantziz y Bikoteak: cada pareja del
// EEH lleva la definición que la une; las de Claude son opuestos marcados; las
// trampas no son parientes de la pregunta ni de la respuesta, y en Bikoteak no
// hay dos parejas cruzadas.
import fs from 'fs';
import path from 'path';
import vm from 'vm';

export default async function(t){
  const R = f => fs.readFileSync(path.join(t.root, f), 'utf8');
  const c = {}; c.window = c; vm.createContext(c);
  for (const f of ['armairua-orduak.js', 'armairua-jokoa-data.js', 'armairua-jokoa-motorra.js', 'armairua-a1-mintzamena-data.js', 'armairua-a2-ostalaritza-data.js', 'armairua-hitz-esaldiak.js']) vm.runInContext(R(f), c, { filename: f });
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
        else if (q.mota === 'lotu') { right = q.pairs.map(() => true); const rr = q.pairs.map(p => lc(p.r)).concat((q.dekoiak || []).map(lc)); if (new Set(q.pairs.map(p => lc(p.l))).size !== q.pairs.length || new Set(rr).size !== rr.length) probs.push(w + ' parejas repetidas'); }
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
  t.ok(E.JOKOAK.length === 19 && !empty.length, 'con todas las fuentes, los 19 juegos tienen preguntas en sus tres niveles' + (empty.length ? ' — vacíos: ' + empty.join(', ') : ''));
  const ics = E.JOKOAK.map(j => j.ic);
  t.ok(new Set(ics).size === ics.length, 'cada juego tiene su propio icono (el dado de la cabecera abre el juego por su icono)' + (new Set(ics).size === ics.length ? '' : ' — ' + ics.filter((x, i) => ics.indexOf(x) !== i).join(' ')));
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

  // ── Hizki-aukerak: cuatro opciones por letra, una sola buena; las trampas son del mismo tipo
  {
    let bad = [], nL = 0, nOpt = 0, nRule = 0, nTr = 0;
    for (const maila of ['A1', 'B1']) for (const it of ['denak', 'mz']) {
      E.iragazi({ maila, iturria: it });
      for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 12; i++) {
        const q = E.galdera('hizkiaukerak', lv);
        if (!q || q.mota !== 'hizkiak' || !q.aukerak || q.letrak.length < 20) { bad.push(`${maila}/${it}/${lv}: sin rueda`); continue; }
        q.letrak.forEach(L => {
          nL++; nOpt += L.aukerak.length;
          const n = x => x.toLowerCase().replace(/\s+/g, '');
          const good = L.aukerak.filter(o => E.hizkia(L, o).ok);
          if (L.aukerak.length < 3) bad.push('pocas opciones ' + L.eu + ': ' + L.aukerak.join('/'));
          if (good.length !== 1 || n(good[0]) !== n(L.eu)) bad.push('buenas ' + L.eu + ': ' + good.join('/'));
          if (new Set(L.aukerak.map(n)).size !== L.aukerak.length) bad.push('repetidas ' + L.aukerak.join('/'));
          L.aukerak.forEach((o, k) => {
            const inf = L.aukInfo[k];
            if ((n(o) === n(L.eu)) !== (inf === null)) bad.push('info ' + o);
            if (inf === null) return;
            nTr++; if (L.arau === 'hasi' ? n(o)[0] === L.l : n(o).includes(L.l)) nRule++;
            if (L.c === 'kasu') {
              if (!inf.irak || !inf.irak.length || !E.formak(L.ti).some(f => n(f.f) === n(o))) bad.push('trampa no es del nombre ' + L.q + ': ' + o);
              if (inf.irak.some(r => r.k === L.k && r.z === L.z)) bad.push('trampa con el mismo caso y número ' + o);
              if (lv === 1 && inf.irak.every(r => r.z === 'pl')) bad.push('Ertaina con plural ' + o);
            } else if (L.c === 'zenb') { if (typeof inf.n !== 'number' || inf.n === +L.q) bad.push('número ' + o); }
            else if (!inf.es || inf.es.toLowerCase() === String(L.es).toLowerCase()) bad.push('misma traducción ' + o + ' = ' + inf.es);
          });
        });
      }
    }
    t.ok(!bad.length, `Hizki-aukerak: ${nL} letras con ${(nOpt / nL).toFixed(2)} opciones de media; una sola buena, sin repetir; las trampas son del mismo nombre (otro caso u otro número), del mismo tipo con otro significado o números cercanos; ${Math.round(nRule / nTr * 100)} % cumplen también la regla de la letra` + (bad.length ? ' — ' + [...new Set(bad)].slice(0, 4).join(' | ') : ''));
  }
  // ── Azalpenak: la rueda de definiciones del EEH (CC BY 4.0) con la palabra tapada, pista fácil (⚠ Claude) y frase del banco
  {
    const AZ = D.J.az, lc2 = x => String(x).toLowerCase(), bad = [];
    const raiz = w => { w = lc2(w); return w.length <= 3 ? w : w.slice(0, Math.max(4, w.length - 2)); };
    const lleva = (txt, w) => { const r = raiz(w), sh = lc2(w).length <= 3; return lc2(txt).split(/[^a-zñü]+/).some(x => x && x.startsWith(r) && (!sh || /^(|a|ak|an|ra|ko|tik|rekin|ren|ri|k|rik|z)$/.test(x.slice(r.length)))); };
    t.ok(AZ && AZ.L.length >= 900 && /EEH/.test(AZ.iturria) && /CC BY 4\.0/.test(AZ.iturria), `Azalpenak: ${AZ ? AZ.L.length : 0} palabras con su definición del EEH y la licencia escrita (${AZ ? AZ.iturria.split(' · ').slice(0, 2).join(' · ') : '—'})`);
    AZ.L.forEach(z => {
      const v = D.V[z[0]], s = D.S[z[4]];
      if (!v || !z[1] || !z[2] || !s) { bad.push('incompleta ' + JSON.stringify(z).slice(0, 60)); return; }
      if (!['A1', 'A2'].includes(v[5])) bad.push('nivel ' + v[0] + ' ' + v[5]);
      if (lleva(z[2], v[0])) bad.push('la pista fácil lleva la palabra: ' + v[0] + ' / ' + z[2]);
      if (z[2].length > 120 || !/[.!?…][»”")]?$/.test(z[2])) bad.push('pista larga o sin punto: ' + z[2]);
      if (lc2(s[0]).split(/[^a-zñü]+/).indexOf(lc2(z[5])) < 0) bad.push('la frase no lleva la forma ' + z[5] + ': ' + s[0]);
    });
    E.iragazi({ maila: 'B1', iturria: 'denak' });
    let nL = 0, conPz = 0;
    for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 15; i++) {
      const q = E.galdera('azalpenak', lv);
      if (!q || q.mota !== 'hizkiak' || !q.az || q.letrak.length < 20) { bad.push('rueda ' + lv); continue; }
      if (new Set(q.letrak.map(L => L.eu)).size !== q.letrak.length) bad.push('palabra repetida en la rueda');
      q.letrak.forEach(L => {
        nL++;
        if (L.c !== 'az' || !E.hizkia(L, L.eu).ok || !(L.arau === 'hasi' ? lc2(L.eu)[0] === L.l : lc2(L.eu).includes(L.l))) bad.push('letra ' + L.l + ' ' + L.eu);
        if (lleva(L.q, L.eu)) bad.push('definición sin tapar: ' + L.eu + ' / ' + L.q);
        const P1 = E.hzPista(L, 1), P2 = E.hzPista(L, 2);
        if (P1.lag !== L.lag || P1.hitzak || P2.luzera !== L.eu.replace(/\s+/g, '').length || P2.hitzak[0].filter(Boolean).some(ch => lc2(ch) !== L.l)) bad.push('pistas ' + L.eu);
        const A = E.hzAzalpena(L), S = A.esaldia;
        if (!A.azalpena || A.azalpena.def !== L.def || !S || !S.eu) { bad.push('explicación ' + L.eu); return; }
        if (!S.testua){ conPz++; const m = E.piezak(S.si)[S.marks[0]]; if (!m || lc2(m[0]).split(/[^a-zñü]+/).indexOf(lc2(S.forma)) < 0) bad.push('pieza marcada ' + L.eu); }
      });
    }
    t.ok(!bad.length, `Azalpenak: ${nL} letras; la definición del EEH con la palabra y su familia tapadas, pista 1 = la explicación fácil, pista 2 = cuántas letras (solo la de la regla a la vista); la buena se acepta y la frase del banco lleva la palabra (${Math.round(conPz / nL * 100)} % con piezas)` + (bad.length ? ' — ' + [...new Set(bad)].slice(0, 4).join(' | ') : ''));
  }
  // ── Azalpenak · 🧠 Análisis (E.azAnalisia): la pista de antes de contestar no deja ver la palabra en ninguna de las palabras
  {
    const lc2 = x => String(x).toLowerCase(), bad = [], st = { dk: 0, ad: 0, izl: 0, ne: 0, pz: 0, ad0: 0, hau: 0 };
    E.iragazi({ maila: 'A2', iturria: 'denak' });
    D.J.az.L.forEach((z, ai) => {
      const v = D.V[z[0]], w = v[0], L = { c: 'az', ai, eu: w, vi: z[0], kat: v[3] };
      let A; try { A = E.azAnalisia(L); } catch (e) { bad.push(w + ': ' + e.message); return; }
      // todo lo que la página enseña tapado: textos sin lo de ⟦ ⟧, terminaciones (atz) solo si hay raíz común, vecinos, objetos, verbos
      const vis = [];
      (function walk(o, k){
        if (o == null) return;
        if (typeof o === 'string'){ if (!/^(oin|f|h|atz)$/.test(k)) vis.push(o.replace(/⟦[^⟧]*⟧/g, ' ')); return; }
        if (Array.isArray(o)) return o.forEach(x => walk(x, k));
        if (typeof o === 'object'){ if (o.atz != null && o.oin && lc2(w).startsWith(lc2(o.oin)) === false) bad.push(w + ': raíz ' + o.oin); Object.keys(o).forEach(kk => { if (kk !== 'src' && kk !== 'p') walk(o[kk], kk); }); }
      })(A, '');
      if (vis.join(' ').toLowerCase().split(/[^a-zñü]+/).includes(lc2(w))) bad.push(w + ': se ve la palabra');
      const hau = A.eeh.a.filter(r => r.hau);
      if (hau.length !== 1 || hau[0].def !== z[1] && !hau[0].def.replace(/[⟦⟧]/g, '').includes(z[1].slice(0, 20))) bad.push(w + ': la acepción de la rueda (' + hau.length + ')'); else st.hau++;
      if (A.esaldia.piezak && !A.esaldia.piezak.some(x => x.mk)) bad.push(w + ': la frase sin la pieza tapada');
      if (A.deklinabidea) st.dk++; if (A.izenondoa) st.izl++; if (A.neurona.ereduak.length || A.neurona.eszenak.length) st.ne++; if (A.esaldia.piezak) st.pz++;
      if (v[3] === 'ad'){ st.ad0++; if (A.aditza && A.aditza.denborak && A.aditza.denborak.length === 5 && A.aditza.denborak.every(d => d.aux)) st.ad++; }
    });
    const n = D.J.az.L.length;
    t.ok(!bad.length && st.hau === n && st.dk >= 550 && st.ad >= st.ad0 * 0.9 && st.izl >= 60,
      `Azalpenak · 🧠 Análisis: en las ${n} palabras la pista no deja ver la palabra (clasificación, ${D.J.az.L.reduce((s, z) => s + ((z[6].gk || {}).a || []).length, 0)} acepciones y claves del EEH, formas, red y frase); la acepción de la rueda va marcada; declinación en ${st.dk}, los cinco tiempos en ${st.ad} de ${st.ad0} verbos, adjetivos ${st.izl}, Buruko neurona ${st.ne}, frase en piezas ${st.pz}` + (bad.length ? ' — ' + [...new Set(bad)].slice(0, 5).join(' | ') : ''));
  }
  // ── la explicación de cada letra (las dos ruedas) y su frase del banco
  {
    let bad = [], nL = 0, conF = 0, berdin = 0, tiempo = 0;
    const lc2 = x => String(x).toLowerCase();
    E.iragazi({ maila: 'B1', iturria: 'denak' });
    for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 20; i++) {
      const q = E.galdera(i % 2 ? 'hizkiak' : 'hizkiaukerak', lv);
      q.letrak.forEach(L => {
        nL++;
        const A = E.hzAzalpena(L);
        if (L.c === 'kasu') {
          const K = A.kasua;
          if (!K || K.oina + K.amaiera !== L.eu || !lc2(K.lema).startsWith(lc2(K.oina).slice(0, 1)) || K.k !== L.k) bad.push('forma ' + L.eu + ' → ' + (K && K.oina + '+' + K.amaiera));
          if (L.z && !K.taula.some(x => x.z === L.z && x.f === L.eu)) bad.push('tabla sin la forma ' + L.eu);
        }
        if (L.c === 'ad' && !A.aditza) bad.push('verbo sin datos ' + L.eu);
        if (L.c === 'zenb' && +L.q > 20 && +L.q < 100 && +L.q % 20 && !(A.zenbakia.zatiak && A.zenbakia.zatiak[0].n + A.zenbakia.zatiak[2].n === +L.q)) bad.push('número ' + L.eu);
        const S = A.esaldia; if (!S) return;
        conF++; if (S.berdina) berdin++;
        const a = E.piezak(S.si), m = S.marks.map(j => a[j]);
        if (!m.length || m.some(x => !x)) { bad.push('frase sin la pieza ' + L.eu); return; }
        if (L.c === 'kasu' && (m[0][5] !== L.ti || S.berdina !== (lc2(m[0][0]) === lc2(L.eu)))) bad.push('frase de otro nombre ' + L.eu + ' / ' + m[0][0]);
        if (L.c === 'zenb' && m.map(x => lc2(x[0])).join(' ') !== lc2(L.eu)) bad.push('frase sin el número ' + L.eu);
        if ((L.c === 'iz' || L.c === 'ad') && !m.some(x => lc2(x[2] || x[0]) === lc2(L.eu) || (x.length > 5 && x[1] !== 'aditza' && lc2(E.D.FT[x[5]][0]) === lc2(L.eu)) || (x[1] === 'aux' && E.axOf(x) && lc2(E.axOf(x)[7]) === lc2(L.eu)))) bad.push('frase sin la palabra ' + L.eu + ' / ' + m.map(x => x[0]).join(' '));
        const verb = a.some(p => p[1] === 'aux' || p[1] === 'aditza'), T = S.lerroak.find(l => l[0] === 'Tiempo');
        if (verb !== !!T) bad.push('Tiempo ' + S.eu);
        if (T) tiempo++;
        if (S.lerroak.some(l => !l[1] || /undefined|null|NaN/.test(l[1]))) bad.push('línea vacía ' + S.eu + ' ' + JSON.stringify(S.lerroak));
      });
    }
    t.ok(!bad.length, `explicación de ${nL} letras: forma = raíz + terminación, el caso en cada número y, en ${conF} (${Math.round(conF / nL * 100)} %), una frase del banco que lleva esa palabra (${berdin} con la misma forma) con sus líneas Tiempo, Sintaxis y Léxico` + (bad.length ? ' — ' + [...new Set(bad)].slice(0, 4).join(' | ') : ''));
    // la línea Tiempo usa el verbo más cercano a la palabra y la negativa
    const s1 = E.D.S.findIndex(s => s[0] === 'Elkarrizketatutako emakumeak ez die dirurik ematen eskaleei.');
    const L1 = s1 >= 0 ? E.esaldiLerroak(s1, 6) : [];
    t.ok(s1 >= 0 && /Presente habitual.*«ematen» \+ «die».*NOR-NORI-NORK.*negativa/.test(L1[0][1]) && /NORK emakumeak \(sujeto que actúa\)/.test(L1[1][1]) && /eskale = mendigo/.test(L1[2][1]), 'las líneas de una frase: tiempo y marco del auxiliar (con la negativa), función de cada caso y léxico (' + (L1[0] || [])[1] + ')');
  }

  // ── Ordu Asmatu: las reglas de la hora (armairua-orduak.js) y las frases con horas (D.J.or)
  {
    const O = c.ORDUAK, OR = D.J.or, zz = (h, m, k, x, o) => O.zuzendu(h, m, k, x, Object.assign({ zatia: 'aukeran' }, o || {}));
    // formas tal cual en las fuentes (tabla, página): todas se aceptan
    const ONAK = [
      ['Ostalaritza 10', [[1, 0, 'nor', 'Ordu bata'], [2, 10, 'nor', 'Ordu biak eta hamar'], [3, 15, 'nor', 'Hirurak eta laurden'], [6, 30, 'nor', 'Sei eta erdiak'], [7, 40, 'nor', 'Zortziak hogei gutxi'], [8, 45, 'nor', 'Bederatziak laurden gutxi'],
        [1, 0, 'non', 'Ordu batean'], [2, 0, 'non', 'Ordu bietan'], [3, 0, 'non', 'Hiruretan'], [4, 20, 'non', 'Laurak eta hogeian'], [5, 25, 'non', 'Bostak eta hogeita bostean'], [6, 35, 'non', 'Zazpiak hogeita bost gutxitan'],
        [8, 0, 'nondik', 'Zortzietatik'], [14, 0, 'nora', 'ordu bietara'], [13, 0, 'nondik', 'Ordu batetik'], [12, 15, 'nondik', 'Hamabiak eta laurdenetatik']]],
      ['Mintzamena pp. 24–25', [[11, 15, 'nor', 'Hamaika eta laurdenak'], [11, 40, 'nor', 'Hamabiak hogei gutxi(ago)'], [17, 45, 'non', 'seiak laurden gutxi(ago)tan'], [13, 30, 'nora', 'ordu bat eta erdietara'],
        [17, 45, 'non', 'Hamazazpiak eta berrogeita bostean', { h24: 17 }], [22, 10, 'non', 'Hogeita bi eta hamarrean', { h24: 22 }]]],
      ['Euskaltzaindia', [[1, 30, 'nor', 'ordu bat eta erdiak'], [3, 30, 'nor', 'hiru eta erdiak'], [1, 15, 'nor', 'ordu bat eta laurdenak'], [1, 15, 'nor', 'ordu bata eta laurden'], [9, 50, 'non', 'hamarrak hamar gutxiagotan'], [6, 5, 'non', 'seiak eta bostean'], [3, 18, 'non', 'hirurak eta hemezortzian']]],
      ['IVAP «Ordua»', [[5, 5, 'non', 'bostak eta bostean'], [5, 15, 'non', 'bostak eta hamabostean'], [5, 30, 'non', 'bostak eta hogeita hamarrean'], [4, 30, 'nor', 'lau eta erdiak']]],
      ['fichas ORDUAK y test', [[13, 5, 'non', 'Ordu bata eta bostean'], [19, 35, 'non', 'Zortziak hogeita bost gutxiagotan'], [7, 0, 'arte', 'zazpiak arte'], [10, 10, 'non', 'Hamarrak eta hamarrean'], [1, 15, 'non', 'Ordu bat eta laurdenetan']]],
      ['Abarrak y HABE A1.2', [[0, 5, 'nor', 'Gaueko hamabiak eta bost', { h24: 0 }], [1, 15, 'nor', 'Goizaldeko ordu bata eta laurden', { h24: 1 }], [14, 45, 'nor', 'Arratsaldeko hirurak laurden gutxi', { h24: 14 }],
        [20, 35, 'nor', 'arratseko bederatziak hogeita bost gutxi', { h24: 20 }], [14, 25, 'nor', 'eguerdiko ordu biak eta hogeita bost', { h24: 14 }], [12, 35, 'nor', 'eguerdiko ordu bata hogeita bost gutxi', { h24: 12 }]]]
    ];
    const onakBad = ONAK.flatMap(([src, L]) => L.filter(([h, m, k, x, o]) => !zz(h, m, k, x, o).ok).map(x => src + ': ' + x[3]));
    t.ok(!onakBad.length, `Ordu Asmatu: las ${ONAK.reduce((a, x) => a + x[1].length, 0)} formas de Ostalaritza, Mintzamena, Euskaltzaindia, el IVAP, las fichas, Abarrak y HABE se aceptan` + (onakBad.length ? ' — ' + onakBad.slice(0, 4).join(' | ') : ''));
    // los errores que marcan el test ORDUAK DATAK, Euskaltzaindia y el IVAP: se rechazan, y con su explicación
    const TXARRAK = [[2, 0, 'nor', 'Ordubiak', /separados/], [3, 0, 'non', 'Hiruetan', /-r-/], [6, 0, 'non', 'seiretan', /-r-/], [7, 0, 'arte', 'zazpirak arte', /-r-/], [6, 30, 'non', "Sei t'erdietan", /coloquial/],
      [10, 45, 'non', 'Hamaikak laurden gutxigotan', /gutxiagotan/], [6, 10, 'non', 'seiak eta hamarretan', /singular/], [4, 0, 'non', 'Lauetan', /-r-/], [8, 0, 'nor', 'zortzirak', /-r-/],
      [4, 30, 'nor', 'lauak eta erdiak', /número va solo|-r-/], [3, 30, 'nor', 'hirurak eta erdiak', /número va solo/], [5, 15, 'non', 'Bostak eta hamabostetan', /singular/], [15, 0, 'nor', 'goizeko hirurak', /arratsaldeko/, { h24: 15 }], [6, 0, 'nor', 'seietan', /tal cual/]];
    const txBad = TXARRAK.filter(([h, m, k, x, re, o]) => { const r = zz(h, m, k, x, o); return r.ok || !re.test(r.oharra || ''); }).map(x => x[3]);
    t.ok(!txBad.length, `Ordu Asmatu: los ${TXARRAK.length} errores de las fichas (*ordubiak, *hiruetan, *seiretan, *t'erdietan, *gutxigotan, minutos en plural, parte del día equivocada…) se rechazan con su explicación` + (txBad.length ? ' — ' + txBad.join(' | ') : ''));
    t.ok(!zz(5, 45, 'nor', 'seiak laurden gutxi', { h24: 17, zatia: 'behar' }).ok && zz(5, 45, 'nor', 'arratsaldeko seiak laurden gutxi', { h24: 17, zatia: 'behar' }).ok && zz(5, 45, 'nor', 'hamazazpiak eta berrogeita bost', { h24: 17, zatia: 'behar' }).ok,
      'Ordu Asmatu: con la hora digital hace falta la parte del día, menos en la lectura de 24 horas (hamazazpiak eta berrogeita bost)');
    // las partes del día de las fuentes y las cifras del IVAP
    const zat = [[1, 'goizaldeko'], [4, 'goizaldeko'], [6, 'goizeko'], [10, 'goizeko'], [12, 'eguerdiko'], [13, 'eguerdiko'], [14, 'eguerdiko'], [16, 'arratsaldeko'], [20, 'arratseko'], [22, 'gaueko'], [0, 'gaueko']].filter(([h, z]) => !O.zatiak(h).onak.includes(z));
    const zif = [[1, 0, 'non', 'ean'], [9, 0, 'non', 'etan'], [22, 0, 'nondik', 'etatik'], [23, 0, 'nora', 'etara'], [5, 20, 'non', 'an'], [5, 15, 'non', 'ean'], [5, 30, 'non', 'ean'], [15, 3, 'non', 'an'], [9, 30, 'nondik', 'etik']].filter(([h, m, k, x]) => O.zifra(h, m, k).ok !== x);
    t.ok(!zat.length && !zif.length, 'Ordu Asmatu: las partes del día (Abarrak, HABE, Ostalaritza) y las terminaciones en cifras (01:00ean, 09:00etan, 22:00etatik, 05:20an, 05:30ean) son las de las fuentes' + (zat.length || zif.length ? ' — ' + JSON.stringify(zat.concat(zif)) : ''));
    // las frases: de sus fuentes, sin libros comerciales; cada hora cuadra con las reglas
    const grp = OR.I.map(x => x[2]);
    t.ok(OR.E.length >= 150 && grp.includes('mz') && grp.includes('os') && grp.includes('dok') && OR.I.every(x => ['mz', 'os', 'dok'].includes(x[2])) && !OR.I.some(x => /bakarka|arian|aisa\b.*ikaslearen|ikasten/i.test(x[1]) && !/fitx|azterket/i.test(x[1])),
      `Ordu Asmatu: ${OR.E.length} frases con horas de ${OR.I.length} fuentes (Mintzamena, Ostalaritza y documentos de clase, sin libros comerciales)`);
    const mzE = OR.E.filter(e => OR.I[e[3]][2] === 'mz'), mzLost = mzE.filter(e => ![...c.MZ.pairs].some(p => clean(p.eu) === e[0] || (p.alt || []).some(a => clean(a) === e[0])));
    t.ok(!mzLost.length, `Ordu Asmatu: las ${mzE.length} frases de Mintzamena están tal cual en el libro` + (mzLost.length ? ' — ' + mzLost.slice(0, 2).map(e => e[0]).join(' | ') : ''));
    const orBad = [];
    OR.E.forEach(e => {
      e[5].forEach(o => {
        if (e[0].slice(o[0], o[0] + o[1].length) !== o[1]) orBad.push('posición: ' + e[0]);
        if (!zz(o[3], o[4], o[5], o[1]).ok) orBad.push('forma: ' + o[1]);
        if (o[2] && o[6] != null && !O.zatiak(o[6]).onak.includes(o[2])) orBad.push('parte del día: ' + o[2] + ' ' + o[1]);
      });
      e[6].forEach(z => { const Z = O.zifra(z[2], z[3], z[4]); if (e[0].slice(z[0], z[0] + z[1].length) !== z[1] || !Z || z[1] !== O.irakurri(z[2], z[3]) + Z.ok) orBad.push('cifra: ' + z[1]); });
      if (!e[5].length && !e[6].length) orBad.push('sin hora: ' + e[0]);
      if (/\*|\.\.|_{2,}/.test(e[0])) orBad.push('ejercicio: ' + e[0]);
    });
    t.ok(!orBad.length, 'Ordu Asmatu: cada hora está en su sitio, cumple las reglas (también la parte del día y la terminación de las cifras) y ninguna frase es un hueco de ejercicio' + (orBad.length ? ' — ' + orBad.slice(0, 4).join(' | ') : ''));
    // las preguntas: ninguna trampa es buena; el hueco repone la frase; lo escrito bueno se acepta
    const qBad = []; let qn = 0;
    for (const maila of ['A1', 'A2', 'B1']) {
      E.iragazi({ maila, iturria: 'denak' });
      for (const lv of [0, 1, 2]) for (let k = 0; k < 80; k++) {
        const q = E.galdera('orduak', lv); qn++;
        if (!q) { qBad.push(maila + lv + ' sin pregunta'); break; }
        if (!q.tags.length || !q.tags.every(g => /^o:(puntu|laurden|erdi|eta|gutxi|non|nondik|arte|zatiak|zifra)$/.test(g))) qBad.push('etiquetas ' + q.tags);
        if (q.mota === 'aukera') {
          if (q.aukerak.length < 3) qBad.push('pocas opciones: ' + q.aukerak);
          const sd = q.seed;
          if (sd.t === 'erlojua') q.aukerak.forEach((a, i) => { if (i !== q.ok && zz(sd.h, sd.m, 'nor', a).ok) qBad.push('trampa buena: ' + a); });
          if (sd.t === 'esaldia' || sd.t === 'zifra') { const e = OR.E[sd.ei]; if (q.galdera.q.split('___').join(q.aukerak[q.ok]) !== e[0]) qBad.push('el hueco no repone: ' + e[0]); }
          if (sd.t === 'esaldia') { const o = OR.E[sd.ei][5][sd.oi];
            q.aukerak.forEach((a, i) => { if (i === q.ok) return; let x = O.nrm(a), z = null; const w = x.split(' ')[0]; if (O.ZATIAK.includes(w)) { z = w; x = x.slice(w.length).trim(); }
              if (zz(o[3], o[4], o[5], x, { h24: o[6] }).ok && (!z || (o[6] != null && O.zatiak(o[6]).onak.includes(z)))) qBad.push('trampa buena: ' + a + ' en ' + OR.E[sd.ei][0]); }); }
          if (maila === 'A1' && sd.t === 'erlojua' && sd.m % 5) qBad.push('A1 con minutos sueltos: ' + sd.m);
        } else if (q.mota === 'idatzi') {
          q.ok.forEach(a => { if (!E.zuzendu(q, a).ok) qBad.push('no se acepta lo bueno: ' + a); });
          if (E.zuzendu(q, 'bost').ok) qBad.push('se acepta cualquier cosa');
        } else qBad.push('tipo ' + q.mota);
      }
    }
    t.ok(!qBad.length, `Ordu Asmatu: ${qn} preguntas (el reloj, la frase, las cifras y la hora digital, en A1, A2 y B1): ninguna trampa es una respuesta buena, el hueco repone la frase y lo escrito bueno se acepta` + (qBad.length ? ' — ' + [...new Set(qBad)].slice(0, 4).join(' | ') : ''));
    E.iragazi({ maila: 'A2', iturria: 'denak' });
    const plan = E.plana('azterketa', E.fix(null)).filter(x => x[0] === 'orduak').length, fk = E.galdera('orduak', 1, { fokua: 'o:zifra' });
    t.ok(plan === 2 && fk && fk.tags.includes('o:zifra') && E.jokoakFor('o:non').every(x => x[0] === 'orduak'), 'Ordu Asmatu: entra en el examen de prueba y en «Praktikatu» de cada elemento de la hora');
    E.iragazi({ maila: 'A2', iturria: 'bk' });
    t.ok([0, 1, 2].every(lv => !E.zenbat('orduak', lv)), 'Ordu Asmatu: con la fuente Bakarka no hay preguntas (no se usan libros comerciales)');
    E.iragazi({ maila: 'A2', iturria: 'denak' });
  }

  // ── Hitz bikiak, Alderantziz y Bikoteak: los sinónimos y antónimos (D.J.hb, tools/jokoa/sinonimoak.mjs)
  {
    const HB = D.J.hb, W = HB.W, P = HB.P, lw = i => lc(W[i][0]);
    const KAT = { iz: ['iz', 'lek'], izl: ['izl'], ad: ['ad'], adb: ['adb'] };
    const wBad = W.filter(w => !w[2].length || w[2].some(vi => lc(D.V[vi][0]) !== lc(w[0]) || !KAT[w[1]].includes(D.V[vi][3]) || !D.V[vi][1]));
    t.ok(P.length >= 250 && !wBad.length, `Hitz bikiak: ${P.length} parejas entre ${W.length} palabras del banco, cada una con su tipo y su castellano` + (wBad.length ? ' — ' + wBad.slice(0, 3).map(w => w[0]).join(', ') : ''));
    // cada pareja del EEH lleva una definición de una de las dos palabras que nombra a la otra (ant handi, erraza ez dena, amaitu., ik eder)
    const evBad = P.filter(p => p[3] === 'eeh').filter(p => !p[4].some(ei => { const e = HB.E[ei], o = lc(e[0]) === lw(p[0]) ? lw(p[1]) : lc(e[0]) === lw(p[1]) ? lw(p[0]) : null;
      return o && new RegExp('(^|[^a-zñ])' + o + '(a|ak|ra|rak|rra)?([^a-zñ]|$)', 'i').test(e[4]); }));
    t.ok(!evBad.length, 'Hitz bikiak: cada pareja del EEH lleva la definición literal que la une' + (evBad.length ? ' — ' + evBad.slice(0, 3).map(p => W[p[0]][0] + '/' + W[p[1]][0]).join(', ') : ''));
    const cl = P.filter(p => p[3] === 'cl');
    t.ok(cl.length > 0 && cl.every(p => p[2] === 'a') && P.every(p => p[3] === 'eeh' || p[3] === 'cl'), `Hitz bikiak: las ${cl.length} parejas de Claude son todas opuestos (⚠), y el resto es del EEH`);
    // índice propio: sinónimos, antónimos, familias de sinónimos
    const S = W.map(() => new Set()), A = W.map(() => new Set()), fam = [];
    P.forEach(p => (p[2] === 's' ? S : A)[p[0]].add(p[1]) && (p[2] === 's' ? S : A)[p[1]].add(p[0]));
    W.forEach((w, i) => { if (fam[i] != null) return; const q = [i]; fam[i] = i; while (q.length) { const x = q.pop(); S[x].forEach(y => { if (fam[y] == null) { fam[y] = i; q.push(y); } }); } });
    const both = P.filter(p => p[2] === 'a' && fam[p[0]] === fam[p[1]]).concat(P.filter(p => p[2] === 's' && A[p[0]].has(p[1])));
    t.ok(!both.length, 'Hitz bikiak: ninguna pareja es a la vez sinónima y contraria, ni hay contrarios dentro de una familia de sinónimos' + (both.length ? ' — ' + both.slice(0, 3).map(p => W[p[0]][0] + '/' + W[p[1]][0]).join(', ') : ''));
    const frBad = W.filter(w => w[3] >= 0 && !lc(D.S[w[3]][0]).split(/[^a-zñü]+/).includes(lc(w[4])));
    const SF = JSON.parse(R('tools/jokoa/sinonimoak.json')).F || {}, fBad = Object.entries(SF).filter(([k, need]) => { const [c, w] = k.split(':'), x = W.find(y => y[0] === w && y[1] === c);
      return !x || (need === '' ? x[3] !== -1 : x[3] < 0 || lc(D.S[x[3]][0]).indexOf(lc(need)) < 0); });
    t.ok(Object.keys(SF).length > 5 && !fBad.length, `Hitz bikiak: las ${Object.keys(SF).length} frases decididas a mano (sin frase, o la que lleva un texto) se respetan` + (fBad.length ? ' — ' + fBad.map(x => x[0]).join(', ') : ''));
    t.ok(!frBad.length && W.filter(w => w[3] >= 0).length > W.length / 2, `Hitz bikiak: ${W.filter(w => w[3] >= 0).length} palabras con una frase del banco donde sale la forma marcada` + (frBad.length ? ' — ' + frBad[0][0] : ''));
    // pariente: la misma familia, o contrario de alguien de la familia (y la familia de ese contrario), o lo que el EEH relaciona;
    // en pantalla solo se ve la palabra escrita: cuenta cualquier lectura (berri «noticia» es pariente de zahar por berri «nuevo»)
    const H = new Set(HB.H.map(h => h[0] + ',' + h[1])), near1 = (i, j) => fam[i] === fam[j] || [...W.keys()].some(k => fam[k] === fam[i] && [...A[k]].some(z => fam[z] === fam[j])) || H.has(i + ',' + j) || H.has(j + ',' + i);
    const hom = i => W.map((w, k) => k).filter(k => lw(k) === lw(i)), near = (i, j) => lw(i) === lw(j) || hom(i).some(a => hom(j).some(b => near1(a, b)));
    const ix = new Map(); W.forEach((w, i) => ix.set(w[1] + '|' + lw(i), i));
    const wi = (txt, c) => ix.get(c + '|' + lc(txt));
    const qBad = [];
    let nq = 0, trS = 0, trA = 0;
    for (const maila of ['A1', 'A2', 'B1']) for (const it of ['denak', 'os', 'bk']) {
      E.iragazi({ maila, iturria: it });
      for (const g of ['sinonimoak', 'antonimoak']) for (const lv of [0, 1, 2]) for (let k = 0; k < Math.min(60, E.zenbat(g, lv)); k++) {
        const q = E.galdera(g, lv), m = g === 'sinonimoak' ? 's' : 'a', x = q.hb.x, y = q.hb.y, c = W[x][1], R = m === 's' ? S : A; nq++;
        if (P[q.hb.pi][3] === 'cl' && it === 'os') qBad.push('pareja de Claude con la fuente Ostalaritza');
        if (!R[x].has(y)) qBad.push(g + ' ' + W[x][0] + ' → ' + W[y][0] + ' no es su pareja');
        if (lv === 2) { if (q.ok.some(o => !R[x].has(wi(o, c)))) qBad.push(g + ' escribir: ' + q.ok.join('/')); continue; }
        q.aukerak.forEach((o, i) => {
          if (i === q.ok) return;
          const d = wi(o, c);
          if (d == null) { qBad.push(g + ' trampa fuera del índice: ' + o); return; }
          if (d === q.hb.tranpa) { if (lv < 1 || !(m === 's' ? A : S)[x].has(d)) qBad.push(g + ' trampa «de verdad» mal: ' + W[x][0] + ' / ' + o); if (m === 's') trS++; else trA++; return; }
          if (R[x].has(d) || near(x, d) || near(y, d)) qBad.push(g + lv + ' ' + W[x][0] + ' → ' + W[y][0] + ': la trampa «' + o + '» es pariente');
        });
      }
    }
    t.ok(!qBad.length && trS > 20 && trA > 20, `Hitz bikiak y Alderantziz: ${nq} preguntas (A1–B1, tres fuentes): la buena es su pareja, ninguna trampa es pariente de la pregunta ni de la respuesta, menos la trampa «de verdad» del nivel 1 (el contrario en Hitz bikiak, ${trS}; un sinónimo en Alderantziz, ${trA}); sin parejas de Claude con Ostalaritza` + (qBad.length ? ' — ' + [...new Set(qBad)].slice(0, 4).join(' | ') : ''));
    const bBad = []; let nb = 0, mix = 0;
    for (const maila of ['A1', 'A2', 'B1']) for (const it of ['denak', 'dok', 'bk']) {
      E.iragazi({ maila, iturria: it });
      for (const lv of [0, 1, 2]) for (let k = 0; k < Math.min(30, E.zenbat('bikoteak', lv)); k++) {
        const q = E.galdera('bikoteak', lv); nb++;
        const ws = q.pairs.map(p => [p.a, p.b]), rels = new Set(q.pairs.map(p => p.rel));
        if (q.pairs.some(p => P[p.pi][2] !== p.rel || !(p.rel === 's' ? S : A)[p.a].has(p.b) || lc(W[p.a][0]) !== lc(p.l) || lc(W[p.b][0]) !== lc(p.r))) bBad.push('pareja mal montada');
        for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) for (const u of ws[i]) for (const v of ws[j]) if (near(u, v)) bBad.push('cruzadas: ' + W[u][0] + ' / ' + W[v][0]);
        if (lv === 0 && rels.size !== 1) bBad.push('nivel 0 con las dos clases');
        if (lv === 1 && (!q.subak || q.pairs.some(p => !/^[=↔] /.test(p.sub)))) bBad.push('nivel 1 sin la pista = / ↔');
        if (lv === 2 && (q.dekoiak.length !== 2 || q.dekoiak.some(d => { const i = W.findIndex(w => lc(w[0]) === lc(d)); return ws.flat().some(u => near(u, i)); }))) bBad.push('nivel 2: sobran ' + q.dekoiak.join(', '));
        if (lv > 0 && rels.size === 2) mix++;
        if (q.pairs.length < (lv === 2 ? 6 : 5) && it === 'denak') bBad.push(maila + ' ' + lv + ': solo ' + q.pairs.length + ' parejas');
      }
    }
    t.ok(!bBad.length && mix > nb / 3, `Bikoteak: ${nb} tableros sin parejas cruzadas (ninguna palabra es pariente de otra pareja), de una clase en el nivel 0, con = / ↔ en el 1 y dos palabras de más en el 2; ${mix} mezclan sinónimos y contrarios` + (bBad.length ? ' — ' + [...new Set(bBad)].slice(0, 4).join(' | ') : ''));
    E.iragazi({ maila: 'A2', iturria: 'denak' });
    const fq = E.galdera('antonimoak', 1, { fokua: 'h:a:ad' });
    const pl = E.plana('azterketa', E.fix(null)).map(x => x[0]);
    t.ok(fq && fq.tags.includes('h:a:ad') && W[fq.hb.x][1] === 'ad' && E.jokoakFor('h:s:izl').some(x => x[0] === 'sinonimoak') && E.jokoakFor('h:a:iz').some(x => x[0] === 'bikoteak') &&
      ['sinonimoak', 'antonimoak', 'bikoteak'].every(g => pl.includes(g)), 'Hitz bikiak: se puede practicar un elemento (verbos contrarios), «Praktikatu» lleva a sus juegos y los tres entran en el examen de prueba');
    let s2 = E.fix(null); s2 = E.erregistratu(s2, fq, { ok: true });
    const hr = E.zerrenda(s2).harremanak;
    t.ok(hr.length === 8 && hr.find(r => r.tag === 'h:a:ad').n === 1 && Object.keys(s2.w).length === 2, 'Hitz bikiak: la lista tiene sus 8 elementos (sinónimos y contrarios × 4 tipos de palabra) y cuenta las dos palabras de la pregunta');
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
  t.ok(z.kasuak.length === 5 && z.aditza.length === 4 && z.esaldia.length === 6 && z.orduak.length === 10 && z.eremuak.length > 10 && z.iturriak.length === D.I.length, 'la lista tiene casos (5 familias), verbo (con las lokuzioak), frase (con el caso que pide el verbo), la hora (10 elementos), campos por nivel y fuentes');
  t.ok(z.iturriak.find(r => r.tag === 'i:' + D.I[D.S[q.info.si][3]][0]).ondo === 1, 'la frase acertada cuenta en su fuente');
  t.ok(!JSON.stringify(st).match(/xp|izarra|domina|badge|streak/i), 'el progreso no guarda puntos, rachas ni insignias');
  const plan = E.plana('azterketa', st);
  t.ok(plan.length >= 15, 'el saio de examen mezcla ' + plan.length + ' preguntas de juegos distintos');

  // ── Txapeldun (E.txapelduna): la macro partida sigue lo programado
  const CAT = ['iz', 'ad', 'izl', 'adb', 'zenb', 'izord', 'det', 'post', 'jun', 'lek', 'esk'];
  const gaiak = [...E.KAS_ORD.map(k => 'k:' + k), ...CAT.map(x => 'c:' + x), ...D.EL.denborak.map(x => 't:' + x[0]), 'f:nor', 'f:nork', 'f:nori', 'f:dio'];
  const TG = E.txGaiak(gaiak);
  t.ok(gaiak.every(g => TG[g].length), `los ${gaiak.length} temas de Txapeldun (casos, tipos de palabra, tiempos y marcos) tienen al menos un juego`);
  // los temas de una pregunta: los suyos, los de sus parejas o letras y el tipo de cada palabra
  const temak = q => { const s = new Set(q.tags || []);
    [q.pairs, q.letrak, q.items].forEach(a => (a || []).forEach(x => { (x.tags || []).forEach(g => s.add(g)); if (x.vi != null) s.add('w:' + x.vi); if (x.c === 'zenb' || x.zi != null) s.add('c:zenb'); }));
    [...s].forEach(g => { const m = /^w:(\d+)$/.exec(g); if (m && D.V[+m[1]]) s.add('c:' + D.V[+m[1]][3]); }); return s; };
  const txBad = []; let txN = 0;
  ['goraka', 'nahasia', 0, 1, 2].forEach((maila, r) => gaiak.forEach((g, i) => { if ((i + r) % 2) return;
    const p = E.txapelduna({ n: 4, maila, gaiak: [g] });
    if (p.plan.length !== 4) txBad.push(g + ': ' + p.plan.length + ' de 4');
    p.plan.forEach(([j, lv, tg]) => { txN++; const qq = E.galdera(j, lv, { fokua: tg });
      if (!TG[g].includes(j)) txBad.push(g + ': ' + j + ' no tiene ese tema');
      else if (!qq) txBad.push(j + '/' + lv + '/' + tg + ': sin pregunta');
      else if (!temak(qq).has(tg)) txBad.push(j + '/' + lv + '/' + tg + ': la pregunta no lleva el tema'); });
  }));
  t.ok(!txBad.length, `Txapeldun: con un tema, cada una de las ${txN} preguntas (en los 5 modos de dificultad) sale de un juego que lo tiene y lo lleva` + (txBad.length ? ' — ' + txBad.slice(0, 3).join(' | ') : ''));
  const txG = E.txapelduna({ n: 12, maila: 1, jokoak: ['lotu', 'sailkatu', 'bikoteak'] }).plan;
  t.ok(txG.length === 12 && txG.every(p => ['lotu', 'sailkatu', 'bikoteak'].includes(p[0]) && p[1] === 1) && txG.every((p, i) => !i || p[0] !== txG[i - 1][0]), 'Txapeldun: solo los juegos elegidos, en su nivel, y nunca el mismo dos veces seguidas');
  // las ruedas de letras no entran en Txapeldun (cada una son 20–21 preguntas): ni al azar, ni con temas, ni pedidas a mano
  const GURP = ['hizkiak', 'hizkiaukerak', 'azalpenak'];
  const txRu = [E.txapelduna({ n: 40, maila: 'nahasia' }), E.txapelduna({ n: 40, maila: 2, gaiak: ['c:iz', 'c:ad', 'k:nork', 'c:zenb'] }), E.txapelduna({ n: 10, jokoak: ['hizkiak', 'azalpenak', 'lotu'] })];
  t.ok(E.TX_JOKOAK.length === E.JOKOAK.length - 3 && !E.TX_JOKOAK.some(g => GURP.includes(g)) && txRu.every(r => r.plan.length && r.plan.every(p => !GURP.includes(p[0]))) && txRu[2].plan.every(p => p[0] === 'lotu') &&
    Object.values(TG).every(js => !js.some(g => GURP.includes(g))) && E.txapelduna({ n: 5, jokoak: ['hizkiaukerak'] }).plan.length === 0,
    'Txapeldun sin las ruedas de letras (Hizkiak, Hizki-aukerak, Azalpenak): ni al azar, ni con temas, ni pedidas a mano; ' + E.TX_JOKOAK.length + ' juegos');
  const txUp = E.txapelduna({ n: 9, maila: 'goraka' }).plan.map(p => p[1]).join('');
  t.ok(txUp === '000111222', 'Txapeldun «goraka» sube de Erraza a Zaila por tercios (' + txUp + ')');
  t.ok(E.txapelduna({ n: 5, gaiak: ['k:non', 'zz:ezer'] }).falta.join() === 'zz:ezer', 'Txapeldun avisa de los temas que ningún juego tiene');
}
