// ══════════════════════════════════════════════════════════════════════
// Gramatika · Aditzak eta kasuak → armairua-gramatika-kasuak.js
// ----------------------------------------------------------------------
// La tabla dinámica de gramatika.html#aditzak: cada verbo del Hiztegia con
// su marco (auxiliar) y los casos que piden sus complementos, cada caso con
// su declinación.
//
// De dónde sale cada cosa:
//   · verbos, castellano y auxiliar: bakarka-hiztegia.json (los 385 verbos);
//   · el auxiliar según el EEH (Egungo Euskararen Hiztegia, Ibon Sarasola,
//     UPV/EHU, CC BY 4.0): tools/gramatika/eeh-aditzak.json, que se rehace
//     con --eeh desde el volcado de ~/.armairua-corpus/eeh/EEH.sql.zip;
//   · el caso de cada complemento, con su frase: tools/gramatika/erregimenak.mjs
//     y la tabla KAS de tools/jokoa/lokuzioak.mjs (las dos ⚠ Claude);
//   · las formas declinadas: Hiztegia y motor de Buruko neurona;
//   · los casos (sufijos, declinación, trampas): Kasuen zuhaitza;
//   · frases reales: armairua-hitz-esaldiak.js (documentos de la carpeta EUS,
//     sin libros comerciales), cuando el analizador encuentra en la frase del
//     verbo una palabra en el caso de la tabla.
//
// Cada frase de la tabla pasa por el analizador de armairua: sin errores, con
// la palabra del hueco en el caso que dice la tabla y con un auxiliar del
// marco del verbo. Si algo falla, no se escribe nada.
//
//   node tools/gramatika/aditz-kasuak.mjs          → escribe armairua-gramatika-kasuak.js
//   node tools/gramatika/aditz-kasuak.mjs --check  → solo comprueba
//   node tools/gramatika/aditz-kasuak.mjs --eeh [EEH.sql.zip] → rehace también eeh-aditzak.json
// ══════════════════════════════════════════════════════════════════════
import fs from 'fs';
import os from 'os';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';
import * as LOKT from '../jokoa/lokuzioak.mjs';
import { ERREGIMENAK, BATUA, OHARRAK } from './erregimenak.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CHECK = process.argv.includes('--check');
const EEH_I = process.argv.indexOf('--eeh');
const EEH_ZIP = EEH_I >= 0 && process.argv[EEH_I + 1] && !/^--/.test(process.argv[EEH_I + 1]) ? process.argv[EEH_I + 1] : path.join(os.homedir(), '.armairua-corpus/eeh/EEH.sql.zip');
const EEH_JSON = path.join(ROOT, 'tools/gramatika/eeh-aditzak.json');
const OUT = path.join(ROOT, 'armairua-gramatika-kasuak.js');
const lc = s => String(s == null ? '' : s).toLowerCase();
const bare = s => lc(s).replace(/[¿?¡!.,;:«»"()…]/g, '');

// ── motores de armairua (como tools/jokoa/eraiki.mjs; sin «konpondu», que es lo lento y aquí no hace falta)
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['armairua-buruko-neurona-data.js', 'armairua-buruko-neurona-motorra.js', 'armairua-testu-librea.js', 'armairua-hitz-esaldiak.js']) {
  let src = R(f);
  if (f === 'armairua-testu-librea.js') {
    src = src.replace('function konpondu(toks, lists, b){', 'function konpondu(toks, lists, b){ return [];');
    if (!/konpondu\(toks, lists, b\)\{ return \[\];/.test(src)) throw new Error('no se pudo apagar konpondu en testu-librea');
  }
  vm.runInContext(src, ctx, { filename: f });
}
const hz = JSON.parse(R('bakarka-hiztegia.json'));
const M = ctx.BN_MOTORRA.sortu({ hz, katalogoa: ctx.BURUKO_NEURONA });
const TL = ctx.TESTU_LIBREA.sortu(M, ctx.BURUKO_NEURONA);
const HE = ctx.HITZ_ESALDIAK;
const ZH = (() => { const t = R('kasuen-zuhaitza.html'), i = t.indexOf('{"FAM"'); if (i < 0) throw new Error('sin datos en kasuen-zuhaitza.html'); return JSON.parse(t.slice(i, t.indexOf('</script>', i))); })();
const CASE_IDS = ZH.CASES.map(c => c.id);
const kasua = p => { if (!p || !p.kasua) return null; const k = M.kasuGakoa(p); return k === 'z' ? 'zerez' : k; };

// ── verbos del Hiztegia
const VS = hz.entries.filter(e => e.cat === 'ad');
const VBY = new Map(VS.map(v => [v.eu, v]));
const BAD = [];

// ── EEH: el auxiliar de cada acepción (da · du · dio · zaio) y las notas de régimen («-z atzizkiarekin»)
async function eehEraiki(){
  const L = await import('../jokoa/eeh-lib.mjs');
  const by = L.sarrerak(L.parseRows(L.readSql(EEH_ZIP)));
  const out = {};
  VS.forEach(v => {
    const es = by[lc(v.eu)] || []; if (!es.length) return;
    const aux = [], ohar = new Set();
    es.forEach(e => {
      L.adierak(e).forEach(a => { const m = a.tag.match(/\b(?:da|du|dio|zaio)(?:\s*[-\/]\s*(?:da|du|dio|zaio))*\b/); if (m) aux.push(a.n + ':' + m[0].replace(/\s+/g, '')); });
      [e].concat(e.subs || []).forEach(r => String(r.b || '').replace(/_oharra2_([\s\S]*?)_\/oharra2_/g, (m, s) => { const c = L.strip(s).replace(/\s+/g, ' ').replace(/-\s+/g, '-').replace(/–\s*/g, '-'); if (/atzi[kz]i/.test(c)) ohar.add(c); return m; }));
    });
    if (aux.length || ohar.size) out[v.eu] = { aux: aux.slice(0, 4).join(' · '), ohar: [...ohar].slice(0, 3) };
  });
  return out;
}
let EEH = {};
if (EEH_I >= 0 || !fs.existsSync(EEH_JSON)) {
  if (fs.existsSync(EEH_ZIP)) {
    EEH = await eehEraiki();
    if (!CHECK) fs.writeFileSync(EEH_JSON, JSON.stringify({ iturria: 'Egungo Euskararen Hiztegia (EEH), Ibon Sarasola, UPV/EHU · https://www.ehu.eus/eeh/ · CC BY 4.0', sortua: new Date().toISOString().slice(0, 10), aditzak: EEH }, null, 1) + '\n');
  } else if (EEH_I >= 0) { console.error('No encuentro el volcado del EEH en ' + EEH_ZIP); process.exit(1); }
  else console.error('aviso: sin tools/gramatika/eeh-aditzak.json ni volcado del EEH; la columna EEH saldrá vacía');
} else EEH = JSON.parse(fs.readFileSync(EEH_JSON, 'utf8')).aditzak;

// ── formas: Hiztegia y motor (nombres, lugares), pronombres y demostrativos
const TABLE = new Map();
function formTable(e){
  if (TABLE.has(e.id)) return TABLE.get(e.id);
  const t = {};
  M.formak(e).forEach(p => { if (p.form && p.gakoa && p.mota === 'izena') t[p.gakoa] = p.form; });
  // -z determinado (Kasuen zuhaitza: sg -az, pl -ez): el motor solo da el indeterminado (etxez). Se forma sobre NOR y NORI:
  // etxea → etxeaz, euskara → euskaraz, txakurra → txakurraz · etxeei → etxeez, lagunei → lagunez
  if (!t['sg.zerez'] && t['sg.nor'] && e.cat === 'iz') t['sg.zerez'] = t['sg.nor'] + 'z';
  if (!t['pl.zerez'] && /ei$/.test(t['pl.nori'] || '')) t['pl.zerez'] = t['pl.nori'].slice(0, -1) + 'z';
  TABLE.set(e.id, t); return t;
}
const PRON = hz.pronouns.filter(p => p.pers !== '2s-hi');            // ni zu hura gu zuek haiek
const pkey = c => c === 'zerez' ? 'z' : c;
function forma(g, n){
  const [z, c0] = g.indexOf('.') >= 0 ? g.split('.') : ['', g], c = c0;
  if (CASE_IDS.indexOf(c) < 0) return { err: 'el caso «' + c + '» no está en Kasuen zuhaitza' };
  if (z === 'pr' || z === 'er') {
    const L = z === 'pr' ? PRON : hz.demonstratives, x = L.find(p => p.eu === n);
    if (!x) return { err: 'no encuentro el ' + (z === 'pr' ? 'pronombre' : 'demostrativo') + ' «' + n + '»' };
    const f = x.forms[pkey(c)]; if (!f) return { err: '«' + n + '» no tiene la forma ' + c };
    return { f, k: c, d: { pr: (z === 'pr' ? PRON : hz.demonstratives).map(p => [p.eu, p.forms[pkey(c)] || '']) } };
  }
  const e = z ? M.lemma(n, 'iz') : M.lemma(n, 'lek');
  if (!e) return { err: 'no encuentro ' + (z ? 'el nombre' : 'el lugar') + ' «' + n + '» en el Hiztegia' };
  const t = formTable(e), f = t[g];
  if (!f) return { err: '«' + n + '» no tiene la forma ' + g };
  const d = z ? { sg: t['sg.' + c] || '', pl: t['pl.' + c] || '', mg: t['mg.' + c] || '' } : { lek: f };
  return { f, k: z === 'mg' && c === 'nor' ? 'mugagabe' : c, d, biz: !!e.biz };
}

// ── marcos: lo que el auxiliar pide (NOR · NOR-NORK · NOR-NORI · NOR-NORI-NORK)
const MARKOA = { nor: ['nor'], nork: ['nork', 'nor'], nori: ['nor', 'nori'], dio: ['nork', 'nor', 'nori'] };
const markoak = v => BATUA[v.eu] ? [BATUA[v.eu]] : v.aux.slice();
// los marcos que da el EEH (da → NOR, du → NOR-NORK, zaio → NOR-NORI, dio → NOR-NORI-NORK): también valen en las frases
const EEHFR = { da: 'nor', du: 'nork', zaio: 'nori', dio: 'dio' };
const eehMarkoak = v => { const a = (EEH[v.eu] || {}).aux || ''; return [...new Set((a.match(/\b(da|du|dio|zaio)\b/g) || []).map(x => EEHFR[x]))]; };

// ── las frases de la tabla: de Lokuzioak (KAS, ya en Jokoa) y de erregimenak.mjs
const OSAG = new Map();                          // verbo → [complemento]
const LOKPIEZA = new Map(LOKT.KAS.map(x => [x[0], x[0].split(' ')[0]]));
function gehitu(verb, g, n, q, es, oh, s){
  const v = VBY.get(verb); if (!v) { BAD.push('«' + verb + '» no está en el Hiztegia'); return; }
  const fo = forma(g, n); if (fo.err) { BAD.push(verb + ': ' + fo.err); return; }
  let eu = q.replace('___', fo.f); if (/^___/.test(q)) eu = eu.charAt(0).toUpperCase() + eu.slice(1);
  const a = TL.analizatuEsaldia(eu);
  // el analizador no lee -taz en los demostrativos (horretaz) ni el -z determinado (lagunaz): ahí no se le pide el caso
  const hutsunea = /^er\./.test(g) || /^(sg|pl)\.zerez$/.test(g);
  const pieza = new RegExp('(^|[«(\\s,])(' + [fo.f, v.eu.split(' ')[0]].map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')([»),\\s]|$)', 'i');
  const akatsak = a.akatsak.map(k => typeof k === 'string' ? k : (k && (k.mezua || k.msg)) || JSON.stringify(k))
    .filter(k => !((hutsunea || v.tax.indexOf('VG3') >= 0) && pieza.test(k)));
  if (akatsak.length) { BAD.push('«' + eu + '»: ' + akatsak.join(' / ')); return; }
  const p = a.osoa.find(x => bare(x.form) === lc(fo.f));
  if (!p) { BAD.push('«' + eu + '»: no encuentro la pieza «' + fo.f + '»'); return; }
  const k = kasua(p);
  if (!hutsunea && k && k !== fo.k) { BAD.push('«' + eu + '»: el analizador lee «' + fo.f + '» como ' + (k || p.mota) + ', no como ' + fo.k); return; }
  // el auxiliar: de un marco del verbo; con NORI, NOR-NORI o NOR-NORI-NORK (el dativo cambia el auxiliar)
  const ok = markoak(v).concat(eehMarkoak(v), fo.k === 'nori' ? ['nori', 'dio'] : []);
  const aux = a.osoa.filter(x => x.mota === 'aux').map(x => (M.AUX[lc(x.form)] || []).map(r => r.fr)).filter(r => r.length);
  if (!aux.length) { BAD.push('«' + eu + '»: no encuentro el auxiliar'); return; }
  if (!aux.every(rs => rs.some(fr => ok.indexOf(fr) >= 0))) { BAD.push('«' + eu + '»: el auxiliar no es del marco de ' + verb + ' (' + ok.join(', ') + ')'); return; }
  const fr = (aux[0].find(x => ok.indexOf(x) >= 0)) || '';
  (OSAG.get(verb) || OSAG.set(verb, []).get(verb)).push({ k: fo.k, g, n, f: fo.f, eu, es, oh: oh || '', s, fr, d: fo.d });
}
LOKT.KAS.forEach(([eu, g, n, q, es, ds, oh]) => gehitu(eu, g, n, q, es, oh, 'j'));
ERREGIMENAK.forEach(([eu, g, n, q, es, oh]) => gehitu(eu, g, n, q, es, oh, 'c'));
Object.keys(BATUA).forEach(w => { if (!VBY.has(w)) BAD.push('BATUA: «' + w + '» no está en el Hiztegia'); });
Object.keys(OHARRAK).forEach(w => { if (!VBY.has(w)) BAD.push('OHARRAK: «' + w + '» no está en el Hiztegia'); });
// un verbo no repite caso con la misma palabra
OSAG.forEach((os, w) => { const seen = new Set(); os.forEach(o => { const key = o.k + '|' + o.f; if (seen.has(key)) BAD.push(w + ': el caso ' + o.k + ' con «' + o.f + '» sale dos veces'); seen.add(key); }); });
if (BAD.length) { console.error('Aditzak eta kasuak: hay problemas en la tabla:\n  · ' + BAD.join('\n  · ')); process.exit(1); }

// ── frases reales de los documentos: la frase del verbo con una palabra en el caso de la tabla
const ANAL = new Map(), anal = s => ANAL.has(s) ? ANAL.get(s) : (ANAL.set(s, TL.analizatuEsaldia(s)), ANAL.get(s));
const DOK_MAX = 2;
// «azken urteetan», «udan», «orduan», «jan aurretik»: tiempo o posposición, no el lugar que pide el verbo
const EZ_LEKU = hz.entries.filter(e => (e.cat === 'iz' && e.field === 'den') || e.cat === 'post')
  .map(e => lc(e.eu).replace(/\s.*$/, '').replace(/^(.{3,})an$/, '$1')).filter(w => /^[a-zñ]{3,}$/.test(w));   // aurrean → aurre (aurretik), gainean → gaine
const ezLeku = (k, f) => /^(non|nora|nondik)$/.test(k) && EZ_LEKU.some(w => lc(f).indexOf(w) === 0);
let dokN = 0;
function dokumentuak(v){
  const ts = HE.e['ad:' + v.eu]; if (!ts) return [];
  const want = new Set((OSAG.get(v.eu) || []).map(o => o.k).filter(k => k !== 'nor' && k !== 'nork' && k !== 'mugagabe'));
  markoak(v).forEach(m => { if (m === 'nori' || m === 'dio') want.add('nori'); });
  if (!want.size) return [];
  const fs_ = [];
  Object.values(ts).forEach(arr => arr.forEach(f => fs_.push(f)));
  fs_.sort((a, b) => a[0].length - b[0].length);
  const out = [], per = {};
  fs_.forEach(f => {
    if (/[()\[\]\/]/.test(f[0])) return;
    const a = anal(f[0]);
    if (a.akatsak.length) return;                // solo frases que el analizador lee sin errores
    a.osoa.forEach(p => {
      const k = kasua(p); if (!k || !want.has(k) || (per[k] || 0) >= DOK_MAX || ezLeku(k, p.form)) return;
      if (out.some(o => o.eu === f[0] && o.k === k)) return;
      per[k] = (per[k] || 0) + 1;
      out.push({ k, f: p.form.replace(/[.,;:!?¿¡«»"]+/g, ''), eu: f[0], es: f[3] || '', i: HE.iturriak[f[1]] || '', p: f[2] || null, c: f[4] === 1 ? 1 : 0 });
    });
  });
  dokN += out.length;
  return out;
}

// ── salida
const TAX = { VG2: 'S', VG3: 'K', VG4: 'D', VG5: 'B' };
const aditzak = VS.map(v => {
  const o = (OSAG.get(v.eu) || []).map(x => ({ k: x.k, n: x.n, f: x.f, eu: x.eu, es: x.es, oh: x.oh, s: x.s, fr: x.fr, d: x.d }));
  const r = { eu: v.eu, es: v.es, aux: v.aux.slice(), t: v.tax.map(t => TAX[t] || '').join('') };
  if (BATUA[v.eu]) r.b = BATUA[v.eu];
  if (EEH[v.eu]) { if (EEH[v.eu].aux) r.eeh = EEH[v.eu].aux; if ((EEH[v.eu].ohar || []).length) r.eo = EEH[v.eu].ohar; }
  if (OHARRAK[v.eu]) r.oh = OHARRAK[v.eu];
  if (o.length) r.o = o;
  const dk = dokumentuak(v); if (dk.length) r.dok = dk;
  r.src = v.src.join(' ');
  return r;
}).sort((a, b) => a.eu.localeCompare(b.eu, 'eu'));

const kasuak = {};
ZH.CASES.forEach(c => { kasuak[c.id] = { name: c.name, tipo: c.tipo, fam: c.fam, qw: c.qw, short: c.short, suf: c.suf, decl: c.decl, key: c.key, trap: c.trap || '', ex: c.ex || null, lvl: c.lvl || '' }; });
const pron = {}; CASE_IDS.forEach(c => { const r = PRON.map(p => p.forms[pkey(c)] || ''); if (r.some(Boolean)) pron[c] = r; });

const DATA = {
  bertsioa: 1,
  sortua: new Date().toISOString().slice(0, 10),
  iturriak: {
    hiztegia: 'Hiztegia · Bakarka (verbos, castellano y auxiliar; formas declinadas)',
    eeh: 'Egungo Euskararen Hiztegia (EEH), Ibon Sarasola, UPV/EHU · CC BY 4.0',
    c: '⚠ Claude · tabla de complementos (tools/gramatika/erregimenak.mjs), para revisar',
    j: '⚠ Claude · Jokoa, Lokuzioak · Kasua (tools/jokoa/lokuzioak.mjs), para revisar',
    zh: 'Kasuen zuhaitza (sufijos, declinación y trampas de cada caso)'
  },
  zutabeak: ['nor', 'nork', 'nori', 'noren', 'norekin', 'norentzat', 'zerez', 'non', 'nora', 'nondik', 'norengana'],
  markoak: MARKOA,
  pertsonak: PRON.map(p => p.eu),
  pron,
  kasuak,
  aditzak
};
const nO = aditzak.reduce((s, v) => s + (v.o || []).length, 0), nV = aditzak.filter(v => v.o).length;
const txt = '/* ══ Armairua · Gramatika — Aditzak eta kasuak: qué caso pide cada verbo (gramatika.html#aditzak)\n' +
  '   Generado por tools/gramatika/aditz-kasuak.mjs el ' + DATA.sortua + '. No editar a mano.\n' +
  '   ' + aditzak.length + ' verbos del Hiztegia con su marco; ' + nO + ' complementos con frase en ' + nV + ' verbos (⚠ Claude, comprobadas con el analizador);\n' +
  '   el auxiliar según el EEH (CC BY 4.0); ' + dokN + ' frases reales de los documentos (armairua-hitz-esaldiak.js).\n' +
  '   aditza {eu, es, aux:[marcos del Hiztegia], b: marco de batua si difiere, t: S sintético · K compuesto · D dativo inesperado · B doble auxiliar,\n' +
  '           eeh, eo: notas del EEH, oh: nota, o:[complemento], dok:[frase real], src}\n' +
  '   complemento {k: caso, n: palabra, f: forma, eu, es, oh, s: c (erregimenak) · j (Lokuzioak), fr: marco del auxiliar, d: declinación}  */\n' +
  'var ADITZ_KASUAK = ' + JSON.stringify(DATA) + ';\n';
console.error('aditzak: ' + aditzak.length + ' · con complementos ' + nV + ' (' + nO + ' frases) · EEH ' + Object.keys(EEH).length + ' · frases reales ' + dokN + ' · ' + (txt.length / 1024).toFixed(0) + ' KB');
if (!CHECK) fs.writeFileSync(OUT, txt);
