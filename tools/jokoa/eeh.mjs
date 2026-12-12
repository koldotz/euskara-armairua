// ══════════════════════════════════════════════════════════════════════
// Jokoa · Azalpenak: las definiciones del Egungo Euskararen Hiztegia (EEH)
// ----------------------------------------------------------------------
// EEH: Ibon Sarasola, UPV/EHU, https://www.ehu.eus/eeh/ · CC BY 4.0
// («Hiztegia Aitortu 4.0 Nazioartekoa Creative Commons lizentziapean
// argitaratzen da»). El volcado (EEH.sql.zip, 36 MB) no va en el repo: se
// guarda fuera, en ~/.armairua-corpus/eeh/, y se baja de
// http://www.ehu.eus/eeh/EEH.sql.zip. Este script lo lee como texto: no
// ejecuta el SQL.
//
// Palabras de la rueda: las del banco de Jokoa (V) de nivel A1 o A2, de una
// sola palabra, que salen en alguna frase del banco y tienen entrada en el
// EEH.
//
//   node tools/jokoa/eeh.mjs lan [EEH.sql.zip] [dir]
//        → hoja de trabajo: cada palabra con sus acepciones del EEH, para
//          elegir la buena y escribir la pista fácil. La ★ marca la que se
//          elige si no se dice otra.
//   node tools/jokoa/eeh.mjs bete [EEH.sql.zip]
//        → lee las pistas de tools/jokoa/azalpenak/*.json (⚠ Claude) y
//          escribe tools/jokoa/azalpenak.json con la definición literal del
//          EEH de la acepción elegida. Se para si falta una palabra, si la
//          acepción no existe o si la pista lleva la palabra o su raíz.
//
// Formato de una pista en azalpenak/NN.json:
//   ["etxe", "iz", "Jendea bizi den eraikina."]           acepción ★
//   ["min", "iz", "…", "min2", 1, "Gozoa ala mina"]      acepción elegida + texto que debe llevar la frase
//   ["jan", "iz", "Jaten duguna.", "jan2", 1]             homógrafo y acepción
//   ["gertu", "adb", "-", "cerca"]                         fuera: el EEH no trae ese sentido (4.º = por qué)
// ══════════════════════════════════════════════════════════════════════
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import os from 'os';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { erroa, badaErroa, formakSortu, indizea } from './azalpenak-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MODE = process.argv[2];
const ZIP = process.argv[3] || path.join(os.homedir(), '.armairua-corpus/eeh/EEH.sql.zip');
const LAG_DIR = path.join(ROOT, 'tools/jokoa/azalpenak');
const OUT = path.join(ROOT, 'tools/jokoa/azalpenak.json');

// ── el volcado SQL → filas
function readSql(f){
  if (/\.zip$/i.test(f)) return execFileSync('unzip', ['-p', f], { maxBuffer: 512 * 1024 * 1024 }).toString('utf8');
  return fs.readFileSync(f, 'utf8');
}
function parseRows(src){
  const rows = [];
  let i = src.indexOf('INSERT INTO `eeh`');
  while (i >= 0) {
    i = src.indexOf('VALUES', i) + 6;
    for (;;) {
      while (/\s|,/.test(src[i])) i++;
      if (src[i] !== '(') break;
      i++; const vals = [];
      for (;;) {
        while (src[i] === ' ') i++;
        if (src[i] === "'") {
          let s = ''; i++;
          for (;;) {
            const c = src[i];
            if (c === '\\') { const n = src[i + 1]; s += n === 'n' ? '\n' : n === 'r' ? '' : n === 't' ? '\t' : n; i += 2; continue; }
            if (c === "'") { if (src[i + 1] === "'") { s += "'"; i += 2; continue; } i++; break; }
            s += c; i++;
          }
          vals.push(s);
        } else { let j = i; while (src[j] !== ',' && src[j] !== ')') j++; const raw = src.slice(i, j).trim(); vals.push(raw === 'NULL' ? null : raw); i = j; }
        while (src[i] === ' ') i++;
        if (src[i] === ',') { i++; continue; }
        if (src[i] === ')') { i++; break; }
      }
      rows.push(vals);
      while (/\s/.test(src[i])) i++;
      if (src[i] === ';') break;
    }
    i = src.indexOf('INSERT INTO `eeh`', i);
  }
  // id, sarrera, sarreraH, letra, nagusia_da, nagusia_id, nagusia_id_zah, azpi, ik, zbk, ord, bistan, …
  return rows.map(r => ({ id: +r[0], s: r[1] || '', h: r[2] || '', nag: r[4] === '1', nid: +r[5], ik: r[8] === '1', azpi: r[7] || '', b: r[11] || '' }));
}

// ── una entrada → acepciones [{ n, tag, def }]
// La fila principal trae la cabecera y la acepción 1; las acepciones 2…N son las filas siguientes con el mismo
// nagusia_id y sin azpi (las que tienen azpi son combinaciones: «karta egin»). Las que solo son una nota
// («irud/hed», «hitz elkartuetan…») no tienen definición y se saltan.
const TAG1 = '(?:iz|ad|izond|adlag|adb|interj|lok|izord|izlag|det|zenbtz|postpos|post|lot|juntag|junt|ord|erak|part|gald|aurriz|atziz|elem|onom|adizt|partik|ipar|hegoal|zah|irud|hed|adkor)';
const AUX = '(?:da|du|dio|zaio)(?:\\s*[-/]\\s*(?:da|du|dio|zaio))*';
const TAGS = new RegExp('^(?:' + AUX + '\\s+)?' + TAG1 + '(?:\\s*\\/\\s*' + TAG1 + ')*\\.?(?=[\\s,;:]|$)');
const TAGANY = new RegExp('(?:^|[\\s(])((?:(?:da|du|dio|zaio)\\s+)?' + TAG1 + '(?:\\s*\\/\\s*' + TAG1 + ')*)(?=[\\s,;:(]|$)');
const ENT = { deg:'°', ntilde:'ñ', Ntilde:'Ñ', aacute:'á', eacute:'é', iacute:'í', oacute:'ó', uacute:'ú', uuml:'ü', amp:'&', quot:'"', lt:'<', gt:'>', nbsp:' ', laquo:'«', raquo:'»', ccedil:'ç', egrave:'è', agrave:'à', ndash:'–', mdash:'—', hellip:'…', rsquo:'’', lsquo:'‘', ldquo:'“', rdquo:'”' };
function strip(s){
  return String(s)
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n] != null ? ENT[n] : m).replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n))
    .replace(/_oharra\d?_[\s\S]*?_\/oharra\d?_/g, ' ')
    .replace(/_\/?[a-z0-9]+_/gi, ' ')
    .replace(/\s+([,.;:)])/g, '$1').replace(/\(\s+/g, '(')
    .replace(/\s+/g, ' ').trim();
}
const HEAD = /^\s*_b_[\s\S]*?_\/b_(?:_sup_[^_]*_\/sup_)?/;
function adierak(e){
  const rows = [e].concat(e.subs || []), raw = [];
  let headTag = '';
  rows.forEach((r, ri) => {
    const t = String(r.b || '').replace(/_oharra\d?_[\s\S]*?_\/oharra\d?_/g, ' ');
    const parts = t.split(/_b_(\d+)_\/b_/);
    if (parts.length > 1){
      if (ri === 0){ const m = strip(parts[0].replace(HEAD, '')).match(TAGANY); if (m) headTag = m[1]; }
      for (let k = 1; k < parts.length; k += 2){
        // «bereziki (ik beherago _b_10_/b_) ibiltzean…» (makila): el número va dentro de un paréntesis abierto → no es otra acepción
        const n0 = +parts[k]; let txt = parts[k + 1];
        while (k + 2 < parts.length && (txt.match(/\(/g) || []).length > (txt.match(/\)/g) || []).length && /ik\s+beherago\s*$/.test(strip(txt))){ txt += parts[k + 2] + parts[k + 3]; k += 2; }
        raw.push([n0, txt]);
      }
    } else if (ri === 0){
      // «_b_gau 1_/b_ _i_iz_/i_ eguzkiaren…»: el número va dentro del lema; si queda texto después de las etiquetas, es la acepción 1
      const body = t.replace(HEAD, ''), sb = strip(body), m = sb.match(TAGANY);
      if (m && m[1] && sb.indexOf(m[1]) <= 1) headTag = m[1];
      if (!(e.subs || []).length || /[a-zñ]{3,}/i.test(sb.replace(TAGS, '').replace(/^[\s,.;]+/, ''))) raw.push([1, body]);
    }
  });
  let last = headTag;
  return raw.map(([n, txt]) => {
    let s = strip(txt).replace(/^\s*hitza\s+(?=(?:iz|izond|adlag|ad)\b)/, '').replace(new RegExp('^[\\s,]*(?:[a-zñ()\\-]+,\\s*)*(?:[a-zñ()\\-]+\\s+)?(?=' + AUX + '\\s+ad\\b)', 'i'), ''), tag = '';
    for (let g = 0; g < 3; g++){ const m = s.match(TAGS); if (!m) break; tag += (tag ? ' ' : '') + m[0].replace(/\.$/, ''); s = s.slice(m[0].length).replace(/^[\s,.;]+/, ''); }
    s = s.replace(/^zond\s+/, '').replace(/^eta\s+(?:izlag|izond)\s+/, '');   // «adlag eta izlag aski» (nahiko)   // «_i_iz_/i_zond_/i_» (bertsolari): errata del EEH
    if (!tag || /^(ipar|hegoal|zah|irud|hed|adkor)$/.test(tag)) tag = (tag ? tag + ' ' : '') + last; else last = tag;
    if (headTag && /\bad\b/.test(tag) && !/\b(da|du|dio|zaio)\b/.test(tag) && /\b(da|du|dio|zaio)\b/.test(headTag)) tag = headTag.match(/\b(da|du|dio|zaio)\b/)[0] + ' ' + tag;
    s = s.replace(/\(?\s*ikus\s+behe(?:ko|rako|rago)\s+konbinatorian[^)]*\)?\.?/gi, ' ').replace(/\(\s*ik\s+beherago\s+\d+[a-z]?\.?\s*\)/gi, ' ').replace(/\s+([,.;:])/g, '$1').replace(/\s+/g, ' ').trim();
    return { n, tag: tag.trim(), def: s };
  }).filter(x => x.def && /[a-zñ]{3}/i.test(x.def) && !/^orobat\b|oharra\d?_|konbinatoria|agerraldi/i.test(x.def));
}

// ── Azalpenak · Análisis: las claves de la entrada entera, para la pista «🧠 Análisis» de la página
//   · todas las acepciones de cada homógrafo, con su etiqueta (iz, du ad, izond, ipar…) y sus notas de uso
//     («(hitz elkartuetan lehen osagai gisa)»); también las que solo son una nota;
//   · la frecuencia de la nota de cabecera: agerraldiak, liburuak y artikuluak del corpus del EEH, y ETC;
//   · las formas de la cabecera de los verbos (etor(ri), etortzen · eman, ematen du).
// La palabra y su familia van entre ⟦ ⟧: la página las tapa antes de contestar y las marca después.
function oharrak(t){
  const out = [];
  String(t).replace(/_oharra2_([\s\S]*?)_\/oharra2_/g, (m, s) => { const c = strip(s).replace(/^\(\s*|\s*\)$/g, '').trim(); if (c && !/konbinatoria|agerraldi/i.test(c)) out.push(c); return m; });
  return out;
}
function adieraGuztiak(e){
  const byN = {}; adierak(e).forEach(a => { if (!byN[a.n]) byN[a.n] = a; });
  const seen = new Set(), out = [];
  [e].concat(e.subs || []).forEach((r, ri) => {
    const b = String(r.b || ''), ps = b.split(/_b_(\d+)_\/b_/);
    const parts = ps.length > 1 ? ps.slice(1).reduce((acc, x, k) => (k % 2 ? acc[acc.length - 1].push(x) : acc.push([+x]), acc), []) : ri === 0 ? [[1, b.replace(HEAD, '')]] : [];
    parts.forEach(([n, txt]) => {
      if (seen.has(n)) return;
      const a = byN[n], oh = oharrak(txt);
      if (!a && !oh.length) return;
      seen.add(n); out.push({ n, tag: a ? a.tag : '', def: a ? a.def : '', oh });
    });
  });
  return out.sort((x, y) => x.n - y.n);
}
function maiztasuna(e){
  const m = String(e.b || '').match(/_oharra_([\s\S]*?)_\/oharra_/); if (!m) return null;
  const s = strip(m[1]).split(/;\s*cf\./)[0], num = x => +String(x).replace(/\./g, '');
  const a = s.match(/([\d.]+) agerraldi, ([\d.]+) liburu eta ([\d.]+) artikulutan/), c = s.match(/ETCn ([\d.]+) agerraldi/);
  return a || c ? [a ? num(a[1]) : 0, a ? num(a[2]) : 0, a ? num(a[3]) : 0, c ? num(c[1]) : 0] : null;
}
function buruFormak(e){
  const b = String(e.b || '').replace(/_oharra\d?_[\s\S]*?_\/oharra\d?_/g, ' ').split(/_b_\d+_\/b_/)[0].replace(HEAD, '');
  const s = strip(b).replace(/^[\s,]+/, ''), m = s.match(/^((?:[a-zñ()\-]+,\s*)+[a-zñ()\-]+)(?:\s+(da|du|dio|zaio))?(?=\s+ad\b|\s*$)/i);
  return m ? { f: m[1], aux: m[2] || '' } : null;
}
// la palabra y su familia entre ⟦ ⟧: sus formas (tabla del banco, Hiztegia, terminaciones) y lo que empieza por su raíz
function markatu(txt, w, forms){
  const r = erroa(w), short = lc(w).length <= 3;
  return String(txt).replace(/[a-zñü]+/gi, t => { const x = lc(t); return forms.has(x) || (x.startsWith(r) && (!short || /^(|a|ak|an|ra|ko|tik|rekin|ren|ri|k|rik|z)$/.test(x.slice(r.length)))) ? '⟦' + t + '⟧' : t; });
}
// las formas de la cabecera: solo el principio que comparten con la palabra (⟦ema⟧ten), para que se vea la terminación
function markatuBuru(txt, w){
  const y = lc(w);
  return String(txt).replace(/[a-zñü]+/gi, t => { const x = lc(t); let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++; return i >= 2 ? '⟦' + t.slice(0, i) + '⟧' + t.slice(i) : t; });
}
const ageri = s => String(s).replace(/⟦[^⟧]*⟧/g, ' ');

// ── el banco de Jokoa y las palabras de la rueda
function bank(){
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'armairua-jokoa-data.js'), 'utf8') + ';this.D=JOKOA_DATA;', ctx);
  return ctx.D;
}
const lc = s => String(s == null ? '' : s).toLowerCase();
const CAT_TAG = { iz: /\biz\b/, lek: /\biz\b/, ad: /\bad\b/, izl: /izond|izlag|\bord\b/, adb: /adlag|adb/, zenb: /zenbtz|det|izond|iz\b/, izord: /izord/, det: /det|zenbtz|izord/, jun: /lot|junt|adlag/, post: /post|adlag/, esk: /interj|lok/ };
function sarrerak(rows){
  const by = {}, sub = {};
  rows.forEach(e => { if (!e.nag && !e.ik && !e.azpi) (sub[e.nid] = sub[e.nid] || []).push(e); });
  rows.forEach(e => { if (e.nag && !e.ik && !e.azpi){ e.subs = (sub[e.nid] || []).sort((a, b) => a.id - b.id); (by[lc(e.s)] = by[lc(e.s)] || []).push(e); } });
  return by;
}
function aukeratu(ents, c){
  const all = ents.map(e => ({ h: e.h, ad: adierak(e) })).filter(x => x.ad.length);
  const re = CAT_TAG[c];
  for (const x of all) for (const a of x.ad) if (re && re.test(a.tag)) return { all, h: x.h, n: a.n };
  return all.length ? { all, h: all[0].h, n: all[0].ad[0].n } : { all, h: '', n: 0 };
}
function hautagaiak(D, by){
  const hz = JSON.parse(fs.readFileSync(path.join(ROOT, 'bakarka-hiztegia.json'), 'utf8'));
  const formak = formakSortu({ FT: D.FT, VT: D.VT, hz }), ix = indizea(D.S), seen = new Set(), out = [];
  D.V.forEach((v, vi) => {
    const w = lc(v[0]), c = v[3];
    if (v[5] !== 'A1' && v[5] !== 'A2') return;
    if (!/^[a-zñ]{2,}$/.test(w) || seen.has(c + '|' + w)) return;
    if (![...formak(w, c)].some(f => ix.has(f))) return;
    const ents = by[w]; if (!ents) return;
    const a = aukeratu(ents, c); if (!a.h) return;
    seen.add(c + '|' + w);
    out.push({ vi, w, c, es: v[1], maila: v[5], ...a });
  });
  return out;
}

const t0 = Date.now();
const rows = parseRows(readSql(ZIP));
const by = sarrerak(rows);
const D = bank();
const H = hautagaiak(D, by);
console.log('EEH: ' + rows.length + ' filas · palabras de la rueda: ' + H.length + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');

// lan → todas las palabras; falta → solo las que aún no tienen pista en azalpenak/*.json
if (MODE === 'lan' || MODE === 'falta') {
  const dir = process.argv[4] || '.';
  const egina = new Set();
  if (MODE === 'falta') for (const f of fs.readdirSync(LAG_DIR).filter(f => f.endsWith('.json'))) JSON.parse(fs.readFileSync(path.join(LAG_DIR, f), 'utf8')).forEach(r => egina.add(r[1] + '|' + lc(r[0])));
  const cut = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  const lines = H.filter(x => !egina.has(x.c + '|' + x.w)).map((x, i) => {
    const hs = x.all.slice(0, 3).map(e => e.h + ': ' + e.ad.slice(0, 12).map(a => (e.h === x.h && a.n === x.n ? '★' : '') + a.n + '(' + a.tag + ') ' + cut(a.def, e.ad.length > 3 ? 70 : 100)).join(' | ')).join(' ‖ ');
    return (i + 1) + ' ' + x.w + ' [' + x.c + '] «' + cut(String(x.es), 40) + '» ⟶ ' + hs;
  });
  const N = 100;
  for (let k = 0; k * N < lines.length; k++) fs.writeFileSync(path.join(dir, MODE + '-' + String(k + 1).padStart(2, '0') + '.txt'), lines.slice(k * N, k * N + N).join('\n') + '\n');
  console.log('hojas: ' + Math.ceil(lines.length / N) + ' en ' + dir);
}

if (MODE === 'bete') {
  const lag = {};
  for (const f of fs.readdirSync(LAG_DIR).filter(f => f.endsWith('.json')).sort()) {
    JSON.parse(fs.readFileSync(path.join(LAG_DIR, f), 'utf8')).forEach(r => { lag[r[1] + '|' + lc(r[0])] = { r, f }; });
  }
  const errs = [], out = [], kanpoan = [], gakoak = {};
  const formakGk = formakSortu({ FT: D.FT, VT: D.VT, hz: JSON.parse(fs.readFileSync(path.join(ROOT, 'bakarka-hiztegia.json'), 'utf8')) });
  H.forEach(x => {
    const L = lag[x.c + '|' + x.w];
    if (!L) { errs.push('sin pista: ' + x.w + ' [' + x.c + ']'); return; }
    const [, , txt, h0, n0, es0] = L.r, h = h0 || x.h, n = n0 || x.n;
    if (txt === '-') { kanpoan.push(x.w + ' [' + x.c + ']' + (h0 ? ': ' + h0 : '')); return; }     // el EEH no trae el sentido de nuestra palabra
    const e = x.all.find(y => y.h === h), a = e && e.ad.find(y => y.n === n);
    if (!a) { errs.push(L.f + ': ' + x.w + ' → ' + h + ' ' + n + ' no existe'); return; }
    if (!txt || txt.length > 120 || !/[.!?…][»”")]?$/.test(txt)) errs.push(L.f + ': ' + x.w + ' → pista vacía, larga o sin punto: «' + txt + '»');
    if (badaErroa(txt, x.w)) errs.push(L.f + ': ' + x.w + ' → la pista lleva la palabra o su raíz: «' + txt + '»');
    out.push({ w: x.w, c: x.c, h, n, tag: a.tag, def: a.def, lag: txt, es: es0 || '' });
    // las claves de todas las acepciones (la elegida primero, por su homógrafo), con la palabra entre ⟦ ⟧
    const fs0 = formakGk(x.w, x.c), ents = (by[x.w] || []).slice().sort((p, q) => (p.h === h ? -1 : q.h === h ? 1 : 0));
    const gk = { a: [] }, mz = ents.length ? maiztasuna(ents.find(y => y.h === h) || ents[0]) : null;
    if (mz) gk.m = mz;
    ents.forEach(y => adieraGuztiak(y).forEach(ad => gk.a.push([y.h, ad.n, ad.tag, markatu(ad.def, x.w, fs0), ad.oh.map(o => markatu(o, x.w, fs0))])));
    const bf = x.c === 'ad' && ents.length ? buruFormak(ents.find(y => y.h === h) || ents[0]) : null;
    if (bf) gk.b = [markatuBuru(bf.f, x.w), bf.aux];
    const leak = gk.a.some(r => badaErroa(ageri(r[3]) + ' ' + ageri(r[4].join(' ')), x.w)) || (gk.b && new RegExp('(^|[^a-zñ])' + x.w + '($|[^a-zñ])', 'i').test(ageri(gk.b[0])));
    if (leak) errs.push('claves: ' + x.w + ' → la palabra queda a la vista');
    if (!gk.a.some(r => r[0] === h && r[1] === n)) errs.push('claves: ' + x.w + ' → falta la acepción elegida ' + h + ' ' + n);
    gakoak[x.c + '|' + x.w] = gk;
  });
  const extra = Object.keys(lag).filter(k => !H.some(x => x.c + '|' + x.w === k));
  if (extra.length) errs.push('pistas de palabras que no están en la rueda: ' + extra.join(', '));
  if (errs.length) { console.log(errs.length + ' problemas:\n  ' + errs.join('\n  ')); process.exit(1); }
  fs.writeFileSync(OUT, JSON.stringify({
    iturria: 'Egungo Euskararen Hiztegia (EEH) · Ibon Sarasola, UPV/EHU · https://www.ehu.eus/eeh/ · CC BY 4.0 · volcado 2024-01-26',
    oharra: 'def = definición literal del EEH (acepción h/n, sin las notas de uso). lag = pista fácil A1–A2 escrita por Claude a partir de ella (⚠ Claude). 8.º campo opcional: texto que debe llevar la frase indexada (palabras con dos sentidos).',
    kanpoan,
    hitzak: out.map(o => [o.w, o.c, o.h, o.n, o.tag, o.def, o.lag].concat(o.es ? [o.es] : [])),
    gakoakOharra: 'gakoak["c|w"] = claves de la entrada entera para la pista «Análisis»: a = [homógrafo, acepción, etiqueta, definición, notas de uso] de todas las acepciones (la elegida es h/n de hitzak); m = [agerraldi, liburu, artikulu, agerraldi ETC]; b = [formas de la cabecera, auxiliar]. La palabra y su familia van entre ⟦ ⟧.'
  }, null, 0).replace(/\],\[/g, '],\n[').replace(/\}$/, ',"gakoak":{\n' + Object.keys(gakoak).map(k => JSON.stringify(k) + ':' + JSON.stringify(gakoak[k])).join(',\n') + '}}'));
  const nAd = Object.values(gakoak).reduce((s, g) => s + g.a.length, 0);
  console.log('escrito ' + path.relative(ROOT, OUT) + ': ' + out.length + ' palabras · fuera a mano: ' + kanpoan.length + ' · claves: ' + nAd + ' acepciones, ' +
    Object.values(gakoak).filter(g => g.m).length + ' con frecuencia, ' + Object.values(gakoak).filter(g => g.b).length + ' verbos con cabecera');
}

// node tools/jokoa/eeh.mjs ikusi "" hitza1,hitza2 → todas las acepciones, enteras (para dudas)
if (MODE === 'ikusi') {
  (process.argv[4] || '').split(',').filter(Boolean).forEach(w => {
    (by[lc(w)] || []).forEach(e => adierak(e).forEach(a => console.log(e.h + ' ' + a.n + ' (' + a.tag + ') ' + a.def)));
  });
}

// node tools/jokoa/eeh.mjs gordin "" hitza → las filas del EEH tal cual (principal y acepciones), para depurar el análisis
// node tools/jokoa/eeh.mjs hautuak → palabra, homógrafo y acepción ★ de cada una (para comparar tras tocar el análisis)
if (MODE === 'hautuak') H.forEach(x => console.log(x.c + '|' + x.w + ' ' + x.h + ' ' + x.n + ' ' + (x.all.find(e => e.h === x.h).ad.find(a => a.n === x.n) || {}).tag));

if (MODE === 'gordin') {
  (process.argv[4] || '').split(',').filter(Boolean).forEach(w => {
    (by[lc(w)] || []).forEach(e => [e].concat(e.subs || []).forEach(r => console.log(r.id + ' ' + r.h + ' | ' + String(r.b).slice(0, 400))));
  });
}
