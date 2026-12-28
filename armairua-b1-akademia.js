/* ══ B1 Akademia · la academia (b1.html) ═══════════════════════════════
   Irakasle lleva de sesión en sesión: repaso → explicación → tabla de memoria
   → ejercicios (se pasa con 10 de 12) → una pieza de examen. Los fallos vuelven
   con repaso espaciado (1, 3, 7 y 16 días).
   Datos: armairua-b1-ikasgaiak.js (gramática) y armairua-b1-azterketa.js.
   Guardado: «euskara-b1-akademia», que viaja con el perfil (armairua-cloud.js).
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var L = window.B1_IKASGAIAK, A = window.B1_AZTERKETA.ariketak, KEY = 'euskara-b1-akademia';
  var LI = {}, AI = {}; L.forEach(function(l){ LI[l.id] = l; }); A.forEach(function(a){ AI[a.id] = a; });
  var app = document.getElementById('app'), GAINDITU = 10, TARTEAK = [1, 3, 7, 16];

  /* ── sesiones: lección + pieza de examen; al final de cada meta, simulacros ── */
  var PIEZAK = { g01:'a2-lot1', g02:'a2-ent2', g03:'a2-ule2', g04:'a2-ent1', g05:'a2-min2', g06:'a2-bik1', g07:'a2-bik2', g08:'a2-ida1', g09:'a2-ule1', g10:'a2-ida2', g11:'a2-min1', g12:'a2-ida3', g13:'a2-hut1',
    g15:'b1-ule1', g16:'b1-ent3', g17:'b1-hut1', g18:'b1-ida4', g19:'b1-min4', g20:'b1-ida1', g21:'b1-bik1', g22:'b1-lot1', g23:'b1-bik2', g24:'b1-min1', g25:'b1-ent2', g26:'b1-hut3', g27:'b1-ule2', g28:'b1-ida3', g29:'b1-hut2', g30:'b1-sin1', g31:'b1-ida2', g32:'b1-sin2' };
  var SAIOAK = [];
  function lekzioak(et){ L.filter(function(l){ return et.indexOf(l.et) >= 0; }).forEach(function(l){ SAIOAK.push({ meta:et[0] === 3 ? 'B1' : 'A2', g:l.id, a:PIEZAK[l.id] ? [PIEZAK[l.id]] : [] }); }); }
  lekzioak([1, 2]);
  SAIOAK.push({ meta:'A2', sim:'A2-1' }, { meta:'A2', err:1 }, { meta:'A2', sim:'A2-2' }, { meta:'A2', err:1 });
  lekzioak([3]);
  [['b1-gal1', 'b1-ent1'], ['b1-ida5', 'b1-min2'], ['b1-ule3', 'b1-bik3'], ['b1-min3', 'b1-min5']].forEach(function(p){ SAIOAK.push({ meta:'B1', a:p }); });
  SAIOAK.push({ meta:'B1', sim:'B1-1' }, { meta:'B1', err:1 }, { meta:'B1', sim:'B1-2' }, { meta:'B1', err:1 });

  var MOTAK = { hutsune:['Hutsuneak bete', 'Rellenar huecos'], sinonimo:['Sinonimoak', 'Elegir el sinónimo'], ulermen:['Irakurmena', 'Leer y responder'], lotu:['Lotu esaldiak eta testuak', 'Relacionar frases y textos'], galderak:['Lotu galderak eta erantzunak', 'Relacionar preguntas y respuestas'], entzun:['Entzumena', 'Escuchar y responder'], idatzi:['Idazmena', 'Escribir'], mintza:['Gaia garatu', 'Hablar de un tema'], bikote:['Bat-bateko elkarrizketa', 'Conversación y acuerdo'] };

  /* ── estado ── */
  function fix(s){ s = s && typeof s === 'object' ? s : {}; s.v = 1; ['g', 'a', 'srs', 'idz', 'plan', 'taula', 'sim', 'egun', 'sai'].forEach(function(k){ if (!s[k] || typeof s[k] !== 'object') s[k] = {}; }); return s; }
  function load(){ try { return fix(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { return fix(null); } }
  var S = load();
  function save(){ S.egun[gaur()] = 1; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  window.addEventListener('storage', function(e){ if (e.key === KEY) S = load(); });

  /* ── utilidades ── */
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  /* *euskera* y **negrita**, anidados en cualquier orden */
  function md(s){ var i = false, b = false, out = ''; String(s).split(/(\*\*|\*)/).forEach(function(p){ if (p === '**') b = !b; else if (p === '*') i = !i; else if (p) { var h = b ? '<b>' + esc(p) + '</b>' : esc(p); out += i ? '<span class="eu" lang="eu">' + h + '</span>' : h; } }); return out; }
  function norm(s){ return String(s).toLowerCase().replace(/[.,;:!?¿¡«»"“”()…]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function seeded(id){ var h = 7; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return function(){ h = (h * 1103515245 + 12345) & 0x7fffffff; return h / 0x7fffffff; }; }
  function shuffle(a, rnd){ a = a.slice(); rnd = rnd || Math.random; for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function two(n){ return (n < 10 ? '0' : '') + n; }
  function iso(d){ return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function gaur(){ return iso(new Date()); }
  function plus(n, from){ var d = from ? new Date(from + 'T12:00:00') : new Date(); d.setDate(d.getDate() + n); return iso(d); }
  function days(a, b){ return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
  var HIL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function data(s){ var p = s.split('-'); return +p[2] + ' de ' + HIL[p[1] - 1] + (p[0] !== gaur().slice(0, 4) ? ' de ' + p[0] : ''); }
  function mmss(s){ s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + two(s % 60); }
  function words(t){ return (String(t).trim().match(/\S*[\wáéíóúñü]\S*/gi) || []).length; }
  function $(sel, el){ return (el || app).querySelector(sel); }
  function $$(sel, el){ return [].slice.call((el || app).querySelectorAll(sel)); }
  function on(sel, fn, el){ $$(sel, el).forEach(function(b){ b.addEventListener('click', fn); }); }

  var audio = null, timers = [], cleanup = [];
  /* done(ok) se llama una sola vez: al acabar, o con ok = false si no ha sonado */
  function play(id, done){ stopAudio(); var a = audio = new Audio('audio/b1/' + id + '.mp3'), closed = false; function fin(ok){ if (closed || a !== audio) return; closed = true; if (done) done(ok); } a.onended = function(){ fin(true); }; a.onerror = function(){ fin(false); }; var p = a.play(); if (p) p.catch(function(){ fin(false); }); }
  function stopAudio(){ if (audio) { audio.onended = audio.onerror = null; audio.pause(); audio = null; } }
  /* el reloj mira la hora, no cuenta tics: sigue bien aunque la pestaña quede de fondo */
  function clock(el, sec, end){ var t0 = Date.now(), t; function tick(){ var r = sec - (Date.now() - t0) / 1000; el.textContent = mmss(r); el.classList.toggle('low', r < 60 && sec > 120); if (r <= 0) { clearInterval(t); if (end) end(); } } tick(); t = setInterval(tick, 500); timers.push(t); return function(){ clearInterval(t); }; }

  /* ── progreso ── */
  function lekEginda(id){ return !!(S.g[id] && S.g[id].ok); }
  function simEginda(k){ var r = S.sim[k]; return !!(r && r.irk != null && r.ent != null && r.idz != null && r.min != null); }
  function urratsak(s, i){
    var u = [];
    if (s.g) {
      var l = LI[s.g];
      u.push({ k:'azalpena', eu:'Azalpena', es:'Irakasle explica: ' + l.es, h:'#ikasgaia-' + l.id, ok:!!(S.g[l.id] && (S.g[l.id].ikusi || S.g[l.id].ok)) });
      if (l.t.some(function(t){ return t.bete; })) u.push({ k:'taula', eu:'Taula buruz', es:'Completa la tabla de memoria', h:'#taula-' + l.id, ok:!!S.taula[l.id] || (S.g[l.id] && S.g[l.id].proba) });
      u.push({ k:'ariketak', eu:'Ariketak', es:'12 ejercicios; pasas con ' + GAINDITU, h:'#froga-' + l.id, ok:lekEginda(l.id) });
    }
    if (s.err) u.push({ k:'err', eu:'Errepaso nagusia', es:'Lo que más se te ha resistido, mezclado', h:'#errepasoa-' + i, ok:!!S.sai['e' + i] });
    (s.a || []).forEach(function(a){ var x = AI[a]; u.push({ k:'azt', eu:MOTAK[x.m][0], es:'Pieza de examen: ' + x.izen, h:'#ariketa-' + a, ok:!!S.a[a] }); });
    if (s.sim) u.push({ k:'sim', eu:'Simulazioa ' + s.sim, es:'El examen completo, con reloj y nota', h:'#simulazioa-' + s.sim, ok:simEginda(s.sim) });
    return u;
  }
  function saioEginda(i){ return urratsak(SAIOAK[i], i).every(function(u){ return u.ok; }); }
  function unekoa(){ for (var i = 0; i < SAIOAK.length; i++) if (!saioEginda(i)) return i; return -1; }
  function falta(meta){ return SAIOAK.filter(function(s, i){ return s.meta === meta && !saioEginda(i); }).length; }
  function srsGaur(){ var g = gaur(); return Object.keys(S.srs).filter(function(k){ return S.srs[k].d <= g && itemOf(k); }); }
  function itemOf(k){ var p = k.split(':'), l = LI[p[0]]; return l && l.it[+p[1]]; }
  function huts(k){ S.srs[k] = { b:0, d:plus(1) }; }
  function ondo(k){ var r = S.srs[k]; if (!r) return; r.b++; if (r.b >= TARTEAK.length) delete S.srs[k]; else r.d = plus(TARTEAK[r.b]); }
  function plana(){ var p = S.plan; return { n:p.n || 5, A2:p.A2 || '2027-05-19', B1:p.B1 || '' }; }

  /* ── vistas ── */
  function view(html){ stopAudio(); timers.forEach(clearInterval); timers = []; cleanup.forEach(function(f){ f(); }); cleanup = []; app.innerHTML = html; window.scrollTo(0, 0); }
  function saioIzena(s){ return s.g ? LI[s.g].eu : s.sim ? 'Simulazioa ' + s.sim : s.err ? 'Errepaso nagusia' : 'Azterketa-trebetasunak'; }
  function flysch(cur){
    return '<ul class="fly" aria-label="Las ' + SAIOAK.length + ' sesiones">' + SAIOAK.map(function(s, i){ var ok = saioEginda(i), t = (i + 1) + '. saioa: ' + saioIzena(s) + (ok ? ' (hecha)' : ''); return '<li class="' + (s.meta === 'B1' ? 'b1' : 'a2') + (s.sim ? ' m' : '') + '"><a href="#saioa-' + (i + 1) + '" title="' + esc(t) + '" aria-label="' + esc(t) + '"' + (ok ? ' class="on"' : '') + (i === cur ? ' aria-current="step"' : '') + '></a></li>'; }).join('') + '</ul>'
      + '<div class="flyk small"><span>A2 · ' + (SAIOAK.filter(function(s){ return s.meta === 'A2'; }).length) + ' sesiones</span><span>B1 · ' + (SAIOAK.filter(function(s){ return s.meta === 'B1'; }).length) + ' sesiones</span></div>';
  }
  /* lo que dice Irakasle: de qué va hoy y por qué toca */
  function esana(s, i){
    if (s.g) { var l = LI[s.g], r = S.g[l.id]; if (r && !r.ok && r.n) return 'Esta lección se quedó a medias: tu mejor intento fue de ' + r.b + ' de 12. Mira otra vez el error típico y repite los ejercicios.'; return 'Hoy: ' + l.es + '. Al terminar sabrás ' + l.helb.charAt(0).toLowerCase() + l.helb.slice(1); }
    if (s.sim) return 'Toca examen completo. Reserva unas dos horas, sin diccionario ni apuntes. Puedes hacer cada parte en un momento distinto, pero cada una de un tirón.';
    if (s.err) return 'Hoy no hay nada nuevo. Repasamos lo que más has fallado, para llegar a la siguiente prueba con eso resuelto.';
    return 'La gramática ya está. Ahora, oficio de examen: dos piezas seguidas, midiendo el tiempo.';
  }
  function vIrakasle(n){
    var cur = unekoa(), i = n == null ? cur : n, izena = '';
    try { izena = localStorage.getItem('euskara-izena') || ''; } catch (e) {}
    if (i < 0) { view('<h1>Zorionak' + (izena ? ', ' + esc(izena) : '') + '!</h1><p class="lede">Has completado las ' + SAIOAK.length + ' sesiones. Hasta el examen, repite los simulacros y el repaso diario.</p>' + flysch(-1) + '<div class="row" style="margin-top:24px"><a class="btn pri" href="#simulazioak">Ir a los simulacros</a><a class="btn" href="#errepasoa">Repaso de hoy</a></div>'); return; }
    var s = SAIOAK[i], us = urratsak(s, i), due = srsGaur().length, berria = !Object.keys(S.g).length && !S.sai.proba, p = plana(), next = null;
    if (due && !s.err) us.unshift({ k:'srs', eu:'Berotzeko', es:due + (due === 1 ? ' fallo' : ' fallos') + ' de otros días para repasar', h:'#errepasoa', ok:false });
    us.some(function(u){ if (!u.ok) { next = u; return true; } });
    var d = days(gaur(), p.A2), h = '<p class="eyebrow">' + (i + 1) + '. saioa · ' + s.meta + '</p><h1>' + esc(saioIzena(s)) + '</h1>'
      + '<p class="lede">' + (i === cur ? (izena ? 'Kaixo, ' + esc(izena) + '. ' : 'Kaixo. ') : '') + esc(esana(s, i)) + '</p>' + flysch(i);
    if (berria && i === cur) h += '<div class="box"><h2>¿Ya sabes parte del A2?</h2><p class="ui">Haz antes la prueba de nivel: 28 preguntas, dos por lección. Lo que domines queda hecho y empezarás donde te haga falta.</p><div class="row"><a class="btn pri" href="#maila-proba">Hacer la prueba de nivel</a><span class="small">O empieza desde el principio, aquí debajo.</span></div></div>';
    h += '<ol class="steps">' + us.map(function(u, k){ return '<li class="' + (u.ok ? 'ok' : u === next ? 'now' : '') + '"><span class="n">' + (u.ok ? '✓' : k + 1) + '</span><span><b lang="eu">' + esc(u.eu) + '</b><span class="d">' + esc(u.es) + '</span></span><a class="btn' + (u === next && !(berria && i === cur) ? ' pri' : '') + '" href="' + u.h + '" aria-label="' + esc((u.ok ? 'Repetir: ' : 'Hacer: ') + u.eu) + '">' + (u.ok ? 'Repetir' : u === next ? 'Empezar' : 'Abrir') + '</a></li>'; }).join('') + '</ol>';
    if (!next) h += '<div class="box"><p class="ui"><b>Sesión completa.</b> ' + (cur >= 0 ? 'La siguiente es «' + esc(saioIzena(SAIOAK[cur])) + '».' : '') + '</p><div class="row"><a class="btn pri" href="#irakasle">Siguiente sesión</a></div></div>';
    if (i < 27) h += '<p class="small" style="margin-top:18px">Para escuchar en la calle, de tu carpeta A2: ' + (i < 15 ? '«Atzapar-arrastoak A2», pista ' + (i + 1) : '«Zisnea eta uhartea A2», pista ' + (i - 14)) + '. No hace falta entenderlo todo.</p>';
    if (d >= 0) h += '<p class="small" style="margin-top:10px">Faltan ' + d + ' días para el escrito del A2 (' + data(p.A2) + ') y ' + falta('A2') + ' sesiones. <a href="#plana">Ver el plan</a></p>';
    view(h);
  }

  function vIkasgaiak(){
    var E = { 1:['1. etapa · A1 sendotu', 'La base, rápida y sin huecos'], 2:['2. etapa · A2', 'Lo que pide el examen de la EOI'], 3:['3. etapa · B1', 'Subordinación, condicionales y cohesión'] };
    view('<h1>Gramatika</h1><p class="lede">Las 32 lecciones en orden. Irakasle te las va dando, pero puedes abrir cualquiera o ir directa a sus ejercicios.</p>'
      + [1, 2, 3].map(function(e){ return '<section class="g"><h2>' + E[e][0] + '</h2><p class="small">' + E[e][1] + '</p><ul class="list">' + L.filter(function(l){ return l.et === e; }).map(function(l){ var r = S.g[l.id]; return '<li><a href="#ikasgaia-' + l.id + '"><b lang="eu">' + esc(l.eu) + '</b><span class="s' + (r && r.ok ? ' ok' : '') + '">' + (r && r.ok ? '✓ ' + (r.proba ? 'prueba' : r.b + '/12') : r && r.n ? r.b + '/12' : '') + '</span><small>' + esc(l.es) + '</small></a></li>'; }).join('') + '</ul></section>'; }).join(''));
  }

  function vIkasgaia(id){
    var l = LI[id], bete = l.t.some(function(t){ return t.bete; });
    S.g[id] = S.g[id] || {}; S.g[id].ikusi = 1; save();
    view('<p class="eyebrow">' + l.lv + ' · ' + (L.indexOf(l) + 1) + '/32</p><h1 lang="eu">' + esc(l.eu) + '</h1><p class="lede">' + esc(l.helb) + '</p>'
      + '<div class="txt" style="margin-top:24px">' + l.txt.map(function(p){ return '<p>' + md(p) + '</p>'; }).join('') + '</div>'
      + l.t.map(function(t){ return '<div class="tw" style="margin-top:26px">' + table(t, false) + '</div>'; }).join('')
      + '<section class="g"><h2>Adibideak</h2><ul class="exs" style="margin-top:12px">' + l.ex.map(function(e, i){ return '<li><button type="button" class="play" data-a="' + id + '-' + (i + 1) + '" aria-label="Escuchar: ' + esc(e[0]) + '">▶</button><div><span lang="eu"><b>' + esc(e[0]) + '</b></span><span class="small">' + esc(e[1]) + '</span></div></li>'; }).join('') + '</ul></section>'
      + '<div class="box"><h3>El error típico</h3><p class="err" lang="eu"><s>' + esc(l.ak[0]) + '</s><br><strong>' + esc(l.ak[1]) + '</strong></p><p class="ui">' + md(l.ak[2]) + '</p></div>'
      + '<div class="row" style="margin-top:26px">' + (bete ? '<a class="btn pri" href="#taula-' + id + '">Seguir: la tabla de memoria</a><a class="btn" href="#froga-' + id + '">Ir a los ejercicios</a>' : '<a class="btn pri" href="#froga-' + id + '">Seguir: los ejercicios</a>') + '</div>');
    on('.play', function(){ play(this.dataset.a); });
  }
  function table(t, input){
    return '<table><caption>' + esc(t.izen) + '</caption><thead><tr>' + t.h.map(function(h){ return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + t.r.map(function(r){ return '<tr>' + r.map(function(c, i){ return i === 0 ? '<th scope="row">' + esc(c) + '</th>' : '<td lang="eu">' + (input && c !== '—' ? '<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-r="' + esc(c) + '" aria-label="' + esc(r[0] + ', ' + t.h[i]) + '">' : esc(c)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }
  function vTaula(id){
    var l = LI[id];
    view('<p class="eyebrow">' + esc(l.eu) + '</p><h1>Taula buruz</h1><p class="lede">Escríbela sin mirar. Con el 80 % seguimos.</p>' + l.t.filter(function(t){ return t.bete; }).map(function(t){ return '<div class="tw" style="margin-top:24px">' + table(t, true) + '</div>'; }).join('')
      + '<p class="fb" aria-live="polite" style="margin-top:18px"></p><div class="row" style="margin-top:12px"><button type="button" class="btn pri" id="ok">Comprobar</button><button type="button" class="btn" id="ber" hidden>Volver a intentarlo</button><a class="btn" id="go" href="#froga-' + id + '" hidden>Seguir: los ejercicios</a><a class="small" href="#ikasgaia-' + id + '">Ver la explicación</a></div>');
    var ins = $$('td input');
    $('#ok').addEventListener('click', function(){
      var ok = 0;
      ins.forEach(function(x){ var g = norm(x.value) === norm(x.dataset.r); if (g) ok++; x.className = g ? 'good' : 'bad'; if (!g) x.value = (x.value ? x.value + ' → ' : '') + x.dataset.r; x.readOnly = true; });
      var pct = ok / ins.length, y = pct >= .8;
      if (y) { S.taula[id] = 1; }
      save();
      $('.fb').innerHTML = '<b class="' + (y ? 'g' : 'b') + '">' + ok + ' de ' + ins.length + '.</b> ' + (y ? 'Bikain. A usarla en frases.' : 'Lee en voz alta las que están en rojo y repítela.');
      this.hidden = true; $('#ber').hidden = false; $('#go').hidden = false; if (y) $('#go').classList.add('pri'); else $('#ber').classList.add('pri');
    });
    on('#ber', function(){ vTaula(id); });
  }

  /* ── ejercicios de uno en uno ──
     list: claves «g01:3». Puntúa el primer intento; lo fallado vuelve al final (salvo en la prueba de nivel). */
  function runner(list, o){
    var q = list.slice(), first = {}, done = 0;
    view('<p class="eyebrow">' + esc(o.goi) + '</p><h1>' + esc(o.izen) + '</h1><div class="bar" style="margin-top:18px"><i style="width:0"></i></div><div class="box" id="card"></div>');
    var card = $('#card');
    function next(){
      $('.bar i').style.width = Math.round(100 * done / list.length) + '%';
      if (!q.length) { var ok = list.filter(function(k){ return first[k]; }).length; save(); o.end(ok, first, card); return; }
      var k = q.shift(), it = itemOf(k), rep = k in first;
      var es = it[0] === 'a' ? it[3] : it[0] === 'h' ? it[4] : '';
      var h = rep ? '<p class="small">Otra vez, que antes se te ha escapado</p>' : '';
      if (it[0] === 'o') h += '<p class="small">Ordena la frase en euskera</p><p class="q">' + esc(it[1]) + '</p><div class="chips out" aria-label="Tu frase" lang="eu"></div><div class="chips in" lang="eu"></div>';
      else h += '<p class="q" lang="eu">' + esc(it[1]).replace(/___/g, '<span class="gap">&nbsp;</span>') + '</p>';
      if (it[0] === 'a') h += '<div class="opts" lang="eu">' + shuffle(it[2]).map(function(x){ return '<button type="button" class="opt">' + esc(x) + '</button>'; }).join('') + '</div>';
      if (it[0] === 'h') h += '<form class="row"><input type="text" id="in" autocomplete="off" autocapitalize="off" spellcheck="false" lang="eu" aria-label="Lo que falta"><button class="btn pri">Comprobar</button><span class="small">Pista: ' + esc(it[3]) + '</span></form>';
      if (it[0] === 'o') h += '<div class="row"><button type="button" class="btn pri" id="chk" disabled>Comprobar</button><button type="button" class="btn" id="clr">Borrar</button></div>';
      card.innerHTML = h + '<p class="fb" aria-live="polite"></p><div class="row"><button type="button" class="btn pri" id="nx" hidden>Seguir</button></div>';
      var closed = false;
      function res(good, right){
        if (closed) return; closed = true;
        if (!rep) { first[k] = good; if (o.srs) { if (good) ondo(k); else huts(k); } else if (!good && !o.proba) huts(k); }
        if (good || o.proba) done++; else q.push(k);
        if (!o.proba) { $('.fb', card).innerHTML = (good ? '<b class="g">Ondo!</b> ' : '<b class="b">Es: ' + esc(right) + '.</b> ') + (es ? md(es) : ''); }
        else { next(); return; }
        save();
        var n = $('#nx', card); n.hidden = false; n.focus(); n.addEventListener('click', next);
      }
      if (it[0] === 'a') on('.opt', function(){ if (closed) return; var good = this.textContent === it[2][0]; $$('.opt', card).forEach(function(b){ b.disabled = true; if (!o.proba && b.textContent === it[2][0]) b.classList.add('good'); }); if (!good && !o.proba) this.classList.add('bad'); res(good, it[2][0]); }, card);
      if (it[0] === 'h') { var inp = $('#in', card); inp.focus({ preventScroll:true }); $('form', card).addEventListener('submit', function(e){ e.preventDefault(); if (!inp.value.trim() || closed) return; var good = it[2].split('|').some(function(x){ return norm(x) === norm(inp.value).replace(/^-/, ''); }); inp.readOnly = true; if (!o.proba) inp.className = good ? 'good' : 'bad'; $('form .btn', card).disabled = true; res(good, it[2].split('|')[0]); }); }
      if (it[0] === 'o') {
        var alts = it[2].split('|'), ws = shuffle(alts[0].split(' ')), out = $('.out', card), inn = $('.in', card);
        if (ws.join(' ') === alts[0]) ws.reverse();
        ws.forEach(function(w){ var b = document.createElement('button'); b.type = 'button'; b.className = 'opt'; b.textContent = w.replace(/,$/, ''); b.addEventListener('click', function(){ if (closed) return; (b.parentNode === inn ? out : inn).appendChild(b); $('#chk', card).disabled = !!inn.children.length; }); inn.appendChild(b); });
        on('#clr', function(){ if (closed) return; [].slice.call(out.children).forEach(function(b){ inn.appendChild(b); }); $('#chk', card).disabled = true; }, card);
        on('#chk', function(){ var a = norm([].map.call(out.children, function(b){ return b.textContent; }).join(' ')); this.disabled = true; $('#clr', card).disabled = true; res(alts.some(function(x){ return norm(x) === a; }), alts[0]); }, card);
      }
    }
    next();
  }
  function keys(id){ return LI[id].it.map(function(_, i){ return id + ':' + i; }); }
  function vFroga(id){
    var l = LI[id];
    runner(shuffle(keys(id)), { goi:l.eu, izen:'Ariketak', end:function(ok, first, card){
      var r = S.g[id] = S.g[id] || {}, y = ok >= GAINDITU; r.n = (r.n || 0) + 1; r.b = Math.max(r.b || 0, ok); r.t = gaur(); if (y) { r.ok = 1; delete r.proba; } save();
      card.innerHTML = '<h2>' + ok + ' de 12 a la primera</h2><p class="ui">' + (y ? (ok === 12 ? 'Bikain! Ni un fallo.' : 'Gaindituta. Los que has fallado vuelven mañana en el repaso.') : 'Hacen falta ' + GAINDITU + ' para pasar. Relee la explicación, fíjate en el error típico y vuelve a hacerlos: salen en otro orden.') + '</p><div class="row">' + (y ? '<a class="btn pri" href="#irakasle">Seguir con Irakasle</a>' : '<a class="btn pri" href="#ikasgaia-' + id + '">Releer la explicación</a><button type="button" class="btn" id="re">Repetir ahora</button>') + '</div>';
      on('#re', function(){ vFroga(id); }, card);
    } });
  }
  function vErrepasoa(saio){
    var ks;
    if (saio != null) { /* repaso general de la meta: fallos pendientes y preguntas de las lecciones con peor nota */
      var meta = SAIOAK[saio].meta, ls = L.filter(function(l){ return meta === 'B1' ? l.et === 3 : l.et < 3; }).sort(function(a, b){ return ((S.g[a.id] || {}).b || 0) - ((S.g[b.id] || {}).b || 0); });
      ks = Object.keys(S.srs).filter(itemOf).slice(0, 15);
      ls.slice(0, 7).forEach(function(l){ shuffle(keys(l.id)).slice(0, 4).forEach(function(k){ if (ks.length < 24 && ks.indexOf(k) < 0) ks.push(k); }); });
    } else ks = srsGaur().slice(0, 15);
    if (!ks.length) { view('<h1>Errepasoa</h1><p class="lede">Hoy no tienes nada pendiente. Lo que falles en los ejercicios volverá aquí al día siguiente.</p><div class="row" style="margin-top:20px"><a class="btn pri" href="#irakasle">Volver con Irakasle</a></div>'); return; }
    runner(shuffle(ks), { goi:'Errepasoa', izen:saio != null ? 'Errepaso nagusia' : 'Berotzeko', srs:1, end:function(ok, f, card){ if (saio != null) S.sai['e' + saio] = 1; save(); card.innerHTML = '<h2>' + ok + ' de ' + ks.length + '</h2><p class="ui">Lo acertado volverá dentro de unos días; lo fallado, mañana.</p><div class="row"><a class="btn pri" href="#irakasle">Seguir con Irakasle</a></div>'; } });
  }
  function vMaila(){
    var ks = []; L.filter(function(l){ return l.et < 3; }).forEach(function(l){ shuffle(keys(l.id).filter(function(k){ return itemOf(k)[0] !== 'o'; })).slice(0, 2).forEach(function(k){ ks.push(k); }); });
    runner(ks, { goi:'Maila-proba', izen:'¿Dónde empiezas?', proba:1, end:function(ok, first, card){
      var pasa = []; L.filter(function(l){ return l.et < 3; }).forEach(function(l){ var m = ks.filter(function(k){ return k.indexOf(l.id + ':') === 0; }); if (m.every(function(k){ return first[k]; })) { pasa.push(l); if (!lekEginda(l.id)) S.g[l.id] = { ok:1, proba:1, b:12, t:gaur() }; } });
      S.sai.proba = gaur(); save();
      card.innerHTML = '<h2>' + ok + ' de ' + ks.length + '</h2><p class="ui">' + (pasa.length ? 'Dominas ' + pasa.length + ' de las 14 lecciones del A2. En esas sesiones solo harás la pieza de examen; las demás, enteras.' : 'Empezamos por el principio. Así no queda ningún hueco.') + '</p><p class="small">Son dos preguntas por lección: si alguna que te he dado por buena te baila, ábrela en Gramatika.</p><div class="row"><a class="btn pri" href="#irakasle">Ver mi primera sesión</a></div>';
    } });
  }

  /* ── piezas de examen ── */
  function opts(a, i, list){ return shuffle(list, seeded(a.id + i)); }
  function qRadio(a, i, x){ var n = a.id + '-' + i; return '<fieldset data-i="' + i + '"><legend lang="eu">' + (i + 1) + '. ' + qtext(x[0]) + '</legend><div>' + opts(a, i, x[1]).map(function(t, j){ return '<label class="r" lang="eu"><input type="radio" name="' + n + '" value="' + (x[1].indexOf(t)) + '"><span>' + esc(t) + '</span></label>'; }).join('') + '</div></fieldset>'; }
  function qtext(s){ return esc(s).replace(/\*([^*]+)\*/g, '<u>$1</u>'); }
  function sel(a, i, list, val, lbl){ return '<select data-i="' + i + '" aria-label="' + esc(lbl) + '"><option value="">…</option>' + list.map(function(t){ return '<option value="' + esc(val(t)) + '">' + esc(t) + '</option>'; }).join('') + '</select>'; }
  var AGINDU = { hutsune:'Aukeratu hutsune bakoitzerako hitz egokia.', sinonimo:'Aukeratu azpimarratutakoaren esanahi bera duena.', ulermen:'Irakurri testua eta aukeratu erantzun zuzena.', lotu:'Lotu esaldi bakoitza testu batekin (A, B edo C).', galderak:'Lotu galderak eta erantzunak.', entzun:'Irakurri galderak, entzun bi aldiz eta erantzun.' };
  function auto(a){ return !!AGINDU[a.m]; }
  /* pinta una pieza autocorregible; devuelve { check() → {ok, n} } */
  function pieza(a, el, exam){
    var h = '<p class="small" lang="eu">' + AGINDU[a.m] + '</p>', N;
    if (a.m === 'hutsune') { N = a.op.length; h += '<div class="lect" lang="eu"><p>' + esc(a.txt).replace(/\{(\d+)\}/g, function(_, n){ var i = n - 1; return sel(a, i, opts(a, i, a.op[i]), String, 'Hueco ' + n); }) + '</p></div>'; }
    else if (a.m === 'galderak') { N = a.q.length; var qs = opts(a, 0, a.q.map(function(x){ return x[0]; }).concat(a.sobera)); h += '<div class="lect" lang="eu"><p><i>' + esc(a.sarrera) + '</i></p>' + a.q.map(function(x, i){ return '<p>' + sel(a, i, qs, String, 'Pregunta ' + (i + 1)) + '<br>' + esc(x[1]) + '</p>'; }).join('') + '</div>'; }
    else {
      N = a.q.length;
      if (a.m === 'ulermen') h += '<div class="lect" lang="eu">' + a.txt.map(function(p){ return '<p>' + esc(p) + '</p>'; }).join('') + '</div>';
      if (a.m === 'lotu') h += '<div class="lect" lang="eu">' + a.txt.map(function(t){ return '<p><b>' + esc(t[0]) + '</b><br>' + esc(t[1]) + '</p>'; }).join('') + '</div><div>' + a.q.map(function(x, i){ return '<div class="lot" lang="eu"><span>' + (i + 1) + '. ' + esc(x[0]) + '</span>' + sel(a, i, a.txt.map(function(t){ return t[0].charAt(0); }), String, 'Texto de la frase ' + (i + 1)) + '</div>'; }).join('') + '</div>';
      else { if (a.m === 'entzun') h += '<div class="row"><button type="button" class="btn pri au">▶ Entzun</button><span class="small aul">Dos escuchas, como en el examen.</span></div>'; h += a.q.map(function(x, i){ return qRadio(a, i, x); }).join(''); }
    }
    el.innerHTML = h + '<div class="post"></div>';
    if (a.m === 'entzun') {
      var left = 2, b = $('.au', el), lab = $('.aul', el);
      b.addEventListener('click', function(){ if (!left) return; b.disabled = true; lab.textContent = 'Entzuten…'; $$('.au').forEach(function(x){ x.disabled = true; }); play(a.id, function(ok){ if (ok) left--; lab.textContent = !ok ? 'No se ha podido cargar el audio. Comprueba la conexión y vuelve a pulsar.' : left ? 'Te queda una escucha.' : 'Ya lo has oído dos veces.'; $$('.au').forEach(function(x){ if (!x.dataset.fin) x.disabled = false; }); if (left <= 0) { b.dataset.fin = 1; b.disabled = true; } }); });
    }
    return { a:a, n:N, check:function(){
      var ok = 0;
      if (a.m === 'hutsune' || a.m === 'lotu' || a.m === 'galderak') $$('select[data-i]', el).forEach(function(s){ var i = +s.dataset.i, r = a.m === 'hutsune' ? a.op[i][0] : a.m === 'lotu' ? a.q[i][1] : a.q[i][0], g = s.value === r; if (g) ok++; s.className = g ? 'good' : 'bad'; s.disabled = true; if (!g) s.insertAdjacentHTML('afterend', ' <b class="small" style="color:var(--ok)">' + esc(r) + '</b>'); });
      else $$('fieldset', el).forEach(function(f){ $$('input', f).forEach(function(r){ r.disabled = true; if (r.value === '0') r.parentNode.classList.add('good'); if (r.checked) { if (r.value === '0') ok++; else r.parentNode.classList.add('bad'); } }); });
      if (a.scr) { stopAudio(); $$('.au', el).forEach(function(x){ x.hidden = true; }); $('.aul', el).hidden = true; $('.post', el).innerHTML = '<details class="scr" style="margin-top:16px"><summary class="ui">Leer lo que se ha dicho y volver a escucharlo</summary><p><audio controls preload="none" src="audio/b1/' + a.id + '.mp3" style="max-width:100%"></audio></p>' + a.scr.map(function(t){ return '<p lang="eu">' + (t[0] === 'g' ? '♂ ' : '♀ ') + esc(t[1]) + '</p>'; }).join('') + '</details>'; }
      return { ok:ok, n:N };
    } };
  }

  /* ── escribir ── */
  var LOK = ['lehenik eta behin', 'alde batetik', 'bestetik', 'bestalde', 'gainera', 'horrez gain', 'hala ere', 'ordea', 'aldiz', 'beraz', 'horregatik', 'izan ere', 'adibidez', 'azkenik', 'laburbilduz', 'nire ustez', 'nire iritziz', 'baina', 'ondoren', 'azken finean'];
  var ZALANTZAK = [
    [/\bari (dut|duzu|du|dugu|duzue|dute)\b/i, '*ari* va con *naiz, zara, da…*, nunca con *dut*.'],
    [/\bbehar (naiz|zara|gara|zarete|dira)\b/i, '*behar* va con *dut, duzu…* en la lengua estándar: *joan behar dut*.'],
    [/\b(banuke|bazenuke|baluke|bagenuke|balitzateke|banintzateke)\b/i, '*ba-* y *-ke* no van juntos: *banu* en la condición, *nuke* en la consecuencia.'],
    [/\bgehiago (ona|on|handia|txikia|garestia|polita)\b/i, 'El «más» va pegado al adjetivo: *handiagoa*, *hobea*.'],
    [/\S*[^i\s] buruz\b/i, '*buruz* pide NORI: *lanari buruz*.'],
    [/\buste dut [^.!?]*\b(da|dira|dago|daude|naiz|gara|dut|du|dugu)[.,!?]/i, 'Detrás de *uste dut*, el verbo lleva *-ela*: *uste dut ona dela*.'],
    [/\b(atzo|iaz)\b[^.!?]*\b(naiz|zara|gara|dut|duzu|dugu|dute)[.,!?]/i, 'Con *atzo* o *iaz* el auxiliar va en pasado: *nintzen, nuen*.'],
    [/\b(garrantzitsua da|komeni da) [^.!?]*\b\w+(tu|du|si)[.!?]/i, 'Para valorar una acción usa *-t(z)ea*: *komeni da ikastea*.']
  ];
  /* rúbricas: criterio, puntos máximos */
  function rubrika(a){
    if (a.m === 'idatzi') return a.lv === 'B1' ? [['Egokitasuna: tono y formato', 3], ['Koherentzia: ideas en orden', 7.5], ['Kohesioa: bien unidas', 4.5], ['Aberastasuna: vocabulario variado', 6], ['Zuzentasuna: gramática y ortografía', 9]]
      : a.min < 60 ? [['Cumple lo que se pide y se entiende', 2.5], ['Vocabulario, ortografía y gramática', 2.5]] : [['Adecuación: puntos, tono y longitud', 3], ['Coherencia y cohesión', 4], ['Estructuras y léxico', 4], ['Corrección', 4]];
    return a.lv === 'B1' ? [['Egokitasuna: responde a la tarea', 3], ['Koherentzia eta kohesioa', 6], ['Jariotasuna: sin bloqueos largos', 7.5], ['Aberastasuna: vocabulario variado', 6], ['Zuzentasuna: gramática y pronunciación', 7.5]] : [['Cumples lo que pide la ficha', 3], ['Fluidez e interacción', 3.5], ['Vocabulario y corrección', 3.5]];
  }
  function rubHTML(a){ return '<div class="rub">' + rubrika(a).map(function(r, i){ return '<label for="rb' + a.id + i + '">' + esc(r[0]) + '</label><select id="rb' + a.id + i + '" data-m="' + r[1] + '"><option value="">…</option><option value="1">Muy bien</option><option value=".75">Bien</option><option value=".5">Justo</option><option value=".25">Flojo</option><option value="0">No</option></select>'; }).join('') + '</div>'; }
  function rubVal(el){ var s = $$('.rub select', el), t = 0, max = 0; if (!s.length || s.some(function(x){ return x.value === ''; })) return null; s.forEach(function(x){ t += x.value * x.dataset.m; max += +x.dataset.m; }); return { p:Math.round(t * 10) / 10, max:max }; }
  /* HABE B1, texto de 140 palabras: 127–139 −1 · 120–126 −2 · 113–119 −3 · 112 o menos, no apto */
  function zigorra(a, n){ if (a.lv !== 'B1' || a.min !== 140 || n >= 140) return 0; return n >= 127 ? 1 : n >= 120 ? 2 : n >= 113 ? 3 : -1; }
  function idatzi(a, el, exam){
    el.innerHTML = '<p class="lect" lang="eu">' + esc(a.gaia) + '</p><ul class="ui" lang="eu">' + a.puntuak.map(function(p){ return '<li>' + esc(p) + '</li>'; }).join('') + '</ul><textarea lang="eu" spellcheck="false" aria-label="Tu texto: ' + esc(a.izen) + '"></textarea><div class="row" style="justify-content:space-between"><span class="ui cnt" aria-live="off"></span><span class="small">Se guarda solo</span></div><div class="post"></div>';
    var ta = $('textarea', el), t; ta.value = exam ? '' : S.idz[a.id] || '';
    function cnt(){ var n = words(ta.value), z = zigorra(a, n); $('.cnt', el).textContent = n + ' palabras · mínimo ' + a.min + (n && n < a.min ? (z > 0 ? ' · ahora restaría ' + z : z < 0 ? ' · con 112 o menos, no apto' : '') : ''); }
    ta.addEventListener('input', function(){ cnt(); clearTimeout(t); t = setTimeout(function(){ S.idz[a.id] = ta.value; save(); }, 600); });
    cleanup.push(function(){ if (ta.value && ta.value !== S.idz[a.id]) { S.idz[a.id] = ta.value; save(); } }); cnt();
    return { a:a, text:function(){ return ta.value; }, review:function(){
      ta.readOnly = true; var v = ta.value, low = v.toLowerCase(), lk = LOK.filter(function(x){ return low.indexOf(x) >= 0; }), zs = ZALANTZAK.filter(function(z){ return z[0].test(v); });
      $('.post', el).innerHTML = '<div class="box"><h3>Revisión</h3><p class="ui"><b>' + words(v) + ' palabras</b>. Conectores: ' + (lk.length ? '<span lang="eu">' + lk.map(esc).join(', ') + '</span>.' : 'ninguno de los habituales. Añade al menos tres.') + '</p>'
        + (zs.length ? '<ul class="ui">' + zs.map(function(z){ return '<li>' + md(z[1]) + '</li>'; }).join('') + '</ul>' : '<p class="ui">No veo ninguno de los ocho errores que sé detectar solo. Eso no significa que no haya otros.</p>')
        + '<div class="row"><button type="button" class="btn cp">Copiar para que Claude lo corrija</button><span class="small cpl" aria-live="polite">Pégalo en tu proyecto Euskara Akademia y tendrás la corrección frase a frase.</span></div>'
        + (a.modelo ? '<details><summary class="ui">Ver un texto modelo</summary><p class="lect" lang="eu" style="margin-top:10px">' + esc(a.modelo) + '</p></details>' : '')
        + '<h3>Tu nota</h3><p class="small">Puntúate con los criterios oficiales, o pon la que te dé la corrección.</p>' + rubHTML(a) + '</div>';
      on('.cp', function(){ var m = 'Corrige este texto en euskera como examinador de ' + (a.lv === 'B1' ? 'B1 de HABE' : 'A2 de la EOI') + '. Señala cada error frase a frase con su explicación en castellano, y puntúa: ' + rubrika(a).map(function(r){ return r[0] + ' (máx. ' + r[1] + ')'; }).join('; ') + '.\n\nEnunciado: ' + a.gaia + '\n- ' + a.puntuak.join('\n- ') + '\nMínimo ' + a.min + ' palabras.\n\nMi texto:\n' + v; var lab = $('.cpl', el); (navigator.clipboard ? navigator.clipboard.writeText(m) : Promise.reject()).then(function(){ lab.textContent = 'Copiado.'; }, function(){ ta.focus(); ta.select(); lab.textContent = 'No he podido copiarlo; tu texto está seleccionado, cópialo a mano.'; }); }, el);
    }, value:function(){ var r = rubVal(el); if (!r) return null; var z = zigorra(a, words(ta.value)); if (z < 0 || (a.lv === 'A2' && !words(ta.value))) return { p:0, max:r.max, ez:1 }; return { p:Math.max(0, r.p - z), max:r.max }; } };
  }

  /* ── hablar ── */
  function hitz(a, el){
    var bik = a.m === 'bikote', talk = bik ? (a.lv === 'B1' ? 300 : 240) : a.hitz, prep = bik ? 30 : a.prest;
    el.innerHTML = '<div class="lect" lang="eu"><p>' + esc(bik ? a.zeregin : a.egoera) + '</p><ul>' + (bik ? a.aukerak : a.egitekoa).map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'
      + (a.esaldiak.length ? '<details><summary class="ui">Frases que te sirven</summary><ul class="ui" lang="eu">' + a.esaldiak.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>' : '')
      + (bik ? '<p class="small">En el examen es en pareja. Si estás sola, haz las dos voces: propón, pon una pega y llega a un acuerdo.</p>' : a.lv === 'B1' ? '<p class="small">Diez minutos para prepararlo con notas; luego, dos minutos como mínimo hablando.</p>' : '<p class="small">En la EOI tienes 2 o 3 minutos en total, contando la lectura de la ficha.</p>')
      + '<div class="row"><button type="button" class="btn pr">Preparar (' + mmss(prep) + ')</button><button type="button" class="btn pri gr">Hablar y grabarme</button><span class="clock" hidden></span></div><p class="small st" aria-live="polite">La grabación se queda en tu navegador y se borra al salir.</p><div class="post"></div>';
    var ck = $('.clock', el), st = $('.st', el), stop = null, rec = null, stream = null, bit = [], url = null, talking = false;
    function off(){ if (stream) stream.getTracks().forEach(function(t){ t.stop(); }); stream = null; }
    cleanup.push(function(){ if (rec && rec.state !== 'inactive') { rec.onstop = null; rec.stop(); } off(); if (url) URL.revokeObjectURL(url); });
    function fin(){ if (!talking) return; talking = false; if (stop) stop(); ck.hidden = true; $('.gr', el).textContent = 'Repetir'; $('.pr', el).disabled = false; if (rec && rec.state !== 'inactive') rec.stop(); after(); }
    function after(){ if ($('.rub', el)) return; $('.post', el).innerHTML = '<p class="au2"></p><div class="box"><h3>Preguntas del tribunal</h3><ul class="ui" lang="eu">' + a.jarraipena.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><h3>Tu nota</h3><p class="small">Escúchate antes de puntuar.</p>' + rubHTML(a) + '</div>'; el.dispatchEvent(new CustomEvent('hitzegina')); }
    $('.pr', el).addEventListener('click', function(){ if (stop) stop(); ck.hidden = false; st.textContent = 'Apunta ideas, no frases enteras.'; stop = clock(ck, prep, function(){ st.textContent = 'Se acabó la preparación. Ahora, a hablar.'; }); });
    $('.gr', el).addEventListener('click', function(){
      if (talking) { fin(); return; }
      var b = this; b.disabled = true;
      function go(s){ b.disabled = false; if (!el.isConnected) { if (s) s.getTracks().forEach(function(t){ t.stop(); }); return; } if (stop) stop(); talking = true; $('.pr', el).disabled = true; b.textContent = 'Terminar'; ck.hidden = false; stop = clock(ck, talk, fin);
        if (s) { stream = s; bit = []; rec = new MediaRecorder(s); rec.ondataavailable = function(e){ if (e.data.size) bit.push(e.data); }; rec.onstop = function(){ off(); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob(bit, { type:rec.mimeType })); var p = $('.au2', el); if (p) p.innerHTML = '<audio controls src="' + url + '" style="max-width:100%"></audio>'; }; rec.start(); st.textContent = 'Grabando.'; } else { rec = null; st.textContent = 'Sin micrófono: habla igual, el reloj corre.'; } }
      if (navigator.mediaDevices && window.MediaRecorder) navigator.mediaDevices.getUserMedia({ audio:true }).then(go, function(){ go(null); }); else go(null);
    });
    return { a:a, value:function(){ return rubVal(el); } };
  }

  function vAzterketa(){
    var T = [['Irakurmena', ['ulermen', 'hutsune', 'sinonimo', 'lotu', 'galderak']], ['Entzumena', ['entzun']], ['Idazmena', ['idatzi']], ['Mintzamena', ['mintza', 'bikote']]];
    view('<h1>Azterketa-ariketak</h1><p class="lede">Todos los tipos de ejercicio del A2 de la EOI y del B1 de HABE, por destreza.</p>' + T.map(function(t){ return '<section class="g"><h2>' + t[0] + '</h2><ul class="list">' + A.filter(function(a){ return !a.sim && t[1].indexOf(a.m) >= 0; }).map(function(a){ var r = S.a[a.id]; return '<li><a href="#ariketa-' + a.id + '"><b lang="eu">' + esc(a.izen) + '</b><span class="s' + (r ? ' ok' : '') + '">' + (r ? '✓ ' + r.p + ' % · ' : '') + a.lv + '</span><small>' + MOTAK[a.m][1] + '</small></a></li>'; }).join('') + '</ul></section>'; }).join(''));
  }
  function vAriketa(id){
    var a = AI[id];
    view('<p class="eyebrow">' + a.lv + ' · ' + MOTAK[a.m][0] + '</p><h1 lang="eu">' + esc(a.izen) + '</h1><div class="box" id="pz"></div><p class="fb" id="zfb" aria-live="polite" style="margin-top:18px"></p><div class="row" style="margin-top:10px"><button type="button" class="btn pri" id="ok"></button><a class="btn" id="go" href="#irakasle" hidden>Seguir con Irakasle</a></div>');
    var el = $('#pz'), ok = $('#ok'), fb = $('#zfb');
    function gorde(p){ var r = S.a[id] = S.a[id] || { n:0, p:0 }; r.n++; r.p = Math.max(r.p, p); r.t = gaur(); save(); ok.hidden = true; $('#go').hidden = false; $('#go').classList.add('pri'); }
    if (auto(a)) { var P = pieza(a, el); ok.textContent = 'Corregir'; ok.addEventListener('click', function(){ var r = P.check(), p = Math.round(100 * r.ok / r.n); gorde(p); fb.innerHTML = '<b class="' + (p >= 50 ? 'g' : 'b') + '">' + r.ok + ' de ' + r.n + '.</b> ' + (p >= 80 ? 'Muy bien.' : p >= 50 ? 'Aprobado. Busca en el texto dónde estaba cada respuesta que has fallado.' : 'Vuelve al texto y busca la frase que da cada respuesta.'); }); return; }
    var W = a.m === 'idatzi' ? idatzi(a, el) : hitz(a, el), st = 0;
    if (a.m !== 'idatzi') { ok.hidden = true; el.addEventListener('hitzegina', function(){ ok.hidden = false; st = 1; }); }
    ok.textContent = a.m === 'idatzi' ? 'He terminado, revisar' : 'Guardar mi nota'; st = a.m === 'idatzi' ? 0 : 1;
    ok.addEventListener('click', function(){
      if (!st) { if (words(W.text()) < 10) { fb.textContent = 'Escribe primero el texto.'; return; } W.review(); st = 1; ok.textContent = 'Guardar mi nota'; fb.textContent = ''; return; }
      var v = W.value(); if (!v) { fb.textContent = 'Puntúa todos los criterios.'; return; }
      gorde(Math.round(100 * v.p / v.max)); fb.innerHTML = v.ez ? '<b class="b">No apto por longitud.</b> Amplía cada punto del enunciado con un ejemplo.' : '<b class="' + (v.p >= v.max / 2 ? 'g' : 'b') + '">' + v.p + ' de ' + v.max + ' puntos.</b>';
    });
  }

  /* ── simulacros ── */
  var FORM = { A2:{ irk:['Irakurmena', 'Comprensión escrita', 40, 20], ent:['Entzumena', 'Comprensión oral', 20, 20], idz:['Idazmena', 'Expresión escrita', 55, 20], min:['Mintzamena', 'Expresión oral', 0, 20] }, B1:{ irk:['Irakurmena', 'Comprensión escrita', 35, 20], idz:['Idazmena', 'Expresión escrita', 60, 30], ent:['Entzumena', 'Comprensión oral', 25, 20], min:['Mintzamena', 'Expresión oral', 0, 30] } };
  function simPiezak(k, z){ var p = k.split('-'), M = { irk:['ulermen', 'hutsune', 'lotu', 'galderak', 'sinonimo'], ent:['entzun'], idz:['idatzi'], min:['mintza', 'bikote'] }; return A.filter(function(a){ return a.sim === +p[1] && a.lv === p[0] && M[z].indexOf(a.m) >= 0; }); }
  function epaia(k){
    var r = S.sim[k] || {}, lv = k.slice(0, 2), F = FORM[lv]; if (!simEginda(k)) return null;
    var tot = r.irk + r.ent + r.idz + r.min, bad = Object.keys(F).filter(function(z){ return r[z] < F[z][3] / 2; });
    if (lv === 'A2') return { tot:tot, max:80, ok:tot >= 52 && !bad.length, zer:bad.length ? 'Hay que llegar a 10 de 20 en cada parte; te falta en ' + bad.map(function(z){ return F[z][0]; }).join(' y ') + '.' : tot < 52 ? 'Cada parte pasa de 10, pero hacen falta 52 puntos en total.' : 'Llegas a 10 en cada parte y a los 52 puntos del total.' };
    /* HABE: con 14 en la escrita se pasa a la oral, y entonces hacen falta 17 */
    var k14 = r.idz >= 14 && r.idz < 15; if (k14 && r.min >= 17) bad = bad.filter(function(z){ return z !== 'idz'; }); else if (k14 && bad.indexOf('min') < 0) bad.push('min');
    return { tot:tot, max:100, ok:!bad.length, zer:bad.length ? 'Te falta en ' + bad.map(function(z){ return F[z][0]; }).join(' y ') + (k14 ? ' (con 14 en la escrita, la oral pide 17)' : '') + '.' : 'Pasas el mínimo de las cuatro partes.' };
  }
  function vSimulazioak(){
    view('<h1>Simulazioak</h1><p class="lede">Cuatro exámenes con textos que no salen en ninguna sesión. Haz el primero cuando Irakasle te lo pida: la primera vez es la que cuenta.</p>' + ['A2', 'B1'].map(function(lv){ return '<section class="g"><h2>' + (lv === 'A2' ? 'A2 · formato EOI' : 'B1 · formato HABE') + '</h2><p class="small">' + (lv === 'A2' ? 'Cuatro partes de 20 puntos. Se aprueba con 52 de 80 y 10 como mínimo en cada una.' : 'Lectura y escucha, 20 puntos cada una; escritura y oral, 30. Hay que aprobar las cuatro.') + '</p><ul class="list">' + [1, 2].map(function(n){ var k = lv + '-' + n, e = epaia(k), r = S.sim[k]; return '<li><a href="#simulazioa-' + k + '"><b>Simulazioa ' + k + '</b><span class="s' + (e && e.ok ? ' ok' : '') + '">' + (e ? (e.ok ? '✓ apto · ' : 'no apto · ') + e.tot + '/' + e.max : r ? 'a medias' : 'sin hacer') + '</span></a></li>'; }).join('') + '</ul></section>'; }).join(''));
  }
  function vSimulazioa(k){
    var F = FORM[k.slice(0, 2)], r = S.sim[k] || {}, e = epaia(k);
    view('<p class="eyebrow">' + (k[0] === 'A' ? 'Formato EOI' : 'Formato HABE') + '</p><h1>Simulazioa ' + k + '</h1><p class="lede">Haz cada parte de un tirón, sin ayuda. Si sales a mitad, la parte empieza de cero.</p>'
      + (e ? '<div class="box"><h2>' + (e.ok ? 'Gai' : 'Oraindik ez') + ' · ' + e.tot + ' de ' + e.max + '</h2><p class="ui">' + esc(e.zer) + ' La nota de escribir y hablar es la que te has puesto tú.</p><div class="row"><a class="btn pri" href="#irakasle">Seguir con Irakasle</a></div></div>' : '')
      + '<ol class="steps">' + Object.keys(F).map(function(z, i){ var f = F[z], d = r[z] != null; return '<li class="' + (d ? 'ok' : '') + '"><span class="n">' + (d ? '✓' : i + 1) + '</span><span><b lang="eu">' + f[0] + '</b><span class="d">' + f[1] + (f[2] ? ' · ' + f[2] + ' min' : ' · 15 a 25 min') + ' · ' + (d ? r[z] + ' de ' : 'máx. ') + f[3] + ' puntos</span></span><a class="btn' + (d ? '' : ' pri') + '" href="#zatia-' + k + '-' + z + '" aria-label="' + (d ? 'Repetir ' : 'Empezar ') + f[0] + '">' + (d ? 'Repetir' : 'Empezar') + '</a></li>'; }).join('') + '</ol>');
  }
  function vZatia(k, z){
    var lv = k.slice(0, 2), f = FORM[lv][z], ps = simPiezak(k, z), auk = ps[0].auk, done = false;
    view('<div class="row sticky"><b class="ui">' + f[0] + ' · ' + k + '</b><span class="clock"></span></div>' + (auk ? '<p class="lede">Elige uno de los dos temas.</p><div class="row" style="margin-top:14px">' + ps.map(function(a, i){ return '<button type="button" class="btn auk" data-i="' + i + '">' + esc(a.izen) + '</button>'; }).join('') + '</div>' : '') + '<div id="zs">' + (auk ? '' : ps.map(function(a, i){ return '<div class="box"><h2 lang="eu">' + esc(a.izen) + '</h2><div id="z' + i + '" class="zz"></div></div>'; }).join('')) + '</div><p class="fb" id="zfb" aria-live="polite" style="margin-top:18px"></p><div class="row" style="margin-top:10px"><button type="button" class="btn pri" id="ok">Entregar</button><a class="btn" id="go" href="#simulazioa-' + k + '" hidden>Volver al simulacro</a></div>');
    var objs = [], ok = $('#ok'), fb = $('#zfb'), ck = $('.clock'), st = 0, stop = null;
    function mk(a, el){ return auto(a) ? pieza(a, el, 1) : a.m === 'idatzi' ? idatzi(a, el, 1) : hitz(a, el); }
    if (auk) { ok.hidden = true; on('.auk', function(){ var a = ps[+this.dataset.i]; $$('.auk').forEach(function(b){ b.disabled = true; }); $('#zs').innerHTML = '<div class="box"><h2 lang="eu">' + esc(a.izen) + '</h2><div id="z0"></div></div>'; objs = [mk(a, $('#z0'))]; ok.hidden = false; }); }
    else objs = ps.map(function(a, i){ return mk(a, $('#z' + i)); });
    if (f[2]) stop = clock(ck, f[2] * 60, function(){ fb.textContent = 'Denbora amaitu da.'; if (!st) submit(true); }); else ok.textContent = 'Guardar mi nota';
    function gorde(p){ var r = S.sim[k] = S.sim[k] || {}; r[z] = Math.round(p * 10) / 10; r.t = gaur(); save(); done = true; if (stop) stop(); ok.hidden = true; $('#go').hidden = false; $('#go').classList.add('pri'); fb.innerHTML = '<b class="' + (r[z] >= f[3] / 2 ? 'g' : 'b') + '">' + r[z] + ' de ' + f[3] + ' puntos.</b>'; }
    function submit(auto_){
      if (done) return;
      if (z === 'irk' || z === 'ent') {
        var got = 0, max = 0; objs.forEach(function(o){ var r = o.check(), w = lv === 'B1' ? o.a.pt || 1 : 1; got += r.ok * w; max += r.n * w; });
        gorde(f[3] * got / max); return;
      }
      if (z === 'idz' && !st) { if (!objs.length) { fb.textContent = 'Se acabó el tiempo sin elegir tema. Sal y vuelve a empezar.'; return; } st = 1; if (stop) stop(); objs.forEach(function(o){ o.review(); }); ok.textContent = 'Guardar mi nota'; if (!auto_) fb.textContent = 'Puntúate con los criterios y guarda.'; return; }
      var vs = objs.map(function(o){ return o.value(); });
      if (vs.some(function(v){ return !v; })) { fb.textContent = z === 'min' ? 'Haz las dos partes y puntúa todos los criterios.' : 'Puntúa todos los criterios.'; return; }
      var p = 0, m = 0; vs.forEach(function(v){ p += v.p; m += v.max; }); gorde(f[3] * p / m);
    }
    ok.addEventListener('click', function(){ submit(false); });
  }

  /* ── plan ── */
  function vPlana(){
    var p = plana(), f2 = falta('A2'), f1 = falta('B1'), t = gaur(), d2 = days(t, p.A2), fin2 = plus(Math.ceil(f2 * 7 / p.n)), fin1 = plus(Math.ceil((f2 + f1) * 7 / p.n)), eg = Object.keys(S.egun).length;
    var min = d2 > 0 ? Math.ceil(f2 * 7 / d2) : 0;
    view('<h1>Plana</h1><p class="lede">' + (f2 ? 'A ' + p.n + ' sesiones por semana acabas el A2 el ' + data(fin2) + (fin2 <= p.A2 ? ', ' + days(fin2, p.A2) + ' días antes del escrito.' : '. No llegas al ' + data(p.A2) + ': necesitas ' + (min > 7 ? 'más de una sesión al día.' : min + ' por semana.')) : 'El A2 está preparado.') + (f1 ? ' Si sigues al mismo ritmo, terminas el B1 el ' + data(fin1) + '.' : '') + '</p>'
      + '<div class="box"><div class="row ui"><label>Sesiones por semana <select id="pn">' + [2, 3, 4, 5, 6, 7].map(function(n){ return '<option' + (n === p.n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label><label>Escrito del A2 <input type="date" id="p2" value="' + p.A2 + '"></label><label>Examen del B1 <input type="date" id="p1" value="' + p.B1 + '"></label></div><p class="small">Cada sesión son unos 60 a 90 minutos; los simulacros, unas dos horas. Has estudiado ' + eg + (eg === 1 ? ' día' : ' días') + '.</p></div>'
      + '<section class="g"><h2>Fechas</h2><ul class="miles">'
      + '<li><span class="when">25 ene – 4 feb 2027</span><span>Matrícula libre de la EOI para el A2, en <a href="https://ikasgunea.euskadi.eus/es">Ikasgunea</a>. El pago (36,18 €), hasta el 5 de febrero.</span></li>'
      + '<li><span class="when">19 feb y 2 mar 2027</span><span>Listas de admitidos, provisional y definitiva.</span></li>'
      + '<li><span class="when">19 may 2027</span><span>Escrito del A2 de euskera. La hora y el día del oral los da tu escuela. <a href="https://www.euskadi.eus/ensenanzas-de-idiomas-matricula-libre/web01-a3hheoi/es/">Página oficial</a></span></li>'
      + '<li><span class="when">Sin publicar</span><span>B1 de HABE en 2027. En 2026 la matrícula abierta fue del 9 al 14 de abril y del 7 al 13 de septiembre, con escritos en mayo y octubre. <a href="https://www.habe.euskadi.eus/convocatoria-abierta/webhabe00-edukiak/es/">Mirar en HABE</a></span></li></ul><p class="small" style="margin-top:10px">Consultado el 28 de diciembre de 2026.</p></section>'
      + '<section class="g"><h2>Las ' + SAIOAK.length + ' sesiones</h2><ol class="list">' + SAIOAK.map(function(s, i){ return '<li><a href="#saioa-' + (i + 1) + '"><b>' + (i + 1) + '. <span lang="eu">' + esc(saioIzena(s)) + '</span></b><span class="s' + (saioEginda(i) ? ' ok' : '') + '">' + (saioEginda(i) ? '✓ ' : '') + s.meta + '</span></a></li>'; }).join('') + '</ol></section>');
    $('#pn').addEventListener('change', function(){ S.plan.n = +this.value; save(); vPlana(); });
    $('#p2').addEventListener('change', function(){ S.plan.A2 = this.value; save(); vPlana(); });
    $('#p1').addEventListener('change', function(){ S.plan.B1 = this.value; save(); });
  }

  /* ── rutas ── */
  var TAB = { ikasgaiak:'ikasgaiak', ikasgaia:'ikasgaiak', taula:'ikasgaiak', froga:'ikasgaiak', azterketa:'azterketa', ariketa:'azterketa', simulazioak:'simulazioak', simulazioa:'simulazioak', zatia:'simulazioak', plana:'plana' };
  function parse(h){
    var m;
    if ({ irakasle:1, ikasgaiak:1, azterketa:1, simulazioak:1, plana:1, errepasoa:1, 'maila-proba':1 }[h]) return [h];
    if ((m = /^saioa-(\d+)$/.exec(h)) && SAIOAK[m[1] - 1]) return ['saioa', m[1] - 1];
    if ((m = /^(ikasgaia|taula|froga)-(g\d\d)$/.exec(h)) && LI[m[2]] && (m[1] !== 'taula' || LI[m[2]].t.some(function(t){ return t.bete; }))) return [m[1], m[2]];
    if ((m = /^ariketa-(.+)$/.exec(h)) && AI[m[1]] && !AI[m[1]].sim) return ['ariketa', m[1]];
    if ((m = /^errepasoa-(\d+)$/.exec(h)) && SAIOAK[m[1]] && SAIOAK[m[1]].err) return ['errepasoa', +m[1]];
    if ((m = /^simulazioa-((?:A2|B1)-[12])$/.exec(h))) return ['simulazioa', m[1]];
    if ((m = /^zatia-((?:A2|B1)-[12])-(irk|ent|idz|min)$/.exec(h))) return ['zatia', m[1], m[2]];
    return null;
  }
  window.ARMAIRUA_HASH_OK = function(h){ return !!parse(h); };
  function route(){
    var r = parse((location.hash || '').slice(1)) || ['irakasle'], v = r[0], tab = TAB[v] || 'irakasle';
    [].forEach.call(document.querySelectorAll('.tabs a'), function(a){ if (a.getAttribute('href') === '#' + tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var unekoa = document.querySelector('.tabs a[aria-current]');
    if (unekoa){ var lerroa = unekoa.closest('.tabs'); lerroa.scrollLeft += unekoa.getBoundingClientRect().left - lerroa.getBoundingClientRect().left - (lerroa.clientWidth - unekoa.offsetWidth) / 2; }
    ({ irakasle:function(){ vIrakasle(); }, saioa:vIrakasle, ikasgaiak:vIkasgaiak, ikasgaia:vIkasgaia, taula:vTaula, froga:vFroga, errepasoa:vErrepasoa, 'maila-proba':vMaila, azterketa:vAzterketa, ariketa:vAriketa, simulazioak:vSimulazioak, simulazioa:vSimulazioa, zatia:vZatia, plana:vPlana })[v](r[1], r[2]);
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', function(){ cleanup.forEach(function(f){ f(); }); });
  window.B1_AKADEMIA = { saioak:SAIOAK, epaia:epaia, unekoa:unekoa, itemOf:itemOf };
  route();
})();
