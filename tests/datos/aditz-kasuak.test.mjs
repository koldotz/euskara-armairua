// «Aditzak · kasuak» de gramatika.html (armairua-gramatika-kasuak.js, generado por
// tools/gramatika/aditz-kasuak.mjs): están los 385 verbos del Hiztegia con su marco;
// cada complemento de las dos tablas ⚠ Claude (erregimenak.mjs y el KAS de Lokuzioak)
// ha llegado, con su palabra dentro de la frase y su declinación igual a la del
// Hiztegia; los verbos con otro auxiliar en batua llevan el marco y la nota; el EEH
// cuadra con el marco de batua; y las frases reales son de verdad del documento del
// verbo y de una fuente que no es un libro comercial.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { pathToFileURL } from 'url';

export default async function(t){
  const R = f => fs.readFileSync(path.join(t.root, f), 'utf8');
  const c = {}; c.window = c; vm.createContext(c);
  for (const f of ['armairua-gramatika-kasuak.js', 'armairua-hitz-esaldiak.js']) vm.runInContext(R(f), c, { filename: f });
  vm.runInContext('this.A = ADITZ_KASUAK; this.HE = HITZ_ESALDIAK;', c);
  const A = c.A, HE = c.HE, hz = JSON.parse(R('bakarka-hiztegia.json'));
  const { ERREGIMENAK, BATUA, OHARRAK } = await import(pathToFileURL(path.join(t.root, 'tools/gramatika/erregimenak.mjs')).href);
  const { KAS } = await import(pathToFileURL(path.join(t.root, 'tools/jokoa/lokuzioak.mjs')).href);
  const lc = s => String(s || '').toLowerCase();

  // ── los verbos y su marco
  const VS = hz.entries.filter(e => e.cat === 'ad'), by = new Map(A.aditzak.map(v => [v.eu, v]));
  t.ok(A.aditzak.length === VS.length && VS.every(e => by.has(e.eu)), 'están los ' + VS.length + ' verbos del Hiztegia');
  const auxBad = VS.filter(e => by.get(e.eu).aux.join() !== e.aux.join()).map(e => e.eu);
  t.ok(!auxBad.length, 'el marco de cada verbo es el del Hiztegia' + (auxBad.length ? ': ' + auxBad.join(', ') : ''));
  t.ok(A.zutabeak.every(k => A.kasuak[k]) && Object.keys(A.kasuak).length === 17, 'las columnas son casos de Kasuen zuhaitza (17 casos, ' + A.zutabeak.length + ' columnas)');

  // ── los complementos: todos los de las dos tablas, con su palabra en la frase
  const os = A.aditzak.flatMap(v => (v.o || []).map(o => Object.assign({ v: v.eu }, o)));
  t.ok(os.length === ERREGIMENAK.length + KAS.length && os.filter(o => o.s === 'c').length === ERREGIMENAK.length && os.filter(o => o.s === 'j').length === KAS.length,
    'llegan los ' + ERREGIMENAK.length + ' complementos de erregimenak.mjs y los ' + KAS.length + ' de Lokuzioak (' + os.length + ')');
  const noForm = os.filter(o => lc(o.eu).indexOf(lc(o.f)) < 0 || !o.es || !A.kasuak[o.k]).map(o => o.v + ': ' + o.eu);
  t.ok(!noForm.length, 'cada frase lleva la palabra del caso, su castellano y un caso que existe' + (noForm.length ? ': ' + noForm.join(' | ') : ''));
  const norByForm = {}; hz.entries.filter(e => e.cat === 'iz' && e.forms).forEach(e => { norByForm[e.eu] = e.forms; });
  const declBad = [];
  os.forEach(o => {
    const f = norByForm[o.n], d = o.d || {}; if (!f || (!d.sg && !d.pl)) return;
    ['sg', 'pl'].forEach(z => { const h = f[z] && f[z][o.k]; if (h && d[z] && h !== d[z]) declBad.push(o.v + ' · ' + o.n + ' ' + z + '.' + o.k + ': ' + d[z] + ' ≠ ' + h); });
  });
  t.ok(!declBad.length, 'la declinación de cada palabra es la del Hiztegia' + (declBad.length ? ': ' + declBad.join(' | ') : ''));
  const frBad = os.filter(o => !/^(nor|nork|nori|dio)$/.test(o.fr) || (o.k === 'nori' && !/^(nori|dio)$/.test(o.fr))).map(o => o.v + ' (' + o.fr + ')');
  t.ok(!frBad.length, 'cada frase dice con qué auxiliar va; con NORI, NOR-NORI o NOR-NORI-NORK' + (frBad.length ? ': ' + frBad.join(', ') : ''));

  // ── marco de batua, notas y EEH
  const bat = Object.keys(BATUA).filter(w => by.get(w).b !== BATUA[w] || !by.get(w).oh);
  t.ok(!bat.length, 'los verbos que el Hiztegia marca NOR-NORI y en batua son NOR-NORI-NORK llevan el marco de batua y su nota' + (bat.length ? ': ' + bat.join(', ') : ''));
  t.ok(Object.keys(OHARRAK).every(w => by.get(w).oh === OHARRAK[w]), 'las notas de los verbos llegan tal cual');
  const eehBad = Object.keys(BATUA).filter(w => by.get(w).eeh && !/\bdio\b/.test(by.get(w).eeh));
  t.ok(A.aditzak.filter(v => v.eeh).length > 300 && !eehBad.length, 'el EEH da el auxiliar de ' + A.aditzak.filter(v => v.eeh).length + ' verbos y confirma dio en los de batua' + (eehBad.length ? ': ' + eehBad.join(', ') : ''));

  // ── frases reales: del verbo, con la palabra, de una fuente admitida
  const COMERC = /bakarka(?! 1\(1-5 gaiak\) azterketa)|arian|assimil|ibaizabal|batxil|elhuyar|euskara egokia|gramatika osoa|gramatika erraza|aditu|booktegi|\bIKA \d|\bEGA [12]\b/i;
  const doks = A.aditzak.flatMap(v => (v.dok || []).map(d => Object.assign({ v: v.eu }, d)));
  const dokBad = doks.filter(d => {
    const ts = HE.e['ad:' + d.v]; if (!ts) return true;
    const fr = Object.values(ts).flat().find(f => f[0] === d.eu);
    return !fr || fr[3] !== d.es || HE.iturriak[fr[1]] !== d.i || lc(d.eu).indexOf(lc(d.f)) < 0 || COMERC.test(d.i);
  }).map(d => d.v + ': ' + d.eu);
  t.ok(doks.length > 20 && !dokBad.length, doks.length + ' frases reales: cada una es del verbo en armairua-hitz-esaldiak.js, con su fuente y su traducción, y sin libros comerciales' + (dokBad.length ? ': ' + dokBad.join(' | ') : ''));
  t.ok(doks.every(d => !/^(non|nora|nondik)$/.test(d.k) || !/^(urte|egun|ordu|uda|negu|aurre|aste)/i.test(d.f)), 'las de lugar no son de tiempo ni posposiciones (azken urteetan, udan, jan aurretik)');
}
