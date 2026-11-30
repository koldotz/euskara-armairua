// Frases de los documentos bajo la ficha de Hitz-motorra (armairua-hitz-esaldiak.js,
// generado por tools/hitz-esaldiak/bilatu.mjs): solo fuentes públicas en el fichero
// publicado; cada frase tiene el verbo en el tiempo que dice con un auxiliar de marco
// compatible; el analizador de armairua la lee sin errores; ninguna está en la lista
// de descartes; y las privadas (pribatua/) no llegan ni a git ni a sw.js.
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
  t.ok(D.iturriak.every(s => /^(Aisa|Ostalaritza|Mintzamena)\b/.test(s)), 'el fichero publicado solo trae fuentes públicas: Aisa, Ostalaritza y Mintzamena (' + D.iturriak.length + ' fuentes)');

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
  t.ok(n > 0, n + ' frases públicas para ' + Object.keys(D.e).length + ' verbos');
  t.ok(!bad.length, 'cada frase tiene el verbo en la forma de su tiempo y un auxiliar compatible' + (bad.length ? ' — ' + bad.slice(0, 3).join(' | ') : ''));
  t.ok(!err.length, 'el analizador de armairua las lee sin errores' + (err.length ? ' — ' + err.slice(0, 3).join(' | ') : ''));
  t.ok(!unk.length, 'sin palabras desconocidas en minúscula' + (unk.length ? ' — ' + unk.slice(0, 3).join(' | ') : ''));
  t.ok(!baz.length, 'ninguna está en la lista de descartes revisada a mano');

  // privadas: solo en local
  const sw = R('sw.js'), page = R('hitz-motorra.html');
  t.ok(!/hitz-esaldiak-pribatua/.test(sw), 'sw.js no precachea las frases privadas');
  t.ok(!/<script src="pribatua\//.test(page), 'hitz-motorra.html no carga pribatua/ con una etiqueta fija');
  const at = page.indexOf('pribatua/hitz-esaldiak-pribatua.js'), loader = page.slice(page.lastIndexOf('<script>', at), at);
  t.ok(at > 0 && /if \(!local\) return;/.test(loader), 'las frases privadas solo se piden cuando la página se abre en local');
  t.ok(/^pribatua\/$/m.test(R('.gitignore')), 'pribatua/ sigue fuera del repositorio');
}
