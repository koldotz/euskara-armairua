// ══════════════════════════════════════════════════════════════════════
// Egungo Euskararen Hiztegia (EEH): leer el volcado y sacar las acepciones
// ----------------------------------------------------------------------
// EEH: Ibon Sarasola, UPV/EHU, https://www.ehu.eus/eeh/ · CC BY 4.0.
// Lo comparten tools/jokoa/eeh.mjs (la rueda Azalpenak) y
// tools/jokoa/sinonimoak.mjs (los juegos de sinónimos y antónimos).
// El volcado (EEH.sql.zip) se lee como texto: no se ejecuta el SQL.
// ══════════════════════════════════════════════════════════════════════
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

export const ZIP_DEFAULT = path.join(os.homedir(), '.armairua-corpus/eeh/EEH.sql.zip');
const lc = s => String(s == null ? '' : s).toLowerCase();

// ── el volcado SQL → filas
export function readSql(f){
  if (/\.zip$/i.test(f)) return execFileSync('unzip', ['-p', f], { maxBuffer: 512 * 1024 * 1024 }).toString('utf8');
  return fs.readFileSync(f, 'utf8');
}
export function parseRows(src){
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
export const TAG1 = '(?:iz|ad|izond|adlag|adb|interj|lok|izord|izlag|det|zenbtz|postpos|post|lot|juntag|junt|ord|erak|part|gald|aurriz|atziz|elem|onom|adizt|partik|ipar|hegoal|zah|irud|hed|adkor)';
export const AUX = '(?:da|du|dio|zaio)(?:\\s*[-/]\\s*(?:da|du|dio|zaio))*';
export const TAGS = new RegExp('^(?:' + AUX + '\\s+)?' + TAG1 + '(?:\\s*\\/\\s*' + TAG1 + ')*\\.?(?=[\\s,;:]|$)');
export const TAGANY = new RegExp('(?:^|[\\s(])((?:(?:da|du|dio|zaio)\\s+)?' + TAG1 + '(?:\\s*\\/\\s*' + TAG1 + ')*)(?=[\\s,;:(]|$)');
const ENT = { deg:'°', ntilde:'ñ', Ntilde:'Ñ', aacute:'á', eacute:'é', iacute:'í', oacute:'ó', uacute:'ú', uuml:'ü', amp:'&', quot:'"', lt:'<', gt:'>', nbsp:' ', laquo:'«', raquo:'»', ccedil:'ç', egrave:'è', agrave:'à', ndash:'–', mdash:'—', hellip:'…', rsquo:'’', lsquo:'‘', ldquo:'“', rdquo:'”' };
export function strip(s){
  return String(s)
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n] != null ? ENT[n] : m).replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n))
    .replace(/_oharra\d?_[\s\S]*?_\/oharra\d?_/g, ' ')
    .replace(/_\/?[a-z0-9]+_/gi, ' ')
    .replace(/\s+([,.;:)])/g, '$1').replace(/\(\s+/g, '(')
    .replace(/\s+/g, ' ').trim();
}
export const HEAD = /^\s*_b_[\s\S]*?_\/b_(?:_sup_[^_]*_\/sup_)?/;
export function adierak(e){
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

// ── las entradas principales por palabra, cada una con sus filas de acepción (subs)
export const CAT_TAG = { iz: /\biz\b/, lek: /\biz\b/, ad: /\bad\b/, izl: /izond|izlag|\bord\b/, adb: /adlag|adb/, zenb: /zenbtz|det|izond|iz\b/, izord: /izord/, det: /det|zenbtz|izord/, jun: /lot|junt|adlag/, post: /post|adlag/, esk: /interj|lok/ };
export function sarrerak(rows){
  const by = {}, sub = {};
  rows.forEach(e => { if (!e.nag && !e.ik && !e.azpi) (sub[e.nid] = sub[e.nid] || []).push(e); });
  rows.forEach(e => { if (e.nag && !e.ik && !e.azpi){ e.subs = (sub[e.nid] || []).sort((a, b) => a.id - b.id); (by[lc(e.s)] = by[lc(e.s)] || []).push(e); } });
  return by;
}
