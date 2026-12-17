// ══════════════════════════════════════════════════════════════════════
// Jokoa · Azalpenak: lo que comparten tools/jokoa/eeh.mjs (qué palabras van
// en la rueda) y tools/jokoa/eraiki.mjs (qué frase sale debajo).
//   · erroa / badaErroa: la raíz que no puede salir en la pista fácil y que
//     se tapa en la definición del EEH;
//   · formak: las formas de una palabra (tabla del banco, Hiztegia · Bakarka
//     y terminaciones regulares) para buscarla en las frases como palabra
//     entera: «olibak» es oliba, pero «landare» no es landa;
//   · esaldia: la mejor frase del banco donde sale.
// ══════════════════════════════════════════════════════════════════════
const lc = s => String(s == null ? '' : s).toLowerCase();

export function erroa(w){ w = lc(w); return w.length <= 3 ? w : w.slice(0, Math.max(4, w.length - 2)); }
// ¿lleva el texto la palabra o una de su familia? (palabras cortas: solo la palabra con una terminación)
export function badaErroa(txt, w){
  const r = erroa(w), short = lc(w).length <= 3;
  return lc(txt).split(/[^a-zñü]+/).some(t => t && t.startsWith(r) && (!short || /^(|a|ak|an|ra|ko|tik|rekin|ren|ri|k|rik|z)$/.test(t.slice(r.length))));
}

// terminaciones regulares de un nombre o adjetivo (con vocal y con consonante; la -r se dobla)
const SUF_IZ = ['a', 'ak', 'ari', 'aren', 'arekin', 'arentzat', 'az', 'an', 'ra', 'rantz', 'raino', 'tik', 'ko', 'rako', 'rik', 'ek', 'ei', 'en', 'ekin', 'entzat',
  'ez', 'etan', 'etara', 'etatik', 'etako', 'etarako', 'k', 'ri', 'ren', 'rekin', 'rentzat', 'n', 'z', 'tan', 'tara', 'tatik', 'tako', 'era', 'ean', 'eko', 'etik',
  'erako', 'arengan', 'arengana', 'arengandik', 'engan', 'rengan', 'agatik', 'engatik', 'arena', 'ena', 'ok', 'tzat', 'zko', 'zkoa', 'ago', 'agoa', 'agoak', 'egia', 'enak'];
const SUF_AD = ['ta', 'tako', 'takoa', 'takoak', 'rik', 'z', 'a', 'ak', 'ko', 'tzeko', 'tzen', 'tzea', 'tzera', 'tzeari', 'tuta', 'ten', 'teko', 'tea', 'tera', 'ri', 'tzerik'];
const SUF_BESTE = ['ko', 'koa', 'koak', 'tik', 'ra', 'n', 'a', 'ak', 'k', 'z', 'rik', 'go', 'ago', 'en', 'an'];

function hzForms(e, out){
  if (!e || !e.forms) return;
  (function walk(o){ if (typeof o === 'string'){ if (/^[a-zñü]+$/i.test(o)) out.add(lc(o)); return; } if (o && typeof o === 'object') Object.values(o).forEach(walk); })(e.forms);
}
// ctx = { FT, GK, VT, hz } (las tablas de armairua-jokoa-data.js y bakarka-hiztegia.json)
export function formakSortu(ctx){
  const FTby = {}, VTby = {}, HZby = {};
  (ctx.FT || []).forEach(t => { (FTby[lc(t[0])] = FTby[lc(t[0])] || []).push(t); });
  (ctx.VT || []).forEach(v => { VTby[lc(v[0])] = v.slice(1).map(lc); });
  ((ctx.hz && ctx.hz.entries) || []).forEach(e => { (HZby[lc(e.eu)] = HZby[lc(e.eu)] || []).push(e); });
  function dec(lem, s){ if (s === 0 || s == null) return null; s = String(s).replace(/^!/, ''); const m = /^(\d+)~([\s\S]*)$/.exec(s); return m ? lem.slice(0, lem.length - (+m[1])) + m[2] : lem + s; }
  return function formak(w, c){
    w = lc(w); const out = new Set([w]);
    const r = /r$/.test(w) ? [w, w + 'r'] : [w];
    if (c === 'ad'){
      const v = VTby[w] || [];
      v.forEach(f => out.add(f));
      SUF_AD.forEach(s => out.add(w + s));
      (HZby[w] || []).filter(e => e.cat === 'ad').forEach(e => hzForms(e, out));
      return out;
    }
    if (c === 'iz' || c === 'izl' || c === 'lek' || c === 'zenb'){
      (FTby[w] || []).forEach(t => (t[6] || []).forEach(s => { const f = dec(t[0], s); if (f && !/[\s-]/.test(f)) out.add(lc(f)); }));
      (HZby[w] || []).filter(e => e.cat !== 'ad').forEach(e => hzForms(e, out));
      r.forEach(b => SUF_IZ.forEach(s => out.add(b + s)));
      if (/a$/.test(w)) SUF_IZ.forEach(s => { if (/^a/.test(s)) out.add(w.slice(0, -1) + s); });
      return out;
    }
    r.forEach(b => SUF_BESTE.forEach(s => out.add(b + s)));
    return out;
  };
}

// las frases troceadas en palabras, y un índice palabra → frases
export function indizea(S){
  const ix = new Map();
  S.forEach((s, si) => {
    const toks = lc(s[0]).split(/[^a-zñü]+/).filter(Boolean);
    new Set(toks).forEach(t => { if (!ix.has(t)) ix.set(t, []); ix.get(t).push(si); });
  });
  return ix;
}
// la mejor frase: con análisis por piezas, con castellano, con la palabra tal cual y de 4 a 12 palabras.
// c = tipo de la palabra: si la frase está troceada y la pieza de la forma dice otra cosa (bota verbo / bota sustantivo),
// la frase baja; need = texto que la frase tiene que llevar (palabras con dos sentidos: «Gozoa ala mina»);
// gehi(si) = puntos de más para una frase (Hitz bikiak: la que no lleva la traducción de la palabra baja).
export function esaldia(D, ix, forms, w, c, need, gehi){
  let best = null, bs = 1e9;
  const nd = need ? lc(need) : '';
  forms.forEach(f => (ix.get(f) || []).forEach(si => {
    const s = D.S[si], n = String(s[0]).split(/\s+/).length, a = D.A[si];
    if (nd && lc(s[0]).indexOf(nd) < 0) return;
    let mota = 0;
    if (a && c){
      const p = a.find(p => lc(p[0]).split(/[^a-zñü]+/).indexOf(f) >= 0);
      if (p){
        const verb = p[1] === 'aditza';
        if (c === 'ad' ? !verb && p[1] !== 'aux' : (c === 'iz' || c === 'izl' || c === 'lek' || c === 'zenb') && verb) mota = 30;
        else if (p[2] && lc(p[2]) === lc(w)) mota = -3;
      }
    }
    const sc = (a ? 0 : 40) + (s[1] ? 0 : 60) + (f === lc(w) ? 0 : 5) + mota + (n < 4 ? (4 - n) * 3 : n > 12 ? (n - 12) * 2 : 0) + (gehi ? gehi(si) : 0) + si / 1e5;
    if (sc < bs){ bs = sc; best = { si, f }; }
  }));
  return best;
}
