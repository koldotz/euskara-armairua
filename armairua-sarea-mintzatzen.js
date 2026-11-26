/* ══ Armairua · Sarea mintzatzen — interfaz ═══════════════════════════════════
   1 · Esaldia: escena, tiempo y verbo → huecos del marco → la frase con el
       auxiliar como espejo (hilos de cada argumento a la persona que marca) →
       variantes y frases nuevas del motor, errores típicos para romperla y «Zuk
       osatu» para escribir tú el auxiliar.
   2 · Elkarrizketa: la frase de la pestaña 1 se vuelve pregunta por el hueco que
       elijas (zu → ni, foco antes del verbo, respuesta corta), con fichas o
       escribiendo; y preguntas reales de Mintzamena para responder libremente.
   3 · Gidoia: las situaciones de Mintzamena en orden, sus frases y las palabras
       que faltan en el Hiztegia; «Probatu» para escribir sus frases y «Sortu»,
       que pregunta por el caso más débil (pesos compartidos, armairua-pisuak.js).
   Los fallos suben los pesos de «euskara-pisuak» y los de frase van a Nire akatsak.
   Lo elegido se guarda en «euskara-sarea-mintzatzen», que viaja con el perfil.
   La primera vez toma la escena, el protagonista y el tiempo del contexto activo
   de Buruko neurona. La lógica sin DOM está en armairua-sarea-mintzatzen-motorra.js.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var KEY = 'euskara-sarea-mintzatzen';
  var K = window.BURUKO_NEURONA, M = null, TL = null, S = null, ST = null, MZ = window.A1_MINTZAMENA || null;
  var VIEWS = ['esaldia', 'elkarrizketa', 'gidoia'];
  var KS = { kasua:null, zu:true, modua:'fitxak', aukeratuak:[], emaitza:null, ikusi:false };
  var MQ = { taldea:null, i:0, emaitza:null, sorta:null }, GP = { row:null, emaitza:null, ikusi:false }, SG = { g:null, emaitza:null, pista:0, errepasoa:null };
  var EO = null;   // Elkarrizketa osoa: { E, urratsa, log:[], ondo, guztira }
  var PIS = window.PISUAK || { huts:function(){}, ondo:function(){}, pisua:function(){ return 0; }, garbitu:function(){} };
  function akatsa(eu, es){ try { if (window.AKATSAK && AKATSAK.fail) AKATSAK.fail('Sarea mintzatzen', eu, es); } catch (e) {} }
  function auxGaia(fr){ return fr === 'dio' || fr === 'nori' ? 13 : fr === 'nor' ? 9 : 10; }
  var HAUTS = null, ZUK = false, ZUK_ERANTZUNA = null;
  var $ = function(id){ return document.getElementById(id); };
  function el(t, c, x){ var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var CC = { nor:'c-nor', nork:'c-nork', nori:'c-nori', noren:'c-noren', norentzat:'c-noren', norekin:'c-norekin',
    non:'c-leku', nora:'c-leku', nondik:'c-leku', nongo:'c-leku', norako:'c-leku', norengan:'c-norengan', norengana:'c-norengan', norengandik:'c-norengan' };
  function ccOf(p){ if (!p) return 'c-other'; if (p.mota === 'aux') return 'c-aux'; if (p.mota === 'aditza') return 'c-verb'; return CC[p.kasua] || 'c-other'; }
  var SEED = Date.now() % 233280;
  function rnd(){ SEED = (SEED * 9301 + 49297) % 233280; return SEED / 233280; }

  /* ── estado guardado ── */
  function load(){ try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 1) return s; } catch (e) {} return null; }
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} }
  function bnTestuingurua(){
    try { var b = JSON.parse(localStorage.getItem('euskara-buruko-neurona') || 'null'); var c = b && b.tt && b.tt[b.aktiboa]; if (c) return { eszena:c.eszena, prot:c.prot, denbora:c.denbora }; } catch (e) {}
    return {};
  }
  function baliozkoa(st){
    try { if (!st || !S.ent(st.aditza) || S.markoak(S.ent(st.aditza)).indexOf(st.markoa) < 0) return false; if (!K.eszenak.some(function(s){ return s.id === st.eszena; })) return false; S.eraiki(st); return true; } catch (e) { return false; }
  }

  /* ── arranque ── */
  function boot(){
    fetch('bakarka-hiztegia.json').then(function(r){ if (!r.ok) throw new Error('bakarka-hiztegia.json'); return r.json(); }).then(function(hz){
      M = BN_MOTORRA.sortu({ hz:hz, katalogoa:K });
      TL = TESTU_LIBREA.sortu(M, K);
      S = SAREA_MZ.sortu(M, K, TL);
      var saved = load();
      ST = saved || { v:1, esaldia:null };
      if (!baliozkoa(ST.esaldia)) ST.esaldia = S.hasiera(bnTestuingurua());
      ST.sortu = ST.sortu || { zuzen:{}, denak:false };
      ST.sortu.n = ST.sortu.n || 0; ST.sortu.errepasoa = ST.sortu.errepasoa || [];
      ST.gidoia = ST.gidoia || { id:(S.GIDOIAK.find(function(g){ return g.eszena === ST.esaldia.eszena; }) || S.GIDOIAK[0]).id, etapa:0 };
      ST.eginak = ST.eginak || {};   // frases de Mintzamena escritas bien, por situación
      window.SM = { M:M, S:S, egoera:function(){ return ST; }, render:render, txanda:function(){ return KG; }, probatu:function(){ return GP.row; }, sortu:function(){ return SG.g; }, osoa:function(){ return EO; } };
      $('sm-loading').hidden = true; $('sm-app').removeAttribute('aria-busy');
      var dl = $('sm-aditzak'); S.ADITZAK.forEach(function(e){ var o = el('option'); o.value = e.eu; o.label = e.es; dl.appendChild(o); });
      wire(); wireK(); wireG(); window.addEventListener('hashchange', show); show();
    }).catch(function(e){ $('sm-loading').textContent = 'No se han podido cargar los datos (' + e.message + '). Abre la página con conexión una vez para que quede guardada sin conexión.'; });
  }
  window.ARMAIRUA_HASH_OK = function(h){ return VIEWS.indexOf(h) >= 0; };
  function vista(){ var v = (location.hash || '').slice(1); return VIEWS.indexOf(v) >= 0 ? v : 'esaldia'; }
  function show(){
    var v = vista();
    VIEWS.forEach(function(x){ $('v-' + x).hidden = x !== v; });
    document.querySelectorAll('nav.tabs a').forEach(function(a){ if (a.getAttribute('href') === '#' + v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (v === 'esaldia') render(); else if (v === 'elkarrizketa') renderK(); else renderG();
  }

  /* ── cambios ── */
  function aldatu(st, o){ ST.esaldia = st; HAUTS = null; ZUK_ERANTZUNA = null; KS.kasua = null; KS.aukeratuak = []; KS.emaitza = null; save(); render(o); }
  function wire(){
    $('sm-aldaera').onclick = function(){
      var r = S.aldaera(ST.esaldia, rnd);
      if (!r){ $('sm-gen').textContent = 'No hay otra variante que salga bien con esta frase.'; return; }
      var zer = r.zer === 'denbora' ? 'el tiempo' : r.zer === 'lek' ? 'el lugar' : 'el hueco ' + M.CASE_LBL[r.zer];
      aldatu(r.st, { gen:'El motor ha cambiado ' + zer + ', y el auxiliar se ha recalculado.', glow:r.zer });
    };
    $('sm-berria').onclick = function(){ var st = S.berria(ST.esaldia.eszena, rnd, { prot:bnTestuingurua().prot }); aldatu(st, { gen:'Frase nueva de la escena, generada por el motor.' }); };
    $('sm-zuk').onclick = function(){ ZUK = !ZUK; ZUK_ERANTZUNA = null; render(); if (ZUK){ var i = $('sm-zuk-in'); if (i) i.focus(); } };
    $('sm-zuk-go').onclick = zukEgiaztatu;
    $('sm-beste-go').onclick = besteAditza;
    $('sm-beste').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); besteAditza(); } });
    window.addEventListener('resize', function(){ requestAnimationFrame(wires); });
  }
  function besteAditza(){
    var v = $('sm-beste').value.trim().toLowerCase(), msg = $('sm-beste-msg');
    var e = S.ADITZAK.find(function(x){ return x.eu.toLowerCase() === v; });
    if (!e){ msg.textContent = v ? '«' + v + '» no está entre los verbos del Hiztegia con marco NOR, NOR-NORK, NOR-NORI o NOR-NORI-NORK.' : ''; return; }
    msg.textContent = ''; $('sm-beste').value = '';
    var st = S.hasiera({ eszena:ST.esaldia.eszena, aditza:e.id, denbora:ST.esaldia.denbora, prot:bnTestuingurua().prot });
    aldatu(st, { gen:'«' + e.eu + '» (' + e.es + ') no tiene patrón en esta escena: los huecos se llenan con lo más cercano.' });
  }
  function zukEgiaztatu(){
    var i = $('sm-zuk-in'); if (!i) return;
    var B = S.eraiki(ST.esaldia);
    ZUK_ERANTZUNA = { idatzia:i.value, r:S.auxZuzendu(i.value, B) };
    if (ZUK_ERANTZUNA.r){ if (ZUK_ERANTZUNA.r.ok) PIS.ondo('aux', auxGaia(B.info.fr)); else { PIS.huts('aux', auxGaia(B.info.fr)); akatsa(S.testua(B.piezak), 'Sarea mintzatzen · el auxiliar de la frase'); } }
    render();
  }

  /* ═════════ render ═════════ */
  function chip(txt, on, fn, title, small){
    var b = el('button', 'chip'); b.type = 'button'; b.setAttribute('aria-pressed', !!on); if (title) b.title = title;
    b.appendChild(document.createTextNode(txt)); if (small){ b.appendChild(document.createTextNode(' ')); b.appendChild(el('small', null, small)); }
    b.onclick = fn; return b;
  }
  function render(o){
    o = o || {};
    var st = ST.esaldia, sc = M.eszena(st.eszena), ve = S.ent(st.aditza);
    /* escena, tiempo, verbo, marco */
    var es = $('sm-eszena'); es.textContent = '';
    K.eszenak.forEach(function(s){ es.appendChild(chip(s.ic + ' ' + s.eu, s.id === st.eszena, function(){ aldatu(S.hasiera({ eszena:s.id, denbora:st.denbora, prot:bnTestuingurua().prot })); }, s.es + (s.iturria ? ' · ' + s.iturria : ''))); });
    var de = $('sm-denbora'); de.textContent = '';
    K.denbora.forEach(function(d){ de.appendChild(chip(d.id, d.id === st.denbora, function(){ var x = JSON.parse(JSON.stringify(st)); x.denbora = d.id; aldatu(x); }, d.es)); });
    var ad = $('sm-aditza'); ad.textContent = '';
    var lista = S.eszenakoAditzak(st.eszena), seen = {};
    lista.forEach(function(a){ var k = a.id + '|' + a.markoa; if (seen[k]) return; seen[k] = 1;
      ad.appendChild(chip(a.eu, a.id === st.aditza && a.markoa === st.markoa, function(){ aldatu(S.hasiera({ eszena:st.eszena, aditza:a.id, markoa:a.markoa, denbora:st.denbora, prot:bnTestuingurua().prot })); }, a.es, M.FR_LBL[a.markoa])); });
    if (!lista.some(function(a){ return a.id === st.aditza; })) ad.appendChild(chip(ve.eu, true, function(){}, ve.es + ' · otro verbo del Hiztegia', M.FR_LBL[st.markoa]));
    var mk = S.markoak(ve), mg = $('sm-markoa'); mg.textContent = '';
    $('sm-markoa-g').hidden = mk.length < 2;
    mk.forEach(function(f){ mg.appendChild(chip(M.FR_LBL[f], f === st.markoa, function(){ aldatu(S.hasiera({ eszena:st.eszena, aditza:st.aditza, markoa:f, denbora:st.denbora, prot:bnTestuingurua().prot })); })); });
    renderSlots(st);
    renderBidea(st, o);
    $('sm-gen').textContent = o.gen || '';
  }

  function aukera(id){ var e = S.ent(id); return e ? e.eu : String(id); }
  function renderSlots(st){
    var box = $('sm-slots'); box.textContent = '';
    S.hutsuneak(st).forEach(function(s){
      var d = el('div', 'slot'), kk = s.k === 'lek' ? (st.h.lek && S.bizia(S.ent(st.h.lek)) ? 'norengan' : 'non') : s.k;
      var h = el('b', CC[kk] || 'c-leku'); h.textContent = s.eu + ' '; h.appendChild(el('span', null, '· ' + s.es + (s.h ? ' (si quieres)' : ''))); d.appendChild(h);
      var sel = el('select'); sel.id = 'sm-h-' + s.k; sel.setAttribute('aria-label', s.eu + ' · ' + s.es);
      if (s.h){ var o0 = el('option', null, '—'); o0.value = ''; sel.appendChild(o0); }
      var cur = st.h[s.k] == null ? '' : String(st.h[s.k]), found = cur === '';
      s.taldeak.forEach(function(g){ if (!g.ids.length) return; var og = el('optgroup'); og.label = g.eu + ' · ' + g.es;
        g.ids.forEach(function(id){ var op = el('option', null, aukera(id)); op.value = String(id); if (String(id) === cur) found = true; og.appendChild(op); }); sel.appendChild(og); });
      if (!found){ var ox = el('option', null, aukera(cur)); ox.value = cur; sel.appendChild(ox); }
      sel.value = cur;
      sel.onchange = function(){ var x = JSON.parse(JSON.stringify(st)); if (sel.value === '') delete x.h[s.k]; else x.h[s.k] = sel.value; aldatu(x); };
      d.appendChild(sel);
      if (s.zenb && st.h.nor){
        var oe = S.ent(st.h.nor), seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Número del objeto');
        [['sg', 'bat · sg'], ['pl', 'asko · pl']].forEach(function(z){ var b = el('button', null, z[1]); b.type = 'button'; b.setAttribute('aria-pressed', (st.zenb || 'sg') === z[0]); b.disabled = !oe || S.bizia(oe);
          b.onclick = function(){ var x = JSON.parse(JSON.stringify(st)); x.zenb = z[0]; aldatu(x); }; seg.appendChild(b); });
        var r = el('div', 'row'); r.appendChild(seg); d.appendChild(r);
      }
      if (s.lek && st.h.lek){
        var seg2 = el('div', 'seg'); seg2.setAttribute('role', 'group'); seg2.setAttribute('aria-label', 'Caso del lugar');
        s.lek.forEach(function(k){ var b = el('button', null, M.CASE_LBL[k]); b.type = 'button'; b.setAttribute('aria-pressed', (st.lekK || 'non') === k);
          b.onclick = function(){ var x = JSON.parse(JSON.stringify(st)); x.lekK = k; aldatu(x); }; seg2.appendChild(b); });
        var r2 = el('div', 'row'); r2.appendChild(seg2); d.appendChild(r2);
      }
      if (s.oharra) d.appendChild(el('small', null, s.oharra));
      box.appendChild(d);
    });
  }

  function commonLen(a, b){ var i = 0; a = String(a).toLowerCase(); b = String(b).toLowerCase(); while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; }
  function renderBidea(st, o){
    var B = S.eraiki(st), info = B.info, H = null;
    var avail = info.aux ? S.hausturak(B) : [];
    if (HAUTS) H = (avail.find(function(h){ return h.id === HAUTS; }) || {}).r || null;
    if (!H) HAUTS = null;
    var ps = H ? H.piezak : B.piezak;
    /* cadena */
    var ch = $('sm-chain'); ch.textContent = '';
    function lk(small, big){ var d = el('div', 'lk'); d.appendChild(el('small', null, small)); d.appendChild(el('span', null, big)); ch.appendChild(d); }
    function ar(){ ch.appendChild(el('span', 'ar', '→')); }
    lk('noiz', info.d.id + ' · ' + info.d.es); ar();
    lk('aditzaren aspektua', info.d.aditza + ': ' + (info.vform || '—')); ar();
    lk('markoa', M.FR_LBL[info.fr]); ar();
    lk('laguntzailea · ' + (info.ald === 'lehen' ? 'iragana' : 'orainaldia'), ZUK && !(ZUK_ERANTZUNA && ZUK_ERANTZUNA.r && ZUK_ERANTZUNA.r.ok) ? '?' : (info.aux || '—'));
    /* frase */
    var pcs = $('sm-pcs'); pcs.textContent = '';
    var zukIrekia = ZUK && !H && info.aux && !(ZUK_ERANTZUNA && ZUK_ERANTZUNA.r && ZUK_ERANTZUNA.r.ok);
    ps.forEach(function(p, i){
      var d = el('div', 'pc ' + ccOf(p)); if (p.slot) d.dataset.slot = p.slot;
      if (H && i === H.txarra) d.classList.add('bad');
      if (o.glow && ((o.glow === 'lek' && p.kasua && !p.slot && p.mota === 'izena') || (p.slot && p.slot === M.CASE_LBL[o.glow]) || (o.glow === 'denbora' && p.lbl === 'denbora'))) d.style.outline = '2px solid var(--sea)';
      if (p.mota === 'aux' && zukIrekia){
        var inp = el('input'); inp.type = 'text'; inp.id = 'sm-zuk-in'; inp.setAttribute('aria-label', 'Escribe el auxiliar'); inp.autocomplete = 'off'; inp.setAttribute('autocapitalize', 'off'); inp.spellcheck = false;
        if (ZUK_ERANTZUNA) inp.value = ZUK_ERANTZUNA.idatzia;
        inp.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); zukEgiaztatu(); } });
        d.appendChild(inp);
      } else d.appendChild(el('span', 'f', p.form));
      var klbl = p.mota === 'aux' ? 'laguntzailea' : p.mota === 'aditza' ? 'aditza · ' + p.lbl : p.kasua ? M.CASE_LBL[p.kasua] + (p.zenb === 'pl' ? ' · pl' : '') : p.lbl;
      d.appendChild(el('span', 'k', klbl));
      if (p.kasua && p.lemma){ var suf = p.form.slice(commonLen(p.lemma, p.form)); d.appendChild(el('span', 's', p.lemma + (suf ? ' + -' + suf : ''))); }
      if (p.mota === 'aux' && !zukIrekia && !p.falta){
        var q = H && p.hautsia ? ((M.AUX[p.form] || [])[0] || {}) : info.q, mi = el('div', 'mirror');
        [['NORK', 'c-nork', S.PERS_NORK], ['NORI', 'c-nori', S.PERS_NORI], ['NOR', 'c-nor', S.PERS_LBL]].forEach(function(x){
          if (!q[x[0]] || (x[0] === 'NORK' && info.fr !== 'nork' && info.fr !== 'dio' && !(H && p.hautsia)) || (x[0] === 'NORI' && info.fr !== 'dio' && info.fr !== 'nori' && !(H && p.hautsia))) return;
          var t = el('i', x[1], x[0] + ' ' + x[2][q[x[0]]]); t.dataset.tag = x[0]; t.title = 'el auxiliar marca ' + x[0] + ' = ' + x[2][q[x[0]]]; mi.appendChild(t);
        });
        d.appendChild(mi);
      }
      pcs.appendChild(d);
    });
    $('sm-plain').textContent = zukIrekia ? '' : '«' + S.testua(ps) + '»';
    /* mensajes */
    var ms = $('sm-msgs'); ms.textContent = '';
    if (info.ate && !H){
      var g = info.ate, m = el('div', 'msg info');
      m.appendChild(document.createTextNode(g.e.eu + ' es una persona: ' + M.CASE_LBL[g.k] + ' no vale; la red baja por las capas de los casos.'));
      var Lr = el('div', 'layers');
      g.geruzak.forEach(function(x, i){ if (i) Lr.appendChild(el('span', 'ar', '→')); var s = el('span', 'ly'); s.appendChild(document.createTextNode('capa ' + (i + 1) + ' · ' + x[0] + ' ')); s.appendChild(el('b', null, x[1] ? x[1].form : '—')); Lr.appendChild(s); });
      m.appendChild(Lr); ms.appendChild(m);
    }
    if (info.falta.length) ms.appendChild(el('div', 'msg info', 'Falta la forma ' + info.falta.join(', ') + ' en el Hiztegia.'));
    if (!info.aux) ms.appendChild(el('div', 'msg info', 'Esta combinación (' + M.FR_LBL[info.fr] + ', ' + (info.ald === 'lehen' ? 'pasado' : 'presente') + ', ' + quien(info) + ') aún no está en las tablas de auxiliares del Hiztegia. Cambia una persona o el tiempo.'));
    if (H){ H.akatsak.forEach(function(a){ ms.appendChild(el('div', 'msg bad', a)); }); }
    else if (zukIrekia){
      if (ZUK_ERANTZUNA && ZUK_ERANTZUNA.r && !ZUK_ERANTZUNA.r.ok) ms.appendChild(el('div', 'msg bad', ZUK_ERANTZUNA.r.mezua));
      else ms.appendChild(el('div', 'msg info', 'Mira quién ocupa cada hueco (' + quien(info) + ') y el tiempo («' + info.d.id + '»), y escribe el auxiliar.'));
    }
    else if (info.aux){
      var ev = S.ebaluatu(B);
      if (ZUK && ZUK_ERANTZUNA && ZUK_ERANTZUNA.r && ZUK_ERANTZUNA.r.ok) ms.appendChild(el('div', 'msg ok', '✓ «' + info.aux + '»: ' + S.auxAzalpena({ fr:info.fr, ald:info.ald, NORK:info.q.NORK, NORI:info.q.NORI, NOR:info.q.NOR }) + '.'));
      if (ev.akatsak.length) ev.akatsak.forEach(function(a){ ms.appendChild(el('div', 'msg bad', a)); });
      else ms.appendChild(el('div', 'msg ok', 'El análisis del motor da la frase por buena.' + (ev.oharrak[0] ? ' ' + ev.oharrak[0] : '')));
    }
    $('sm-zuk').setAttribute('aria-pressed', ZUK); $('sm-zuk-box').hidden = !zukIrekia;
    /* romper */
    var br = $('sm-breaks'); br.textContent = '';
    avail.forEach(function(h){ br.appendChild(chip(h.eu, HAUTS === h.id, function(){ HAUTS = HAUTS === h.id ? null : h.id; render(); }, h.es)); });
    if (HAUTS){ var fix = el('button', 'btn small', '✓ Konpondu'); fix.type = 'button'; fix.onclick = function(){ HAUTS = null; render(); }; br.appendChild(fix); }
    $('sm-breaks-note').textContent = avail.length ? (H ? 'Rota con «' + HAUTS_EU(avail) + '»: la pieza en rojo y su hilo hasta el auxiliar. «Konpondu» la arregla.' : 'Solo salen los errores que el análisis detecta en esta frase.') : 'Esta frase no tiene roturas típicas que el análisis detecte.';
    requestAnimationFrame(wires);
  }
  function HAUTS_EU(avail){ var h = avail.find(function(x){ return x.id === HAUTS; }); return h ? h.eu : ''; }
  function quien(info){ var s = []; if (info.q.NORK && (info.fr === 'nork' || info.fr === 'dio')) s.push('NORK ' + S.PERS_NORK[info.q.NORK]); if (info.q.NORI && (info.fr === 'dio' || info.fr === 'nori')) s.push('NORI ' + S.PERS_NORI[info.q.NORI]); if (info.q.NOR) s.push('NOR ' + S.PERS_LBL[info.q.NOR]); return s.join(', '); }

  /* hilos del espejo: de cada argumento a su marca en el auxiliar */
  function wires(){
    var svg = $('sm-wires'), box = $('sm-sent'); if (!svg || $('v-esaldia').hidden) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var R = box.getBoundingClientRect();
    svg.setAttribute('width', box.scrollWidth); svg.setAttribute('height', box.scrollHeight);
    box.querySelectorAll('.mirror i').forEach(function(t){
      var src = box.querySelector('.pc[data-slot="' + t.dataset.tag + '"] .f'); if (!src) return;
      var a = src.getBoundingClientRect(), b = t.getBoundingClientRect();
      var x1 = a.left + a.width / 2 - R.left + box.scrollLeft, y1 = a.top - R.top, x2 = b.left + b.width / 2 - R.left + box.scrollLeft, y2 = b.top - R.top;
      var bad = src.parentNode.classList.contains('bad') || t.parentNode.parentNode.classList.contains('bad');
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), dd;
      if (b.top > a.bottom + 30){
        /* la marca está en una línea de más abajo (frase partida en el móvil): el hilo baja desde debajo de la pieza */
        var y0 = src.parentNode.getBoundingClientRect().bottom - R.top + 2, ym = (y0 + y2) / 2;
        dd = 'M' + x1 + ' ' + y0 + ' C ' + x1 + ' ' + ym + ', ' + x2 + ' ' + ym + ', ' + x2 + ' ' + (y2 - 1);
      } else {
        var top = Math.max(4, Math.min(y1, y2) - 16 - Math.abs(x2 - x1) * .03);
        dd = 'M' + x1 + ' ' + y1 + ' C ' + x1 + ' ' + top + ', ' + x2 + ' ' + top + ', ' + x2 + ' ' + (y2 - 1);
      }
      p.setAttribute('d', dd);
      p.setAttribute('fill', 'none'); p.setAttribute('stroke', bad ? 'var(--iron)' : getComputedStyle(t).color); p.setAttribute('stroke-width', bad ? 2 : 1.4);
      if (bad) p.setAttribute('stroke-dasharray', '5 4'); else p.setAttribute('opacity', '.75');
      svg.appendChild(p);
    });
  }

  /* ═════════ 2 · Elkarrizketa ═════════ */
  var QT = [['Nor? / Zer?', 'NOR', 'nor'], ['Nork? / Zerk?', 'NORK', 'nork'], ['Nori?', 'NORI', 'nori'], ['Noren?', 'NOREN', 'noren'], ['Norekin?', 'NOREKIN', 'norekin'], ['Norentzat?', 'NORENTZAT', 'norentzat'],
    ['Non?', 'NON', 'non'], ['Nora?', 'NORA', 'nora'], ['Nondik?', 'NONDIK', 'nondik'], ['Nongo?', 'NONGO', 'nongo'], ['Norengana?', 'NORENGANA', 'norengana'], ['Norengandik?', 'NORENGANDIK', 'norengandik'], ['Noiz?', 'denbora', 'denbora']];
  var KG = null;
  function mzTaldeak(){
    var out = S.GIDOIAK.map(function(g){ return { id:g.id, eu:g.eu, ic:g.ic, s:g.s }; });
    out.push({ id:'orokorra', eu:'Orokorrak', ic:'💬', s:['o02', 'o03', 'o04', 'o06', 'o09'] });
    return out;
  }
  function wireK(){
    $('k-berria').onclick = function(){ ST.esaldia = S.berria(ST.esaldia.eszena, rnd, { prot:bnTestuingurua().prot }); KS.kasua = null; kBerria(); save(); renderK(); };
    $('k-check').onclick = kEgiaztatu;
    $('k-reset').onclick = function(){ KS.aukeratuak = []; KS.emaitza = null; KS.ikusi = false; $('k-in').value = ''; renderK(); };
    $('k-show').onclick = function(){ KS.ikusi = !KS.ikusi; renderK(); };
    $('k-in').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); kEgiaztatu(); } });
    $('k-mz-go').onclick = mzEgiaztatu;
    $('k-mz-in').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); mzEgiaztatu(); } });
    $('eo-start').onclick = function(){ EO = { E:S.elkarrizketaOsoa(MZ, ST.esaldia.eszena, rnd, { prot:bnTestuingurua().prot }), urratsa:0, log:[], ondo:0, guztira:0 }; renderEo(); setTimeout(function(){ $('eo-in').focus(); }, 0); };
    $('eo-go').onclick = eoErantzun;
    $('eo-in').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); eoErantzun(); } });
    $('k-mz-next').onclick = function(){ MQ.i = (MQ.i + 1 + Math.floor(rnd() * 3)) % Math.max(1, (MQ.sorta || []).length); MQ.emaitza = null; $('k-mz-in').value = ''; renderMz(); };
  }
  function kBerria(){ KS.aukeratuak = []; KS.emaitza = null; KS.ikusi = false; var i = $('k-in'); if (i) i.value = ''; }
  function kEgiaztatu(){
    if (!KG || KG.falta) return;
    var r = KS.modua === 'idatzi' ? S.idatziaZuzendu(KG, $('k-in').value) : S.erantzunaZuzendu(KG, KS.aukeratuak);
    if (!r) return;
    KS.emaitza = r;
    var kk = KG.kasua === 'denbora' ? null : KG.kasua;
    if (r.ok){ if (kk) PIS.ondo(kk); }
    else {
      if (r.mota === 'aux' || (r.mezuak.join(' ').indexOf('auxiliar') >= 0 && r.mota === 'fitxa')) PIS.huts('aux', auxGaia(S.eraiki(ST.esaldia).info.fr)); else if (kk) PIS.huts(kk);
      akatsa(KG.testua, KG.galderaTestua);
    }
    renderK();
  }
  function bubble(box, ps, galdera){
    box.textContent = '';
    ps.forEach(function(p, i){ var t = p.form + (galdera && i === ps.length - 1 ? '?' : ''); if (i === 0) t = t.charAt(0).toUpperCase() + t.slice(1); var s = el('span', ccOf(p) + (p.mota === 'galdetzailea' ? ' gw' : ''), t); box.appendChild(s); });
  }
  function renderK(){
    var st = ST.esaldia;
    var qt = $('k-qt'); if (!qt.children.length) QT.forEach(function(x){ var d = el('div'); d.appendChild(el('b', null, x[0])); d.appendChild(el('small', CC[x[2]] || 'c-other', '→ ' + x[1])); qt.appendChild(d); });
    $('k-esaldia').textContent = '«' + S.testua(S.eraiki(st).piezak) + '»';
    var aukerak = S.galderaAukerak(st);
    if (!KS.kasua || !aukerak.some(function(p){ return S.gakoaDe(p) === KS.kasua; })){ var d0 = aukerak.find(function(p){ return p.kasua === 'nor' && !p.biz; }) || aukerak.find(function(p){ return p.kasua && p.kasua !== 'nork'; }) || aukerak[0]; KS.kasua = S.gakoaDe(d0); }
    KG = S.galdetu(st, { kasua:KS.kasua, zu:KS.zu });
    var ask = $('k-ask'); ask.textContent = '';
    aukerak.forEach(function(p){ var k = S.gakoaDe(p), b = chip((k === 'denbora' ? 'Noiz' : M.CASE_LBL[p.kasua]) + ' · ' + p.form, k === KS.kasua, function(){ KS.kasua = k; kBerria(); renderK(); }); b.classList.add(ccOf(p)); ask.appendChild(b); });
    var pe = $('k-pers'); pe.textContent = '';
    pe.appendChild(chip('zu → ni', KS.zu, function(){ KS.zu = true; kBerria(); renderK(); }, 'La pregunta va a ti y respondes en primera persona: duzu → dut'));
    pe.appendChild(chip('hura → hura', !KS.zu, function(){ KS.zu = false; kBerria(); renderK(); }, 'La pregunta y la respuesta hablan de otra persona'));
    var mo = $('k-modua'); mo.textContent = '';
    mo.appendChild(chip('Fitxak · fichas', KS.modua === 'fitxak', function(){ KS.modua = 'fitxak'; kBerria(); renderK(); }));
    mo.appendChild(chip('Idatzi · escribir', KS.modua === 'idatzi', function(){ KS.modua = 'idatzi'; kBerria(); renderK(); setTimeout(function(){ $('k-in').focus(); }, 0); }));
    $('k-who').textContent = KG.hiztuna;
    bubble($('k-q'), KG.galdera, true);
    var a = $('k-a'); a.textContent = '';
    if (KS.ikusi) bubble(a, KG.erantzuna, false);
    else if (KS.modua === 'fitxak'){
      if (!KS.aukeratuak.length) a.appendChild(el('span', 'lbl', 'toca las fichas en orden'));
      KS.aukeratuak.forEach(function(t){ a.appendChild(el('span', t.ok ? ccOf(t.p) : 'c-other', t.form)); });
    } else a.appendChild(el('span', 'lbl', 'escribe abajo y pulsa «Egiaztatu»'));
    var tl = $('k-tiles'); tl.textContent = ''; tl.hidden = KS.modua !== 'fitxak';
    if (KS.modua === 'fitxak'){
      var seed = KG.fitxak.length * 7 + KG.galdera.length, tiles = KG.fitxak.slice();
      for (var i = tiles.length - 1; i > 0; i--){ seed = (seed * 9301 + 49297) % 233280; var j = Math.floor(seed / 233280 * (i + 1)); var tt = tiles[i]; tiles[i] = tiles[j]; tiles[j] = tt; }
      tiles.forEach(function(t){ var b = el('button', 'tile ' + (t.p ? ccOf(t.p) : 'c-other'), t.form); b.type = 'button'; b.disabled = KS.aukeratuak.indexOf(t) >= 0; b.onclick = function(){ KS.aukeratuak.push(t); KS.emaitza = null; renderK(); }; tl.appendChild(b); });
    }
    $('k-write').hidden = KS.modua !== 'idatzi';
    $('k-show').textContent = KS.ikusi ? 'Ezkutatu' : 'Ikusi erantzuna';
    var res = $('k-res'); res.textContent = '';
    if (KG.falta) res.appendChild(el('div', 'msg info', 'Con estas personas y este tiempo el auxiliar no está en las tablas del Hiztegia. Cambia la frase o elige «hura → hura».'));
    if (KS.emaitza) KS.emaitza.mezuak.forEach(function(m){ res.appendChild(el('div', 'msg ' + (KS.emaitza.ok ? 'ok' : 'bad'), m)); });
    if (KS.ikusi) res.appendChild(el('div', 'msg info', 'Modelo: «' + KG.testua + '»' + (KG.flip ? ' — la pregunta va a ti (' + KG.qaux + '), así que respondes con ' + KG.aaux + '.' : '') + ' También vale la respuesta corta: «' + KG.erantzuna[0].form + '».'));
    renderMz(); renderEo();
  }
  /* pasos: 0 = saludo, 1..n = preguntas del motor, n+1 = dar las gracias, n+2 = fin */
  function eoGaldera(){
    var E = EO.E, n = E.txandak.length, u = EO.urratsa;
    if (u === 0) return { hiztuna:E.agurra.eu, oharra:'Saluda tú también.' };
    if (u <= n){ var G = E.txandak[u - 1]; return { G:G }; }
    if (u === n + 1) return { hiztuna:null, oharra:'Da las gracias para despedirte.' };
    return null;
  }
  function renderEo(){
    var log = $('eo-log'); log.textContent = '';
    $('eo-start').textContent = EO ? '↻ Beste elkarrizketa bat' : '▶ Hasi elkarrizketa';
    if (!EO){ $('eo-write').hidden = true; $('eo-n').textContent = ''; return; }
    var E = EO.E;
    function turn(who, content, me){ var d = el('div', 'turn'); d.appendChild(el('span', 'who', who)); var b = el('div', 'bubble' + (me ? ' me' : '')); if (typeof content === 'string') b.textContent = content; else bubble(b, content, true); d.appendChild(b); log.appendChild(d); }
    EO.log.forEach(function(x){
      if (x.hiztuna) turn(E.hiztuna, x.hiztuna); else if (x.G) turn(E.hiztuna, x.G.galdera);
      turn('zu', x.erantzuna, true);
      x.mezuak.forEach(function(m){ log.appendChild(el('div', 'note ' + (x.ok ? 'ok' : 'bad'), m)); });
      if (!x.ok && x.eredua) log.appendChild(el('div', 'note info', 'Por ejemplo: «' + x.eredua + '»'));
    });
    var q = eoGaldera();
    if (q){
      if (q.hiztuna) turn(E.hiztuna, q.hiztuna); else if (q.G) turn(E.hiztuna, q.G.galdera);
      if (q.oharra) log.appendChild(el('div', 'note info', q.oharra));
      $('eo-write').hidden = false; $('eo-in').value = '';
    } else {
      turn(E.hiztuna, (E.erantzuna ? E.erantzuna.eu + ' ' : '') + 'Agur!');
      var sm = el('div', 'sum', EO.ondo + ' de ' + EO.guztira + ' respuestas bien.' + (EO.ondo === EO.guztira ? ' Zorionak!' : ' Los fallos han subido sus casos en tu cuenta de fallos.'));
      log.appendChild(sm); $('eo-write').hidden = true;
    }
    $('eo-n').textContent = q ? 'Paso ' + (EO.urratsa + 1) + ' de ' + (E.txandak.length + 2) : '';
    log.scrollTop = log.scrollHeight;
  }
  function eoErantzun(){
    if (!EO) return; var q = eoGaldera(); if (!q) return;
    var v = $('eo-in').value.trim(); if (!v) return;
    var E = EO.E, n = E.txandak.length, u = EO.urratsa, r, x = { erantzuna:v, mezuak:[] };
    if (u === 0){ r = S.formulaZuzendu(E.agurrak, v); x.hiztuna = E.agurra.eu; x.ok = r.ok; x.mezuak = [r.ok ? '✓ Saludo de Mintzamena.' : 'Un saludo de Mintzamena: ' + E.agurrak.slice(0, 4).map(function(a){ return '«' + a.eu + '»'; }).join(', ') + '…']; }
    else if (u <= n){ var G = q.G; r = S.idatziaZuzendu(G, v); x.G = G; x.ok = r.ok; x.mezuak = r.mezuak; x.eredua = G.testua;
      var kk = G.kasua === 'denbora' ? null : G.kasua; if (r.ok){ if (kk) PIS.ondo(kk); } else { if (kk) PIS.huts(kk); akatsa(G.testua, G.galderaTestua); } }
    else { r = S.formulaZuzendu(E.eskerrak, v, E.erantzuna ? [E.erantzuna.eu] : []); x.hiztuna = null; x.ok = r.ok; x.mezuak = [r.ok ? '✓ Eskerrak.' : 'Para dar las gracias: ' + r.aukerak.slice(0, 3).map(function(a){ return '«' + a.eu + '»'; }).join(', ') + '.']; }
    EO.log.push(x); EO.guztira++; if (x.ok) EO.ondo++; EO.urratsa++;
    renderEo(); setTimeout(function(){ var i = $('eo-in'); if (i && !$('eo-write').hidden) i.focus(); }, 0);
  }
  function renderMz(){
    var gs = mzTaldeak();
    if (!MQ.taldea){ var g0 = gs.find(function(g){ return S.GIDOIAK.some(function(x){ return x.id === g.id && x.eszena === ST.esaldia.eszena; }); }); MQ.taldea = g0 ? g0.id : 'orokorra'; }
    var gb = $('k-mz-g'); gb.textContent = '';
    gs.forEach(function(g){ gb.appendChild(chip(g.ic + ' ' + g.eu, g.id === MQ.taldea, function(){ MQ.taldea = g.id; MQ.sorta = null; MQ.i = 0; MQ.emaitza = null; $('k-mz-in').value = ''; renderMz(); })); });
    if (!MQ.sorta){ var t = gs.find(function(g){ return g.id === MQ.taldea; }); MQ.sorta = S.mzGalderak(MZ, t.s); MQ.i = Math.floor(rnd() * Math.max(1, MQ.sorta.length)); }
    var q = MQ.sorta[MQ.i], box = $('k-mz-q'); box.textContent = '';
    if (!q){ box.appendChild(el('small', null, 'No hay preguntas en este grupo.')); return; }
    box.appendChild(el('b', null, q.eu));
    box.appendChild(el('small', null, q.es + ' · Mintzamena ' + q.sit + ' «' + q.sitEu + '», p. ' + q.p + (q.mota.kasua === 'baiez' ? ' · de sí o no' : q.mota.hitza ? ' · «' + q.mota.hitza + '?» → ' + (q.mota.kasua === 'denbora' ? 'cuándo' : q.mota.kasua === 'zenbat' ? 'cantidad' : q.mota.kasua === 'zein' ? 'cuál' : q.mota.kasua === 'nola' ? 'cómo' : M.CASE_LBL[q.mota.kasua]) : '')));
    $('k-mz-n').textContent = (MQ.i + 1) + ' / ' + MQ.sorta.length;
    var res = $('k-mz-res'); res.textContent = '';
    if (MQ.emaitza) MQ.emaitza.mezuak.forEach(function(m){ res.appendChild(el('div', 'msg ' + m.m, m.t)); });
  }
  function mzEgiaztatu(){
    var q = (MQ.sorta || [])[MQ.i]; if (!q) return;
    MQ.emaitza = S.mzZuzendu(q, $('k-mz-in').value);
    if (MQ.emaitza){
      var k = q.mota.kasua, kk = k && M.CASE_LBL[k] ? k : null;
      if (MQ.emaitza.ok){ if (kk) PIS.ondo(kk); }
      else { if (kk) PIS.huts(kk); else PIS.huts('aux'); akatsa($('k-mz-in').value.trim() + ' → ' + q.eu, q.es); }
    }
    renderMz();
  }

  /* ═════════ 3 · Gidoia ═════════ */
  function wireG(){
    $('g-pr-go').onclick = gpEgiaztatu;
    $('g-pr-in').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); gpEgiaztatu(); } });
    $('g-pr-next').onclick = function(){ GP.row = null; GP.emaitza = null; GP.ikusi = false; $('g-pr-in').value = ''; renderG(); };
    $('g-pr-show').onclick = function(){ GP.ikusi = !GP.ikusi; renderG(); };
    $('s-go').onclick = sEgiaztatu;
    $('s-in').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); sEgiaztatu(); } });
    $('s-next').onclick = function(){ SG.g = null; SG.emaitza = null; SG.pista = 0; $('s-in').value = ''; renderG(); };
    $('s-hint').onclick = function(){ if (SG.g){ SG.pista = Math.min(SG.g.erantzunak[0].length, SG.pista + 2); renderG(); } };
    $('s-reset').onclick = function(){ if (window.confirm('¿Poner a cero los pesos de los fallos? Se borran también los de Lan-mahaia, porque son los mismos.')){ PIS.garbitu(); SG.g = null; renderG(); } };
  }
  function etapa(){ var es = S.etapak(MZ, ST.gidoia.id); if (ST.gidoia.etapa >= es.length) ST.gidoia.etapa = 0; return es[ST.gidoia.etapa]; }
  function geruzak(){
    var z = ST.sortu.zuzen || {}, max = function(c){ return Math.max.apply(null, S.SORTU_K[c].map(function(k){ return PIS.pisua(k); })); };
    if (ST.sortu.denak) return 3;
    var n = 1; if ((z[1] || 0) >= 8 && max(1) <= 1) n = 2; if (n === 2 && (z[2] || 0) >= 6 && max(2) <= 1) n = 3;
    return n;
  }
  function renderG(){
    var gb = $('g-gidoia'); gb.textContent = '';
    S.GIDOIAK.forEach(function(g){ gb.appendChild(chip(g.ic + ' ' + g.eu, g.id === ST.gidoia.id, function(){ ST.gidoia = { id:g.id, etapa:0 }; GP.row = null; GP.emaitza = null; SG.g = null; save(); renderG(); }, g.es)); });
    var G = S.GIDOIAK.find(function(g){ return g.id === ST.gidoia.id; }) || S.GIDOIAK[0];
    $('g-oharra').textContent = G.oharra + ' Una etapa queda hecha (✓) con tres frases suyas escritas bien en «Probatu».';
    var es = S.etapak(MZ, G.id), sb = $('g-etapak'); sb.textContent = '';
    var eginda = 0;
    es.forEach(function(s, i){ var nE = (ST.eginak[s.id] || []).length, done = nE >= 3; if (done) eginda++;
      var b = el('button', 'stage' + (done ? ' done' : '')); b.type = 'button'; b.setAttribute('aria-pressed', i === ST.gidoia.etapa); b.appendChild(el('small', null, (i + 1) + ' · ' + s.id + ' · ' + s.es)); b.appendChild(el('span', null, s.eu));
      if (nE) b.appendChild(el('span', 'ok', (done ? '✓ ' : '') + nE + (nE === 1 ? ' frase' : ' frases')));
      b.onclick = function(){ ST.gidoia.etapa = i; GP.row = null; GP.emaitza = null; GP.ikusi = false; $('g-pr-in').value = ''; save(); renderG(); }; sb.appendChild(b); });
    var s = etapa(), d = $('g-etapa'); d.textContent = '';
    $('g-oharra').textContent += ' Llevas ' + eginda + ' de ' + es.length + '.';
    if (!s) return;
    var h = el('span', 'eyebrow', (ST.gidoia.etapa + 1) + '. etapa · ' + s.eu + ' · ' + s.es); d.appendChild(h);
    var lk = el('p', 'lbl'); lk.appendChild(document.createTextNode('Mintzamena, situación ' + s.id + ', p. ' + s.p + ' · ')); var a = el('a', null, 'abrir en A1 · Mintzamena'); a.href = 'a1.html#mz-' + s.id; lk.appendChild(a); d.appendChild(lk);
    var rows = S.errenkadak(s), ul = el('ul', 'rows');
    rows.forEach(function(r){ var li = el('li'); li.appendChild(el('b', null, r.mota === 'ordezkatu' ? r.eu.replace(/\{\d\}/g, '…') : r.eu)); li.appendChild(el('span', null, r.mota === 'ordezkatu' ? r.es.replace(/\{\d\}/g, '…') : r.es));
      if (r.mota === 'ordezkatu') li.appendChild(el('small', null, r.o.map(function(oo){ return oo.slice(0, 5).map(function(x){ return x[1]; }).join(' · ') + (oo.length > 5 ? ' …' : ''); }).join(' | '))); ul.appendChild(li); });
    d.appendChild(ul);
    var fm = S.faltaHiztegian(s);
    var fb = el('div'); fb.appendChild(el('p', 'lbl', fm.length ? 'Palabras y bloques de esta situación que no están en el Hiztegia (' + fm.length + '): una lista para ampliarlo.' : 'Todas las palabras de esta situación están en el Hiztegia.'));
    if (fm.length){ var mi = el('div', 'miss'); fm.slice(0, 40).forEach(function(w){ mi.appendChild(el('span', null, w)); }); if (fm.length > 40) mi.appendChild(el('span', null, '+' + (fm.length - 40))); fb.appendChild(mi); }
    fb.style.marginTop = '10px'; d.appendChild(fb);
    renderProbatu(s); renderSortu();
  }
  function renderProbatu(s){
    var pr = S.praktikakOsoak(s), egin = ST.eginak[s.id] || [];
    var same = GP.row ? pr.find(function(r){ return r.id === GP.row.id; }) : null;   // las filas se recrean en cada repintado: se buscan por su id
    var falta = pr.filter(function(r){ return egin.indexOf(r.id) < 0; });   // primero las que aún no has escrito bien
    var pool = falta.length ? falta : pr;
    GP.row = same || (pool.length ? pool[Math.floor(rnd() * pool.length)] : null);
    $('g-pr-n').textContent = pr.length ? egin.length + ' de ' + pr.length + ' frases de esta situación escritas bien' + (pr.some(function(r){ return r.ordezkatu; }) ? ' (contando cada opción de las casillas de sustitución).' : '.') : '';
    if (!same){ GP.emaitza = null; GP.ikusi = false; }
    var pes = $('g-pr-es'); pes.textContent = GP.row ? GP.row.es : 'Esta situación no tiene frases sueltas para practicar.';
    var res = $('g-pr-res'); res.textContent = '';
    if (!GP.row) return;
    if (GP.emaitza){
      var e = GP.emaitza, df = el('div', 'diff');
      e.diff.forEach(function(x){ df.appendChild(el('span', x.op === '=' ? '' : x.op === '+' ? 'op-plus' : 'op-minus', x.t)); });
      res.appendChild(el('div', 'msg ' + (e.ok ? 'ok' : 'bad'), e.ok ? '✓ Igual que en Mintzamena.' : e.asmatuak + ' de ' + e.guztira + ' palabras en su sitio. En verde lo que falta; tachado, lo que sobra.'));
      if (!e.ok) res.appendChild(df);
      (e.akatsak || []).forEach(function(a){ res.appendChild(el('div', 'msg bad', 'Análisis de lo que has escrito: ' + a)); });
    }
    if (GP.ikusi || (GP.emaitza && !GP.emaitza.ok)) res.appendChild(el('div', 'msg info', 'Mintzamena: «' + GP.row.eu + '»' + (GP.row.ordezkatu ? ' (frase de una casilla de sustitución)' : '')));
    $('g-pr-show').textContent = GP.ikusi ? 'Ezkutatu' : 'Ikusi';
  }
  function gpEgiaztatu(){
    if (!GP.row) return; var v = $('g-pr-in').value; if (!v.trim()) return;
    var r = S.konparatuOnena(GP.row.variantes, v);
    r.akatsak = r.ok ? [] : TL.analizatuEsaldia(v).akatsak;
    GP.emaitza = r;
    var sid = etapa().id;
    if (r.ok){ var eg = ST.eginak[sid] = ST.eginak[sid] || []; if (eg.indexOf(GP.row.id) < 0) eg.push(GP.row.id); save(); }
    else akatsa(r.eredua || GP.row.eu, GP.row.es);
    renderG();
  }
  function renderSortu(){
    var n = geruzak();
    if (!SG.g || S.geruzaDe(SG.g.k) > n) sortuHurrengoa();
    var g = SG.g;
    $('s-lem').textContent = g.e.eu; $('s-case').textContent = M.CASE_LBL[g.k] + ' (sg)'; $('s-case').className = 'mono ' + (CC[g.k] || 'c-leku');
    $('s-why').textContent = g.zergatik + (SG.pista ? ' Pista: empieza por «' + g.erantzunak[0].slice(0, SG.pista) + '…».' : '');
    var res = $('s-res'); res.textContent = '';
    if (SG.emaitza) res.appendChild(el('div', 'msg ' + (SG.emaitza.ok ? 'ok' : 'bad'), SG.emaitza.mezua));
    var R = ST.sortu.errepasoa;
    $('s-rep').textContent = R.length ? 'Repaso espaciado: ' + R.length + (R.length === 1 ? ' forma pendiente' : ' formas pendientes') + ' (' + R.slice(0, 6).map(function(x){ return (S.ent(x.w) || {}).eu + ' · ' + M.CASE_LBL[x.k]; }).join(', ') + (R.length > 6 ? '…' : '') + '). Lo fallado vuelve a las 3 preguntas; acertado, a las 8, y sale.' : '';
    var gz = $('s-geruzak'); gz.textContent = '';
    [1, 2, 3].forEach(function(c){ var sp = el('span', c <= n ? 'on' : '', (c <= n ? '● ' : '○ ') + 'capa ' + c + (c === 1 ? ' · formas simples' : c === 2 ? ' · sobre NOREN, NON…' : ' · NORENGANA, NORENGANDIK')); gz.appendChild(sp); });
    var tog = el('button', 'btn small', ST.sortu.denak ? 'Abrir capa a capa' : 'Abrir todas las capas'); tog.type = 'button'; tog.onclick = function(){ ST.sortu.denak = !ST.sortu.denak; SG.g = null; save(); renderG(); }; gz.appendChild(tog);
    if (!ST.sortu.denak && n < 3) gz.appendChild(el('span', null, 'La capa ' + (n + 1) + ' se abre con ' + (n === 1 ? 8 : 6) + ' aciertos en la ' + n + ' y ningún caso suyo con peso mayor que 1 (llevas ' + (ST.sortu.zuzen[n] || 0) + ').'));
    var bars = $('s-bars'); bars.textContent = '';
    var ks = S.SORTU_K[1].concat(S.SORTU_K[2], S.SORTU_K[3]), w = ks.map(function(k){ return PIS.pisua(k); }), mx = Math.max(3, Math.max.apply(null, w));
    ks.forEach(function(k, i){ var off = S.geruzaDe(k) > n, nm = el('span', (g.k === k ? 'hot' : '') + (off ? ' off' : ''), M.CASE_LBL[k]), b = el('div', 'bar' + (off ? ' off' : '')), ii = el('i'); ii.style.width = (w[i] / mx * 100) + '%'; b.appendChild(ii); bars.appendChild(nm); bars.appendChild(b); bars.appendChild(el('span', off ? 'off' : '', String(w[i]))); });
  }
  /* la siguiente pregunta: primero un repaso que toque (lo fallado vuelve a las 3 preguntas; acertado, a las 8; y sale), si no, el caso más débil */
  function sortuHurrengoa(prev){
    var R = ST.sortu.errepasoa, due = R.find(function(x){ return x.noiz <= ST.sortu.n; }), g = null;
    if (due){ g = S.sortuItema(due.w, due.k, 'Repaso: «' + (S.ent(due.w) || {}).eu + '» en ' + M.CASE_LBL[due.k] + ' se te resistió hace un rato.'); if (!g) R.splice(R.indexOf(due), 1); }
    SG.errepasoa = g ? due : null;
    SG.g = g || S.sortuGaldera(ST.gidoia.id, function(k){ return PIS.pisua(k); }, geruzak(), rnd, prev || SG.g);
  }
  function sEgiaztatu(){
    if (!SG.g) return;
    var r = S.sortuZuzendu(SG.g, $('s-in').value); if (!r) return;
    SG.emaitza = r;
    ST.sortu.n++;
    var R = ST.sortu.errepasoa, it = R.find(function(x){ return String(x.w) === String(SG.g.e.id) && x.k === SG.g.k; });
    if (r.ok){
      PIS.ondo(SG.g.k); var c = S.geruzaDe(SG.g.k); ST.sortu.zuzen[c] = (ST.sortu.zuzen[c] || 0) + 1;
      /* solo cuenta como repaso cuando la forma ha vuelto a salir; acertarla en el reintento inmediato no la saca */
      if (it && SG.errepasoa === it){ if (it.kutxa >= 2) R.splice(R.indexOf(it), 1); else { it.kutxa = 2; it.noiz = ST.sortu.n + 8; } }
      save(); var prev = SG.g; sortuHurrengoa(prev); SG.pista = 0; $('s-in').value = '';
    } else {
      PIS.huts(SG.g.k); akatsa(SG.g.erantzunak[0], SG.g.e.eu + ' + ' + M.CASE_LBL[SG.g.k]);
      if (it){ it.kutxa = 1; it.noiz = ST.sortu.n + 3; } else R.push({ w:SG.g.e.id, k:SG.g.k, kutxa:1, noiz:ST.sortu.n + 3 });
      if (R.length > 40) R.splice(0, R.length - 40);
      save();
    }
    renderG();
    if (r.ok) $('s-res').firstChild && ($('s-res').firstChild.textContent = r.mezua + ' Otra:');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
