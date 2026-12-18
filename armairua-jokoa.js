/* ══ Armairua · Jokoa · orokorra: la página (jokoa.html) ═════════════════════════════
   Pinta los 19 juegos con el motor JOKOA_MOTORRA y los datos JOKOA_DATA.
   · Lokuzioak · Gurpila: las opciones alrededor de la pieza fija (un anillo).
   · Hizkiak y Hizki-aukerak (cuatro opciones por letra, it.aukerak): la rueda
     entera es una pregunta; cada letra se corrige al momento (E.hizkia), las
     pasadas vuelven al final y el tiempo es opcional (armairua-jokoa-ui · hzT).
     No vuelve como fallo ni pasa sola. En Hizkiak cada letra tiene dos pistas,
     por orden, con 💡 o «?» (hzPista). Tras cada letra, y en el resumen, sale
     su explicación (hzAzHtml): pregunta, caso, número, forma con su raíz y una
     frase del banco con sus piezas, los hilos del auxiliar y las líneas Tiempo,
     Sintaxis y Léxico.
   · Azalpenak (it.az): la misma rueda con la definición del EEH debajo de la
     rueda (la palabra tapada, ▢▢▢); 💡 da primero la pista fácil A1–A2
     (⚠ Claude) y después cuántas letras. 🧠 Análisis (azAnHtml) es otra pista,
     que se abre y se cierra cuando se quiera (abrirla cuenta como pista): la
     clasificación, todas las acepciones del EEH con sus claves, la declinación
     por familias de Kasuen zuhaitza o la conjugación, la red de Buruko neurona
     y la frase en piezas, con la palabra tapada. Al contestar, debajo de la
     frase de siempre, el mismo análisis con la palabra a la vista. Fuente:
     Egungo Euskararen Hiztegia (Ibon Sarasola, UPV/EHU · CC BY 4.0).
   · Hitz bikiak, Alderantziz y Bikoteak (it.hb): al contestar, hbHtml enseña la
     pareja con su castellano, la definición literal del EEH que la une (o el
     aviso ⚠ si es de Claude, con lo que dice el EEH de cada palabra) y la frase
     del banco. Bikoteak usa el tablero de Lotu con las dos columnas en euskera,
     la pista = / ↔ en el nivel 1 y dos palabras de más en el 2; al acertar una
     pareja, sus casillas enseñan el signo (data-rel).
   · La cabecera es un dado (dadoBota): rueda 5 s entre los iconos de los 19
     juegos, cada uno pasa una vez por delante, y se para en uno al azar con
     preguntas; tocarlo abre ese juego. Vuelve a rodar al dejar una partida.
   · Txapeldun (#txapeldun, renderTxap): el creador de macro partidas. Juegos al
     azar entre todos o elegidos, dificultad (fija, mezclada o de menos a más),
     número de pruebas, tiempo total y temas (casos, tipos de palabra, tiempos
     verbales, marcos del auxiliar). E.txapelduna monta el plan; la partida
     corre como los saios, con reloj si hay tiempo, y acaba con medalla y
     puntos (una rueda puntúa por las letras acertadas). La configuración y las
     últimas partidas se guardan en armairua-jokoa-ui (UI.txap, UI.txapH).
   · La siguiente pregunta se prepara mientras lees la corrección: «Hurrengoa →»
     (o Intro) la pone al momento. Al acertar puede pasar sola (≈1 s, se puede
     apagar); al fallar espera a que la leas. No hay temporizadores fijos.
   · Lo fallado vuelve tres preguntas después, con las opciones barajadas.
   · Progreso: euskara-jokoa-orokorra (viaja con el perfil). Preferencias de la
     página (filtros, pasar solo): armairua-jokoa-ui (solo en este navegador).
   · Los fallos van también a «Nire akatsak» (AKATSAK) y a los pesos de los
     casos (PISUAK) que usan Lan-mahaia y Sarea mintzatzen.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var KEY = 'euskara-jokoa-orokorra', UIK = 'armairua-jokoa-ui';
  var D = window.JOKOA_DATA, E = null;
  var $ = function(id){ return document.getElementById(id); };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function md(s){ return esc(s).replace(/\*([^*]+)\*/g, '<i>$1</i>'); }
  function lc(s){ return String(s == null ? '' : s).toLowerCase(); }
  function shuffle(a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function nf(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  function loadUi(){ try { return JSON.parse(localStorage.getItem(UIK) || '{}') || {}; } catch (e){ return {}; } }
  function saveUi(){ try { localStorage.setItem(UIK, JSON.stringify(UI)); } catch (e){} }
  function loadSt(){ try { return E.fix(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e){ return E.fix(null); } }
  function saveSt(st){ try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e){} }
  var UI = loadUi(); if (UI.auto == null) UI.auto = true; if (UI.hzT == null) UI.hzT = 0;
  if (!UI.txap || typeof UI.txap !== 'object') UI.txap = {};
  (function(t){ var d = { modua:'ausaz', jokoak:[], maila:'goraka', n:15, denbora:0, gaiak:[] }; Object.keys(d).forEach(function(k){ if (t[k] == null) t[k] = d[k]; }); })(UI.txap);
  if (!Array.isArray(UI.txapH)) UI.txapH = [];

  // ── estado de la partida
  var G = null;      // { g, lv, plan:[[g,lv,tag]…] | null, idx, it, done, next, queue:[], log:[], startedAt }
  var autoT = null;

  function init(){
    if (!D || !window.JOKOA_MOTORRA){ $('jgrid').innerHTML = '<p class="loading">No se han podido cargar los datos de los juegos.</p>'; return; }
    E = JOKOA_MOTORRA.sortu(D);
    E.iragazi({ maila: UI.maila || 'A2', iturria: UI.iturria || 'denak' });
    renderFilters();
    renderGrid();
    var au = $('auto'); if (au){ au.checked = !!UI.auto; au.addEventListener('change', function(){ UI.auto = au.checked; saveUi(); if (!au.checked) stopAuto(); }); }
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('submit', onSubmit);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    window.addEventListener('hashchange', route);
    var dd = $('dado'); if (dd) dd.addEventListener('click', dadoKlik);
    route();
  }

  // ── navegación por hash: #jokoak · #prestaketa · #j-<juego>-<nivel>; fuera de las partidas, el dado rueda (dadoIkusi)
  function route(){ ibilbidea(); dadoIkusi(); }
  function ibilbidea(){
    var h = location.hash.replace(/^#/, '');
    var m = /^j-([a-z]+)-([012])$/.exec(h);
    var v = h === 'prestaketa' || h === 'txapeldun' ? h : 'jokoak', vt = h === 'saioa' && G && (G.txap || G.wasTxap) ? 'txapeldun' : v;     // una partida de Txapeldun deja marcada su pestaña
    document.querySelectorAll('nav.tabs a').forEach(function(a){ if (a.dataset.v === vt) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('v-prestaketa').hidden = v !== 'prestaketa';
    $('v-txapeldun').hidden = v !== 'txapeldun';
    $('v-jokoak').hidden = v !== 'jokoak';
    if (h === 'prestaketa'){ stopAuto(); document.body.classList.remove('playing'); renderChecklist(); return; }
    if (h === 'txapeldun'){ stopAuto(); hzStop(); txStop(); document.body.classList.remove('playing'); renderTxap(); return; }
    if (h === 'saioa'){ if (G) { showPlay(true); if (G.txap) txClock(); return; } location.replace('#jokoak'); return; }
    if (m && E.BYID[m[1]]){ if (!G || G.plan || G.g !== m[1] || G.lv !== +m[2]) start(m[1], +m[2], null); showPlay(true); return; }
    showPlay(false);
  }
  function showPlay(on){ $('play').hidden = !on; $('jhome').hidden = on; document.body.classList.toggle('playing', !!on); if (!on){ stopAuto(); hzStop(); txStop(); G = null; } }

  // ── filtros
  var MAILAK = [['A1', 'A1'], ['A2', 'A1–A2'], ['B1', 'A1–B1']];
  var ITURRIAK = [['denak', 'Denak'], ['mz', 'Mintzamena'], ['os', 'Ostalaritza'], ['dok', 'Dokumentuak'], ['bk', 'Hiztegia']];
  function renderFilters(){
    var f = E.iragazkiak();
    $('flt').innerHTML =
      '<div class="fl"><span class="fl-l">Maila</span><div class="seg" role="group" aria-label="Nivel">' + MAILAK.map(function(m){ return '<button type="button" data-maila="' + m[0] + '" aria-pressed="' + (f.maila === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="fl"><span class="fl-l">Iturria</span><div class="seg" role="group" aria-label="Fuente">' + ITURRIAK.map(function(m){ return '<button type="button" data-iturria="' + m[0] + '" aria-pressed="' + (f.iturria === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div></div>';
  }
  function setFilter(k, v){
    var o = {}; o[k] = v; E.iragazi(o); UI[k] = v; saveUi(); renderFilters();
    if (G && !$('play').hidden){ G.next = null; G.queue = []; if (!G.plan) nextItem(); }
    renderGrid();
    if (!$('v-prestaketa').hidden) renderChecklist();
    if (!$('v-txapeldun').hidden) renderTxap();
  }

  // ── cuadrícula de juegos
  var countT = null;
  function renderGrid(){
    var eg = E.egoeraModua();
    $('jgrid').innerHTML = E.JOKOAK.map(function(j){
      var lvs = (j.id === 'sailkatu' && eg) ? j.mailakEgoera : j.mailak;
      return '<article class="jc' + (j.berria ? ' new' : '') + '" data-j="' + j.id + '">' +
        '<div class="jc-h"><span class="jc-ic" aria-hidden="true">' + j.ic + '</span><div><h3>' + esc(j.eu) + (j.berria ? ' <span class="nb">berria</span>' : '') + '</h3><p>' + esc(j.id === 'sailkatu' && eg ? '¿dónde se oye?' : j.es) + '</p></div></div>' +
        '<div class="jc-lv">' + lvs.map(function(t, lv){ return '<a class="jk-lv" href="#j-' + j.id + '-' + lv + '" data-cnt="' + j.id + ':' + lv + '" title="' + esc(t) + '"><b>' + ['Erraza', 'Ertaina', 'Zaila'][lv] + '</b><small>' + esc(t) + '</small><i class="n">…</i></a>'; }).join('') + '</div>' +
      '</article>';
    }).join('');
    // los recuentos, después de pintar (no retrasan la primera vista)
    clearTimeout(countT);
    var cells = Array.prototype.slice.call(document.querySelectorAll('[data-cnt]')), i = 0;
    (function step(){
      var t0 = Date.now();
      while (i < cells.length && Date.now() - t0 < 12){
        var c = cells[i++], x = c.dataset.cnt.split(':'), n = E.zenbat(x[0], +x[1]);
        c.querySelector('.n').textContent = n ? nf(n) : '—';
        c.classList.toggle('off', !n);
        if (!n) c.setAttribute('aria-disabled', 'true'); else c.removeAttribute('aria-disabled');
      }
      if (i < cells.length) countT = setTimeout(step, 0);
    })();
  }

  // ── el dado de la cabecera: 5 s rodando entre los iconos de todos los juegos (cada uno pasa por delante una vez) y se
  // para en uno al azar que tenga preguntas con los filtros de ahora; tocarlo abre ese juego en el primer nivel con
  // preguntas. Entra por la derecha botando y rodando hacia la izquierda, y se para junto al nombre del juego. Cada
  // vuelta es un cuarto de giro alrededor del eje X o Y de la pantalla: entra la cara de abajo o la de la derecha, que
  // con la inclinación (se ven arriba y la izquierda) no se ven; su icono se pone mientras está oculta, girado para que
  // llegue derecho. Vuelve a rodar al volver de una partida. Con «reducir movimiento», no gira: cambia el icono en su
  // sitio durante los mismos 5 s.
  var DADO = { g:null, ready:false, ikusiak:[], ezkutuan:true, last:null, tok:0, anims:[], raf:0, t:null, t0:0, ms:0 };
  var DADO_MS = 5000;
  function m3(a, b){ var r = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) for (var k = 0; k < 3; k++) r[i][j] += a[i][k] * b[k][j]; return r; }
  function m3v(a, v){ return [0, 1, 2].map(function(i){ return a[i][0] * v[0] + a[i][1] * v[1] + a[i][2] * v[2]; }); }
  function rotX(d){ var c = Math.round(Math.cos(d * Math.PI / 180)), s = Math.round(Math.sin(d * Math.PI / 180)); return [[1, 0, 0], [0, c, -s], [0, s, c]]; }
  function rotY(d){ var c = Math.round(Math.cos(d * Math.PI / 180)), s = Math.round(Math.sin(d * Math.PI / 180)); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; }
  var DF = [rotY(0), rotY(180), rotY(90), rotY(-90), rotX(90), rotX(-90)];     // data-f 0–5: delante, detrás, derecha, izquierda, arriba, abajo (como en el CSS)
  function m3d(R){ return 'matrix3d(' + [R[0][0], R[1][0], R[2][0], 0, R[0][1], R[1][1], R[2][1], 0, R[0][2], R[1][2], R[2][2], 0, 0, 0, 0, 1].map(function(x){ return x || 0; }).join(',') + ')'; }
  function dadoAurre(R){ for (var f = 0; f < 6; f++) if (m3v(m3(R, DF[f]), [0, 0, 1])[2] === 1) return f; return 0; }
  // el giro del icono (0, 90, 180 o 270) para que la cara f, delante con la orientación R, se lea derecha
  function dadoZuzen(R, f){
    var M = m3(R, DF[f]), a = m3v(M, [1, 0, 0]), b = m3v(M, [0, 1, 0]);
    for (var k = 0; k < 4; k++){ var s = [0, 1, 0, -1][k], c = [1, 0, -1, 0][k]; if (s * a[0] - c * b[0] === 0 && s * a[1] - c * b[1] === -1) return k * 90; }
    return 0;
  }
  function dadoMaila(id){ for (var lv = 0; lv < 3; lv++) if (E.zenbat(id, lv) > 0) return lv; return -1; }
  function dadoGelditu(){
    DADO.tok++;
    DADO.anims.forEach(function(a){ try { a.cancel(); } catch (e){} }); DADO.anims = [];
    if (DADO.raf) cancelAnimationFrame(DADO.raf); DADO.raf = 0;
    clearTimeout(DADO.t);
  }
  function dadoBota(){
    var btn = $('dado'), K = $('dadoK'), st = btn && btn.parentNode; if (!btn || !K || !E) return;
    dadoGelditu();
    var tok = DADO.tok, ids = E.JOKOAK.map(function(j){ return j.id; });
    var cand = shuffle(ids.filter(function(id){ return id !== DADO.last; })), g = null;
    for (var i = 0; i < cand.length && !g; i++) if (dadoMaila(cand[i]) >= 0) g = cand[i];
    g = g || cand[0] || ids[0];
    var order = shuffle(ids.filter(function(id){ return id !== g; })).concat([g]);
    DADO.g = g; DADO.last = g; DADO.ready = false; DADO.ikusiak = []; DADO.ms = 0; DADO.t0 = performance.now();
    btn.classList.remove('ready'); btn.setAttribute('aria-disabled', 'true'); btn.setAttribute('aria-label', 'Dadoa · rodando entre los ' + ids.length + ' juegos');
    $('dadoC').textContent = ''; $('dadoC').classList.remove('on');
    var F = btn.querySelectorAll('.dado-f'), ic = function(id){ return E.BYID[id].ic; };
    var jarri = function(f, id, rot){ var el = F[f].firstChild; el.textContent = id ? ic(id) : ''; el.style.setProperty('--r', (rot || 0) + 'deg'); };
    var lasai = !btn.animate || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    // el calendario: N - 1 vueltas, cada vez más lentas (≈140 ms → ≈570 ms), que suman 5 s
    var N = order.length, w = [], sum = 0;
    for (i = 1; i < N; i++){ var x = (i - 1) / Math.max(1, N - 2); w.push(1 + 3.2 * Math.pow(x, 2.2)); sum += w[w.length - 1]; }
    var tt = [0]; w.forEach(function(v){ tt.push(tt[tt.length - 1] + v * DADO_MS / sum); });
    var aldaketak = [];      // [cuándo, cara, juego, giro]
    var R = rotX(0), Rs = [R];
    for (f = 0; f < 6; f++) jarri(f, '', 0);
    jarri(0, order[0], 0); DADO.ikusiak.push(order[0]);
    if (lasai){
      for (i = 1; i < N; i++) aldaketak.push([tt[i - 1] + (tt[i] - tt[i - 1]) / 2, 0, order[i], 0]);
    } else {
      // las caras que se ven al empezar (arriba e izquierda), con otros iconos; las demás se llenan al entrar
      var vis = shuffle(ids.filter(function(id){ return id !== g && id !== order[0]; }));
      jarri(3, vis[0], 0); jarri(4, vis[1], 0);
      for (i = 1; i < N; i++){
        R = m3(Math.random() < 0.6 ? rotY(-90) : rotX(90), R); Rs.push(R);
        var f = dadoAurre(R);
        aldaketak.push([i === 1 ? 0 : (tt[i - 2] + tt[i - 1]) / 2, f, order[i], dadoZuzen(R, f)]);     // a mitad de la vuelta anterior: oculta
      }
      var kf = Rs.map(function(M, k){ return { transform:m3d(M), offset:tt[k] / DADO_MS, easing:k === N - 2 ? 'cubic-bezier(.2,.75,.3,1)' : 'cubic-bezier(.42,0,.58,1)' }; });
      DADO.anims.push(K.animate(kf, { duration:DADO_MS, fill:'forwards' }));
      // el salto: entra por la derecha botando cada vez menos y se para a la izquierda, junto al nombre
      var X = Math.max(0, st.clientWidth - 92), hop = [[0, 1, -44], [.13, .7, 0], [.25, .5, -28], [.38, .34, 0], [.5, .23, -16], [.62, .14, 0], [.72, .08, -8], [.82, .03, 0], [.9, .01, -3], [1, 0, 0]];
      DADO.anims.push(btn.animate(hop.map(function(h){ return { transform:'translate3d(' + (h[1] * X).toFixed(1) + 'px,' + h[2] + 'px,0)', offset:h[0], easing:h[2] ? 'cubic-bezier(.3,0,.7,1)' : 'cubic-bezier(.3,0,.6,1)' }; }), { duration:DADO_MS, fill:'forwards' }));
      DADO.anims.push($('dadoSh').animate(hop.map(function(h){ var k = 1 + h[2] / 80; return { transform:'translateX(' + (h[1] * X).toFixed(1) + 'px) scale(' + k.toFixed(2) + ')', opacity:k.toFixed(2), offset:h[0] }; }), { duration:DADO_MS, fill:'forwards' }));
    }
    DADO.aldaketak = aldaketak;
    var egin = function(upTo){ while (aldaketak.length && aldaketak[0][0] <= upTo){ var a = aldaketak.shift(); jarri(a[1], a[2], a[3]); DADO.ikusiak.push(a[2]); } };
    (function tick(){
      if (tok !== DADO.tok) return;
      var t = DADO.anims[0] && DADO.anims[0].currentTime != null ? DADO.anims[0].currentTime : performance.now() - DADO.t0;
      egin(t);
      if (t >= DADO_MS) return amaitu();
      DADO.raf = requestAnimationFrame(tick);
    })();
    DADO.t = setTimeout(function(){ if (tok === DADO.tok && !DADO.ready) amaitu(); }, DADO_MS + 400);     // con la pestaña oculta no hay fotogramas
    function amaitu(){
      if (tok !== DADO.tok || DADO.ready) return;
      egin(Infinity);
      var fr = lasai ? 0 : dadoAurre(Rs[Rs.length - 1]);
      for (var k = 0; k < 6; k++) if (k !== fr) jarri(k, '', 0);           // las caras de los lados, en blanco: solo cuenta la de delante
      jarri(fr, g, lasai ? 0 : dadoZuzen(Rs[Rs.length - 1], fr));
      DADO.ready = true; DADO.ms = Math.round(performance.now() - DADO.t0);
      var j = E.BYID[g];
      btn.classList.add('ready'); btn.removeAttribute('aria-disabled');
      btn.setAttribute('aria-label', 'Dadoa: ' + j.eu + ' (' + j.es + '). Toca para jugar');
      $('dadoC').textContent = j.eu; $('dadoC').classList.add('on');
    }
  }
  function dadoKlik(){
    if (!DADO.ready || !DADO.g) return;
    var lv = dadoMaila(DADO.g);
    if (lv < 0){ dadoBota(); return; }      // con los filtros de ahora ya no tiene preguntas: otra tirada
    location.hash = 'j-' + DADO.g + '-' + lv;
  }
  // al dejar una partida, otra tirada; mientras se juega, el dado (en la cabecera, oculta) se para
  function dadoIkusi(){
    if (document.body.classList.contains('playing')){ if (!DADO.ezkutuan){ DADO.ezkutuan = true; dadoGelditu(); } return; }
    if (DADO.ezkutuan){ DADO.ezkutuan = false; dadoBota(); }
  }

  // ── partida
  function start(g, lv, plan, title){
    stopAuto();
    G = { g:g, lv:lv, plan:plan, title:title || '', idx:0, it:null, done:false, next:null, queue:[], log:[], n:0, ok:0 };
    nextItem();
  }
  function startPlan(kind){
    var st = loadSt(), plan = E.plana(kind, st, 12);
    if (!plan.length){ alert(kind === 'azterketa' ? 'Con los filtros de ahora no hay preguntas para un saio de examen.' : 'No queda nada flojo que practicar con estos filtros: todo lo que se puede practicar está dominado.'); return; }
    if (kind !== 'azterketa') plan = shuffle(plan);
    start(plan[0][0], plan[0][1], plan, kind === 'azterketa' ? 'Azterketa-saioa · examen de prueba' : 'Prestatu ahulenak · lo más flojo');
    openSaioa();
  }
  function startFocus(tag){
    var js = E.jokoakFor(tag).filter(function(x){ return E.badu(x[0], x[1], tag); }), plan = [];
    if (!js.length){ alert(tag === 'x:egoera' && !E.egoeraModua() ? 'Las situaciones se practican con la fuente Mintzamena u Ostalaritza: elígela arriba y vuelve a probar.' : 'Con los filtros de ahora (' + filterTxt() + ') no hay preguntas de esto. Prueba con otro nivel o con todas las fuentes.'); return; }
    for (var i = 0; i < 10; i++) plan.push(js[i % js.length].concat([tag]));
    start(plan[0][0], plan[0][1], plan, 'Praktikatu · ' + tagName(tag));
    openSaioa();
  }
  // los saios viven en #saioa: así el cambio de hash no los cierra
  function openSaioa(){ if (location.hash !== '#saioa') location.hash = 'saioa'; else route(); window.scrollTo(0, 0); }
  function build(){
    if (G.plan){
      while (G.idx < G.plan.length){
        var p = G.plan[G.idx], it = p[2] ? E.galdera(p[0], p[1], { fokua:p[2] }) : E.galdera(p[0], p[1]);
        if (it) return it;
        G.idx++;
      }
      return null;
    }
    // lo fallado vuelve tres preguntas después
    for (var i = 0; i < G.queue.length; i++){ if (G.queue[i].due <= G.n){ var q = G.queue.splice(i, 1)[0]; return E.berriro(q.it); } }
    return E.galdera(G.g, G.lv);
  }
  function nextItem(){
    stopAuto(); hzStop();
    if (G.plan && G.it && G.done) G.idx++;
    if (G.plan && G.idx >= G.plan.length){ report(); return; }
    var it = G.next && !G.plan ? G.next : build();
    G.next = null;
    if (!it){ if (G.plan) { report(); return; } renderEmpty(); return; }
    G.it = it; G.done = false; G.t0 = performance.now();
    if (G.plan){ G.g = it.g; G.lv = it.lv; }
    renderHead();
    var q = $('q'); q.innerHTML = itemHtml(it); q.className = 'qcard m-' + it.mota;
    $('fb').innerHTML = ''; $('fb').hidden = true;
    $('nx').hidden = true;
    afterRender(it);
  }
  function renderEmpty(){
    renderHead();
    $('q').innerHTML = '<p class="jk-note">No hay preguntas de este nivel con los filtros de ahora (' + esc(filterTxt()) + '). Prueba con otra fuente o con más niveles.</p>';
    $('fb').hidden = true; $('nx').hidden = true;
  }
  function filterTxt(){ var f = E.iragazkiak(); return (MAILAK.filter(function(m){ return m[0] === f.maila; })[0] || [0, ''])[1] + ' · ' + (ITURRIAK.filter(function(m){ return m[0] === f.iturria; })[0] || [0, ''])[1]; }
  function renderHead(){
    var j = E.BYID[G.g], eg = G.g === 'sailkatu' && E.egoeraModua(), lvs = eg ? j.mailakEgoera : j.mailak;
    var h = '<a class="back" href="#jokoak">‹ Jokoak</a>';
    if (G.plan){
      var tp = G.txap && G.plan[G.idx] && G.plan[G.idx][2];
      h += '<div class="ph-t"><h2>' + esc(G.title) + '</h2><p><span class="ic">' + j.ic + '</span> ' + esc(j.eu) + ' · ' + (G.txap ? ['Erraza', 'Ertaina', 'Zaila'][G.lv] + ' · ' : '') + esc(lvs[G.lv]) + (tp ? ' · <span class="tx-tp">' + esc(txTagLbl(tp)) + '</span>' : '') + '</p></div>' +
        '<div class="ph-s">' + (G.txap && G.txap.limit ? '<span class="tx-clock" id="txclock">' + txClockTxt() + '</span>' : '') + '<span class="prog"><b>' + Math.min(G.idx + 1, G.plan.length) + '</b> / ' + G.plan.length + '</span><button type="button" class="btn small" data-a="amaitu">Amaitu</button></div>';
    } else {
      h += '<div class="ph-t"><h2><span class="ic" aria-hidden="true">' + j.ic + '</span>' + esc(j.eu) + ' <small>· ' + esc(eg ? '¿dónde se oye?' : j.es) + '</small></h2>' +
        '<div class="jk-lv-row">' + ['Erraza', 'Ertaina', 'Zaila'].map(function(nm, lv){ return '<a class="jk-lv' + (lv === G.lv ? ' on' : '') + '" href="#j-' + G.g + '-' + lv + '" title="' + esc(lvs[lv]) + '">' + nm + '</a>'; }).join('') + '<span class="lvd">' + esc(lvs[G.lv]) + '</span></div></div>' +
        '<div class="ph-s"><span class="prog" title="En esta partida">Saio honetan: <b>' + G.ok + '</b> ✓ / ' + G.n + '</span>' + (G.n ? '<button type="button" class="btn small" data-a="amaitu">Amaitu</button>' : '') + '</div>';
    }
    $('ph').innerHTML = h;
  }

  // ── la pregunta en HTML
  function sentHtml(si, o){
    return E.tokens(si, o).map(function(t){
      var w = esc(t.t);
      if (t.blank) w = '<span class="blank" data-bj="' + t.j + '">' + (o.fill && o.fill[t.j] ? esc(o.fill[t.j]) : '_____') + '</span>';
      else if (t.mark) w = '<mark>' + w + '</mark>';
      return w + esc(t.p);
    }).join(' ').replace(/^(<[^>]+>)?([a-zà-ÿ])/, function(m0, tag, ch){ return (tag || '') + ch.toUpperCase(); });
  }
  function cuesHtml(it){
    var h = '';
    if (it.lema || it.ezaugarri){
      h += '<div class="cues">' + (it.lema ? '<span class="cue lem" title="Lema"><span>lema</span> <b>' + esc(it.lema) + '</b></span>' : '') + (it.ezaugarri ? '<span class="cue tg">' + esc(it.ezaugarri) + '</span>' : '') + '</div>';
    }
    if (it.cue && !(it.galdera && it.galdera.prompt)) h += esHtml(it.cue, it.info && it.info.cl);
    return h;
  }
  function esHtml(es, cl){ return '<p class="es">«' + esc(es) + '»' + (cl === 2 ? ' <span class="cl" title="Frase escrita por Claude (euskera y castellano), no sale de ninguna fuente">⚠ frase de Claude</span>' : cl ? ' <span class="cl" title="Traducción de Claude, sin revisar por el libro">⚠ traducción de Claude</span>' : '') + '</p>'; }
  // Ordu Asmatu: el reloj de agujas y la hora digital (24 h) encima de la pregunta
  function pad2(n){ return (n < 10 ? '0' : '') + n; }
  function erlojuaSvg(h, m){
    var t = '', n = '', i, a;
    for (i = 0; i < 60; i++){ a = i * Math.PI / 30; var r1 = i % 5 ? 88 : 81; t += '<line x1="' + (100 + Math.sin(a) * r1).toFixed(1) + '" y1="' + (100 - Math.cos(a) * r1).toFixed(1) + '" x2="' + (100 + Math.sin(a) * 94).toFixed(1) + '" y2="' + (100 - Math.cos(a) * 94).toFixed(1) + '" class="' + (i % 5 ? 'tk' : 'tk5') + '"/>'; }
    for (i = 1; i <= 12; i++){ a = i * Math.PI / 6; n += '<text x="' + (100 + Math.sin(a) * 67).toFixed(1) + '" y="' + (100 - Math.cos(a) * 67 + 5.5).toFixed(1) + '">' + i + '</text>'; }
    return '<svg class="jk-clk" viewBox="0 0 200 200" role="img" aria-label="Reloj de agujas: ' + h + ':' + pad2(m) + '"><circle cx="100" cy="100" r="96" class="cf"/>' + t + n +
      '<line x1="100" y1="108" x2="100" y2="55" class="hh" transform="rotate(' + (((h % 12) + m / 60) * 30).toFixed(1) + ' 100 100)"/>' +
      '<line x1="100" y1="112" x2="100" y2="22" class="mh" transform="rotate(' + (m * 6) + ' 100 100)"/><circle cx="100" cy="100" r="5" class="cc"/></svg>';
  }
  function orduHtml(o){
    var d = o.h24 != null ? pad2(o.h24) + ':' + pad2(o.m) : '';
    return '<div class="jk-ordua">' + (o.erlojua ? erlojuaSvg(o.h, o.m) : '') + (d ? '<div class="jk-digi" role="img" aria-label="Hora digital: ' + d + '">' + d + '</div>' : '') + '</div>';
  }
  function promptHtml(it){ var g = it.galdera || {}; return (g.ordua ? orduHtml(g.ordua) : '') + promptHtml0(it); }
  function promptHtml0(it){
    var g = it.galdera || {};
    if (g.q != null) return '<div class="jk-q">' + esc(g.q).replace('___', '<span class="blank">___</span>') + '</div>';
    if (g.prompt != null) return '<div class="jk-prompt' + (g.prompt.length > 70 ? ' long' : '') + '">' + esc(g.prompt) + (it.info && it.info.cl && /euskaraz\?$/.test(g.prompt) ? ' <span class="cl">⚠ traducción de Claude</span>' : '') + '</div>';
    if (g.forma != null) return '<div class="jk-prompt big">' + esc(g.forma) + '</div><p class="sub">' + esc(g.sub || '') + '</p>';
    if (g.si != null) return '<div class="sent">' + sentHtml(g.si, g) + '</div>';
    return '';
  }
  function itemHtml(it){
    var h = '';
    if (it.mota === 'aukera' && it.gurpila){
      var pos = it.aukerak.length === 3 ? ['w', 'e', 's'] : ['n', 'e', 's', 'w'], gz = it.gurpila;
      h = promptHtml(it) + '<p class="sub">Castellano del Hiztegia <span class="cl" title="Traducción de Claude, sin revisar por el libro">⚠ traducción de Claude</span></p>' +
        '<div class="jk-ring' + (it.aukerak.length === 3 ? ' tri' : '') + '"><div class="ring-c"><b id="ringc">' + esc(gz.zer === 'zatia' ? '___ ' + gz.erdia : gz.erdia + ' ___') + '</b><small>' + (gz.zer === 'zatia' ? 'falta la pieza' : 'falta el verbo') + '</small></div>' +
        it.aukerak.map(function(o, k){ return '<button type="button" class="jk-opt ring-' + pos[k] + '" data-k="' + k + '"><span class="kb">' + (k + 1) + '</span>' + esc(o) + '</button>'; }).join('') + '</div>' +
        (it.hint ? '<p class="jk-hint">' + esc(it.hint) + '</p>' : '');
    } else if (it.mota === 'hizkiak'){
      h = hzHtml(it);
    } else if (it.mota === 'aukera'){
      var long = it.luzea || it.aukerak.some(function(o){ return o.length > 28; });
      h = promptHtml(it) + cuesHtml(it) +
        '<div class="jk-opts' + (long ? ' one' : '') + '">' + it.aukerak.map(function(o, k){ return '<button type="button" class="jk-opt" data-k="' + k + '"><span class="kb">' + (k + 1) + '</span>' + esc(o) + '</button>'; }).join('') + '</div>' +
        (it.hint ? '<p class="jk-hint">' + esc(it.hint) + '</p>' : '');
    } else if (it.mota === 'idatzi'){
      h = promptHtml(it) + cuesHtml(it) +
        '<form class="wr" autocomplete="off"><input type="text" id="wr" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Escribe la forma que falta" placeholder="escribe lo que falta"><button type="submit" class="btn primary">Egiaztatu</button></form>';
    } else if (it.mota === 'egia'){
      var g = it.galdera;
      h = (g.alderantziz ? esHtml(g.es, it.info && it.info.cl) + '<div class="sent">' + esc(g.eu) + '</div><p class="jk-hint">¿La frase en euskera dice esto, sin ningún error?</p>'
                          : '<div class="jk-prompt' + (g.eu.length + g.es.length > 70 ? ' long' : '') + '"><b>' + esc(g.eu) + '</b> = ' + esc(g.es) + '</div><p class="jk-hint">¿La traducción es correcta?</p>') +
        '<div class="jk-opts jk-tf"><button type="button" class="jk-opt" data-v="1"><span class="kb">1</span>✓ Egia</button><button type="button" class="jk-opt" data-v="0"><span class="kb">2</span>✗ Gezurra</button></div>';
    } else if (it.mota === 'lotu'){
      // Bikoteak: las dos columnas en euskera (euEu), la pista = / ↔ en el nivel 1 (subak) y, en el 2, palabras de más a la derecha (dekoiak, data-i = -1)
      var L = shuffle(it.pairs.map(function(p, i){ return i; })), R = shuffle(it.pairs.map(function(p, i){ return { i:i, t:p.r }; }).concat((it.dekoiak || []).map(function(t){ return { i:-1, t:t }; })));
      var subak = it.subak || (it.g === 'lotu' && it.lv === 1);
      it._miss = it.pairs.map(function(){ return false; }); it._left = it.pairs.length; it._sel = null;
      h = '<div class="jk-lv-t">' + esc(it.titulua) + '</div><div class="jk-lotu"><div class="jk-lcol">' +
        L.map(function(i){ var p = it.pairs[i]; return '<button type="button" class="jk-tile eu" data-i="' + i + '" data-l="l">' + esc(p.l) + (p.sub && subak ? '<small>' + esc(p.sub) + '</small>' : '') + '</button>'; }).join('') + '</div><div class="jk-lcol">' +
        R.map(function(x){ return '<button type="button" class="jk-tile ' + (it.euEu ? 'eu' : 'es') + '" data-i="' + x.i + '" data-l="r">' + esc(x.t) + '</button>'; }).join('') + '</div></div>' +
        '<p class="jk-hint">Toca una casilla de cada columna para unirlas.' + (it.dekoiak && it.dekoiak.length ? ' A la derecha sobran ' + it.dekoiak.length + '.' : '') + '</p>';
    } else if (it.mota === 'ordenatu'){
      it._built = [];
      h = esHtml(it.cue, it.info && it.info.cl) + '<div class="jk-answer" id="ans" aria-label="Tu frase"></div>' +
        '<div class="jk-bank" id="bank">' + shuffle(it.toks.map(function(w, k){ return { w:w, k:k }; })).map(function(x){ return '<button type="button" class="jk-tok" data-k="' + x.k + '">' + esc(x.w) + '</button>'; }).join('') + '</div>' +
        '<p class="jk-hint">Toca las palabras en orden' + (it.end ? ' (la frase acaba en «' + esc(it.end) + '»)' : '') + '. Toca una de arriba para devolverla.</p>';
    } else if (it.mota === 'zuhaitza'){
      it._fam = null; it._k = null;
      h = promptHtml(it) + (it.info && it.info.es ? esHtml(it.info.es, it.info.cl) : '') + treeHtml(it, false) +
        (it.aukeraZ ? '<div class="znum" id="znum" hidden><span>¿Número?</span>' + ['sg', 'pl', 'mg'].map(function(z){ return '<button type="button" class="btn small" data-z="' + z + '">' + E.ZENB_LBL[z] + '</button>'; }).join('') + '</div>' : '') +
        '<p class="jk-hint">' + (it.lv === 0 ? 'La familia ya está marcada: elige la hoja (el caso) de la palabra marcada.' : it.lv === 1 ? 'Elige la hoja (el caso) de la palabra marcada.' : 'Elige la hoja y luego el número.') + '</p>';
    } else if (it.mota === 'adarra'){
      it._k = null; it._z = it.zFixed != null ? it.zFixed : null;
      h = promptHtml(it) + cuesHtml(it) + treeHtml(it, true) +
        (it.zFixed == null ? '<div class="znum" id="znum"><span>Número</span>' + ['sg', 'pl', 'mg'].map(function(z){ return '<button type="button" class="btn small" data-z="' + z + '">' + E.ZENB_LBL[z] + '</button>'; }).join('') + '</div>'
                           : '<p class="jk-hint">Número: <b>' + esc(E.ZENB_LBL[it.zFixed] || '') + '</b></p>') +
        '<div class="prev"><span>Tu forma:</span> <b id="prev">—</b> <button type="button" class="btn primary" data-a="adarra" disabled>Egiaztatu</button></div>';
    } else if (it.mota === 'puzzlea'){
      var chips = it.chips.concat(it.decoys);
      it._order = [];
      h = esHtml(it.cue, it.info && it.info.cl) + (it.eszena ? '<p class="esz">Eszena: <b>' + esc(it.eszena) + '</b> · sobran piezas de esta escena</p>' : '') +
        '<div class="jk-answer pzl" id="ans" aria-label="Tu frase"></div>' +
        '<div class="jk-bank pzl" id="bank">' + shuffle(chips).map(chipHtml).join('') + '</div>' +
        '<div class="prev"><button type="button" class="btn primary" data-a="puzzlea">Egiaztatu</button></div>' +
        '<p class="jk-hint">' + (it.lv === 0 ? 'Toca las piezas en orden.' : 'Elige la forma de cada pieza y ponlas en orden.' + (it.lv === 2 ? ' Dos piezas sobran.' : '')) + ' Toca una pieza de arriba para devolverla.</p>';
    }
    return h;
  }
  function chipHtml(c){
    var k = String(c.k || '').replace('+', ''), cls = 'chip k-' + (k || 'beste') + (c.decoy ? ' dec' : '');
    var inner = c.opts ? '<select aria-label="Forma de ' + esc(c.lema) + '">' + c.opts.map(function(o){ return '<option>' + esc(o) + '</option>'; }).join('') + '</select><small>' + esc(c.lema) + '</small>'
                       : '<b>' + esc(c.decoy ? c.f0 : c.ok) + '</b>';
    return '<span class="' + cls + '" data-c="' + esc(c.j) + '" role="button" tabindex="0">' + inner + '</span>';
  }
  function treeHtml(it, adarra){
    var fh = adarra ? it.famHint : (it.lv === 0 ? it.ok.fam : null);
    return '<div class="tree" role="group" aria-label="Kasuen zuhaitza">' + D.EL.familiak.map(function(f){
      var hint = fh && fh === f[0] ? ' hint' : (fh ? ' dim' : '');
      return '<div class="fam' + hint + '" data-fam="' + f[0] + '"><div class="fam-h">' + esc(f[1]) + '</div><div class="leaves">' +
        f[2].map(function(k){ if (adarra && k === 'mugagabe') return ''; var c = E.KAS[k]; return '<button type="button" class="leaf k-' + k + '" data-leaf="' + k + '" title="' + esc(c.qw) + '"><b>' + esc(c.eu) + '</b><small>' + esc(c.qw) + '</small></button>'; }).join('') +
        '</div></div>';
    }).join('') + '</div>';
  }
  function afterRender(it){
    if (it.mota === 'idatzi'){ var i = $('wr'); if (i) setTimeout(function(){ i.focus(); }, 0); }
    if (it.mota === 'hizkiak'){ hzCenter(it); hzClock(it); setTimeout(function(){ hzFocus(it); }, 0); }
  }

  // ── Hizkiak: la rueda de letras
  var hzT = null;
  var HZ_C = { iz:'izena · sustantivo', ad:'aditza · verbo', zenb:'zenbakia · número', kasu:'deklinabidea · forma declinada' };
  // Azalpenak: el tipo de cada palabra
  var AZ_C = { iz:'izena · sustantivo', ad:'aditza · verbo', izl:'izenondoa · adjetivo', adb:'adberbioa · adverbio', zenb:'zenbakia · número', izord:'izenordaina · pronombre',
    det:'determinatzailea · determinante', jun:'lokailua · conjunción o partícula', post:'postposizioa · posposición', lek:'leku-izena · lugar' };
  function hzCat(L){ return L.c === 'az' ? (AZ_C[L.kat] || L.kat) : HZ_C[L.c]; }
  var EEH_SRC = 'Definición: <a href="https://www.ehu.eus/eeh/" target="_blank" rel="noopener">Egungo Euskararen Hiztegia (EEH)</a> · Ibon Sarasola, UPV/EHU · <a href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noopener">CC BY 4.0</a>';
  // la definición con la palabra tapada (▢▢▢) y las remisiones del diccionario (ik …, ant …) en pequeño
  function azDef(q){ return esc(q).replace(/▢▢▢/g, '<span class="hz-mask" aria-label="palabra tapada">▢▢▢</span>').replace(/(^|[.;]\s)((?:ik|ant)\.? [^.]*\.?)\s*$/, '$1<small class="hz-ik">$2</small>'); }
  var HZ_TIME = [[0, 'sin tiempo'], [180, '3 min'], [300, '5 min'], [480, '8 min']];
  function hzStop(){ if (hzT){ clearInterval(hzT); hzT = null; } }
  function hzClue(L){ if (L.c === 'az') return L.q.length > 70 ? L.q.slice(0, 68) + '…' : L.q; return L.c === 'kasu' ? L.q + ' (' + L.es + ') · ' + L.sub : L.c === 'zenb' ? L.q : '«' + L.q + '»'; }
  function hzHtml(it){
    var n = it.letrak.length;
    it._st = it.letrak.map(function(){ return ''; }); it._a = it.letrak.map(function(){ return ''; }); it._seen = it.letrak.map(function(){ return false; }); it._p = it.letrak.map(function(){ return 0; }); it._an = it.letrak.map(function(){ return false; }); it._anV = it.letrak.map(function(){ return false; });
    it._i = 0; it._seen[0] = true; it._t = +UI.hzT || 0; it._left = it._t; it._k = it.letrak.map(function(){ return -1; });
    var bubbles = it.letrak.map(function(L, i){
      var ang = -Math.PI / 2 + i * 2 * Math.PI / n, x = 50 + 44 * Math.cos(ang), y = 50 + 44 * Math.sin(ang);
      return '<span class="hz-l" data-hl="' + i + '" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%" aria-hidden="true">' + esc(L.l) + '</span>';
    }).join('');
    return '<div class="hz-wrap"><div class="hz-wheel">' + bubbles + '<div class="hz-c" id="hzc" aria-live="polite"></div></div>' + (it.az ? '<div class="hz-def" id="hzdef" aria-live="polite"></div>' : '') +
      (it.aukerak ? '<div class="hz-opts" id="hzopts" role="group" aria-label="Elige la respuesta de esta letra"></div><div class="hz-ob"><button type="button" class="btn" data-a="hz-pasa">Pasa ⏭</button></div>' :
      '<div class="hz-pista" id="hzpista" aria-live="polite"></div>' + (it.az ? '<div class="hz-an" id="hzan"></div>' : '') +
      '<form class="hz" autocomplete="off"><input type="text" id="hz" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Tu respuesta para esta letra" placeholder="escribe y pulsa Intro"><button type="submit" class="btn primary">Egiaztatu</button><button type="button" class="btn" data-a="hz-pasa" title="También: Intro con la casilla vacía">Pasa ⏭</button></form>') +
      '<p class="hz-fb" id="hzfb" aria-live="polite"></p><div class="hz-azw" id="hzaz"></div>' +
      '<div class="hz-bar"><span id="hzcnt"></span><label class="hz-tl">⏱ <select id="hzT" aria-label="Tiempo para la rueda">' + HZ_TIME.map(function(o){ return '<option value="' + o[0] + '"' + (o[0] === it._t ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select> <b id="hzclock"></b></label><button type="button" class="btn small" data-a="hz-amaitu">Terminar la rueda</button></div>' +
      (it.aukerak ? '<p class="jk-hint">Una definición por letra y cuatro opciones: la buena empieza por esa letra o, si lo pone, la contiene. Elige con el ratón o con las teclas 1–4; las pasadas vuelven al final. Debajo sale la explicación de la letra que acabas de contestar.</p></div>'
        : it.az ? '<p class="jk-hint">Una palabra por letra, con su definición en euskera del diccionario EEH (la palabra va tapada: ▢▢▢). La respuesta empieza por esa letra o, si lo pone, la contiene; escríbela en forma de diccionario (etxe, jan, polit). Si no te sale, 💡 (o la tecla ?) da dos pistas, una detrás de otra: una explicación más fácil (A1–A2) y cuántas letras tiene. Y cuando quieras, 🧠 Análisis: qué clase de palabra es, todas las acepciones del EEH con sus claves, su declinación o conjugación con la raíz tapada, su red en Buruko neurona y una frase en piezas (cuenta como pista). Intro con la casilla vacía para pasar: las pasadas vuelven al final. Al contestar ves la palabra en castellano, una frase del banco donde sale y el análisis completo.</p></div>'
        : '<p class="jk-hint">Una definición por letra: la respuesta empieza por esa letra o, si lo pone, la contiene. Escribe la forma de diccionario (etxe, jan) o la forma declinada que se pide. Si no te sale, 💡 (o la tecla ?) da dos pistas, una detrás de otra: otra letra que lleva y cuántas letras tiene. Intro con la casilla vacía para pasar: las pasadas vuelven al final. Debajo sale la explicación de la letra que acabas de contestar.</p></div>');
  }
  function hzCenter(it){
    var L = it.letrak[it._i], c = $('hzc'); if (!c) return;
    if (L.c === 'az'){
      c.innerHTML = '<b class="hz-big">' + esc(L.l.toUpperCase()) + '</b><span class="hz-arau">' + (L.arau === 'hasi' ? 'empieza por' : 'contiene la') + ' ' + esc(L.l.toUpperCase()) + '</span><span class="hz-cat">' + esc(hzCat(L)) + '</span><span class="hz-azd">la definición, debajo ↓</span>';
      var dv = $('hzdef'); if (dv) dv.innerHTML = '<p class="hz-dq" lang="eu">' + azDef(L.q) + '</p><p class="hz-dsrc">' + EEH_SRC + '</p>';
    } else
    c.innerHTML = '<b class="hz-big">' + esc(L.l.toUpperCase()) + '</b><span class="hz-arau">' + (L.arau === 'hasi' ? 'empieza por' : 'contiene la') + ' ' + esc(L.l.toUpperCase()) + '</span><span class="hz-cat">' + HZ_C[L.c] + '</span>' +
      '<span class="hz-q">' + (L.c === 'kasu' ? '<b>' + esc(L.q) + '</b> <small>(' + esc(L.es) + ')</small><br><small>' + esc(L.sub) + '</small>' : L.c === 'zenb' ? '<b class="hz-n">' + esc(L.q) + '</b>' : '«' + esc(L.q) + '»') +
      (L.cl && L.c !== 'zenb' ? ' <span class="cl" title="Traducción de Claude">⚠</span>' : '') + '</span>';
    document.querySelectorAll('#q .hz-l').forEach(function(b, i){ b.classList.toggle('cur', i === it._i); });
    hzPistaRender(it);
    var op = $('hzopts');
    if (op) op.innerHTML = L.aukerak.map(function(f, k){ return '<button type="button" class="jk-opt hz-o" data-hzo="' + k + '"><span class="kb">' + (k + 1) + '</span>' + esc(f) + '</button>'; }).join('');
    var ok = 0, no = 0, pa = 0; it._st.forEach(function(x){ if (x === 'ok') ok++; else if (x === 'no') no++; else if (x === 'pasa') pa++; });
    $('hzcnt').innerHTML = '<b class="okc">✓ ' + ok + '</b> · <b class="noc">✗ ' + no + '</b> · ⏭ ' + pa + ' · quedan ' + (it.letrak.length - ok - no);
  }
  // las dos pistas de la letra que está en el centro: se piden una detrás de otra y se quedan si la letra vuelve
  function hzPistaRender(it){
    var el = $('hzpista'); if (!el) return;
    var L = it.letrak[it._i], n = it._p[it._i] || 0, P = E.hzPista(L, n), h = '';
    if (n >= 1 && L.c === 'az') h += '<p class="hz-px hz-lag" lang="eu">💡 ' + esc(P.lag) + ' <span class="cl" title="Pista fácil escrita por Claude a partir de la definición del EEH">⚠ Claude</span></p>';
    else if (n >= 1) h += '<p class="hz-px">💡 ' + (P.x ? 'También lleva la <b>' + esc(P.x.toUpperCase()) + '</b>' : 'No lleva ninguna otra letra') + '</p>';
    if (n >= 2){
      var max = 0, said = [];
      P.hitzak.forEach(function(w){ max = Math.max(max, w.length); said.push(w.map(function(ch){ return ch ? ch.toUpperCase() : 'hueco'; }).join(', ')); });
      h += '<div class="hz-pt" role="img" aria-label="' + esc(P.luzera + ' letras: ' + said.join('; espacio; ')) + '">' +
        P.hitzak.map(function(w){ return '<span class="hz-pw">' + w.map(function(ch){ return '<i' + (ch ? ' class="on"' : '') + '>' + esc(ch.toUpperCase()) + '</i>'; }).join('') + '</span>'; }).join('') + '</div>' +
        '<p class="hz-pn">' + P.luzera + ' letras' + (P.hitzak.length > 1 ? ' en ' + P.hitzak.length + ' palabras (' + P.hitzak.map(function(w){ return w.length; }).join(' + ') + ')' : '') + '</p>';
      el.dataset.max = max;
    }
    if (n < 2) h += '<button type="button" class="btn small" data-a="hz-pista" title="También: la tecla ? en la casilla">💡 ' + (n ? 'Pista 2: cuántas letras' : L.c === 'az' ? 'Pista 1: más fácil (A1–A2)' : 'Pista 1: una letra más') + '</button>';
    if (L.c === 'az') h += ' <button type="button" class="btn small hz-anb" data-a="hz-analisia" aria-expanded="' + (it._an[it._i] ? 'true' : 'false') + '" aria-controls="hzan" title="Otra pista, cuando quieras: clasificación, todas las acepciones del EEH con sus claves, declinación o conjugación, la red de Buruko neurona y la frase en piezas, con la palabra tapada">🧠 ' + (it._an[it._i] ? 'Ocultar el análisis' : 'Análisis') + '</button>';
    el.innerHTML = h;
    hzAnRender(it);
    var pt = el.querySelector('.hz-pt');     // las palabras largas (kontsumitzailearengandik) encogen para caber en una línea
    if (pt) pt.style.fontSize = Math.max(10, Math.min(18, Math.floor(el.clientWidth / (+el.dataset.max * 1.24)))) + 'px';
  }
  function hzPista(){
    var it = G && G.it; if (!it || it.mota !== 'hizkiak' || G.done) return;
    if ((it._p[it._i] || 0) < 2){ it._p[it._i]++; hzPistaRender(it); }
    var inp = $('hz'); if (inp) inp.focus({ preventScroll:true });
  }
  // Azalpenak · 🧠 Análisis: otra pista que se abre y se cierra; abrirla una vez cuenta como pista de esa letra
  function hzAnalisia(){
    var it = G && G.it; if (!it || it.mota !== 'hizkiak' || !it.az || G.done) return;
    var i = it._i; it._an[i] = !it._an[i]; if (it._an[i]) it._anV[i] = true;
    hzPistaRender(it);
    var b = document.querySelector('#hzpista [data-a="hz-analisia"]'); if (b) b.focus({ preventScroll:true });
  }
  function hzAnN(it, i){ return (it._p[i] || 0) + (it._anV && it._anV[i] ? 1 : 0); }
  function hzAnRender(it){
    var el = $('hzan'); if (!el) return;
    var L = it.letrak[it._i];
    if (L.c !== 'az' || !it._an[it._i]){ el.innerHTML = ''; return; }
    el.innerHTML = azAnHtml(E.azAnalisia(L), true);
    hzWires(el);
  }
  function hzClock(it){
    hzStop();
    var el = $('hzclock'); if (!el) return;
    if (!it._t){ el.textContent = ''; return; }
    var end = Date.now() + it._left * 1000;
    function tick(){
      if (!G || G.it !== it || G.done){ hzStop(); return; }
      var sec = Math.max(0, Math.round((end - Date.now()) / 1000)); it._left = sec;
      el.textContent = Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2);
      if (!sec){ hzStop(); hzEnd(); }
    }
    tick(); hzT = setInterval(tick, 1000);
  }
  // el foco: en la casilla al escribir; con opciones, en la primera (las teclas 1–4 valen igual)
  function hzFocus(it){ var el = it.aukerak ? document.querySelector('#hzopts [data-hzo]') : $('hz'); if (el) el.focus({ preventScroll:true }); }
  function hzMark(i){ var b = document.querySelector('#q .hz-l[data-hl="' + i + '"]'); if (!b) return; b.classList.remove('ok', 'no', 'pasa'); if (G.it._st[i]) b.classList.add(G.it._st[i]); }
  function hzSubmit(txt, k){
    var it = G && G.it; if (!it || it.mota !== 'hizkiak' || G.done) return;
    var i = it._i, L = it.letrak[i], fb = $('hzfb'), az = $('hzaz');
    if (!txt){ it._st[i] = 'pasa'; fb.innerHTML = '<span class="pa">⏭ ' + esc(L.l.toUpperCase()) + ': pasada, vuelve al final.</span>'; if (az) az.innerHTML = ''; }
    else {
      var r = E.hizkia(L, txt); it._a[i] = txt; it._st[i] = r.ok ? 'ok' : 'no'; if (k != null) it._k[i] = k;
      var np = hzAnN(it, i), pz = np ? ' <small>(con ' + (np === 1 ? '1 pista' : np + ' pistas') + (it._anV && it._anV[i] ? ', una el análisis' : '') + ')</small>' : '';
      fb.innerHTML = r.ok ? '<span class="okc">✓ ' + esc(L.l.toUpperCase()) + ' · ' + esc(L.eu) + pz + '</span>'
                          : '<span class="noc">✗ ' + esc(L.l.toUpperCase()) + ': era <b>' + esc(L.eu) + '</b>' + (r.gertu && !it.aukerak ? ' (casi)' : '') + ' · has ' + (it.aukerak ? 'elegido' : 'escrito') + ' «' + esc(txt) + '»</span>';
      if (az){ az.innerHTML = hzAzHtml(it, i, r.ok ? 1 : 0, txt); hzWires(az); }
    }
    hzMark(i); var inp = $('hz'); if (inp) inp.value = '';
    var n = it.letrak.length;
    for (var d = 1; d <= n; d++){ var j = (i + d) % n; if (it._st[j] === '' || it._st[j] === 'pasa'){ it._i = j; it._seen[j] = true; hzCenter(it); hzFocus(it); return; } }
    hzEnd();
  }
  // ── la explicación de una letra (las dos ruedas): r = 1 bien · 0 mal · -1 pasada · null sin ver; bare = sin la línea de cabecera (en el resumen ya está)
  function kasuLbl(k, z){ var K = E.KAS[k]; return (K ? K.eu + ' · ' + K.qw : k) + (z ? ' · ' + (E.ZENB_LBL[z] || z) : ''); }
  function hzAzHtml(it, i, r, txt, bare){
    var L = it.letrak[i], A = E.hzAzalpena(L), rows = [], h = '';
    var cl = function(f){ return f ? ' <span class="cl" title="Traducción de Claude, sin revisar por el libro">⚠</span>' : ''; };
    var arau = (L.arau === 'hasi' ? 'empieza por ' : 'contiene la ') + L.l.toUpperCase();
    if (A.azalpena){
      var Z0 = A.azalpena;
      rows.push(['Definición', '<span lang="eu">' + azDef(Z0.def) + '</span> <small>(EEH' + (Z0.etik ? ' · ' + esc(Z0.etik) : '') + ')</small>']);
      rows.push(['Pista fácil', '<span lang="eu">' + esc(Z0.lag) + '</span> <span class="cl" title="Pista fácil escrita por Claude a partir de la definición del EEH">⚠ Claude</span>']);
      rows.push(['Palabra', '<b>' + esc(L.eu) + '</b> = ' + esc(Z0.es) + cl(Z0.cl) + ' · ' + esc(hzCat(L)) + ' · ' + arau]);
    }
    else if (L.c === 'kasu') rows.push(['Pregunta', '<b>' + esc(L.q) + '</b>' + (String(L.es).toLowerCase() !== String(L.q).toLowerCase() ? ' (' + esc(L.es) + ')' + cl(1) : '') + ' · ' + esc(L.sub) + ' · ' + arau]);
    else rows.push(['Pregunta', (L.c === 'zenb' ? '<b>' + esc(L.q) + '</b>' : '«' + esc(L.q) + '»' + cl(L.cl)) + ' · ' + esc(HZ_C[L.c]) + ' · ' + arau]);
    if (A.kasua){
      var K = A.kasua;
      rows.push(['Caso', '<span class="hz-k k-' + esc(K.k) + '">' + esc(K.eu) + '</span> ' + esc(K.qw) + ' · ' + esc(K.tipo) + (K.rol ? ' · ' + esc(K.rol) : '')]);
      rows.push(['Número', esc(K.zenb || 'nombre propio, sin número')]);
      rows.push(['Forma', '<span class="hz-fm k-' + esc(K.k) + '"><b>' + esc(K.oina) + '</b>' + (K.amaiera ? '<i>-' + esc(K.amaiera) + '</i>' : '') + '</span> = <b>' + esc(L.eu) + '</b>' +
        (K.oina.toLowerCase() !== K.lema.toLowerCase() ? ' <small>(raíz: ' + esc(K.lema) + ')</small>' : '') + (K.short ? ' <small>· ' + md(K.short) + '</small>' : '')]);
      if (K.key) rows.push(['Regla', md(K.key)]);
      if (K.taula.length > 1) rows.push(['En cada número', K.taula.map(function(x){ return '<span class="hz-tz' + (x.z === K.z ? ' on' : '') + '">' + esc(x.lbl) + ' <b>' + esc(x.f) + '</b></span>'; }).join(' · ')]);
    } else if (A.izena){
      rows.push(['Palabra', '<b>' + esc(L.eu) + '</b> = ' + esc(A.izena.es) + cl(A.izena.cl) + (A.izena.sg ? ' · ' + esc(A.izena.sg) + ' <small>(singular)</small>' : '') + (A.izena.pl ? ' · ' + esc(A.izena.pl) + ' <small>(plural)</small>' : '')]);
    } else if (A.aditza){
      var V = A.aditza;
      rows.push(['Verbo', '<b>' + esc(L.eu) + '</b> = ' + esc(V.es) + cl(V.cl) + (V.part ? ' · participio <b>' + esc(V.part) + '</b> · imperfectivo <b>' + esc(V.burutugabea) + '</b> · futuro <b>' + esc(V.geroa) + '</b>' : '')]);
    } else if (A.zenbakia){
      var Z = A.zenbakia.zatiak;
      rows.push(['Número', '<b>' + esc(L.eu) + '</b> = ' + esc(L.q) + (Z ? ' · ' + esc(Z[0].eu) + ' (' + Z[0].n + ') + <i>ta</i> + ' + esc(Z[2].eu) + ' (' + Z[2].n + '): de veinte en veinte, unidos con <i>-ta</i>' : '')]);
    }
    if (r === 0 && it.aukerak && it._k && it._k[i] >= 0 && L.aukInfo[it._k[i]]){
      var inf = L.aukInfo[it._k[i]], f = L.aukerak[it._k[i]], d = '';
      if (inf.irak) d = inf.irak.map(function(x){ return kasuLbl(x.k, x.z); }).join(', o ');
      else if (inf.n != null) d = String(inf.n);
      else if (inf.es) d = '«' + inf.es + '»';
      rows.push(['Tu opción', '<b>' + esc(f) + '</b> = ' + esc(d) + (inf.cl ? cl(1) : '')]);
    }
    if (!bare){
      var st = r === 1 ? '<b class="okc">✓ ' + esc(L.l.toUpperCase()) + '</b> ' : r === 0 ? '<b class="noc">✗ ' + esc(L.l.toUpperCase()) + '</b> ' : '<b>' + esc(L.l.toUpperCase()) + '</b> ';
      h += '<p class="hz-azh">' + st + 'Respuesta: <b>' + esc(L.eu) + '</b>' + (r === 0 && txt ? ' · has ' + (it.aukerak ? 'elegido' : 'escrito') + ' «' + esc(txt) + '»' : '') + (it._p && hzAnN(it, i) ? ' · 💡 ' + hzAnN(it, i) : '') + '</p>';
    }
    h += '<dl class="hz-azg">' + rows.map(function(x){ return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl>';
    var S = A.esaldia;
    if (S){
      var a = E.piezak(S.si) || [];
      h += '<div class="hz-azs"><p class="hz-azt">En una frase del banco' + (S.berdina ? '' : ' (aquí sale como <b>' + esc(S.forma) + '</b>' + (S.fk ? ', ' + esc(kasuLbl(S.fk, S.fz)) : '') + ')') + '</p>' +
        (S.testua ? '<p class="hz-azp" lang="eu">' + azMark(S.eu, S.forma) + '</p>' :
        '<div class="pcs"><svg class="wires" aria-hidden="true"></svg>' + a.map(function(p, j){ var x = pzHtml(p); return S.marks.indexOf(j) >= 0 ? x.replace('<span class="pz ', '<span class="pz mk ') : x; }).join('') + '</div>') +
        (S.es ? '<p class="ex-es">' + esc(S.es) + cl(S.info.cl) + '</p>' : '') +
        (S.lerroak.length ? '<ul class="ex-g">' + S.lerroak.map(function(l){ return '<li><b>' + l[0] + '</b>' + esc(l[1]) + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="src">' + esc(S.info.src) + (S.info.p ? ' · or. ' + esc(S.info.p) : '') + (S.info.m ? ' · ' + esc(S.info.m) : '') + '</p></div>';
    } else h += '<p class="hz-azno">Esta palabra no sale en ninguna frase del banco de Jokoa.</p>';
    // Azalpenak: debajo de la frase, el análisis que daba la pista 🧠, ahora con la palabra a la vista
    if (A.azalpena) h += '<details class="hz-and"' + (it._anV && it._anV[i] ? ' open' : '') + '><summary>🧠 Análisis completo · clasificación, claves del EEH, ' + (L.kat === 'ad' ? 'conjugación' : 'declinación') + ' y red</summary>' + azAnHtml(E.azAnalisia(L), false, L) + '</details>';
    return '<div class="hz-az">' + h + (A.azalpena ? '<p class="src">' + EEH_SRC + ' · pista fácil: ⚠ Claude · frase y análisis: banco de Jokoa y motor de armairua (⚠ Claude).</p></div>'
      : '<p class="src">Casos y reglas: Kasuen zuhaitza · formas y análisis: motor de armairua (⚠ Claude).</p></div>');
  }
  // ── Azalpenak · 🧠 Análisis (E.azAnalisia): estali = antes de contestar, con la palabra tapada (▢▢▢);
  // sin estali = después, dentro de la explicación, con la palabra marcada (la frase ya sale encima, no se repite)
  var AZ_MASK = '<span class="hz-mask" aria-label="palabra tapada">▢▢▢</span>';
  // las etiquetas del EEH (solo las seguras; las demás salen tal cual)
  var EEH_TAG = { iz:'izena · sustantivo', ad:'aditza · verbo', izond:'izenondoa · adjetivo', adlag:'adizlaguna · adverbio', adb:'adberbioa · adverbio', interj:'interjekzioa · interjección',
    lok:'lokuzioa · locución', izord:'izenordaina · pronombre', izlag:'izenlaguna · complemento del nombre', det:'determinatzailea · determinante', zenbtz:'zenbatzailea · cuantificador',
    post:'postposizioa · posposición', postpos:'postposizioa · posposición', junt:'juntagailua · conjunción', juntag:'juntagailua · conjunción', erak:'erakuslea · demostrativo',
    gald:'galdetzailea · interrogativo', aurriz:'aurrizkia · prefijo', atziz:'atzizkia · sufijo', onom:'onomatopeia', ipar:'Iparraldean · uso del norte', hegoal:'Hegoaldean · uso del sur',
    zah:'zaharkitua · anticuado', irud:'irudizkoa · sentido figurado', hed:'hedaduraz · sentido extendido',
    da:'da · auxiliar NOR (izan): intransitivo', du:'du · auxiliar NOR-NORK (*edun): transitivo', zaio:'zaio · auxiliar NOR-NORI', dio:'dio · auxiliar NOR-NORI-NORK' };
  var EEH_KASU = /^(nor|nork|nori|noren|norekin|norentzat|zerez|non|nongo|nondik|nora|norako|norengan|norengana|norengandik)$/;
  function azNum(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function azAnHtml(A, estali, L){
    var mkH = function(html){ return String(html).replace(/⟦([^⟧]*)⟧/g, function(m, x){ return estali ? AZ_MASK : '<mark>' + x + '</mark>'; }); };
    var mk = function(s){ return mkH(esc(s)); };
    var zat = function(z, k){ if (!z) return estali ? AZ_MASK : ''; var b = estali ? (z.oin ? AZ_MASK + '<i>' + esc(z.atz) + '</i>' : AZ_MASK) : (z.oin ? '<b>' + esc(z.oin) + '</b>' : '') + '<i>' + esc(z.atz) + '</i>'; return '<span class="an-f' + (k ? ' k-' + esc(k) : '') + '">' + b + '</span>'; };
    var tagH = function(t){ return String(t || '').split(/\s+/).filter(Boolean).map(function(x){ return x.split('/').map(function(u){ var d = EEH_TAG[u.replace(/\.$/, '')]; return d ? '<abbr title="' + esc(d) + '">' + esc(u) + '</abbr>' : esc(u); }).join('/'); }).join(' '); };
    var sec = function(id, tit, body, src){ return '<section class="an-s an-s-' + id + '"><h4>' + tit + '</h4>' + body + (src ? '<p class="an-src">' + src + '</p>' : '') + '</section>'; };
    var h = '', S0 = A.sailkapena;
    // 1 · clasificación
    var ch = ['<span class="an-c an-kat">' + esc(AZ_C[S0.kat] || S0.kat) + '</span>'];
    if (S0.eremua) ch.push('<span class="an-c" title="Campo del Hiztegia">' + mk(S0.eremua[0]) + ' · ' + mk(S0.eremua[1]) + '</span>');
    ch.push('<span class="an-c" title="Nivel">' + esc(S0.maila) + '</span>');
    if (S0.bizi) ch.push('<span class="an-c k-norengan" title="Con personas y animales los casos de lugar llevan -gan-: amarengan, amarengana">bizidun · ser vivo (NORENGAN, no NON)</span>');
    S0.tax.forEach(function(t){ ch.push('<span class="an-c an-tx">' + mk(t[1]) + '</span>'); });
    if (S0.etik) ch.push('<span class="an-c an-eeh" title="Etiqueta del EEH en la acepción de la rueda">EEH: ' + tagH(S0.etik) + '</span>');
    h += sec('sk', 'Sailkapena · qué clase de palabra es', '<p class="an-cs">' + ch.join('') + '</p>' +
      (S0.tax.length ? '<ul class="an-txd">' + S0.tax.map(function(t){ return '<li><b>' + mk(t[1]) + '</b> ' + mk(t[2]) + '</li>'; }).join('') + '</ul>' : ''),
      S0.tax.length ? 'Clasificación: Hiztegia · Bakarka (⚠ Claude).' : '');
    // 2 · las claves de todas las acepciones del EEH
    var EE = A.eeh, hs = [], b2 = '';
    EE.a.forEach(function(r){ if (hs.indexOf(r.h) < 0) hs.push(r.h); });
    if (EE.m){
      var top = EE.m[3] || EE.m[0], lv = top >= 100000 ? ['oso ohikoa', 'muy frecuente', 4] : top >= 10000 ? ['ohikoa', 'frecuente', 3] : top >= 1000 ? ['nahiko ohikoa', 'bastante frecuente', 2] : ['ez oso ohikoa', 'poco frecuente', 1];
      b2 += '<p class="an-mz"><span class="an-mzb" role="img" aria-label="' + lv[1] + '">' + [1, 2, 3, 4].map(function(k){ return '<i' + (k <= lv[2] ? ' class="on"' : '') + '></i>'; }).join('') + '</span> <b>' + lv[0] + '</b> · ' + lv[1] + ' <small>(' +
        (EE.m[0] ? azNum(EE.m[0]) + ' agerraldi, ' + azNum(EE.m[1]) + ' liburu eta ' + azNum(EE.m[2]) + ' artikulutan' : '') + (EE.m[0] && EE.m[3] ? '; ' : '') + (EE.m[3] ? 'ETCn ' + azNum(EE.m[3]) + ' agerraldi' : '') + ')</small></p>';
    }
    if (EE.b) b2 += '<p class="an-bf">Cabecera del verbo: <span lang="eu">' + mk(EE.b[0]) + '</span>' + (EE.b[1] ? ' · <abbr title="' + esc(EEH_TAG[EE.b[1]] || '') + '">' + esc(EE.b[1]) + '</abbr>' : '') + ' <small>(participio, raíz y forma en -t(z)en)</small></p>';
    var prevH = null;
    b2 += '<ol class="an-ad">' + EE.a.map(function(r){
      var hh = '';
      if (hs.length > 1 && r.h !== prevH){ hh = '<li class="an-hom">' + (hs.indexOf(r.h) + 1) + '. sarrera' + (hs.indexOf(r.h) === 0 ? ' · la de la rueda' : ' · otra palabra que se escribe igual') + '</li>'; }
      prevH = r.h;
      var notes = r.oh.map(function(n){ return EEH_KASU.test(n) && E.KAS[n] ? '<span class="hz-k k-' + n + '" title="Se usa con el caso ' + esc(E.KAS[n].eu) + ' (' + esc(E.KAS[n].qw) + ')">' + esc(E.KAS[n].eu) + '</span>' : '<small class="an-oh">(' + mk(n) + ')</small>'; }).join(' ');
      return hh + '<li class="' + (r.hau ? 'hau' : '') + (r.def ? '' : ' an-nota') + '"><b class="an-n">' + r.n + '</b>' + (r.tag ? ' <span class="an-tag">' + tagH(r.tag) + '</span>' : '') + (notes ? ' ' + notes : '') +
        (r.def ? ' <span lang="eu">' + mk(r.def).replace(/(^|[.;]\s)((?:ik|ant)\.? [^.]*\.?)\s*$/, '$1<small class="hz-ik">$2</small>') + '</span>' : '') + (r.hau ? ' <span class="an-hau">★ la de la rueda</span>' : '') + '</li>';
    }).join('') + '</ol>';
    h += sec('eeh', 'EEH · todas las acepciones y sus claves', b2, EEH_SRC + '. Las acepciones sin definición son notas de uso del diccionario (con qué se combina la palabra).');
    // 3 · motor de casos: declinación (o las formas del adjetivo) y conjugación
    if (A.deklinabidea){
      var DK = A.deklinabidea, cols = ['sg', 'pl', 'mg'].filter(function(zz){ return DK.familiak.some(function(f){ return f.kasuak.some(function(q){ return q[zz]; }); }); });
      var CL = { sg:'singular', pl:'plural', mg:'sin determinante' };
      var b3 = '<div class="an-dk">' + DK.familiak.map(function(f){
        return '<div class="an-fam"><p class="an-famh"><b>' + esc(f.eu) + '</b> <small>' + esc(f.desc) + '</small></p><table><thead><tr><th></th>' + cols.map(function(zz){ return '<th>' + CL[zz] + '</th>'; }).join('') + '</tr></thead><tbody>' +
          f.kasuak.map(function(q){ return '<tr class="k-' + esc(q.k) + (q.ondo ? ' ondo' : '') + '"><th><span class="hz-k k-' + esc(q.k) + '">' + esc(q.eu) + '</span> <small>' + esc(q.qw) + '</small>' + (q.ondo ? ' <span class="an-ondo" title="Caso natural para esta palabra, según el motor de casos">●</span>' : '') + '</th>' +
            cols.map(function(zz){ return '<td>' + (q[zz] ? zat(q[zz], q.k) : '<span class="an-no">—</span>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      }).join('') + '</div>';
      h += sec('dk', 'Deklinabidea · motor de casos (Kasuen zuhaitza)', '<p class="an-lead">La raíz va tapada; mira cómo se pega cada terminación (con vocal, con consonante, con la -a que se funde). ● = casos naturales para esta palabra.</p>' + b3,
        DK.iturria === 'arauak' ? 'Formas calculadas con las reglas del curso (⚠ Claude): la palabra no tiene tabla propia.' : DK.iturria === 'hiztegia' ? 'Formas: Hiztegia · Bakarka (generadas por reglas, ⚠ Claude).' : 'Formas: motor de armairua (⚠ Claude) · casos y familias: Kasuen zuhaitza.');
    }
    if (A.izenondoa && A.izenondoa.length){
      h += sec('izl', 'Izenondoa · cómo cambia el adjetivo', '<ul class="an-fo">' + A.izenondoa.map(function(x){ return '<li><span>' + esc(x.lbl) + '</span>' + zat(x.zat) + '</li>'; }).join('') + '</ul>', 'Formas: Hiztegia · Bakarka (⚠ Claude).');
    }
    if (A.aditza){
      var AD = A.aditza, b4 = '';
      if (AD.fr.length) b4 += '<p class="an-cs">' + AD.fr.map(function(f){ return '<span class="an-c an-fr">aux. ' + esc(f[1]) + '</span>'; }).join('') + (AD.sint ? '<span class="an-c" title="Tiene formas propias, sin auxiliar (como nago, noa, dakit)">también sintético</span>' : '') + '</p>';
      if (AD.formak.length) b4 += '<ul class="an-fo">' + AD.formak.map(function(x){ return '<li><span>' + esc(x.lbl) + '</span>' + zat(x.zat) + '</li>'; }).join('') + '</ul>';
      if (AD.denborak && AD.denborak.length) b4 += '<table class="an-dn"><caption>Los cinco tiempos con «hura» (' + esc(AD.marko[1]) + ')</caption><tbody>' + AD.denborak.map(function(t){ return '<tr><th>' + esc(t.eu) + ' <small>' + esc(t.es) + '</small></th><td>' + zat(t.zat) + ' <b class="an-aux">' + esc(t.aux) + '</b></td></tr>'; }).join('') + '</tbody></table>';
      if (b4) h += sec('ad', 'Aditza · conjugación', b4, 'Formas: Hiztegia · Bakarka y tablas de auxiliares de Buruko neurona (⚠ Claude).');
    }
    // 4 · Buruko neurona: la red (escenas, patrones y palabras del mismo campo)
    var NE = A.neurona, nodes = [];
    NE.eszenak.forEach(function(s){ nodes.push({ t:'e', l:s.eu, d: s.how === 'l' ? 'lugar' : s.how === 'r' ? 'papel' : 'palabra' }); });
    NE.ereduak.forEach(function(r){ var l = r.mota === 'v' ? (r.obj && r.obj[0] ? r.obj.slice(0, 2).join(', ') : r.frl) : r.v; if (!nodes.some(function(n){ return n.l === l; })) nodes.push({ t:'v', l:l }); if (r.eszena && !nodes.some(function(n){ return n.l === r.eszena; })) nodes.push({ t:'e', l:r.eszena }); });
    NE.eremukoak.forEach(function(w2){ if (nodes.length < 12 && !nodes.some(function(n){ return n.l === w2; })) nodes.push({ t:'w', l:w2 }); });
    if (nodes.length){
      var W = 360, H = 210, cx = W / 2, cy = H / 2, n0 = nodes.length;
      var svg = '<svg class="an-net" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Red de la palabra: ' + esc(nodes.map(function(n){ return n.l; }).join(', ')) + '">' +
        nodes.map(function(n, i){ var a = -Math.PI / 2 + i * 2 * Math.PI / n0; n.x = cx + 138 * Math.cos(a); n.y = cy + 78 * Math.sin(a); return '<line x1="' + cx + '" y1="' + cy + '" x2="' + n.x.toFixed(1) + '" y2="' + n.y.toFixed(1) + '" class="an-l-' + n.t + '"/>'; }).join('') +
        nodes.map(function(n){ return '<g class="an-n-' + n.t + '"><circle cx="' + n.x.toFixed(1) + '" cy="' + n.y.toFixed(1) + '" r="4"/><text x="' + n.x.toFixed(1) + '" y="' + (n.y + (n.y < cy ? -8 : 14)).toFixed(1) + '" text-anchor="middle">' + esc(n.l) + '</text></g>'; }).join('') +
        '<g class="an-n-c"><rect x="' + (cx - 34) + '" y="' + (cy - 13) + '" width="68" height="26" rx="13"/><text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle">' + (estali ? '▢▢▢' : esc(L ? L.eu : '')) + '</text></g></svg>';
      var pat = NE.ereduak.map(function(r){
        if (r.mota === 'v') return '<li><b>' + esc(r.eszena) + '</b>: ' + (estali ? AZ_MASK : '<mark>' + esc(L ? L.eu : '') + '</mark>') + ' <span class="an-c an-fr">' + esc(r.frl) + '</span>' + (r.obj && r.obj.length ? ' · <span class="hz-k k-nor">NOR</span> ' + esc(r.obj.join(', ')) : '') + (r.lek ? ' · + <span class="hz-k k-' + esc(r.lek) + '">' + esc((E.KAS[r.lek] || {}).eu || r.lek) + '</span>' : '') + '</li>';
        if (r.mota === 'o') return '<li><b>' + esc(r.eszena) + '</b>: ' + zat(r.zat, 'nor') + ' <span class="hz-k k-nor">NOR</span> + <i lang="eu">' + esc(r.v) + '</i> <span class="an-c an-fr">' + esc(r.frl) + '</span></li>';
        return '<li><b>' + esc(r.eszena) + '</b>: ' + zat(r.zat, r.k) + ' <span class="hz-k k-' + esc(r.k) + '">' + esc((E.KAS[r.k] || {}).eu || r.k) + '</span> + <i lang="eu">' + esc(r.v) + '</i></li>';
      }).join('');
      h += sec('ne', 'Buruko neurona · la red de la palabra', svg + '<p class="an-lg"><span class="an-n-e">● escena</span> <span class="an-n-v">● patrón</span> <span class="an-n-w">● mismo campo</span></p>' +
        (NE.eszenak.length ? '<p class="an-esz">' + NE.eszenak.map(function(s){ return 'En la escena <b>' + esc(s.eu) + '</b> (' + esc(s.es) + '): ' + (s.how === 'l' ? 'es el lugar' : s.how === 'r' ? 'es un papel, una persona' : 'es una de sus palabras'); }).join(' · ') + '</p>' : '') +
        (pat ? '<ul class="an-pat">' + pat + '</ul>' : ''), 'Escenas y patrones: Buruko neurona (⚠ Claude) · campo: Hiztegia.');
    }
    // 5 · la frase del banco en piezas, con la palabra tapada (después de contestar ya sale arriba, entera)
    var SA = A.esaldia;
    if (estali && SA){
      var b5 = SA.piezak ? '<div class="pcs"><svg class="wires" aria-hidden="true"></svg>' + SA.piezak.map(function(x){
        var p2 = x.p.slice(), mark = x.mk;
        if (mark){ p2[0] = x.zat ? '\u0001' : x.t; p2[2] = ''; }
        else { p2[0] = x.t; if (/⟦/.test(x.t) || (L && p2[2] && lc(p2[2]) === lc(L.eu))) p2[2] = ''; }
        var hp = pzHtml(p2);
        if (mark) hp = hp.replace('<b>\u0001</b>', '<b>' + (x.zat && x.zat.oin ? AZ_MASK + esc(x.zat.atz) : AZ_MASK) + '</b>').replace('<span class="pz ', '<span class="pz mk ');
        return mkH(hp);
      }).join('') + '</div>' : '<p class="hz-azp" lang="eu">' + mk(SA.testua) + '</p>';
      b5 += SA.lerroak.length ? '<ul class="ex-g">' + SA.lerroak.map(function(l){ return '<li><b>' + l[0] + '</b>' + mk(l[1]) + '</li>'; }).join('') + '</ul>' : '';
      h += sec('fr', 'Esaldia · la palabra en una frase, por piezas', '<div class="hz-azs">' + b5 + '</div>', esc(SA.src.src) + ' · piezas y líneas: motor de armairua (⚠ Claude). Sin traducción, para no dar la respuesta.');
    }
    return '<div class="hz-anw' + (estali ? ' estali' : '') + '">' + (estali ? '<p class="an-h">🧠 Análisis <small>· la palabra va tapada (▢▢▢) · cuenta como pista</small></p>' : '') + h + '</div>';
  }
  // la frase sin piezas: el texto con la forma de la palabra marcada
  function azMark(txt, f){ var lf = lc(f); return esc(txt).replace(/[A-Za-zÑñÜü]+/g, function(t){ return lc(t) === lf ? '<mark>' + t + '</mark>' : t; }); }
  // los hilos del espejo del auxiliar a su palabra, como en Hitz-motorra
  function hzWires(root){
    (root || document).querySelectorAll('.hz-azs .pcs').forEach(function(pcs){
      var svg = pcs.querySelector('svg.wires'); if (!svg || !pcs.offsetParent) return; svg.innerHTML = '';
      var R = pcs.getBoundingClientRect(); svg.setAttribute('width', pcs.scrollWidth); svg.setAttribute('height', pcs.scrollHeight);
      pcs.querySelectorAll('.mirror i[data-tag]').forEach(function(t){
        var src = pcs.querySelector('.pz[data-case="' + t.dataset.tag + '"]'); if (!src) return;
        var a = src.getBoundingClientRect(), b = t.getBoundingClientRect();
        var x1 = a.left + a.width / 2 - R.left, y1 = a.top - R.top, x2 = b.left + b.width / 2 - R.left, y2 = b.top - R.top;
        var top = Math.min(y1, y2) - 10 - Math.min(12, Math.abs(x2 - x1) * .04);     // como mucho 22 px por encima: cabe en el hueco de arriba
        var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M' + x1 + ' ' + y1 + ' C ' + x1 + ' ' + top + ', ' + x2 + ' ' + top + ', ' + x2 + ' ' + (y2 - 1));
        path.setAttribute('fill', 'none'); path.setAttribute('stroke', getComputedStyle(t).color); path.setAttribute('stroke-width', 1.3); path.setAttribute('opacity', '.7');
        svg.appendChild(path);
      });
    });
  }
  var rzT = null;
  window.addEventListener('resize', function(){ clearTimeout(rzT); rzT = setTimeout(function(){ hzWires(document.getElementById('q')); hzWires(document.getElementById('fb')); }, 150); });
  document.addEventListener('toggle', function(e){ var d = e.target; if (!d || !d.closest || !d.closest('.hz-sum')) return; if (d.classList.contains('hz-and')){ if (d.open) hzWires(d); return; } d.parentNode.classList.toggle('open', d.open); if (d.open) hzWires(d); }, true);
  function hzEnd(){
    var it = G && G.it; if (!it || it.mota !== 'hizkiak' || G.done) return;
    hzStop();
    answer(it.letrak.map(function(L, i){ return { a: it._st[i] === 'ok' || it._st[i] === 'no' ? it._a[i] : '', ikusi: !!it._seen[i], p: hzAnN(it, i), k: it._k[i] }; }));
  }

  // ── respuestas
  function onClick(e){
    var a = e.target.closest('[data-maila]'); if (a){ setFilter('maila', a.dataset.maila); return; }
    a = e.target.closest('[data-iturria]'); if (a){ setFilter('iturria', a.dataset.iturria); return; }
    a = e.target.closest('a.jk-lv.off'); if (a){ e.preventDefault(); return; }
    a = e.target.closest('[data-plan]'); if (a){ startPlan(a.dataset.plan); return; }
    if (e.target.closest('#txap, [data-tx]') && txClick(e)) return;
    a = e.target.closest('[data-fokua]'); if (a){ e.preventDefault(); startFocus(a.dataset.fokua); return; }
    a = e.target.closest('[data-a]');
    if (a){
      var act = a.dataset.a;
      if (act === 'next'){ nextItem(); return; }
      if (act === 'amaitu'){ report(); return; }
      if (act === 'jarraitu'){ if (G && !G.plan && !G.wasPlan){ G.log = []; G.n = G.ok = 0; nextItem(); } else location.hash = 'jokoak'; return; }
      if (act === 'adarra'){ answerAdarra(); return; }
      if (act === 'hz-pasa'){ hzSubmit(''); return; }
      if (act === 'hz-pista'){ hzPista(); return; }
      if (act === 'hz-analisia'){ hzAnalisia(); return; }
      if (act === 'hz-amaitu'){ hzEnd(); return; }
      if (act === 'puzzlea'){ answerPuzzle(); return; }
      if (act === 'reset'){ if (confirm('¿Borrar todo el progreso de Jokoa · orokorra? (la lista de preparación vuelve a cero)')){ var st0 = E.fix(null); st0.t = Date.now(); saveSt(st0); renderChecklist(); } return; }   // se guarda vacío, no se borra: así el perfil también vuelve a cero
    }
    if (!G || !G.it || $('play').hidden) return;
    var it = G.it;
    if (e.target.closest('#fb')) stopAuto();
    if (G.done) return;
    if (it.mota === 'hizkiak'){ var ho = e.target.closest('[data-hzo]'); if (ho && it.aukerak){ var Lh = it.letrak[it._i]; hzSubmit(Lh.aukerak[+ho.dataset.hzo], +ho.dataset.hzo); } return; }
    if (it.mota === 'aukera'){ var b = e.target.closest('.jk-opt'); if (b && !b.disabled) answer(+b.dataset.k); return; }
    if (it.mota === 'egia'){ var bt = e.target.closest('.jk-opt'); if (bt && !bt.disabled) answer(bt.dataset.v === '1'); return; }
    if (it.mota === 'lotu'){ clickLotu(e); return; }
    if (it.mota === 'ordenatu'){ clickOrdena(e); return; }
    if (it.mota === 'zuhaitza'){ clickTree(e); return; }
    if (it.mota === 'adarra'){ clickAdarra(e); return; }
    if (it.mota === 'puzzlea'){ clickPuzzle(e); return; }
  }
  function onSubmit(e){
    if (e.target.closest('form.hz')){ e.preventDefault(); if (G && !G.done) hzSubmit($('hz').value.trim()); return; }
    var f = e.target.closest('form.wr'); if (!f) return;
    e.preventDefault();
    if (!G || G.done) return;
    var v = $('wr').value.trim(); if (!v) return;
    answer(v);
  }
  function onInput(e){
    if (e.target.id === 'txN'){ UI.txap.n = Math.max(5, Math.min(40, +e.target.value || 15)); saveUi(); var o = $('txNo'); if (o) o.textContent = UI.txap.n; txSumRender(); }
  }
  function onChange(e){
    if (e.target.id === 'hzT'){ UI.hzT = +e.target.value || 0; saveUi(); if (G && G.it && G.it.mota === 'hizkiak' && !G.done){ G.it._t = UI.hzT; G.it._left = UI.hzT; hzClock(G.it); hzFocus(G.it); } return; }
    if (e.target.closest('#bank, #ans') && G && G.it && G.it.mota === 'puzzlea') e.stopPropagation();
  }
  function onKey(e){
    if ($('play').hidden || !G || !G.it) return;
    var tag = (e.target.tagName || '').toLowerCase();
    if (e.key === 'Enter' && G.done && tag !== 'select'){ e.preventDefault(); nextItem(); return; }
    if (e.key === '?' && e.target.id === 'hz' && !G.done){ e.preventDefault(); hzPista(); return; }   // ninguna respuesta lleva «?»
    if (tag === 'input' || tag === 'select' || tag === 'textarea' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!G.done && /^[1-4]$/.test(e.key)){
      var it = G.it;
      if (it.mota === 'aukera' && +e.key <= it.aukerak.length){ e.preventDefault(); answer(+e.key - 1); }
      else if (it.mota === 'egia' && +e.key <= 2){ e.preventDefault(); answer(e.key === '1'); }
      else if (it.mota === 'hizkiak' && it.aukerak){ var Lk = it.letrak[it._i]; if (+e.key <= Lk.aukerak.length){ e.preventDefault(); hzSubmit(Lk.aukerak[+e.key - 1], +e.key - 1); } }
    }
    if ((e.key === ' ' || e.key === 'Enter') && e.target.classList && e.target.classList.contains('chip')){ e.preventDefault(); e.target.click(); }
  }

  function clickLotu(e){
    var it = G.it, t = e.target.closest('.jk-tile'); if (!t || t.classList.contains('done')) return;
    if (!it._sel){ it._sel = t; t.classList.add('sel'); return; }
    if (t === it._sel){ t.classList.remove('sel'); it._sel = null; return; }
    if (t.dataset.l === it._sel.dataset.l){ it._sel.classList.remove('sel'); it._sel = t; t.classList.add('sel'); return; }
    var a = it._sel, i1 = +a.dataset.i, i2 = +t.dataset.i; it._sel = null;
    if (i1 === i2){
      a.classList.remove('sel'); a.classList.add('done'); t.classList.add('done'); it._left--;
      var rel = it.pairs[i1].rel; if (rel){ var sg = E.HB_ZER[rel][2]; a.setAttribute('data-rel', sg); t.setAttribute('data-rel', sg); a.title = t.title = E.HB_ZER[rel][0]; }
      if (!it._left) answer(it._miss.map(function(m){ return !m; }));
    } else {
      if (i1 >= 0) it._miss[i1] = true; if (i2 >= 0) it._miss[i2] = true;
      a.classList.add('bad'); t.classList.add('bad');
      setTimeout(function(){ a.classList.remove('bad', 'sel'); t.classList.remove('bad'); }, 350);
    }
  }
  function clickOrdena(e){
    var it = G.it, ans = $('ans');
    var back = e.target.closest('#ans .jk-chip');
    if (back){ var k = +back.dataset.k; it._built.splice(it._built.indexOf(k), 1); back.remove(); var tb = document.querySelector('#bank .jk-tok[data-k="' + k + '"]'); if (tb){ tb.disabled = false; tb.classList.remove('used'); } return; }
    var tok = e.target.closest('#bank .jk-tok'); if (!tok || tok.disabled) return;
    tok.disabled = true; tok.classList.add('used'); it._built.push(+tok.dataset.k);
    var c = document.createElement('button'); c.type = 'button'; c.className = 'jk-chip'; c.dataset.k = tok.dataset.k; c.textContent = tok.textContent; ans.appendChild(c);
    if (it._built.length === it.toks.length) answer(it._built.map(function(k){ return it.toks[k]; }));
  }
  function clickTree(e){
    var it = G.it, lf = e.target.closest('.leaf'), zb = e.target.closest('[data-z]');
    if (lf){
      document.querySelectorAll('#q .leaf').forEach(function(x){ x.classList.toggle('sel', x === lf); });
      it._k = lf.dataset.leaf; it._fam = lf.closest('.fam').dataset.fam;
      if (!it.aukeraZ) answer({ fam:it._fam, k:it._k });
      else { var zn = $('znum'); zn.hidden = false; }
      return;
    }
    if (zb && it._k) answer({ fam:it._fam, k:it._k, z:zb.dataset.z });
  }
  function adarraGakoa(it){ if (!it._k) return null; var k = it._k, z = it._z; if (D.GK.indexOf(k) >= 0 && it.taula[k] && !it.taula['sg.' + k]) return k; if (!z) return null; return z + '.' + k; }
  function clickAdarra(e){
    var it = G.it, lf = e.target.closest('.leaf'), zb = e.target.closest('[data-z]');
    if (lf){ it._k = lf.dataset.leaf; document.querySelectorAll('#q .leaf').forEach(function(x){ x.classList.toggle('sel', x === lf); }); }
    if (zb && it.zFixed == null){ it._z = zb.dataset.z; document.querySelectorAll('#znum [data-z]').forEach(function(x){ x.classList.toggle('on', x === zb); }); }
    if (!lf && !zb) return;
    var g = adarraGakoa(it), f = g ? it.taula[g] : null, pv = $('prev'), btn = document.querySelector('[data-a="adarra"]');
    pv.textContent = f || (it._k && (it._z || it.zFixed != null) ? '— (esa forma no existe)' : '—');
    var bl = document.querySelector('#q .blank'); if (bl) bl.textContent = f || '_____';
    btn.disabled = !f;
  }
  function answerAdarra(){ var it = G.it; if (G.done) return; var g = adarraGakoa(it); if (!g || !it.taula[g]) return; answer({ g:g }); }
  function clickPuzzle(e){
    if (e.target.closest('select')) return;
    var it = G.it, ch = e.target.closest('.chip'); if (!ch) return;
    var inAns = !!ch.closest('#ans');
    (inAns ? $('bank') : $('ans')).appendChild(ch);
  }
  function answerPuzzle(){
    var it = G.it; if (G.done) return;
    var all = it.chips.concat(it.decoys), by = {}; all.forEach(function(c){ by[String(c.j)] = c; });
    var seq = Array.prototype.map.call(document.querySelectorAll('#ans .chip'), function(el){
      var c = by[el.dataset.c], s = el.querySelector('select');
      return { f: s ? s.value : (c.decoy ? c.f0 : c.ok), ok: c.ok, decoy: !!c.decoy, j: c.j };
    });
    if (!seq.length) return;
    answer(seq);
  }

  // ── corregir, guardar y enseñar la explicación
  function answer(ans){
    var it = G.it, res = E.zuzendu(it, ans);
    G.done = true; G.n++; if (res.ok) G.ok++;
    var ms = Math.round(performance.now() - G.t0);
    G.log.push({ it:it, ok:res.ok, ms:ms, res:res });
    if (!res.ok && !G.plan && it.mota !== 'hizkiak') G.queue.push({ it:it, due:G.n + 3 });   // la rueda no vuelve: la siguiente ya es otra
    // progreso (leer → apuntar → guardar, para no pisar lo que haya traído la nube)
    var st = loadSt(); E.erregistratu(st, it, res); saveSt(st);
    side(it, res, ans);
    markUi(it, res, ans);
    $('fb').innerHTML = fbHtml(it, res, ans); $('fb').hidden = false;
    $('nx').hidden = false;
    renderHead();
    // la siguiente, ya preparada
    if (!G.plan) G.next = build();
    var nb = document.querySelector('#nx [data-a="next"]'); if (nb) nb.focus({ preventScroll:true });
    if (res.ok && UI.auto && it.mota !== 'hizkiak'){ autoT = setTimeout(function(){ autoT = null; if (G && G.done && !$('play').hidden) nextItem(); }, it.mota === 'lotu' || it.mota === 'puzzlea' || it.zergatik ? 1600 : 1100); }
  }
  function stopAuto(){ if (autoT){ clearTimeout(autoT); autoT = null; } }
  // Nire akatsak y los pesos de los casos
  function side(it, res, ans){
    try {
      if (it.mota === 'hizkiak'){
        it.letrak.forEach(function(L, i){
          var r = res.emaitzak[i]; if (r == null) return;
          if (window.AKATSAK){ if (r === 1) AKATSAK.win(L.eu); else AKATSAK.fail(it.g, L.eu, hzClue(L)); }
          if (window.PISUAK && L.k) (r === 1 ? PISUAK.ondo : PISUAK.huts)(L.k);
        });
        return;
      }
      if (window.AKATSAK){
        if (it.mota === 'lotu') it.pairs.forEach(function(p, i){ if (res.emaitzak && !res.emaitzak[i]) AKATSAK.fail(it.g, p.l, p.r); else AKATSAK.win(p.l); });
        else if (res.ok) AKATSAK.win(it.eu);
        else AKATSAK.fail(it.g, it.eu + (it.mota === 'aukera' && it.k && !it.es ? ' → ' + E.lab(it.k) : ''), it.es || (it.k ? E.lab(it.k) : ''));
      }
      if (window.PISUAK){
        var ks = it.k ? [it.k] : [];
        if (it.mota === 'lotu' && it.lv === 1) it.pairs.forEach(function(p, i){ var k = (p.tags[0] || '').slice(2); if (k) (res.emaitzak[i] ? PISUAK.ondo : PISUAK.huts)(k); });
        ks.forEach(function(k){ (res.ok ? PISUAK.ondo : PISUAK.huts)(k); });
        if (it.g === 'ispilua' || (it.g === 'lotu' && it.lv === 2) || (it.g === 'denbora' && it.lv === 1) || (it.g === 'lokuzioak' && it.lv === 1)) (res.ok ? PISUAK.ondo : PISUAK.huts)('aux');
      }
    } catch (e){}
  }
  function markUi(it, res, ans){
    if (it.mota === 'aukera'){
      document.querySelectorAll('#q .jk-opt').forEach(function(o){ o.disabled = true; var k = +o.dataset.k; if (k === it.ok) o.classList.add('ok'); else if (k === +ans) o.classList.add('no'); });
      if (it.gurpila && $('ringc')) $('ringc').textContent = it.eu;
      var qb = document.querySelector('#q .jk-q .blank'); if (qb && it.aukerak[it.ok] != null){ qb.textContent = it.aukerak[it.ok]; qb.classList.add(res.ok ? 'ok' : 'no'); }
    } else if (it.mota === 'egia'){
      document.querySelectorAll('#q .jk-opt').forEach(function(o){ o.disabled = true; var v = o.dataset.v === '1'; if (v === !!it.ok) o.classList.add('ok'); else if (v === !!ans) o.classList.add('no'); });
    } else if (it.mota === 'idatzi'){
      var i = $('wr'); i.disabled = true; i.classList.add(res.ok ? 'ok' : 'no'); var b = document.querySelector('#q form.wr button'); if (b) b.disabled = true;
      var bl = document.querySelector('#q .blank'); if (bl){ bl.textContent = it.ok[0]; bl.classList.add(res.ok ? 'ok' : 'no'); }
    } else if (it.mota === 'ordenatu'){
      $('ans').classList.add(res.ok ? 'ok' : 'no'); document.querySelectorAll('#q button').forEach(function(x){ x.disabled = true; });
    } else if (it.mota === 'zuhaitza' || it.mota === 'adarra'){
      document.querySelectorAll('#q .leaf, #q [data-z], #q [data-a]').forEach(function(x){ x.disabled = true; });
      var right = document.querySelector('#q .leaf[data-leaf="' + it.ok.k + '"]'); if (right) right.classList.add('ok');
      if (!res.ok){ var sel = document.querySelector('#q .leaf.sel'); if (sel && sel !== right) sel.classList.add('no'); }
      var bl2 = document.querySelector('#q .blank'); if (bl2){ bl2.textContent = it.ok.f || bl2.textContent; bl2.classList.add(res.ok ? 'ok' : 'no'); }
    } else if (it.mota === 'hizkiak'){
      document.querySelectorAll('#q input, #q button, #q select').forEach(function(x){ x.disabled = true; });
      document.querySelectorAll('#q .hz-l').forEach(function(b, i){ b.classList.remove('cur'); if (res.emaitzak[i] == null || res.emaitzak[i] === -1){ b.classList.add('pasa'); } });
    } else if (it.mota === 'puzzlea'){
      $('ans').classList.add(res.ok ? 'ok' : 'no');
      document.querySelectorAll('#q select, #q [data-a]').forEach(function(x){ x.disabled = true; });
      document.querySelectorAll('#q .chip').forEach(function(x){ x.setAttribute('aria-disabled', 'true'); });
    }
  }
  function fbHtml(it, res, ans){
    if (it.mota === 'hizkiak'){
      var nL = it.letrak.length;
      return '<div class="verdict ' + (res.ok ? 'ok' : (res.bai >= nL * 0.6 ? 'near' : 'bad')) + '">' + (res.ok ? '✓ Rueda completa: ' : '') + res.bai + ' de ' + nL + ' bien' + (res.huts ? ' · ' + res.huts + ' mal' : '') + (res.pasa ? ' · ' + res.pasa + ' pasadas' : '') + (res.gabe ? ' · ' + res.gabe + ' sin ver' : '') + (res.pistak ? ' · 💡 pistas en ' + res.pistak : '') + '</div>' +
        '<p class="hz-sumh">Toca una letra para ver su explicación.</p>' +
        '<ul class="hz-sum">' + it.letrak.map(function(L, i){ var r = res.emaitzak[i]; return '<li class="' + (r === 1 ? 'ok' : r === 0 ? 'no' : 'pa') + '"><details><summary><b>' + esc(L.l.toUpperCase()) + '</b>' + esc(L.eu) + ' <small>' + esc(hzClue(L)) + (r === 0 ? ' · has ' + (it.aukerak ? 'elegido' : 'escrito') + ' «' + esc(ans[i].a) + '»' : r === -1 ? ' · pasada' : r == null ? ' · sin ver' : '') + (r != null && ans[i].p ? ' · 💡 ' + ans[i].p : '') + '</small></summary>' + hzAzHtml(it, i, r, ans[i].a, true) + '</details></li>'; }).join('') + '</ul>' +
        '<p class="src">Palabras y traducciones: ' + (E.iragazkiak().iturria === 'denak' ? 'todas las fuentes' : 'la fuente elegida') + ' (las del Hiztegia, ⚠ Claude); ' + (it.az ? EEH_SRC + '; pistas fáciles: ⚠ Claude.' : 'formas declinadas: motor de armairua (⚠ Claude).') + '</p>';
    }
    var h = '<div class="verdict ' + (res.ok ? 'ok' : (res.gertu ? 'near' : 'bad')) + '">' + (res.ok ? '✓ Zuzena' : (res.gertu ? (res.oharra ? '≈ Casi' : '≈ Casi: revisa una letra') : '✗ Ez da hori')) + '</div>';
    var right = '';
    if (it.mota === 'idatzi' && !res.ok) right = 'Era: <b>' + esc(it.ok[0]) + '</b>' + (ans ? ' · has escrito «' + esc(ans) + '»' : '');
    if (it.mota === 'ordenatu' && !res.ok) right = 'Era: <b>' + esc(it.eu) + '</b>';
    if (it.mota === 'egia' && !res.ok) right = it.ok ? 'Era verdad.' : 'Era falso.';
    if (it.mota === 'egia' && it.galdera && !it.galdera.alderantziz && !it.ok) right += ' <b>' + esc(it.eu) + '</b> = ' + esc(it.es);
    if (it.mota === 'zuhaitza' && !res.ok) right = 'Era <b>' + esc(E.lab(it.ok.k)) + '</b>' + (it.aukeraZ ? ' · ' + esc(E.ZENB_LBL[it.ok.z] || '') : '') + (ans && ans.k ? ' · has elegido ' + esc(E.lab(ans.k)) + (ans.z ? ' · ' + esc(E.ZENB_LBL[ans.z]) : '') : '');
    if (it.mota === 'adarra') right = res.ok ? 'Has construido <b>' + esc(res.forma) + '</b>.' : 'Has construido <b>' + esc(res.forma || '—') + '</b>; la frase pide <b>' + esc(it.ok.f) + '</b> (' + esc(E.lab(it.ok.k)) + (it.ok.z ? ' · ' + esc(E.ZENB_LBL[it.ok.z]) : '') + ').';
    if (it.mota === 'puzzlea' && !res.ok) right = 'Era: <b>' + esc(it.eu) + '</b>' + (res.sobra ? ' · has usado una pieza que sobraba' : '') + (!res.formak && !res.sobra ? ' · alguna forma no es la de la frase' : '');
    if (it.mota === 'lotu') right = (res.ok ? 'Todas a la primera.' : 'Te ha costado: ') + it.pairs.filter(function(p, i){ return !res.emaitzak[i]; }).map(function(p){ return '<b>' + esc(p.l) + '</b> ' + (p.rel ? E.HB_ZER[p.rel][2] : '=') + ' ' + esc(p.r); }).join(' · ');
    if (it.zuzenaTxt) right = (res.ok ? '' : 'Era: ') + '<b>' + esc(it.zuzenaTxt) + '</b>';
    if (it.mota === 'aukera' && it.g === 'denbora' && it.denborak && !res.ok) right = 'Cada opción es un tiempo: ' + it.aukerak.map(function(o, i){ return '<b>' + esc(o) + '</b> ' + esc(E.TENS[it.denborak[i]] ? E.TENS[it.denborak[i]].eu.toLowerCase() : ''); }).join(' · ');
    if (it.mota === 'aukera' && it.aukerakAx && !res.ok) right = it.aukerakAx.map(function(x){ return '<b>' + esc(x[0]) + '</b> ' + esc(x[7] ? x[7] : E.FR_LBL[x[1]]) + ' (' + esc(E.mirror(x)) + ')'; }).join(' · ');
    if (it.mota === 'aukera' && it.g === 'denbora' && it.t && E.TENS[it.t]) right += (right ? '<br>' : '') + esc(E.TENS[it.t].eu) + ' · ' + esc(E.TENS[it.t].es) + ' (' + esc(E.TENS[it.t].ex) + ')';
    if (right) h += '<p class="right">' + right + '</p>';
    if (res.oharra) h += '<ul class="why"><li>' + esc(res.oharra) + '</li></ul>';
    if (it.besteak && it.besteak.length) h += '<p class="right">También vale: ' + it.besteak.slice(0, 4).map(function(b){ return '<b>' + esc(b) + '</b>'; }).join(' · ') + '</p>';
    if (it.zergatik && it.zergatik.length) h += '<ul class="why">' + it.zergatik.map(function(z){ return '<li>' + esc(z) + '</li>'; }).join('') + '</ul>';
    if (it.hb) h += hbHtml(it, res, ans);
    if (it.azalpena) h += '<p class="azal">' + md(it.azalpena) + '</p>';
    var si = it.info && it.info.si != null ? it.info.si : (it.si != null ? it.si : null);
    if (si != null){
      h += '<div class="full"><span class="eu">' + esc(it.eu) + '</span>' + esHtml(it.es, it.info.cl) + '</div>';
      var a = E.piezak(si); if (a) h += '<div class="pcs" aria-label="Análisis por piezas">' + a.map(pzHtml).join('') + '</div>';
    } else if (it.es && it.mota !== 'egia' && it.mota !== 'lotu' && it.g !== 'zein' && !it.hb){
      h += '<div class="full"><span class="eu">' + esc(it.eu) + '</span>' + esHtml(it.es, it.info && it.info.cl) + '</div>';
    }
    if (it.eredua) h += '<p class="src">Así sale en ' + esc(it.eredua.src) + (it.eredua.p ? ' · or. ' + esc(it.eredua.p) : '') + ': <b>' + esc(it.eredua.eu) + '</b>' + (it.eredua.es ? ' «' + esc(it.eredua.es) + '»' : '') + '</p>';
    if (it.info && it.info.src) h += '<p class="src">' + esc(it.info.src) + (it.info.p ? ' · or. ' + esc(it.info.p) : '') + (it.info.m ? ' · ' + esc(it.info.m) : '') + '</p>';
    if (it.arauak) h += '<p class="src">Reglas: ' + esc(it.arauak) + '. Formas y trampas: armairua-orduak.js.</p>';
    return h;
  }
  // Hitz bikiak, Alderantziz y Bikoteak: cada pareja con su castellano, lo que dice el EEH (la definición literal, o el aviso ⚠ si
  // la pareja es de Claude) y la frase del banco donde sale la palabra. En Bikoteak, una línea por pareja que se abre.
  var HB_SRC = 'Parejas: <a href="https://www.ehu.eus/eeh/" target="_blank" rel="noopener">Egungo Euskararen Hiztegia (EEH)</a> · Ibon Sarasola, UPV/EHU · <a href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noopener">CC BY 4.0</a>, revisadas a mano (tools/jokoa/sinonimoak.mjs)';
  var HB_REL = { ant:'lo marca como contrario (ant)', ezdena:'lo define por lo contrario («… ez dena»)', 'def=':'lo da como definición', def:'lo pone en la definición', ik:'remite a ella (ik)' };
  function hbW(wi){ return D.J.hb.W[wi]; }
  function hbEsW(wi){ return E.hbEs(wi); }
  function hbFrase(wi){
    var w = hbW(wi); if (w[3] < 0) return '';
    var s = D.S[w[3]];
    return '<div class="hb-s"><span class="eu">' + azMark(s[0], w[4]) + '</span>' + esHtml(s[1], s[2]) + '<p class="src">' + esc(s[7] || D.I[s[3]][1]) + (s[4] ? ' · or. ' + esc(s[4]) : '') + '</p></div>';
  }
  function hbPareja(pi, x){
    var J = D.J.hb, p = J.P[pi], a = x != null ? x : p[0], b = a === p[0] ? p[1] : p[0], z = E.HB_ZER[p[2]];
    var h = '<p class="hb-p"><b>' + esc(hbW(a)[0]) + '</b> ' + z[2] + ' <b>' + esc(hbW(b)[0]) + '</b> <small>' + esc(z[0]) + ' · ' + esc(E.HB_KAT[hbW(a)[1]] || '') + '</small></p>' +
      '<p class="hb-es">«' + esc(hbEsW(a)) + '» ' + z[2] + ' «' + esc(hbEsW(b)) + '»</p>';
    var ev = p[4].map(function(ei){ return J.E[ei]; });
    if (p[3] === 'cl'){
      h += '<p class="hb-cl"><span class="cl" title="Pareja de Claude: el EEH no la marca">⚠ Claude</span> El EEH no marca esta pareja como contraria' + (p[5] ? '; se deduce así: ' + esc(p[5]) : '') + '. Lo que dice de cada palabra:</p>';
    }
    if (ev.length) h += '<ul class="hb-ev">' + ev.map(function(e){ return '<li><b>' + esc(e[0]) + ' ' + esc(e[2]) + '</b> <i>' + esc(e[3]) + '</i> ' + esc(e[4]) + (p[3] === 'eeh' && HB_REL[e[5]] ? ' <small>· ' + esc(HB_REL[e[5]]) + '</small>' : '') + '</li>'; }).join('') + '</ul>';
    return h;
  }
  function hbHtml(it, res, ans){
    var J = D.J.hb, x = it.hb, h = '<div class="hb">';
    if (x.pis){
      h += '<ul class="hb-l">' + it.pairs.map(function(p, i){ return '<li class="' + (res.emaitzak && !res.emaitzak[i] ? 'no' : 'ok') + '"><details><summary><b>' + esc(p.l) + '</b> ' + E.HB_ZER[p.rel][2] + ' <b>' + esc(p.r) + '</b> <small>' + esc(E.HB_ZER[p.rel][0]) + (J.P[p.pi][3] === 'cl' ? ' · ⚠ Claude' : '') + '</small></summary>' + hbPareja(p.pi, p.a) + hbFrase(p.a) + '</details></li>'; }).join('') + '</ul>';
      if (it.dekoiak && it.dekoiak.length) h += '<p class="hb-o">Sobraban: ' + it.dekoiak.map(function(d){ return '<b>' + esc(d) + '</b>'; }).join(' · ') + '.</p>';
    } else {
      var z = E.HB_ZER[x.m], tr = x.tranpa;
      if (!res.ok && it.mota === 'aukera' && x.aukerak && tr != null && x.aukerak[+ans] === tr) h += '<p class="hb-o">«' + esc(hbW(tr)[0]) + '» es su ' + (x.m === 's' ? 'contrario (↔)' : 'sinónimo (=)') + ', no su ' + z[1] + '.</p>';
      h += hbPareja(x.pi, x.x);
      if (x.besteak && x.besteak.length && it.mota !== 'idatzi') h += '<p class="hb-o">Otro' + (x.besteak.length > 1 ? 's' : '') + ' ' + z[1] + (x.besteak.length > 1 ? 's' : '') + ' de <b>' + esc(hbW(x.x)[0]) + '</b>: ' + x.besteak.map(function(i){ return '<b>' + esc(hbW(i)[0]) + '</b>'; }).join(' · ') + '.</p>';
      h += hbFrase(x.x);
    }
    return h + '<p class="src">' + HB_SRC + '. Traducciones: Hiztegia y glosarios del banco.</p></div>';
  }
  function pzHtml(p){
    var k = String(p[1]).replace('+', ''), pl = String(p[1]).indexOf('+') >= 0, lbl;
    if (k === 'aux') lbl = 'laguntzailea'; else if (k === 'aditza') lbl = p[3] || 'aditza'; else if (k === 'unk') lbl = '·'; else if (k === 'adj') lbl = 'izenondoa'; else if (k === 'beste') lbl = p[3] || 'hitza'; else lbl = (E.KAS[k] ? E.KAS[k].eu : k) + (pl ? ' · pl' : '');
    var h = '<span class="pz k-' + esc(k) + '"' + (k === 'nor' || k === 'nork' || k === 'nori' ? ' data-case="' + k.toUpperCase() + '"' : '') + '><b>' + esc(p[0]) + '</b><small>' + esc(lbl) + '</small>';
    if (p[2] && E.KAS[k]){ var l = lc(p[2]), f = lc(p[0]), i = 0; while (i < l.length && i < f.length && l[i] === f[i]) i++; h += '<em>' + esc(p[2]) + ' + <i>-' + esc(p[0].slice(i)) + '</i></em>'; }
    else if (p[2]) h += '<em>' + esc(p[2]) + '</em>';
    var x = E.axOf(p);
    if (x){ var mi = []; if (x[5]) mi.push(['k-nork', 'NORK ' + ({ '1s':'nik', '2s':'zuk', '3s':'hark', '1p':'guk', '2p':'zuek', '3p':'haiek' })[x[5]]]); if (x[6]) mi.push(['k-nori', 'NORI ' + ({ '1s':'niri', '2s':'zuri', '3s':'hari', '1p':'guri', '2p':'zuei', '3p':'haiei' })[x[6]]]); if (x[4]) mi.push(['k-nor', 'NOR ' + ({ '1s':'ni', '2s':'zu', '3s':'hura', '1p':'gu', '2p':'zuek', '3p':'haiek' })[x[4]]]);
      h += '<span class="mirror">' + mi.map(function(m){ return '<i class="' + m[0] + '" data-tag="' + m[1].split(' ')[0] + '">' + esc(m[1]) + '</i>'; }).join('') + '</span>'; }
    return h + '</span>';
  }

  // ── resumen de la partida (sin puntos: por elemento)
  function tagName(t){
    var ty = t.split(':')[0], id = t.slice(ty.length + 1);
    if (ty === 'k') return E.KAS[id] ? E.KAS[id].eu : id;
    if (ty === 't') return E.TENS[id] ? E.TENS[id].eu : id;
    if (ty === 'f') return E.FR_LBL[id] || id;
    if (ty === 'p') return ({ '1s':'ni', '2s':'zu', '3s':'hura', '1p':'gu', '2p':'zuek', '3p':'haiek' })[id] || id;
    if (ty === 'x'){ var x = D.EL.esaldia.filter(function(r){ return r[0] === id; })[0]; return x ? x[1] : id; }
    if (ty === 'i'){ var s = D.I.filter(function(r){ return r[0] === id; })[0]; return s ? s[1] : id; }
    if (ty === 'o'){ var o = E.OR_EL.filter(function(x){ return x[0] === id; })[0]; return o ? o[1] : id; }
    if (ty === 'h'){ var hb = E.HB_EL.filter(function(x){ return x[0] === id; })[0]; return hb ? hb[1] : id; }
    if (ty === 'e'){ var b = id.split(':'); return (E.EREMU[b[0]] ? E.EREMU[b[0]].eu : b[0]) + ' · ' + b[1]; }
    if (ty === 'l'){ var lk = D.EL.lokuzioak.filter(function(r){ return r[0] === id; })[0]; return lk ? 'Lokuzioak · ' + lk[1] : id; }
    return t;
  }
  function report(){
    stopAuto(); hzStop();
    if (!G) return;
    var by = {}, fails = [];
    function add(t, ok){ if (/^[ktfpxl]:/.test(t)){ var r = by[t] || (by[t] = { n:0, ok:0 }); r.n++; if (ok) r.ok++; } }
    G.log.forEach(function(l){
      if (l.it.mota === 'hizkiak' && l.res){
        l.it.letrak.forEach(function(L, i){ var r = l.res.emaitzak[i]; if (r == null) return; (L.tags || []).forEach(function(t){ add(t, r === 1); }); if (r !== 1) fails.push({ eu:L.eu, es:hzClue(L) }); });
        return;
      }
      (l.it.tags || []).forEach(function(t){ add(t, l.ok); });
      if (!l.ok) fails.push(l.it);
    });
    var rows = Object.keys(by).map(function(t){ return [t, by[t]]; }).sort(function(a, b){ return (a[1].ok / a[1].n) - (b[1].ok / b[1].n) || b[1].n - a[1].n; });
    var ok = G.log.filter(function(l){ return l.ok; }).length, txH = G.txap ? txReport() : '';
    $('ph').innerHTML = '<a class="back" href="' + (G.txap ? '#txapeldun' : '#jokoak') + '">' + (G.txap ? '‹ Txapeldun' : '‹ Jokoak') + '</a><div class="ph-t"><h2>' + esc(G.plan ? G.title : E.BYID[G.g].eu) + ' · laburpena</h2><p>' + ok + ' de ' + G.log.length + ' bien. Lo que has practicado, de lo más flojo a lo más seguro:</p></div>';
    $('q').className = 'qcard';
    $('q').innerHTML = txH + (rows.length ? '<div class="rep">' + rows.map(function(r){ var x = r[1], c = x.ok === x.n ? 'ok' : (x.ok / x.n >= 0.5 ? 'mid' : 'bad'); return '<div class="rr ' + c + '"><span class="rn">' + esc(tagName(r[0])) + '</span><span class="rv">' + x.ok + ' / ' + x.n + '</span><a href="#" data-fokua="' + esc(r[0]) + '" class="btn small">Praktikatu</a></div>'; }).join('') + '</div>' : '<p class="jk-note">Aún no has contestado nada.</p>') +
      (fails.length ? '<details class="fails"><summary>Lo que has fallado (' + fails.length + ')</summary><ul>' + fails.map(function(it){ return '<li><b>' + esc(it.eu) + '</b>' + (it.es ? ' · ' + esc(it.es) : '') + '</li>'; }).join('') + '</ul></details>' : '') +
      (G.txap ? '<div class="rep-b"><button type="button" class="btn primary" data-tx="berriro">🏆 Jokatu berriro · otra igual</button><a class="btn" href="#txapeldun">Cambiar la partida</a><a class="btn" href="#prestaketa">Ver la lista de preparación</a></div>'
      : '<div class="rep-b"><button type="button" class="btn primary" data-a="jarraitu">' + (G.plan ? 'Volver a los juegos' : 'Seguir jugando') + '</button><a class="btn" href="#prestaketa">Ver la lista de preparación</a></div>');
    $('fb').hidden = true; $('nx').hidden = true;
    if (G.plan){ G.plan = null; G.wasPlan = true; G.done = false; G.it = null; }
    if (G.txap){ txStop(); G.txap = null; G.wasTxap = true; }
  }

  // ── Txapeldun: el creador de macro partidas
  var TX_MAILA = [[0, 'Erraza', 'fácil'], [1, 'Ertaina', 'media'], [2, 'Zaila', 'difícil'], ['nahasia', 'Nahasia', 'al azar en cada prueba'], ['goraka', 'Goraka', 'de menos a más']];
  var TX_DENB = [[0, 'Sin límite'], [5, '5 min'], [10, '10 min'], [15, '15 min'], [20, '20 min'], [30, '30 min']];
  var TX_CAT = [['iz', 'izena', 'sustantivos'], ['ad', 'aditza', 'verbos'], ['izl', 'izenondoa', 'adjetivos'], ['adb', 'adberbioa', 'adverbios'], ['zenb', 'zenbakia', 'números'],
    ['izord', 'izenordaina', 'pronombres'], ['det', 'determinatzailea', 'determinantes'], ['post', 'postposizioa', 'posposiciones'], ['jun', 'lokailua', 'conjunciones y partículas'], ['lek', 'leku-izena', 'lugares'], ['esk', 'esamoldea', 'expresiones']];
  var TX_FR = [['nor', 'NOR'], ['nork', 'NOR-NORK'], ['nori', 'NOR-NORI'], ['dio', 'NOR-NORI-NORK']];
  var txT = null;
  function txTags(){
    return E.KAS_ORD.map(function(k){ return 'k:' + k; }).concat(TX_CAT.map(function(c){ return 'c:' + c[0]; }), D.EL.denborak.map(function(t){ return 't:' + t[0]; }), TX_FR.map(function(f){ return 'f:' + f[0]; }));
  }
  function txTagLbl(t){
    var ty = t.split(':')[0], id = t.slice(ty.length + 1);
    if (ty === 'c'){ var c = TX_CAT.filter(function(x){ return x[0] === id; })[0]; return c ? c[1] + ' · ' + c[2] : id; }
    if (ty === 'f') return 'aux. ' + (E.FR_LBL[id] || id);
    if (ty === 't'){ var d = D.EL.denborak.filter(function(x){ return x[0] === id; })[0]; return d ? d[1] + ' · ' + d[2] : id; }
    return tagName(t);
  }
  // los juegos que puede usar la partida (al azar: todos menos las ruedas de letras, E.TX_JOKOAK) y, para cada tema, los que lo tienen entre ellos
  function txJokoak(){ var t = UI.txap; return t.modua === 'aukeratu' ? t.jokoak.filter(function(g){ return E.TX_JOKOAK.indexOf(g) >= 0; }) : E.TX_JOKOAK.slice(); }
  function txJokoakOso(){ return E.JOKOAK.filter(function(j){ return E.TX_JOKOAK.indexOf(j.id) >= 0; }); }
  function txCfg(){ var t = UI.txap; return { jokoak: txJokoak(), maila: t.maila, n: t.n, gaiak: t.gaiak.slice() }; }
  function renderTxap(){
    var box = $('txap'); if (!box || !E) return;
    var t = UI.txap, av = E.txGaiak(txTags()), js = txJokoak();
    var chip = function(tag, lbl, sub, cls){
      var g = (av[tag] || []).filter(function(x){ return js.indexOf(x) >= 0; }), on = t.gaiak.indexOf(tag) >= 0;
      return '<button type="button" class="tx-t' + (cls ? ' ' + cls : '') + (g.length ? '' : ' off') + '" data-tx-t="' + esc(tag) + '" aria-pressed="' + on + '" title="' + esc(g.length ? 'Sale en: ' + g.map(function(x){ return E.BYID[x].eu; }).join(', ') : 'Ninguno de los juegos elegidos tiene preguntas de esto con los filtros de ahora') + '">' + lbl + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>';
    };
    var seg = function(attr, list, cur){ return '<div class="seg" role="group">' + list.map(function(x){ return '<button type="button" data-' + attr + '="' + x[0] + '" aria-pressed="' + (String(cur) === String(x[0])) + '">' + esc(x[1]) + (x[2] ? ' <small>· ' + esc(x[2]) + '</small>' : '') + '</button>'; }).join('') + '</div>'; };
    var fams = D.EL.familiak.map(function(f){ return '<div class="tx-fam"><span class="tx-faml">' + esc(f[1]) + '</span>' + f[2].filter(function(k){ return E.KAS[k]; }).map(function(k){ return chip('k:' + k, esc(E.KAS[k].eu), '', 'k-' + k); }).join('') + '</div>'; }).join('');
    var h = '<div class="tx">' +
      '<div class="tx-hd"><span class="tx-ic" aria-hidden="true">🏆</span><div><h2>Txapeldun</h2><p>Tu macro partida a la carta: juegos al azar o elegidos, dificultad, tiempo, número de pruebas y lo que quieres estudiar. Se juega seguida, con medalla al final.</p></div></div>' +
      '<div class="tx-grid">' +
      '<fieldset class="tx-f tx-wide"><legend>1 · Jokoak · juegos</legend>' + seg('tx-modua', [['ausaz', '🎲 Ausaz', 'todos, al azar'], ['aukeratu', '☑️ Aukeratu', 'los elijo yo']], t.modua) +
        (t.modua === 'aukeratu' ? '<div class="tx-games">' + txJokoakOso().map(function(j){ var on = t.jokoak.indexOf(j.id) >= 0; return '<button type="button" class="tx-g" data-tx-j="' + j.id + '" aria-pressed="' + on + '"><span class="tx-gi" aria-hidden="true">' + j.ic + '</span><b>' + esc(j.eu) + '</b><small>' + esc(j.es) + '</small></button>'; }).join('') + '</div>' +
          '<div class="tx-row"><button type="button" class="btn small" data-tx-all="1">Todos</button><button type="button" class="btn small" data-tx-all="0">Ninguno</button></div>'
          : '<p class="tx-help">Cada prueba sale de uno de los ' + E.TX_JOKOAK.length + ' juegos, sin repetir el anterior.</p>') +
        '<p class="tx-help">Las ruedas de letras (🔤 Hizkiak, 🎡 Hizki-aukerak y 📖 Azalpenak) no entran: cada una son 20 o 21 preguntas y hacen la partida muy lenta. Se juegan aparte, en Jokoak.</p></fieldset>' +
      '<fieldset class="tx-f"><legend>2 · Zailtasuna · dificultad</legend>' + seg('tx-maila', TX_MAILA, t.maila) + '</fieldset>' +
      '<fieldset class="tx-f"><legend>3 · Probak · pruebas</legend><div class="tx-n"><input type="range" id="txN" min="5" max="40" step="1" value="' + t.n + '" aria-label="Número de pruebas"><output id="txNo" for="txN">' + t.n + '</output> pruebas</div></fieldset>' +
      '<fieldset class="tx-f"><legend>4 · Denbora · tiempo total</legend>' + seg('tx-denbora', TX_DENB, t.denbora) + '</fieldset>' +
      '<fieldset class="tx-f tx-wide"><legend>5 · Zer ikasi · temas <small>(opcional)</small></legend>' +
        '<p class="tx-help">Sin marcar nada salen preguntas de todo. Los temas marcados se reparten por turnos entre las pruebas, cada uno en un juego que lo tenga. Los apagados no salen en los juegos elegidos.' + (t.gaiak.length ? ' <button type="button" class="btn small" data-tx="garbitu">Quitar los temas (' + t.gaiak.length + ')</button>' : '') + '</p>' +
        '<div class="tx-gp"><h4>Kasuak · casos</h4>' + fams + '</div>' +
        '<div class="tx-gp"><h4>Hitz motak · tipos de palabra</h4><div class="tx-chips">' + TX_CAT.map(function(c){ return chip('c:' + c[0], esc(c[1]), c[2]); }).join('') + '</div></div>' +
        '<div class="tx-gp"><h4>Aditz-denborak · tiempos verbales</h4><div class="tx-chips">' + D.EL.denborak.map(function(d){ return chip('t:' + d[0], esc(d[1]), d[2] + ' · ' + d[3]); }).join('') + '</div></div>' +
        '<div class="tx-gp"><h4>Laguntzailea · marco del auxiliar</h4><div class="tx-chips">' + TX_FR.map(function(f){ return chip('f:' + f[0], esc(f[1]), ''); }).join('') + '</div></div>' +
      '</fieldset></div>' +
      '<div class="tx-sum" id="txsum" aria-live="polite"></div>' +
      '<div class="tx-go"><button type="button" class="btn primary tx-hasi" data-tx="hasi">🏆 Hasi · empezar</button><button type="button" class="btn" data-tx="sorpresa" title="Juegos, dificultad, pruebas y temas al azar, y empieza">🎲 Sorpresa · todo al azar</button></div>' +
      txHistHtml() + '</div>';
    box.innerHTML = h;
    txSumRender();
  }
  function txSumRender(){
    var el = $('txsum'); if (!el) return;
    var t = UI.txap, js = txJokoak(), av = E.txGaiak(t.gaiak), m = TX_MAILA.filter(function(x){ return String(x[0]) === String(t.maila); })[0];
    var falta = t.gaiak.filter(function(g){ return !(av[g] || []).some(function(x){ return js.indexOf(x) >= 0; }); });
    var d = TX_DENB.filter(function(x){ return x[0] === t.denbora; })[0];
    el.innerHTML = '<p><b>' + t.n + ' pruebas</b> · ' + esc(m ? m[1] + ' (' + m[2] + ')' : '') + ' · ' + esc(d ? d[1] : '') + (t.denbora ? ' en total' : ' de tiempo') + ' · ' +
      (t.modua === 'aukeratu' ? (js.length ? js.length + ' juego' + (js.length === 1 ? '' : 's') + ': ' + js.map(function(g){ return E.BYID[g].ic; }).join(' ') : '<span class="noc">elige al menos un juego</span>') : 'los ' + E.TX_JOKOAK.length + ' juegos, al azar') +
      ' · ' + (t.gaiak.length ? 'temas: ' + t.gaiak.map(function(g){ return '<span class="tx-tp' + (falta.indexOf(g) >= 0 ? ' off' : '') + '">' + esc(txTagLbl(g)) + '</span>'; }).join(' ') : 'de todo') + '</p>' +
      (falta.length ? '<p class="tx-warn">⚠ Sin preguntas en los juegos elegidos: ' + falta.map(function(g){ return esc(txTagLbl(g)); }).join(', ') + '. Esos temas no saldrán.</p>' : '') +
      '<p class="tx-flt">Con los filtros de arriba: ' + esc(filterTxt()) + '.</p>';
    var b = document.querySelector('[data-tx="hasi"]'); if (b) b.disabled = t.modua === 'aukeratu' && !js.length;
  }
  function txHistHtml(){
    var H = UI.txapH || []; if (!H.length) return '';
    var best = H.reduce(function(b, x){ return x.n >= 10 && (!b || x.pct > b.pct) ? x : b; }, null);
    return '<div class="tx-hist"><h4>Azken partidak · tus últimas partidas' + (best ? ' <small>· tu marca (10 pruebas o más): ' + best.pct + ' %</small>' : '') + '</h4><ul>' + H.slice(0, 8).map(function(x){
      return '<li><span class="tx-med">' + x.med + '</span> <b>' + x.pct + ' %</b> · ' + x.eginak + ' de ' + x.n + ' pruebas · ' + txMmss(x.secs) + ' · ' + esc(x.maila) + (x.gaiak ? ' · ' + x.gaiak + ' tema' + (x.gaiak === 1 ? '' : 's') : '') + ' <small>' + esc(new Date(x.d).toLocaleDateString('es-ES', { day:'numeric', month:'short' })) + '</small></li>'; }).join('') + '</ul></div>';
  }
  function txClick(e){
    var t = UI.txap, a;
    a = e.target.closest('[data-tx-modua]'); if (a){ t.modua = a.dataset.txModua; if (t.modua === 'aukeratu' && !txJokoak().length) t.jokoak = E.TX_JOKOAK.slice(); saveUi(); renderTxap(); return true; }
    a = e.target.closest('[data-tx-j]'); if (a){ var g = a.dataset.txJ, i = t.jokoak.indexOf(g); if (i >= 0) t.jokoak.splice(i, 1); else t.jokoak.push(g); saveUi(); renderTxap(); return true; }
    a = e.target.closest('[data-tx-all]'); if (a){ t.jokoak = a.dataset.txAll === '1' ? E.TX_JOKOAK.slice() : []; saveUi(); renderTxap(); return true; }
    a = e.target.closest('[data-tx-maila]'); if (a){ var m = a.dataset.txMaila; t.maila = /^\d$/.test(m) ? +m : m; saveUi(); renderTxap(); return true; }
    a = e.target.closest('[data-tx-denbora]'); if (a){ t.denbora = +a.dataset.txDenbora || 0; saveUi(); renderTxap(); return true; }
    a = e.target.closest('[data-tx-t]'); if (a){ var tg = a.dataset.txT, k = t.gaiak.indexOf(tg); if (k >= 0) t.gaiak.splice(k, 1); else t.gaiak.push(tg); saveUi(); renderTxap(); var b2 = document.querySelector('[data-tx-t="' + tg + '"]'); if (b2) b2.focus({ preventScroll:true }); return true; }
    a = e.target.closest('[data-tx]'); if (!a) return false;
    var act = a.dataset.tx;
    if (act === 'garbitu'){ t.gaiak = []; saveUi(); renderTxap(); return true; }
    if (act === 'hasi' || act === 'berriro'){ startTxap(); return true; }
    if (act === 'sorpresa'){
      var pk = function(arr){ return arr[Math.floor(Math.random() * arr.length)]; }, all = E.txGaiak(txTags()), tags = txTags().filter(function(x){ return all[x] && all[x].length; });
      t.modua = 'ausaz'; t.maila = pk([0, 1, 2, 'nahasia', 'goraka']); t.n = pk([10, 12, 15, 20, 25]); t.denbora = pk([0, 0, 10, 15]);
      t.gaiak = Math.random() < 0.3 ? [] : shuffle(tags).slice(0, 1 + Math.floor(Math.random() * 3));
      saveUi(); startTxap(); return true;
    }
    return false;
  }
  function startTxap(){
    var cfg = txCfg(), r = E.txapelduna(cfg);
    if (!r.plan.length){ alert('Con esta configuración y los filtros de ahora (' + filterTxt() + ') no hay preguntas. Prueba con más juegos, otro nivel o sin temas.'); return; }
    var m = TX_MAILA.filter(function(x){ return String(x[0]) === String(UI.txap.maila); })[0];
    start(r.plan[0][0], r.plan[0][1], r.plan, '🏆 Txapeldun');
    G.txap = { t0: Date.now(), limit: (UI.txap.denbora || 0) * 60, falta: r.falta, maila: m ? m[1] : '', gaiak: cfg.gaiak.length - r.falta.length };
    openSaioa(); renderHead(); txClock();
  }
  function txStop(){ if (txT){ clearInterval(txT); txT = null; } }
  function txMmss(sec){ sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
  function txLeft(){ var tx = G && G.txap; return tx && tx.limit ? Math.max(0, tx.limit - (Date.now() - tx.t0) / 1000) : null; }
  function txClockTxt(){ var l = txLeft(); return l == null ? '' : '⏱ ' + txMmss(l); }
  function txClock(){
    txStop();
    var tx = G && G.txap; if (!tx || !tx.limit) return;
    function tick(){
      if (!G || G.txap !== tx){ txStop(); return; }
      var l = txLeft(), el = $('txclock');
      if (el){ el.textContent = '⏱ ' + txMmss(l); el.classList.toggle('low', l <= 30); }
      if (l <= 0){ txStop(); tx.amaitua = 'denbora'; report(); }
    }
    tick(); txT = setInterval(tick, 1000);
  }
  // el resumen de la partida: puntos (una rueda puntúa por sus letras), medalla, tiempo, y se guarda en las últimas partidas
  function txReport(){
    var tx = G.txap, n = G.plan ? G.plan.length : G.log.length, pts = 0;
    G.log.forEach(function(l){ pts += l.it.mota === 'hizkiak' && l.res && l.it.letrak.length ? l.res.bai / l.it.letrak.length : l.ok ? 1 : 0; });
    var eg = G.log.length, pct = eg ? Math.round(pts / eg * 100) : 0, secs = (Date.now() - tx.t0) / 1000, all = eg >= n;
    var med = pct >= 90 && all ? ['🥇', 'Txapeldun!', 'campeón o campeona'] : pct >= 75 ? ['🥈', 'Ia-ia txapeldun', 'casi'] : pct >= 50 ? ['🥉', 'Ondo', 'bien'] : ['💪', 'Jarraitu', 'sigue practicando'];
    UI.txapH.unshift({ d: Date.now(), n: n, eginak: eg, pct: pct, secs: Math.round(secs), maila: tx.maila, gaiak: tx.gaiak, med: med[0] });
    UI.txapH = UI.txapH.slice(0, 20); saveUi();
    return '<div class="tx-rep"><span class="tx-medal" aria-hidden="true">' + med[0] + '</span><div><p class="tx-rt"><b>' + med[1] + '</b> <small>· ' + med[2] + '</small></p>' +
      '<p><b>' + pct + ' %</b> de puntos · ' + eg + ' de ' + n + ' pruebas' + (tx.amaitua === 'denbora' ? ' · <span class="noc">⏱ se acabó el tiempo</span>' : !all ? ' · terminada antes' : '') + ' · ' + txMmss(secs) + (tx.limit ? ' de ' + txMmss(tx.limit) : '') + ' · ' + esc(tx.maila) + '</p>' +
      (tx.falta && tx.falta.length ? '<p class="tx-warn">No salieron (sin preguntas en esos juegos): ' + tx.falta.map(function(g){ return esc(txTagLbl(g)); }).join(', ') + '</p>' : '') +
      '<p class="tx-help">Una rueda de letras cuenta por las letras acertadas. 🥇 con el 90 % y todas las pruebas hechas.</p></div></div>';
  }

  // ── lista de preparación
  function stIcon(s){ return '<span class="ckst ckst-' + (s === '✓' ? 'ok' : s === '◐' ? 'mid' : 'no') + '" aria-label="' + (s === '✓' ? 'dominado' : s === '◐' ? 'en marcha' : 'sin empezar') + '">' + s + '</span>'; }
  function rowHtml(r){
    return '<div class="cr">' + stIcon(r.st) + '<span class="cn"><b>' + esc(r.eu) + '</b>' + (r.es ? '<small>' + esc(r.es) + '</small>' : '') + '</span>' +
      '<span class="cv">' + (r.n ? r.bai + ' / ' + r.azk + ' últimas · ' + r.n + (r.n === 1 ? ' intento' : ' intentos') : 'sin intentos') + '</span>' +
      '<a href="#" class="btn small" data-fokua="' + esc(r.tag) + '">Praktikatu</a></div>';
  }
  function renderChecklist(){
    var z = E.zerrenda(loadSt()), L = z.laburpena;
    var h = '<div class="panel sum"><p><b>' + L.menderatuak + '</b> de ' + L.elementuak + ' elementos dominados · ' + L.martxan + ' en marcha</p>' +
      '<p><b>' + nf(L.hitzak) + '</b> de ' + nf(L.hitzakGuztira) + ' palabras aprendidas · <b>' + nf(L.esaldiak) + '</b> de ' + nf(L.esaldiakGuztira) + ' frases trabajadas</p>' +
      '<div class="row"><button type="button" class="btn primary" data-plan="ahulenak">Prestatu ahulenak · lo más flojo</button><button type="button" class="btn" data-plan="azterketa">Azterketa-saioa · examen de prueba</button><a class="btn tx-btn" href="#txapeldun">🏆 Txapeldun · macro partida</a></div>' +
      '<p class="legend-st">' + stIcon('⬜') + ' sin empezar · ' + stIcon('◐') + ' en marcha · ' + stIcon('✓') + ' dominado: al menos ' + 5 + ' intentos y el 80 % bien en los 8 últimos. Una palabra está aprendida cuando aciertas sus dos últimas preguntas; un campo, cuando tienes aprendidas el 80 % de sus palabras.</p></div>';
    h += '<section class="panel"><h2>Kasuak · los 17 casos</h2><p class="lead">Las cinco familias de Kasuen zuhaitza, con la capa de Buruko neurona en la que entra cada caso.</p><div class="fams">' +
      z.kasuak.map(function(f){ return '<div class="cf"><h3>' + esc(f.eu) + '</h3><p class="fd">' + esc(f.desc) + '</p>' + f.rows.map(rowHtml).join('') + '</div>'; }).join('') + '</div></section>';
    h += '<section class="panel"><h2>Aditza · el verbo</h2><div class="fams">' + z.aditza.map(function(g){ return '<div class="cf"><h3>' + esc(g.eu) + '</h3>' + g.rows.map(rowHtml).join('') + '</div>'; }).join('') + '</div></section>';
    h += '<section class="panel"><h2>Esaldia · la frase</h2><div class="cf">' + z.esaldia.map(rowHtml).join('') + '</div></section>';
    if (z.harremanak && z.harremanak.length) h += '<section class="panel"><h2>Hitz-harremanak · sinónimos y antónimos</h2><p class="lead">Hitz bikiak, Alderantziz y Bikoteak: las parejas de Egungo Euskararen Hiztegia (EEH) entre palabras del banco, y opuestos básicos de Claude (⚠).</p><div class="cf">' + z.harremanak.map(rowHtml).join('') + '</div></section>';
    if (z.orduak && z.orduak.length) h += '<section class="panel"><h2>Orduak · la hora</h2><p class="lead">Ordu Asmatu: cada manera de decir la hora, con las reglas de Euskaltzaindia, el IVAP y las fichas del euskaltegi.</p><div class="cf">' + z.orduak.map(rowHtml).join('') + '</div></section>';
    h += '<section class="panel"><h2>Hiztegia · campos por nivel</h2><p class="lead">Palabras aprendidas de cada campo en A1, A2 y B1 (niveles de Hitz-motorra). Toca una casilla para practicar ese campo.</p><div class="ehz-w"><table class="ehz"><thead><tr><th>Campo</th><th>A1</th><th>A2</th><th>B1</th></tr></thead><tbody>' +
      z.eremuak.map(function(e){ return '<tr><th><b>' + esc(e.eu) + '</b><small>' + esc(e.es) + '</small></th>' + ['A1', 'A2', 'B1'].map(function(m){ var c = e.mailak[m]; if (!c) return '<td class="na">—</td>'; return '<td><a href="#" data-fokua="e:' + e.id + ':' + m + '" title="Practicar ' + esc(e.eu) + ' · ' + m + '">' + stIcon(c.st) + ' <span>' + c.ikasi + '/' + c.tot + '</span></a></td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div></section>';
    h += '<section class="panel"><h2>Iturriak · las fuentes</h2><p class="lead">Frases de cada fuente que ya has resuelto bien al menos una vez.</p><div class="cf">' +
      z.iturriak.map(function(r){ return '<div class="cr">' + stIcon(r.st) + '<span class="cn"><b>' + esc(r.eu) + '</b></span><span class="cv">' + r.ondo + ' / ' + r.tot + ' frases</span><a href="#" class="btn small" data-fokua="' + esc(r.tag) + '">Praktikatu</a></div>'; }).join('') + '</div></section>';
    h += '<p class="reset"><button type="button" class="btn small" data-a="reset">Borrar el progreso de Jokoa</button></p>';
    $('chk').innerHTML = h;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  // las anclas que entiende la página (para la prueba de enlaces)
  window.ARMAIRUA_HASH_OK = function(h){ var m = /^j-([a-z]+)-[012]$/.exec(h); return h === 'jokoak' || h === 'prestaketa' || h === 'txapeldun' || !!(m && E && E.BYID[m[1]]); };
  window.JOKOA_UI = { G:function(){ return G; }, E:function(){ return E; }, dado:function(){ return { g:DADO.g, ready:DADO.ready, ikusiak:DADO.ikusiak.slice(), ms:DADO.ms }; } };
})();
