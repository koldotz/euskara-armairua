// Sarea mintzatzen (armairua-sarea-mintzatzen-motorra.js).
// 1 · Esaldia: cada patrón de cada escena, en los cuatro tiempos, monta una frase con su
// auxiliar y sin errores; las variantes y las frases nuevas que genera el motor
// salen bien; un destino animado baja a NORENGANA; con NORI el objeto va en
// singular (sin dizkio); las roturas que se ofrecen las caza el análisis; y la
// corrección del auxiliar escrito explica qué persona o qué marco falla.
// 2 · Elkarrizketa: cada hueco de cada patrón se puede preguntar, con zu → ni la
// respuesta pierde al protagonista y su auxiliar pasa a primera persona, las fichas
// y lo escrito se corrigen (foco antes del verbo, respuesta corta), y las preguntas
// de Mintzamena se clasifican y se corrigen.
// 3 · Gidoia: los guiones existen en Mintzamena, «Probatu» compara palabra a
// palabra, Sortu pide personas en NORK/NORI y lugares en NON… y elige el caso más
// débil; los pesos compartidos (armairua-pisuak.js) suben el caso y su tema.
import fs from 'fs';
import path from 'path';
import vm from 'vm';

export default async function(t){
  const R = f => fs.readFileSync(path.join(t.root, f), 'utf8');
  const c = {}; c.window = c; vm.createContext(c);
  for (const f of ['armairua-buruko-neurona-data.js', 'armairua-buruko-neurona-motorra.js', 'armairua-testu-librea.js', 'armairua-sarea-mintzatzen-motorra.js', 'armairua-a1-mintzamena-data.js']) vm.runInContext(R(f), c);
  const MZ = c.A1_MINTZAMENA;
  const K = c.BURUKO_NEURONA, hz = JSON.parse(R('bakarka-hiztegia.json'));
  const M = c.BN_MOTORRA.sortu({ hz, katalogoa:K }), TL = c.TESTU_LIBREA.sortu(M, K), S = c.SAREA_MZ.sortu(M, K, TL);
  let seed = 11; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const txt = st => S.testua(S.eraiki(st).piezak);

  // ── los patrones de las escenas
  let n = 0; const bad = [];
  for (const sc of K.eszenak) for (const a of S.eszenakoAditzak(sc.id)) for (const d of K.denbora) {
    const st = S.hasiera({ eszena:sc.id, aditza:a.id, markoa:a.markoa, denbora:d.id }), B = S.eraiki(st), ev = S.ebaluatu(B); n++;
    if (!B.info.aux || B.info.falta.length || ev.akatsak.length) bad.push(sc.id + ' · ' + a.eu + ' · ' + d.id + ': ' + txt(st) + ' ' + ev.akatsak.join(' '));
  }
  t.ok(n > 200 && !bad.length, `los ${n} patrones de escena × tiempo montan su frase con auxiliar y sin errores` + (bad.length ? ' — ' + bad.slice(0, 3).join(' | ') : ''));
  t.ok(S.ADITZAK.length > 300, `se puede elegir cualquiera de los ${S.ADITZAK.length} verbos del Hiztegia con marco`);

  // ── generar
  let gen = 0, genBad = [];
  for (let i = 0; i < 1500; i++) {
    const sc = K.eszenak[i % K.eszenak.length].id, st = S.berria(sc, rnd); gen++;
    if (!S.ona(st)) genBad.push('berria ' + txt(st));
    const al = S.aldaera(st, rnd);
    if (al && !S.ona(al.st)) genBad.push('aldaera ' + txt(al.st));
  }
  t.ok(!genBad.length, `${gen} frases nuevas y sus variantes salen bien` + (genBad.length ? ' — ' + genBad.slice(0, 3).join(' | ') : ''));
  const st0 = S.hasiera({ eszena:'denda', aditza:M.lemma('erosi', 'ad').id, denbora:'gaur' });
  t.ok(txt(st0) === 'Gaur Anek dendan ogia erosi du.', 'la frase de partida: ' + txt(st0));
  const al0 = S.aldaera(st0, rnd);
  t.ok(al0 && txt(al0.st) !== txt(st0), 'una variante cambia la frase: ' + (al0 && txt(al0.st)));
  // ningún objeto absurdo: con erosi, el NOR solo ofrece cosas
  const norE = S.hutsuneak(st0).find(s => s.k === 'nor');
  t.ok(norE.taldeak.every(g => g.ids.every(id => !S.bizia(S.ent(id)))), 'con erosi, el hueco NOR no ofrece personas');
  const stIk = S.hasiera({ eszena:'osasuna', aditza:M.lemma('ikusi', 'ad').id });
  t.ok(S.hutsuneak(stIk).find(s => s.k === 'nor').taldeak.some(g => g.ids.some(id => S.bizia(S.ent(id)))), 'con ikusi en el centro de salud, NOR sí ofrece personas (el médico ve a Ane)');

  // ── destino animado
  const stJ = S.hasiera({ eszena:'denda', aditza:M.lemma('joan', 'ad').id, denbora:'gaur' }); stJ.h.lek = String(M.lemma('amona', 'iz').id); stJ.lekK = 'nora';
  const BJ = S.eraiki(stJ);
  t.ok(txt(stJ) === 'Gaur Ane amonarengana joan da.' && BJ.info.ate && BJ.info.ate.geruzak.map(g => g[1].form).join(' → ') === 'amonaren → amonarengan → amonarengana', 'amona como destino baja por las capas: ' + txt(stJ));

  // ── sin dizkio
  const stD = S.hasiera({ eszena:'denda', aditza:M.lemma('eman', 'ad').id, markoa:'dio' }); stD.zenb = 'pl';
  t.ok(S.eraiki(stD).piezak.find(p => p.slot === 'NOR').zenb === 'sg' && !S.hutsuneak(stD).find(s => s.k === 'nor').zenb, 'con NORI el objeto va en singular y no se ofrece el plural');

  // ── romper
  const ids = S.hausturak(S.eraiki(stD)).map(h => h.id);
  t.ok(['k', 'nori', 'pertsona'].every(x => ids.includes(x)), 'eman (dio) ofrece quitar la -k, NORI → NOR y otra persona: ' + ids.join(', '));
  const kErr = S.hautsi(S.eraiki(stD), 'k');
  t.ok(kErr && /Dos NOR|NORK/.test(kErr.akatsak.join(' ')) && kErr.piezak[kErr.txarra].form === 'Ane', 'sin la -k, el análisis lo caza en «Ane»: ' + (kErr && kErr.akatsak[0]));
  let rot = 0, rotBad = [];
  for (const sc of K.eszenak) for (const a of S.eszenakoAditzak(sc.id)) {
    const B = S.eraiki(S.hasiera({ eszena:sc.id, aditza:a.id, markoa:a.markoa }));
    S.hausturak(B).forEach(h => { rot++; if (!h.r.akatsak.length || h.r.txarra < 0) rotBad.push(sc.id + ' ' + a.eu + ' ' + h.id); });
  }
  t.ok(rot > 100 && !rotBad.length, `las ${rot} roturas que se ofrecen tienen error detectado y pieza marcada` + (rotBad.length ? ' — ' + rotBad.slice(0, 3).join(', ') : ''));

  // ── escribir el auxiliar
  const B0 = S.eraiki(st0);
  t.ok(S.auxZuzendu('du', B0).ok, '«du» es el auxiliar de «Anek ogia erosi du»');
  t.ok(/NORK nik.*hark/.test(S.auxZuzendu('dut', B0).mezua), '«dut»: marca NORK nik y aquí es hark');
  t.ok(/NOR-NORK/.test(S.auxZuzendu('da', B0).mezua), '«da»: es NOR y el marco es NOR-NORK');
  t.ok(/pasado/.test(S.auxZuzendu('zuen', B0).mezua), '«zuen»: es pasado y «gaur» pide presente');
  t.ok(/no está en las tablas/.test(S.auxZuzendu('dutzu', B0).mezua), 'una forma inventada no está en las tablas');

  // ═════════ 2 · Elkarrizketa
  let galderak = 0; const gBad = [];
  for (const sc of K.eszenak) for (const a of S.eszenakoAditzak(sc.id)) {
    const st = S.hasiera({ eszena:sc.id, aditza:a.id, markoa:a.markoa });
    for (const p of S.galderaAukerak(st)) for (const zu of [true, false]) {
      const G = S.galdetu(st, { kasua:S.gakoaDe(p), zu }); galderak++;
      if (G.falta) continue;
      const okF = G.fitxak.filter(f => f.ok), r = S.erantzunaZuzendu(G, okF.slice(0, 3).concat(okF.slice(3)));
      const short = S.erantzunaZuzendu(G, [okF[0]]);
      if (!r || !r.ok || !short.ok || !S.idatziaZuzendu(G, G.testua).ok) gBad.push(sc.id + ' ' + a.eu + ' ' + S.gakoaDe(p) + ' ' + zu + ': ' + G.testua + ' ' + (r && r.mezuak[0]));
      if (!G.fitxak.some(f => !f.ok)) gBad.push(sc.id + ' ' + a.eu + ' ' + S.gakoaDe(p) + ': sin trampas');
    }
  }
  t.ok(galderak > 300 && !gBad.length, `${galderak} turnos (cada hueco de cada patrón, con y sin zu → ni): la respuesta modelo, la corta y la escrita salen bien, y siempre hay trampas` + (gBad.length ? ' — ' + gBad.slice(0, 3).join(' | ') : ''));
  const G1 = S.galdetu(stD, { kasua:'nor', zu:true });
  t.ok(G1.galderaTestua === 'Zer eman diozu gaur dendariari?' && G1.testua === 'Dirua eman diot gaur dendariari.', 'zu → ni: «' + G1.galderaTestua + '» → «' + G1.testua + '» (sin Anek)');
  const G2 = S.galdetu(stD, { kasua:'nork', zu:true });
  t.ok(/^Nik eman diot/.test(G2.testua), 'si se pregunta por quien lo hace, la respuesta es «Nik»: ' + G2.testua);
  t.ok(/justo antes del verbo/.test(S.idatziaZuzendu(G1, 'Eman diot dirua').mezuak[0]), 'el foco detrás del verbo: aviso de galdegaia');
  t.ok(/auxiliar de la pregunta/.test(S.idatziaZuzendu(G1, 'Dirua eman diozu').mezuak[0]), 'responder con el auxiliar de la pregunta (diozu) se explica');
  const otra = S.idatziaZuzendu(S.galdetu(st0, { kasua:'nor', zu:false }), 'Ogiak erosi du');
  t.ok(!otra.ok && /«ogiak» es (NORK|.* de «ogi»)/.test(otra.mezuak.join(' ')), 'otra forma del foco (ogiak) se reconoce y se explica: ' + otra.mezuak[0]);
  const mq = S.mzGalderak(MZ, ['d01', 'j04', 'j05', 'j09', 'o02', 'o03']);
  t.ok(mq.length > 30 && mq.every(q => /\?$/.test(q.eu) && q.es), `${mq.length} preguntas reales de Mintzamena, con su traducción`);
  t.ok(S.galderaMota('Zer hartuko duzue hasteko?').kasua === 'nor' && S.galderaMota('Pentsatu al duzue zer nahi duzuen?').kasua === 'baiez' && S.galderaMota('Non dago komuna?').kasua === 'non', 'la palabra interrogativa da el caso (zer → NOR, non → NON) y «al» hace la pregunta de sí o no');
  const mzq = { eu:'Zer hartuko duzue hasteko?', mota:S.galderaMota('Zer hartuko duzue hasteko?') };
  t.ok(S.mzZuzendu(mzq, 'Arraina hartuko dugu').ok, '«Arraina hartuko dugu» responde bien a «Zer hartuko duzue?»');
  t.ok(!S.mzZuzendu(mzq, 'Arraina hartuko duzue').ok, 'responder con «duzue» se marca: al responder hablas tú');
  t.ok(!S.mzZuzendu({ eu:'Non dago komuna?', mota:S.galderaMota('Non dago komuna?') }, 'Komuna').ok, 'a «Non?» sin un NON le falta lo que se pregunta');

  // ═════════ 3 · Gidoia
  const faltan = S.GIDOIAK.flatMap(g => g.s.filter(id => !S.etapak(MZ, g.id).some(x => x.id === id)));
  t.ok(!faltan.length && S.GIDOIAK.every(g => K.eszenak.some(e => e.id === g.eszena)), 'todas las situaciones de los guiones existen en Mintzamena y cada guion tiene su escena' + (faltan.length ? ' — faltan ' + faltan.join(', ') : ''));
  const pr = S.GIDOIAK.flatMap(g => S.etapak(MZ, g.id)).map(x => S.praktikak(x).length);
  t.ok(pr.every(n => n > 0), 'cada situación tiene frases para practicar (' + pr.join(', ') + ')');
  t.ok(S.konparatu('Zer nahi duzu?', 'zer nahi duzu').ok && S.konparatu('Ogia daukazue/dauzkazue', 'ogia dauzkazue').ok && !S.konparatu('Gero arte.', 'gero arte bai').ok, '«Probatu» compara palabra a palabra (sin mayúsculas ni signos; a/b vale cualquiera)');
  t.ok(Array.isArray(S.faltaHiztegian(S.etapak(MZ, 'denda')[1])), 'cada situación lista las palabras que no están en el Hiztegia');
  let sBad = []; seed = 5;
  for (let i = 0; i < 400; i++) {
    const g = S.sortuGaldera(i % 2 ? 'denda' : 'jatetxea', () => 0, 3, rnd);
    const b = S.bizia(g.e);
    if (!g.erantzunak.length || (['nork', 'nori', 'norekin', 'norentzat', 'norengan', 'norengana', 'norengandik'].includes(g.k) && !b) || (['non', 'nora', 'nondik', 'nongo'].includes(g.k) && b) || !S.sortuZuzendu(g, g.erantzunak[0]).ok) sBad.push(g.e.eu + ' ' + g.k);
  }
  t.ok(!sBad.length, 'Sortu: 400 preguntas con respuesta; NORK, NORI y NORENGAN… con personas, NON, NORA… con lugares y cosas' + (sBad.length ? ' — ' + sBad.slice(0, 4).join(', ') : ''));
  const pis = { nori:3 }, gw = S.sortuGaldera('denda', k => pis[k] || 0, 1, rnd);
  t.ok(gw.k === 'nori' && /más débil/.test(gw.zergatik), 'Sortu elige el caso más débil (NORI con peso 3)');
  let soloCapa1 = true; for (let i = 0; i < 60; i++) if (S.geruzaDe(S.sortuGaldera('denda', () => 0, 1, rnd).k) !== 1) soloCapa1 = false;
  t.ok(soloCapa1 && S.geruzaDe('norengana') === 3 && S.geruzaDe('norekin') === 2, 'con solo la capa 1 abierta, Sortu solo pide casos de la capa 1 (NOREKIN es de la 2, NORENGANA de la 3)');
  t.ok(/es NOR/.test(S.sortuZuzendu({ e:M.lemma('ogi', 'iz'), k:'non', erantzunak:['ogian'] }, 'ogia').mezua), 'una forma de otro caso se explica («ogia» es NOR)');

  // ── pesos compartidos
  const store = {}; const cp = { localStorage:{ getItem:k => k in store ? store[k] : null, setItem:(k, v) => { store[k] = String(v); } } }; cp.window = cp; vm.createContext(cp);
  vm.runInContext(R('armairua-pisuak.js'), cp);
  const P = cp.PISUAK;
  P.huts('nori'); P.huts('nori'); P.ondo('nor');
  const st1 = JSON.parse(store['euskara-pisuak']);
  t.ok(st1.k.nori === 2 && st1.g[13] === 1 && P.pisua('nori') === 2.5, 'un fallo de NORI sube NORI y su tema (13 · Cuando entra un tercero); el peso para elegir suma la mitad del tema');
  P.garbitu(); const g0 = P.gaiak({ 13:3, 12:2 });
  t.ok(g0[13] === 3 && JSON.parse(store['euskara-pisuak']).g[12] === 2, 'la primera vez recoge los pesos viejos de Lan-mahaia');
  P.gordeGaiak({ 13:1.5, 6:0 });
  t.ok(JSON.stringify(JSON.parse(store['euskara-pisuak']).g) === '{"13":1.5}', 'Lan-mahaia guarda sus temas en la misma cuenta');

  // ═════════ Elkarrizketa osoa
  let eoN = 0; const eoBad = []; seed = 21;
  for (let i = 0; i < 120; i++) {
    const sc = K.eszenak[i % K.eszenak.length].id, E = S.elkarrizketaOsoa(MZ, sc, rnd);
    eoN += E.txandak.length;
    if (E.txandak.length !== 4) eoBad.push(sc + ': ' + E.txandak.length + ' turnos');
    E.txandak.forEach(G => { if (!S.idatziaZuzendu(G, G.testua).ok || !S.idatziaZuzendu(G, G.erantzuna[0].form).ok) eoBad.push(sc + ': ' + G.testua); });
    if (new Set(E.txandak.map(G => String(G.st.aditza) + G.st.markoa)).size < 3) eoBad.push(sc + ': verbos repetidos');
  }
  t.ok(!eoBad.length, `120 conversaciones enteras, ${eoN} turnos: cuatro por conversación, verbos variados, y la respuesta modelo y la corta salen bien` + (eoBad.length ? ' — ' + eoBad.slice(0, 3).join(' | ') : ''));
  const E1 = S.elkarrizketaOsoa(MZ, 'jatetxea', rnd);
  t.ok(E1.hiztuna === 'zerbitzari' && /egun on/i.test(E1.agurra.eu) && /horregatik/i.test(E1.erantzuna.eu), 'en el restaurante habla el camarero; saludo y respuesta de Mintzamena (o01, o08)');
  t.ok(E1.txandak.every(G => G.txandak === undefined && !/ohea|anbulatorio|farmazia/i.test(G.testua)), 'el generador no mezcla cosas ni lugares de otras escenas en el restaurante: ' + E1.txandak.map(G => G.testua).join(' | '));
  t.ok(S.formulaZuzendu(E1.agurrak, 'kaixo').ok && S.formulaZuzendu(E1.eskerrak, 'mila esker', [E1.erantzuna.eu]).ok && !S.formulaZuzendu(E1.eskerrak, 'ez horregatik', [E1.erantzuna.eu]).ok, 'saludar y dar las gracias con fórmulas de Mintzamena («Ez horregatik» no vale para dar las gracias)');
  // generación coherente: con jan en casa, solo comidas; con joan, el destino puede ser una persona
  let jan = []; seed = 2;
  for (let i = 0; i < 200; i++) { const st = S.berria('etxea', rnd); const B = S.eraiki(st); if (B.info.ve.eu === 'jan') jan.push(B.piezak.find(p => p.slot === 'NOR').lemma); }
  t.ok(jan.length > 5 && jan.every(w => ['gosari', 'bazkari', 'afari'].includes(w)), 'en casa, «jan» solo genera comidas del patrón: ' + [...new Set(jan)].join(', '));

  // ═════════ Probatu con las casillas de sustitución y repaso de Sortu
  const d01 = S.etapak(MZ, 'denda')[1], po = S.praktikakOsoak(d01);
  t.ok(po.some(r => r.ordezkatu) && new Set(po.map(r => r.id)).size === po.length, `d01 da ${po.length} frases para «Probatu», con las opciones de las casillas de sustitución, cada una con su id`);
  const alt = po.find(r => r.variantes.length > 1);
  t.ok(!alt || S.konparatuOnena(alt.variantes, alt.variantes[1]).ok, 'una opción con alternativas («a / b») acepta cualquiera de ellas');
  const it = S.sortuItema(M.lemma('amona', 'iz').id, 'nori', 'Repaso');
  t.ok(it && it.erantzunak[0] === 'amonari' && S.sortuZuzendu(it, 'amonari').ok, 'Sortu puede volver a preguntar una forma concreta (repaso): amona + NORI → amonari');
}
