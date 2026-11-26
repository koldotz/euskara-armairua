/* ══ Armairua · Sarea mintzatzen — motor (sin interfaz) ═══════════════════════
   La segunda página de Neurona: la red que habla. Usa el motor de Buruko neurona
   (BN_MOTORRA: Hiztegia, formas, auxiliares, análisis) y el analizador de texto
   libre (TESTU_LIBREA: reglas «dos NOR» y «dos NORK»), sin cambiarlos.

   1 · Esaldia — el verbo en el centro: elegir un verbo abre su marco y sus
       huecos; cada hueco solo deja pasar lo que encaja; el auxiliar se calcula
       a partir de quién ocupa cada hueco; un destino animado baja por las capas
       de los casos (NORA → NORENGANA). El motor genera variantes y frases nuevas
       y rompe la frase con errores típicos que el análisis tiene que cazar.

   SAREA_MZ.sortu(M, K, TL) → motor
     M   BN_MOTORRA.sortu(...)        K   BURUKO_NEURONA        TL  TESTU_LIBREA.sortu(M, K)
   Sin tablas de objeto plural con NORI (dizkio…): el Hiztegia no las trae y
   se ha decidido dejarlas fuera; con dio, el objeto va siempre en singular.
   ════════════════════════════════════════════════════════════════════════ */
(function(root){
  'use strict';

  var PERS_LBL = { '1s':'ni', '2s':'zu', '3s':'hura', '1p':'gu', '2p':'zuek', '3p':'haiek' };
  var PERS_NORK = { '1s':'nik', '2s':'zuk', '3s':'hark', '1p':'guk', '2p':'zuek', '3p':'haiek' };
  var PERS_NORI = { '1s':'niri', '2s':'zuri', '3s':'hari', '1p':'guri', '2p':'zuei', '3p':'haiei' };
  /* un destino o un origen animado no admite NON/NORA/NONDIK: la red baja a la capa de NORENGAN */
  var BIZI = { non:'norengan', nora:'norengana', nondik:'norengandik' };
  var MARKOAK = ['nor', 'nork', 'dio', 'nori'];
  var EZ = { izan:1, ukan:1, '*edun':1 };   // verbos que no se ofrecen: van con todos los marcos

  function sortu(M, K, TL){
    var L = M.CASE_LBL;

    /* ── entradas ── */
    function ent(id){
      if (id == null || id === '') return null;
      if (typeof id === 'string' && /^(p|pr):/.test(id)) return M.sarrera(id);
      return M.byId[+id] || null;
    }
    function bizia(e){ return !!e && (!!e.biz || /^(p|pr):/.test(String(e.id))); }
    function lem(w, cat){ var e = M.lemma(w, cat); return e ? e.id : null; }
    function uniq(a){ var s = {}; return a.filter(function(x){ if (x == null || s[x]) return false; s[x] = 1; return true; }); }

    /* una forma de una entrada en un caso; las que no trae el Hiztegia (NORENGAN…) las calcula BN_MOTORRA.formak */
    function pieza(e, k, zenb){
      if (!e) return null;
      zenb = zenb || 'sg';
      var f = null;
      if (e.cat === 'lek') f = k === 'nor' ? e.eu : (e.forms || {})[k];
      else f = e.forms && e.forms[zenb] && e.forms[zenb][k];
      if (!f){ var c = M.formak(e).filter(function(p){ return p.kasua === k && (p.zenb || 'sg') === zenb; }); f = c.length ? c[0].form : null; }
      if (!f) return null;
      return { w:e.id, form:f, kasua:k, zenb:zenb, mota:'izena', gakoa:(e.cat === 'lek' ? k : zenb + '.' + k), lbl:L[k] + (zenb === 'pl' ? ' · pl' : ''),
        pers:e.pers || (zenb === 'pl' ? '3p' : '3s'), lemma:e.eu, biz:bizia(e) };
    }

    /* ── el verbo: escenas, marcos y verbos del Hiztegia ── */
    function eszena(id){ return M.eszena(id); }
    function markoak(ve){ return (ve && ve.aux || []).filter(function(f){ return MARKOAK.indexOf(f) >= 0; }); }
    var ADITZAK = M.E.filter(function(e){ return e.cat === 'ad' && !EZ[e.eu] && markoak(e).length && e.forms && e.forms.partizipioa; })
      .sort(function(a, b){ return a.eu.localeCompare(b.eu, 'eu'); });
    /* los verbos de la escena (patrones del catálogo), en su orden */
    function eszenakoAditzak(scId){
      var sc = eszena(scId);
      return sc.ereduak.map(function(r, i){ var e = M.lemma(r.v, 'ad'); return e ? { id:e.id, eu:e.eu, es:e.es, markoa:r.f, i:i } : null; }).filter(Boolean);
    }
    function eredua(scId, aditza, markoa){
      var sc = eszena(scId), e = ent(aditza);
      return e ? sc.ereduak.find(function(r){ return r.v === e.eu && (!markoa || r.f === markoa); }) || null : null;
    }

    /* ── qué deja pasar cada hueco ── */
    function taldeak(scId){
      var sc = eszena(scId);
      var izenak = K.izenak.map(function(x){ return 'p:' + x.id; });
      var pron = M.PRON.map(function(p){ return p.id; });
      var rolak = sc.rolak.map(function(w){ return lem(w, 'iz'); });
      var fam = K.familia.map(function(w){ return lem(w, 'iz'); });
      var objO = []; sc.ereduak.forEach(function(r){ (r.obj || []).forEach(function(w){ objO.push(lem(w, 'iz')); }); });
      var obj = uniq(objO.concat(sc.hitzak.map(function(w){ return lem(w, 'iz'); }))).filter(function(id){ var e = ent(id); return e && !bizia(e) && e.forms && e.forms.sg && e.forms.sg.nor; });
      var lekO = sc.lekua.slice(); K.eszenak.forEach(function(s){ if (s.id !== sc.id) lekO = lekO.concat(s.lekua); });
      var lek = uniq(lekO.map(function(w){ return lem(w, 'iz') || lem(w, 'lek'); }));
      return {
        pertsonak:[{ eu:'Izenak', es:'nombres', ids:izenak }, { eu:'Izenordainak', es:'pronombres', ids:pron }].concat(rolak.length ? [{ eu:'Eszenakoak', es:'de la escena', ids:uniq(rolak) }] : []).concat([{ eu:'Familia eta lagunak', es:'familia', ids:uniq(fam) }]),
        objektuak:[{ eu:'Eszenako gauzak', es:'cosas de la escena', ids:obj }],
        lekuak:[{ eu:'Lekuak', es:'lugares', ids:lek }, { eu:'Pertsonak', es:'personas: NORENGAN…', ids:uniq(rolak.concat(fam)) }]
      };
    }
    function lauak(gs){ var o = []; gs.forEach(function(g){ o = o.concat(g.ids); }); return uniq(o); }

    /* los huecos de un marco: k = caso del hueco, mota = qué lista, h = hautazkoa (se puede dejar vacío) */
    function hutsuneak(st){
      var fr = st.markoa, T = taldeak(st.eszena), r = eredua(st.eszena, st.aditza, fr);
      /* NOR de un verbo NOR-NORK: cosas; personas solo si el patrón de la escena las pone ahí (ikusi → mediku) o el verbo no tiene patrón */
      var norP = !r || (r.nor && r.nor !== 'O');
      var pl = { objektuak:norP ? T.objektuak.concat(T.pertsonak) : T.objektuak, lekuak:T.lekuak };
      var s = [];
      if (fr === 'nor') s.push({ k:'nor', eu:'NOR', es:'quién', taldeak:T.pertsonak });
      if (fr === 'nork' || fr === 'dio') s.push({ k:'nork', eu:'NORK', es:'quién lo hace', taldeak:T.pertsonak });
      if (fr === 'dio' || fr === 'nori') s.push({ k:'nori', eu:'NORI', es:'a quién', taldeak:T.pertsonak });
      if (fr === 'nork') s.push({ k:'nor', eu:'NOR', es:'qué / a quién', taldeak:pl.objektuak, h:true, zenb:true });
      if (fr === 'dio') s.push({ k:'nor', eu:'NOR', es:'qué', taldeak:T.objektuak, h:true, oharra:'Con NORI, el objeto va en singular: las formas de objeto plural (dizkio…) no están en el Hiztegia.' });
      if (fr === 'nori') s.push({ k:'nor', eu:'NOR', es:'qué', taldeak:T.objektuak });
      s.push({ k:'norekin', eu:'NOREKIN', es:'con quién', taldeak:T.pertsonak, h:true });
      s.push({ k:'lek', eu:'Lekua', es:'dónde · adónde · de dónde', taldeak:pl.lekuak, h:true, lek:['non', 'nora', 'nondik'] });
      /* para generar (Beste bat, Esaldi berria, Elkarrizketa osoa), solo lo que encaja con el verbo: los objetos de su
         patrón, los lugares de la propia escena y, como destino u origen, personas solo con un verbo de movimiento (NOR) */
      var sc = eszena(st.eszena), objR = r && r.obj ? r.obj.map(function(w){ return lem(w, 'iz'); }).filter(Boolean) : null;
      var lekE = uniq(sc.lekua.map(function(w){ return lem(w, 'iz') || lem(w, 'lek'); }));
      var mugi = fr === 'nor' && (st.lekK === 'nora' || st.lekK === 'nondik');
      var pers = lauak(T.pertsonak), rolFam = uniq(sc.rolak.map(function(w){ return lem(w, 'iz'); }).concat(K.familia.map(function(w){ return lem(w, 'iz'); })));
      s.forEach(function(x){
        if (x.k === 'nor' && fr !== 'nor') x.ausaz = r ? (r.nor === 'O' ? objR : r.nor ? rolFam : null) : null;
        if (x.k === 'lek') x.ausaz = mugi ? lekE.concat(rolFam) : lekE;
        /* personas: el papel del patrón (R = el de la escena: dendari, zerbitzari…; P o F = nombres, pronombres y familia) */
        var rol = r && (x.k === 'nork' || x.k === 'nori' || x.k === 'norekin' || (x.k === 'nor' && fr === 'nor')) ? r[x.k] : null;
        var rolak = uniq(sc.rolak.map(function(w){ return lem(w, 'iz'); }));
        if (rol === 'R' && rolak.length) x.ausaz = rolak;
        else if (rol === 'P' || rol === 'F') x.ausaz = pers.filter(function(id){ return rolak.indexOf(id) < 0; });
        if (!x.ausaz || !x.ausaz.length) x.ausaz = x.k === 'nor' && fr !== 'nor' && r && !r.nor ? [] : lauak(x.taldeak);
      });
      return s;
    }

    /* ── estado inicial: el patrón de la escena o, para otro verbo, uno razonable ── */
    function hasiera(o){
      o = o || {};
      var sc = eszena(o.eszena || 'denda'), lista = eszenakoAditzak(sc.id);
      var ve = ent(o.aditza) || (lista[0] && ent(lista[0].id));
      var fr = o.markoa && markoak(ve).indexOf(o.markoa) >= 0 ? o.markoa : null;
      var r = eredua(sc.id, ve.id, fr) || eredua(sc.id, ve.id);
      if (!fr) fr = r ? r.f : markoak(ve)[0];
      if (r && r.f !== fr) r = null;
      var prot = o.prot || 'p:Ane', rola = sc.rolak.length ? lem(sc.rolak[0], 'iz') : lem('lagun', 'iz'), lagun = lem('lagun', 'iz');
      var who = function(c){ return c === 'P' ? prot : c === 'R' ? rola : c === 'F' ? lagun : null; };
      var T = taldeak(sc.id), obj = r && r.obj ? lem(r.obj[0], 'iz') : T.objektuak[0].ids[0];
      var lekua = lem(sc.lekua[0], 'iz') || lem(sc.lekua[0], 'lek');
      var st = { eszena:sc.id, denbora:o.denbora || 'gaur', aditza:ve.id, markoa:fr, h:{}, zenb:'sg', lekK:'non' };
      if (fr === 'nor') st.h.nor = r ? who(r.nor) : prot;
      if (fr === 'nork' || fr === 'dio') st.h.nork = r && r.nork ? who(r.nork) : prot;
      if (fr === 'dio' || fr === 'nori') st.h.nori = r && r.nori ? who(r.nori) : rola;
      if (fr === 'nork' || fr === 'dio') st.h.nor = r ? (r.nor === 'O' ? obj : who(r.nor)) : (fr === 'dio' ? obj : obj);
      if (fr === 'nori') st.h.nor = obj;
      if (r && r.norekin) st.h.norekin = who(r.norekin);
      if (r && r.lek){ st.h.lek = lekua; st.lekK = r.lek; }
      else if (!r && fr === 'nor'){ st.h.lek = lekua; st.lekK = ve.eu === 'etorri' ? 'nondik' : ve.eu === 'joan' ? 'nora' : 'non'; }
      return st;
    }

    /* ── montar la frase ── */
    function denbora(id){ return K.denbora.find(function(d){ return d.id === id; }) || K.denbora[1]; }
    function eraiki(st){
      var fr = st.markoa, d = denbora(st.denbora), ald = d.aldia === 'lehen' ? 'lehen' : 'orain';
      var ve = ent(st.aditza), vform = ve.forms[d.aditza];
      var h = st.h || {}, q = {}, out = [], info = { fr:fr, d:d, ald:ald, ve:ve, vform:vform, ate:null, falta:[] };
      var de = M.lemma(d.id, null);
      if (de) out.push({ w:de.id, form:d.id, kasua:null, mota:'beste', lbl:'denbora' });
      function arg(k, slot, zenb){
        var e = ent(h[slot]); if (!e) return null;
        var p = pieza(e, k, zenb); if (!p){ info.falta.push(e.eu + ' · ' + L[k]); return null; }
        p.slot = slot === 'lek' ? null : L[k]; return p;
      }
      var nor = null, nork = null, nori = null, lekP = null, kin = null;
      if (fr === 'nor') nor = arg('nor', 'nor');
      if (fr === 'nork' || fr === 'dio') nork = arg('nork', 'nork');
      if (fr === 'dio' || fr === 'nori') nori = arg('nori', 'nori');
      if (fr !== 'nor'){
        var oe = ent(h.nor), zenb = fr === 'nork' && st.zenb === 'pl' && oe && !bizia(oe) ? 'pl' : 'sg';
        nor = arg('nor', 'nor', zenb);
      }
      if (h.norekin) kin = arg('norekin', 'norekin');
      if (h.lek){
        var le = ent(h.lek), k = st.lekK || 'non';
        if (bizia(le)){ var k2 = BIZI[k]; info.ate = { e:le, k:k, k2:k2, geruzak:[['NOREN', pieza(le, 'noren')], ['NORENGAN', pieza(le, 'norengan')], [L[k2], pieza(le, k2)]] }; k = k2; }
        lekP = arg(k, 'lek');
      }
      /* orden neutro: tiempo, sujeto, NORI, lugar, compañía, objeto, verbo, auxiliar */
      if (fr === 'nor'){ [nor, kin, lekP].forEach(function(p){ if (p) out.push(p); }); }
      else { [nork, nori, kin, lekP, nor].forEach(function(p){ if (p) out.push(p); }); }
      out.push({ w:ve.id, form:vform, kasua:null, mota:'aditza', lbl:d.aditza, gakoa:d.aditza });
      q.NOR = nor ? nor.pers : '3s';
      if (nork) q.NORK = nork.pers;
      if (nori) q.NORI = nori.pers;
      if ((fr === 'nork' || fr === 'dio') && !nork) q.NORK = '3s';
      if ((fr === 'dio' || fr === 'nori') && !nori) q.NORI = '3s';
      var aux = M.auxForma(fr, ald, q);
      out.push({ w:'aux', form:aux || '?', kasua:null, mota:'aux', lbl:'', q:q, falta:!aux });
      info.q = q; info.aux = aux;
      return { piezak:out, info:info };
    }
    function ebaluatu(B){ return TL.ebaluatu(B.piezak.filter(function(p){ return !(p.mota === 'aux' && p.falta); })); }
    function testua(piezak){ return M.testua(piezak.filter(function(p){ return !(p.mota === 'aux' && p.falta); })); }
    /* ¿sale bien? auxiliar en las tablas, ninguna forma que falte y el análisis sin errores */
    function ona(st){ var B = eraiki(st); return !!B.info.aux && !B.info.falta.length && !ebaluatu(B).akatsak.length; }

    /* ── generar: cambiar un hueco, o una frase nueva de la escena ── */
    function ausazkoa(rnd){ rnd = rnd || Math.random; return function(a){ return a[Math.floor(rnd() * a.length)]; }; }
    function aldaera(st, rnd){
      var pick = ausazkoa(rnd), hs = hutsuneak(st).filter(function(s){ return st.h[s.k] || !s.h; });
      for (var n = 0; n < 40; n++){
        var x = JSON.parse(JSON.stringify(st)), zer = pick(['h', 'h', 'h', 'denbora']);
        if (zer === 'denbora'){ x.denbora = pick(K.denbora.filter(function(d){ return d.id !== st.denbora; })).id; }
        else { var s = pick(hs), alt = s.ausaz.filter(function(id){ return String(id) !== String(st.h[s.k]); }); if (!alt.length) continue; x.h[s.k] = pick(alt); }
        if (ona(x)) return { st:x, zer:zer === 'denbora' ? 'denbora' : s.k };
      }
      return null;
    }
    function berria(scId, rnd, o){
      var pick = ausazkoa(rnd), lista = eszenakoAditzak(scId);
      for (var n = 0; n < 60; n++){
        var a = pick(lista), st = hasiera({ eszena:scId, aditza:a.id, markoa:a.markoa, denbora:pick(K.denbora).id, prot:(o && o.prot) });
        hutsuneak(st).forEach(function(s){ if (st.h[s.k] && rnd() < .6 && s.ausaz.length){ var c = s.ausaz; var v = c[Math.floor(rnd() * c.length)]; var y = JSON.parse(JSON.stringify(st)); y.h[s.k] = v; if (ona(y)) st = y; } });
        if (ona(st)) return st;
      }
      return hasiera({ eszena:scId });
    }

    /* ── romper la frase: errores típicos que el análisis tiene que cazar ── */
    var HAUSTURAK = [
      { id:'k', eu:'Kendu -k', es:'el sujeto sin -k (NOR en lugar de NORK)' },
      { id:'nori', eu:'NORI → NOR', es:'el destinatario sin -ri' },
      { id:'pertsona', eu:'Beste pertsona', es:'el auxiliar de otra persona' },
      { id:'markoa', eu:'Beste markoa', es:'el auxiliar de otro marco (da ↔ du)' },
      { id:'plurala', eu:'Objektua plural', es:'objeto plural con auxiliar singular' }
    ];
    function hautsi(B, mota){
      var ps = B.piezak.map(function(p){ return Object.assign({}, p); }), info = B.info, txarra = -1;
      var idx = function(f){ for (var i = 0; i < ps.length; i++) if (f(ps[i])) return i; return -1; };
      var ia = idx(function(p){ return p.mota === 'aux'; });
      if (!info.aux) return null;
      function ordezkatu(i, k, zenb){ var e = ent(ps[i].w), p = pieza(e, k, zenb || ps[i].zenb); if (!p || p.form === ps[i].form) return false; p.slot = ps[i].slot; ps[i] = p; txarra = i; return true; }
      function auxBerria(f){ if (!f || f === info.aux) return false; ps[ia] = Object.assign({}, ps[ia], { form:f, hautsia:true }); txarra = ia; return true; }
      var ok = false;
      if (mota === 'k'){ var i = idx(function(p){ return p.kasua === 'nork'; }); ok = i >= 0 && ordezkatu(i, 'nor'); }
      else if (mota === 'nori'){ var j = idx(function(p){ return p.kasua === 'nori'; }); ok = j >= 0 && ordezkatu(j, 'nor'); }
      else if (mota === 'plurala'){ var o = idx(function(p){ return p.slot === 'NOR' && p.kasua === 'nor' && p.zenb === 'sg' && !p.biz; }); ok = info.fr === 'nork' && o >= 0 && ordezkatu(o, 'nor', 'pl'); }
      else if (mota === 'pertsona'){
        var v = info.fr === 'nor' ? 'NOR' : info.fr === 'nori' ? 'NORI' : 'NORK', alt = Object.keys(PERS_LBL).filter(function(x){ return x !== info.q[v]; });
        for (var a = 0; a < alt.length && !ok; a++){ var q = Object.assign({}, info.q); q[v] = alt[a]; ok = auxBerria(M.auxForma(info.fr, info.ald, q)); }
      }
      else if (mota === 'markoa'){
        if (info.fr === 'nor') ok = auxBerria(M.auxForma('nork', info.ald, { NOR:'3s', NORK:info.q.NOR }));
        else if (info.fr === 'nork') ok = auxBerria(M.auxForma('nor', info.ald, { NOR:info.q.NORK }));
      }
      if (!ok) return null;
      var ev = TL.ebaluatu(ps);
      return { piezak:ps, txarra:txarra, akatsak:ev.akatsak, oharrak:ev.oharrak };
    }
    /* solo se ofrecen las roturas que el análisis detecta de verdad */
    function hausturak(B){ return HAUSTURAK.map(function(h){ var r = hautsi(B, h.id); return r && r.akatsak.length ? Object.assign({}, h, { r:r }) : null; }).filter(Boolean); }

    /* ── escribir tú el auxiliar ── */
    function auxIrakurketak(form){ return (M.AUX[String(form || '').trim().toLowerCase()] || []).filter(function(r){ return !r.sint; }); }
    function auxAzalpena(r){
      var s = []; if (r.NORK) s.push('NORK ' + PERS_NORK[r.NORK]); if (r.NORI) s.push('NORI ' + PERS_NORI[r.NORI]); if (r.NOR) s.push('NOR ' + PERS_LBL[r.NOR]);
      return M.FR_LBL[r.fr] + ' · ' + (r.ald === 'lehen' ? 'pasado' : 'presente') + ' · ' + s.join(' · ');
    }
    function auxZuzendu(idatzia, B){
      var v = String(idatzia || '').trim().toLowerCase(), info = B.info;
      if (!v) return null;
      if (v === info.aux) return { ok:true };
      var rs = auxIrakurketak(v), r = rs[0];
      if (!r) return { ok:false, mezua:'«' + v + '» no está en las tablas de auxiliares del Hiztegia.' };
      var zer = [];
      if (r.fr !== info.fr) zer.push('es ' + M.FR_LBL[r.fr] + ', y aquí el marco es ' + M.FR_LBL[info.fr]);
      else {
        if (r.ald !== info.ald) zer.push('es ' + (r.ald === 'lehen' ? 'pasado' : 'presente') + ', y «' + info.d.id + '» pide ' + (info.ald === 'lehen' ? 'pasado' : 'presente'));
        ['NORK', 'NORI', 'NOR'].forEach(function(k){ if (r[k] && info.q[k] && r[k] !== info.q[k]){ var T = k === 'NORK' ? PERS_NORK : k === 'NORI' ? PERS_NORI : PERS_LBL; zer.push('marca ' + k + ' ' + T[r[k]] + ', pero aquí ' + k + ' es ' + T[info.q[k]]); } });
      }
      return { ok:false, mezua:'«' + v + '» ' + (zer.length ? zer.join('; ') : 'no concuerda con esta frase') + '. Era «' + info.aux + '» (' + auxAzalpena({ fr:info.fr, ald:info.ald, NORK:info.q.NORK, NORI:info.q.NORI, NOR:info.q.NOR }) + ').' };
    }

    /* ═════════ 2 · Elkarrizketa: pregunta = caso ═════════ */
    function gakoaDe(p){ return p.lbl === 'denbora' ? 'denbora' : p.kasua; }
    function galdetzailea(p){
      if (p.lbl === 'denbora') return 'noiz';
      var b = p.biz;
      return { nor:b ? 'nor' : 'zer', nork:b ? 'nork' : 'zerk', nori:'nori', noren:'noren', norekin:'norekin', norentzat:'norentzat',
        non:'non', nora:'nora', nondik:'nondik', nongo:'nongo', norengan:'norengan', norengana:'norengana', norengandik:'norengandik' }[p.kasua] || 'zer';
    }
    function cap(s){ s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
    /* por qué huecos se puede preguntar en una frase */
    function argudioak(ps){ return ps.filter(function(p){ return p.lbl === 'denbora' || (p.kasua && p.mota === 'izena'); }); }
    function galderaAukerak(st){ return argudioak(eraiki(st).piezak); }
    /* la pregunta, la respuesta modelo y las fichas (con tres trampas) para un hueco de la frase */
    function galdetu(st, o){
      o = o || {};
      var B = eraiki(st), info = B.info, ps = B.piezak, fr = info.fr;
      var args = argudioak(ps);
      var asked = args.find(function(p){ return gakoaDe(p) === o.kasua; }) || args.find(function(p){ return p.kasua === 'nor' && !p.biz; }) || args[args.length - 1];
      var protK = fr === 'nor' ? 'nor' : fr === 'nori' ? 'nori' : 'nork', key = protK.toUpperCase();
      var prot = ps.find(function(p){ return p.kasua === protK && p.slot; });
      var zu = !!o.zu && !!prot, flip = zu && prot !== asked;
      var qq = Object.assign({}, info.q), aq = Object.assign({}, info.q);
      if (flip){ qq[key] = '2s'; aq[key] = '1s'; } else if (zu){ aq[key] = '1s'; }
      var qaux = M.auxForma(fr, info.ald, qq), aaux = M.auxForma(fr, info.ald, aq);
      var verb = ps.find(function(p){ return p.mota === 'aditza'; });
      var others = args.filter(function(p){ return p !== asked && !(zu && p === prot); });
      var qw = galdetzailea(asked);
      function pron(pers, k){ var e = M.PRON.find(function(x){ return x.pers === pers; }); var f = e && e.forms.sg[k]; return f ? { w:e.id, form:f, kasua:k, zenb:'sg', mota:'izena', pers:pers, biz:true, lemma:e.eu, slot:L[k] } : null; }
      var focus = zu && asked === prot ? pron('1s', protK) : asked;
      var galdera = [{ form:cap(qw), kasua:asked.kasua, mota:'galdetzailea', lbl:asked.lbl === 'denbora' ? 'denbora' : null }, verb, { form:qaux || '?', mota:'aux' }].concat(others);
      var erantzuna = [focus, verb, { form:aaux || '?', mota:'aux' }].concat(others);
      /* fichas: las de la respuesta y las trampas: el mismo nombre en otro caso, el auxiliar de la pregunta, otro auxiliar */
      var fitxak = erantzuna.map(function(p, i){ return { form:p.form, ok:true, rola:i === 0 ? 'fokua' : p.mota === 'aux' ? 'aux' : p.mota === 'aditza' ? 'aditza' : 'beste', p:p }; });
      var trapK = { nork:'nor', nor:'nork', nori:'nor', norekin:'noren', non:'nora', nora:'non', nondik:'non', norengana:'nora', norengan:'non', norengandik:'nondik' }[focus.kasua];
      var fe = focus.w != null ? ent(focus.w) : null;
      if (fe && trapK){ var tp = pieza(fe, trapK, focus.zenb); if (tp && tp.form !== focus.form && !fitxak.some(function(f){ return f.form === tp.form; })) fitxak.push({ form:tp.form, ok:false, why:'«' + tp.form + '» es ' + L[trapK] + ', pero la pregunta «' + qw + '?» pide ' + L[focus.kasua] + ' (' + focus.form + ').' }); }
      if (qaux && aaux && qaux !== aaux) fitxak.push({ form:qaux, ok:false, why:'«' + qaux + '» es el auxiliar de la pregunta (' + PERS_LBL[qq[key]] + '). Al responder hablas tú: «' + aaux + '».' });
      if (asked.lbl === 'denbora'){
        /* trampa de tiempo: un cuándo que pide otro aspecto del verbo u otro tiempo del auxiliar */
        var d0 = info.d, dt = K.denbora.find(function(d){ return d.id !== d0.id && (d.aldia !== d0.aldia || d.aditza !== d0.aditza); });
        if (dt) fitxak.push({ form:dt.id, ok:false, why:'«' + dt.id + '» pide ' + dt.aditza + (dt.aldia === 'lehen' ? ' y el auxiliar en pasado' : ' y el auxiliar en presente') + '; con «' + verb.form + ' ' + aaux + '» el cuándo es «' + d0.id + '».' });
      }
      var wrong = M.AUXL.find(function(r){ return r.fr === fr && r.ald === info.ald && !r.sint && r.form !== aaux && r.form !== qaux && (!aq.NOR || r.NOR === aq.NOR); });
      if (wrong && !fitxak.some(function(f){ return f.form === wrong.form; })) fitxak.push({ form:wrong.form, ok:false, why:'«' + wrong.form + '» no concuerda con quién hace la acción: es ' + auxAzalpena(wrong) + '.' });
      var sc = eszena(st.eszena), rolak = sc.rolak.filter(function(w){ return !ps.some(function(p){ return p.lemma === w; }); });
      return { galdera:galdera, erantzuna:erantzuna, fitxak:fitxak, asked:asked, kasua:gakoaDe(asked), qw:qw, flip:flip, zu:zu, qaux:qaux, aaux:aaux, falta:!qaux || !aaux || !info.aux,
        hiztuna:rolak[0] || (ps.some(function(p){ return p.lemma === 'lagun'; }) ? 'Miren' : 'lagun'), testua:M.testua(erantzuna), galderaTestua:M.testua(galdera).replace(/\.$/, '?') };
    }
    /* comprobar la respuesta: con fichas (lista de las elegidas) o escrita */
    function erantzunaZuzendu(G, fitxak){
      var P = fitxak, ms = [];
      if (!P.length) return null;
      var bad = P.filter(function(t){ return !t.ok; });
      if (bad.length) return { ok:false, mezuak:bad.map(function(t){ return t.why; }), mota:'fitxa' };
      if (P.length === 1 && P[0].rola === 'fokua') return { ok:true, laburra:true, mezuak:['Respuesta corta: «' + cap(P[0].form) + '.» Vale en una conversación: el foco basta, lo demás ya lo dijo la pregunta.'] };
      var vi = P.findIndex(function(t){ return t.rola === 'aditza'; }), fi = P.findIndex(function(t){ return t.rola === 'fokua'; }), ai = P.findIndex(function(t){ return t.rola === 'aux'; });
      if (fi < 0) return { ok:false, mezuak:['Falta lo que pregunta «' + G.qw + '?»: ' + G.erantzuna[0].form + '.'], mota:'fokua' };
      if (vi < 0 || ai < 0) return { ok:false, mezuak:['Falta el verbo o el auxiliar (' + G.erantzuna[1].form + ' ' + G.aaux + ').'], mota:'aux' };
      if (ai !== vi + 1) return { ok:false, mezuak:['En una frase afirmativa el auxiliar va justo después del verbo: «' + G.erantzuna[1].form + ' ' + G.aaux + '».'], mota:'ordena' };
      if (fi !== vi - 1) return { ok:false, mezuak:['Galdegaia: «' + P[fi].form + '» responde a «' + G.qw + '?», así que va justo antes del verbo.'], mota:'fokua' };
      return { ok:true, mezuak:['«' + cap(P.map(function(t){ return t.form; }).join(' ')) + '.» El foco (' + P[fi].form + ') va antes del verbo' + (G.flip ? ' y el auxiliar pasa de la pregunta a ti (' + G.aaux + ')' : '') + '.'] };
    }
    function tokenak(s){ return String(s || '').toLowerCase().replace(/[¿?¡!.,;:«»"()]/g, ' ').split(/\s+/).filter(Boolean); }
    function idatziaZuzendu(G, testua){
      var toks = tokenak(testua); if (!toks.length) return null;
      var byForm = {}; G.fitxak.forEach(function(f){ if (!byForm[f.form.toLowerCase()]) byForm[f.form.toLowerCase()] = f; });
      var aukeratuak = [], arrotzak = [];
      /* verbos de varias palabras (lo egin, hitz egin): se juntan antes de buscar */
      var tt = [];
      for (var i = 0; i < toks.length; i++){
        var j = Math.min(toks.length, i + 3), hit = null;
        for (; j > i + 1; j--){ var w = toks.slice(i, j).join(' '); if (byForm[w]){ hit = w; break; } }
        if (hit){ tt.push(hit); i = j - 1; } else tt.push(toks[i]);
      }
      tt.forEach(function(t){
        var f = byForm[t];
        if (f){ aukeratuak.push(f); return; }
        var fe = G.erantzuna[0].w != null ? ent(G.erantzuna[0].w) : null, beste = fe ? M.formak(fe).find(function(p){ return p.form.toLowerCase() === t; }) : null;
        if (beste){ aukeratuak.push({ form:t, ok:false, why:'«' + t + '» es ' + beste.lbl + ' de «' + fe.eu + '», pero la pregunta «' + G.qw + '?» pide ' + L[G.erantzuna[0].kasua] + ' (' + G.erantzuna[0].form + ').' }); return; }
        var ax = auxIrakurketak(t)[0];
        if (ax){ aukeratuak.push({ form:t, ok:false, why:'«' + t + '» es ' + auxAzalpena(ax) + '; aquí hace falta «' + G.aaux + '».' }); return; }
        arrotzak.push(t);
      });
      var r = erantzunaZuzendu(G, aukeratuak) || { ok:false, mezuak:['No reconozco ninguna palabra de la respuesta.'] };
      if (arrotzak.length){ r.ok = false; r.mezuak = r.mezuak.concat(['No encaja en esta respuesta: ' + arrotzak.map(function(x){ return '«' + x + '»'; }).join(', ') + '. Usa las palabras de la frase.']); }
      return r;
    }

    /* preguntas reales de Mintzamena */
    var GALDERA_K = [['zertarako', null], ['zergatik', null], ['zenbatek', null], ['zenbat', 'zenbat'], ['norekin', 'norekin'], ['norentzat', 'norentzat'], ['noren', 'noren'], ['nondik', 'nondik'], ['nongoa', 'nongo'], ['nongo', 'nongo'], ['nora', 'nora'], ['non', 'non'], ['noiz', 'denbora'], ['nori', 'nori'], ['nork', 'nork'], ['nor', 'nor'], ['zer', 'nor'], ['zein', 'zein'], ['nola', 'nola'], ['nolakoa', 'nola']];
    function galderaMota(eu){
      var toks = tokenak(eu);
      if (toks.indexOf('al') >= 0) return { hitza:null, kasua:'baiez' };   // «Pentsatu al duzue…?»: de sí o no
      for (var i = 0; i < toks.length; i++){ var g = GALDERA_K.find(function(x){ return x[0] === toks[i]; }); if (g) return { hitza:g[0], kasua:g[1] }; }
      return { hitza:null, kasua:'baiez' };
    }
    function mzGalderak(MZ, sitIds){
      var out = [];
      (MZ && MZ.b || []).forEach(function(b){ b.s.forEach(function(s){
        if (sitIds.indexOf(s.id) < 0) return;
        s.z.forEach(function(z){ (z.w ? [] : z.r || []).forEach(function(r){
          if (!Array.isArray(r)) return;
          var eu = String(r[1]).split('\n')[0], es = String(r[0]).split('\n')[0];
          if (!/\?\s*$/.test(eu) || /[{}]/.test(eu) || eu.split('?').length > 2) return;
          out.push({ sit:s.id, sitEu:s.eu, es:es, eu:eu, mota:galderaMota(eu), p:s.p });
        }); });
      }); });
      return out;
    }
    var BIGARRENA = { '2s':1, '2p':1 };
    function mzZuzendu(g, testua){
      var t = String(testua || '').trim(); if (!t) return null;
      var an = TL.analizatuEsaldia(t), ms = [], ok = true, k = g.mota.kasua;
      an.akatsak.forEach(function(a){ ms.push({ m:'bad', t:a }); ok = false; });
      var toks = tokenak(t), labur = toks.length <= 3 && !an.osoa.some(function(p){ return p.mota === 'aux'; });
      if (k === 'baiez'){ if (!/^(bai|ez)\b/.test(toks[0] || '') && !an.osoa.some(function(p){ return p.mota === 'aux'; })) ms.push({ m:'info', t:'Es una pregunta de sí o no: se suele empezar por «bai» o «ez», o repetir el verbo.' }); }
      else if (k && k !== 'zenbat' && k !== 'zein' && k !== 'nola'){
        var has = an.osoa.some(function(p){ return p.kasua === k || (k === 'nor' && (p.kasua === 'mugagabe' || p.zenb === 'mg' || p.mota === 'adj')) || (k === 'denbora' && (p.lbl === 'AV1' || p.lbl === 'AV2' || /^(gaur|bihar|atzo|egunero|orain|gero)$/.test(String(p.form).toLowerCase()) || p.kasua === 'non')); });
        if (!has){ ms.push({ m:'bad', t:'La pregunta es «' + g.mota.hitza + '?»: la respuesta tiene que llevar ' + (k === 'denbora' ? 'un cuándo' : L[k]) + '.' }); ok = false; }
        else ms.push({ m:'ok', t:'Responde a «' + g.mota.hitza + '?» con ' + (k === 'denbora' ? 'un cuándo' : L[k]) + '.' });
      }
      /* la pregunta va a ti (zu, zuek): la respuesta, en primera persona */
      var qAux = tokenak(g.eu).map(function(x){ return auxIrakurketak(x)[0]; }).filter(Boolean)[0];
      var aAux = an.osoa.filter(function(p){ return p.mota === 'aux'; }).map(function(p){ return auxIrakurketak(p.form)[0]; }).filter(Boolean)[0];
      if (qAux && aAux){
        var who = function(r){ return [r.NORK, r.NOR, r.NORI].filter(Boolean); };
        if (who(qAux).some(function(p){ return BIGARRENA[p]; }) && who(aAux).some(function(p){ return BIGARRENA[p]; })){ ms.push({ m:'bad', t:'La pregunta va a ti (' + qAux.form + '): al responder, el auxiliar pasa a la primera persona (ni / gu), no «' + aAux.form + '».' }); ok = false; }
      }
      if (an.ezezagunak.length) ms.push({ m:'info', t:'No están en el Hiztegia: ' + an.ezezagunak.map(function(x){ return '«' + x.text + '»'; }).join(', ') + ' (el análisis no las tiene en cuenta).' });
      if (labur && ok && k !== 'baiez') ms.push({ m:'info', t:'Respuesta corta: vale en una conversación.' });
      if (!an.akatsak.length && an.osoa.some(function(p){ return p.mota === 'aux'; })) ms.push({ m:'ok', t:'El análisis no encuentra errores de concordancia.' });
      return { ok:ok, mezuak:ms, an:an };
    }

    /* ═════════ 3 · Gidoia: guiones de Mintzamena, bloques y Sortu ═════════ */
    var GIDOIAK = [
      { id:'jatetxea', eu:'Jatetxean', es:'en el restaurante', ic:'🍽️', eszena:'jatetxea', s:['j01', 'j02', 'j03', 'j04', 'j05', 'j06', 'j07', 'j08', 'j09', 'j10'], oharra:'Las diez situaciones de «Jatetxeak, tabernak eta kafetegiak» de Mintzamena, en el orden del libro.' },
      { id:'denda', eu:'Dendan', es:'en la tienda', ic:'🛒', eszena:'denda', s:['o01', 'd01', 'o09', 'd20', 'o08'], oharra:'Cinco situaciones de Mintzamena (saludar, en la tienda de alimentación, medidas, en la caja, dar las gracias); el orden es ⚠ Claude.' }
    ];
    function sitBilatu(MZ, id){ var r = null; (MZ && MZ.b || []).forEach(function(b){ b.s.forEach(function(s){ if (s.id === id) r = s; }); }); return r; }
    function etapak(MZ, gId){ var g = GIDOIAK.find(function(x){ return x.id === gId; }) || GIDOIAK[0]; return g.s.map(function(id){ return sitBilatu(MZ, id); }).filter(Boolean); }
    /* las filas de una situación: frases (con sus variantes) y casillas de sustitución */
    function errenkadak(sit){
      var out = [];
      sit.z.forEach(function(z){
        if (z.w) return;
        (z.r || []).forEach(function(r){
          if (Array.isArray(r)) out.push({ es:String(r[0]), eu:String(r[1]), variantes:String(r[1]).split('\n').map(function(x){ return x.trim(); }).filter(Boolean), mota:'esaldia', x:r.x || null });
          else if (r.f) out.push({ es:r.f[0], eu:r.f[1], mota:'ordezkatu', o:r.o || [] });
        });
      });
      return out;
    }
    /* palabras de la situación que no están en el Hiztegia (los bloques que faltan) */
    function faltaHiztegian(sit){
      var s = {};
      errenkadak(sit).forEach(function(r){
        var t = r.mota === 'ordezkatu' ? r.eu.replace(/\{(\d)\}/g, function(m, i){ var o = r.o[+i]; return o && o[0] ? String(o[0][1]).split(' / ')[0] : ''; }) : r.variantes[0];
        t.split(/(?<=[.?!])\s+/).forEach(function(x){ if (!x.trim()) return; TL.analizatuEsaldia(x).ezezagunak.forEach(function(z){ var w = z.text.toLowerCase().replace(/[^a-zñüç'-]/g, ''); if (w && w.length > 1) s[w] = (s[w] || 0) + 1; }); });
      });
      return Object.keys(s).sort(function(a, b){ return s[b] - s[a] || a.localeCompare(b); });
    }
    /* frases que se pueden practicar: las de una sola variante, sin huecos ni alternativas con barra */
    function praktikak(sit){ return errenkadak(sit).filter(function(r){ return r.mota === 'esaldia' && !r.x && r.variantes.length === 1 && !/ \/ /.test(r.eu) && tokenak(r.eu).length >= 2 && tokenak(r.eu).length <= 14; }); }
    /* comparar lo escrito con la frase de Mintzamena, palabra a palabra (a/b = cualquiera de las dos) */
    function konparatu(eredua, testua){
      var a = tokenak(eredua), b = tokenak(testua);
      var eq = function(x, y){ return x.split('/').indexOf(y) >= 0; };
      var n = a.length, m = b.length, D = [];
      for (var i = 0; i <= n; i++){ D[i] = []; for (var j = 0; j <= m; j++) D[i][j] = i === 0 || j === 0 ? 0 : 0; }
      for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) D[i][j] = eq(a[i - 1], b[j - 1]) ? D[i - 1][j - 1] + 1 : Math.max(D[i - 1][j], D[i][j - 1]);
      var out = []; i = n; j = m;
      while (i > 0 || j > 0){
        if (i > 0 && j > 0 && eq(a[i - 1], b[j - 1])){ out.unshift({ t:b[j - 1], op:'=' }); i--; j--; }
        else if (j > 0 && (i === 0 || D[i][j - 1] >= D[i - 1][j])){ out.unshift({ t:b[j - 1], op:'+' }); j--; }
        else { out.unshift({ t:a[i - 1].split('/')[0], op:'-' }); i--; }
      }
      var okN = out.filter(function(x){ return x.op === '='; }).length;
      return { ok:okN === n && okN === m, diff:out, asmatuak:okN, guztira:n };
    }
    /* Sortu: una palabra de la escena y un caso; el caso, el más débil de las capas abiertas */
    var SORTU_K = { 1:['nor', 'nork', 'nori', 'noren', 'non', 'nora', 'nondik'], 2:['norekin', 'norentzat', 'nongo', 'norengan'], 3:['norengana', 'norengandik'] };
    var LEKU_K = { non:1, nora:1, nondik:1, nongo:1, norako:1 }, BIZI_K = { norengan:1, norengana:1, norengandik:1, nork:1, nori:1, norekin:1, norentzat:1 };   // quien hace, recibe o acompaña: personas
    function sortuHitzak(gId){
      var g = GIDOIAK.find(function(x){ return x.id === gId; }) || GIDOIAK[0], sc = eszena(g.eszena);
      var ws = sc.hitzak.concat(sc.lekua, sc.rolak, K.familia);
      return uniq(ws.map(function(w){ return lem(w, 'iz'); })).map(ent).filter(function(e){ return e && e.forms && e.forms.sg; });
    }
    function sortuGaldera(gId, pisua, geruzak, rnd, aurrekoa){
      rnd = rnd || Math.random;
      var ks = []; for (var c = 1; c <= geruzak; c++) ks = ks.concat(SORTU_K[c]);
      var max = Math.max.apply(null, ks.map(pisua));
      var pool = ks.filter(function(k){ return pisua(k) >= max - .001; });
      if (aurrekoa && pool.length > 1) pool = pool.filter(function(k){ return k !== aurrekoa.k; });
      var k = pool[Math.floor(rnd() * pool.length)];
      var hs = sortuHitzak(gId).filter(function(e){ var b = bizia(e); return LEKU_K[k] ? !b : BIZI_K[k] ? b : true; }).filter(function(e){ return erantzunak(e, k).length; });
      if (aurrekoa && hs.length > 1) hs = hs.filter(function(e){ return e.id !== aurrekoa.e.id; });
      var e = hs[Math.floor(rnd() * hs.length)];
      return { e:e, k:k, erantzunak:erantzunak(e, k), zergatik:max > 0 ? L[k] + ' es ahora tu caso más débil (peso ' + (Math.round(max * 10) / 10) + '), por eso sale.' : 'Todos los pesos están a cero: la red elige al azar entre las capas abiertas.' };
    }
    function erantzunak(e, k){ return uniq(M.formak(e).filter(function(p){ return p.kasua === k && (p.zenb || 'sg') === 'sg'; }).map(function(p){ return p.form.toLowerCase(); })); }
    function sortuZuzendu(G, testua){
      var v = String(testua || '').trim().toLowerCase(); if (!v) return null;
      if (G.erantzunak.indexOf(v) >= 0) return { ok:true, mezua:'✓ ' + v + ' (' + G.e.eu + ' + ' + L[G.k] + ').' };
      var o = M.formak(G.e).find(function(p){ return p.form.toLowerCase() === v; });
      return { ok:false, mezua:'«' + v + '»' + (o ? ' es ' + o.lbl + ' de «' + G.e.eu + '».' : ' no es una forma de «' + G.e.eu + '».') + ' Era «' + G.erantzunak[0] + '».' };
    }
    function geruzaDe(k){ for (var c = 1; c <= 3; c++) if (SORTU_K[c].indexOf(k) >= 0) return c; return 1; }
    /* una pregunta concreta de Sortu (para el repaso de lo fallado) */
    function sortuItema(eId, k, zergatik){ var e = ent(eId); if (!e) return null; var er = erantzunak(e, k); return er.length ? { e:e, k:k, erantzunak:er, zergatik:zergatik || '' } : null; }

    /* ── Probatu también con las casillas de sustitución: una fila por opción, con sus alternativas «a / b» ── */
    function praktikakOsoak(sit){
      var out = praktikak(sit).map(function(r){ return { id:sit.id + '|' + r.eu, es:r.es, eu:r.eu, variantes:[r.eu] }; });
      errenkadak(sit).forEach(function(r){
        if (r.mota !== 'ordezkatu' || !r.o || r.o.length !== 1 || (r.eu.match(/\{\d\}/g) || []).length !== 1) return;
        r.o[0].forEach(function(op){
          var alts = String(op[1]).split(' / ').map(function(x){ return x.trim(); }).filter(Boolean);
          var vs = alts.map(function(a){ return r.eu.replace('{0}', a); });
          if (tokenak(vs[0]).length > 14) return;
          out.push({ id:sit.id + '|' + r.eu + '|' + op[1], es:r.es.replace('{0}', op[0]), eu:vs.join(' / '), variantes:vs, ordezkatu:true });
        });
      });
      return out;
    }
    /* comparar con la mejor de varias variantes */
    function konparatuOnena(variantes, testua){
      var best = null;
      variantes.forEach(function(v){ var r = konparatu(v, testua); r.eredua = v; if (!best || r.ok || (!best.ok && r.asmatuak - r.diff.length / 100 > best.asmatuak - best.diff.length / 100)) if (!best || !best.ok) best = r; });
      return best;
    }

    /* ═════════ Elkarrizketa osoa: una conversación entera de la escena ═════════
       agurra (Mintzamena o01) → turnos que genera el motor con palabras de la escena (zu → ni) →
       eskerrak (Mintzamena o08) → «Ez horregatik. Agur!» */
    function formulak(MZ, sitId){ var s = sitBilatu(MZ, sitId); if (!s) return []; var out = []; errenkadak(s).forEach(function(r){ if (r.mota === 'esaldia') r.variantes.forEach(function(v){ out.push({ eu:v, es:r.es }); }); }); return out; }
    function formulaZuzendu(aukerak, testua, baztertu){
      var t = String(testua || '').trim(); if (!t) return null;
      var ok = aukerak.filter(function(a){ return !(baztertu || []).some(function(b){ return tokenak(b).join(' ') === tokenak(a.eu).join(' '); }); });
      var r = konparatuOnena(ok.map(function(a){ return a.eu; }), t);
      return { ok:!!(r && r.ok), eredua:r ? r.eredua : '', diff:r ? r.diff : [], aukerak:ok };
    }
    function elkarrizketaOsoa(MZ, scId, rnd, o){
      rnd = rnd || Math.random; o = o || {};
      var sc = eszena(scId), n = o.txandak || 4, txandak = [], erabiliak = {}, kasuak = {};
      for (var i = 0; i < 80 && txandak.length < n; i++){
        var st = berria(sc.id, rnd, { prot:o.prot }), ad = String(st.aditza) + st.markoa;
        if (erabiliak[ad] && i < 60) continue;
        var aukerak = argudioak(eraiki(st).piezak).map(gakoaDe).filter(function(k){ return k !== 'denbora'; });
        var hautagaiak = aukerak.filter(function(k){ return !kasuak[k]; });
        var k = (hautagaiak.length ? hautagaiak : aukerak)[Math.floor(rnd() * Math.max(1, (hautagaiak.length ? hautagaiak : aukerak).length))];
        if (!k) continue;
        var G = galdetu(st, { kasua:k, zu:true });
        if (G.falta) continue;
        G.st = st; txandak.push(G); erabiliak[ad] = 1; kasuak[k] = (kasuak[k] || 0) + 1;
      }
      var hiztuna = sc.rolak[0] || 'lagun';
      var agurrak = formulak(MZ, 'o01'), eskerrak = formulak(MZ, 'o08');
      var agurra = agurrak.find(function(a){ return /egun on/i.test(a.eu); }) || agurrak[0];
      return { eszena:sc.id, hiztuna:hiztuna, agurra:agurra, agurrak:agurrak, eskerrak:eskerrak,
        erantzuna:eskerrak.find(function(a){ return /horregatik/i.test(a.eu); }) || null, txandak:txandak };
    }

    return { ent:ent, bizia:bizia, pieza:pieza, ADITZAK:ADITZAK,
      galderaAukerak:galderaAukerak, galdetu:galdetu, galdetzailea:galdetzailea, erantzunaZuzendu:erantzunaZuzendu, idatziaZuzendu:idatziaZuzendu, gakoaDe:gakoaDe,
      galderaMota:galderaMota, mzGalderak:mzGalderak, mzZuzendu:mzZuzendu,
      GIDOIAK:GIDOIAK, etapak:etapak, errenkadak:errenkadak, faltaHiztegian:faltaHiztegian, praktikak:praktikak, konparatu:konparatu,
      SORTU_K:SORTU_K, sortuHitzak:sortuHitzak, sortuGaldera:sortuGaldera, sortuZuzendu:sortuZuzendu, geruzaDe:geruzaDe, tokenak:tokenak,
      sortuItema:sortuItema, praktikakOsoak:praktikakOsoak, konparatuOnena:konparatuOnena, formulak:formulak, formulaZuzendu:formulaZuzendu, elkarrizketaOsoa:elkarrizketaOsoa, markoak:markoak, eszenakoAditzak:eszenakoAditzak, eredua:eredua, taldeak:taldeak, hutsuneak:hutsuneak,
      hasiera:hasiera, eraiki:eraiki, ebaluatu:ebaluatu, testua:testua, ona:ona, aldaera:aldaera, berria:berria, HAUSTURAK:HAUSTURAK, hautsi:hautsi, hausturak:hausturak,
      auxIrakurketak:auxIrakurketak, auxAzalpena:auxAzalpena, auxZuzendu:auxZuzendu, PERS_LBL:PERS_LBL, PERS_NORK:PERS_NORK, PERS_NORI:PERS_NORI, BIZI:BIZI };
  }

  root.SAREA_MZ = { sortu:sortu };
})(typeof window !== 'undefined' ? window : globalThis);
