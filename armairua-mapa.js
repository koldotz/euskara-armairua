/* ══ Armairua · Nire mapa — lo que ya sabes, concepto a concepto ═══════════════
   Junta en una sola vista lo que ya guardan las herramientas (no guarda nada propio):
     · Jokoa · orokorra («euskara-jokoa-orokorra»): casos, tiempos, marcos del
       auxiliar, personas, lokuzioak, la frase, la hora, sinónimos y campos de
       palabras, con su misma regla de «dominado» (5 respuestas y 80 % en las últimas);
     · Lan-mahaia («euskara-lanmahaia-eginak»): huecos acertados por tema de Geruzak
       y por situación de Mintzamena;
     · los pesos de los fallos («euskara-pisuak»): casos y temas que se resisten
       (Sarea mintzatzen, Lan-mahaia y Jokoa suben y bajan la misma cuenta);
     · el plan de 28 días («euskara-28-v1»): teoría hecha (visto) y ejercicios del día;
     · Hitzen kutxa («hitzen-kutxa-v1»): las palabras de cada tema del A1;
     · Mintzamena («mintzamena-a1-v1»): las situaciones trabajadas.
   Cinco estados: hasi (sin empezar), ikusi (visto), lantzen (practicando),
   finkatu (asentado) y zail (se resiste). Las reglas son ⚠ Claude.
   Uso: MAPA.kalkulatu({ jokoa, pisuak, lanmahaia, plana, hiztegia, mintzamena })
   — cada fuente puede faltar; la página (mapa.html) las reúne y las pinta.
   ════════════════════════════════════════════════════════════════════════ */
(function(root){
  'use strict';
  if (root.MAPA) return;

  var EGOERAK = [
    { id:'finkatu', eu:'Finkatua', es:'asentado' },
    { id:'lantzen', eu:'Lantzen', es:'practicando' },
    { id:'ikusi', eu:'Ikusia', es:'visto' },
    { id:'zail', eu:'Zaila', es:'se resiste' },
    { id:'hasi', eu:'Hasi gabe', es:'sin empezar' }
  ];
  var MASTER_N = 5, MASTER_R = 0.8;

  /* temas de Geruzak (§): los mismos números que Lan-mahaia y los pesos */
  var GERUZAK = [
    [1, 'Cinco cosas que cambian todo'], [2, 'Sonidos y letras'], [3, 'El sintagma nominal'], [4, 'Hau, hori, hura'],
    [5, 'La declinación: el mapa'], [6, 'Los casos, uno a uno'], [7, 'Animados y nombres propios'], [8, 'Los interrogativos'],
    [9, 'IZAN · el verbo NOR'], [10, 'UKAN · el verbo NOR-NORK'], [11, 'El aspecto: -tu, -t(z)en, -ko'], [12, 'Verbos sintéticos'],
    [13, 'Cuando entra un tercero'], [14, 'Nahi, behar, ahal y ari izan'], [15, 'La negación y el partitivo'], [16, 'Adjetivos y posposiciones'],
    [17, 'Números, hora y calendario'], [18, 'El foco: dónde va cada cosa'], [19, 'La subordinación'], [20, 'Tablas maestras']
  ];

  function pct(a, b){ return b ? Math.round(100 * a / b) : 0; }
  function num(n){ return String(Math.round(n * 10) / 10).replace('.', ','); }
  function ev(){ return { n:0, ok:0, seen:false, work:0, fail:0, cov:null, hard:0, iturriak:[] }; }

  /* el estado de un concepto a partir de sus pruebas */
  function egoera(f){
    var r = f.n ? f.ok / f.n : 0;
    if (f.fail >= 2 || (f.n >= 4 && r < 0.5)) return 'zail';
    if (f.cov && f.cov.seen && f.hard >= 3 && f.hard >= 0.25 * f.cov.seen) return 'zail';
    if (f.cov && f.cov.tot && f.cov.ikasi / f.cov.tot >= MASTER_R) return 'finkatu';
    if (f.n >= MASTER_N && r >= MASTER_R && f.fail < 1) return 'finkatu';
    if (f.n > 0 || f.work > 0 || f.fail > 0 || (f.cov && f.cov.seen > 0)) return 'lantzen';
    if (f.seen) return 'ikusi';
    return 'hasi';
  }

  function kontzeptua(id, eu, es, f, lotura){
    var r = f.n ? f.ok / f.n : null;
    var lab = f.cov && f.cov.tot ? f.cov.ikasi + ' / ' + f.cov.tot : (f.n ? pct(f.ok, f.n) + ' %' : (f.work ? '✓' : ''));
    return { id:id, eu:eu, es:es || '', egoera:egoera(f), r:r, n:f.n, lab:lab, iturriak:f.iturriak, lotura:lotura || null };
  }

  /* ── fuentes ── */

  /* Jokoa: una fila de su lista de preparación (n respuestas, r en las últimas) */
  function jokoaRow(f, row){
    if (!row || !row.n) return;
    f.n += row.n; f.ok += row.r * row.n;   // sin redondear: la misma regla que Jokoa (r en las últimas respuestas)
    f.iturriak.push('Jokoa: ' + row.n + (row.n === 1 ? ' respuesta' : ' respuestas') + ', ' + pct(row.bai, row.azk) + ' % bien en las últimas ' + row.azk + (row.st === '✓' ? ' (dominado en su lista)' : ''));
  }
  function pisuaK(f, P, k){
    var w = P && P.k ? +P.k[k] || 0 : 0;
    if (w > 0){ f.fail += w; f.iturriak.push('Fallos que siguen pendientes (Sarea mintzatzen, Lan-mahaia, Jokoa): ' + num(w)); }
  }
  function pisuaG(f, P, g){
    var w = P && P.g ? +P.g[g] || 0 : 0;
    if (w > 0){ f.fail += w; f.iturriak.push('Fallos del tema que siguen pendientes: ' + num(w)); }
  }

  /* Lan-mahaia: lo hecho, agrupado por tema de Geruzak y por situación de Mintzamena */
  function lanmahaia(LM){
    var byG = {}, byMz = {};
    if (!LM || !LM.items || !LM.done) return { byG:byG, byMz:byMz };
    var idx = {}; LM.items.forEach(function(i){ idx[i.id] = i; });
    Object.keys(LM.done).forEach(function(id){
      var it = idx[id], d = LM.done[id]; if (!it || !d || typeof d !== 'object') return;
      var n = +d.n || 0, ok = +d.ok || 0; if (!n) return;
      (it.tp || []).forEach(function(g){ var b = byG[g] || (byG[g] = { x:0, n:0, ok:0 }); b.x++; b.n += n; b.ok += ok; });
      var m = /^mz:([a-z]\d+):/.exec(id);
      if (m){ var c = byMz[m[1]] || (byMz[m[1]] = { x:0, n:0, ok:0 }); c.x++; c.n += n; c.ok += ok; }
    });
    return { byG:byG, byMz:byMz };
  }
  function lmAdd(f, b){
    if (!b) return;
    f.n += b.n; f.ok += b.ok;
    f.iturriak.push('Lan-mahaia: ' + b.x + (b.x === 1 ? ' ejercicio' : ' ejercicios') + ', ' + b.ok + ' de ' + b.n + ' huecos bien');
  }

  /* el plan: teoría hecha = visto; ejercicio o prueba del día = trabajo en los temas de ese día */
  function plana(PL){
    var out = {};
    if (!PL || !PL.P || !PL.P.days) return out;
    var done = PL.done || {};
    PL.P.days.forEach(function(d, i){
      var gaiak = [];
      d.tasks.forEach(function(t){ var m = /geruzak\.html#s(\d+)/.exec(t.u || ''); if (m && gaiak.indexOf(+m[1]) < 0) gaiak.push(+m[1]); });
      d.tasks.forEach(function(t, j){
        if (!done[i + '-' + j]) return;
        var m = /geruzak\.html#s(\d+)/.exec(t.u || '');
        if (m && (t.k === 'teoria' || t.k === 'errepaso')){ var o = out[m[1]] || (out[m[1]] = { seen:[], work:[] }); if (o.seen.indexOf(d.n) < 0) o.seen.push(d.n); }
        if (t.k === 'ariketa' || t.k === 'proba') gaiak.forEach(function(g){ var o = out[g] || (out[g] = { seen:[], work:[] }); if (o.work.indexOf(d.n) < 0) o.work.push(d.n); });
      });
    });
    return out;
  }
  function egunak(a){ return (a.length === 1 ? 'día ' : 'días ') + a.join(', '); }

  /* Hitzen kutxa: palabras de cada tema (las repetidas comparten ficha, como en el A1) */
  function hiztegia(HZ){
    if (!HZ || !HZ.D || !HZ.D.w) return null;
    var W = HZ.D.w, st = HZ.st || {}, canon = {}, seen = {}, by = {};
    W.forEach(function(w){ var k = String(w.eu).toLowerCase().trim() + '|' + String(w.es).toLowerCase().trim(); if (seen[k] != null) canon[w.i] = seen[k]; else seen[k] = w.i; });
    W.forEach(function(w){
      var c = canon[w.i] != null ? canon[w.i] : w.i, r = st[c];
      var b = by[w.t] || (by[w.t] = { tot:0, seen:0, ikasi:0, hard:0 });
      b.tot++;
      if (r && typeof r === 'object'){ b.seen++; if ((+r.b || 1) >= 3) b.ikasi++; if ((+r.lp || 0) >= 2) b.hard++; }
    });
    return by;
  }

  /* ── el mapa ── */
  function kalkulatu(src){
    src = src || {};
    var Z = src.jokoa || null, P = src.pisuak || null;
    var LM = lanmahaia(src.lanmahaia), PL = plana(src.plana), HZ = hiztegia(src.hiztegia);
    var taldeak = [];

    /* 1 · los casos */
    if (Z && Z.kasuak){
      taldeak.push({ id:'kasuak', eu:'Kasuak', es:'los casos', azpi: Z.kasuak.map(function(fam){
        return { eu:fam.eu, kontzeptuak: fam.rows.map(function(row){
          var k = row.tag.slice(2), f = ev(); jokoaRow(f, row); pisuaK(f, P, k);
          return kontzeptua(row.tag, row.eu, row.es, f, 'kasuen-zuhaitza.html#' + k);
        }) };
      }) });
    }

    /* 2 · el verbo */
    if (Z && Z.aditza){
      taldeak.push({ id:'aditza', eu:'Aditza', es:'el verbo', azpi: Z.aditza.map(function(g){
        return { eu:g.eu, kontzeptuak: g.rows.map(function(row){
          var f = ev(); jokoaRow(f, row);
          return kontzeptua(row.tag, row.eu, row.es, f, 'jokoa.html#prestaketa');
        }) };
      }) });
    }

    /* 3 · los temas de Geruzak */
    taldeak.push({ id:'gramatika', eu:'Gramatika', es:'los temas de Geruzak', azpi:[{ eu:'§ Geruzak · la guía', kontzeptuak: GERUZAK.map(function(x){
      var g = x[0], f = ev(), p = PL[g];
      lmAdd(f, LM.byG[g]); pisuaG(f, P, g);
      if (p && p.seen.length){ f.seen = true; f.iturriak.push('Plan: teoría hecha (' + egunak(p.seen) + ')'); }
      if (p && p.work.length){ f.work += p.work.length; f.iturriak.push('Plan: ejercicios o prueba del tema hechos (' + egunak(p.work) + ')'); }
      return kontzeptua('g:' + g, '§' + g, x[1], f, 'geruzak.html#s' + g);
    }) }] });

    /* 4 · la frase y la hora */
    if (Z){
      var az = [];
      if (Z.esaldia && Z.esaldia.length) az.push({ eu:'Esaldia · la frase', kontzeptuak: Z.esaldia.map(function(row){ var f = ev(); jokoaRow(f, row); return kontzeptua(row.tag, row.eu, row.es, f, 'jokoa.html#prestaketa'); }) });
      if (Z.orduak && Z.orduak.length) az.push({ eu:'Orduak · la hora', kontzeptuak: Z.orduak.map(function(row){ var f = ev(); jokoaRow(f, row); return kontzeptua(row.tag, row.eu, row.es, f, 'jokoa.html#prestaketa'); }) });
      if (az.length) taldeak.push({ id:'esaldia', eu:'Esaldia eta ordua', es:'la frase y la hora', azpi:az });
    }

    /* 5 · las palabras */
    var hz = [];
    if (HZ && src.hiztegia.D.t){
      var T = src.hiztegia.D.t, core = [], mz = [], bk = [];
      T.forEach(function(name, t){
        var b = HZ[t]; if (!b) return;
        var f = ev(); f.cov = { tot:b.tot, seen:b.seen, ikasi:b.ikasi }; f.hard = b.hard;
        if (b.seen) f.iturriak.push('Tarjetas: ' + b.seen + ' de ' + b.tot + ' palabras vistas, ' + b.ikasi + ' asentadas (caja 3 o más)' + (b.hard ? ', ' + b.hard + ' difíciles' : ''));
        var short = name.replace(/^Mintzamena · /, '').replace(/^Bakarka 1 · /, '');
        var c = kontzeptua('hz:' + t, short, '', f, 'a1.html#hiztegia');
        (/^Mintzamena/.test(name) ? mz : /^Bakarka/.test(name) ? bk : core).push(c);
      });
      if (core.length) hz.push({ eu:'Hiztegia A1 · los temas', kontzeptuak:core });
      if (mz.length) hz.push({ eu:'Hiztegia A1 · vocabulario de Mintzamena', kontzeptuak:mz });
      if (bk.length) hz.push({ eu:'Hiztegia A1 · lecciones de Bakarka 1', kontzeptuak:bk });
    }
    if (Z && Z.eremuak && Z.eremuak.length){
      hz.push({ eu:'Eremuak · campos de los juegos', kontzeptuak: Z.eremuak.map(function(e){
        var f = ev(), tot = 0, seen = 0, ikasi = 0, parts = [];
        Object.keys(e.mailak).forEach(function(m){ var c = e.mailak[m]; tot += c.tot; seen += c.ikusi; ikasi += c.ikasi; parts.push(m + ' ' + c.ikasi + '/' + c.tot); });
        f.cov = { tot:tot, seen:seen, ikasi:ikasi };
        if (seen) f.iturriak.push('Jokoa: ' + seen + ' palabras vistas, ' + ikasi + ' sabidas dos veces seguidas (' + parts.join(' · ') + ')');
        return kontzeptua('e:' + e.id, e.eu, e.es, f, 'hitz-motorra.html#mapa');
      }) });
    }
    if (Z && Z.harremanak && Z.harremanak.length){
      hz.push({ eu:'Harremanak · sinónimos y contrarios', kontzeptuak: Z.harremanak.map(function(row){ var f = ev(); jokoaRow(f, row); return kontzeptua(row.tag, row.eu, row.es, f, 'jokoa.html#prestaketa'); }) });
    }
    if (hz.length) taldeak.push({ id:'hitzak', eu:'Hitzak', es:'las palabras', azpi:hz });

    /* 6 · hablar: las situaciones de Mintzamena */
    var MZ = src.mintzamena;
    if (MZ && MZ.M && MZ.M.b){
      var mdone = MZ.done || {};
      taldeak.push({ id:'mintzamena', eu:'Mintzamena', es:'las situaciones para hablar', azpi: MZ.M.b.map(function(b){
        return { eu:b.eu + ' · ' + b.es, kontzeptuak: b.s.map(function(s){
          var f = ev();
          if (mdone[s.id]){ f.work++; f.iturriak.push('Mintzamena: situación marcada como trabajada'); }
          lmAdd(f, LM.byMz[s.id]);
          return kontzeptua('mz:' + s.id, s.n + '. ' + s.eu, s.es, f, 'a1.html#mz-' + s.id);
        }) };
      }) });
    }

    /* resumen */
    var lab = {}; EGOERAK.forEach(function(e){ lab[e.id] = 0; });
    var guztira = 0;
    taldeak.forEach(function(tl){
      var c = {}; EGOERAK.forEach(function(e){ c[e.id] = 0; });
      tl.azpi.forEach(function(a){ a.kontzeptuak.forEach(function(k){ c[k.egoera]++; lab[k.egoera]++; guztira++; }); });
      tl.laburpena = c;
    });
    return { taldeak:taldeak, laburpena:lab, guztira:guztira, hutsik: guztira === lab.hasi };
  }

  root.MAPA = { kalkulatu:kalkulatu, egoera:egoera, EGOERAK:EGOERAK, GERUZAK:GERUZAK, MASTER_N:MASTER_N, MASTER_R:MASTER_R };
})(typeof window !== 'undefined' ? window : globalThis);
