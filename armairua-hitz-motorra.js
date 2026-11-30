/* ══════════════════════════════════════════════════════════════════════
   Armairua · Hitz-motorra — lógica (sin DOM)
   ----------------------------------------------------------------------
   Une las tres listas de vocabulario en un solo universo de palabras:
     · Hiztegia · Bakarka (bakarka-hiztegia.json): categoría, subcategorías,
       auxiliar y formas generadas (casos, tiempos, grados);
     · Hitzen kutxa A1 (armairua-a1-data.js) y A2 · Ostalaritza
       (armairua-a2-ostalaritza-data.js): las palabras que no están en el
       Hiztegia entran con la categoría deducida de su tema (catInf) y sin
       formas — no se inventan declinaciones.
   Y monta tres cosas encima: grupos por faceta (taldekatu), el plan de
   N días de A1 a B1 (plana) y el repaso espaciado (markatu / errepasoak).

   Expone el global var HITZ_MOTORRA.
   ══════════════════════════════════════════════════════════════════════ */
var HITZ_MOTORRA = (function(){
  var EGUNA = 86400000;
  var KATS = ['ad', 'iz', 'izl', 'adb', 'izord', 'det', 'jun', 'post', 'zenb', 'esk', 'lek', 'atz'];
  var KAT_ES = { ad:'Verbos', iz:'Sustantivos', izl:'Adjetivos', adb:'Adverbios', izord:'Pronombres e interrogativos', det:'Determinantes', jun:'Conjunciones y partículas', post:'Posposiciones', zenb:'Números', esk:'Expresiones', lek:'Lugares', atz:'Sufijos' };
  var KAT_EU = { ad:'Aditzak', iz:'Izenak', izl:'Adjektiboak', adb:'Adberbioak', izord:'Izenordainak', det:'Determinatzaileak', jun:'Juntagailuak', post:'Postposizioak', zenb:'Zenbakiak', esk:'Esamoldeak', lek:'Leku-izenak', atz:'Atzizkiak' };
  var ETAPAK = ['A1', 'A2', 'B1'];
  var TARTEAK = [1, 3, 7, 16, 35];            // días hasta el repaso siguiente

  var AUX = {
    nor:  { eu:'NOR', es:'Intransitivos', d:'auxiliar izan · etorri naiz' },
    nork: { eu:'NOR-NORK', es:'Transitivos', d:'auxiliar *edun · ikusi dut' },
    nori: { eu:'NOR-NORI', es:'Con dativo', d:'zait · gustatu zait' },
    dio:  { eu:'NOR-NORI-NORK', es:'Ditransitivos', d:'diot · eman diot' },
    bi:   { eu:'NOR / NOR-NORK', es:'Con los dos auxiliares', d:'según el sentido · hasi naiz / hasi dut' },
    ez:   { eu:'—', es:'Sin auxiliar en los datos', d:'palabras de las listas A1 y A2 que no están en el Hiztegia' }
  };
  var MOTA = { VG2:'Sintéticos (nago, dakit…)', VG3:'Compuestos (lo egin, bizi izan…)', VG4:'Dativo inesperado', VG5:'Doble auxiliar', _:'Perifrásticos simples' };
  var EZAUG = { NG1:'Animados (declinan con -GAN-)', NG2:'No contables', NG3:'Solo plural', NG4:'Derivados', _:'Sin rasgo especial' };

  function norm(s){ return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim(); }
  function garbi(t){ return String(t || '').replace(/^⚠\s*/, '').replace(/^\d+(\.\d+)?\s+/, '').trim(); }

  /* categoría por el tema de la lista A1 / A2 (solo para palabras sin Hiztegia) */
  function katTema(tema, eu){
    var t = norm(garbi(tema)), anitz = /\s/.test(eu);
    if (/aditz/.test(t)) return anitz ? 'esk' : 'ad';
    if (/izenondo|adjektibo|koloreak/.test(t)) return anitz ? 'esk' : 'izl';
    if (/postposizio|kokapena/.test(t)) return 'post';
    if (/galdetzaile|lokailu/.test(t)) return anitz ? 'esk' : 'jun';
    if (/zenbaki/.test(t)) return 'zenb';
    if (/esapide|esaldi|agurr|erantzun/.test(t)) return 'esk';
    if (/denbora/.test(t) && !/eguraldia/.test(t)) return anitz ? 'esk' : 'adb';
    return anitz ? 'esk' : 'iz';
  }

  function auxTaldea(e){
    var a = e.aux || [];
    if (!a.length) return 'ez';
    if (a.indexOf('dio') >= 0) return 'dio';
    if (a.indexOf('nor') >= 0 && a.indexOf('nork') >= 0) return 'bi';
    if (a.indexOf('nori') >= 0) return 'nori';
    return a[0] === 'nor' ? 'nor' : 'nork';
  }

  /* universo de palabras: una por categoría + forma (los homógrafos de distinta categoría, separados) */
  function eraiki(hz, a1, a2){
    var W = [], by = {}, labels = {};
    (hz.meta.taxonomy.blocks || []).forEach(function(b){ Object.keys(b.labels || {}).forEach(function(s){ labels[s] = b.labels[s]; }); });
    var setA1 = {}, setA2 = {}, temaA1 = {}, temaA2 = {}, esA1 = {}, esA2 = {}, ordA1 = {};
    (a1 && a1.w || []).forEach(function(w){ var k = norm(w.eu); setA1[k] = 1; if (!temaA1[k]) { temaA1[k] = a1.t[w.t]; esA1[k] = w.es; ordA1[k] = w.t; } });
    (a2 && a2.units || []).forEach(function(u){ (u.hz || []).forEach(function(g){ (g[2] || []).forEach(function(x){ var k = norm(x[0]); setA2[k] = 1; if (!temaA2[k]) { temaA2[k] = g[0]; esA2[k] = x[1]; } }); }); });

    function add(w){ var key = w.cat + ':' + norm(w.eu); if (by[key]) return by[key]; w.k = key; by[key] = w; W.push(w); return w; }
    var enHz = {};
    hz.entries.forEach(function(e){
      var n = norm(e.eu); enHz[n] = 1;
      var it = (e.src || []).map(function(s){ return s === 'B1' ? 'Bk1' : s === 'B3' ? 'Bk3' : s; });
      if (setA1[n]) it.unshift('A1'); if (setA2[n]) it.push('A2');
      var tema = e.field ? hz.meta.fields[e.field] : ((e.tax || []).filter(function(t){ return labels[t] && t.indexOf('VG') !== 0; }).map(function(t){ return labels[t]; })[0] || KAT_ES[e.cat]);
      add({ eu:e.eu, es:e.es, cat:e.cat, catInf:false, it:it, tema:tema, e:e, id:e.id, a1t:setA1[n] ? ordA1[n] : null, a1tema:setA1[n] ? temaA1[n] : null });
    });
    function fromList(set, temak, ess, iturria){
      Object.keys(set).forEach(function(n){
        if (enHz[n]) return;
        var prev = by[katTema(temak[n], n) + ':' + n];
        if (prev) { if (prev.it.indexOf(iturria) < 0) prev.it.push(iturria); return; }
        var orig = n; // conserva la forma de la lista
        add({ eu:orig, es:ess[n] || '', cat:katTema(temak[n], n), catInf:true, it:[iturria].concat(iturria === 'A1' && setA2[n] ? ['A2'] : []), tema:garbi(temak[n]), e:null, a1t:iturria === 'A1' ? ordA1[n] : null, a1tema:iturria === 'A1' ? temaA1[n] : null });
      });
    }
    fromList(setA1, temaA1, esA1, 'A1');
    fromList(setA2, temaA2, esA2, 'A2');
    W.forEach(function(w){ w.etapa = w.it.indexOf('A1') >= 0 ? 'A1' : (w.it.indexOf('A2') >= 0 || w.it.indexOf('Bk1') >= 0) ? 'A2' : 'B1'; });
    return { W:W, by:by, labels:labels, fields:hz.meta.fields, places:hz.meta.places };
  }

  /* facetas de agrupación por categoría: [id, etiqueta] */
  function fazetak(cat){
    if (cat === 'ad') return [['aux', 'Auxiliar · transitivo o no'], ['mota', 'Tipo de verbo'], ['eremua', 'Campo semántico'], ['etapa', 'Nivel']];
    if (cat === 'iz') return [['field', 'Campo temático'], ['ezaug', 'Rasgo'], ['etapa', 'Nivel']];
    if (cat === 'lek') return [['type', 'Tipo de lugar'], ['etapa', 'Nivel']];
    if (cat === 'izl' || cat === 'zenb' || cat === 'esk') return [['etapa', 'Nivel'], ['tema', 'Tema de origen']];
    return [['tax', 'Subcategoría'], ['etapa', 'Nivel']];
  }

  /* grupos de una faceta: [{id, eu, es, d, words}] ordenados; una palabra puede caer en varios (subcategorías múltiples) */
  function taldekatu(U, words, faz){
    var g = {}, ord = [];
    function put(id, meta, w){ if (!g[id]) { g[id] = { id:id, eu:meta.eu || '', es:meta.es || id, d:meta.d || '', words:[] }; ord.push(id); } g[id].words.push(w); }
    words.forEach(function(w){
      var e = w.e, tax = e ? e.tax || [] : [];
      if (faz === 'aux') { var a = e ? auxTaldea(e) : 'ez'; put(a, AUX[a], w); }
      else if (faz === 'mota') { var m = tax.filter(function(t){ return MOTA[t]; }); (m.length ? m : ['_']).forEach(function(t){ put(t, { es:MOTA[t], eu:t === '_' ? '' : t }, w); }); }
      else if (faz === 'eremua' || faz === 'tax') { var v = tax.filter(function(t){ return /^(V|AV|D|P|K)\d+$/.test(t); }); (v.length ? v : ['_']).forEach(function(t){ put(t, { eu:t === '_' ? '' : t, es:t === '_' ? (w.catInf ? 'Sin subcategoría (listas A1/A2)' : 'Sin subcategoría') : U.labels[t] }, w); }); }
      else if (faz === 'field') { var f = e && e.field; put(f || '_', { eu:f || '', es:f ? U.fields[f] : (w.catInf ? 'Tema de la lista: ' + w.tema : 'Sin campo') }, w); }
      else if (faz === 'ezaug') { var z = tax.filter(function(t){ return EZAUG[t]; }); (z.length ? z : ['_']).forEach(function(t){ put(t, { eu:t === '_' ? '' : t, es:EZAUG[t] }, w); }); }
      else if (faz === 'type') { var ty = e && e.type; put(ty || '_', { es:ty ? (U.places[ty] || ty) : 'Sin tipo' }, w); }
      else if (faz === 'tema') put(w.tema || '_', { es:w.tema || 'Sin tema' }, w);
      else put(w.etapa, { eu:w.etapa, es:{ A1:'Nivel A1 · lista del curso', A2:'Nivel A2 · Bakarka 1 y Ostalaritza', B1:'Nivel B1 · Bakarka 3' }[w.etapa] }, w);
    });
    var KEYORD = { aux:['nor', 'nork', 'nori', 'dio', 'bi', 'ez'], etapa:ETAPAK };
    var out = ord.map(function(id){ return g[id]; });
    out.forEach(function(x){ x.words.sort(function(a, b){ return a.eu.localeCompare(b.eu, 'eu'); }); });
    out.sort(function(a, b){
      if (a.id === '_') return 1; if (b.id === '_') return -1;
      var ko = KEYORD[faz]; if (ko) return ko.indexOf(a.id) - ko.indexOf(b.id);
      if (/^(V|AV|D|P|K|VG|NG)\d/.test(a.id) && /^(V|AV|D|P|K|VG|NG)\d/.test(b.id)) return a.id.localeCompare(b.id, 'en', { numeric:true });
      return b.words.length - a.words.length;
    });
    return out;
  }

  /* fechas locales como 'AAAA-MM-DD' */
  function ymd(d){ var x = new Date(d); return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); }
  function fromYmd(s){ var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); }

  /* plan de N días: las etapas en orden, días repartidos según su tamaño; dentro, por tema y categoría */
  function plana(W, o){
    o = o || {};
    var egunak = Math.max(3, Math.min(365, +o.egunak || 30)), kanpo = o.kanpo || [];
    var hasi = fromYmd(o.hasi || ymd(Date.now()));
    var sel = W.filter(function(w){ return kanpo.indexOf(w.cat) < 0; });
    var per = ETAPAK.map(function(et){
      // A1: en el orden de temas del curso (agurrak, familia, gorputza…); A2 y B1: por categoría y, dentro, por campo
      return sel.filter(function(w){ return w.etapa === et; }).sort(function(a, b){
        if (et === 'A1') return (a.a1t - b.a1t) || KATS.indexOf(a.cat) - KATS.indexOf(b.cat) || a.eu.localeCompare(b.eu, 'eu');
        return KATS.indexOf(a.cat) - KATS.indexOf(b.cat) || (a.tema || '').localeCompare(b.tema || '', 'es') || a.eu.localeCompare(b.eu, 'eu');
      });
    });
    // reparto de días por el mayor resto; cada etapa con palabras tiene al menos un día
    var tot = sel.length || 1, raw = per.map(function(l){ return l.length / tot * egunak; });
    var days = raw.map(function(r, j){ return per[j].length ? Math.max(1, Math.floor(r)) : 0; });
    var rest = function(){ return egunak - days.reduce(function(s, x){ return s + x; }, 0); };
    var byRem = [0, 1, 2].filter(function(j){ return per[j].length; }).sort(function(a, b){ return (raw[b] - Math.floor(raw[b])) - (raw[a] - Math.floor(raw[a])); });
    for (var r = 0; rest() > 0 && byRem.length; r++) days[byRem[r % byRem.length]]++;
    while (rest() < 0) { var big = days.indexOf(Math.max.apply(null, days)); if (days[big] <= 1) break; days[big]--; }
    var out = [], n = 0, metak = {}, acc = 0;
    per.forEach(function(l, j){
      var d = days[j]; if (!d) return;
      for (var x = 0; x < d; x++) {
        var a = Math.round(l.length * x / d), b = Math.round(l.length * (x + 1) / d), ws = l.slice(a, b);
        var cnt = {}; ws.forEach(function(w){ var t = j === 0 && w.a1tema ? w.a1tema : (w.cat === 'iz' || w.catInf ? w.tema : KAT_ES[w.cat] + (w.tema && w.tema !== KAT_ES[w.cat] ? ' · ' + w.tema : '')); cnt[t] = (cnt[t] || 0) + 1; });
        var temak = Object.keys(cnt).sort(function(p, q){ return cnt[q] - cnt[p]; }).slice(0, 3);
        out.push({ n:++n, data:ymd(hasi + (n - 1) * EGUNA), ts:hasi + (n - 1) * EGUNA, etapa:ETAPAK[j], hitzak:ws.map(function(w){ return w.k; }), temak:temak });
      }
      acc += l.length; metak[ETAPAK[j]] = { eguna:n, kop:acc };
    });
    return { egunak:out, metak:metak, guztira:sel.length, eguneko:Math.round(sel.length / egunak) };
  }

  /* repaso espaciado. ikasi: { k: { t: primera vez, n: aciertos seguidos, d: próximo repaso } } */
  function markatu(ikasi, k, ok, now){
    now = now == null ? Date.now() : now;
    var s = ikasi[k] || { t:now, n:0 };
    if (ok) { s.n = (s.n || 0) + 1; s.d = now + TARTEAK[Math.min(s.n - 1, TARTEAK.length - 1)] * EGUNA; }
    else { s.n = 0; s.d = now + EGUNA; }
    if (s.t == null) s.t = now;
    ikasi[k] = s; return s;
  }
  function errepasoak(ikasi, now){
    now = now == null ? Date.now() : now;
    var fin = fromYmd(ymd(now)) + EGUNA;   // todo lo que vence hoy
    return Object.keys(ikasi).filter(function(k){ return ikasi[k] && ikasi[k].d && ikasi[k].d < fin; }).sort(function(a, b){ return ikasi[a].d - ikasi[b].d; });
  }
  function xp(ikasi){ var s = 0; Object.keys(ikasi).forEach(function(k){ var v = ikasi[k]; if (v && v.n > 0) s += 10 + 5 * (v.n - 1); }); return s; }

  return { KATS:KATS, KAT_ES:KAT_ES, KAT_EU:KAT_EU, ETAPAK:ETAPAK, TARTEAK:TARTEAK, AUX:AUX, MOTA:MOTA, EZAUG:EZAUG,
    norm:norm, katTema:katTema, auxTaldea:auxTaldea, eraiki:eraiki, fazetak:fazetak, taldekatu:taldekatu,
    ymd:ymd, fromYmd:fromYmd, plana:plana, markatu:markatu, errepasoak:errepasoak, xp:xp };
})();
