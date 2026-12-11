// ══════════════════════════════════════════════════════════════════════
// Eskemak · láminas (eskemak.html, Neurona): lo que no es dibujo.
// ----------------------------------------------------------------------
//   · formas de una palabra: las del Hiztegia · Bakarka por el motor de
//     Buruko neurona (BN_MOTORRA.formak), con las que él calcula
//     (NORENGAN, NORENGANDIK, NORAKO, ZEREZ). Para la lámina de lugar se
//     añaden aquí, pegando un sufijo y con la marca «calculada»:
//       mugagabe NORA / NONDIK / NORAKO desde NON (etxetan → etxetara),
//       NORAINO y NORANTZ desde NORA (etxera → etxeraino, etxerantz);
//   · partes de un auxiliar (d-u-t, n-u-en, d-i-o-t) con el papel de cada
//     una: NOR, NORK, NORI o el pasado. ⚠ Claude: análisis para aprender,
//     no etimológico (en zaitut solo se marca la z-);
//   · frases de ejemplo ⚠ Claude con las formas del motor.
// Sin DOM: se prueba en node con el mismo motor.
// ══════════════════════════════════════════════════════════════════════
(function(root){
  'use strict';
  var PERS = ['1s', '2s', '3s', '1p', '2p', '3p'];
  var NORK_SUF = { '1s':['t', 'da'], '2s':['zu'], '3s':[''], '1p':['gu'], '2p':['zue'], '3p':['zte', 'te'] };
  var NORI_SUF = { '1s':['t', 'da'], '2s':['zu'], '3s':['o'], '1p':['gu'], '2p':['zue'], '3p':['e'] };
  var ES_PERS = {
    NOR:  { '1s':'yo', '2s':'tú', '3s':'él, ella, eso', '1p':'nosotros', '2p':'vosotros', '3p':'ellos, eso (pl.)' },
    NORK: { '1s':'yo', '2s':'tú', '3s':'él, ella', '1p':'nosotros', '2p':'vosotros', '3p':'ellos' },
    NORI: { '1s':'a mí', '2s':'a ti', '3s':'a él, a ella', '1p':'a nosotros', '2p':'a vosotros', '3p':'a ellos' }
  };
  var LEKU = ['non', 'nongo', 'nondik', 'nora', 'norako', 'noraino', 'norantz'];

  function sortu(M){
    var PRON = {};
    (M.PRON || []).forEach(function(p){ PRON[p.pers] = p.forms.sg; });
    function izenordaina(rol, pers){ var f = PRON[pers]; return f ? f[rol === 'NOR' ? 'nor' : rol === 'NORK' ? 'nork' : 'nori'] : ''; }

    /* ── formas de una palabra: { 'sg.nori': {f, kalk} } (los nombres de lugar van como sg) ── */
    function taula(e){
      var t = {}, place = e.cat === 'lek';
      M.formak(e).forEach(function(p){
        if (p.mota !== 'izena' || !p.form || !p.gakoa) return;
        t[place ? 'sg.' + p.gakoa : p.gakoa] = { f:p.form, kalk:p.kalk || '' };
      });
      var mgNon = t['mg.non'] && t['mg.non'].f;
      if (mgNon && /tan$/.test(mgNon)){
        var b = mgNon.slice(0, -1);
        if (!t['mg.nora']) t['mg.nora'] = { f:b + 'ra', kalk:'non', gure:1 };
        if (!t['mg.nondik']) t['mg.nondik'] = { f:b + 'tik', kalk:'non', gure:1 };
        if (!t['mg.norako']) t['mg.norako'] = { f:b + 'rako', kalk:'non', gure:1 };
      }
      ['mg', 'sg', 'pl'].forEach(function(z){
        var n = t[z + '.nora']; if (!n) return;
        t[z + '.noraino'] = { f:n.f + 'ino', kalk:'nora', gure:1 };
        t[z + '.norantz'] = { f:n.f + 'ntz', kalk:'nora', gure:1 };
      });
      return t;
    }
    function mota(e){ return e.cat === 'lek' ? 'lek' : e.biz ? 'biz' : 'gauza'; }
    function bokala(e){ return /[aeiou]$/i.test(e.eu); }

    /* ── partes de una forma: tronco + (r de enlace) + (-ta- / -eta-) + sufijo ── */
    function zatiak(e, g, f){
      var lem = e.eu.toLowerCase(), low = f.toLowerCase(), k = 0;
      while (k < lem.length && k < low.length && lem[k] === low[k]) k++;
      var out = [{ t:f.slice(0, k), r:'oin' }], rest = f.slice(k), z = g.split('.')[0], c = g.split('.')[1];
      if (!rest) return out;
      if ((z === 'pl' || z === 'mg') && LEKU.indexOf(c) >= 0){
        var m = rest.match(/^(r?)(eta|ta)(.+)$/);
        if (m){ if (m[1]) out.push({ t:m[1], r:'lot' }); out.push({ t:m[2], r:'zenb' }); out.push({ t:m[3], r:'kasu' }); return out; }
      }
      if (/r$/.test(lem) && /^r[aeiou]/.test(rest) && e.cat !== 'lek'){ out.push({ t:'r', r:'lot' }); rest = rest.slice(1); }
      out.push({ t:rest, r:'kasu' });
      return out;
    }

    /* ── auxiliares ── */
    function sufOf(s, pers, TAB){
      var cs = (TAB[pers] || ['']).slice().sort(function(a, b){ return b.length - a.length; });
      for (var i = 0; i < cs.length; i++) if (cs[i] && s.length > cs[i].length && s.slice(-cs[i].length) === cs[i]) return cs[i];
      return '';
    }
    function auxZatiak(r){
      var f = r.form, out = [];
      function P(t, rol){ if (t) out.push({ t:t, rol:rol || '' }); }
      if (r.sint){
        var s0 = f, t0 = '';
        if (r.ald === 'lehen' && /n$/.test(s0)){ t0 = 'n'; s0 = s0.slice(0, -1); }
        var rl = r.fr === 'nor' ? 'NOR' : 'NORK';
        if (r.fr === 'nor' || r.ald === 'lehen'){
          var r0 = s0.slice(1), q0 = '';
          if (r.NOR === '2p' && /te$/.test(r0)){ q0 = 'te'; r0 = r0.slice(0, -2); }
          P(s0.charAt(0), rl); P(r0, ''); P(q0, rl);
        } else { var nk0 = sufOf(s0, r.NORK, NORK_SUF), b0 = s0.slice(0, s0.length - nk0.length); P(b0.charAt(0), 'NOR'); P(b0.slice(1), ''); P(nk0, 'NORK'); }
        P(t0, 'lehen'); return out;
      }
      if (r.ald === 'orain'){
        if (r.fr === 'nor'){
          var rest = f.slice(1), tail = '';
          if (r.NOR === '2p' && /te$/.test(rest)){ tail = 'te'; rest = rest.slice(0, -2); }
          P(f.charAt(0), 'NOR'); P(rest, ''); P(tail, 'NOR');
        } else if (r.fr === 'nork'){
          var nk = sufOf(f, r.NORK, NORK_SUF), s = f.slice(0, f.length - nk.length), nr2 = '';
          if (r.NOR === '2p' && /zte$/.test(s)){ nr2 = 'zte'; s = s.slice(0, -3); }
          var mid = s.slice(1);
          P(s.charAt(0), 'NOR');
          if (r.NOR === '3p' && /^it/.test(mid)){ P('it', 'NOR'); mid = mid.slice(2); }
          P(mid, ''); P(nr2, 'NOR'); P(nk, 'NORK');
        } else if (r.fr === 'nori'){
          var ni = sufOf(f, r.NORI, NORI_SUF);
          P(f.slice(0, f.length - ni.length), ''); P(ni, 'NORI');
        } else if (r.fr === 'dio'){
          var nk2 = sufOf(f, r.NORK, NORK_SUF), s2 = f.slice(0, f.length - nk2.length);
          var m = s2.match(/^(d)(i)(.+)$/);
          if (m){ P('d', 'NOR'); P('i', ''); P(m[3], 'NORI'); } else P(s2, '');
          P(nk2, 'NORK');
        } else P(f, '');
        return out;
      }
      // pasado: -n al final; en NOR-NORK y NOR-NORI-NORK la persona de NORK va delante (n-uen = nik)
      var s3 = f, fin = '';
      if (/n$/.test(s3)){ fin = 'n'; s3 = s3.slice(0, -1); }
      if (r.fr === 'nor'){
        var r3 = s3.slice(1), t3 = '';
        if (r.NOR === '2p' && /te$/.test(r3)){ t3 = 'te'; r3 = r3.slice(0, -2); }
        P(s3.charAt(0), 'NOR'); P(r3, ''); P(t3, 'NOR');
      } else if (r.fr === 'nori'){
        var m3 = s3.match(/^(zitzai)(.+)$/);
        if (m3){ P(m3[1], ''); P(m3[2], 'NORI'); } else P(s3, '');
      } else {
        var r4 = s3.slice(1), tl = '', ni4 = '';
        if (r.NORK === '2p' || r.NORK === '3p'){ if (/zte$/.test(r4)) tl = 'zte'; else if (/te$/.test(r4)) tl = 'te'; r4 = r4.slice(0, r4.length - tl.length); }
        if (r.fr === 'dio' && /[oe]$/.test(r4)){ ni4 = r4.slice(-1); r4 = r4.slice(0, -1); }
        P(s3.charAt(0), 'NORK');
        var j = r.NOR === '3p' ? r4.indexOf('it') : -1;
        if (j >= 0){ P(r4.slice(0, j), ''); P('it', 'NOR'); P(r4.slice(j + 2), ''); } else P(r4, '');
        P(ni4, 'NORI'); P(tl, 'NORK');
      }
      P(fin, 'lehen');
      return out;
    }
    // qué dice cada parte, con la persona de la fila
    function zatiAzalpena(p, r){
      if (p.rol === 'lehen') return '-n: pasado';
      if (!p.rol) return 'raíz del auxiliar';
      var pers = r[p.rol], who = izenordaina(p.rol, pers);
      var pos = (r.ald === 'lehen' && p.rol === 'NORK') ? ' (en pasado, NORK va delante)' : '';
      return p.rol + ': ' + who + ' · ' + ES_PERS[p.rol][pers] + pos;
    }

    /* ── los cuatro marcos y sus tablas ── */
    var MARKOAK = {
      nor:  { id:'nor',  eu:'NOR',            ex:'naiz', aldagai:'NOR',  aditza:'etorri', bestea:['etorri', 'joan', 'bizi izan'], es:'Alguien es, está, va o viene: nadie hace nada a nadie.' },
      nori: { id:'nori', eu:'NOR-NORI',       ex:'zait', aldagai:'NORI', aditza:'gustatu', bestea:['gustatu', 'iruditu', 'falta izan'], es:'Algo le pasa a alguien: «me gusta», «se me ha olvidado».' },
      nork: { id:'nork', eu:'NOR-NORK',       ex:'dut',  aldagai:'NORK', aditza:'ikusi', bestea:['ikusi', 'jan', 'erosi'], es:'Alguien hace algo a algo o a alguien.' },
      dio:  { id:'dio',  eu:'NOR-NORI-NORK',  ex:'diot', aldagai:'NORK', aditza:'eman', bestea:['eman', 'esan', 'deitu'], es:'Alguien hace algo a alguien: dar, decir, llamar.' }
    };
    // la fila de la tabla para unas personas (null si no está en las tablas de armairua)
    function aux(fr, ald, q){
      return M.AUXL.filter(function(r){
        return !r.sint && r.fr === fr && r.ald === ald && (r.NOR || '') === (q.NOR || '') && (r.NORK || '') === (q.NORK || '') && (r.NORI || '') === (q.NORI || '');
      })[0] || null;
    }
    // personas de un marco: lo fijo + lo que cambia
    function pertsonak(fr, fix, ald){
      var vr = MARKOAK[fr].aldagai, out = [];
      PERS.forEach(function(p){
        var q = {};
        if (fr === 'nor') q.NOR = p;
        if (fr === 'nori'){ q.NOR = '3s'; q.NORI = p; }
        if (fr === 'nork'){ q.NOR = fix || '3s'; q.NORK = p; }
        if (fr === 'dio'){ q.NOR = '3s'; q.NORI = fix || '3s'; q.NORK = p; }
        out.push({ pers:p, q:q, row:aux(fr, ald, q), rol:vr });
      });
      return out;
    }

    /* ── frase de ejemplo (⚠ Claude): pronombres del Hiztegia, participio y auxiliar del motor ── */
    var ES_V = {
      etorri: { orain:{ '1s':'He venido', '2s':'Has venido', '3s':'Ha venido', '1p':'Hemos venido', '2p':'Habéis venido', '3p':'Han venido' },
                lehen:{ '1s':'Vine', '2s':'Viniste', '3s':'Vino', '1p':'Vinimos', '2p':'Vinisteis', '3p':'Vinieron' } },
      haber: { '1s':'he', '2s':'has', '3s':'ha', '1p':'hemos', '2p':'habéis', '3p':'han' },
      ikusi: { '1s':'vi', '2s':'viste', '3s':'vio', '1p':'vimos', '2p':'visteis', '3p':'vieron' },
      eman: { '1s':'di', '2s':'diste', '3s':'dio', '1p':'dimos', '2p':'disteis', '3p':'dieron' },
      cl: { '1s':'me', '2s':'te', '3s':'le', '1p':'nos', '2p':'os', '3p':'les' },
      clo: { '1s':'me', '2s':'te', '1p':'nos', '2p':'os' }
    };
    function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
    function esaldia(fr, q, ald){
      var r = aux(fr, ald, q); if (!r) return null;
      var w = [], es = '';
      function W(t, rol){ w.push({ t:t, rol:rol || '' }); }
      if (fr === 'nor'){
        W(izenordaina('NOR', q.NOR), 'NOR'); W('etorri'); W(r.form, 'aux');
        es = ES_V.etorri[ald][q.NOR] + '.';
      } else if (fr === 'nori'){
        W(izenordaina('NORI', q.NORI), 'NORI'); W('liburua', 'NOR'); W('gustatu'); W(r.form, 'aux');
        es = cap(ES_V.cl[q.NORI]) + ' ' + (ald === 'orain' ? 'ha gustado' : 'gustó') + ' el libro.';
      } else if (fr === 'nork'){
        var obj = q.NOR === '3s' ? 'liburua' : q.NOR === '3p' ? 'liburuak' : izenordaina('NOR', q.NOR);
        W(izenordaina('NORK', q.NORK), 'NORK'); W(obj, 'NOR'); W('ikusi'); W(r.form, 'aux');
        var v = ald === 'orain' ? ES_V.haber[q.NORK] + ' visto' : ES_V.ikusi[q.NORK];
        es = (q.NOR === '3s' || q.NOR === '3p') ? cap(v) + (q.NOR === '3s' ? ' el libro.' : ' los libros.') : cap(ES_V.clo[q.NOR]) + ' ' + v + '.';
      } else if (fr === 'dio'){
        W(izenordaina('NORK', q.NORK), 'NORK'); W(izenordaina('NORI', q.NORI), 'NORI'); W('liburua', 'NOR'); W('eman'); W(r.form, 'aux');
        es = cap(ES_V.cl[q.NORI]) + ' ' + (ald === 'orain' ? ES_V.haber[q.NORK] + ' dado' : ES_V.eman[q.NORK]) + ' el libro.';
      }
      w[0].t = cap(w[0].t);
      return { hitzak:w, es:es, row:r };
    }

    /* ── lámina de lugar: frase corta para cada caso (⚠ Claude) ── */
    var LEKU_ES = { non:'en', nongo:'de (lo que es o viene de allí)', nondik:'de, desde, por', nora:'a', norako:'para (ir a), con destino a', noraino:'hasta', norantz:'hacia' };
    var LEKU_ADIB = {
      non:['egon', 'orain', '1s', 'estoy'], nondik:['etorri', 'orain', '1s', 'vengo'], nora:['joan', 'orain', '1s', 'voy'],
      noraino:['joan', 'orain', '1s', 'voy'], norantz:['joan', 'orain', '1s', 'voy'], nongo:[null, 'jendea', 'la gente'], norako:[null, 'bidea', 'el camino']
    };
    function sintetikoa(v, pers){ var r = M.AUXL.filter(function(x){ return x.sint === v && x.ald === 'orain' && x.NOR === pers; })[0]; return r ? r.form : ''; }
    function lekuAdib(c, form, zenb){
      var a = LEKU_ADIB[c]; if (!a || !form) return null;
      if (zenb === 'mg') return { eu:'Zenbat ' + form + (a[0] ? '?' : ' ' + a[1] + '?'), glosa:'zenbat = cuántos (el mugagabe va con zenbat, zenbait, asko…)' };
      if (!a[0]) return { eu:cap(form) + ' ' + a[1], glosa:a[1] + ' = ' + a[2] };
      var v = sintetikoa(a[0], a[2]);
      return { eu:cap(form) + ' ' + v + '.', glosa:v + ' = ' + a[3] };
    }
    var GAN_ADIB = { norengan:['pentsatzen dut', 'pienso'], norengana:['noa', 'voy'], norengandik:['nator', 'vengo'] };
    function ganAdib(c, form){ var a = GAN_ADIB[c]; return a && form ? { eu:cap(form) + ' ' + a[0] + '.', glosa:a[0] + ' = ' + a[1] } : null; }

    return { PERS:PERS, ES_PERS:ES_PERS, LEKU:LEKU, LEKU_ES:LEKU_ES, MARKOAK:MARKOAK, taula:taula, mota:mota, bokala:bokala, zatiak:zatiak,
      auxZatiak:auxZatiak, zatiAzalpena:zatiAzalpena, aux:aux, pertsonak:pertsonak, esaldia:esaldia, izenordaina:izenordaina, lekuAdib:lekuAdib, ganAdib:ganAdib };
  }
  root.ESKEMAK = { sortu:sortu };
})(typeof window !== 'undefined' ? window : globalThis);
