// ══════════════════════════════════════════════════════════════════════
// Hitz-motorra · frases de los documentos por verbo y tiempo
// ----------------------------------------------------------------------
// Busca en los documentos de ~/Documents/EUS (texto ya extraído en
// $CORPUS_DIR, por defecto ~/.armairua-corpus: ver README) y en las
// transcripciones de armairua (Mintzamena, Aisa, Ostalaritza) frases donde un
// verbo del Hiztegia · Bakarka aparece en uno de los tiempos de la ficha:
//   oa presente perfecto (partizipioa + aux. presente) · oh presente habitual
//   (burutugabea + presente) · ge futuro (geroa + presente) · le pasado
//   (partizipioa + aux. pasado) · lh pasado habitual (burutugabea + pasado)
//   si formas sintéticas (nago, dakit…)
// El auxiliar tiene que ser uno que conozca el motor (BN_MOTORRA.AUX) y de un
// marco compatible con el verbo; vale también el orden negativo «ez + aux … verbo».
// Cada candidata pasa por el analizador de armairua (TESTU_LIBREA): solo se
// quedan las que analiza sin errores y con casi todas las palabras conocidas.
//
// Procedencia (norma de armairua): los libros comerciales no están en el corpus
// (klaseak.json los marca «kanpo»). Todas las frases van, sueltas y fuera de su
// ejercicio, a armairua-hitz-esaldiak.js (decisión del 30-11-2026): primero las de
// material ya publicado en armairua (Aisa, Ostalaritza, Mintzamena) y después las
// de exámenes, fichas del euskaltegi y unidades de HABE (hasta 3 + 3 por tiempo).
//
//   node tools/hitz-esaldiak/bilatu.mjs        → escribe el fichero y el informe
// ══════════════════════════════════════════════════════════════════════
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const C = (process.env.CORPUS_DIR || process.env.HOME + '/.armairua-corpus') + '/';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
// traducciones al castellano hechas a mano (por Claude) para las frases que no la traen
const ITZ = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/hitz-esaldiak/itzulpenak.json'), 'utf8')).frases;
const MAX_PUB = 3, MAX_PRIV = 3;

// ── motor y analizador de armairua
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['armairua-buruko-neurona-data.js', 'armairua-buruko-neurona-motorra.js', 'armairua-testu-librea.js', 'armairua-a1-mintzamena-data.js', 'armairua-a2-ostalaritza-data.js', 'armairua-hitz-motorra.js']) {
  let src = R(f);
  // aquí una frase con errores se descarta: no hace falta buscarle arreglos (es lo más lento del analizador)
  if (f === 'armairua-testu-librea.js') { src = src.replace('function konpondu(toks, lists, b){', 'function konpondu(toks, lists, b){ return [];'); if (!/konpondu\(toks, lists, b\)\{ return \[\];/.test(src)) throw new Error('no se pudo desactivar konpondu'); }
  vm.runInContext(src, ctx);
}
const T0 = Date.now(), lap = m => console.error(((Date.now() - T0) / 1000).toFixed(1) + ' s · ' + m);
const hz = JSON.parse(R('bakarka-hiztegia.json'));
const M = ctx.BN_MOTORRA.sortu({ hz, katalogoa: ctx.BURUKO_NEURONA });
const TL = ctx.TESTU_LIBREA.sortu(M, ctx.BURUKO_NEURONA);
const norm = ctx.HITZ_MOTORRA.norm;

// ── verbos y patrones
const AUXF = Object.create(null);                                     // forma → lecturas no sintéticas
const SINT = Object.create(null);                                     // forma sintética → [verbo, ald]
M.AUXL.forEach(x => { if (x.sint) (SINT[x.form] = SINT[x.form] || []).push(x); else (AUXF[x.form] = AUXF[x.form] || []).push(x); });
const TENSES = { oa: ['partizipioa', 'orain'], oh: ['burutugabea', 'orain'], ge: ['geroa', 'orain'], le: ['partizipioa', 'lehen'], lh: ['burutugabea', 'lehen'] };
const FIRST = new Map();                             // primera palabra de la forma → [{k, t, toks, frs, ald}]
const VERBS = {};
hz.entries.filter(e => e.cat === 'ad' && e.forms).forEach(e => {
  const k = 'ad:' + norm(e.eu), frs = new Set();
  (e.aux || []).forEach(a => { frs.add(a); if (a === 'dio') frs.add('nork'); });
  VERBS[k] = { eu: e.eu, frs };
  for (const [t, [fk, ald]] of Object.entries(TENSES)) {
    const f = e.forms[fk]; if (!f) continue;
    const toks = norm(f).split(' ');
    const l = FIRST.get(toks[0]) || []; l.push({ k, t, toks, frs, ald }); FIRST.set(toks[0], l);
  }
});
const SINTV = Object.create(null);                                    // forma sintética → claves de verbo
Object.entries(SINT).forEach(([form, xs]) => xs.forEach(x => { const k = 'ad:' + norm(x.sint); if (VERBS[k]) (SINTV[form] = SINTV[form] || new Set()).add(k); }));
const PARTIK = new Set(['al', 'omen', 'ote']);
const MODAL = new Set(['behar', 'nahi', 'ahal', 'ezin']);
const BAZT = new Set(JSON.parse(R('tools/hitz-esaldiak/baztertuak.json')).frases.map(x => norm(x[0])));
const ISFORM = w => FIRST.has(w) && FIRST.get(w).some(v => v.toks.length === 1);   // palabra que es forma de algún verbo

// ── fuentes
const SRC = [], srcIdx = {};
function src(name, pub){ const id = name + '|' + pub; if (srcIdx[id] == null) { srcIdx[id] = SRC.length; SRC.push({ izena: name, pub }); } return srcIdx[id]; }
const sentences = [];                                // {eu, es, s, p, q} q: 0 transcripción, 1 texto del PDF/Word, 2 OCR
function add(eu, es, s, p, q){ sentences.push({ eu, es: es || '', s, p: p || null, q }); }

// a) transcripciones de armairua (material público)
const MZ = ctx.A1_MINTZAMENA;
MZ.b.forEach(b => (b.s || []).forEach(s => (s.z || []).forEach(z => (z.r || []).forEach(r => {
  const es = r[0], eus = String(r[1] || '').split('\n');
  eus.forEach(eu => add(eu.replace(/\s*\((Ipar|Heg)\.\)\s*/g, ' ').trim(), eus.length === 1 ? es : '', src('Mintzamena · ' + s.eu, true), s.p, 0));
}))));
const OS = ctx.A2_OSTALARITZA;
OS.units.forEach(u => {
  if (/hiztegia/i.test(u.eu)) return;                 // glosario: palabras con su traducción, no frases
  const s = src('Ostalaritza · ' + u.n + '. ' + u.eu, true);
  (u.dial || []).forEach(d => { if (Array.isArray(d) && typeof d[1] === 'string') add(d[1], typeof d[2] === 'string' ? d[2] : '', s, u.orr, 0); });
  const walk = (v, depth) => { if (depth > 6 || v == null) return; if (typeof v === 'string') { v.split(/\n+/).forEach(x => add(x.replace(/<[^>]+>/g, ' '), '', s, u.orr, 0)); return; } if (Array.isArray(v)) v.forEach(x => walk(x, depth + 1)); else if (typeof v === 'object') Object.keys(v).forEach(key => { if (!['es', 'pdf', 'helb', 'k', 'm', 'o', 'off', 'orr', 'cd'].includes(key)) walk(v[key], depth + 1); }); };
  walk({ ar: (u.ar || []).map(a => ({ it: (a.it || []).map((x, i) => typeof x === 'string' && a.sol && a.sol[i] && /___/.test(x) ? x.replace(/_{2,}/, String(a.sol[i])) : x) })), eg: u.eg, bad: u.bad && u.bad.eu }, 0);
});
const KAT = JSON.parse(R('lan-mahaia/katalogoa.json')).items.filter(i => i.src === 'aisa');
KAT.forEach(i => { const s = src('Aisa · ' + i.unit + '. ' + (i.ut || ''), true); (i.it || []).forEach((x, j) => { if (typeof x !== 'string') return; let t = x; if (/_{2,}/.test(t)) { const sol = i.sol && i.sol[j]; if (typeof sol !== 'string' || /_{2,}/.test(t.replace(/_{2,}/, ''))) return; t = t.replace(/_{2,}/, sol); } add(t, '', s, i.p, 0); }); if (typeof i.tx === 'string') add(i.tx, '', s, i.p, 0); });

// b) corpus de documentos
const KL = JSON.parse(fs.readFileSync(C + 'klaseak.json', 'utf8'));
let docs = 0;
for (const f of KL) {
  if (f.k === 'kanpo') continue;
  if (/akats|zuzendu|oker|erdarakad|kalko|hiztegia\.pdf$|20- Hiztegia|jagonet|estilo-liburu|28 Ariketa|Egitura jatorrak|Euskara aberasten|zuzenketa/i.test(f.rel)) continue;   // frases incorrectas a propósito (ejercicios de corregir, normativa), o glosarios   // frases incorrectas a propósito, o glosarios
  const pdf = C + 'txt/pdf-' + f.h + '/texto.txt', ofi = C + 'txt/' + f.ext + '-' + f.h + '.txt';
  const file = fs.existsSync(pdf) ? pdf : fs.existsSync(ofi) ? ofi : null; if (!file) continue;
  const ocr = fs.existsSync(C + 'txt/pdf-' + f.h + '/.ocr');
  const name = f.it + ' · ' + path.basename(f.rel).replace(/\.[^.]+$/, '');
  const s = src(name, f.k === 'publikoa'); docs++;
  const pages = fs.readFileSync(file, 'utf8').split(/===== PDF PAGE (\d+) =====\n?/);
  const chunks = pages.length > 1 ? pages.slice(1).reduce((a, x, i, arr) => (i % 2 === 0 ? a.push([+x, arr[i + 1] || '']) : 0, a), []) : [[null, pages[0]]];
  chunks.forEach(([p, text]) => {
    const raw = text.replace(/\r/g, '').split(String.fromCharCode(8232)).join('\n');
    const lines = raw.split('\n').map(l => l.trim());
    let buf = '';
    const flush = () => { if (buf) splitS(buf).forEach(x => add(x, '', s, p, ocr ? 2 : 1)); buf = ''; };
    for (const l of lines) {
      if (!l) { flush(); continue; }
      if (buf && /-$/.test(buf) && /^\p{Ll}/u.test(l)) buf = buf.slice(0, -1) + l;
      else if (buf && !/[.!?:;]$/.test(buf) && /^\p{Ll}/u.test(l)) buf += ' ' + l;
      else { flush(); buf = l; }
    }
    flush();
  });
}
function splitS(t){ return t.split(/(?<=[.!?])\s+(?=[\p{Lu}¡¿«"—–-])/u).map(x => x.trim()).filter(Boolean); }

lap('fuentes: ' + sentences.length + ' frases');
// ── limpieza y filtro de forma
function clean(eu){
  let s = String(eu).replace(/\s+/g, ' ').trim();
  s = s.replace(/^(\d{1,2}\s*[.)-]\s*|[a-hA-H][).]\s+|[-•·*–—]+\s*)/, '');
  s = s.replace(/^([A-H]|[A-Z]\d{1,3})\s+(?=[\p{Lu}«"“])/u, '');                 // letra de opción o código de ejercicio: «C Hilzorian…», «E22 "Zer…»
  s = s.replace(/^[A-ZÑ][\p{L}]{1,14}(\s[A-ZÑ][\p{L}]{1,14})?\s?:\s+/u, '');      // «Tabernaria: …»
  s = s.replace(/[;,]?\s+\d{1,3}\.?$/, '').trim();                            // «… festan; 9.» (número de ejercicio)
  s = s.replace(/^[«"“]|[»"”]$/g, '').trim();
  if (((s.match(/["“”]/g) || []).length % 2) || ((s.match(/«/g) || []).length !== (s.match(/»/g) || []).length)) s = s.replace(/["“”«»]/g, '');
  return s;
}
function okShape(s){
  if (/[_…\/\[\]=<>{}|#@]|\.\.\.|\(\s*\)|\bhttps?:/.test(s)) return false;
  if (/\(/.test(s)) return false;
  if (/\*|\b(okerra|okerrak|zuzena|zuzenak|ez da zuzena)\b/i.test(s)) return false;   // ejemplos marcados como incorrectos
  if (/\b[A-ZÑ]{2,}\b/.test(s)) return false;                                         // mayúsculas de énfasis o siglas («ETA»)
  const letters = s.replace(/[^\p{L}]/gu, ''); if (letters.length < 8) return false;
  const up = s.replace(/[^\p{Lu}]/gu, '').length; if (up / letters.length > .35) return false;
  const n = s.split(' ').length; if (n < 3 || n > 22) return false;
  if ((s.match(/\d/g) || []).length > 4) return false;
  if (!/^[\p{Lu}¿¡«"]/u.test(s)) return false;
  if (/\p{Ll}\p{Lu}/u.test(s)) return false;                                         // «gustaTZEN», «astoAREKIN»
  if (!/[.!?]$/.test(s) && /(\p{L}ren|^(gure|nire|zure|bere|haren))$/u.test(s.split(' ').pop().toLowerCase())) return false;   // cortada en un genitivo                         // empieza a mitad de frase
  if (/[:,;]$/.test(s) || / [-–] /.test(s)) return false;                 // sin terminar, o filas de tabla «a - b»
  const T = s.toLowerCase().replace(/[^\p{L}\s-]/gu, '').split(/\s+/).filter(Boolean);
  if (!/[.!?]$/.test(s) && /^(eta|baina|edo|ala|ere|ez)$/.test(T[T.length - 1])) return false;
  if (T.length >= 4 && new Set(T).size / T.length < .6) return false;   // paradigmas: «utzi zion utzi zioten…»
  if (!/[.!?]$/.test(s) && /^\p{Lu}/u.test(s.split(' ').pop()) && s.split(' ').length > 1) return false;   // glosa en castellano al final
  return true;
}

// ── búsqueda
const cand = {};                                    // k|t → [{i, score}]
const seen = new Set();
let kept = 0;
sentences.forEach((x, i) => {
  x.eu = clean(x.eu); if (!okShape(x.eu)) return;
  const key = norm(x.eu); if (seen.has(key + '|' + SRC[x.s].pub)) return; seen.add(key + '|' + SRC[x.s].pub);
  kept++;
  const T = key.split(' ');
  const hits = new Set();
  for (let a = 0; a < T.length; a++) {
    for (const v of FIRST.get(T[a]) || []) {
      if (v.toks.some((w, j) => T[a + j] !== w)) continue;
      // verbo simple dentro de un compuesto («hitz egiten», «bizi izan», «ahal izan») o detrás de otro participio («edan izan da»): no es este verbo
      if (v.toks.length === 1 && a > 0 && ((FIRST.get(T[a - 1]) || []).some(c => c.toks.length === 2 && c.toks[1] === T[a]) || ISFORM(T[a - 1]))) continue;
      let b = a + v.toks.length; while (PARTIK.has(T[b])) b++;
      const ok = (AUXF[T[b]] || []).some(r => r.ald === v.ald && v.frs.has(r.fr));
      // negativo: ez + aux + (hasta 2 palabras, ninguna verbo) + forma, y detrás ni modal ni otro verbo («ez du gidatzen ikasi»)
      const after = T[a + v.toks.length];
      const neg = a >= 2 && !MODAL.has(after) && !ISFORM(after) && [1, 2, 3].some(g => { const ai = a - g, ez = ai - 1; return ez >= 0 && T[ez] === 'ez' && (AUXF[T[ai]] || []).some(r => r.ald === v.ald && v.frs.has(r.fr)) && T.slice(ai + 1, a).every(x => !ISFORM(x)); });
      if (ok || neg) hits.add(v.k + '|' + v.t);
    }
    if (SINTV[T[a]] && !(a > 0 && FIRST.has(T[a - 1]))) SINTV[T[a]].forEach(k => hits.add(k + '|si'));
  }
  hits.forEach(h => (cand[h] = cand[h] || []).push(i));
});

lap('búsqueda: ' + Object.keys(cand).length + ' verbo·tiempo con candidatas');
// ── comprobación con el analizador y selección
function score(x){ const n = x.eu.split(' ').length; return x.q * 3 + Math.abs(n - 8) * .4 + (x.es ? -1 : 0); }
const OUT = { pub: {}, priv: {} }, stats = { esaldiak: sentences.length, garbiak: kept, dokumentuak: docs, probatuak: 0, onartuak: 0 };
const anCache = new Map();
// formas que reconoce el motor (las mismas que indexa el analizador): filtro barato antes de analizar
const KNOWN = new Set();
M.E.forEach(e => { KNOWN.add(e.eu.toLowerCase()); M.formak(e).forEach(p => p.form && p.form.toLowerCase().split(' ').forEach(w => KNOWN.add(w))); });
M.PRON.forEach(e => M.formak(e).forEach(p => p.form && KNOWN.add(p.form.toLowerCase())));
Object.keys(M.AUX).forEach(f => KNOWN.add(f));
function unknownCount(s){
  const toks = s.replace(/[«»"“”()¡¿!?.,;:]/g, ' ').split(/\s+/).filter(Boolean);
  let u = 0, lower = 0; toks.forEach((w, i) => { const l = w.toLowerCase(); if (KNOWN.has(l) || /^\d/.test(w) || (i > 0 && /^\p{Lu}/u.test(w))) return; u++; if (/^\p{Ll}/u.test(w)) lower++; });
  return [u, toks.length, lower];
}
function analyse(s){
  if (anCache.has(s)) return anCache.get(s);
  const [u, n, lower] = unknownCount(s);
  // ninguna palabra desconocida en minúscula: solo se toleran nombres propios
  if (lower > 0 || u > 2 || u / n > .15) { const r = { ok: false, ps: [] }; anCache.set(s, r); return r; }
  let r = null;
  try {
    const a = TL.analizatuEsaldia(s); const ps = a.osoa || [];
    const unk = ps.filter(p => p.mota === 'ezezaguna').length;
    const unkLower = ps.filter(p => p.mota === 'ezezaguna' && /^\p{Ll}/u.test(p.form)).length;
    r = { ok: !(a.akatsak || []).length && ps.length && !unkLower && unk / ps.length <= .15 && unk <= 2, ps };
  } catch (e) { r = { ok: false, ps: [] }; }
  anCache.set(s, r); return r;
}
for (const [h, ids] of Object.entries(cand)) {
  const [k, t] = h.split('|');
  for (const pub of [true, false]) {
    const list = ids.filter(i => SRC[sentences[i].s].pub === pub).sort((a, b) => score(sentences[a]) - score(sentences[b])).slice(0, 25);
    const chosen = [];
    for (const i of list) {
      if (chosen.length >= (pub ? MAX_PUB : MAX_PRIV)) break;
      const x = sentences[i]; stats.probatuak++;
      if (BAZT.has(norm(x.eu)) || chosen.some(y => norm(y[0]) === norm(x.eu))) continue;
      const a = analyse(x.eu); if (!a.ok) continue;
      // el analizador tiene que ver un verbo y un auxiliar (o la forma sintética)
      const hasV = a.ps.some(p => p.mota === 'aditza' || (t === 'si' && p.mota === 'aux'));
      if (!hasV) continue;
      if (pub === false && (OUT.pub[k] && (OUT.pub[k][t] || []).some(y => norm(y[0]) === norm(x.eu)))) continue;
      // [eu, fuente, página, castellano, 1 si la traducción es de Claude]
      chosen.push(x.es ? [x.eu, x.s, x.p, x.es] : [x.eu, x.s, x.p, ITZ[x.eu] || '', ITZ[x.eu] ? 1 : 0]);
    }
    if (chosen.length) { const o = pub ? OUT.pub : OUT.priv; (o[k] = o[k] || {})[t] = chosen; stats.onartuak += chosen.length; }
  }
}

lap('análisis: ' + stats.probatuak + ' probadas');
// ── ficheros
// nombres de fichero tal como se muestran: sin nombres de personas ni restos de Word
const LABEL = n => n.replace(/\s*\bmarijo\b/ig, '').replace(/\bCopia de\s+/i, '').replace(/Nuevo Documento de Microsoft Word/i, 'documento sin título').replace(/\s{2,}/g, ' ').trim();
function pack(o){
  const used = new Set(); Object.values(o).forEach(ts => Object.values(ts).forEach(l => l.forEach(x => used.add(x[1]))));
  const map = {}, list = []; [...used].sort((a, b) => a - b).forEach(i => { map[i] = list.length; list.push(LABEL(SRC[i].izena)); });
  const e = {}; Object.keys(o).sort().forEach(k => { e[k] = {}; Object.keys(o[k]).forEach(t => { e[k][t] = o[k][t].map(x => { const y = x.slice(); y[1] = map[x[1]]; return y; }); }); });
  return { iturriak: list, e };
}
const today = new Date().toISOString().slice(0, 10);
const ALL = {};
[OUT.pub, OUT.priv].forEach(o => Object.keys(o).forEach(k => Object.keys(o[k]).forEach(t => { ((ALL[k] = ALL[k] || {})[t] = ALL[k][t] || []).push(...o[k][t]); })));
const P = pack(ALL);
const head = desc => `/* ══ Armairua · Hitz-motorra — ${desc}\n   Generado por tools/hitz-esaldiak/bilatu.mjs el ${today}. No editar a mano.\n   Cada frase: [euskera, índice de fuente, página del PDF o null, castellano, 1 si la traducción es de Claude (si no, viene del documento)].\n   Tiempos: oa presente perfecto · oh presente habitual · ge futuro · le pasado · lh pasado habitual · si sintético. */\n`;
fs.writeFileSync(path.join(ROOT, 'armairua-hitz-esaldiak.js'), head('frases sueltas de los documentos (material público, exámenes, fichas del euskaltegi y HABE; sin libros comerciales)') + 'var HITZ_ESALDIAK = ' + JSON.stringify({ bertsioa: 2, sortua: today, ...P }) + ';\n');
// el antiguo fichero local ya no se usa
fs.rmSync(path.join(ROOT, 'pribatua/hitz-esaldiak-pribatua.js'), { force: true });

// ── informe
const TL_ES = { oa: 'presente perfecto', oh: 'presente habitual', ge: 'futuro', le: 'pasado', lh: 'pasado habitual', si: 'sintético' };
const sinItz = []; Object.values(ALL).forEach(ts => Object.values(ts).forEach(l => l.forEach(x => { if (!x[3]) sinItz.push(x[0]); })));
if (sinItz.length) console.log('⚠ frases sin traducción (añadirlas a itzulpenak.json):\n  ' + sinItz.join('\n  '));
const rep = { ...stats, publikoak: 0, pribatuak: 0, aditzak: 0, aditzDenborak: 0, denboraka: {}, zerrenda: {} };
const all = new Set([...Object.keys(OUT.pub), ...Object.keys(OUT.priv)]);
all.forEach(k => {
  const ts = new Set([...Object.keys(OUT.pub[k] || {}), ...Object.keys(OUT.priv[k] || {})]);
  rep.aditzak++; rep.aditzDenborak += ts.size;
  rep.zerrenda[VERBS[k].eu] = [...ts].map(t => TL_ES[t] + ' (' + ((OUT.pub[k] || {})[t] || []).length + '+' + ((OUT.priv[k] || {})[t] || []).length + ')');
  ts.forEach(t => { rep.denboraka[TL_ES[t]] = (rep.denboraka[TL_ES[t]] || 0) + 1; });
});
Object.values(OUT.pub).forEach(ts => Object.values(ts).forEach(l => rep.publikoak += l.length));
Object.values(OUT.priv).forEach(ts => Object.values(ts).forEach(l => rep.pribatuak += l.length));
fs.writeFileSync(C + 'hitz-esaldiak-txostena.json', JSON.stringify(rep, null, 1));
console.log(JSON.stringify({ ...rep, zerrenda: undefined }, null, 1));
