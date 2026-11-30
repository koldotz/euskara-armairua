// Frases de los documentos bajo la ficha de Hitz-motorra (armairua-hitz-esaldiak.js,
// generado por tools/hitz-esaldiak/bilatu.mjs): ninguna fuente de libros comerciales;
// cada frase tiene el verbo en el tiempo que dice con un auxiliar de marco
// compatible; el analizador de armairua la lee sin errores; ninguna está en la lista
// de descartes; y la página ya no pide nada a pribatua/.
import fs from 'fs';
import path from 'path';
import vm from 'vm';

export default async function(t){
  const R = f => fs.readFileSync(path.join(t.root, f), 'utf8');
  const c = {}; c.window = c; vm.createContext(c);
  for (const f of ['armairua-buruko-neurona-data.js', 'armairua-buruko-neurona-motorra.js', 'armairua-testu-librea.js', 'armairua-hitz-motorra.js', 'armairua-hitz-esaldiak.js']) vm.runInContext(R(f), c);
  const hz = JSON.parse(R('bakarka-hiztegia.json'));
  const M = c.BN_MOTORRA.sortu({ hz, katalogoa: c.BURUKO_NEURONA }), TL = c.TESTU_LIBREA.sortu(M, c.BURUKO_NEURONA), norm = c.HITZ_MOTORRA.norm;
  const D = c.HITZ_ESALDIAK;
  t.ok(D && D.e && Array.isArray(D.iturriak), 'armairua-hitz-esaldiak.js define HITZ_ESALDIAK');
  t.ok(D.iturriak.every(s => /^(Aisa|Ostalaritza|Mintzamena|Azterketak|Euskaltegiko fitxak|HABE · unitateak)\b/.test(s)), 'cada fuente es de un grupo admitido: Aisa, Ostalaritza, Mintzamena, exámenes, fichas del euskaltegi o HABE (' + D.iturriak.length + ' fuentes)');
  const COMERC = /bakarka(?! 1\(1-5 gaiak\) azterketa)|arian|assimil|ibaizabal|batxil|elhuyar|euskara egokia|gramatika osoa|gramatika erraza|aditu|booktegi|\bIKA \d|\bEGA [12]\b/i;
  t.ok(!D.iturriak.some(s => COMERC.test(s)), 'ninguna fuente es un libro comercial' + (D.iturriak.filter(s => COMERC.test(s)).length ? ' — ' + D.iturriak.filter(s => COMERC.test(s)).join(' | ') : ''));
  t.ok(!D.iturriak.some(s => /marijo|Microsoft Word|Copia de/i.test(s)), 'los nombres de fuente no llevan nombres de personas ni restos de Word');

  const V = {}; hz.entries.filter(e => e.cat === 'ad').forEach(e => { V['ad:' + norm(e.eu)] = e; });
  const AUX = {}; M.AUXL.forEach(x => (AUX[x.form] = AUX[x.form] || []).push(x));
  const TF = { oa: ['partizipioa', 'orain'], oh: ['burutugabea', 'orain'], ge: ['geroa', 'orain'], le: ['partizipioa', 'lehen'], lh: ['burutugabea', 'lehen'] };
  const bazt = new Set(JSON.parse(R('tools/hitz-esaldiak/baztertuak.json')).frases.map(x => norm(x[0])));
  let n = 0; const bad = [], unk = [], err = [], baz = [];
  for (const [k, ts] of Object.entries(D.e)) {
    const e = V[k]; if (!e) { bad.push(k + ': no es un verbo del Hiztegia'); continue; }
    const frs = new Set(e.aux || []); if (frs.has('dio')) frs.add('nork');
    for (const [tt, list] of Object.entries(ts)) {
      for (const x of list) {
        n++;
        const T = norm(x[0]).split(' ');
        if (tt === 'si') { if (!T.some(w => (AUX[w] || []).some(r => r.sint && norm(r.sint) === norm(e.eu)))) bad.push(k + ' si: ' + x[0]); }
        else {
          const f = norm(e.forms[TF[tt][0]] || '').split(' '), at = T.findIndex((w, i) => f.every((p, j) => T[i + j] === p));
          const auxOk = T.some(w => (AUX[w] || []).some(r => !r.sint && r.ald === TF[tt][1] && frs.has(r.fr)));
          if (at < 0 || !auxOk) bad.push(k + ' ' + tt + ': ' + x[0]);
        }
        if (D.iturriak[x[1]] == null) bad.push(k + ': fuente sin índice');
        const a = TL.analizatuEsaldia(x[0]);
        if ((a.akatsak || []).length) err.push(x[0]);
        if ((a.osoa || []).some(p => p.mota === 'ezezaguna' && /^\p{Ll}/u.test(p.form))) unk.push(x[0]);
        if (bazt.has(norm(x[0]))) baz.push(x[0]);
      }
    }
  }
  const sinEs = []; Object.values(D.e).forEach(ts => Object.values(ts).forEach(l => l.forEach(x => { if (!x[3] || !/\p{L}/u.test(x[3])) sinEs.push(x[0]); })));
  t.ok(!sinEs.length, 'cada frase lleva su traducción al castellano' + (sinEs.length ? ' — faltan ' + sinEs.length + ': ' + sinEs.slice(0, 3).join(' | ') : ''));
  t.ok(n > 0, n + ' frases públicas para ' + Object.keys(D.e).length + ' verbos');
  t.ok(!bad.length, 'cada frase tiene el verbo en la forma de su tiempo y un auxiliar compatible' + (bad.length ? ' — ' + bad.slice(0, 3).join(' | ') : ''));
  t.ok(!err.length, 'el analizador de armairua las lee sin errores' + (err.length ? ' — ' + err.slice(0, 3).join(' | ') : ''));
  t.ok(!unk.length, 'sin palabras desconocidas en minúscula' + (unk.length ? ' — ' + unk.slice(0, 3).join(' | ') : ''));
  t.ok(!baz.length, 'ninguna está en la lista de descartes revisada a mano');

  // todo está en el fichero publicado: la página no pide nada a pribatua/
  const sw = R('sw.js'), page = R('hitz-motorra.html');
  t.ok(/'armairua-hitz-esaldiak\.js'/.test(sw), 'sw.js precachea las frases');
  t.ok(!/pribatua\//.test(page) && !/HITZ_ESALDIAK_PRIBATUA/.test(page), 'hitz-motorra.html ya no carga nada de pribatua/');
  t.ok(/^pribatua\/$/m.test(R('.gitignore')), 'pribatua/ sigue fuera del repositorio');
}
