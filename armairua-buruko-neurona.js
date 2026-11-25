/* ══ Armairua · Buruko neurona — interfaz del motor de creación ═════════════
   Contextos (escena, personajes, tiempo, rasgo, tono, niveles) → red asociativa
   editable → puzzle (el usuario elige y ordena las piezas) → análisis de la
   redacción (casos, declinaciones, concordancia) → Libreta (PDF) y JSON.
   Todo lo creado se guarda en localStorage «euskara-buruko-neurona», que viaja
   con el perfil (armairua-cloud.js). La lógica sin DOM está en
   armairua-buruko-neurona-motorra.js.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var KEY = 'euskara-buruko-neurona';
  var K = window.BURUKO_NEURONA, M = null, KASUAK = null, ST = null, A = null, sel = null;
  var $ = function(s, r){ return (r || document).querySelector(s); };
  var $$ = function(s, r){ return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); };
  var fmt = function(n){ return (Math.round(n * 100) / 100).toFixed(2).replace('.', ','); };
  var uid = function(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };

  /* ── estado guardado ── */
  function load(){ try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.tt) return s; } catch (e) {} return { v:1, aktiboa:null, tt:{} }; }
  var saveT = 0;
  function save(){ clearTimeout(saveT); saveT = setTimeout(function(){ try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} }, 250); }
  function berria(izena, base){
    var c = Object.assign({ eszena:'denda', prot:'p:Ane', beste:'', rola:'', denbora:'atzo', unea:'goiz', ezaugarria:'urduri', tonua:'adeitsua', mailak:[], atalasea:.3, pisuak:{}, loturak:[], gehitu:[], isildu:[], esaldiak:[] }, base || {});
    c.id = uid(); c.izena = izena; c.t = Date.now(); c.sortua = Date.now(); c.aukeratua = 0;   // sortua fija el orden de las pestañas (t cambia con cada edición)
    if (!c.esaldiak.length) c.esaldiak = [{ id:uid(), hizlaria:'', piezak:[] }];
    return c;
  }
  function ctx(){ return ST.tt[ST.aktiboa]; }
  function touch(){ ctx().t = Date.now(); save(); }

  /* ── arranque: datos del Hiztegia y del mural ── */
  function boot(){
    var root = $('#bn-app');
    Promise.all([
      fetch('bakarka-hiztegia.json').then(function(r){ if (!r.ok) throw new Error('bakarka-hiztegia.json'); return r.json(); }),
      fetch('kasuen-zuhaitza.html').then(function(r){ return r.ok ? r.text() : ''; }).catch(function(){ return ''; })
    ]).then(function(res){
      var hz = res[0];
      try { var m = res[1].match(/<script type="application\/json" id="kasuak-data">([\s\S]*?)<\/script>/); KASUAK = m ? JSON.parse(m[1]) : null; } catch (e) { KASUAK = null; }
      var a1 = (window.A1_DATA && A1_DATA.w || []).map(function(w){ return w.eu; });
      var a2 = []; ((window.A2_OSTALARITZA && A2_OSTALARITZA.units) || []).forEach(function(u){ (u.hz || []).forEach(function(g){ (g[2] || []).forEach(function(w){ a2.push(w[0]); }); }); });
      M = BN_MOTORRA.sortu({ hz:hz, kasuak:KASUAK, katalogoa:K, a1:a1, a2:a2 });
      window.BN = { M:M, ctx:function(){ return ctx(); }, egoera:function(){ return ST; }, render:renderAll, egitura:function(c){ return egitura(c || ctx()); } };
      ST = load();
      if (!ST.aktiboa || !ST.tt[ST.aktiboa]){ var c = berria('Lehen testuingurua'); ST.tt[c.id] = c; ST.aktiboa = c.id; save(); }
      root.removeAttribute('aria-busy'); $('#bn-loading').hidden = true; $('#bn-main').hidden = false;
      wire(); setupLibreta(); renderAll();
    }).catch(function(e){
      $('#bn-loading').innerHTML = '<p class="bn-err">No se han podido cargar los datos (' + esc(e.message) + '). Abre la página con conexión una vez para que quede guardada sin conexión.</p>';
    });
  }

  /* ── etiquetas ── */
  function izenaDe(id){ if (!id) return '—'; if (/^l:/.test(id)) return String(id).slice(2); var e = M.sarrera(id); return e ? e.eu : String(id); }
  function hizlariak(c){ var out = [{ id:'', eu:'Narrazioa' }]; [c.prot, c.beste].forEach(function(x){ if (x) out.push({ id:x, eu:izenaDe(x) }); }); var sc = M.eszena(c.eszena); var r = c.rola || sc.rolak[0]; if (r) out.push({ id:'l:' + r, eu:r }); return out; }

  /* ═════════ render ═════════ */
  function renderAll(){ A = M.aktibatu(ctx()); renderTabs(); renderEditor(); renderNet(); renderPuzzle(); renderAnalisia(); }
  var NOBIDEA = false;
  function refresh(o){ A = M.aktibatu(ctx()); NOBIDEA = !!(o && o.bidea === false); renderNet(); NOBIDEA = false; renderPuzzle(); renderAnalisia(); }
  function resetNet(){ FOC = null; LOTU = null; HAUT = null; IKUSI = 24; }

  function renderTabs(){
    var ids = Object.keys(ST.tt).sort(function(a, b){ return (ST.tt[a].sortua || ST.tt[a].t) - (ST.tt[b].sortua || ST.tt[b].t); });
    $('#bn-tabs').innerHTML = ids.map(function(id){ var c = ST.tt[id], sc = M.eszena(c.eszena), n = c.esaldiak.reduce(function(s, e){ return s + (e.piezak.length ? 1 : 0); }, 0);
      return '<button type="button" class="bn-tab" role="tab" data-tt="' + id + '" aria-selected="' + (id === ST.aktiboa) + '"><span>' + sc.ic + '</span><b>' + esc(c.izena) + '</b><small>' + n + ' esaldi</small></button>'; }).join('');
    $('#bn-izena').value = ctx().izena;
  }

  function chips(group, opts, cur, multi){
    return opts.map(function(o){ var on = multi ? cur.indexOf(o.v) >= 0 : String(cur) === String(o.v);
      return '<button type="button" class="chip" data-g="' + group + '" data-v="' + esc(o.v) + '" aria-pressed="' + on + '"' + (o.t ? ' title="' + esc(o.t) + '"' : '') + '>' + (o.ic ? '<span aria-hidden="true">' + o.ic + '</span> ' : '') + esc(o.l) + '</button>'; }).join('');
  }
  function renderEditor(){
    var c = ctx(), sc = M.eszena(c.eszena);
    var prot = K.izenak.map(function(x){ return { v:'p:' + x.id, l:x.id, t:x.es }; }).concat(K.familia.map(function(w){ var e = M.lemma(w, 'iz'); return { v:e.id, l:w, t:e.es }; }));
    var beste = [{ v:'', l:'—' }].concat(K.familia.map(function(w){ var e = M.lemma(w, 'iz'); return { v:e.id, l:w, t:e.es }; }));
    var rolak = [{ v:'', l:'auto' }].concat(sc.rolak.map(function(w){ return { v:w, l:w, t:(M.lemma(w, 'iz') || {}).es }; }));
    var grp = function(id, eu, es, html){ return '<div class="grp" role="group" aria-label="' + esc(eu) + '"><div class="gl">' + esc(eu) + ' <span>· ' + esc(es) + '</span></div><div class="chips">' + html + '</div></div>'; };
    $('#bn-editor').innerHTML =
      grp('eszena', 'Eszena', 'escenario', chips('eszena', K.eszenak.map(function(s){ return { v:s.id, l:s.eu, ic:s.ic, t:s.es + (s.iturria ? ' · ' + s.iturria : '') }; }), c.eszena)) +
      grp('prot', 'Protagonista', 'quién', chips('prot', prot, c.prot)) +
      grp('beste', 'Beste pertsonaia', 'familia o amistad', chips('beste', beste, c.beste)) +
      (sc.rolak.length ? grp('rola', 'Papera', 'quién atiende en la escena', chips('rola', rolak, c.rola)) : '') +
      grp('denbora', 'Denbora', 'cuándo y tiempo del verbo', chips('denbora', K.denbora.map(function(d){ return { v:d.id, l:d.id, t:d.es }; }), c.denbora)) +
      grp('unea', 'Eguneko unea', 'momento del día', chips('unea', [{ v:'', l:'—' }].concat(K.unea.map(function(u){ return { v:u.id, l:u.eu, t:u.es }; })), c.unea)) +
      grp('ezaugarria', 'Ezaugarria', 'rasgo (izan · egon · ukan)', chips('ezaugarria', [{ v:'', l:'—' }].concat(K.ezaugarriak.map(function(z){ return { v:z.id, l:z.eu || z.id, t:z.es + ' · ' + z.aditza }; })), c.ezaugarria)) +
      grp('tonua', 'Tonua', 'tono', chips('tonua', K.tonuak.map(function(t){ return { v:t.id, l:t.id, t:t.es }; }), c.tonua)) +
      grp('mailak', 'Mailak', 'niveles (vacío = todos)', chips('mailak', K.mailak.map(function(m){ return { v:m.id, l:m.id, t:m.es }; }), c.mailak, true)) +
      '<div class="thr"><label for="bn-thr">Umbral</label><input type="range" id="bn-thr" min="0" max="0.9" step="0.05" value="' + c.atalasea + '"><output id="bn-thr-o">' + fmt(c.atalasea) + '</output></div>';
  }

  /* ── red ──
     Cuatro columnas unidas de punta a punta: contexto → nódulos → palabras → casos (en tres capas).
     · Foco: al tocar un nodo se enciende su camino en las dos direcciones (FOC) y la franja «Bidea»
       explica ese camino y deja actuar sobre él (formas al puzzle, peso del nódulo, conexiones).
     · Lotu: conexiones hechas a mano en este contexto (ctx.loturak), con el botón «Lotu» (toque a
       toque) o arrastrando con el ratón de un nodo a otro. El motor las usa al activar la red. */
  var EDGES = [], NETM = null, FOC = null, LOTU = null, HAUT = null, IKUSI = 24, ITZALIAK = false, HOV = null;
  var SRC_LBL = { eszena:'Eszena', prot:'Protagonista', beste:'Beste pertsonaia', rola:'Papera', denbora:'Denbora', unea:'Unea', ezaugarria:'Ezaugarria', tonua:'Tonua' };
  var DEF_W = { '01':.6, '02':.8, '12':1 };
  var GT = {}, GKIDS = {};
  function geruzak(){ if (!Object.keys(GT).length) M.GERUZAK.forEach(function(t){ GT[t.id] = t; if (t.p) (GKIDS[t.p] = GKIDS[t.p] || []).push(t.id); }); return M.GERUZAK; }
  function sustraia(k){ var t = GT[k]; while (t && t.p) t = GT[t.p]; return t ? t.id : k; }
  function usedMap(){ var m = {}; ctx().esaldiak.forEach(function(s){ s.piezak.forEach(function(p){ if (p.w == null || p.w === 'aux') return; var k = M.kasuGakoa(p); (m[p.w] = m[p.w] || {})[k || '_'] = 1; }); }); return m; }
  function iturriak(c){
    var sc = M.eszena(c.eszena);
    return [['eszena', sc.ic + ' ' + sc.eu], ['prot', izenaDe(c.prot)], ['beste', c.beste ? izenaDe(c.beste) : ''], ['rola', c.rola || ''], ['denbora', c.denbora], ['unea', c.unea ? (K.unea.find(function(u){ return u.id === c.unea; }) || {}).eu : ''], ['ezaugarria', c.ezaugarria ? ((K.ezaugarriak.find(function(z){ return z.id === c.ezaugarria; }) || {}).eu || c.ezaugarria) : ''], ['tonua', c.tonua]]
      .filter(function(x){ return x[1]; });
  }
  function etiketa(id, c){
    if (/^x:/.test(id)){ var s = iturriak(c || ctx()).find(function(x){ return 'x:' + x[0] === id; }); return s ? s[1] : SRC_LBL[id.slice(2)] || id; }
    if (/^w:/.test(id)){ var e = M.byId[+id.slice(2)]; return e ? e.eu : id; }
    if (/^c:/.test(id)) return M.CASE_LBL[id.slice(2)] || id;
    var n = M.NODES[id]; return n ? n.es : id;
  }
  function etiketaMota(id){ return /^x:/.test(id) ? (SRC_LBL[id.slice(2)] || 'contexto') : /^w:/.test(id) ? 'palabra' : /^c:/.test(id) ? 'caso' : 'nódulo'; }

  /* ── conexiones: qué parejas se pueden unir y en qué estado están ── */
  function mota(id){ return /^x:/.test(id) ? 0 : /^w:/.test(id) ? 2 : /^c:/.test(id) ? 3 : 1; }
  function lotuGakoa(a, b){
    var ma = mota(a), mb = mota(b);
    if (ma > mb){ var t = a; a = b; b = t; t = ma; ma = mb; mb = t; }
    if (mb === 3) return { err:'Los casos salen de las formas de cada palabra: no se unen a mano.' };
    if (ma === mb) return { err:ma === 1 ? 'Dos nódulos no se unen entre sí: une cada uno a sus palabras o al contexto.' : ma === 2 ? 'Dos palabras no se unen directamente: únelas al mismo nódulo.' : 'Dos datos del contexto no se unen entre sí.' };
    return { a:a, b:b, mota:'' + ma + mb };
  }
  function autoW(a, b){
    if (/^x:/.test(a) && M.NODES[b]) return A.auto[a + '>' + b] != null ? A.auto[a + '>' + b] : null;
    var m = /^w:(\d+)$/.exec(b), e = m ? M.byId[+m[1]] : null;
    if (e && M.NODES[a]) return M.PAR[e._i].indexOf(a) >= 0 ? 1 : null;
    return null;
  }
  function bikotea(a, b){
    var l = (ctx().loturak || []).find(function(x){ return x.a === a && x.b === b; }), auto = autoW(a, b);
    var st = l ? (auto != null ? (+l.w ? 'ald' : 'moztua') : 'berria') : (auto != null ? 'auto' : 'ez');
    return { a:a, b:b, l:l, auto:auto, w:l ? +l.w : auto, st:st, key:a + '>' + b };
  }
  function setLotura(a, b, w){ var c = ctx(); c.loturak = c.loturak || []; var l = c.loturak.find(function(x){ return x.a === a && x.b === b; }); if (l) l.w = w; else c.loturak.push({ a:a, b:b, w:w, t:Date.now() }); }
  function kenduLotura(a, b){ var c = ctx(); c.loturak = (c.loturak || []).filter(function(x){ return !(x.a === a && x.b === b); }); }
  function lotu(a, b, opts){
    var g = lotuGakoa(a, b); if (g.err){ toast(g.err); return false; }
    var p = bikotea(g.a, g.b);
    if (p.st === 'ez'){ setLotura(g.a, g.b, DEF_W[g.mota]); toast('Unidos: ' + etiketa(g.a) + ' → ' + etiketa(g.b) + '.'); }
    else if (p.st === 'moztua'){ kenduLotura(g.a, g.b); toast('Conexión recuperada: ' + etiketa(g.a) + ' → ' + etiketa(g.b) + '.'); }
    else toast('Ya están unidos: ajusta el peso en «Bidea».');
    HAUT = p.key;
    if (opts && opts.foku) FOC = opts.foku;
    touch(); refresh();
    return true;
  }

  function renderNet(){
    var c = ctx(), used = usedMap(), lot = c.loturak || [];
    geruzak(); EDGES = [];
    var src = iturriak(c), srcOn = {};
    src.forEach(function(x){ srcOn['x:' + x[0]] = 1; });
    var lotN = {}; lot.forEach(function(l){ if (M.NODES[l.a]) lotN[l.a] = 1; if (M.NODES[l.b]) lotN[l.b] = 1; });
    var ord = { e:0, f:1, t:2, n:3, k:4 };
    var nodes = Object.keys(M.NODES).filter(function(k){ return (A.a1[k] || 0) > .02 || c.pisuak[k] != null || lotN[k]; }).map(function(k){ return M.NODES[k]; })
      .sort(function(a, b){ return (ord[a.mota] - ord[b.mota]) || ((A.a1[b.id] || 0) - (A.a1[a.id] || 0)); });
    var nodeOn = {}; nodes.forEach(function(n){ nodeOn[n.id] = 1; });
    var off = Object.keys(M.NODES).filter(function(k){ return !nodeOn[k]; }).map(function(k){ return M.NODES[k]; })
      .sort(function(a, b){ return (ord[a.mota] - ord[b.mota]) || String(a.es).localeCompare(String(b.es)); });

    var col0 = '<p class="lh"><span>0 · Testuingurua</span></p>' + src.map(function(x){ return '<button type="button" class="src" data-id="x:' + x[0] + '"><small>' + SRC_LBL[x[0]] + '</small>' + esc(x[1]) + '</button>'; }).join('');
    function nodeBtn(n){ var ov = c.pisuak[n.id] != null, a = A.a1[n.id] || 0;
      return '<button type="button" class="node' + (n.berria ? ' nueva' : '') + (ov ? ' ov' : '') + (lotN[n.id] ? ' esk' : '') + '" data-id="' + n.id + '" data-node="' + n.id + '" title="activación ' + fmt(a) + (ov ? ' · peso editado' : '') + '"><span class="k">' + esc(n.kick) + (ov ? ' · ✎' : '') + (lotN[n.id] ? ' · 🔗' : '') + '</span><span class="t">' + esc(n.es) + '</span><i class="m" style="--a:' + a.toFixed(3) + '"></i></button>'; }
    var col1 = '<p class="lh"><span>1 · Nodoak</span><span>' + nodes.length + ' piztuta</span></p>' + nodes.map(nodeBtn).join('')
      + '<button type="button" class="more" id="bn-offt" aria-expanded="' + ITZALIAK + '">' + (ITZALIAK ? '− Ocultar los apagados' : '＋ Ver los ' + off.length + ' nódulos apagados') + '</button>'
      + '<div class="offl"' + (ITZALIAK ? '' : ' hidden') + '>' + off.map(function(n){ return '<button type="button" class="node off" data-id="' + n.id + '" data-node="' + n.id + '" title="Apagado en este contexto: dale peso o únelo a mano"><span class="k">' + esc(n.kick) + '</span><span class="t">' + esc(n.es) + '</span></button>'; }).join('') + '</div>';
    lot.forEach(function(l){ if (/^x:/.test(l.a) && M.NODES[l.b] && !nodeOn[l.b]) nodeOn[l.b] = 1; });

    /* palabras: las que están en el puzzle, añadidas o unidas a mano, y las más activas */
    var all = [], N = M.E.length;
    for (var i = 0; i < N; i++) if (A.a2[i] > .001) all.push(i);
    all.sort(function(a, b){ return A.a2[b] - A.a2[a]; });
    var activas = all.filter(function(i){ return A.a2[i] >= A.th; }).length;
    var must = {};
    (c.gehitu || []).forEach(function(id){ var e = M.byId[id]; if (e) must[e._i] = 1; });
    Object.keys(used).forEach(function(id){ var e = M.byId[id]; if (e) must[e._i] = 1; });
    lot.forEach(function(l){ var m = /^w:(\d+)$/.exec(l.b), e = m ? M.byId[+m[1]] : null; if (e && (c.isildu || []).indexOf(e.id) < 0) must[e._i] = 1; });
    var shown = Object.keys(must).map(Number), extra = 0;
    all.forEach(function(i){ if (!must[i] && A.a2[i] >= A.th){ if (extra < IKUSI) shown.push(i); extra++; } });
    shown.sort(function(a, b){ return A.a2[b] - A.a2[a]; });
    var col2 = '<p class="lh"><span>2 · Hitzak</span><span>' + activas + ' activas</span></p>'
      + '<form class="addw" id="bn-addw"><input id="bn-addw-i" list="bn-hitzak" placeholder="＋ añadir palabra" aria-label="Añadir una palabra del Hiztegia a este contexto" autocomplete="off"></form>'
      + shown.map(function(i){ var e = M.E[i], u = used[e.id], dots = u ? Object.keys(u).filter(function(k){ return k !== '_'; }).map(function(k){ return '<i class="dot k-' + k + '"></i>'; }).join('') : '';
        var add = (c.gehitu || []).indexOf(e.id) >= 0, homo = M.homografoa(e), lk = A.lotuta[i];
        var tag = e.cat === 'ad' ? (e.aux || []).map(function(a){ return M.FR_LBL[a]; }).pop() : e.cat === 'iz' && e.biz ? 'bizidun' : '';
        return '<div class="word' + (A.a2[i] < A.th && !add ? ' off' : '') + (lk ? ' esk' : '') + '" data-id="w:' + e.id + '"><button type="button" class="wb" data-w="' + e.id + '" title="' + esc(e.eu + ' (' + M.kategoria(e) + ', nº ' + e.id + ') · ' + e.es) + ' · activación ' + fmt(A.a2[i]) + '"><b>' + esc(e.eu) + '</b><span class="es">' + esc(String(e.es).split(/[;,(]/)[0]) + '</span>'
          + (homo ? '<span class="tag kat" title="Homógrafo: hay otra palabra que se escribe igual">' + esc(M.kategoria(e)) + '</span>' : '') + (tag ? '<span class="tag kat' + (e.biz ? ' biz' : '') + '">' + esc(tag) + '</span>' : '') + (add ? '<span class="tag">añadida</span>' : '') + (lk ? '<span class="tag esk" title="Unida a mano en este contexto">🔗</span>' : '') + (dots ? '<span class="dots">' + dots + '</span>' : '')
          + '</button><button type="button" class="mute" data-mute="' + e.id + '" title="Quitar de este contexto" aria-label="Quitar ' + esc(e.eu) + ' de este contexto">✕</button><i class="m" style="--a:' + A.a2[i].toFixed(3) + '"></i></div>'; }).join('')
      + (extra > IKUSI ? '<button type="button" class="more" id="bn-more">＋ Ver ' + Math.min(24, extra - IKUSI) + ' más (' + (extra - IKUSI) + ' sin mostrar)</button>' : '')
      + ((c.isildu || []).length ? '<button type="button" class="more" id="bn-unmute">' + c.isildu.length + ' quitadas · devolverlas</button>' : '');

    /* el modelo de lo que se ve, para el foco y las aristas */
    NETM = { words:[], byW:{}, cin:{}, cout:{} };
    nodes.forEach(function(n){ (A.contrib[n.id] || []).forEach(function(x){ var s = 'x:' + x.src; if (!srcOn[s]) return; (NETM.cin[n.id] = NETM.cin[n.id] || []).push(s); (NETM.cout[s] = NETM.cout[s] || []).push(n.id); EDGES.push({ a:s, b:n.id, w:Math.min(1, x.w), t:'cn', esk:x.eskuz }); }); });
    var pot = {}, usedT = {};
    shown.forEach(function(i){
      var e = M.E[i], key = 'w:' + e.id, km = M.kasuMapa(e), isOff = A.a2[i] < A.th && (c.gehitu || []).indexOf(e.id) < 0;
      var par = A.gurasoak(i).filter(function(g){ return !g.moztua && nodeOn[g.n]; });
      var xs = lot.filter(function(l){ return l.b === key && /^x:/.test(l.a) && +l.w > 0 && srcOn[l.a]; });
      var w = { i:i, key:key, e:e, km:km, par:par.map(function(g){ return g.n; }), xs:xs.map(function(l){ return l.a; }) };
      NETM.words.push(w); NETM.byW[key] = w;
      par.forEach(function(g){ EDGES.push({ a:g.n, b:key, w:Math.min(1, (A.a1[g.n] || 0) * g.w), t:'nw', esk:g.eskuz, off:isOff }); });
      xs.forEach(function(l){ EDGES.push({ a:l.a, b:key, w:+l.w, t:'xw', esk:true, off:isOff }); });
      if (!isOff) Object.keys(km).forEach(function(k){ pot[k] = 1; });
      var u = used[e.id] || {};
      M.GERUZAK.forEach(function(t){ if (t.c !== 1 || !km[t.id]) return;
        var us = Object.keys(u).some(function(k){ return k !== '_' && sustraia(k) === t.id; });
        EDGES.push({ a:key, b:'c:' + t.id, w:.5, t:km[t.id].hutsunea ? 'slot' : 'wc', k:t.id, off:isOff, used:us }); });
      Object.keys(u).forEach(function(k){ var t = GT[k]; while (t && t.p){ usedT[t.id] = 1; t = GT[t.p]; } });
    });
    var cnt = {}; Object.keys(used).forEach(function(id){ Object.keys(used[id]).forEach(function(k){ cnt[k] = (cnt[k] || 0) + 1; }); });
    M.GERUZAK.forEach(function(t){ if (t.p) EDGES.push({ a:'c:' + t.p, b:'c:' + t.id, w:.8, t:'tree', k:t.id, suf:t.suf, used:!!usedT[t.id] }); });
    var CI = {}; ((KASUAK && KASUAK.CASES) || []).forEach(function(x){ CI[x.id] = x; });
    var col3 = '<p class="lh"><span>3 · Kasuak</span><span>hiru geruza</span></p><div class="tree">'
      + '<div class="gh" style="grid-column:1"><b>1 · Oinarria</b>formas simples</div><div class="gh" style="grid-column:2"><b>2 · + atzizkia</b>sobre la capa 1</div><div class="gh" style="grid-column:3"><b>3 · + atzizkia</b>sobre la capa 2</div>'
      + M.GERUZAK.map(function(t){ var info = CI[t.id], stc = cnt[t.id] ? ' used' : pot[t.id] ? '' : ' idle';
        return '<button type="button" class="case k-' + t.id + stc + '" data-id="c:' + t.id + '" style="grid-column:' + t.c + ';grid-row:' + (t.r + 1) + '" title="' + esc((M.CASE_LBL[t.id] || t.id) + (info ? ' · ' + (info.tipo || '') + ' · ' + (info.qw || '') : '') + (t.p ? ' · ' + M.CASE_LBL[t.p] + ' ' + t.suf : '')) + '"><span class="cn">' + esc(M.CASE_LBL[t.id] || t.id) + (cnt[t.id] ? ' <small>' + cnt[t.id] + '</small>' : '') + '</span><span class="fm" hidden></span></button>'; }).join('')
      + '</div>';
    $('#bn-l0').innerHTML = col0; $('#bn-l1').innerHTML = col1; $('#bn-l2').innerHTML = col2; $('#bn-l3').innerHTML = col3;
    if (FOC && !$('#bn-net [data-id="' + FOC + '"]')) FOC = null;
    if (LOTU && LOTU.a && !$('#bn-net [data-id="' + LOTU.a + '"]')) LOTU.a = null;
    applyFocus();
  }

  /* ── foco: qué se enciende al tocar un nodo ── */
  function fokuMultzoa(id){
    var set = {}, add = function(x){ set[x] = 1; }; add(id);
    var feeders = function(n){ (NETM.cin[n] || []).forEach(add); };
    if (/^w:/.test(id)){
      var w = NETM.byW[id]; if (!w) return set;
      w.par.forEach(function(n){ add(n); feeders(n); }); w.xs.forEach(add);
      Object.keys(w.km).forEach(function(k){ add('c:' + k); });
    } else if (/^c:/.test(id)){
      var k = id.slice(2), t = GT[k];
      while (t && t.p){ add('c:' + t.p); t = GT[t.p]; }
      NETM.words.forEach(function(w){ if (w.km[k]){ add(w.key); w.par.forEach(function(n){ add(n); feeders(n); }); w.xs.forEach(add); } });
    } else if (/^x:/.test(id)){
      (NETM.cout[id] || []).forEach(add);
      NETM.words.forEach(function(w){ if (w.xs.indexOf(id) >= 0 || w.par.some(function(n){ return set[n] && n !== id; })){ add(w.key); Object.keys(w.km).forEach(function(k){ add('c:' + k); }); } });
    } else {
      feeders(id);
      NETM.words.forEach(function(w){ if (w.par.indexOf(id) >= 0){ add(w.key); Object.keys(w.km).forEach(function(k){ add('c:' + k); }); } });
    }
    return set;
  }
  /* la forma de la palabra en un caso, con lo que añade esa capa resaltado: amonaren·gan */
  function formaHtml(km, k){
    var f = km[k]; if (!f) return '';
    if (f.hutsunea) return '<span class="slot">hueco</span>';
    var t = GT[k], pf = t && t.p && km[t.p] && km[t.p].form, i = 0;
    if (!pf) return esc(f.form);
    while (i < pf.length && i < f.form.length && pf[i] === f.form[i]) i++;
    return esc(f.form.slice(0, i)) + '<wbr><b>' + esc(f.form.slice(i)) + '</b>';
  }
  function applyFocus(){
    var net = $('#bn-net'); if (!net || !NETM) return;
    var set = FOC ? fokuMultzoa(FOC) : null;
    if (FOC || LOTU){ HOV = null; net.classList.remove('hover'); }
    net.classList.toggle('fokua', !!FOC);
    $$('#bn-net [data-id]').forEach(function(el){ var id = el.dataset.id; el.classList.toggle('hot', !!(set && set[id])); el.classList.toggle('sel', id === FOC); });
    var w = FOC && /^w:/.test(FOC) ? NETM.byW[FOC] : null, ck = FOC && /^c:/.test(FOC) ? FOC.slice(2) : null;
    $$('#bn-net .case').forEach(function(el){
      var k = el.dataset.id.slice(2), fm = el.querySelector('.fm'), h = '', d = false;
      if (w && w.km[k]){ h = formaHtml(w.km, k); d = !!w.km[k].kalk; }
      else if (ck === k){ var n = NETM.words.filter(function(x){ return x.km[k]; }).length; h = '<span class="slot">' + n + (n === 1 ? ' palabra' : ' palabras') + '</span>'; }
      fm.innerHTML = h; fm.hidden = !h; fm.classList.toggle('d', d);
    });
    lotuMarkak();
    renderBidea();
    scheduleDraw();
  }
  function lotuMarkak(){
    var net = $('#bn-net'), a = LOTU ? LOTU.a : (DRAG && DRAG.on ? DRAG.id : null);
    net.classList.toggle('lotzen', !!(LOTU || (DRAG && DRAG.on)));
    $$('#bn-net [data-id]').forEach(function(el){ var id = el.dataset.id, g = a && id !== a ? lotuGakoa(a, id) : null;
      el.classList.toggle('lotu-a', id === a); el.classList.toggle('lotu-ok', !!(g && !g.err)); });
    var b = $('#bn-lotu'); if (b){ b.setAttribute('aria-pressed', LOTU ? 'true' : 'false'); }
    var f = $('#bn-fok'); if (f) f.hidden = !FOC;
  }

  /* ── franja «Bidea»: el camino encendido y lo que se puede hacer con él ── */
  var BP = [];
  function mp(k, inner, cls, attrs){ return '<' + (attrs ? 'button type="button"' : 'span') + ' class="mp k-' + k + (cls ? ' ' + cls : '') + '"' + (attrs || '') + '><i>' + esc(M.CASE_LBL[k] || k) + '</i>' + inner + '</' + (attrs ? 'button' : 'span') + '>'; }
  function formChip(km, k){
    var f = km[k]; if (!f) return '';
    if (f.hutsunea) return mp(k, 'hueco', 'slot');
    BP.push(f.pieza);
    return mp(k, esc(f.form), f.kalk ? 'd' : '', ' data-bp="' + (BP.length - 1) + '" title="Añadir «' + esc(f.form) + '» a la frase ' + (ctx().aukeratua + 1) + (f.kalk ? ' · la calcula el motor: no está en el Hiztegia' : '') + '"');
  }
  function katea(km, k, depth){
    if (!km[k]) return '';
    var kids = (GKIDS[k] || []).filter(function(x){ return km[x]; }), h = formChip(km, k);
    if (kids.length){ var inner = kids.map(function(x){ return katea(km, x, depth + 1); }).join('<span class="sep">·</span>'); h += '<span class="ar">→</span>' + (depth ? '<span class="bgrp">' + inner + '</span>' : inner); }
    return h;
  }
  function lkChip(p, other){
    var w = p.w == null ? 0 : p.w, st = { auto:'', ald:' · peso cambiado', berria:' · a mano', moztua:' · cortada' }[p.st] || '';
    return '<button type="button" class="lk st-' + p.st + (HAUT === p.key ? ' on' : '') + '" data-haut="' + esc(p.key) + '" title="' + esc(etiketa(p.a) + ' → ' + etiketa(p.b)) + '"><i>' + esc(etiketaMota(other)) + '</i>' + esc(etiketa(other)) + '<em>' + (p.st === 'moztua' ? '✂' : fmt(w)) + st + '</em></button>';
  }
  function hautRow(){
    if (!HAUT) return '';
    var ab = HAUT.split('>'), p = bikotea(ab[0], ab[1]);
    if (p.st === 'ez') return '';
    var v = p.w == null || !p.w ? (DEF_W[(lotuGakoa(p.a, p.b) || {}).mota] || .6) : p.w;
    return '<div class="lk-ed"><span class="lk-t"><b>' + esc(etiketa(p.a)) + '</b> → <b>' + esc(etiketa(p.b)) + '</b>' + (p.st === 'berria' ? ' · conexión a mano' : p.st === 'moztua' ? ' · cortada en este contexto' : p.st === 'ald' ? ' · peso cambiado' : ' · del catálogo o del Hiztegia') + '</span>'
      + (p.st === 'moztua' ? '<button type="button" class="btn" data-lk="berrezarri">Recuperarla</button>'
        : '<span class="thr"><label for="bn-lkw">Peso</label><input type="range" id="bn-lkw" min="0.05" max="1" step="0.05" value="' + v + '"><output id="bn-lkw-o">' + fmt(v) + '</output></span>'
          + (p.st === 'berria' ? '<button type="button" class="btn" data-lk="kendu">Quitar la conexión</button>' : '<button type="button" class="btn" data-lk="moztu">Cortar</button>' + (p.st === 'ald' ? '<button type="button" class="btn" data-lk="berrezarri">Peso original</button>' : '')))
      + '</div>';
  }
  var PARN = null;
  function hitzKopurua(n){ if (!PARN){ PARN = {}; M.PAR.forEach(function(p){ p.forEach(function(x){ PARN[x] = (PARN[x] || 0) + 1; }); }); } return PARN[n] || 0; }
  function renderBidea(){
    var el = $('#bn-bidea'); if (!el || !NETM || NOBIDEA) return;
    var c = ctx(), lot = c.loturak || [], h = '', body = '', note = '';
    BP = [];
    if (LOTU){
      h = '<b>🔗 Lotu</b><span>conexiones a mano en «' + esc(c.izena) + '»</span>';
      body = LOTU.a ? '<div class="ln">Desde <span class="mp w"><i>' + esc(etiketaMota(LOTU.a)) + '</i>' + esc(etiketa(LOTU.a)) + '</span> toca un nodo marcado para unirlos. Puedes unir varios seguidos.</div>'
                    : '<div class="ln">Toca el origen: un dato del contexto, un nódulo o una palabra. Los casos no se unen a mano: salen de las formas.</div>';
      body += '<div class="ln"><button type="button" class="btn" id="bn-lotu-x">Terminar</button>' + (LOTU.a ? '<button type="button" class="btn" id="bn-lotu-r">Cambiar el origen</button>' : '') + '</div>';
      note = 'Con el ratón también puedes arrastrar de un nodo a otro sin entrar en este modo. Las conexiones se guardan en este contexto y viajan con tu perfil.';
    } else if (!FOC){
      h = '<b>Sin foco</b><span>todas las conexiones a la vez</span>';
      body = '<div class="ln">Toca un nodo de cualquier columna para seguir su camino. Con <b>🔗 Lotu</b>, o arrastrando con el ratón, unes dos nodos a mano.</div>'
        + (lot.length ? '<div class="ln"><span class="lb">' + lot.length + ' a mano</span>' + lot.map(function(l){ var p = bikotea(l.a, l.b); return '<button type="button" class="lk st-' + p.st + (HAUT === p.key ? ' on' : '') + '" data-haut="' + esc(p.key) + '">' + esc(etiketa(l.a)) + ' → ' + esc(etiketa(l.b)) + '<em>' + (p.st === 'moztua' ? '✂' : fmt(p.w)) + '</em></button>'; }).join('') + '</div>' : '');
    } else if (/^w:/.test(FOC)){
      var w = NETM.byW[FOC], e = w.e, km = w.km;
      h = '<b>' + esc(e.eu) + '</b><span>' + esc(String(e.es).split(/[;,(]/)[0] + ' · ' + M.kategoria(e) + (e.biz ? ' · bizidun (ser vivo)' : '') + (e.cat === 'ad' ? ' · ' + (e.aux || []).map(function(a){ return M.FR_LBL[a]; }).join(' · ') : '') + ' · activación ' + fmt(A.a2[w.i])) + '</span>';
      var pairs = M.PAR[e._i].map(function(n){ return bikotea(n, FOC); }).concat(lot.filter(function(l){ return l.b === FOC && M.PAR[e._i].indexOf(l.a) < 0; }).map(function(l){ return bikotea(l.a, FOC); }));
      body = '<div class="ln"><span class="lb">conexiones</span>' + pairs.map(function(p){ return lkChip(p, p.a); }).join('') + '<button type="button" class="btn sm" data-lotu-from="' + FOC + '">＋ Lotu</button></div>';
      if (e.cat === 'ad'){
        body += '<div class="ln"><span class="lb">abre</span>' + Object.keys(km).map(function(k){ return formChip(km, k); }).join('') + '</div>';
        note = 'Un verbo no se declina: abre huecos. Cada hueco lo llena una palabra en ese caso, y el auxiliar sale del marco.';
      } else if (Object.keys(km).length){
        var flat = [], deep = [];
        M.GERUZAK.forEach(function(t){ if (t.c !== 1 || !km[t.id]) return; ((GKIDS[t.id] || []).some(function(x){ return km[x]; }) ? deep : flat).push(t.id); });
        body += (flat.length ? '<div class="ln"><span class="lb">capa 1</span>' + flat.map(function(k){ return formChip(km, k); }).join('') + '</div>' : '')
          + deep.map(function(k){ var hondo = (GKIDS[k] || []).some(function(x){ return km[x] && (GKIDS[x] || []).some(function(y){ return km[y]; }); }) ? 3 : 2;
            return '<div class="ln"><span class="lb">capas 1 → ' + hondo + '</span>' + katea(km, k, 0) + '</div>'; }).join('');
        note = e.cat === 'izl' ? 'Adjetivo: llega a NOR como atributo. Con izan lleva artículo (' + esc(km.nor.form) + ' da); con egon, no (' + esc(e.eu) + ' dago).'
          : e.biz ? 'Es un ser vivo: no tiene NON, NORA ni NONDIK; usa NORENGAN, NORENGANA y NORENGANDIK, que cuelgan de NOREN. Toca una forma para llevarla al puzzle; las de puntos las calcula el motor.'
          : 'Toca una forma para llevarla a la frase ' + (c.aukeratua + 1) + '. Las de puntos (NORAKO, ZEREZ…) las calcula el motor: no están en el Hiztegia.';
      } else note = 'No se declina, así que no llega a ningún caso.';
      body += '<div class="ln"><button type="button" class="btn sm" id="bn-formak">Todas las formas…</button></div>';
    } else if (/^c:/.test(FOC)){
      var k = FOC.slice(2), t = GT[k], info = ((KASUAK && KASUAK.CASES) || []).find(function(x){ return x.id === k; }) || {};
      var path = []; var x = t; while (x){ path.unshift(x.id); x = x.p ? GT[x.p] : null; }
      var ws = NETM.words.filter(function(w){ return w.km[k]; });
      h = '<b>' + esc(M.CASE_LBL[k] || k) + '</b><span>' + esc([info.tipo, info.qw, 'capa ' + t.c].filter(Boolean).join(' · ')) + '</span>';
      body = (path.length > 1 ? '<div class="ln"><span class="lb">se forma</span>' + path.map(function(p, i){ return (i ? '<span class="ar">' + esc(GT[p].suf) + ' →</span>' : '') + mp(p, ''); }).join('') + '</div>' : '')
        + '<div class="ln"><span class="lb">' + ws.length + (ws.length === 1 ? ' palabra' : ' palabras') + '</span>' + (ws.length ? ws.map(function(w){ return w.km[k].hutsunea ? '<span class="mp w"><i>hueco de</i>' + esc(w.e.eu) + '</span>' : formChip(w.km, k); }).join('') : '<span>ninguna de las palabras a la vista llega aquí</span>') + '</div>';
      note = (K.kasuOharrak && K.kasuOharrak[k]) || info.short || '';
    } else if (/^x:/.test(FOC)){
      h = '<b>' + esc(etiketa(FOC)) + '</b><span>' + esc(etiketaMota(FOC)) + ' · contexto</span>';
      var pk = Object.keys(A.auto).filter(function(key){ return key.indexOf(FOC + '>') === 0; }).map(function(key){ return bikotea(FOC, key.slice(FOC.length + 1)); })
        .concat(lot.filter(function(l){ return l.a === FOC && A.auto[l.a + '>' + l.b] == null; }).map(function(l){ return bikotea(l.a, l.b); }));
      body = '<div class="ln"><span class="lb">enciende</span>' + pk.map(function(p){ return lkChip(p, p.b); }).join('') + '<button type="button" class="btn sm" data-lotu-from="' + FOC + '">＋ Lotu</button></div>';
      note = 'Desde el contexto se recorre la red entera: sus nódulos, las palabras que encienden y los casos a los que llegan.';
    } else {
      var n = M.NODES[FOC], v = c.pisuak[FOC] != null ? c.pisuak[FOC] : (A.a1[FOC] || 0);
      h = '<b>' + esc(n.es) + '</b><span>' + esc(n.kick) + ' · activación ' + fmt(A.a1[FOC] || 0) + '</span>';
      var pin = Object.keys(A.auto).filter(function(key){ return key.slice(key.indexOf('>') + 1) === FOC; }).map(function(key){ return bikotea(key.slice(0, key.indexOf('>')), FOC); })
        .concat(lot.filter(function(l){ return l.b === FOC && A.auto[l.a + '>' + l.b] == null; }).map(function(l){ return bikotea(l.a, l.b); }));
      var pout = lot.filter(function(l){ return l.a === FOC; }).map(function(l){ return bikotea(l.a, l.b); });
      body = '<div class="ln"><span class="lb">peso</span><span class="thr"><input type="range" id="bn-npis" min="0" max="1" step="0.05" value="' + v + '" aria-label="Peso del nódulo en este contexto"><output id="bn-npis-o">' + fmt(v) + '</output></span><button type="button" class="btn sm" id="bn-nreset"' + (c.pisuak[FOC] == null ? ' disabled' : '') + '>Peso calculado</button><button type="button" class="btn sm" id="bn-noff">Apagar</button></div>'
        + '<div class="ln"><span class="lb">la enciende</span>' + (pin.length ? pin.map(function(p){ return lkChip(p, p.a); }).join('') : '<span>nada en este contexto</span>') + '</div>'
        + '<div class="ln"><span class="lb">palabras</span><span>' + hitzKopurua(FOC) + ' del Hiztegia</span>' + pout.map(function(p){ return lkChip(p, p.b); }).join('') + '<button type="button" class="btn sm" data-lotu-from="' + FOC + '">＋ Lotu</button></div>';
      note = 'El peso solo cambia en «' + esc(c.izena) + '»; 0 lo apaga. Un nódulo agrupa palabras del Hiztegia por campo o subcategoría.';
    }
    el.innerHTML = '<div class="bh">' + h + '</div><div class="bb">' + body + hautRow() + (note ? '<p class="bn">' + note + '</p>' : '') + '</div>';
  }

  /* ── aristas ── */
  var raf = 0, DRAG = null;
  function scheduleDraw(){ cancelAnimationFrame(raf); raf = requestAnimationFrame(drawEdges); }
  function drawEdges(){
    var net = $('#bn-net'), svg = $('#bn-edges'); if (!net || net.offsetParent === null) return;
    var R = net.getBoundingClientRect(), set = FOC ? fokuMultzoa(FOC) : null;
    svg.setAttribute('width', Math.ceil(R.width)); svg.setAttribute('height', Math.ceil(net.scrollHeight));
    var stacked = getComputedStyle(net).gridTemplateColumns.trim().split(/\s+/).length === 1, h = '', labels = '', pos = {};
    function rect(id){ if (pos[id] !== undefined) return pos[id]; var el = net.querySelector('[data-id="' + id + '"]'); pos[id] = el && el.offsetParent !== null ? { r:el.getBoundingClientRect(), l:el.closest('.layer').getBoundingClientRect() } : null; return pos[id]; }
    EDGES.forEach(function(e){
      var A1 = rect(e.a), B1 = rect(e.b); if (!A1 || !B1) return;
      var ra = A1.r, rb = B1.r, d, hot = !!(set && set[e.a] && set[e.b]);
      if (e.t === 'tree'){
        var x1 = ra.right - R.left, y1 = ra.top + ra.height / 2 - R.top, x2 = rb.left - R.left, y2 = rb.top + rb.height / 2 - R.top, dx = (x2 - x1) / 2;
        d = 'M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' C' + (x1 + dx).toFixed(1) + ',' + y1.toFixed(1) + ' ' + (x1 + dx).toFixed(1) + ',' + y2.toFixed(1) + ' ' + x2.toFixed(1) + ',' + y2.toFixed(1);
        labels += '<text class="suf' + (hot ? ' hot' : '') + '" x="' + (x1 + dx).toFixed(1) + '" y="' + (y2 - 7).toFixed(1) + '" text-anchor="middle">' + esc(e.suf) + '</text>';
      } else if (!stacked){
        var X1 = A1.l.right - R.left, Y1 = ra.top + ra.height / 2 - R.top, X2 = rb.left - R.left, Y2 = rb.top + rb.height / 2 - R.top, DX = Math.max(18, (X2 - X1) / 2);
        if (e.t === 'xw'){ X1 = ra.right - R.left; DX = Math.max(30, (X2 - X1) / 3); }
        d = 'M' + X1.toFixed(1) + ',' + Y1.toFixed(1) + ' C' + (X1 + DX).toFixed(1) + ',' + Y1.toFixed(1) + ' ' + (X2 - DX).toFixed(1) + ',' + Y2.toFixed(1) + ' ' + X2.toFixed(1) + ',' + Y2.toFixed(1);
      } else {
        var a1 = ra.left + ra.width / 2 - R.left, b1 = ra.bottom - R.top, a2 = rb.left + rb.width / 2 - R.left, b2 = rb.top - R.top; if (b2 <= b1) return;
        var dy = Math.max(12, (b2 - b1) / 2);
        d = 'M' + a1.toFixed(1) + ',' + b1.toFixed(1) + ' C' + a1.toFixed(1) + ',' + (b1 + dy).toFixed(1) + ' ' + a2.toFixed(1) + ',' + (b2 - dy).toFixed(1) + ' ' + a2.toFixed(1) + ',' + b2.toFixed(1);
      }
      h += '<path d="' + d + '" class="e ' + e.t + (e.k ? ' k-' + e.k : '') + (e.esk ? ' esk' : '') + (e.used ? ' used' : '') + (e.off ? ' off' : '') + (hot ? ' hot' : '') + (HOV && (e.a === HOV || e.b === HOV) ? ' hov' : '') + '" data-a="' + esc(e.a) + '" data-b="' + esc(e.b) + '" style="--w:' + e.w.toFixed(2) + '"/>';
    });
    svg.innerHTML = h + labels;
  }
  /* la línea provisional al arrastrar para unir dos nodos */
  function drawTmp(id, x, y){
    var net = $('#bn-net'), svg = $('#bn-tmp'), el = net.querySelector('[data-id="' + id + '"]'); if (!el) return;
    var R = net.getBoundingClientRect(), r = el.getBoundingClientRect();
    svg.setAttribute('width', Math.ceil(R.width)); svg.setAttribute('height', Math.ceil(net.scrollHeight));
    var x1 = r.left + r.width / 2 - R.left, y1 = r.top + r.height / 2 - R.top, x2 = x - R.left, y2 = y - R.top;
    svg.innerHTML = '<path class="tmp" d="M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' L' + x2.toFixed(1) + ',' + y2.toFixed(1) + '"/><circle class="tmp-p" cx="' + x2.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="4"/>';
  }

  /* ── puzzle ── */
  function pieceHtml(p, si, pi){
    var k = p.kasua || p.mota, lbl = p.lbl || (p.kasua ? M.CASE_LBL[p.kasua] : p.mota);
    var on = sel && sel.s === si && sel.p === pi, e = p.w != null && p.w !== 'aux' ? M.sarrera(p.w) : null;
    var tit = (e ? e.eu + ' (' + M.kategoria(e) + (typeof e.id === 'number' ? ', nº ' + e.id : '') + ') · ' : '') + lbl;
    return '<button type="button" class="pz k-' + esc(k) + (on ? ' sel' : '') + '" draggable="true" data-s="' + si + '" data-p="' + pi + '" title="' + esc(tit) + '"><b>' + esc(p.form + (p.p || '')) + '</b><small>' + esc(lbl) + '</small></button>';
  }
  function renderPuzzle(){
    var c = ctx(), hz = hizlariak(c);
    $('#bn-puzzle').innerHTML = c.esaldiak.map(function(s, si){
      var opts = hz.map(function(h){ return '<option value="' + esc(h.id) + '"' + (String(s.hizlaria || '') === String(h.id) ? ' selected' : '') + '>' + esc(h.eu) + '</option>'; }).join('');
      return '<div class="es-row' + (si === c.aukeratua ? ' act' : '') + '" data-s="' + si + '"><div class="es-h"><span class="es-n">' + (si + 1) + '</span><select class="es-who" data-s="' + si + '" aria-label="Quién habla en la frase ' + (si + 1) + '">' + opts + '</select>'
        + '<span class="sp"></span><button type="button" class="ib" data-act="up" data-s="' + si + '" aria-label="Subir la frase" title="Subir">↑</button><button type="button" class="ib" data-act="down" data-s="' + si + '" aria-label="Bajar la frase" title="Bajar">↓</button><button type="button" class="ib" data-act="del" data-s="' + si + '" aria-label="Borrar la frase" title="Borrar la frase">✕</button></div>'
        + '<div class="es-p" data-s="' + si + '">' + (s.piezak.length ? s.piezak.map(function(p, pi){ return pieceHtml(p, si, pi); }).join('') : '<span class="es-empty">Toca una palabra de la red, un personaje o un auxiliar para añadir piezas a esta frase.</span>') + '</div>'
        + (sel && sel.s === si ? '<div class="es-tool"><button type="button" class="btn" data-act="pl">← Mover</button><button type="button" class="btn" data-act="pr">Mover →</button><button type="button" class="btn" data-act="pd">Quitar pieza</button></div>' : '') + '</div>';
    }).join('');
  }

  /* ── análisis ── */
  function renderAnalisia(){
    var c = ctx(), out = [], rows = [], cnt = {}, ok = 0, tot = 0;
    c.esaldiak.forEach(function(s, si){
      if (!s.piezak.length) return; tot++;
      var r = M.aztertu(s.piezak), t = M.testua(s.piezak), who = s.hizlaria ? hizlariak(c).find(function(h){ return String(h.id) === String(s.hizlaria); }) : null;
      if (!r.akatsak.length) ok++;
      out.push('<div class="an-s ' + (r.akatsak.length ? 'bad' : r.oharrak.length ? 'warn' : 'ok') + '"><div class="an-t"><span class="an-v" aria-hidden="true">' + (r.akatsak.length ? '✗' : '✓') + '</span><span>' + (si + 1) + '. ' + (who ? '<b>' + esc(who.eu) + ':</b> «' + esc(t) + '»' : esc(t)) + '</span></div>'
        + (r.irakurketa ? '<p class="an-r">' + esc(M.FR_LBL[r.irakurketa.fr] + ' · ' + (r.irakurketa.ald === 'lehen' ? 'iragana' : 'orainaldia') + (r.irakurketa.sint ? ' · ' + r.irakurketa.sint + ' trinkoa' : '')) + '</p>' : '')
        + r.akatsak.map(function(m){ return '<p class="an-m bad">✗ ' + esc(m) + '</p>'; }).join('') + (r.talkak || []).map(function(m){ return '<p class="an-m talka">⚠ ' + esc(m) + '</p>'; }).join('') + r.oharrak.map(function(m){ return '<p class="an-m">· ' + esc(m) + '</p>'; }).join('') + '</div>');
      s.piezak.forEach(function(p, pi){ var a = M.piezaAnalisia(p); if (p.kasua) cnt[p.kasua] = (cnt[p.kasua] || 0) + 1;
        rows.push('<tr><td>' + (si + 1) + '.' + (pi + 1) + '</td><td class="hw">' + esc(a.form) + '</td><td>' + esc(a.lema) + (a.homografoa ? ' <span class="small">nº ' + a.id + '</span>' : '') + '</td><td class="small">' + esc(a.kategoria) + '</td><td class="k-' + esc(p.kasua || p.mota) + ' kc">' + esc(a.kasua) + '</td><td>' + esc(a.zenb) + '</td><td class="mono">' + esc(a.atzizkia) + '</td><td>' + esc(a.funtzioa) + '</td></tr>'); });
    });
    var mx = Math.max.apply(null, [1].concat(Object.keys(cnt).map(function(k){ return cnt[k]; })));
    $('#bn-anal').innerHTML = tot ? ('<div class="an-head"><b>' + ok + ' / ' + tot + '</b> frases sin errores de concordancia</div>' + out.join('')
      + '<div class="an-red"><span class="small">Redacción</span><p>' + redakzioa(c).map(esc).join('<br>') + '</p></div>'
      + '<div class="an-cnt">' + Object.keys(cnt).sort(function(a, b){ return cnt[b] - cnt[a]; }).map(function(k){ return '<div class="bar k-' + k + '"><span>' + esc(M.CASE_LBL[k] || k) + '</span><i style="width:' + (100 * cnt[k] / mx) + '%"></i><b>' + cnt[k] + '</b></div>'; }).join('') + '</div>'
      + '<div class="tbl"><table><thead><tr><th>#</th><th>hitza</th><th>lema</th><th>kat.</th><th>kasua</th><th>zenb.</th><th>atzizkia · pertsonak</th><th>funtzioa</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>')
      : '<p class="small">Cuando haya piezas en el puzzle, aquí verás cada frase analizada: casos, declinación y concordancia del auxiliar.</p>';
  }
  function redakzioa(c){ var hz = hizlariak(c); return c.esaldiak.filter(function(s){ return s.piezak.length; }).map(function(s){ var t = M.testua(s.piezak); var w = s.hizlaria ? hz.find(function(h){ return String(h.id) === String(s.hizlaria); }) : null; return w ? w.eu + ': «' + t + '»' : t; }); }

  /* ═════════ popovers: formas, nodos, personajes, auxiliares ═════════ */
  var pop = null;
  function closePop(){ if (pop){ pop.remove(); pop = null; } }
  function openPop(anchor, html, cls){
    closePop();
    pop = document.createElement('div'); pop.className = 'bn-pop ' + (cls || ''); pop.setAttribute('role', 'dialog'); pop.innerHTML = '<button type="button" class="px" aria-label="Cerrar">✕</button>' + html;
    document.body.appendChild(pop);
    var r = anchor.getBoundingClientRect(), w = Math.min(420, window.innerWidth - 24);
    pop.style.width = w + 'px';
    var left = Math.min(window.innerWidth - w - 12, Math.max(12, r.left + window.scrollX - 10));
    var top = r.bottom + window.scrollY + 6;
    if (window.innerWidth < 640){ left = 12 + window.scrollX; }
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
    var f = pop.querySelector('button:not(.px), input'); if (f) f.focus();
    pop.querySelector('.px').onclick = closePop;
  }
  function formPop(anchor, id){
    var e = M.sarrera(id); if (!e) return;
    var F = M.formak(e), groups = {};
    F.forEach(function(f){ var g = f.zenb === 'pl' ? 'Plurala' : f.zenb === 'mg' ? 'Mugagabea' : f.mota === 'aditza' ? 'Aditza' : f.mota === 'adj' ? 'Izenondoa' : 'Singularra'; (groups[g] = groups[g] || []).push(f); });
    var anyT = false;
    var html = '<div class="pp-h"><b>' + esc(e.eu) + '</b> <span>' + esc(M.kategoria(e) + (typeof e.id === 'number' ? ' · nº ' + e.id : '') + ' · ' + (e.es || '')) + '</span></div>'
      + (M.homografoa(e) ? '<p class="small">Homógrafo: hay otra palabra que se escribe igual; esta es la de categoría «' + esc(M.kategoria(e)) + '».</p>' : '')
      + (M.jatorria(e) ? '<p class="small">Lexicalizada: ' + esc(M.jatorria(e)) + '.</p>' : '')
      + '<p class="small">Elige la forma: entra en la frase ' + (ctx().aukeratua + 1) + '.</p>'
      + Object.keys(groups).map(function(g){ return '<div class="pp-g"><div class="gl">' + g + '</div><div class="pp-f">' + groups[g].map(function(f){
          var tk = M.talkak(f.form, e.id); if (tk.length) anyT = true;
          var tit = tk.length ? 'También es: ' + tk.map(M.talkaTestua).join(' · ') : f.kalk ? 'La calcula el motor (no está en el Hiztegia): sale de ' + (M.CASE_LBL[f.kalk] || f.kalk) : '';
          return '<button type="button" class="pz k-' + esc(f.kasua || f.mota) + (tk.length ? ' talka' : '') + (f.kalk ? ' kalk' : '') + '" data-fi="' + F.indexOf(f) + '"' + (tit ? ' title="' + esc(tit) + '"' : '') + '><b>' + esc(f.form) + (tk.length ? ' ⚠' : '') + '</b><small>' + esc(f.lbl) + '</small></button>'; }).join('') + '</div></div>'; }).join('');
    if (F.some(function(f){ return f.kalk; })) html += '<p class="small">Las formas subrayadas con puntos las calcula el motor: no están en el Hiztegia.</p>';
    if (anyT) html += '<p class="small talka-n">⚠ Esa forma se escribe igual que otra palabra (pasa el ratón para ver cuál). Si puede confundir, elige otra forma o palabra.</p>';
    openPop(anchor, html, 'forms');
    pop.addEventListener('click', function(ev){ var b = ev.target.closest('[data-fi]'); if (!b) return; var f = F[+b.dataset.fi]; addPiece(Object.assign({}, f)); toast('«' + f.form + '» → frase ' + (ctx().aukeratua + 1)); });
  }
  function charPop(anchor){
    var c = ctx(), sc = M.eszena(c.eszena), list = [];
    [c.prot, c.beste].forEach(function(x){ if (x) list.push(x); });
    var r = c.rola || sc.rolak[0]; if (r){ var re = M.lemma(r, 'iz'); if (re) list.push(re.id); }
    M.PRON.forEach(function(p){ list.push(p.id); });
    openPop(anchor, '<div class="pp-h"><b>Pertsonaiak eta izenordainak</b></div><p class="small">Elige quién y después su forma (Anek, Aneri, niri…).</p><div class="pp-f">' + list.map(function(id){ var e = M.sarrera(id); return e ? '<button type="button" class="chip" data-id="' + esc(id) + '">' + esc(e.eu) + '</button>' : ''; }).join('') + '</div>', 'chars');
    pop.addEventListener('click', function(ev){ var b = ev.target.closest('[data-id]'); if (!b) return; var id = b.dataset.id; formPop(anchor, /^\d+$/.test(id) ? +id : id); });
  }
  function auxPop(anchor){
    var tabs = {};
    M.AUXL.forEach(function(r){ (tabs[r.taula] = tabs[r.taula] || []).push(r); });
    var order = Object.keys(tabs);
    openPop(anchor, '<div class="pp-h"><b>Laguntzailea</b> <span>tablas del Hiztegia</span></div><label class="small" for="bn-auxt">Tabla</label> <select id="bn-auxt">' + order.map(function(t, i){ return '<option value="' + i + '">' + esc(t) + '</option>'; }).join('') + '</select><div class="pp-f" id="bn-auxf"></div>', 'aux');
    function fill(){ var t = order[+pop.querySelector('#bn-auxt').value]; pop.querySelector('#bn-auxf').innerHTML = tabs[t].map(function(r){ return '<button type="button" class="pz k-aux" data-f="' + esc(r.form) + '"><b>' + esc(r.form) + '</b><small>' + esc((r.NORK ? 'NORK ' + r.NORK + ' ' : '') + (r.NORI ? 'NORI ' + r.NORI + ' ' : '') + (r.NOR ? 'NOR ' + r.NOR : '')) + '</small></button>'; }).join(''); }
    pop.querySelector('#bn-auxt').addEventListener('change', fill); fill();
    pop.addEventListener('click', function(ev){ var b = ev.target.closest('[data-f]'); if (!b) return; var f = b.dataset.f; addPiece({ w:'aux', form:f, kasua:null, mota:'aux', lbl:(M.AUX[f] && M.AUX[f][0] ? M.FR_LBL[M.AUX[f][0].fr] + ' · ' + (M.AUX[f][0].ald === 'lehen' ? 'iragana' : 'orainaldia') : 'laguntzailea') }); toast('«' + f + '» → frase ' + (ctx().aukeratua + 1)); });
  }

  /* ═════════ acciones ═════════ */
  function addPiece(p){ var c = ctx(); if (!c.esaldiak.length) c.esaldiak.push({ id:uid(), hizlaria:'', piezak:[] }); var s = c.esaldiak[Math.min(c.aukeratua, c.esaldiak.length - 1)]; s.piezak.push(p); touch(); refresh(); }
  function proposatu(mota){
    var c = ctx(), used = [];
    c.esaldiak.forEach(function(s){ s.piezak.forEach(function(p){ if (p.mota === 'aditza'){ var e = M.sarrera(p.w); if (e) used.push(e.eu); } }); });
    var lehena = !c.esaldiak.some(function(s){ return s.piezak.length; });
    var r = M.proposatu(c, { a:A, erabiliak:used, lehena:lehena, mota:mota });
    if (!r){ toast(mota === 'ezaugarria' ? 'Elige un rasgo en el contexto.' : mota === 'tonua' ? 'Elige un tono que no sea neutro.' : 'No hay propuesta para esta escena.'); return; }
    var empty = c.esaldiak.findIndex(function(s){ return !s.piezak.length; });
    var s = { id:uid(), hizlaria:r.hizlaria || '', piezak:r.piezak };
    if (empty >= 0) c.esaldiak[empty] = s; else c.esaldiak.push(s);
    c.aukeratua = empty >= 0 ? empty : c.esaldiak.length - 1;
    touch(); refresh(); renderTabs();
  }
  function setCtx(g, v){
    var c = ctx();
    if (g === 'mailak'){ var i = c.mailak.indexOf(v); if (i >= 0) c.mailak.splice(i, 1); else c.mailak.push(v); }
    else if (g === 'prot' || g === 'beste') c[g] = /^\d+$/.test(v) ? +v : v;
    else { c[g] = v; if (g === 'eszena') c.rola = ''; }
    touch(); renderAll();
  }

  function wire(){
    document.getElementById('bn-hitzak').innerHTML = M.E.filter(function(e, i, a){ return a.findIndex(function(x){ return x.eu === e.eu; }) === i; }).map(function(e){ return '<option value="' + esc(e.eu) + '">'; }).join('');
    $('#bn-editor').addEventListener('click', function(ev){ var b = ev.target.closest('.chip'); if (b) setCtx(b.dataset.g, b.dataset.v); });
    $('#bn-editor').addEventListener('input', function(ev){ if (ev.target.id === 'bn-thr'){ ctx().atalasea = +ev.target.value; $('#bn-thr-o').textContent = fmt(+ev.target.value); touch(); refresh(); } });
    $('#bn-tabs').addEventListener('click', function(ev){ var b = ev.target.closest('[data-tt]'); if (!b) return; ST.aktiboa = b.dataset.tt; sel = null; resetNet(); save(); renderAll(); });
    $('#bn-izena').addEventListener('change', function(ev){ var v = ev.target.value.trim(); if (v){ ctx().izena = v; touch(); renderTabs(); } });
    $('#bn-new').addEventListener('click', function(){ var c = berria('Testuingurua ' + (Object.keys(ST.tt).length + 1)); c.sortua = Date.now(); ST.tt[c.id] = c; ST.aktiboa = c.id; sel = null; resetNet(); save(); renderAll(); $('#bn-izena').focus(); $('#bn-izena').select(); });
    $('#bn-dup').addEventListener('click', function(){ var o = JSON.parse(JSON.stringify(ctx())); delete o.id; var c = berria(o.izena + ' (kopia)', o); c.sortua = Date.now(); ST.tt[c.id] = c; ST.aktiboa = c.id; resetNet(); save(); renderAll(); });
    $('#bn-del').addEventListener('click', function(){
      var ids = Object.keys(ST.tt); if (!confirm('¿Borrar el contexto «' + ctx().izena + '» y su redacción?')) return;
      delete ST.tt[ST.aktiboa]; ids = Object.keys(ST.tt);
      if (!ids.length){ var c = berria('Lehen testuingurua'); ST.tt[c.id] = c; ids = [c.id]; }
      ST.aktiboa = ids[0]; sel = null; resetNet(); save(); renderAll();
    });
    var net = $('#bn-net'), swallow = false;
    net.addEventListener('click', function(ev){
      if (swallow){ swallow = false; return; }
      var mu = ev.target.closest('[data-mute]'); if (mu){ var c = ctx(), id = +mu.dataset.mute; c.isildu = (c.isildu || []).concat([id]); c.gehitu = (c.gehitu || []).filter(function(x){ return x !== id; }); if (FOC === 'w:' + id) FOC = null; touch(); refresh(); return; }
      if (ev.target.id === 'bn-unmute'){ ctx().isildu = []; touch(); refresh(); return; }
      if (ev.target.id === 'bn-offt'){ ITZALIAK = !ITZALIAK; renderNet(); return; }
      if (ev.target.id === 'bn-more'){ IKUSI += 24; renderNet(); return; }
      var t = ev.target.closest('[data-id]'); if (!t || !net.contains(t)) return;
      var tid = t.dataset.id;
      if (LOTU){
        if (!LOTU.a || LOTU.a === tid){ if (/^c:/.test(tid)){ toast('Los casos salen de las formas de cada palabra: no se unen a mano.'); return; } LOTU.a = LOTU.a === tid ? null : tid; applyFocus(); return; }
        lotu(LOTU.a, tid); return;
      }
      FOC = FOC === tid ? null : tid; HAUT = null; closePop(); applyFocus();
    });
    net.addEventListener('submit', function(ev){
      if (ev.target.id !== 'bn-addw') return; ev.preventDefault();
      var q = $('#bn-addw-i').value.trim(), e = M.lemma(q, null) || M.E.find(function(x){ return x.eu.toLowerCase() === q.toLowerCase(); });
      if (!e){ toast('«' + q + '» no está en el Hiztegia.'); return; }
      var c = ctx(); c.gehitu = (c.gehitu || []).filter(function(x){ return x !== e.id; }).concat([e.id]); c.isildu = (c.isildu || []).filter(function(x){ return x !== e.id; }); touch(); refresh(); toast('«' + e.eu + '» añadida a este contexto.');
    });
    /* al pasar el ratón (sin foco) se marcan las aristas del nodo */
    net.addEventListener('pointerover', function(ev){ if (FOC || LOTU || DRAG) return; var n = ev.target.closest('[data-id]'); if (!n || !net.contains(n) || HOV === n.dataset.id) return; HOV = n.dataset.id; net.classList.add('hover'); $$('#bn-edges .e').forEach(function(p){ p.classList.toggle('hov', p.dataset.a === HOV || p.dataset.b === HOV); }); });
    net.addEventListener('pointerleave', function(){ HOV = null; net.classList.remove('hover'); $$('#bn-edges .e.hov').forEach(function(p){ p.classList.remove('hov'); }); });
    /* arrastrar con el ratón de un nodo a otro: conexión a mano */
    net.addEventListener('pointerdown', function(ev){
      if (ev.pointerType !== 'mouse' || ev.button !== 0 || LOTU) return;
      var t = ev.target.closest('[data-id]'); if (!t || !net.contains(t) || ev.target.closest('.mute, input, form') || /^c:/.test(t.dataset.id)) return;
      DRAG = { id:t.dataset.id, x:ev.clientX, y:ev.clientY, on:false };
    });
    window.addEventListener('pointermove', function(ev){
      if (!DRAG) return;
      if (!DRAG.on){ if (Math.abs(ev.clientX - DRAG.x) + Math.abs(ev.clientY - DRAG.y) < 8) return; DRAG.on = true; net.classList.add('arrastatzen'); lotuMarkak(); }
      ev.preventDefault(); drawTmp(DRAG.id, ev.clientX, ev.clientY);
    });
    function dragEnd(ev){
      if (!DRAG) return; var d = DRAG; DRAG = null;
      if (!d.on) return;
      swallow = true; setTimeout(function(){ swallow = false; }, 0);
      net.classList.remove('arrastatzen'); var tmp = $('#bn-tmp'); tmp.innerHTML = ''; tmp.setAttribute('width', 0); tmp.setAttribute('height', 0);
      var el = ev.type === 'pointerup' ? document.elementFromPoint(ev.clientX, ev.clientY) : null, t = el && el.closest('[data-id]');
      if (t && net.contains(t) && t.dataset.id !== d.id) lotu(d.id, t.dataset.id, { foku:d.id }); else lotuMarkak();
    }
    window.addEventListener('pointerup', dragEnd);
    window.addEventListener('pointercancel', dragEnd);
    /* la franja «Bidea» */
    var bd = $('#bn-bidea');
    bd.addEventListener('click', function(ev){
      var b, c = ctx();
      if ((b = ev.target.closest('[data-bp]'))){ var pc = BP[+b.dataset.bp]; if (pc){ addPiece(Object.assign({}, pc)); toast('«' + pc.form + '» → frase ' + (ctx().aukeratua + 1)); } return; }
      if ((b = ev.target.closest('[data-haut]'))){ HAUT = HAUT === b.dataset.haut ? null : b.dataset.haut; renderBidea(); return; }
      if ((b = ev.target.closest('[data-lk]')) && HAUT){ var ab = HAUT.split('>'), act = b.dataset.lk;
        if (act === 'kendu' || act === 'berrezarri') kenduLotura(ab[0], ab[1]); else if (act === 'moztu') setLotura(ab[0], ab[1], 0);
        if (act === 'kendu') HAUT = null;
        toast(act === 'kendu' ? 'Conexión quitada.' : act === 'moztu' ? 'Conexión cortada en este contexto.' : 'Conexión recuperada.');
        touch(); refresh(); return; }
      if ((b = ev.target.closest('[data-lotu-from]'))){ LOTU = { a:b.dataset.lotuFrom }; applyFocus(); return; }
      if (ev.target.id === 'bn-lotu-x'){ LOTU = null; applyFocus(); return; }
      if (ev.target.id === 'bn-lotu-r'){ LOTU.a = null; applyFocus(); return; }
      if (ev.target.id === 'bn-formak' && FOC){ formPop(ev.target, +FOC.slice(2)); return; }
      if (ev.target.id === 'bn-nreset' && FOC){ delete c.pisuak[FOC]; touch(); refresh(); return; }
      if (ev.target.id === 'bn-noff' && FOC){ c.pisuak[FOC] = 0; touch(); refresh(); return; }
    });
    bd.addEventListener('input', function(ev){
      if (ev.target.id === 'bn-lkw' && HAUT){ var ab = HAUT.split('>'); setLotura(ab[0], ab[1], +ev.target.value); $('#bn-lkw-o').textContent = fmt(+ev.target.value); touch(); refresh({ bidea:false }); }
      else if (ev.target.id === 'bn-npis' && FOC){ ctx().pisuak[FOC] = +ev.target.value; $('#bn-npis-o').textContent = fmt(+ev.target.value); touch(); refresh({ bidea:false }); }
    });
    bd.addEventListener('change', function(ev){ if (ev.target.id === 'bn-lkw' || ev.target.id === 'bn-npis') renderBidea(); });
    $('#bn-lotu').addEventListener('click', function(){ LOTU = LOTU ? null : { a:FOC && !/^c:/.test(FOC) ? FOC : null }; applyFocus(); });
    $('#bn-fok').addEventListener('click', function(){ FOC = null; HAUT = null; applyFocus(); });
    var pz = $('#bn-puzzle');
    pz.addEventListener('click', function(ev){
      var c = ctx(), row = ev.target.closest('.es-row');
      var act = ev.target.closest('[data-act]');
      if (act){
        var a = act.dataset.act, si = +(act.dataset.s != null ? act.dataset.s : (sel ? sel.s : 0));
        if (a === 'del'){ if (c.esaldiak[si].piezak.length && !confirm('¿Borrar la frase ' + (si + 1) + '?')) return; c.esaldiak.splice(si, 1); if (!c.esaldiak.length) c.esaldiak.push({ id:uid(), hizlaria:'', piezak:[] }); c.aukeratua = Math.min(c.aukeratua, c.esaldiak.length - 1); sel = null; }
        else if (a === 'up' && si > 0){ var t = c.esaldiak[si]; c.esaldiak[si] = c.esaldiak[si - 1]; c.esaldiak[si - 1] = t; c.aukeratua = si - 1; sel = null; }
        else if (a === 'down' && si < c.esaldiak.length - 1){ var t2 = c.esaldiak[si]; c.esaldiak[si] = c.esaldiak[si + 1]; c.esaldiak[si + 1] = t2; c.aukeratua = si + 1; sel = null; }
        else if (sel && (a === 'pl' || a === 'pr' || a === 'pd')) movePiece(a === 'pl' ? -1 : a === 'pr' ? 1 : 0);
        touch(); refresh(); renderTabs(); return;
      }
      var p = ev.target.closest('.pz');
      if (p){ var s2 = +p.dataset.s, p2 = +p.dataset.p; sel = (sel && sel.s === s2 && sel.p === p2) ? null : { s:s2, p:p2 }; c.aukeratua = s2; renderPuzzle(); var again = $('.pz.sel', pz); if (again) again.focus(); return; }
      if (row && !ev.target.closest('select')){ c.aukeratua = +row.dataset.s; sel = null; save(); renderPuzzle(); }
    });
    pz.addEventListener('change', function(ev){ if (ev.target.classList.contains('es-who')){ var s = ctx().esaldiak[+ev.target.dataset.s]; var v = ev.target.value; s.hizlaria = /^\d+$/.test(v) ? +v : v; touch(); renderAnalisia(); } });
    pz.addEventListener('keydown', function(ev){
      if (!sel || !ev.target.classList.contains('pz')) return;
      if (ev.key === 'ArrowLeft'){ ev.preventDefault(); movePiece(-1); }
      else if (ev.key === 'ArrowRight'){ ev.preventDefault(); movePiece(1); }
      else if (ev.key === 'Delete' || ev.key === 'Backspace'){ ev.preventDefault(); movePiece(0); }
      else return;
      touch(); refresh(); var f = $('.pz.sel', pz); if (f) f.focus();
    });
    /* arrastrar piezas entre posiciones y frases */
    var drag = null;
    pz.addEventListener('dragstart', function(ev){ var p = ev.target.closest('.pz'); if (!p) return; drag = { s:+p.dataset.s, p:+p.dataset.p }; ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', p.textContent); } catch (e) {} });
    pz.addEventListener('dragover', function(ev){ if (drag && ev.target.closest('.es-p')){ ev.preventDefault(); } });
    pz.addEventListener('drop', function(ev){
      var box = ev.target.closest('.es-p'); if (!drag || !box) return; ev.preventDefault();
      var c = ctx(), ts = +box.dataset.s, target = ev.target.closest('.pz'), tp = target ? +target.dataset.p : c.esaldiak[ts].piezak.length;
      var piece = c.esaldiak[drag.s].piezak.splice(drag.p, 1)[0];
      if (drag.s === ts && tp > drag.p) tp--;
      c.esaldiak[ts].piezak.splice(tp, 0, piece); c.aukeratua = ts; sel = null; drag = null; touch(); refresh(); renderTabs();
    });
    pz.addEventListener('dragend', function(){ drag = null; });
    $('#bn-plus').addEventListener('click', function(){ var c = ctx(); c.esaldiak.push({ id:uid(), hizlaria:'', piezak:[] }); c.aukeratua = c.esaldiak.length - 1; sel = null; touch(); renderPuzzle(); });
    $('#bn-prop').addEventListener('click', function(){ proposatu(null); });
    $('#bn-prop-z').addEventListener('click', function(){ proposatu('ezaugarria'); });
    $('#bn-prop-t').addEventListener('click', function(){ proposatu('tonua'); });
    $('#bn-chars').addEventListener('click', function(ev){ charPop(ev.currentTarget); });
    $('#bn-auxb').addEventListener('click', function(ev){ auxPop(ev.currentTarget); });
    $('#bn-clear').addEventListener('click', function(){ var c = ctx(); if (!confirm('¿Vaciar el puzzle de «' + c.izena + '»?')) return; c.esaldiak = [{ id:uid(), hizlaria:'', piezak:[] }]; c.aukeratua = 0; sel = null; touch(); refresh(); renderTabs(); });
    $('#bn-lib').addEventListener('click', function(){ if (window.LIBRETA) LIBRETA.open(); });
    $('#bn-json').addEventListener('click', jsonExport);
    $('#bn-copy').addEventListener('click', function(){ var t = redakzioa(ctx()).join('\n'); if (navigator.clipboard) navigator.clipboard.writeText(t).then(function(){ toast('Redacción copiada.'); }, function(){ toast('No se ha podido copiar.'); }); });
    document.addEventListener('keydown', function(ev){ if (ev.key !== 'Escape') return; if (pop) closePop(); else if (LOTU){ LOTU = null; applyFocus(); } else if (FOC){ FOC = null; HAUT = null; applyFocus(); } });
    document.addEventListener('click', function(ev){ if (pop && !pop.contains(ev.target) && !ev.target.closest('#bn-formak, #bn-chars, #bn-auxb, .bn-pop')) closePop(); }, true);
    if (window.ResizeObserver) new ResizeObserver(scheduleDraw).observe(net); else window.addEventListener('resize', scheduleDraw);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleDraw);
    window.addEventListener('storage', function(ev){ if (ev.key === KEY){ ST = load(); if (!ST.tt[ST.aktiboa]){ ST.aktiboa = Object.keys(ST.tt)[0]; resetNet(); } renderAll(); } });
  }
  function movePiece(d){
    var c = ctx(), s = c.esaldiak[sel.s];
    if (d === 0){ s.piezak.splice(sel.p, 1); sel = null; return; }
    var j = sel.p + d; if (j < 0 || j >= s.piezak.length) return;
    var t = s.piezak[sel.p]; s.piezak[sel.p] = s.piezak[j]; s.piezak[j] = t; sel.p = j;
  }

  /* ═════════ exportar ═════════ */
  /* la redacción con su red: el contexto, los nódulos encendidos, las conexiones a mano,
     cada palabra con su camino y cada pieza con su caso y su capa */
  function egitura(c){
    var sc = M.eszena(c.eszena), Ac = M.aktibatu(c), lot = c.loturak || [];
    geruzak();
    function lotMota(l){ var auto = /^x:/.test(l.a) ? Ac.auto[l.a + '>' + l.b] != null : (function(){ var m = /^w:(\d+)$/.exec(l.b), e = m ? M.byId[+m[1]] : null; return !!(e && M.PAR[e._i].indexOf(l.a) >= 0); })();
      return !+l.w ? 'moztua' : auto ? 'pisua aldatuta' : 'berria'; }
    var nodoak = Object.keys(M.NODES).filter(function(k){ return (Ac.a1[k] || 0) > .02 || c.pisuak[k] != null; }).map(function(k){ var n = M.NODES[k];
      return { id:k, izena:n.es, mota:n.kick, aktibazioa:+(Ac.a1[k] || 0).toFixed(2), pisua:c.pisuak[k] != null ? c.pisuak[k] : null,
        iturriak:(Ac.contrib[k] || []).map(function(x){ return etiketa('x:' + x.src, c) + (x.eskuz ? ' (eskuz ' + fmt(x.w) + ')' : ''); }) }; })
      .sort(function(a, b){ return b.aktibazioa - a.aktibazioa; });
    var hitzak = {}, ord = [];
    var esaldiak = c.esaldiak.filter(function(s){ return s.piezak.length; }).map(function(s){ var r = M.aztertu(s.piezak);
      return { hizlaria:s.hizlaria ? izenaDe(s.hizlaria) : null, testua:M.testua(s.piezak), akatsak:r.akatsak, talkak:r.talkak, oharrak:r.oharrak,
        laguntzailea:r.irakurketa ? M.FR_LBL[r.irakurketa.fr] + ' · ' + (r.irakurketa.ald === 'lehen' ? 'iragana' : 'orainaldia') : null,
        piezak:s.piezak.map(function(p){ var a = M.piezaAnalisia(p), k = p.kasua ? M.kasuGakoa(p) : null, t = k ? GT[k] : null;
          var e = typeof p.w === 'number' ? M.byId[p.w] : null;
          if (e){ if (!hitzak[e.id]){ hitzak[e.id] = { lema:e.eu, id:e.id, kategoria:M.kategoria(e), aktibazioa:+Ac.a2[e._i].toFixed(2),
              nodoak:Ac.gurasoak(e._i).filter(function(g){ return !g.moztua && (Ac.a1[g.n] || 0) > 0; }).map(function(g){ return M.NODES[g.n].es + (g.berria ? ' (eskuz)' : ''); }), formak:[] }; ord.push(e.id); }
            hitzak[e.id].formak.push(p.form + (k ? ' · ' + (M.CASE_LBL[k] || k) : '')); }
          return { hitza:a.form, lema:a.lema, id:a.id, kategoria:a.kategoria, kasua:a.kasua, zenbakia:a.zenb || null, atzizkia:a.atzizkia, funtzioa:a.funtzioa, jatorria:a.jatorria,
            geruza:t ? t.c : null, oinarria:t && t.p ? (M.CASE_LBL[t.p] || t.p) + ' ' + t.suf : null, kalkulatua:!!p.kalk }; }) }; });
    return { testuingurua:{ izena:c.izena, eszena:sc.eu, protagonista:izenaDe(c.prot), beste:c.beste ? izenaDe(c.beste) : null, papera:c.rola || null, denbora:c.denbora, unea:c.unea || null, ezaugarria:c.ezaugarria || null, tonua:c.tonua, mailak:c.mailak, atalasea:c.atalasea },
      sarea:{ nodoak:nodoak,
        loturak:lot.map(function(l){ return { nondik:etiketa(l.a, c), nora:etiketa(l.b, c), pisua:l.w, mota:lotMota(l) }; }),
        hitzak:ord.map(function(id){ return hitzak[id]; }) },
      esaldiak:esaldiak,
      iturria:'Hiztegia · Bakarka (bakarka-hiztegia.json), Kasuen zuhaitza y catálogo Buruko neurona (⚠ Claude)', sortua:new Date().toISOString().slice(0, 10) };
  }
  function jsonExport(){
    var c = ctx(), blob = new Blob([JSON.stringify(egitura(c), null, 2)], { type:'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'erredakzioa-' + c.izena.toLowerCase().replace(/[^a-z0-9ñ]+/g, '-').replace(/^-|-$/g, '') + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function setupLibreta(){
    if (!window.LIBRETA) return;
    LIBRETA.setup({
      maila:'Buruko neurona', key:'euskara-buruko-neurona-libreta',
      stats:function(){ var ids = Object.keys(ST.tt), n = 0, ok = 0; ids.forEach(function(id){ ST.tt[id].esaldiak.forEach(function(s){ if (s.piezak.length){ n++; if (!M.aztertu(s.piezak).akatsak.length) ok++; } }); });
        return [{ v:ids.length, l:'contextos creados' }, { v:n, l:'frases montadas' }, { v:ok + ' / ' + n, l:'frases sin errores de concordancia' }]; },
      sections:[{ id:'erredakzioak', icon:'🧠', eu:'Erredakzioak', title:'Redacciones del motor de creación',
        build:function(h){
          var out = [], n = 0;
          Object.keys(ST.tt).forEach(function(id){
            var c = ST.tt[id], E2 = egitura(c); if (!E2.esaldiak.length) return; n++;
            var t = E2.testuingurua;
            out.push('<div class="lb-card" style="break-inside:auto"><div style="break-inside:avoid"><div><b>' + h.esc(c.izena) + '</b> <span class="lb-note">' + h.esc([t.eszena, t.protagonista, t.beste, t.denbora, t.ezaugarria, t.tonua].filter(Boolean).join(' · ')) + '</span>' + h.mark('tt' + id, h.hash(JSON.stringify(E2.esaldiak))) + '</div>'
              + '<p style="margin:4px 0 6px">' + E2.esaldiak.map(function(s){ return h.esc(s.hizlaria ? s.hizlaria + ': «' + s.testua + '»' : s.testua); }).join('<br>') + '</p>'
              + '<p class="lb-note" style="margin:0 0 6px">Sarea: ' + h.esc(E2.sarea.nodoak.slice(0, 6).map(function(n){ return n.izena + ' ' + fmt(n.aktibazioa); }).join(' · ')) + (E2.sarea.loturak.length ? '<br>Conexiones a mano: ' + h.esc(E2.sarea.loturak.map(function(l){ return l.nondik + ' → ' + l.nora + (l.mota === 'moztua' ? ' (cortada)' : ' (' + fmt(l.pisua) + ')'); }).join(' · ')) : '') + '</p>' + '</div>'
              + '<table style="width:100%;border-collapse:collapse;font-size:8.5pt"><tr style="text-align:left"><th>hitza</th><th>lema</th><th>kat.</th><th>kasua</th><th>capa</th><th>zenb.</th><th>atzizkia</th><th>funtzioa</th></tr>'
              + E2.esaldiak.map(function(s){ return s.piezak.map(function(p){ return '<tr style="border-top:1px solid #ddd"><td><b>' + h.esc(p.hitza) + '</b></td><td>' + h.esc(p.lema) + '</td><td>' + h.esc(p.kategoria) + '</td><td>' + h.esc(p.kasua) + '</td><td>' + (p.geruza ? p.geruza + (p.kalkulatua ? '*' : '') : '') + '</td><td>' + h.esc(p.zenbakia || '') + '</td><td>' + h.esc(p.atzizkia) + '</td><td>' + h.esc(p.funtzioa) + '</td></tr>'; }).join(''); }).join('') + '</table>'
              + E2.esaldiak.filter(function(s){ return s.akatsak.length; }).map(function(s){ return '<p class="lb-note">✗ ' + h.esc(s.testua) + ': ' + h.esc(s.akatsak.join(' ')) + '</p>'; }).join('') + '</div>');
          });
          return { html:out.join(''), n:n + ' contextos' };
        } }]
    });
  }

  var tt = 0;
  function toast(m){ var t = $('#bn-toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(function(){ t.hidden = true; }, 2200); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
