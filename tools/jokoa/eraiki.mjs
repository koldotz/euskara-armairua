// ══════════════════════════════════════════════════════════════════════
// Jokoa · orokorra: el banco de preguntas de los 19 juegos de jokoa.html
// ----------------------------------------------------------------------
// Prepara de antemano todo lo que la página necesita. Así cada pregunta sale
// al momento y el navegador no tiene que cargar el Hiztegia (1 MB) ni pasar
// el analizador de armairua, que en algunas frases tarda segundos.
//
// Fuentes (todas ya publicadas en armairua):
//   · Mintzamena (Gobierno Vasco · UZEI 2015): frases y casillas de sustitución
//     con el castellano del libro, y palabras del libro;
//   · Ostalaritza (HABE · Elhuyar 2005): líneas de diálogo con su castellano
//     y el glosario;
//   · Hitz-motorra: las frases sueltas de los documentos (exámenes, fichas del
//     euskaltegi, HABE, Aisa) con su verbo y su tiempo. Casi todas las
//     traducciones son de Claude: van marcadas (cl = 1);
//   · Hiztegia · Bakarka: palabras de los libros con traducción, rasgos y
//     formas generadas por el motor (⚠ Claude);
//   · Kasuen zuhaitza: los 17 casos en 5 familias, su pregunta y su explicación;
//   · Buruko neurona: tablas de auxiliares, capas de los casos y escenas;
//   · tools/jokoa/lokuzioak.mjs (⚠ Claude, para revisar): frases del juego
//     Lokuzioak donde no hay reales y el caso que pide cada verbo. Van fuera
//     de S, con la marca cl = 2 («⚠ frase de Claude»).
//   · Egungo Euskararen Hiztegia (EEH · Ibon Sarasola, UPV/EHU · CC BY 4.0):
//     la definición de cada palabra de la rueda Azalpenak, tal cual, con una
//     pista fácil A1–A2 escrita por Claude (tools/jokoa/eeh.mjs → azalpenak.json).
//   · Ordu Asmatu: las frases con horas de tools/jokoa/orduak.json (Mintzamena,
//     Ostalaritza y la carpeta EUS sin libros comerciales; tools/jokoa/orduak.mjs),
//     con la hora y el caso de cada expresión. Las reglas, las formas y las trampas
//     las pone armairua-orduak.js en la página. Van en J.or, con sus propias fuentes.
//   · Hitz bikiak, Alderantziz y Bikoteak: los sinónimos y antónimos de tools/jokoa/sinonimoak.json
//     (tools/jokoa/sinonimoak.mjs): parejas que el EEH une (ant, «X ez dena», definición, ik),
//     revisadas a mano, y opuestos básicos que el EEH no marca (⚠ Claude). Van en J.hb.
// El análisis por piezas de cada frase es el del motor de armairua: TESTU_LIBREA
// con la búsqueda de arreglos apagada, como en tools/hitz-esaldiak.
//
// La página saca las opciones y los distractores de las tablas que van aquí
// (formas de cada nombre, formas de cada verbo, auxiliares), y por eso el
// fichero no repite una pregunta por cada nivel.
//
//   node tools/jokoa/eraiki.mjs          → escribe armairua-jokoa-data.js
//   node tools/jokoa/eraiki.mjs --check  → solo comprueba y cuenta
// ══════════════════════════════════════════════════════════════════════
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';
import * as LOKT from './lokuzioak.mjs';
import { formakSortu, indizea, esaldia } from './azalpenak-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CHECK = process.argv.includes('--check');
const T0 = Date.now(), lap = m => console.error(((Date.now() - T0) / 1000).toFixed(1) + ' s · ' + m);

// ── motores de armairua en un contexto aislado
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['armairua-buruko-neurona-data.js', 'armairua-buruko-neurona-motorra.js', 'armairua-testu-librea.js',
  'armairua-a1-data.js', 'armairua-a1-mintzamena-data.js', 'armairua-a2-ostalaritza-data.js', 'armairua-hitz-motorra.js', 'armairua-hitz-esaldiak.js']) {
  let src = R(f);
  if (f === 'armairua-testu-librea.js') {
    src = src.replace('function konpondu(toks, lists, b){', 'function konpondu(toks, lists, b){ return [];');
    if (!/konpondu\(toks, lists, b\)\{ return \[\];/.test(src)) throw new Error('no se pudo apagar konpondu en testu-librea');
  }
  vm.runInContext(src, ctx, { filename: f });
}
// Mintzamena aplanado: el mismo código que usa a1.html (window.MZ), para leer las frases igual que el Jokoa del A1
{
  const a1 = R('a1.html'), i = a1.indexOf('window.MZ = (function(){');
  if (i < 0) throw new Error('no encuentro window.MZ en a1.html');
  vm.runInContext(a1.slice(i, a1.indexOf('</script>', i)), ctx, { filename: 'a1.html#MZ' });
}
// Kasuen zuhaitza: familias, casos, preguntas y explicaciones
const ZH = (() => { const t = R('kasuen-zuhaitza.html'), i = t.indexOf('{"FAM"'); if (i < 0) throw new Error('sin datos en kasuen-zuhaitza.html'); return JSON.parse(t.slice(i, t.indexOf('</script>', i))); })();

const hz = JSON.parse(R('bakarka-hiztegia.json'));
const K = ctx.BURUKO_NEURONA;
const M = ctx.BN_MOTORRA.sortu({ hz, katalogoa: K });
const TL = ctx.TESTU_LIBREA.sortu(M, K);
const HM = ctx.HITZ_MOTORRA;
const U = HM.eraiki(hz, ctx.A1_DATA, ctx.A2_OSTALARITZA);
const MZ = ctx.MZ, OS = ctx.A2_OSTALARITZA, HE = ctx.HITZ_ESALDIAK, A1 = ctx.A1_DATA;
lap('motores listos');

// ── utilidades
const nrm = s => String(s == null ? '' : s).toLowerCase().replace(/[¿?¡!.,;:«»"“”()]/g, ' ').replace(/\s+/g, ' ').trim();
const clean = s => String(s == null ? '' : s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const lc = s => String(s).toLowerCase();
// pseudoaleatorio fijo: el banco sale igual en cada ejecución
let SEED = 20261210;
function rnd(){ SEED = (SEED * 1103515245 + 12345) & 0x7fffffff; return SEED / 0x7fffffff; }
function shuffle(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const uniq = a => [...new Set(a)];
const esShort = s => clean(String(s || '').split(/;|\n/)[0]).replace(/\s*\(.*?\)\s*/g, ' ').trim();

// ── casos (Kasuen zuhaitza + capas de Buruko neurona)
const GERUZA = {}; M.GERUZAK.forEach(g => { GERUZA[g.id] = g.c; });
const CASE_IDS = ZH.CASES.map(c => c.id);
const FAM_OF = {}; ZH.FAM.forEach(f => [f.root].concat(f.kids).forEach(k => { FAM_OF[k] = f.id; }));
function caseOf(g){ g = String(g || ''); if (g === 'mg.nor') return 'mugagabe'; return g.indexOf('.') >= 0 ? g.split('.')[1] : g; }
function zenbOf(g){ g = String(g || ''); return g.indexOf('.') >= 0 ? g.split('.')[0] : ''; }

// ── auxiliares (tablas de Buruko neurona): la página elige con ellas los distractores
const AX = M.AUXL.map(x => [x.form, x.fr, x.ald, x.taula, x.NOR || '', x.NORK || '', x.NORI || '', x.sint || '']);
const auxRead = f => (M.AUX[lc(f)] || [])[0] || null;
const auxN = f => (M.AUX[lc(f)] || []).length;

// ── 1 · fuentes y frases
const I = [];                                   // fuentes: [id, etiqueta, grupo (mz|os|dok)]
const Iidx = {};
function src(id, label, group){ if (Iidx[id] == null) { Iidx[id] = I.length; I.push([id, label, group]); } return Iidx[id]; }
const Z = [];                                   // situaciones («¿dónde se oye?»): [etiqueta, grupo, bloque]
const Zidx = {};
function sit(id, label, group, blk){ if (Zidx[id] == null) { Zidx[id] = Z.length; Z.push([label, group, blk]); } return Zidx[id]; }
const B = {};                                   // bloques del libro: id → etiqueta
const MZB = {}; MZ.D.b.forEach(b => { MZB[b.id] = b; B['mz:' + b.id] = 'Mintzamena · ' + b.eu; });
B['os:1'] = 'Ostalaritza · Tabernan'; B['os:2'] = 'Ostalaritza · Jatetxean';
const S = [], seen = new Map();
function addS(o){
  const k = nrm(o.eu); if (!k || k.split(' ').length < 2) return;
  if (seen.has(k)) { const p = S[seen.get(k)]; if (o.ann) p.ann = (p.ann || []).concat(o.ann); return; }
  seen.set(k, S.length); S.push(o);
}
// a) Mintzamena: filas y combinaciones de las casillas (sin las listas de palabras)
MZ.pairs.forEach(p => {
  if (p.w) return;
  const st = MZ.byId[p.s], b = MZB[p.b];
  addS({ eu: clean(p.eu), es: clean(p.es), cl: 0, i: src('mz:' + p.b, 'Mintzamena · ' + b.eu, 'mz'), p: st.p || null, z: sit('mz:' + p.s, st.n + '. ' + st.eu, 'mz', 'mz:' + p.b), lab: 'Mintzamena · ' + st.n + '. ' + st.eu });
});
// b) Ostalaritza: líneas de diálogo con su castellano
OS.units.forEach(u => {
  const vol = u.n <= 10 ? 1 : 2;
  (u.dial || []).forEach(d => { if (Array.isArray(d) && typeof d[1] === 'string' && typeof d[2] === 'string') addS({ eu: clean(d[1]), es: clean(d[2]), cl: 0, i: src('os:' + vol, 'Ostalaritza · ' + (vol === 1 ? 'Tabernan' : 'Jatetxean'), 'os'), p: u.orr || null, z: sit('os:' + u.n, u.n + '. ' + u.eu, 'os', 'os:' + vol), lab: 'Ostalaritza · ' + u.n + '. ' + u.eu }); });
});
// c) Hitz-motorra: frases de los documentos con su verbo y su tiempo
const DOKTYPE = n => /^Azterketak/.test(n) ? ['azterketak', 'Azterketak'] : /^Euskaltegiko fitxak/.test(n) ? ['fitxak', 'Euskaltegiko fitxak'] : /^HABE/.test(n) ? ['habe', 'HABE · unitateak'] : /^Aisa/.test(n) ? ['aisa', 'Aisa'] : ['beste', 'Beste dokumentuak'];
for (const [k, ts] of Object.entries(HE.e)) for (const [t, arr] of Object.entries(ts)) arr.forEach(f => {
  const name = HE.iturriak[f[1]] || '', dt = DOKTYPE(name);
  addS({ eu: clean(f[0]), es: clean(f[3]), cl: f[4] === 1 ? 1 : 0, i: src('dok:' + dt[0], 'Dokumentuak · ' + dt[1], 'dok'), p: f[2] || null, z: null, lab: name, ann: [[k, t]] });
});
lap('frases: ' + S.length);

// análisis de cada frase; las que llevan paréntesis, barras o comillas no se trocean (la reconstrucción no sería fiel)
S.forEach(s => {
  const a = TL.analizatuEsaldia(s.eu);
  s.a = a; s.ok = !a.akatsak.length && !!a.osoa.length && !/[()\[\]\/«»"“”]/.test(s.eu);
  s.unk = a.osoa.filter(p => p.mota === 'ezezaguna').length;
});
// «edan zuen», «jo zuen»: el analizador lee a veces «zuen» como «vuestro» (NOREN) justo detrás del verbo; ahí es el auxiliar
let zuenFix = 0;
S.forEach(s => s.a.osoa.forEach((p, j) => {
  const pr = s.a.osoa[j - 1];
  if (p.form.toLowerCase() === 'zuen' && p.mota !== 'aux' && pr && pr.mota === 'aditza') { p.mota = 'aux'; delete p.kasua; delete p.w; delete p.zenb; delete p.gakoa; zuenFix++; }
}));
lap('análisis: ' + S.filter(s => s.ok).length + ' frases troceadas · «zuen» auxiliar: ' + zuenFix);

// ── 2 · palabras: universo de Hitz-motorra (nivel y campo) + traducción de cada fuente
const FIELD_EU = { fam:'Familia eta pertsonak', gorp:'Gorputza eta osasuna', etx:'Etxea eta gauzak', jan:'Janaria eta edaria', arr:'Arropa eta osagarriak', nat:'Natura eta eguraldia', hiri:'Hiria, lekuak eta garraioa', lan:'Lana, eskola eta gizartea', den:'Denbora eta egutegia', kult:'Kultura, aisia eta hedabideak', abs:'Ideiak eta sentimenduak',
  ad:'Aditzak', izl:'Adjektiboak', lek:'Leku-izenak', adb:'Adberbioak', zenb:'Zenbakiak eta neurriak', esk:'Esamoldeak', gram:'Hitz funtzionalak', beste:'Beste batzuk' };
const FIELD_ES = Object.assign({}, hz.meta.fields, { ad:'Verbos', izl:'Adjetivos', lek:'Lugares', adb:'Adverbios', zenb:'Números y medidas', esk:'Expresiones', gram:'Palabras gramaticales', beste:'Otras' });
const FIELD_ORD = ['fam', 'gorp', 'etx', 'jan', 'arr', 'nat', 'hiri', 'lan', 'den', 'kult', 'abs', 'ad', 'izl', 'lek', 'adb', 'zenb', 'esk', 'gram', 'beste'];
// campo de las palabras que no están en el Hiztegia, por el tema de su lista (⚠ Claude: reglas de palabras clave)
function fieldOfTheme(t, cat){
  const s = nrm(String(t || '').replace(/^⚠\s*/, '').replace(/^\d+(\.\d+)?\s+/, '').replace(/^mintzamena · /i, ''));
  if (cat === 'ad' || /aditz/.test(s)) return 'ad';
  if (/senitarte|familia/.test(s)) return 'fam';
  if (/gorputz|osasun/.test(s)) return 'gorp';
  if (/tresn|mahai|sukalde|ontzi/.test(s)) return 'etx';
  if (/jan|edari|infusio|postre|jaki|gosari|freskagarri|bokadilo|gozoki/.test(s)) return 'jan';
  if (/arropa/.test(s)) return 'arr';
  if (/eguraldi|natura/.test(s)) return 'nat';
  if (/leku|hiri|garraio|erakunde|kokapen|saltegi|denda/.test(s)) return 'hiri';
  if (/lan|lanbide|industria|enpresa|eskola/.test(s)) return 'lan';
  if (/denbora|eguneko|ordu|egutegi/.test(s)) return 'den';
  if (/zenbaki|diru|neurri/.test(s)) return 'zenb';
  if (/agurr|esaldi|erantzun|esapide/.test(s)) return 'esk';
  if (/adjektibo|kolore|egoera/.test(s)) return 'izl';
  return cat === 'esk' ? 'esk' : 'beste';
}
function fieldOf(w){
  const e = w.e;
  if (e) {
    if (e.cat === 'iz') return e.field || fieldOfTheme(w.tema, 'iz');
    if (['ad', 'izl', 'lek', 'adb', 'zenb', 'esk'].indexOf(e.cat) >= 0) return e.cat;
    return 'gram';
  }
  if (['ad', 'izl', 'adb', 'zenb'].indexOf(w.cat) >= 0) return w.cat;
  return fieldOfTheme(w.tema, w.cat);
}
const V = [], Vidx = new Map();                // [eu, es, cl, kat, eremua, maila, iturria (bk|mz|os)]
function addV(u, es, cl, from){
  if (!u) return -1;
  if (Vidx.has(u.k)) {
    const v = V[Vidx.get(u.k)];
    if (from !== 'bk' && v[6] === 'bk') { v[6] = from; if (es) { v[1] = es; v[2] = cl; } }   // la traducción del libro manda
    else if (!v[1] && es) { v[1] = es; v[2] = cl; }
    return Vidx.get(u.k);
  }
  Vidx.set(u.k, V.length); V.push([u.eu, es || '', es ? cl : 0, u.cat, fieldOf(u), u.etapa, from]); return V.length - 1;
}
const ukey = (eu, cat) => U.by[cat + ':' + HM.norm(eu)];
function uOf(eu){ const n = HM.norm(eu); for (const c of HM.KATS) { const u = U.by[c + ':' + n]; if (u) return u; } return null; }
// grupos de vocabulario (Lotu, Zein da?, Egia ala gezurra?): [etiqueta, iturria, [V…]]
const G = []; const Gby = {};
function grp(id, label, from){ if (!Gby[id]) { Gby[id] = [label, from, []]; G.push(Gby[id]); } return Gby[id]; }
// Mintzamena: palabras del libro, por tema
A1.w.forEach(w => {
  if (w.src !== 'mz' || !w.eu || !w.es || /\//.test(w.eu)) return;
  const vi = addV(uOf(w.eu), esShort(w.es), 0, 'mz'); if (vi < 0) return;
  const g = grp('mz:' + w.t, 'Mintzamena · ' + A1.t[w.t].replace('Mintzamena · ', ''), 'mz'); if (g[2].indexOf(vi) < 0) g[2].push(vi);
});
// Ostalaritza: glosario del libro, por categoría (las de varias unidades se juntan)
OS.units.forEach(u => (u.hz || []).forEach(gr => {
  const cat = clean(String(gr[0]).replace(/^⚠\s*/, '').replace(/^\d+(\.\d+)?\s+/, ''));
  if (/^(besterik|bestelakoak|esaldi eginak|esaldiak|erantzunak)$/i.test(cat)) return;
  (gr[2] || []).forEach(x => {
    if (!x[0] || !x[1] || /\//.test(x[0]) || x[0].split(' ').length > 3) return;
    const vi = addV(uOf(x[0]), esShort(x[1]), 0, 'os'); if (vi < 0) return;
    const g = grp('os:' + nrm(cat), 'Ostalaritza · ' + cat, 'os'); if (g[2].indexOf(vi) < 0) g[2].push(vi);
  });
}));
// Hiztegia · Bakarka: palabras de los libros (traducción y campo ⚠ Claude), por campo o subcategoría
U.W.forEach(u => {
  if (!u.e || !u.es) return;
  const vi = addV(u, esShort(u.es), 1, 'bk'); if (vi < 0) return;
  const e = u.e; let id, label;
  if (e.cat === 'iz') { id = 'bk:f:' + (e.field || '_'); label = 'Hiztegia · ' + (e.field ? FIELD_EU[e.field] : 'Izenak'); }
  else if (e.cat === 'ad') { const v = (e.tax || []).find(t => /^V\d+$/.test(t)); id = 'bk:v:' + (v || '_'); label = 'Hiztegia · Aditzak' + (v ? ' · ' + U.labels[v] : ''); }
  else if (e.cat === 'izl') { id = 'bk:izl:' + (u.etapa || ''); label = 'Hiztegia · Adjektiboak · ' + u.etapa; }
  else { id = 'bk:' + e.cat; label = 'Hiztegia · ' + HM.KAT_EU[e.cat]; }
  const g = grp(id, label, 'bk'); if (g[2].indexOf(vi) < 0) g[2].push(vi);
});
// palabras de contenido de cada frase (para la lista: campo y nivel de lo aprendido)
function wordsOf(s){
  const out = [];
  s.a.osoa.forEach(p => {
    if (p.mota === 'aux' || typeof p.w !== 'number') return;
    const e = M.byId[p.w]; if (!e || ['det', 'izord', 'jun', 'post', 'atz'].indexOf(e.cat) >= 0) return;
    const u = ukey(e.eu, e.cat); if (!u) return;
    const vi = Vidx.has(u.k) ? Vidx.get(u.k) : addV(u, esShort(u.es), 1, 'bk');
    if (vi >= 0 && out.indexOf(vi) < 0) out.push(vi);
  });
  return out;
}
const ETAP = { A1:1, A2:2, B1:3 };
S.forEach(s => {
  s.w = wordsOf(s);
  let m = 1; s.w.forEach(vi => { m = Math.max(m, ETAP[V[vi][5]] || 1); });
  s.m = ['', 'A1', 'A2', 'B1'][m];
});
const GOK = G.filter(g => g[2].length >= 5);
lap('palabras: ' + V.length + ' · grupos: ' + GOK.length);

// ── 3 · tablas de formas de los nombres (motor de armairua, ⚠ Claude)
// orden fijo de las casillas (GK); cada forma va como sufijo tras el lema:
//   ''  = el lema tal cual · 'ak' = lema + ak · '2~ak' = quita 2 letras y añade ak
//   0   = no existe esa forma · '!' delante = la forma es también de otra palabra
const GK = [];
for (const z of ['sg', 'pl']) CASE_IDS.forEach(c => { if (c !== 'mugagabe' && c !== 'rik') GK.push(z + '.' + c); });
['nor', 'rik', 'non', 'nongo', 'nondik', 'nora', 'norako', 'zerez', 'norekin', 'norentzat'].forEach(c => GK.push('mg.' + c));
['nor', 'non', 'nora', 'nondik', 'nongo', 'norako'].forEach(c => GK.push(c));
const GKI = {}; GK.forEach((g, i) => { GKI[g] = i; });
const TABLE = new Map();                       // id de lema → {gakoa: forma}
const lost = new Set();
function formTable(e){
  if (TABLE.has(e.id)) return TABLE.get(e.id);
  const t = {};
  M.formak(e).forEach(p => {
    if (!p.form || !p.gakoa || p.mota !== 'izena' || CASE_IDS.indexOf(caseOf(p.gakoa)) < 0) return;
    if (GKI[p.gakoa] == null) { lost.add(p.gakoa); return; }
    t[p.gakoa] = p.form;
  });
  TABLE.set(e.id, t); return t;
}
function enc(lem, f){
  if (f.indexOf(lem) === 0) return f.slice(lem.length);
  let k = 0; while (k < lem.length && k < f.length && lem[k] === f[k]) k++;
  return (lem.length - k) + '~' + f.slice(k);
}
const FT = [], FTI = new Map();                // [lema, castellano, etapa, kat, bizia, campo, formas[]]
function ftOf(e){
  if (FTI.has(e.id)) return FTI.get(e.id);
  const t = formTable(e); if (Object.keys(t).length < 3) { FTI.set(e.id, -1); return -1; }
  const u = ukey(e.eu, e.cat);
  const row = GK.map(g => { const f = t[g]; if (!f) return 0; return (M.talkak(f, e.id).length ? '!' : '') + enc(e.eu, f); });
  while (row.length && row[row.length - 1] === 0) row.pop();
  FTI.set(e.id, FT.length);
  FT.push([e.eu, u && u.es ? esShort(u.es) : esShort(e.es), u ? u.etapa : 'B1', e.cat, e.biz ? 1 : 0, u ? fieldOf(u) : (e.cat === 'lek' ? 'lek' : 'beste'), row]);
  return FT.length - 1;
}

// ── 4 · piezas de cada frase
// nombres que casi siempre hacen de posposición o de adverbio fijo (gainera «además», komunaren ezkerrean…): fuera de los juegos de casos
const POSTN = new Set(['gain', 'ondo', 'arte', 'bitarte', 'parte', 'buru', 'alde', 'aurre', 'atze', 'kontra', 'aurka', 'pare', 'erdi', 'ezker', 'eskuin', 'gora', 'behera', 'ordez', 'truke', 'esker']);
// posposiciones: el nombre que va delante lo pide la posposición, y a veces admite dos casos
// («ostegunera arte» y «osteguna arte», «dirurik gabe» y «diru gabe»): fuera de las preguntas de caso
const POST = /^(arte|aldera|buruz|gabe|ondoren|ostean|aurretik|bitartean|zehar|kontra|alde|aldean|inguruan|inguru|ondoan|ondora|aurrean|aurrera|atzean|atzera|gainean|gainera|gainetik|azpian|azpitik|barruan|barrura|barrutik|artean|kanpoan|bila|bidez|partez|ordez|eske|esker|zain|truke|arabera|antzera|moduan|bezala|baino)$/i;
// formas que parecen un caso pero funcionan como adverbio, interjección o locución:
// «begira» (mira), «orduan» (entonces), «opari moduan» (como regalo), «pozik» (contento), «aldiz» (en cambio)…
const LEX = new Set(['begira', 'behera', 'gora', 'antzera', 'kontura', 'eskura', 'gogora', 'gogoan', 'hortzera', 'hitzetik', 'orduan', 'moduan', 'neurrian',
  'beharreko', 'gogoko', 'moduko', 'antzeko', 'pozik', 'bizirik', 'isilik', 'geldirik', 'zutik', 'bakarrik', 'lehenik', 'aldiz', 'berriz', 'mesedez', 'faborez',
  'kontuz', 'kantuz', 'bidez', 'iritziz', 'minez', 'atseginez', 'adibidez', 'moduz', 'zorionez', 'gogoz', 'pozez', 'apur', 'balio', 'zorionak', 'eskerrak', 'zuzenean',
  'orduko', 'izeneko', 'izenean', 'dantzan', 'xerratan', 'koloretan', 'formatutan', 'hotzetan',            // «argitu orduko», «noren izenean», «xerratan» (en filetes)
  'belarritako', 'eskumuturreko', 'bularretako', 'ezpainetako', 'eguzkitako',                            // nombres hechos con -ko (pendientes, pulsera…)
  'dudan', 'duzun', 'duen', 'dugun', 'duten', 'dituen', 'diren']);                                         // relativos leídos como nombre («behar dudan»)
const NUMW = new Set(['bat', 'bi', 'hiru', 'lau', 'bost', 'sei', 'zazpi', 'zortzi', 'bederatzi', 'hamar', 'zenbat', 'hainbat', 'asko', 'gutxi', 'pare']);
// pieza declinada fiable: lectura del motor que coincide con su tabla, sin choque con otra palabra y sin nombre propio
function caso(s, j){
  const p = s.a.osoa[j];
  if (!s.ok || p.mota !== 'izena' || !p.kasua || typeof p.w !== 'number') return null;
  const e = M.byId[p.w]; if (!e || e.jatorria || ['iz', 'lek'].indexOf(e.cat) < 0 || POSTN.has(lc(e.eu))) return null;
  const k = M.kasuGakoa(p); if (CASE_IDS.indexOf(k) < 0) return null;
  const f = lc(p.form), t = formTable(e);
  const rd = Object.keys(t).filter(g => lc(t[g]) === f);
  if (rd.indexOf(p.gakoa) < 0) return null;
  if (M.talkak(p.form, e.id).length) return null;
  if (k === 'mugagabe') {                                    // sin artículo: solo tras un número o un cuantificador
    const prev = s.a.osoa[j - 1], next = s.a.osoa[j + 1];
    if (!(prev && NUMW.has(lc(prev.form))) && !(next && /^(bat|batzuk)$/i.test(next.form))) return null;
  }
  if (LEX.has(f)) return null;
  if (k === 'nor' && lc(e.eu) === f) return null;           // nombre propio o forma desnuda
  const nx = s.a.osoa[j + 1]; if (nx && POST.test(nx.form)) return null;   // «hurrengo ostegunera arte»
  return { k, e, rd };
}
const VT = [], VTI = new Map();                // formas de los verbos: [lema, partizipioa, burutugabea, geroa]
function vtOf(e){
  if (VTI.has(e.id)) return VTI.get(e.id);
  if (!e.forms || !e.forms.partizipioa || !e.forms.burutugabea || !e.forms.geroa) { VTI.set(e.id, -1); return -1; }
  VTI.set(e.id, VT.length); VT.push([e.eu, e.forms.partizipioa, e.forms.burutugabea, e.forms.geroa]); return VT.length - 1;
}
function kKey(p){ if (p.mota === 'aux') return 'aux'; if (p.mota === 'aditza') return 'aditza'; if (p.mota === 'ezezaguna') return 'unk'; if (p.mota === 'adj') return 'adj'; if (p.kasua) return M.kasuGakoa(p); return 'beste'; }
// pieza compacta: [forma, clave (+ = plural), lema, extra, puntuación, ref]
//   extra: aux → índice en AX (-1 si no se lee) · aditza → aspecto · beste → categoría
//   ref: tabla de formas (nombre declinado fiable) o de verbo
function pieza(s, j){
  const p = s.a.osoa[j];
  let k = kKey(p); if (p.kasua && p.zenb === 'pl') k += '+';
  const e = p.mota !== 'aux' && typeof p.w === 'number' ? M.byId[p.w] : null;
  const l = e ? e.eu : '';
  let extra = '', ref = -1;
  if (p.mota === 'aux') { const r = auxN(p.form) === 1 ? auxRead(p.form) : null; extra = r ? M.AUXL.indexOf(r) : -1; }
  else if (p.mota === 'aditza') { extra = p.gakoa || ''; if (e) ref = vtOf(e); }
  else if (k === 'beste') extra = /^ez$/i.test(p.form) ? 'ezezkoa' : (e ? M.kategoria(e) : 'hitza');
  const c = caso(s, j); if (c) ref = ftOf(c.e);
  const out = [p.form, k, l && lc(l) !== lc(p.form) ? l : '', extra, p.p || ''];
  if (ref >= 0) out.push(ref);
  return out;
}
S.forEach(s => { s.A = s.ok ? s.a.osoa.map((p, j) => pieza(s, j)) : 0; });
lap('piezas montadas · tablas de nombres ' + FT.length + ' · verbos ' + VT.length);

// palabras sueltas para las preguntas de forma aislada: nombres A1–A2 con traducción + seres vivos B1 (NORENGAN…)
U.W.forEach(u => {
  const e = u.e; if (!e || ['iz', 'lek'].indexOf(e.cat) < 0 || !u.es) return;
  if (u.etapa === 'A1' || u.etapa === 'A2' || (e.biz && e.cat === 'iz')) ftOf(e);
});
lap('tablas de formas: ' + FT.length + (lost.size ? ' (casillas sin sitio: ' + [...lost].join(', ') + ')' : ''));

// ── 5 · preguntas que necesitan algo más que las piezas
const J = {};
// Osatu · Erraza: casillas de Mintzamena con el castellano a la vista (como en el A1)
// [frase con ___, castellano, respuesta, [otras opciones], fuente, situación (etiqueta), página, situación (índice)]
J.mz = [];
MZ.frames.forEach(F => {
  F.o.forEach((list, si) => {
    if (list.length < 2) return;
    list.forEach((ans, ai) => {
      const opt = p => MZ.clean(MZ.first(p[1])).replace(/[?.!]+$/, '');
      const others = uniq(list.filter((p, k) => k !== ai && opt(p) !== opt(ans)).map(opt));
      if (!others.length) return;
      const vals = F.o.map((l, k) => k === si ? ans : l[0]);
      const q = MZ.clean(F.f[1].replace(/\{(\d)\}/g, (m0, k) => +k === si ? '___' : MZ.clean(MZ.first(vals[+k][1]))));
      if (!/___/.test(q)) return;
      const st = MZ.byId[F.s];
      J.mz.push([q, clean(MZ.fill(F.f[0], vals.map(p => p[0]))), opt(ans), shuffle(others).slice(0, 3), Iidx['mz:' + F.b], st.n + '. ' + st.eu, st.p || null, Zidx['mz:' + F.s] == null ? -1 : Zidx['mz:' + F.s]]);
    });
  });
});
// Zein da? / Egia · Zaila: la frase buena entre variantes del motor (caso, aspecto, persona del auxiliar)
// [frase, [[pieza, forma nueva, código]…]] · código k:<caso nuevo> · a:<aspecto nuevo> · x:<índice AX nuevo>
function otherForms(e, form, k, n){
  const t = formTable(e), f = lc(form), out = [];
  const cur = Object.keys(t).find(g => lc(t[g]) === f && caseOf(g) === k) || '';
  const z = zenbOf(cur);
  const cand = Object.keys(t).filter(g => lc(t[g]) !== f && !M.talkak(t[g], e.id).length);
  const score = g => (FAM_OF[caseOf(g)] === FAM_OF[k] ? 0 : 1) + (zenbOf(g) === z ? 0 : .5) + rnd() * .3;
  cand.sort((a, b) => score(a) - score(b));
  for (const g of cand) { if (out.some(x => lc(x[0]) === lc(t[g]))) continue; out.push([t[g], caseOf(g)]); if (out.length >= n) break; }
  return out;
}
// Solo se aceptan variantes que se distinguen sin dudas: el castellano no debe poder traducir también la variante.
//   · persona del auxiliar: solo si en la misma frase hay un argumento explícito (nik, zuk, Jonek, autobusa…)
//     que concuerda con el auxiliar original y no con el nuevo;
//   · NOR/NORK/NORI cambiado: solo si el auxiliar (único en la frase) no tiene ese papel;
//   · otros casos (lugar, posesión, compañía…): el castellano marca la diferencia con su preposición;
//   · aspecto del verbo: solo si el castellano tiene futuro (original en geroa) o pretérito perfecto
//     compuesto (original en partizipioa con auxiliar de presente), y nunca junto a nahi, behar, ahal, ezin.
const PRON = { nik:['NORK','1s'], zuk:['NORK','2s'], hark:['NORK','3s'], guk:['NORK','1p'], honek:['NORK','3s'], horrek:['NORK','3s'],
  ni:['NOR','1s'], zu:['NOR','2s'], hura:['NOR','3s'], gu:['NOR','1p'], hau:['NOR','3s'], hori:['NOR','3s'], hauek:['NOR','3p'], horiek:['NOR','3p'],
  niri:['NORI','1s'], zuri:['NORI','2s'], hari:['NORI','3s'], guri:['NORI','1p'], zuei:['NORI','2p'], haiei:['NORI','3p'], honi:['NORI','3s'], horri:['NORI','3s'], hauei:['NORI','3p'], horiei:['NORI','3p'],
  zuek:['NOR|NORK','2p'], haiek:['NOR|NORK','3p'] };
const MODAL = /^(behar|nahi|ahal|ezin|izan|ohi|beharko|nahiko|ahalko|ezinezkoa)$/i;
const ES_FUT = /\b[a-záéíóúñ]+(ré|rás|rá|remos|réis|rán)\b/i;
const ES_PERF = /\b(he|has|ha|hemos|habéis|han)\s+([a-záéíóúñ]+(ado|ido|to|cho|so)s?)\b/i;
function markers(s){
  const m = { NOR:[], NORK:[], NORI:[] };
  s.a.osoa.forEach((p, j) => {
    const pr = PRON[lc(p.form)];
    if (pr) { pr[0].split('|').forEach(r => m[r].push(pr[1])); return; }
    const c = caso(s, j);
    if (c && (c.k === 'nor' || c.k === 'nork' || c.k === 'nori')) m[c.k.toUpperCase()].push(p.zenb === 'pl' ? '3p' : '3s');
  });
  return m;
}
const TOT = { k:0, g:0, a:0, x:0 };
J.var = [];
S.forEach((s, si) => {
  if (!s.ok || !s.es) return;
  const ps = s.a.osoa, out = [], used = new Set();
  const auxes = ps.filter(p => p.mota === 'aux');
  const one = auxes.length === 1 && auxN(auxes[0].form) === 1 ? auxRead(auxes[0].form) : null;
  const put = (j, form, code) => {
    const txt = ps.map((p, x) => x === j ? form : p.form).join(' ');
    if (nrm(txt) === nrm(s.eu) || used.has(nrm(txt))) return false;
    used.add(nrm(txt)); out.push([j, form, code]); return true;
  };
  // casos
  ps.forEach((p, j) => {
    const c = caso(s, j); if (!c) return;
    const gram = k => k === 'nor' || k === 'nork' || k === 'nori';
    const cands = otherForms(c.e, p.form, c.k, 6);
    for (const o of cands) {
      if (gram(c.k) && gram(o[1])) {
        if (!one) continue;
        const has = { nor: !!one.NOR, nork: !!one.NORK, nori: !!one.NORI };
        if (has[o[1]]) continue;                            // el auxiliar admite ese papel: podría ser otra frase correcta
        if (put(j, o[0], 'k:' + o[1])) { TOT.g++; break; }
      } else if (!gram(o[1]) || !gram(c.k)) {
        if (gram(o[1]) && !one) continue;
        if (gram(o[1]) && ({ nor: !!one.NOR, nork: !!one.NORK, nori: !!one.NORI })[o[1]]) continue;
        if (put(j, o[0], 'k:' + o[1])) { TOT.k++; break; }
      }
    }
  });
  // aspecto
  ps.forEach((p, j) => {
    if (p.mota !== 'aditza' || typeof p.w !== 'number') return; const e = M.byId[p.w]; if (!e || !e.forms) return;
    if ([ps[j - 1], ps[j + 1], ps[j + 2]].some(x => x && MODAL.test(x.form))) return;
    let ok = false;
    if (p.gakoa === 'geroa' && ES_FUT.test(s.es)) ok = true;
    if (p.gakoa === 'partizipioa' && ES_PERF.test(s.es)) { const ax = [ps[j + 1], ps[j + 2]].find(x => x && x.mota === 'aux'); if (ax && auxRead(ax.form) && auxRead(ax.form).ald === 'orain') ok = true; }
    if (!ok) return;
    const alt = ['partizipioa', 'burutugabea', 'geroa'].filter(g => g !== p.gakoa && e.forms[g] && lc(e.forms[g]) !== lc(p.form));
    if (alt.length) { const g = alt[Math.floor(rnd() * alt.length)]; if (put(j, e.forms[g], 'a:' + g)) TOT.a++; }
  });
  // persona del auxiliar
  if (one && !one.sint) {
    const mk = markers(s), j = ps.indexOf(auxes[0]);
    const same = shuffle(M.AUXL.filter(x => !x.sint && x.taula === one.taula && x.form !== one.form && auxN(x.form) === 1));
    for (const x of same) {
      const roles = ['NOR', 'NORK', 'NORI'].filter(r => (x[r] || '') !== (one[r] || ''));
      const clash = roles.some(r => mk[r].length && mk[r].every(v => v === one[r]) && x[r] && x[r] !== one[r]);
      if (clash && put(j, x.form, 'x:' + M.AUXL.indexOf(x))) { TOT.x++; break; }
    }
  }
  if (out.length) J.var.push([si, shuffle(out).slice(0, 3)]);
});
lap('variantes: ' + J.var.length + ' frases · ' + JSON.stringify(TOT));
// Sailkatu · Zaila: la función de la palabra marcada (NOR es sujeto u objeto según el auxiliar)
const ROLE = { subj:['Subjektua', 'sujeto'], obj:['Objektua', 'objeto directo'], zeh:['Zehar-osagarria', 'objeto indirecto: a quién'], non:['Lekua edo unea', 'dónde, cuándo'], nora:['Norabidea', 'adónde'], nondik:['Jatorria', 'de dónde, desde dónde'], nongo:['Nongoa', 'de dónde es, de qué sitio o momento'], noren:['Jabea', 'de quién'], norekin:['Konpainia edo tresna', 'con quién, con qué'], norentzat:['Hartzailea', 'para quién'], zerez:['Gaia edo bidea', 'de qué, en qué (medio)'], norako:['Helburua', 'para dónde, para cuándo'], rik:['Partitiboa', 'ningún, algún (-rik)'], norengana:['Norengana', 'hacia quién'], norengan:['Norengan', 'en quién'], norengandik:['Norengandik', 'de quién, desde quién'], mugagabe:['Zenbatzailearekin', 'tras un número o cuantificador'] };
J.rol = [];
S.forEach((s, si) => {
  if (!s.ok) return;
  const aux = s.a.osoa.filter(p => p.mota === 'aux').map(p => auxRead(p.form)).filter(Boolean);
  // copulativa («Hau urteko ardoa da», «Aberatsa izatea gaitza izan da»): el NOR puede ser el atributo, no el sujeto
  const verbs = s.a.osoa.filter(p => p.mota === 'aditza' && !/(t|tz)e(a|ak|ko|ra|an|ari|rik)$/i.test(p.form));   // sin los nominalizados (izatea, joateko)
  const kop = aux.length === 1 && aux[0].fr === 'nor' && !aux[0].sint && verbs.every(p => /^izan(go|ten)?$/i.test(p.form));
  s.a.osoa.forEach((p, j) => {
    const c = caso(s, j); if (!c) return;
    const t = formTable(c.e); if (Object.keys(t).filter(g => lc(t[g]) === lc(p.form)).length !== 1) return;   // una sola lectura
    if (c.k === 'nor' && kop) return;
    if (c.k === 'zerez' && /^(goiz|arratsalde|gau|egun|eguerdi|ud|negu|urte|aste|hile|aldi)(ez|z)$/i.test(p.form)) return;   // «goizez»: cuándo, no con qué
    let r = null;
    if (c.k === 'nor' || c.k === 'nork') {
      if (aux.length !== 1) return;
      const fr = aux[0].fr;
      if (c.k === 'nork') r = fr === 'nork' || fr === 'dio' ? 'subj' : null;
      else r = fr === 'nor' || fr === 'nori' ? 'subj' : 'obj';
    } else if (c.k === 'nori') r = 'zeh';
    else if (ROLE[c.k]) r = c.k;
    if (r) J.rol.push([si, j, r]);
  });
});
// Denbora-makina: el verbo de las frases de Hitz-motorra con su tiempo (revisado en tools/hitz-esaldiak)
// [frase, pieza del verbo (o del sintético), pieza del auxiliar (-1 en los sintéticos), tiempo]
const TENSE = { oa:['partizipioa', 'orain'], oh:['burutugabea', 'orain'], ge:['geroa', 'orain'], le:['partizipioa', 'lehen'], lh:['burutugabea', 'lehen'] };
J.den = [];
S.forEach((s, si) => {
  if (!s.ok || !s.ann) return;
  const ps = s.a.osoa, done = new Set();
  s.ann.forEach(([vk, t]) => {
    const lem = vk.replace(/^ad:/, ''), e = M.lemma(lem, 'ad'); if (!e) return;
    if (t === 'si') {
      const j = ps.findIndex(p => p.mota === 'aux' && auxN(p.form) === 1 && auxRead(p.form).sint && HM.norm(auxRead(p.form).sint) === HM.norm(lem));
      if (j < 0 || done.has(j)) return; done.add(j);
      J.den.push([si, j, -1, t]);
      return;
    }
    if (vtOf(e) < 0) return;
    const [asp, ald] = TENSE[t];
    const vj = ps.findIndex(p => p.mota === 'aditza' && p.w === e.id && p.gakoa === asp);
    if (vj < 0 || done.has(vj)) return;
    let aj = -1;
    // el primer auxiliar detrás del verbo; delante, solo en negativa («ez zuen jo»), y sin saltar a otro auxiliar
    const usable = x => auxN(x.form) === 1 && !auxRead(x.form).sint;
    for (let d = 1; d <= 3; d++) { const x = ps[vj + d]; if (x && x.mota === 'aux') { if (usable(x)) aj = vj + d; break; } }
    if (aj < 0) for (let d = 1; d <= 4; d++) { const x = ps[vj - d]; if (x && x.mota === 'aux') { if (usable(x) && ps[vj - d - 1] && /^ez$/i.test(ps[vj - d - 1].form)) aj = vj - d; break; } }
    if (aj < 0 || auxRead(ps[aj].form).ald !== ald) return;
    const lo = Math.min(vj, aj) - 1, hi = Math.max(vj, aj) + 1;   // nahi izan, behar, ahal, ezin: el tiempo es del modal, no del verbo
    for (let x = lo; x <= hi; x++) if (x !== vj && ps[x] && MODAL.test(ps[x].form)) return;
    done.add(vj); J.den.push([si, vj, aj, t]);
  });
});
// Neurona-puzzlea: frases de 3 a 8 piezas, todas conocidas, y la escena de la red para los señuelos
// [frase, [tablas de nombres de la escena que no están en la frase], escena]
J.puz = [];
S.forEach((s, si) => {
  if (!s.ok || !s.es || s.unk) return;
  const ps = s.a.osoa; if (ps.length < 3 || ps.length > 8) return;
  const vary = s.A.filter(p => p[5] != null || (p[1] === 'aux' && p[3] >= 0 && !AX[p[3]][7])).length;
  if (vary < 2) return;
  let esc = null; try { esc = TL.aztertu(s.eu).sarea.eszena; } catch (err) {}
  const sc = K.eszenak.find(x => x.id === esc);
  const inS = new Set(ps.map(p => typeof p.w === 'number' ? p.w : null).filter(x => x != null));
  const cand = sc ? uniq([].concat(sc.hitzak || [], sc.lekua || [], sc.rolak || [])) : [];
  const dec = shuffle(cand.map(w => M.lemma(w, 'iz')).filter(e => e && !inS.has(e.id))).map(e => ftOf(e)).filter(i => i >= 0).slice(0, 3);
  J.puz.push([si, dec, sc ? K.eszenak.indexOf(sc) : -1]);
});
lap('preguntas especiales: mz ' + J.mz.length + ' · var ' + J.var.length + ' · rol ' + J.rol.length + ' · den ' + J.den.length + ' · puz ' + J.puz.length);

// ── 5b · Lokuzioak: las lokuzioak del Hiztegia (barre egin, zain egon…), el auxiliar que piden y el caso de su complemento
// Catálogo L: [lokuzioa, castellano, nivel, grupo (izan|egin|egon|hartu|nori), pieza (barre), verbo ligero (egin),
//              palabra en V, marcos del Hiztegia (nork|dio), entra en «Laguntzailea» (0|1), fuentes con frases reales (os|dok…)]
const LV_FORMS = { izan:['izan', 'izaten', 'izango'], egin:['egin', 'egiten', 'egingo'], egon:['egon', 'egoten', 'egongo'], hartu:['hartu', 'hartzen', 'hartuko'] };
const LOK = [], LOKI = new Map(), LOKP = {}, LOKV = {};
U.W.forEach(u => {
  if (!u.e || u.e.cat !== 'ad' || !/\s/.test(u.eu.trim())) return;
  const ws = u.eu.trim().split(/\s+/), lv = ws.pop(); if (!LV_FORMS[lv]) return;
  const li = LOK.length; LOKI.set(u.eu, li); (LOKP[ws.join(' ')] = LOKP[ws.join(' ')] || []).push(li);
  LOK.push([u.eu, esShort(u.e.es), u.etapa, lv, ws.join(' '), lv, Vidx.has(u.k) ? Vidx.get(u.k) : -1, (u.e.aux || []).join('|'), LOKT.KANPOAN[u.eu] ? 0 : 1, '']);
});
LOKT.DATIBOA.forEach(([eu, fr, es]) => {
  if (LOKI.has(eu)) { const L = LOK[LOKI.get(eu)]; if (L[7].split('|').indexOf(fr) < 0) L[7] += '|' + fr; return; }   // komeni izan, falta izan: ya están como lokuzioak de izan (falta zait: también NOR-NORI)
  const u = U.by['ad:' + HM.norm(eu)]; if (!u || !u.e) throw new Error('lokuzioak: «' + eu + '» no está en el Hiztegia');
  const li = LOK.length; LOKI.set(eu, li); LOKV[eu] = li;
  LOK.push([eu, es, u.etapa, 'nori', '', '', Vidx.has(u.k) ? Vidx.get(u.k) : -1, fr, LOKT.KANPOAN[eu] ? 0 : 1, '']);
});
// auxiliares falsos: el mismo tiempo y la misma persona principal en los otros marcos (naiz / dut / zait / diot, nago / daukat)
const AXR = M.AUXL;
function axFind(fr, ald, nor, nork, nori, sint){
  return AXR.findIndex(x => x.fr === fr && x.ald === ald && (x.NOR || '') === (nor || '') && (x.NORK || '') === (nork || '') && (x.NORI || '') === (nori || '') && (x.sint || '') === (sint || ''));
}
function axMain(x){ return x.sint === 'egon' || x.fr === 'nor' ? x.NOR : x.fr === 'nori' ? x.NORI : x.NORK; }
function markoKey(L, x){ return L[3] === 'nori' ? 'nori:' + x.fr : x.sint === 'egon' ? 'egon:sint' : L[3] + ':' + x.fr; }
// el auxiliar bueno tiene que ser el del marco de la lokuzio (o el sintético de egon)
function markoOna(L, x, lvForm){
  if (L[3] === 'egon') return lvForm ? (x.fr === 'nor' && !x.sint) : x.sint === 'egon';
  if (x.sint) return false;
  return L[7].split('|').indexOf(x.fr) >= 0;
}
function lokAukerak(L, xi){
  const x = AXR[xi], key = markoKey(L, x), fs = (LOKT.MARKOAK[key] || []).slice();
  if (key === 'egon:sint' && LOKT.NAIZ_EZ.indexOf(L[0]) >= 0) fs.push('nor');
  const m = axMain(x), out = [];
  fs.forEach(F => {
    const i = F === 'nor' ? axFind('nor', x.ald, m) : F === 'nork' ? axFind('nork', x.ald, '3s', m) : F === 'nori' ? axFind('nori', x.ald, '3s', '', m)
      : F === 'dio' ? axFind('dio', x.ald, '3s', m, '3s') : F === 'eduki' ? axFind('nork', x.ald, '3s', m, '', 'eduki') : -1;
    if (i >= 0 && i !== xi && !out.some(o => lc(AXR[o].form) === lc(AXR[i].form)) && lc(AXR[i].form) !== lc(x.form)) out.push(i);
  });
  return out;
}
const NORI_PRON = /^(niri|zuri|hari|guri|zuei|haiei|honi|horri)$/i;
const hasNoriPiece = A => A.some(p => String(p[1]).replace('+', '') === 'nori' || NORI_PRON.test(p[0]));
// Laguntzailea: [lokuzioa, frase (-1 = de Claude), pieza del auxiliar | frase con ___, auxiliar bueno (AX), [auxiliares falsos], castellano]
const LAGS = [], lokAtt = LOK.map(() => new Set());
S.forEach((s, si) => {
  if (!s.A) return;
  const A = s.A, nAux = A.filter(p => p[1] === 'aux').length, nW = s.eu.split(/\s+/).length;
  A.forEach((p, j) => {
    const cands = [];
    (LOKP[lc(p[0])] || []).forEach(li => {                     // pieza + (verbo ligero) + auxiliar
      const L = LOK[li]; let k = j + 1, lvForm = '';
      if (A[k] && LV_FORMS[L[5]].indexOf(lc(A[k][0])) >= 0) { lvForm = lc(A[k][0]); k++; }
      if ((L[5] === 'egin' || L[5] === 'hartu') && !lvForm) return;
      const a = A[k]; if (!a || a[1] !== 'aux' || !(a[3] >= 0)) return;
      cands.push([li, k, lvForm]);
    });
    if (p[1] === 'aditza' && p.length > 5 && LOKV[VT[p[5]][0]] != null) { const a = A[j + 1]; if (a && a[1] === 'aux' && a[3] >= 0) cands.push([LOKV[VT[p[5]][0]], j + 1, '']); }
    cands.forEach(([li, k, lvForm]) => {
      const L = LOK[li], x = AXR[A[k][3]];
      lokAtt[li].add(group(si));
      if (!L[8] || !s.es || nAux > 2 || nW > 16 || !markoOna(L, x, lvForm)) return;
      if (/^(nahi|behar)$/.test(L[4]) && A[j - 1] && (A[j - 1][1] === 'aditza' || /^esan$/i.test(A[j - 1][0]))) return;   // modales: solo con un nombre («kafe bat nahi dut»), no con un verbo
      if (x.fr === 'dio' && !hasNoriPiece(A)) return;           // «esango dizut» sin NORI a la vista: «esango dut» también sería buena
      const os = lokAukerak(L, A[k][3]); if (os.length < 2) return;
      LAGS.push([li, si, k, A[k][3], os, '']);
    });
  });
});
function group(si){ return I[S[si].i][2]; }
const lagReal = LAGS.length, LOKBAD = [];
const akatsTxt = k => typeof k === 'string' ? k : (k && (k.mezua || k.msg)) || JSON.stringify(k);
// el analizador no conoce las lokuzioak: lee «zain», «beldur», «lo» como un NOR más. Esos avisos (los que nombran la pieza) no cuentan.
function akatsOnak(a, L){
  const re = L[4] ? new RegExp('(^|[«(\\s,])' + L[4].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([»),\\s]|$)', 'i') : null;
  return a.akatsak.filter(k => !(re && re.test(akatsTxt(k))));
}
LOKT.LAG.forEach(([eu, q, ok, es]) => {
  const li = LOKI.get(eu); if (li == null) { LOKBAD.push('LAG: «' + eu + '» no está en el catálogo'); return; }
  const L = LOK[li], full = q.replace('___', ok), a = TL.analizatuEsaldia(full), rd = M.AUX[lc(ok)] || [];
  const bad = akatsOnak(a, L);
  if (bad.length) { LOKBAD.push('LAG «' + full + '»: ' + bad.map(akatsTxt).join(' / ')); return; }
  if (rd.length !== 1) { LOKBAD.push('LAG «' + full + '»: «' + ok + '» tiene ' + rd.length + ' lecturas en las tablas de auxiliares'); return; }
  const xi = AXR.indexOf(rd[0]);
  if (!markoOna(L, rd[0], '')) { LOKBAD.push('LAG «' + full + '»: «' + ok + '» no es del marco de ' + eu + ' (' + L[7] + ')'); return; }
  if (rd[0].fr === 'dio' && !/\b(niri|zuri|hari|guri|zuei|haiei)\b|ari\b|ei\b/i.test(q.replace('___', ''))) { LOKBAD.push('LAG «' + full + '»: con NOR-NORI-NORK hace falta el NORI a la vista'); return; }
  const os = lokAukerak(L, xi); if (os.length < 2) { LOKBAD.push('LAG «' + full + '»: solo ' + os.length + ' auxiliares falsos'); return; }
  LAGS.push([li, -1, q, xi, os, es]);
});
// Kasua: [lokuzioa, tabla de formas del nombre, casilla buena, [casillas falsas], frase con ___, castellano, nota]
const KASS = [];
LOKT.KAS.forEach(([eu, g, n, q, es, ds, oh]) => {
  const li = LOKI.get(eu); if (li == null) { LOKBAD.push('KAS: «' + eu + '» no está en el catálogo'); return; }
  const e = M.lemma(n, 'iz') || M.lemma(n, 'lek'); if (!e) { LOKBAD.push('KAS: no encuentro el nombre «' + n + '»'); return; }
  const ti = ftOf(e), t = formTable(e), f = t[g];
  if (ti < 0 || !f || GKI[g] == null) { LOKBAD.push('KAS ' + eu + ': «' + n + '» no tiene la forma ' + g); return; }
  const miss = ds.filter(d => !t[d] || GKI[d] == null || lc(t[d]) === lc(f)); if (miss.length) { LOKBAD.push('KAS ' + eu + ': formas falsas que faltan o repiten la buena: ' + miss.join(', ')); return; }
  let full = q.replace('___', f); if (/^___/.test(q)) full = full.charAt(0).toUpperCase() + full.slice(1);
  const a = TL.analizatuEsaldia(full), bad = akatsOnak(a, LOK[li]);
  if (bad.length) { LOKBAD.push('KAS «' + full + '»: ' + bad.map(akatsTxt).join(' / ')); return; }
  const p = a.osoa[q.split(/\s+/).findIndex(w => /___/.test(w))];
  if (!p || lc(p.form).replace(/[.,?!]+$/, '') !== lc(f)) { LOKBAD.push('KAS «' + full + '»: no encuentro la pieza «' + f + '»'); return; }
  const k = p.kasua ? M.kasuGakoa(p) : null;
  if (k && k !== caseOf(g)) { LOKBAD.push('KAS «' + full + '»: el analizador lee «' + f + '» como ' + k + ', no como ' + caseOf(g)); return; }
  KASS.push([li, ti, g, ds, q, es, oh]);
});
if (LOKBAD.length) { console.error('Lokuzioak: la tabla de tools/jokoa/lokuzioak.mjs tiene problemas:\n  · ' + LOKBAD.join('\n  · ')); process.exit(1); }
// En qué fuentes sale cada lokuzio (para Gurpila con una fuente). Se busca en el texto de todas las frases, también las que no
// tienen análisis, porque el analizador junta a veces la lokuzio en una pieza («alde egin», «ahal izango»):
//   · la pieza y el verbo ligero, con un cuantificador en medio como mucho («lan asko egiten du»): «lo gutxi egiten» es lo egin, no lo egon;
//   · sin verbo ligero (izan, egon), la pieza y un auxiliar de su marco («bizi naiz», «zain nago», «uste al duzu»);
//   · al revés: el verbo ligero, el auxiliar y la pieza («egon zen zain»).
{
  const ERDIAN = new Set(['asko', 'gutxi', 'gehiago', 'gehiegi', 'ere', 'al', 'ote']);
  const auxOf = w => { if (!w) return null; if (M.AUX[w]) return M.AUX[w]; for (const suf of ['ela', 'la', 'en', 'n', 'lako', 'elako']) { const r = w.endsWith(suf) && M.AUX[w.slice(0, -suf.length)]; if (r) return r; } return null; };
  const comp = LOK.map((L, li) => [L, li]).filter(([L]) => L[3] !== 'nori' && L[4]);
  S.forEach((s, si) => {
    const toks = lc(s.eu).replace(/[.,;:!?¿¡«»"()…]/g, ' ').split(/\s+/).filter(Boolean);
    comp.forEach(([L, li]) => {
      const P = L[4].split(' '), LV = LV_FORMS[L[5]];
      for (let i = 0; i + P.length <= toks.length; i++) {
        if (P.some((w, k) => toks[i + k] !== w)) continue;
        let j = i + P.length, skip = 0; while (skip < 2 && ERDIAN.has(toks[j])) { j++; skip++; }
        const fwd = LV.indexOf(toks[j]) >= 0 || ((L[5] === 'izan' || L[5] === 'egon') && (auxOf(toks[j]) || []).some(x => markoOna(L, x, '')));
        const back = i >= 2 && LV.indexOf(toks[i - 2]) >= 0 && !!auxOf(toks[i - 1]);
        if (fwd || back) { lokAtt[li].add(group(si)); break; }
      }
    });
  });
}
LOK.forEach((L, li) => { L[9] = [...lokAtt[li]].sort().join('|'); });
J.lok = { L: LOK, lag: LAGS, kas: KASS, sin: LOKT.SINONIMOAK };
// Hizkiak: los números con su nombre (las palabras y las formas salen de V y de las tablas)
J.hiz = { zenb: hz.numbers.map(x => [x.n, x.eu]) };
// Azalpenak: la definición del EEH (CC BY 4.0) y la pista fácil (⚠ Claude) de tools/jokoa/azalpenak.json (tools/jokoa/eeh.mjs);
// la frase de debajo se elige aquí, con el banco ya montado: [palabra de V, definición, pista, etiqueta del EEH, frase, forma en la frase]
{
  const AZ = JSON.parse(R('tools/jokoa/azalpenak.json'));
  const Vix = {}; V.forEach((v, vi) => { const k = v[3] + '|' + lc(v[0]); if (!(k in Vix)) Vix[k] = vi; });
  const DA = { S: S.map(s => [s.eu, s.es]), A: S.map(s => s.A) }, formakAz = formakSortu({ FT, VT, hz }), ixAz = indizea(DA.S);
  const L = [], gabe = [];
  // la pista «🧠 Análisis» (7.º campo): clasificación del Hiztegia, formas para la declinación o la conjugación, la red de
  // Buruko neurona (escenas y patrones donde sale) y las claves de todas las acepciones del EEH (azalpenak.json · gakoak)
  const hzBy = {}; hz.entries.forEach(e => { const k = lc(e.eu); (hzBy[k] = hzBy[k] || []).push(e); });
  // las formas regulares de un nombre común de cosa (hz.meta.rules.noun): con vocal, en -a (el artículo se funde) y con consonante.
  // La misma cuenta está en armairua-jokoa-motorra.js (azDeklinatu), que es la que se usa: aquí solo decide si la palabra la lleva.
  function deklinatu(w){
    const a = /a$/.test(w), C = !/[aeiou]$/.test(w), b = a ? w.slice(0, -1) : w, out = [];
    const sg = { nor:'a', nork:'ak', nori:'ari', noren:'aren', norekin:'arekin', norentzat:'arentzat', zerez:'az', non: C ? 'ean' : 'an', nongo: C ? 'eko' : 'ko', nondik: C ? 'etik' : 'tik', nora: C ? 'era' : 'ra', norako: C ? 'erako' : 'rako' };
    const pl = { nor:'ak', nork:'ek', nori:'ei', noren:'en', norekin:'ekin', norentzat:'entzat', zerez:'ez', non:'etan', nongo:'etako', nondik:'etatik', nora:'etara', norako:'etarako' };
    const mg = { rik: C ? 'ik' : 'rik', non: C ? 'etan' : 'tan', nongo: C ? 'etako' : 'tako', nondik: C ? 'etatik' : 'tatik', nora: C ? 'etara' : 'tara' };
    Object.keys(sg).forEach(k => out.push(['sg.' + k, (a && /^a/.test(sg[k]) ? b : w) + sg[k]]));
    Object.keys(pl).forEach(k => out.push(['pl.' + k, (a ? b : w) + pl[k]]));
    out.push(['mg.nor', w]); Object.keys(mg).forEach(k => out.push(['mg.' + k, w + mg[k]]));
    return out;
  }
  const FTix = {}; FT.forEach((t, ti) => { const k = t[3] + '|' + lc(t[0]); if (!(k in FTix)) FTix[k] = ti; if (!(('*|' + lc(t[0])) in FTix)) FTix['*|' + lc(t[0])] = ti; });
  function analisia(w, c){
    const es = hzBy[w] || [], e = es.find(x => x.cat === c) || (c === 'iz' ? es.find(x => x.cat === 'lek') : null) || null, x = {};
    if (e && e.tax && e.tax.length) x.t = e.tax;
    if (e && e.biz) x.bz = 1;
    if (c === 'ad'){
      if (e && e.aux) x.fr = e.aux;
      if (e && e.sint) x.sn = 1;
      const f = (e && e.forms) || {};
      if (f.partizipioa) x.fo = [f.partizipioa, f.burutugabea || '', f.geroa || '', f.aditz_izena || ''];
    } else if (c === 'izl' && e && e.forms && e.forms.mugatua){
      const f = e.forms; x.fo = [f.mugatua, f.plurala || '', f.konparatiboa || '', f.superlatiboa || '', f.gehiegizkoa || ''];
    }
    if (c !== 'ad'){
      const ti = FTix[c + '|' + w] != null ? FTix[c + '|' + w] : (c === 'izl' || c === 'zenb' || c === 'iz') ? FTix['*|' + w] : null;
      if (ti != null) x.ti = ti;
      else if (e && e.forms && (e.forms.sg || e.forms.mg)){
        const dk = []; ['sg', 'pl', 'mg'].forEach(z => Object.keys(e.forms[z] || {}).forEach(k => { if (/^[a-zñü]+$/i.test(e.forms[z][k])) dk.push([z + '.' + k, e.forms[z][k]]); }));
        if (dk.length) x.dk = dk;
      } else if (c === 'iz' && !/r$/.test(w)){ if (deklinatu(w).length) x.dkr = 1; }     // sin tabla: la página las calcula con las reglas del curso (E.azAnalisia); la -r no, porque unas se doblan y otras no
    }
    // Buruko neurona: en qué escenas está (l = lugar, h = palabra, r = papel) y en qué patrones (verbo, marco, hueco)
    const ne = [], er = [];
    K.eszenak.forEach((s, si) => {
      const how = (s.lekua || []).includes(w) ? 'l' : (s.hitzak || []).includes(w) ? 'h' : (s.rolak || []).includes(w) ? 'r' : '';
      if (how) ne.push([si, how]);
      (s.ereduak || []).forEach(p => {
        if (c === 'ad' && p.v === w) er.push([si, p.f, 'v', (p.obj || []).slice(0, 5), p.lek || '']);
        else if (c !== 'ad' && (p.obj || []).includes(w)) er.push([si, p.f, 'o', p.v, p.lek || '']);
        else if (c !== 'ad' && p.lek && (s.lekua || []).includes(w) && !er.some(r => r[3] === p.v && r[0] === si)) er.push([si, p.f, p.lek, p.v, '']);
      });
    });
    if (ne.length) x.ne = ne;
    if (er.length) x.er = er.slice(0, 8);
    const gk = AZ.gakoak && AZ.gakoak[c + '|' + w];
    if (gk) x.gk = gk;
    return x;
  }
  AZ.hitzak.forEach(([w, c, h, n, tag, def, lag, need]) => {
    const vi = Vix[c + '|' + w]; if (vi == null){ gabe.push(w + ' [' + c + '] sin palabra'); return; }
    const b = esaldia(DA, ixAz, formakAz(w, c), w, c, need);
    if (!b){ gabe.push(w + ' [' + c + '] sin frase' + (need ? ' con «' + need + '»' : '')); return; }
    const x = analisia(w, c); x.h = h; x.n = n;
    L.push([vi, def, lag, tag, b.si, b.f, x]);
  });
  if (gabe.length) console.error('Azalpenak, fuera: ' + gabe.join(' · '));
  // las clasificaciones del Hiztegia (código → [nombre, en una línea]) que salen en la rueda
  const TX = {}, TD = hz.meta.taxonomy.desc || {};
  hz.meta.taxonomy.blocks.forEach(bl => Object.keys(bl.labels).forEach(k => { const d = TD[k] || TD[k.split(':')[0]] || {}; TX[k] = [bl.labels[k], d.short || '', bl.code]; }));
  const txUsed = {}; L.forEach(r => (r[6].t || []).forEach(k => { if (TX[k]) txUsed[k] = TX[k]; }));
  Object.keys(TX).forEach(k => { if (!txUsed[k]) return; const bk = TX[k][2]; if (TD[bk] && !txUsed[bk]) txUsed[bk] = [TD[bk].name || bk, TD[bk].short || '', bk]; });
  J.az = { L, iturria: AZ.iturria, tax: txUsed };
  lap('azalpenak: ' + L.length + ' palabras con definición del EEH (fuera a mano ' + AZ.kanpoan.length + (gabe.length ? ', sin frase ' + gabe.length : '') + ')');
}
// Ordu Asmatu: las frases con horas (tools/jokoa/orduak.mjs → orduak.json), tal cual; sus fuentes van aparte (J.or.I)
{
  const OR = JSON.parse(R('tools/jokoa/orduak.json'));
  J.or = { I: OR.I, E: OR.E, iturria: OR.iturria };
  lap('orduak: ' + OR.E.length + ' frases con horas de ' + OR.I.length + ' fuentes');
}
// Hitz bikiak, Alderantziz y Bikoteak: los sinónimos y antónimos (tools/jokoa/sinonimoak.mjs → sinonimoak.json).
//   W = [palabra, tipo (iz|izl|ad|adb), [índices de V], frase del banco (-1 si no hay), forma en la frase]
//   P = [W a, W b, s|a, eeh|cl, [pruebas: índices de E], camino ⚠ Claude]   E = [palabra, homógrafo, acepción, etiqueta, definición del EEH, cómo lo dice]
//   H = [W a, W b]: palabras que no se ponen de trampa la una para la otra (el EEH las relaciona, o comparten traducción)
{
  const SB = JSON.parse(R('tools/jokoa/sinonimoak.json'));
  const KAT = { iz: ['iz', 'lek'], izl: ['izl'], adb: ['adb'], ad: ['ad'] };
  const DA = { S: S.map(s => [s.eu, s.es]), A: S.map(s => s.A) }, formakSb = formakSortu({ FT, VT, hz }), ixSb = indizea(DA.S);
  const W = [], Wix = {}, E = [], Eix = {}, falta = [];
  // la frase de debajo tiene que ser del sentido de la pareja: baja la que no lleva en su traducción ninguna
  // palabra del castellano del banco («bota» tirar ≠ «botas»), y FRASEAK de sinonimoak.json manda (texto que
  // tiene que llevar, o "" = sin frase)
  const ezAz = s => lc(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const ES_TXIKI = { para: 1, con: 1, por: 1, que: 1, los: 1, las: 1, del: 1, una: 1, uno: 1, muy: 1, mas: 1 };
  const word = (w, c) => {
    const k = c + '|' + w; if (k in Wix) return Wix[k];
    const vis = []; V.forEach((v, vi) => { if (lc(v[0]) === w && KAT[c].includes(v[3]) && v[1]) vis.push(vi); });
    if (!vis.length){ falta.push(k); return -1; }
    const erroak = ezAz(vis.map(vi => V[vi][1]).join(' ')).split(/[^a-zñ]+/).filter(t => t.length > 2 && !ES_TXIKI[t]).map(t => t.slice(0, Math.max(4, t.length - 2)));
    const gehi = si => { const es = ezAz(DA.S[si][1] || ''); return erroak.length && !erroak.some(r => es.includes(r)) ? 25 : 0; };
    const fk = c + ':' + w, need = (SB.F || {})[fk];
    const b = /\s/.test(w) || need === '' ? null : esaldia(DA, ixSb, formakSb(w, c), w, c, need, gehi);
    if (need && !b) throw new Error('sinonimoak.json · FRASEAK: ninguna frase de «' + w + '» lleva «' + need + '»');
    Wix[k] = W.length; W.push([w, c, vis, b ? b.si : -1, b ? b.f : '']);
    return Wix[k];
  };
  const ev = o => { const k = JSON.stringify(o); if (!(k in Eix)){ Eix[k] = E.length; E.push(o); } return Eix[k]; };
  const P = SB.P.map(([a, b, c, m, src, evs, bidea]) => [word(a, c), word(b, c), m, src, evs.map(ev)].concat(bidea ? [bidea] : []));
  if (falta.length) throw new Error('sinonimoak.json: palabras que ya no están en el banco (regenerar con tools/jokoa/sinonimoak.mjs): ' + falta.join(', '));
  // cercanas: lo que el EEH relaciona (H de sinonimoak.json) y las que comparten una palabra de la traducción («bonito» · «hermoso, bonito»)
  const H = new Set();
  const hk = (i, j) => (i < j ? i + ',' + j : j + ',' + i);
  SB.H.forEach(x => { const [c, ab] = x.split(':'), [a, b] = ab.split('~'); const i = Wix[c + '|' + a], j = Wix[c + '|' + b]; if (i != null && j != null) H.add(hk(i, j)); });
  const ES_HUTS = { de: 1, del: 1, la: 1, el: 1, los: 1, las: 1, un: 1, una: 1, que: 1, por: 1, para: 1, con: 1, muy: 1, algo: 1, alguien: 1, hacer: 1, estar: 1, ser: 1 };
  const esW = W.map(x => new Set(x[2].map(vi => lc(V[vi][1])).join(' ').split(/[^a-záéíóúñü]+/).filter(t => t.length > 2 && !ES_HUTS[t])));
  W.forEach((x, i) => W.forEach((y, j) => { if (j > i && x[1] === y[1] && [...esW[i]].some(t => esW[j].has(t))) H.add(hk(i, j)); }));
  J.hb = { W, P, E, H: [...H].map(s => s.split(',').map(Number)), iturria: SB.iturria };
  const n = (m, s) => P.filter(p => p[2] === m && (!s || p[3] === s)).length;
  lap('sinonimoak: ' + P.length + ' parejas de ' + W.length + ' palabras · sinónimos ' + n('s') + ' · antónimos ' + n('a') + ' (⚠ Claude ' + n('a', 'cl') + ') · con frase ' + W.filter(x => x[3] >= 0).length + ' · cercanas ' + H.size);
}
lap('lokuzioak: ' + LOK.length + ' en el catálogo · Laguntzailea ' + LAGS.length + ' (reales ' + lagReal + ', de Claude ' + (LAGS.length - lagReal) + ') · Kasua ' + KASS.length + ' · números ' + J.hiz.zenb.length);

// ── 6 · catálogo de la lista de preparación
const EL = {
  kasuak: ZH.CASES.map(c => [c.id, c.name, c.qw, c.fam, GERUZA[c.id] || 1, c.tipo || '', c.short || '', String(c.key || '').split(/(?<=\.)\s/)[0]]),
  familiak: ZH.FAM.map(f => [f.id, f.name, [f.root].concat(f.kids), f.desc]),
  denborak: [['oa', 'Orainaldi burutua', 'presente perfecto', 'etorri naiz'], ['oh', 'Orainaldi ohikoa', 'presente habitual', 'etortzen naiz'], ['ge', 'Geroaldia', 'futuro', 'etorriko naiz'], ['le', 'Lehenaldi burutua', 'pasado', 'etorri nintzen'], ['lh', 'Lehenaldi ohikoa', 'pasado habitual', 'etortzen nintzen'], ['si', 'Aditz trinkoak', 'formas sintéticas', 'nago, dakit']],
  markoak: [['nor', 'NOR', 'intransitivo', 'etorri naiz'], ['nork', 'NOR-NORK', 'transitivo', 'ikusi dut'], ['nori', 'NOR-NORI', 'con dativo', 'gustatu zait'], ['dio', 'NOR-NORI-NORK', 'ditransitivo', 'eman diot']],
  pertsonak: [['1s', 'ni'], ['2s', 'zu'], ['3s', 'hura'], ['1p', 'gu'], ['2p', 'zuek'], ['3p', 'haiek']],
  esaldia: [['ordena', 'Hitz-ordena', 'Ordenatu, Neurona-puzzlea'], ['funtzioa', 'Funtzio sintaktikoak', 'Sailkatu · Zaila'], ['egoera', 'Egoera komunikatiboak', 'Sailkatu con Mintzamena u Ostalaritza'], ['esanahia', 'Esanahia', 'Zein da?, Egia, Osatu · Erraza'], ['zuzena', 'Akatsa ikusi', 'Zein da? y Egia · Zaila'], ['erregimena', 'Aditzaren kasua', 'Lokuzioak · Kasua (deitu → NORI, zain egon → NOREN…)']],
  lokuzioak: [['izan', 'izan aditzarekin', 'bizi izan, beldur izan, nahi izan…'], ['egin', 'egin aditzarekin', 'barre egin, hitz egin, lan egin…'], ['egon', 'egon aditzarekin', 'zain egon, lo egon, prest egon…'], ['hartu', 'hartu aditzarekin', 'parte hartu, arnasa hartu'], ['nori', 'Datiboa · NORI', 'gustatu zait, deitu diot, lagundu diot…']],
  eremuak: FIELD_ORD.map(f => [f, FIELD_EU[f], FIELD_ES[f] || '']),
  rolak: Object.keys(ROLE).map(k => [k, ROLE[k][0], ROLE[k][1]]),
  eszenak: K.eszenak.map(x => [x.id, x.eu, x.es || ''])
};

// ── salida
const D = {
  bertsioa: 1,
  sortua: new Date().toISOString().slice(0, 10),
  I, Z, B,
  S: S.map(s => [s.eu, s.es, s.cl, s.i, s.p, s.m, s.z == null ? -1 : s.z, s.lab || '']),
  A: S.map(s => s.A),
  SW: S.map(s => s.w),
  V,
  G: GOK.map(g => [g[0], g[1], g[2]]),
  GK, FT, VT, AX,
  J, EL
};
const sizes = Object.keys(D).map(k => k + ' ' + Math.round(JSON.stringify(D[k]).length / 1024)).join(' · ');
const out = '/* ══ Armairua · Jokoa · orokorra: banco de preguntas (generado por tools/jokoa/eraiki.mjs el ' + D.sortua + '; no editar a mano)\n' +
  '   Frases de Mintzamena (Gobierno Vasco), Ostalaritza (HABE · Elhuyar) y de los documentos de Hitz-motorra; palabras de esas\n' +
  '   fuentes y del Hiztegia · Bakarka. Traducciones de Claude marcadas (cl = 1). Análisis por piezas, tablas de formas,\n' +
  '   variantes, campos y escenas: motor de armairua (⚠ Claude). Azalpenak: definiciones de Egungo Euskararen Hiztegia\n' +
  '   (EEH · Ibon Sarasola, UPV/EHU · CC BY 4.0, https://www.ehu.eus/eeh/) con pistas fáciles de Claude. Ordu Asmatu: frases con\n' +
  '   horas de esas fuentes y de la carpeta EUS (sin libros comerciales); reglas en armairua-orduak.js. Hitz bikiak, Alderantziz\n' +
  '   y Bikoteak: sinónimos y antónimos del EEH entre palabras del banco, y opuestos básicos de Claude (⚠, cl). */\n' +
  'var JOKOA_DATA = ' + JSON.stringify(D) + ';\n';
console.log('Tamaño: ' + Math.round(out.length / 1024) + ' KB · KB por parte: ' + sizes);
console.log('frases ' + D.S.length + ' (troceadas ' + D.A.filter(Boolean).length + ') · palabras ' + D.V.length + ' · grupos ' + D.G.length + ' · nombres ' + FT.length + ' · verbos ' + VT.length + ' · auxiliares ' + AX.length);
const byCase = {}; D.A.forEach(a => a && a.forEach(p => { if (p[5] != null && p[1] !== 'aditza') { const k = p[1].replace('+', ''); byCase[k] = (byCase[k] || 0) + 1; } }));
console.log('piezas fiables por caso: ' + JSON.stringify(byCase));
if (!CHECK) { fs.writeFileSync(path.join(ROOT, 'armairua-jokoa-data.js'), out); lap('escrito armairua-jokoa-data.js'); }
