/* ══ Armairua · Jokoa · orokorra: el motor de los juegos (sin DOM) ═══════════════════
   Saca las preguntas de JOKOA_DATA (armairua-jokoa-data.js, hecho con
   tools/jokoa/eraiki.mjs), las corrige y lleva la lista de preparación.

   · JOKOA_MOTORRA.sortu(D, { rnd }) → E
   · E.iragazi({ maila:'A1'|'A2'|'B1', iturria:'denak'|'mz'|'os'|'dok'|'bk' })
   · E.zenbat(jokoa, maila) · E.galdera(jokoa, maila, { fokua, saihestu })
   · E.zuzendu(galdera, erantzuna) → { ok, emaitzak? }
   · E.erregistratu(egoera, galdera, emaitza) · E.zerrenda(egoera) · E.ahulenak(egoera, n)

   Las preguntas salen de bancos ya montados en memoria, sin esperas: el motor
   no analiza nada en el navegador. Las opciones y los distractores salen de las
   tablas de formas del motor de armairua (⚠ Claude) que trae el fichero de datos.

   Dos juegos no salen de frases de las fuentes, o no solo de ellas:
   · Lokuzioak: la pieza (barre, zain), el auxiliar que piden (bizi naiz, maite
     dut, zain nago) y el caso de su complemento (amari deitu, lagunaren zain).
     Las frases reales van primero; las de Claude llevan cl = 2.
   · Hizkiak: una rueda con una pista por letra (palabra, verbo, número o forma
     declinada) que empieza por esa letra o la contiene. Toda la rueda es una
     sola pregunta: E.hizkia() corrige cada letra y E.zuzendu() la rueda entera.
     Cada letra tiene dos pistas, por orden (E.hzPista): otra letra que lleva la
     respuesta y, después, cuántas letras tiene, con las conocidas en su sitio.
   · Hizki-aukerak: la misma rueda con cuatro opciones por letra (E.hzAukerak):
     otras formas del mismo nombre, palabras del mismo tipo o números cercanos.
   · Azalpenak: la misma rueda con la definición de Egungo Euskararen Hiztegia
     (EEH · Ibon Sarasola, UPV/EHU · CC BY 4.0), tal cual y con la palabra tapada
     (▢▢▢). Pistas: 1 = una explicación fácil A1–A2 (⚠ Claude), 2 = cuántas letras.
     Debajo, la frase del banco elegida al montar los datos (D.J.az).
     E.azAnalisia(L) da la pista «🧠 Análisis»: clasificación, las claves de
     todas las acepciones del EEH, declinación o conjugación, Buruko neurona y
     la frase en piezas, con la palabra y su familia entre ⟦ ⟧ para taparlas.
   · Ordu Asmatu: la hora. Las reglas, las formas buenas y las trampas son las de
     armairua-orduak.js (window.ORDUAK: Euskaltzaindia, IVAP y las fichas del
     euskaltegi); las frases, las de D.J.or (tools/jokoa/orduak.mjs), cada una con
     la hora y el caso de su expresión. 0 = el reloj (Zer ordu da?), 1 = la forma
     en una frase real (con la parte del día o en cifras: 07:30ean) y 2 = escribir
     la hora digital con la parte del día, o la que falta en la frase. Etiquetas
     o:puntu|laurden|erdi|eta|gutxi|non|nondik|arte|zatiak|zifra (E.OR_EL).
   · Hitz bikiak (sinónimos), Alderantziz (antónimos) y Bikoteak (los dos, para
     emparejar): las parejas de D.J.hb (tools/jokoa/sinonimoak.mjs). Las del EEH
     (ant, «X ez dena», definición, ik) se revisaron a mano; las de Claude (cl,
     ⚠) son opuestos básicos que el EEH no marca, y solo salen con la fuente
     «Denak» o «Hiztegia». Ninguna trampa es pariente de la pregunta ni de la
     respuesta (hbIx: la familia de sinónimos, sus contrarios y lo que el EEH
     relaciona o comparte traducción). En los dos primeros: 0 = con el
     castellano, 1 = solo en euskera y con la trampa «de verdad» (el contrario o
     un sinónimo de la palabra), 2 = escribirla con la primera letra. Bikoteak:
     0 = de una clase, 1 = mezcladas con = y ↔, 2 = sin pista y con dos de más.
     Etiquetas h:s|a:izl|iz|ad|adb (E.HB_EL).
   En las ruedas, E.hzAzalpena(L) explica cada letra: la pregunta, el caso y
   el número, la forma con su raíz y, si la palabra sale en el banco, una frase
   con sus piezas y las líneas Tiempo, Sintaxis y Léxico de Hitz-motorra.

   Txapeldun (la macro partida): E.txapelduna({ jokoak, maila, n, gaiak }) → { plan,
   falta, jokoak }. maila es 0|1|2, 'nahasia' o 'goraka' (por tercios); gaiak son
   temas (k:caso, c:tipo de palabra, t:tiempo, f:marco del auxiliar) que se reparten
   por turnos, cada uno en un juego que tenga preguntas de ese tema (en las ruedas,
   al menos 40 palabras). E.txGaiak(gaiak) → { tema: [juegos] }.

   El progreso es una lista de comprobación para preparar el examen, sin puntos ni
   insignias: cada elemento (caso, tiempo, marco del auxiliar, persona, destreza de
   frase), cada campo de vocabulario por nivel y cada fuente queda sin empezar (⬜),
   en marcha (◐) o dominado (✓).
   ════════════════════════════════════════════════════════════════════════ */
(function(root){
  'use strict';

  var JOKOAK = [
    { id:'lotu', eu:'Lotu', es:'empareja', ic:'🔗', mailak:['Palabras por tema', 'Forma ↔ caso', 'Auxiliar ↔ personas'] },
    { id:'osatu', eu:'Osatu', es:'rellena el hueco', ic:'✍️', mailak:['La palabra que falta', 'La terminación (elige)', 'La terminación (escribe)'] },
    { id:'zein', eu:'Zein da?', es:'elige la buena', ic:'🎯', mailak:['Palabras', 'Frases', 'La correcta entre trampas'] },
    { id:'ordena', eu:'Ordenatu', es:'ordena la frase', ic:'🔀', mailak:['3–4 palabras', '5–6 palabras', '7–10 palabras'] },
    { id:'egia', eu:'Egia ala gezurra?', es:'¿verdadero o falso?', ic:'⚖️', mailak:['Palabras', 'Frases', '¿Dice lo mismo?'] },
    { id:'sailkatu', eu:'Sailkatu', es:'¿qué caso? · ¿dónde se oye?', ic:'🗂️', mailak:['Forma suelta', 'En la frase', 'Su función'], mailakEgoera:['Parte del libro', 'Situación (mismo bloque)', 'Situación (todo el libro)'] },
    { id:'denbora', eu:'Denbora-makina', es:'el tiempo del verbo', ic:'⏳', berria:1, mailak:['El aspecto', 'Verbo + auxiliar', 'Escribe el verbo'] },
    { id:'ispilua', eu:'Ispilua', es:'el auxiliar como espejo', ic:'🪞', berria:1, mailak:['Con las personas', 'Con el castellano', 'Escribe el auxiliar'] },
    { id:'zuhaitza', eu:'Zuhaitza bete', es:'cada forma a su hoja', ic:'🌳', berria:1, mailak:['Con la familia marcada', 'Familia y hoja', 'Familia, hoja y número'] },
    { id:'adarra', eu:'Adarra aukeratu', es:'construye la forma', ic:'🌿', berria:1, mailak:['Elige la hoja', 'Familia y hoja', 'Todo, también el número'] },
    { id:'puzzlea', eu:'Neurona-puzzlea', es:'monta la frase pieza a pieza', ic:'🧠', berria:1, mailak:['Ordena las piezas', 'Forma y orden', 'Con piezas que sobran'] },
    { id:'lokuzioak', eu:'Lokuzioak', es:'barre egin, zain egon: pieza, auxiliar y caso', ic:'🧩', berria:1, mailak:['Gurpila: la pieza que falta', 'Laguntzailea: el auxiliar que piden', 'Kasua: el caso del complemento'] },
    { id:'hizkiak', eu:'Hizkiak', es:'la rueda de letras', ic:'🔤', berria:1, mailak:['Palabras y números', 'Con formas declinadas', 'Todo, y más «contiene»'] },
    { id:'hizkiaukerak', eu:'Hizki-aukerak', es:'la rueda de letras con 4 opciones', ic:'🎯', berria:1, mailak:['Palabras y números', 'Con formas declinadas', 'Todo, y más «contiene»'] },
    { id:'azalpenak', eu:'Azalpenak', es:'la rueda de definiciones (EEH)', ic:'📖', berria:1, mailak:['Empieza por la letra', 'A veces «contiene»', 'Más «contiene»'] },
    { id:'orduak', eu:'Ordu Asmatu', es:'adivina la hora', ic:'🕐', berria:1, mailak:['Zer ordu da? · el reloj', 'Zer ordutan? · en la frase', 'Idatzi · escribe la hora'] },
    { id:'sinonimoak', eu:'Hitz bikiak', es:'sinónimos: elige la buena', ic:'🤝', berria:1, mailak:['Con el castellano', 'Solo en euskera, con trampa', 'Escribe el sinónimo'] },
    { id:'antonimoak', eu:'Alderantziz', es:'antónimos: elige la buena', ic:'☯️', berria:1, mailak:['Con el castellano', 'Solo en euskera, con trampa', 'Escribe el contrario'] },
    { id:'bikoteak', eu:'Bikoteak', es:'sinónimos y antónimos: empareja', ic:'👫', berria:1, mailak:['Solo sinónimos o solo antónimos', 'Mezclados, con = y ↔', 'Sin pista y con dos de más'] }
  ];
  var BYID = {}; JOKOAK.forEach(function(j){ BYID[j.id] = j; });
  var MAILA_N = { A1:1, A2:2, B1:3 };
  var ASP = { partizipioa:1, burutugabea:2, geroa:3 };
  var TENSE = { oa:['partizipioa', 'orain'], oh:['burutugabea', 'orain'], ge:['geroa', 'orain'], le:['partizipioa', 'lehen'], lh:['burutugabea', 'lehen'] };
  var PL = { '1s':'ni', '2s':'zu', '3s':'hura', '1p':'gu', '2p':'zuek', '3p':'haiek' };
  var PNORK = { '1s':'nik', '2s':'zuk', '3s':'hark', '1p':'guk', '2p':'zuek', '3p':'haiek' };
  var PNORI = { '1s':'niri', '2s':'zuri', '3s':'hari', '1p':'guri', '2p':'zuei', '3p':'haiei' };
  var FR_LBL = { nor:'NOR', nork:'NOR-NORK', nori:'NOR-NORI', dio:'NOR-NORI-NORK' };
  var ZENB_LBL = { sg:'singular', pl:'plural', mg:'sin determinante', '':'nombre propio' };
  // casos naturales en una forma suelta, según lo que es la palabra (⚠ Claude): seres vivos, sitios, tiempo, cosas y nombres de lugar
  var BIZI = { nor:1, nork:1, nori:1, noren:1, norekin:1, norentzat:1, norengan:1, norengana:1, norengandik:1 };
  var TOKI = { nor:1, noren:1, norekin:1, non:1, nongo:1, nondik:1, nora:1, norako:1, zerez:1, rik:1 };
  var DENB = { nor:1, noren:1, non:1, nongo:1, norako:1 };
  var GAUZA = { nor:1, noren:1, norekin:1, rik:1 };
  var LEKU = { non:1, nongo:1, nondik:1, nora:1, norako:1 };
  var TOKI_EREMU = { hiri:1, nat:1, lan:1, etx:1, kult:1 };
  function kasuOnak(t){ if (t[3] === 'lek') return LEKU; if (t[4]) return BIZI; if (t[5] === 'den') return DENB; return TOKI_EREMU[t[5]] ? TOKI : GAUZA; }
  var MASTER_N = 5, MASTER_R = 0.8, BITS = 8;
  // Hizkiak: las letras de la rueda (sin c, q, v, w, y), los casos de Ertaina y el peso de cada tipo de pista por nivel
  var HZ_LETRAK = 'abdefghijklmnoprstuxz'.split('');
  var HZ_K1 = { nork:1, nori:1, noren:1, norekin:1, norentzat:1, non:1, nondik:1, nora:1 };
  var HZ_W = [{ iz:5, ad:3, zenb:2 }, { iz:4, ad:3, zenb:1.5, kasu:3 }, { iz:3, ad:3, zenb:1.5, kasu:4 }];
  var HZ_BADU = [0, 0.25, 0.45];
  // Hitz bikiak, Alderantziz y Bikoteak: la clase de pareja (nombre, castellano, signo), el tipo de palabra y los elementos de la lista
  var HB_ZER = { s:['sinonimoa', 'sinónimo', '='], a:['aurkakoa', 'antónimo', '↔'] };
  var HB_KAT = { iz:'izena', izl:'izenondoa', ad:'aditza', adb:'adberbioa' };
  var HB_EL = [['s:izl', 'Sinonimoak · izenondoak', 'adjetivos: polit = eder, labur = motz'], ['s:iz', 'Sinonimoak · izenak', 'sustantivos: haur = ume, duda = zalantza'],
    ['s:ad', 'Sinonimoak · aditzak', 'verbos: bukatu = amaitu, aurkitu = topatu'], ['s:adb', 'Sinonimoak · adberbioak', 'adverbios: ondo = ongi, maiz = sarri'],
    ['a:izl', 'Aurkakoak · izenondoak', 'adjetivos: handi ↔ txiki, merke ↔ garesti'], ['a:iz', 'Aurkakoak · izenak', 'sustantivos: egun ↔ gau, ezker ↔ eskuin'],
    ['a:ad', 'Aurkakoak · aditzak', 'verbos: igo ↔ jaitsi, ireki ↔ itxi'], ['a:adb', 'Aurkakoak · adberbioak', 'adverbios: goiz ↔ berandu, gora ↔ behera']];
  // Lokuzioak · Gurpila: palabras del castellano que no cuentan para decidir si dos lokuzioak significan lo mismo
  var ES_STOP = { estar:1, ser:1, tener:1, hacer:1, con:1, algo:1, alguien:1, por:1, para:1, del:1, los:1, las:1, una:1, uno:1 };

  function lc(s){ return String(s == null ? '' : s).toLowerCase(); }
  function norm(s){ return lc(s).replace(/[’']/g, "'").replace(/[¿?¡!.,;:«»"“”…]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function cap(s){ s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function hash(s){ var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function caseOf(g){ g = String(g || ''); if (g === 'mg.nor') return 'mugagabe'; return g.indexOf('.') >= 0 ? g.split('.')[1] : g; }
  function zenbOf(g){ g = String(g || ''); return g.indexOf('.') >= 0 ? g.split('.')[0] : ''; }

  function sortu(D, opts){
    opts = opts || {};
    var rnd = opts.rnd || Math.random;
    function pick(a){ return a[Math.floor(rnd() * a.length)]; }
    function shuffle(a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function sample(a, n){ return shuffle(a).slice(0, n); }

    // ── catálogo
    var KAS = {}, KAS_ORD = [];
    D.EL.kasuak.forEach(function(c){ KAS[c[0]] = { id:c[0], eu:c[1], qw:c[2], fam:c[3], geruza:c[4], tipo:c[5], short:c[6], key:c[7] }; KAS_ORD.push(c[0]); });
    var FAM = {}; D.EL.familiak.forEach(function(f){ FAM[f[0]] = { id:f[0], eu:f[1], kasuak:f[2], desc:f[3] }; });
    var ROLE = {}; D.EL.rolak.forEach(function(r){ ROLE[r[0]] = { id:r[0], eu:r[1], es:r[2] }; });
    var TENS = {}; D.EL.denborak.forEach(function(t){ TENS[t[0]] = { id:t[0], eu:t[1], es:t[2], ex:t[3] }; });
    var EREMU = {}; D.EL.eremuak.forEach(function(e){ EREMU[e[0]] = { id:e[0], eu:e[1], es:e[2] }; });
    var GKI = {}; D.GK.forEach(function(g, i){ GKI[g] = i; });

    // ── tablas de formas
    var FTC = [];
    function dec(lem, s){
      if (s === 0 || s == null) return null;
      var bad = false; if (s.charAt(0) === '!'){ bad = true; s = s.slice(1); }
      var m = /^(\d+)~([\s\S]*)$/.exec(s);
      return { f: m ? lem.slice(0, lem.length - (+m[1])) + m[2] : lem + s, bad: bad };
    }
    function formak(ti){
      if (FTC[ti]) return FTC[ti];
      var t = D.FT[ti], out = [];
      (t[6] || []).forEach(function(s, i){ var d = dec(t[0], s); if (d) out.push({ g:D.GK[i], f:d.f, bad:d.bad, k:caseOf(D.GK[i]), z:zenbOf(D.GK[i]) }); });
      return (FTC[ti] = out);
    }
    function forma(ti, g){ var x = formak(ti).filter(function(o){ return o.g === g; })[0]; return x ? x.f : null; }
    function readings(ti, f){ f = lc(f); return formak(ti).filter(function(o){ return lc(o.f) === f; }); }
    // otras formas del mismo nombre: primero de la misma familia y del mismo número
    function besteFormak(ti, f, k, z, n){
      var fam = KAS[k] ? KAS[k].fam : '', seen = {}, out = [];
      seen[lc(f)] = 1;
      var c = formak(ti).filter(function(o){ return !o.bad && !seen[lc(o.f)] && o.k !== 'mugagabe'; });
      c = shuffle(c).sort(function(a, b){
        function sc(o){ return (KAS[o.k] && KAS[o.k].fam === fam ? 0 : 2) + (o.z === z ? 0 : 1); }
        return sc(a) - sc(b);
      });
      for (var i = 0; i < c.length && out.length < n; i++){ if (seen[lc(c[i].f)]) continue; seen[lc(c[i].f)] = 1; out.push(c[i]); }
      return out;
    }

    // ── frases y piezas
    function S(si){ var s = D.S[si]; return { eu:s[0], es:s[1], cl:s[2], i:s[3], p:s[4], m:s[5], z:s[6], lab:s[7] }; }
    function piezak(si){ return D.A[si] || null; }
    function pk(p){ return String(p[1]).replace('+', ''); }
    function isPl(p){ return String(p[1]).indexOf('+') >= 0; }
    // la frase como fichas: [{t, p, mark, blank}] con formas cambiadas si hace falta
    function tokens(si, o){
      o = o || {};
      var a = piezak(si);
      if (!a) return D.S[si][0].split(/\s+/).map(function(t){ return { t:t, p:'' }; });
      return a.map(function(p, j){
        var t = o.rep && o.rep[j] != null ? o.rep[j] : p[0];
        if (o.rep && o.rep[j] != null && /^[A-ZÁÉÍÓÚÑ]/.test(p[0])) t = cap(t);
        return { t:t, p:p[4], mark: o.mark === j || (o.marks && o.marks.indexOf(j) >= 0), blank: o.blank === j || (o.blanks && o.blanks.indexOf(j) >= 0), j:j };
      });
    }
    function testua(si, o){ var s = tokens(si, o).map(function(x){ return x.t + x.p; }).join(' '); return cap(s); }
    function axOf(p){ return p && p[1] === 'aux' && typeof p[3] === 'number' && p[3] >= 0 ? D.AX[p[3]] : null; }
    function mirror(x){ if (!x) return ''; var o = []; if (x[5]) o.push('NORK ' + PNORK[x[5]]); if (x[6]) o.push('NORI ' + PNORI[x[6]]); if (x[4]) o.push('NOR ' + PL[x[4]]); return o.join(' · '); }
    function auxTags(x){ if (!x) return []; var t = ['f:' + x[1]]; if (x[4]) t.push('p:' + x[4]); if (x[5]) t.push('p:' + x[5]); if (x[6]) t.push('p:' + x[6]); return t; }
    var AXF = {}; D.AX.forEach(function(x, i){ (AXF[lc(x[0])] = AXF[lc(x[0])] || []).push(i); });

    // ── filtros
    var F = { maila:'A2', iturria:'denak' };
    var CACHE = {};
    function okLv(m){ return (MAILA_N[m] || 3) <= (MAILA_N[F.maila] || 3); }
    function group(si){ return D.I[D.S[si][3]][2]; }
    function okS(si){ return okLv(D.S[si][5]) && (F.iturria === 'denak' || group(si) === F.iturria); }
    var DOKW = null;
    function okV(vi){
      var v = D.V[vi]; if (!okLv(v[5]) || !v[1]) return false;
      if (F.iturria === 'denak') return true;
      if (F.iturria === 'dok'){
        if (!DOKW){ DOKW = {}; D.SW.forEach(function(ws, si){ if (group(si) === 'dok') ws.forEach(function(w){ DOKW[w] = 1; }); }); }
        return !!DOKW[vi];
      }
      return v[6] === F.iturria;
    }
    var FTG = null;   // tablas de nombres que salen en las frases de cada grupo
    function okFT(ti){
      var t = D.FT[ti]; if (!okLv(t[2])) return false;
      if (F.iturria === 'denak' || F.iturria === 'bk') return true;
      if (!FTG){ FTG = { mz:{}, os:{}, dok:{} }; D.A.forEach(function(a, si){ if (a) a.forEach(function(p){ if (p.length > 5 && p[1] !== 'aditza') FTG[group(si)][p[5]] = 1; }); }); }
      return !!FTG[F.iturria][ti];
    }
    function egoeraModua(){ return F.iturria === 'mz' || F.iturria === 'os'; }

    // ── etiquetas de la lista
    function wkey(vi){ var v = D.V[vi]; return v[3] + ':' + v[0]; }
    function sTags(si){ var t = ['i:' + D.I[D.S[si][3]][0], 's:' + hash(D.S[si][0])]; (D.SW[si] || []).forEach(function(vi){ t.push('w:' + vi); }); return t; }

    // ── semillas de cada juego: se montan una vez por filtro y se guardan
    function pool(g, lv){
      var key = g + ':' + lv + ':' + F.maila + ':' + F.iturria + (g === 'sailkatu' && egoeraModua() ? ':eg' : '');
      if (CACHE[key]) return CACHE[key];
      var out = [];
      var fn = POOLS[g]; if (fn) out = fn(lv) || [];
      return (CACHE[key] = out);
    }
    function sentPieces(test){
      var out = [];
      D.A.forEach(function(a, si){ if (!a || !okS(si)) return; a.forEach(function(p, j){ if (test(p, j, a, si)) out.push([si, j]); }); });
      return out;
    }
    function caseSeeds(uniqueOnly, needEs){
      return sentPieces(function(p, j, a, si){
        if (p.length < 6 || p[1] === 'aditza') return false;
        if (needEs && !D.S[si][1]) return false;
        if (uniqueOnly && readings(p[5], p[0]).length !== 1) return false;
        return !!KAS[pk(p)];
      }).map(function(x){ var p = D.A[x[0]][x[1]]; return { si:x[0], j:x[1], k:pk(p), z: isPl(p) ? 'pl' : zOfPiece(p), tags:['k:' + pk(p)].concat(sTags(x[0])) }; });
    }
    function zOfPiece(p){
      var r = readings(p[5], p[0]).filter(function(o){ return o.k === pk(p); });
      return r.length ? r[0].z : '';
    }
    // formas sueltas naturales (seres vivos, cosas, lugares) de una sola lectura
    var SOLO = null;
    function soloAll(){
      if (SOLO) return SOLO;
      SOLO = [];
      D.FT.forEach(function(t, ti){
        var ok = kasuOnak(t);
        formak(ti).forEach(function(o){
          if (o.bad || o.g === 'mg.nor' || o.g === 'nor' || !ok[o.k] || !KAS[o.k]) return;
          if (readings(ti, o.f).length !== 1) return;
          SOLO.push({ ti:ti, f:o.f, k:o.k, z:o.z, g:o.g });
        });
      });
      return SOLO;
    }
    function soloSeeds(){ return soloAll().filter(function(x){ return okFT(x.ti); }).map(function(x){ return { ti:x.ti, f:x.f, k:x.k, z:x.z, tags:['k:' + x.k] }; }); }

    // ── Ordu Asmatu: las reglas (window.ORDUAK, armairua-orduak.js) y las frases con horas (D.J.or)
    // J.or.E: [eu, es, cl, fuente, página, horas[[i, forma, zatia, h, m, kasua, h24]], cifras[[i, texto, h24, m, kasua]], clave, laburra]
    function OR(){ return root.ORDUAK || null; }
    function orJ(){ return (D.J && D.J.or && D.J.or.E) ? D.J.or : null; }
    var OR_EL = [['puntu', 'Ordu osoak', 'en punto · ordu bata, hirurak, laurak'], ['laurden', 'Eta laurden', 'y cuarto · laurak eta laurden, lau eta laurdenak'],
      ['erdi', 'Eta erdiak', 'y media · hiru eta erdiak (no *hirurak eta erdiak)'], ['eta', 'Eta + minutuak', 'hasta la media · bostak eta hamar'],
      ['gutxi', 'Gutxi', 'pasada la media · zortziak hogei gutxi'], ['non', 'Zer ordutan?', 'a las… · seietan, seiak eta bostean'],
      ['nondik', 'Ordutik ordura', 'de… a… · bederatzietatik ordu bietara'], ['arte', 'Arte', 'hasta las… · zazpiak arte'],
      ['zatiak', 'Eguneko zatiak', 'goizaldeko, goizeko, eguerdiko, arratsaldeko, gaueko'], ['zifra', 'Zifretan', '07:30ean, 09:00etan, 01:00ean']];
    // los minutos que salen: de cinco en cinco; desde A2, también los sueltos hasta y media (07:12, 10:23)
    function orMinOk(m){ return m % 5 === 0 || (F.maila !== 'A1' && m < 30); }
    function orTags(h, m, kasua, extra){ var x = OR().formak(h, m, kasua); var t = ['o:' + x.mota]; if (kasua !== 'nor') t.push('o:' + (kasua === 'nora' ? 'nondik' : kasua)); return t.concat(extra || []); }
    function orGroup(ei){ var J = orJ(); return J.I[J.E[ei][3]][2]; }
    function orOkE(ei){ return F.iturria === 'denak' || orGroup(ei) === F.iturria; }
    // el nivel de una frase: A1 cortas con «Zer ordu da?» o «Zer ordutan?»; A2 hasta 14 palabras; B1 el resto
    function orMaila(e, kasua, zf){ var n = e[0].split(/\s+/).length; if (!zf && n <= 9 && (kasua === 'nor' || kasua === 'non')) return 'A1'; return n <= 14 ? 'A2' : 'B1'; }
    // las horas de las frases de una fuente (para el reloj y la hora digital cuando se elige una fuente)
    function orOrduak(){
      var J = orJ(), out = [];
      J.E.forEach(function(e, ei){ if (!orOkE(ei)) return; e[5].forEach(function(o){ out.push([o[3], o[4], o[6]]); }); e[6].forEach(function(z){ out.push([OR().h12(z[2]), z[3], z[2]]); }); });
      return out;
    }
    // la expresión con la parte del día delante (goizeko zortzietan): dónde empieza
    function orHasi(e, o){ var pre = e[0].slice(0, o[0]), mm = /(\S+)\s+$/.exec(pre); return o[2] && mm && lc(mm[1]) === o[2] ? mm.index : o[0]; }
    var OR_ERED = null;     // la fila de Mintzamena u Ostalaritza con esa hora y ese caso: el modelo oficial
    function orEredua(h, m, kasua, ei){
      var J = orJ(); if (!J) return null;
      if (!OR_ERED){ OR_ERED = {}; J.E.forEach(function(e, i){ var g = J.I[e[3]][2]; if (g !== 'mz' && g !== 'os') return; e[5].forEach(function(o){ var k = o[3] + ':' + o[4] + ':' + o[5]; if (OR_ERED[k] == null || (e[8] && !J.E[OR_ERED[k]][8])) OR_ERED[k] = i; }); }); }
      var i = OR_ERED[h + ':' + m + ':' + kasua]; if (i == null || i === ei) return null;
      var x = J.E[i]; return { eu:x[0], es:x[1], src:J.I[x[3]][1], p:x[4] };
    }
    function orArauak(mota, kasua, extra){
      var A = OR().ARAUAK, ks = [mota].concat(kasua && kasua !== 'nor' ? [kasua] : [], extra || []), it = [], seen = {};
      var tx = ks.map(function(k){ var a = A[k]; a.it.forEach(function(x){ if (!seen[x]){ seen[x] = 1; it.push(x); } }); return '*' + a.eu + '* ' + a.es; });
      return { azalpena:tx.join(' '), arauak:it.join(' · ') };
    }
    function orPad(m){ return (m < 10 ? '0' : '') + m; }
    function orBesteak(onak, ok){ var n = OR().nrm(ok); return onak.filter(function(f){ return OR().nrm(f) !== n; }).map(cap); }
    // una parte del día que no vale a esa hora (para la trampa)
    var OR_ZBESTE = { goizaldeko:['arratsaldeko', 'gaueko'], goizeko:['arratsaldeko', 'gaueko'], eguerdiko:['gaueko', 'goizeko'], arratsaldeko:['goizeko', 'gaueko'], arratseko:['goizeko', 'eguerdiko'], iluntzeko:['goizeko'], gaueko:['goizeko', 'eguerdiko'] };
    function orZatiTranpa(h24){ var Z = OR().zatiak(h24), c = OR_ZBESTE[Z.kanon].filter(function(z){ return Z.onak.indexOf(z) < 0; }); return c.length ? pick(c) : null; }

    var POOLS = {
      lotu: function(lv){
        if (lv === 0){
          var gs = [];
          D.G.forEach(function(g, gi){
            if (F.iturria !== 'denak' && F.iturria !== 'dok' && g[1] !== F.iturria) return;
            if (F.iturria === 'dok') return;
            var ws = g[2].filter(okV); if (distinctPairs(ws).length >= 5) gs.push({ g:gi, label:g[0], ws:distinctPairs(ws), tags:[] });
          });
          if (F.iturria === 'dok' || !gs.length){
            var by = {}; D.V.forEach(function(v, vi){ if (okV(vi)) (by[v[4]] = by[v[4]] || []).push(vi); });
            Object.keys(by).forEach(function(f){ var ws = distinctPairs(by[f]); if (ws.length >= 5) gs.push({ g:-1, label:(EREMU[f] ? EREMU[f].eu : f), ws:ws, tags:[] }); });
          }
          return gs;
        }
        if (lv === 1){ var s = soloSeeds(); var ks = {}; s.forEach(function(x){ ks[x.k] = 1; }); return Object.keys(ks).length >= 5 ? s : []; }
        return D.AX.map(function(x, i){ return i; }).filter(function(i){ var x = D.AX[i]; return !x[7] && AXF[lc(x[0])].length === 1 && (F.maila !== 'A1' || x[2] === 'orain'); }).map(function(i){ return { ax:i, tags:auxTags(D.AX[i]) }; });
      },
      osatu: function(lv){
        if (lv === 0){
          var out = [];
          if (F.iturria === 'denak' || F.iturria === 'mz') D.J.mz.forEach(function(m, mi){ out.push({ mz:mi, tags:['x:esanahia', 'i:' + D.I[m[4]][0]] }); });
          if (F.iturria !== 'mz' && F.iturria !== 'bk'){
            caseSeeds(true, true).forEach(function(x){ if (group(x.si) !== 'mz' && swapOptions(x).length >= 2){ x.tags = ['x:esanahia'].concat(sTags(x.si)); x.swap = 1; out.push(x); } });
          }
          return out;
        }
        return caseSeeds(false, true).filter(function(x){ return lv === 2 || besteFormak(D.A[x.si][x.j][5], D.A[x.si][x.j][0], x.k, x.z, 2).length === 2; });
      },
      zein: function(lv){
        if (lv === 0) return D.V.map(function(v, vi){ return vi; }).filter(okV).map(function(vi){ return { vi:vi, tags:['w:' + vi, 'x:esanahia'] }; });
        if (lv === 1) return sentSeeds(2, 7).map(function(si){ return { si:si, tags:['x:esanahia'].concat(sTags(si)) }; });
        return D.J.var.filter(function(v){ return v[1].length >= 2 && okS(v[0]); }).map(function(v){ return { si:v[0], vs:v[1], tags:['x:zuzena'].concat(sTags(v[0])) }; });
      },
      egia: function(lv){
        if (lv === 0) return D.V.map(function(v, vi){ return vi; }).filter(okV).map(function(vi){ return { vi:vi, tags:['w:' + vi, 'x:esanahia'] }; });
        if (lv === 1) return sentSeeds(2, 14).map(function(si){ return { si:si, tags:['x:esanahia'].concat(sTags(si)) }; });
        return D.J.var.filter(function(v){ return okS(v[0]); }).map(function(v){ return { si:v[0], vs:v[1], tags:['x:zuzena'].concat(sTags(v[0])) }; });
      },
      ordena: function(lv){
        var lo = [3, 5, 7][lv], hi = [4, 6, 10][lv], out = [];
        D.S.forEach(function(s, si){
          if (!s[1] || !okS(si)) return;
          var t = s[0].replace(/^[¿¡]/, '');
          if (/[,;:()\/«»"“”—–\d…]|\.\.\./.test(t) || /[.?!]\s/.test(t)) return;
          var n = t.split(/\s+/).length;
          if (n >= lo && n <= hi) out.push({ si:si, tags:['x:ordena'].concat(sTags(si)) });
        });
        return out;
      },
      sailkatu: function(lv){
        if (egoeraModua()){
          return D.S.map(function(s, si){ return si; }).filter(function(si){ var s = D.S[si]; return s[6] >= 0 && okS(si) && s[0].split(' ').length >= 3 && s[0].split(' ').length <= 16; })
            .map(function(si){ return { si:si, z:D.S[si][6], tags:['x:egoera'].concat(sTags(si)) }; });
        }
        if (lv === 0) return soloSeeds();
        if (lv === 1) return caseSeeds(true, false);
        return D.J.rol.filter(function(r){ return okS(r[0]); }).map(function(r){ var p = D.A[r[0]][r[1]]; return { si:r[0], j:r[1], k:pk(p), r:r[2], tags:['x:funtzioa', 'k:' + pk(p)].concat(sTags(r[0])) }; });
      },
      denbora: function(lv){
        return D.J.den.filter(function(d){ return okS(d[0]) && (lv === 2 || d[3] !== 'si') && (lv !== 1 || (d[2] === d[1] + 1 && combos(d).length >= 3)); })
          .map(function(d){ var ax = d[2] >= 0 ? axOf(D.A[d[0]][d[2]]) : axOf(D.A[d[0]][d[1]]); return { si:d[0], vj:d[1], aj:d[2], t:d[3], tags:['t:' + d[3]].concat(lv === 1 || d[3] === 'si' ? auxTags(ax) : [], sTags(d[0])) }; });
      },
      ispilua: function(lv){
        return sentPieces(function(p, j, a){
          var x = axOf(p); if (!x || x[7] || AXF[lc(x[0])].length !== 1) return false;
          return a.filter(function(q){ return q[1] === 'aux'; }).length === 1;
        }).filter(function(s){ return lv === 2 || ispOptions(s[0], s[1], lv).length >= 3; }).filter(function(s){ return lv !== 1 || D.S[s[0]][1]; })
          .map(function(s){ return { si:s[0], j:s[1], tags:auxTags(axOf(D.A[s[0]][s[1]])).concat(sTags(s[0])) }; });
      },
      zuhaitza: function(lv){ return caseSeeds(true, false).filter(function(x){ return lv < 2 || x.z; }); },
      adarra: function(lv){ return caseSeeds(false, true).filter(function(x){ return x.k !== 'mugagabe' && (lv < 2 || x.z); }); },
      puzzlea: function(lv){
        return D.J.puz.filter(function(p){ return okS(p[0]) && (lv < 2 || p[1].length >= 1); }).map(function(p){
          var ks = []; D.A[p[0]].forEach(function(q){ if (q.length > 5 && q[1] !== 'aditza' && KAS[pk(q)]) ks.push('k:' + pk(q)); });
          return { si:p[0], dec:p[1], esc:p[2], tags:['x:ordena'].concat(ks, sTags(p[0])) };
        });
      },
      // Gurpila: las lokuzioak del Hiztegia (con otra fuente, las que salen en sus frases) · Laguntzailea: frases reales y de Claude · Kasua: de Claude
      lokuzioak: function(lv){
        var LK = D.J.lok.L, out = [], all = F.iturria === 'denak' || F.iturria === 'bk';
        if (lv === 0){
          LK.forEach(function(L, li){
            if (L[3] === 'nori' || !okLv(L[2])) return;
            if (!all && L[9].split('|').indexOf(F.iturria) < 0) return;
            out.push({ lk:li, tags:lokTags(li) });
            if (lokPieza(L[4]).length > 1) out.push({ lk:li, rev:1, tags:lokTags(li) });   // lo egin / lo egon: ¿qué verbo?
          });
          return out;
        }
        if (lv === 1){
          D.J.lok.lag.forEach(function(x, i){
            if (x[1] >= 0){ if (!okS(x[1])) return; }
            else if (!all || !okLv(LK[x[0]][2])) return;
            out.push({ lg:i, tags:lokTags(x[0]).concat(auxTags(D.AX[x[3]]), x[1] >= 0 ? sTags(x[1]) : []) });
          });
          return out;
        }
        if (!all) return out;
        D.J.lok.kas.forEach(function(x, i){ if (okLv(LK[x[0]][2]) && okLv(D.FT[x[1]][2])) out.push({ ks:i, tags:['x:erregimena', 'k:' + caseOf(x[2])].concat(lokTags(x[0])) }); });
        return out;
      },
      // Hizki-aukerak: las mismas pistas que Hizkiak
      hizkiaukerak: function(lv){ return pool('hizkiak', lv); },
      // Azalpenak: las palabras con definición del EEH (D.J.az.L: [palabra, definición, pista fácil, etiqueta, frase, forma])
      azalpenak: function(lv){
        var out = [];
        ((D.J.az && D.J.az.L) || []).forEach(function(z, ai){ if (okV(z[0])) out.push({ c:'az', vi:z[0], ai:ai, a:D.V[z[0]][0], tags:['w:' + z[0]] }); });
        hzIndex(out);
        return out;
      },
      // Ordu Asmatu: 0 = el reloj · 1 = la forma en una frase real (o en cifras) · 2 = escribir (la hora digital o la que falta en la frase)
      // grp: el tipo de pregunta (en 0, la clase de hora); se elige primero el grupo y luego la pregunta
      orduak: function(lv){
        var O = OR(), J = orJ(), out = [], seen = {};
        if (!O || !J || F.iturria === 'bk') return out;
        function addC(h, m){ h = O.h12(h); var k = h + ':' + m; if (seen[k] || !O.badago(m) || !orMinOk(m)) return; seen[k] = 1; var x = O.formak(h, m, 'nor'); out.push({ oid:'c' + k, t:'erlojua', h:h, m:m, grp:x.mota, tags:orTags(h, m, 'nor') }); }
        if (lv === 0){
          if (F.iturria === 'denak'){ for (var h = 1; h <= 12; h++) for (var m = 0; m < 60; m++) addC(h, m); }
          else orOrduak().forEach(function(x){ addC(x[0], x[1]); });
          return out;
        }
        J.E.forEach(function(e, ei){
          if (!orOkE(ei)) return;
          e[5].forEach(function(o, oi){
            if (!O.formak(o[3], o[4], o[5]) || !okLv(orMaila(e, o[5]))) return;
            if (lv === 1 && e[8] && o[5] === 'nor') return;       // las filas cortas de «Zer ordu da?» son el reloj del nivel 0
            var z = lv === 1 && o[2] && o[6] != null;              // en 1, si la frase dice la parte del día, se elige también
            out.push({ oid:'e' + ei + '.' + oi, t:'esaldia', ei:ei, oi:oi, z:z ? 1 : 0, grp: lv === 1 ? 'e:' + (o[5] === 'nora' ? 'nondik' : o[5]) : 'e', tags:orTags(o[3], o[4], o[5], z ? ['o:zatiak'] : []) });
          });
          if (lv === 1 && F.maila !== 'A1') e[6].forEach(function(z, zi){
            if (!O.zifra(z[2], z[3], z[4]) || !okLv(orMaila(e, z[4], true))) return;
            out.push({ oid:'z' + ei + '.' + zi, t:'zifra', ei:ei, zfi:zi, grp:'zifra', tags:['o:zifra'].concat(z[4] !== 'non' ? ['o:nondik'] : []) });
          });
        });
        if (lv === 2){
          var ks = F.maila === 'A1' ? ['nor'] : ['nor', 'non'];
          function addD(h24, m){ ks.forEach(function(k){ var key = h24 + ':' + m + ':' + k; if (seen[key] || !O.badago(m) || !orMinOk(m) || !O.formak(h24, m, k)) return; seen[key] = 1; out.push({ oid:'d' + key, t:'digitala', h24:h24, m:m, kasua:k, grp:'d:' + k, tags:orTags(h24, m, k, ['o:zatiak']) }); }); }
          if (F.iturria === 'denak'){ for (var h24 = 0; h24 < 24; h24++) for (var m2 = 0; m2 < 60; m2++) addD(h24, m2); }
          else orOrduak().forEach(function(x){ if (x[2] != null) addD(x[2], x[1]); });
        }
        return out;
      },
      // Hizkiak: cada pista posible; la rueda se monta con ellas al pedir la pregunta
      hizkiak: function(lv){
        var out = [];
        D.V.forEach(function(v, vi){
          if ((v[3] !== 'iz' && v[3] !== 'ad') || !okV(vi) || !/^[a-zñ]{2,}$/.test(v[0]) || lc(v[1]).indexOf(v[0]) >= 0) return;
          out.push({ c:v[3], vi:vi, a:v[0], tags:['w:' + vi] });
        });
        D.J.hiz.zenb.forEach(function(z, zi){
          var n = z[0];
          if (lv === 0 && !(n <= 20 || (n % 10 === 0 && n <= 100) || n === 1000)) return;
          if (lv === 1 && n > 100 && n !== 1000) return;
          out.push({ c:'zenb', zi:zi, a:z[1], tags:zenbTags(z[1]) });
        });
        if (lv > 0) D.FT.forEach(function(t, ti){
          if (!okFT(ti) || !t[1]) return;
          var ok = kasuOnak(t);
          formak(ti).forEach(function(o){
            if (o.bad || !ok[o.k] || o.k === 'nor' || o.g === 'mg.nor' || !KAS[o.k] || /[\s-]/.test(o.f) || lc(o.f) === lc(t[0])) return;
            if (lv === 1 && (!HZ_K1[o.k] || (o.z && o.z !== 'sg'))) return;
            if (readings(ti, o.f).length !== 1) return;
            out.push({ c:'kasu', ti:ti, g:o.g, a:o.f, kk:o.k, z:o.z, tags:['k:' + o.k] });
          });
        });
        hzIndex(out);     // el índice por letras, ya: así la rueda sale al momento
        return out;
      }
    };
    // ── Lokuzioak: etiquetas, piezas con más de un verbo (lo egin / lo egon) y sinónimos
    var LOKP = null;
    function lokPieza(p){
      if (!LOKP){ LOKP = {}; D.J.lok.L.forEach(function(L, li){ if (L[4]) (LOKP[L[4]] = LOKP[L[4]] || []).push(li); }); }
      return LOKP[p] || [];
    }
    function lokTags(li){ var L = D.J.lok.L[li]; return ['l:' + L[3]].concat(L[6] >= 0 ? ['w:' + L[6]] : []); }
    function esW(s){ return lc(s).replace(/\(.*?\)/g, ' ').split(/[^a-záéíóúñü]+/).filter(function(w){ return w.length > 2 && !ES_STOP[w]; }); }
    function lokSin(A, B){
      if (D.J.lok.sin.some(function(g){ return g.indexOf(A[4]) >= 0 && g.indexOf(B[4]) >= 0; })) return true;
      var wb = esW(B[1]); return esW(A[1]).some(function(w){ return wb.indexOf(w) >= 0; });
    }
    var MARKO_EX = { nor:'naiz', nork:'dut', nori:'zait', dio:'diot' };
    function lokAzal(L){
      var fr = L[7].split('|'), ex;
      if (L[3] === 'egon') ex = 'con egon: ' + L[4] + ' nago, ' + L[4] + ' zaude…';
      else if (L[3] === 'nori') ex = fr.map(function(f){ return FR_LBL[f] + ' (… ' + MARKO_EX[f] + ')'; }).join(' · ');
      else ex = fr.map(function(f){ return FR_LBL[f] + ': ' + (L[5] === 'izan' ? L[4] : L[0]) + ' ' + MARKO_EX[f]; }).join(' · ');
      return '*' + L[0] + '* = ' + L[1] + '. ' + ex + '.';
    }
    // ── Hizkiak: pistas por letra
    var ZENBV = null;
    function zenbTags(a){ if (!ZENBV){ ZENBV = {}; D.V.forEach(function(v, vi){ if (v[3] === 'zenb') ZENBV[lc(v[0])] = vi; }); } return ZENBV[lc(a)] != null ? ['w:' + ZENBV[lc(a)]] : []; }
    function hzN(s){ return norm(s).replace(/\s+/g, ''); }
    function hzIndex(P){
      if (P._hz) return P._hz;
      var ix = { hasi:{}, badu:{} };
      P.forEach(function(sd, i){
        var a = hzN(sd.a), f = a.charAt(0), seen = {}, h = ix.hasi[f] || (ix.hasi[f] = {});
        (h[sd.c] = h[sd.c] || []).push(i); seen[f] = 1;
        for (var k = 1; k < a.length; k++){ var ch = a.charAt(k); if (seen[ch]) continue; seen[ch] = 1; var b = ix.badu[ch] || (ix.badu[ch] = {}); (b[sd.c] = b[sd.c] || []).push(i); }
      });
      return (P._hz = ix);
    }
    var ESV = null;     // otras palabras con la misma traducción: también valen si cumplen la letra
    function hzBesteak(v){
      if (!ESV){ ESV = {}; D.V.forEach(function(w, wi){ var k = w[3] + '|' + norm(w[1]); (ESV[k] = ESV[k] || []).push(wi); }); }
      return (ESV[v[3] + '|' + norm(v[1])] || []).map(function(wi){ return D.V[wi][0]; });
    }
    function hzArau(l, arau, a){ a = hzN(a); return arau === 'hasi' ? a.charAt(0) === l : a.indexOf(l) >= 0; }
    // Azalpenak: la palabra y su familia tapadas en la definición (la misma raíz que no puede salir en la pista fácil, tools/jokoa/azalpenak-lib.mjs)
    var AZ_ATZ = /^(|a|ak|an|ra|ko|tik|rekin|ren|ri|k|rik|z)$/;
    function azEstali(def, w){
      w = lc(w); var r = w.length <= 3 ? w : w.slice(0, Math.max(4, w.length - 2)), short = w.length <= 3;
      return String(def).replace(/[a-zñü]+/gi, function(t){ var x = lc(t); return x.indexOf(r) === 0 && (!short || AZ_ATZ.test(x.slice(r.length))) ? '▢▢▢' : t; });
    }
    function hzLetra(l, arau, sd){
      var o = { l:l, arau:arau, c:sd.c, tags:sd.tags || [] };
      if (sd.c === 'iz' || sd.c === 'ad'){
        var v = D.V[sd.vi]; o.q = v[1]; o.eu = v[0]; o.es = v[1]; o.cl = v[2]; o.vi = sd.vi;
        o.ok = [v[0]].concat(hzBesteak(v).filter(function(w){ return lc(w) !== lc(v[0]) && hzArau(l, arau, w); }));
      } else if (sd.c === 'az'){
        var w = D.V[sd.vi], za = D.J.az.L[sd.ai];
        o.eu = w[0]; o.es = w[1]; o.cl = w[2]; o.vi = sd.vi; o.ai = sd.ai; o.kat = w[3];
        o.q = azEstali(za[1], w[0]); o.def = za[1]; o.lag = za[2]; o.etik = za[3];
        o.ok = [w[0]].concat(hzBesteak(w).filter(function(x){ return lc(x) !== lc(w[0]) && hzArau(l, arau, x); }));
      } else if (sd.c === 'zenb'){
        var z = D.J.hiz.zenb[sd.zi]; o.q = String(z[0]); o.eu = z[1]; o.es = String(z[0]); o.ok = [z[1]]; o.zi = sd.zi;
      } else {
        var t = D.FT[sd.ti]; o.q = t[0]; o.sub = KAS[sd.kk].qw + (sd.z ? ' · ' + ZENB_LBL[sd.z] : ''); o.eu = sd.a; o.es = t[1]; o.cl = 1; o.k = sd.kk; o.ok = [sd.a]; o.ti = sd.ti; o.g = sd.g; o.z = sd.z || '';
      }
      // la letra de la 1.ª pista: otra que también lleva la respuesta, elegida ya al montar la rueda (si la letra vuelve, la pista es la misma)
      var bes = []; hzN(o.eu).split('').forEach(function(ch){ if (ch !== l && bes.indexOf(ch) < 0) bes.push(ch); });
      o.x = bes.length ? pick(bes) : '';
      return o;
    }
    // las dos pistas de una letra, por orden: 1 = otra letra que lleva · 2 = cuántas letras tiene, con la de la regla y la de la 1.ª en su sitio
    function hzPista(L, n){
      if (L.c === 'az'){     // Azalpenak: 1 = la pista fácil · 2 = cuántas letras, con la de la regla en su sitio
        var az = { lag: n >= 1 ? L.lag : '' };
        if (n >= 2){ az.hitzak = String(L.eu).trim().split(/\s+/).map(function(w){ return w.split('').map(function(ch){ return lc(ch) === L.l ? ch : ''; }); }); az.luzera = hzN(L.eu).length; }
        return az;
      }
      var out = { x: L.x || '' };
      if (n >= 2){
        var known = {}; known[L.l] = 1; if (L.x) known[L.x] = 1;
        out.hitzak = String(L.eu).trim().split(/\s+/).map(function(w){ return w.split('').map(function(ch){ return known[lc(ch)] ? ch : ''; }); });
        out.luzera = hzN(L.eu).length;
      }
      return out;
    }

    // ── Hizki-aukerak: tres opciones falsas por letra, del mismo tipo y, si se puede, con la misma regla de la letra
    // · forma declinada: otras formas del mismo nombre (primero de la misma familia y número); el mismo caso en otro número
    //   solo si la pregunta dice el número, y en Ertaina solo los casos de Ertaina en singular
    // · palabra: otras del mismo tipo, primero del mismo campo, sin la misma traducción ni una palabra del castellano en común
    // · número: los más cercanos
    function hzAukerak(P, L, lv){
      var okN = {}, seen = {}, out = [];
      L.ok.forEach(function(o){ okN[hzN(o)] = 1; }); seen[hzN(L.eu)] = 1;
      function add(f, info){ var n = hzN(f); if (out.length >= 3 || !n || seen[n] || okN[n]) return; seen[n] = 1; out.push({ f:f, info:info }); }
      function rule(f){ return hzArau(L.l, L.arau, f); }
      function fill(c, f, info){ [true, false].forEach(function(strict){ c.forEach(function(x){ if (!strict || rule(f(x))) add(f(x), info(x)); }); }); }
      if (L.c === 'kasu'){
        var c = besteFormak(L.ti, L.eu, L.k, L.z, 60).filter(function(o){
          if (!KAS[o.k] || /[\s-]/.test(o.f) || (!L.z && o.k === L.k)) return false;
          return lv !== 1 || ((HZ_K1[o.k] || o.k === 'nor') && (!o.z || o.z === 'sg'));
        });
        // cada trampa con todas sus lecturas: dutxak es NORK singular y también NOR plural
        fill(c, function(o){ return o.f; }, function(o){ return { irak: readings(L.ti, o.f).filter(function(r){ return KAS[r.k]; }).map(function(r){ return { k:r.k, z:r.z }; }) }; });
      } else if (L.c === 'zenb'){
        var n0 = +L.q, Z = D.J.hiz.zenb.filter(function(z){ return z[0] !== n0 && (lv > 0 || z[0] <= 20 || (z[0] % 10 === 0 && z[0] <= 100) || z[0] === 1000) && (lv !== 1 || z[0] <= 100 || z[0] === 1000); });
        Z = shuffle(Z).sort(function(a, b){ return Math.abs(a[0] - n0) - Math.abs(b[0] - n0); });
        fill(Z, function(z){ return z[1]; }, function(z){ return { n:z[0] }; });
      } else {
        var v0 = D.V[L.vi], w0 = esW(v0[1]), ix = hzIndex(P);
        var okv = function(v){ if (lc(v[0]) === lc(v0[0]) || norm(v[1]) === norm(v0[1])) return false; var w = esW(v[1]); return !w.some(function(x){ return w0.indexOf(x) >= 0; }); };
        var inf = function(v){ return { es:decap(v[1]), cl:v[2] }; }, wf = function(v){ return v[0]; };
        // las de la misma letra y tipo salen del índice de la rueda (rápido); si no llegan a tres, al azar del mismo tipo
        var cand = shuffle(((ix[L.arau][L.l] || {})[L.c]) || []).map(function(i){ return D.V[P[i].vi]; }).filter(okv);
        fill(cand.filter(function(v){ return v[4] === v0[4]; }), wf, inf); fill(cand, wf, inf);
        if (out.length < 3){
          var byC = P._byC || (P._byC = {}), all = byC[L.c] || (byC[L.c] = P.filter(function(sd){ return sd.c === L.c; }));
          for (var tr = 0; tr < 300 && out.length < 3 && all.length; tr++){ var v = D.V[pick(all).vi]; if (okv(v)) add(v[0], inf(v)); }
        }
      }
      return out;
    }

    // ── explicación de una letra (las dos ruedas): la pregunta, el caso y el número, la forma con su raíz, las formas
    // básicas de la palabra y, si sale en el banco de frases, una frase con su análisis completo
    var VES = null;
    function decap(s){ s = String(s || ''); return /^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
    function vEs(lem, c){
      if (!VES){ VES = {}; D.V.forEach(function(v){ var k = lc(v[0]); if (!VES[v[3] + '|' + k]) VES[v[3] + '|' + k] = v; if (!VES['*|' + k]) VES['*|' + k] = v; }); }
      var v = VES[(c || '*') + '|' + lc(lem)] || VES['*|' + lc(lem)]; return v ? decap(String(v[1]).split(/[;(]/)[0].trim()) : '';
    }
    var FTL = null, VTL = null;
    function ftOf(w){ if (!FTL){ FTL = {}; D.FT.forEach(function(t, ti){ if (t[3] === 'iz' && FTL[lc(t[0])] == null) FTL[lc(t[0])] = ti; }); } return FTL[lc(w)]; }
    function vtOf(w){ if (!VTL){ VTL = {}; D.VT.forEach(function(v, i){ if (VTL[lc(v[0])] == null) VTL[lc(v[0])] = i; }); } return VTL[lc(w)]; }
    function erroa(lem, f){ var i = 0; while (i < lem.length && i < f.length && lc(lem.charAt(i)) === lc(f.charAt(i))) i++; return { oina:f.slice(0, i), amaiera:f.slice(i) }; }
    function zenbZatiak(n, txt){
      if (n < 21 || n > 99 || n % 20 === 0) return null;
      var w = String(txt).split(/\s+/); if (w.length < 2 || !/ta$/.test(w[0])) return null;
      return [{ n:n - n % 20, eu:w[0].slice(0, -2) }, { lot:'ta' }, { n:n % 20, eu:w.slice(1).join(' ') }];
    }
    function hzAzalpena(L){
      var o = { c:L.c, eu:L.eu };
      if (L.c === 'az'){
        o.azalpena = { def:L.def, lag:L.lag, etik:L.etik, es:L.es, cl:L.cl, kat:L.kat };
        o.esaldia = azEsaldia(L);
        return o;
      }
      if (L.c === 'kasu'){
        var t = D.FT[L.ti], K = KAS[L.k], r = erroa(t[0], L.eu);
        o.kasua = { k:L.k, eu:K.eu, qw:K.qw, tipo:K.tipo, short:K.short, key:K.key, rol: ROLE[L.k] ? ROLE[L.k].es : '', z:L.z, zenb: ZENB_LBL[L.z] || '',
          lema:t[0], es:t[1], oina:r.oina, amaiera:r.amaiera,
          taula: L.z ? ['sg', 'pl', 'mg'].map(function(z){ return { z:z, lbl:ZENB_LBL[z], f:forma(L.ti, z + '.' + L.k) }; }).filter(function(x){ return x.f; }) : [] };
      } else if (L.c === 'iz'){
        var ti = ftOf(L.eu); o.izena = { es:L.es, cl:L.cl, sg: ti != null ? forma(ti, 'sg.nor') : '', pl: ti != null ? forma(ti, 'pl.nor') : '' };
      } else if (L.c === 'ad'){
        var vi = vtOf(L.eu), vt = vi != null ? D.VT[vi] : null;
        o.aditza = { es:L.es, cl:L.cl, part: vt ? vt[1] : '', burutugabea: vt ? vt[2] : '', geroa: vt ? vt[3] : '' };
      } else if (L.c === 'zenb'){
        o.zenbakia = { n:+L.q, zatiak: zenbZatiak(+L.q, L.eu) };
      }
      o.esaldia = hzEsaldia(L);
      return o;
    }
    // la frase: primero la que lleva la misma forma, luego las del filtro elegido, con verbo y de 4 a 10 palabras
    var PZL = null, PZT = null, AXV = null;
    function pzIndex(){
      PZL = {}; PZT = {}; AXV = {};
      D.A.forEach(function(a, si){ if (!a) return; a.forEach(function(p, j){
        if (p[1] === 'aux'){ var x = axOf(p); if (x && x[7]) (AXV[lc(x[7])] = AXV[lc(x[7])] || []).push([si, j]); return; }
        if (p.length > 5 && p[1] !== 'aditza') (PZT[p[5]] = PZT[p[5]] || []).push([si, j]);
        var lem = lc(p[2] || ''); if (lem) (PZL[(p[1] === 'aditza' ? 'ad|' : 'iz|') + lem] = PZL[(p[1] === 'aditza' ? 'ad|' : 'iz|') + lem] || []).push([si, j]);
      }); });
    }
    function hzEsaldia(L){
      if (!PZL) pzIndex();
      var w = lc(L.eu), cand = [];      // [si, [piezas de la palabra], 0 = misma forma]
      if (L.c === 'kasu') (PZT[L.ti] || []).forEach(function(x){ cand.push([x[0], [x[1]], lc(D.A[x[0]][x[1]][0]) === w ? 0 : 1]); });
      else if (L.c === 'iz'){ var ti = ftOf(w); (PZL['iz|' + w] || []).concat(ti != null ? PZT[ti] || [] : []).forEach(function(x){ cand.push([x[0], [x[1]], 0]); }); }
      else if (L.c === 'ad') (PZL['ad|' + w] || []).concat(AXV[w] || []).forEach(function(x){ cand.push([x[0], [x[1]], 0]); });
      else if (L.c === 'zenb'){
        var ws = w.split(/\s+/);
        D.A.forEach(function(a, si){ if (!a) return; for (var j = 0; j + ws.length <= a.length; j++){ var okk = true; for (var q = 0; q < ws.length; q++) if (lc(a[j + q][0]) !== ws[q]){ okk = false; break; } if (okk){ var m = []; for (q = 0; q < ws.length; q++) m.push(j + q); cand.push([si, m, 0]); break; } } });
      }
      if (!cand.length) return null;
      var best = null, bs = 1e9;
      cand.forEach(function(x){
        var si = x[0], a = D.A[si], n = a.length, verb = a.some(function(p){ return p[1] === 'aux' || p[1] === 'aditza'; });
        var sc = x[2] * 100 + (okS(si) ? 0 : 50) + (verb ? 0 : 20) + (n < 4 ? 4 - n : n > 10 ? n - 10 : 0) * 2 + (D.S[si][1] ? 0 : 30);
        if (sc < bs || (sc === bs && si < best[0])){ bs = sc; best = x; }
      });
      var s = S(best[0]);
      var mp = D.A[best[0]][best[1][0]], ir = L.c === 'kasu' && best[2] ? readings(L.ti, mp[0]).filter(function(r){ return r.k === pk(mp); })[0] : null;
      return { si:best[0], eu:s.eu, es:s.es, marks:best[1], berdina: best[2] === 0, forma: mp[0], fk: ir ? ir.k : (KAS[pk(mp)] ? pk(mp) : ''), fz: ir ? ir.z : (isPl(mp) ? 'pl' : ''),
        info:sinfo(best[0]), lerroak:esaldiLerroak(best[0], best[1][0]) };
    }
    // Azalpenak: la frase ya elegida al montar los datos; con piezas si la frase está troceada, si no el texto con la palabra marcada
    function azEsaldia(L){
      var z = D.J.az.L[L.ai], si = z[4], f = lc(z[5]), a = D.A[si], s = S(si), j = -1;
      if (a) a.forEach(function(p, k){ if (j < 0 && lc(p[0]).split(/[^a-zñü]+/).indexOf(f) >= 0) j = k; });
      var o = { si:si, eu:s.eu, es:s.es, forma:z[5], berdina: f === lc(L.eu), info:sinfo(si) };
      if (a && j >= 0){ o.marks = [j]; o.lerroak = esaldiLerroak(si, j); }
      else { o.marks = []; o.lerroak = []; o.testua = 1; }
      return o;
    }
    // ── Azalpenak · 🧠 Análisis: todo lo que el motor sabe de la palabra, para verlo como pista ANTES de contestar.
    // Los textos llevan la palabra y su familia entre ⟦ ⟧ (la página las tapa: ▢▢▢; al contestar, las marca).
    // · sailkapena: tipo, campo, nivel, clasificación del Hiztegia (Desplazamiento, aux. nor…) y si es un ser vivo;
    // · eeh: las claves de todas las acepciones del EEH (etiqueta, notas de uso, remisiones), frecuencia y cabecera;
    // · deklinabidea: las formas por familias de Kasuen zuhaitza, con la raíz aparte (oin) y la terminación (atz);
    //   izenondoa: mugatua, plurala, -ago, -en(a), -egi; aditza: marco del auxiliar, aspectos y los cinco tiempos;
    // · neurona: escenas y patrones de Buruko neurona y palabras del mismo campo (la red);
    // · esaldia: la frase del banco en piezas con la palabra tapada y las líneas Tiempo, Sintaxis y Léxico.
    function azZatitu(w, f){ var a = lc(w), b = lc(f), i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return { f:f, oin: i >= 2 ? f.slice(0, i) : '', atz: i >= 2 ? f.slice(i) : f }; }
    function azMk(txt, w, extra){
      w = lc(w); var r = w.length <= 3 ? w : w.slice(0, Math.max(4, w.length - 2)), short = w.length <= 3, ex = {};
      (extra || []).forEach(function(x){ if (x) ex[lc(x)] = 1; });
      return String(txt).replace(/[a-zñü]+/gi, function(t){ var x = lc(t); return ex[x] || (x.indexOf(r) === 0 && (!short || AZ_ATZ.test(x.slice(r.length)))) ? '⟦' + t + '⟧' : t; });
    }
    // las formas regulares de un nombre común de cosa sin tabla (hz.meta.rules.noun, ⚠ Claude): con vocal, en -a (se funde) y con consonante
    function azDeklinatu(w){
      var a = /a$/.test(w), C = !/[aeiou]$/.test(w), b = a ? w.slice(0, -1) : w, out = [];
      var sg = { nor:'a', nork:'ak', nori:'ari', noren:'aren', norekin:'arekin', norentzat:'arentzat', zerez:'az', non: C ? 'ean' : 'an', nongo: C ? 'eko' : 'ko', nondik: C ? 'etik' : 'tik', nora: C ? 'era' : 'ra', norako: C ? 'erako' : 'rako' };
      var pl = { nor:'ak', nork:'ek', nori:'ei', noren:'en', norekin:'ekin', norentzat:'entzat', zerez:'ez', non:'etan', nongo:'etako', nondik:'etatik', nora:'etara', norako:'etarako' };
      var mg = { rik: C ? 'ik' : 'rik', non: C ? 'etan' : 'tan', nongo: C ? 'etako' : 'tako', nondik: C ? 'etatik' : 'tatik', nora: C ? 'etara' : 'tara' };
      Object.keys(sg).forEach(function(k){ out.push(['sg.' + k, (a && /^a/.test(sg[k]) ? b : w) + sg[k]]); });
      Object.keys(pl).forEach(function(k){ out.push(['pl.' + k, (a ? b : w) + pl[k]]); });
      out.push(['mg.nor', w]); Object.keys(mg).forEach(function(k){ out.push(['mg.' + k, w + mg[k]]); });
      return out;
    }
    var AZ_FO_ADI = ['partizipioa · participio', 'burutugabea · imperfectivo', 'geroa · futuro', 'aditz-izena · nombre verbal'];
    var AZ_FO_IZL = ['mugatua · con artículo', 'plurala · plural', 'konparatiboa · más…', 'superlatiboa · el más…', 'gehiegizkoa · demasiado…'];
    function azAnalisia(L){
      var z = D.J.az.L[L.ai], x = z[6] || {}, v = D.V[z[0]], w = v[0], c = v[3], o = {};
      var TX = D.J.az.tax || {};
      // el campo y la clasificación también se tapan: «Familia eta pertsonak», «Al, omen, ote, ere…» llevan la palabra
      o.sailkapena = { kat:c, eremua: EREMU[v[4]] && v[4] !== c ? [azMk(EREMU[v[4]].eu, w), azMk(EREMU[v[4]].es, w)] : null, maila:v[5], bizi: !!x.bz,
        tax: (x.t || []).filter(function(k){ return TX[k]; }).map(function(k){ return [k, azMk(TX[k][0], w), azMk(TX[k][1], w)]; }), etik:z[3] };
      var gk = x.gk || { a:[] };
      o.eeh = { m: gk.m || null, b: gk.b || null, h:x.h, n:x.n,
        a: gk.a.map(function(r){ return { h:r[0], n:r[1], tag:r[2], def:r[3], oh:r[4] || [], hau: r[0] === x.h && r[1] === x.n }; }) };
      // la declinación: tabla del banco (D.FT), formas del Hiztegia o las reglas del curso (dkr)
      var fs = x.ti != null ? formak(x.ti).filter(function(f){ return !f.bad; }).map(function(f){ return [f.g, f.f]; }) : x.dk ? x.dk : x.dkr ? azDeklinatu(lc(w)) : [];
      if (fs.length){
        var by = {}, ondo = x.ti != null ? kasuOnak(D.FT[x.ti]) : (x.bz ? BIZI : GAUZA);
        fs.forEach(function(p){
          var g = p[0], k = caseOf(g), zz = zenbOf(g) || 'sg'; if (g === 'mg.nor') { k = 'mugagabe'; zz = 'mg'; }
          if (!KAS[k]) return;
          var row = by[k] || (by[k] = { k:k, eu:KAS[k].eu, qw:KAS[k].qw, fam:KAS[k].fam, tipo:KAS[k].tipo, ondo: !!ondo[k] });
          if (!row[zz]) row[zz] = azZatitu(w, p[1]);
        });
        o.deklinabidea = { iturria: x.ti != null ? 'taula' : x.dkr ? 'arauak' : 'hiztegia',
          familiak: D.EL.familiak.map(function(f){ return { id:f[0], eu:f[1], desc:f[3], kasuak: f[2].filter(function(k){ return by[k]; }).map(function(k){ return by[k]; }) }; }).filter(function(f){ return f.kasuak.length; }) };
      }
      if (c === 'izl' && x.fo) o.izenondoa = x.fo.map(function(f, i){ return f ? { lbl:AZ_FO_IZL[i], zat:azZatitu(w, f) } : null; }).filter(Boolean);
      if (c === 'ad'){
        var fr = (x.fr || []).filter(function(f){ return FR_LBL[f]; }), fo = x.fo || [], ad = { fr: fr.map(function(f){ return [f, FR_LBL[f]]; }), sint: !!x.sn };
        ad.formak = fo.map(function(f, i){ return f ? { lbl:AZ_FO_ADI[i], zat:azZatitu(w, f) } : null; }).filter(Boolean);
        var f0 = fr[0] || (/\bda\b/.test(z[3]) ? 'nor' : /\bdu\b/.test(z[3]) ? 'nork' : '');
        function ax3(fr1, ald){ var r = D.AX.filter(function(a){ return a[1] === fr1 && a[2] === ald && a[4] === '3s' && !a[7] && (fr1 === 'nor' || fr1 === 'nori' ? !a[5] : a[5] === '3s') && (fr1 === 'nori' || fr1 === 'dio' ? a[6] === '3s' : !a[6]); })[0]; return r ? r[0] : ''; }
        if (f0 && fo[0]){
          ad.marko = [f0, FR_LBL[f0]];
          ad.denborak = ['oa', 'oh', 'ge', 'le', 'lh'].map(function(t){
            var asp = TENSE[t][0], vf = asp === 'partizipioa' ? fo[0] : asp === 'burutugabea' ? fo[1] : fo[2];
            return vf ? { t:t, eu:TENS[t] ? TENS[t].eu : t, es:TENS[t] ? TENS[t].es : '', zat:azZatitu(w, vf), aux:ax3(f0, TENSE[t][1]) } : null;
          }).filter(Boolean);
        }
        o.aditza = ad;
      }
      // Buruko neurona: escenas, patrones (verbo + marco + hueco) y el campo
      var ESZ = D.EL.eszenak, sg = function(k){ var r = o.deklinabidea; if (!r) return null; var hit = null; r.familiak.forEach(function(f){ f.kasuak.forEach(function(q){ if (q.k === k && q.sg) hit = q.sg; }); }); return hit; };
      o.neurona = {
        eszenak: (x.ne || []).map(function(n){ var s = ESZ[n[0]] || []; return { eu:s[1], es:s[2], how:n[1] }; }),
        ereduak: (x.er || []).map(function(r){ var s = ESZ[r[0]] || [];
          if (r[2] === 'v') return { eszena:s[1], fr:r[1], frl:FR_LBL[r[1]], mota:'v', obj:r[3], lek:r[4] };
          if (r[2] === 'o') return { eszena:s[1], fr:r[1], frl:FR_LBL[r[1]], mota:'o', v:r[3], k: r[1] === 'nori' ? 'nor' : 'nor', zat: sg('nor') };
          return { eszena:s[1], fr:r[1], frl:FR_LBL[r[1]], mota:'lek', v:r[3], k:r[2], zat: sg(r[2]) };
        }),
        eremukoak: []
      };
      var cand = [];
      D.V.forEach(function(u, ui){ if (ui !== z[0] && u[4] === v[4] && u[3] === c && lc(u[0]) !== lc(w) && okLv(u[5]) && /^[a-zñ]+$/i.test(u[0]) && !azMk(u[0], w).match(/⟦/)) cand.push(u[0]); });
      var seen = {}; cand = cand.filter(function(u){ if (seen[lc(u)]) return false; seen[lc(u)] = 1; return true; });
      cand.sort(function(a, b){ return hash(w + a) < hash(w + b) ? -1 : 1; });
      o.neurona.eremukoak = cand.slice(0, 8);
      // la frase, con la palabra tapada (la misma que sale al contestar)
      var S1 = azEsaldia(L), a = D.A[S1.si] || null, forma = S1.forma;
      o.esaldia = { si:S1.si, testua: S1.testua ? azMk(S1.eu, w, [forma]) : '', marks:S1.marks,
        // la pieza de la palabra: la raíz tapada y la terminación a la vista (eguerdi|an); en compuestos y grupos (laranja-zumo,
        // Arratsalde on) se tapa solo la palabra, y si no se encuentra, la pieza entera
        piezak: a ? a.map(function(p, j){
          var mk = S1.marks.indexOf(j) >= 0, zt = mk ? azZatitu(w, p[0]) : null, t = '';
          if (mk && !zt.oin){ t = azMk(p[0], w, [forma]); if (t.indexOf('⟦') < 0) t = '⟦' + p[0] + '⟧'; zt = null; }
          else if (!mk) t = azMk(p[0], w, [forma]);
          return { p:p, mk:mk, zat:zt, t:t };
        }) : null,
        lerroak: (S1.lerroak || []).map(function(l){
          var t = l[1];
          if (l[0] === 'Léxico') t = t.split(' · ').filter(function(it){ var lem = lc(it.split(' = ')[0]); return lem !== lc(w) && lem !== lc(forma); }).join(' · ');
          return [l[0], azMk(t, w, [forma])];
        }).filter(function(l){ return l[1]; }),
        src: S1.info };
      return o;
    }
    // las líneas de Hitz-motorra: Tiempo (tiempo y marco del auxiliar), Sintaxis (función de cada caso) y Léxico (lema = castellano)
    function tenseOf(asp, ald){ var r = null; Object.keys(TENSE).forEach(function(tt){ if (TENSE[tt][0] === asp && TENSE[tt][1] === ald) r = tt; }); return r; }
    // con dos verbos en la frase, cuenta el más cercano a la palabra (fj) y su auxiliar (detrás, o delante con «ez»)
    function esaldiLerroak(si, fj){
      var a = D.A[si] || [], li = [], aux = null, vb = null, neg = false, vj = -1, bd = 1e9;
      fj = fj == null ? 0 : fj;
      a.forEach(function(p, j){ if (p[1] === 'aditza' && Math.abs(j - fj) < bd){ bd = Math.abs(j - fj); vb = p; vj = j; } });
      if (vb){
        for (var d = 1; d <= 3 && !aux; d++){ var q = a[vj + d]; if (q && q[1] === 'aux' && axOf(q)) aux = q; }
        for (d = 1; d <= 4 && !aux; d++){ var r = a[vj - d]; if (r && r[1] === 'aux' && axOf(r)){ aux = r; neg = !!a[vj - d - 1] && /^ez$/i.test(a[vj - d - 1][0]); } }
      } else { bd = 1e9; a.forEach(function(p, j){ if (p[1] === 'aux' && axOf(p) && Math.abs(j - fj) < bd){ bd = Math.abs(j - fj); aux = p; } }); }
      var x = axOf(aux), ald = x ? (x[2] === 'lehen' ? 'pasado' : 'presente') : '', kop = !!(x && !vb && !x[7] && /^izan/.test(x[3]));
      if (x && x[7]) li.push(['Tiempo', 'Forma sintética de ' + x[7] + ': «' + aux[0] + '» · ' + ald + ' · ' + mirror(x)]);
      else if (x && vb){ var tt = tenseOf(vb[3], x[2]); li.push(['Tiempo', (tt && TENS[tt] ? cap(TENS[tt].es) + ' (' + lc(TENS[tt].eu) + ')' : (vb[3] || 'aditza')) + ': «' + vb[0] + '» + «' + aux[0] + '» · auxiliar ' + FR_LBL[x[1]] + ', ' + mirror(x)]); }
      else if (x) li.push(['Tiempo', 'El verbo ' + x[3] + ' solo: «' + aux[0] + '» · ' + ald + ' · ' + mirror(x)]);
      else if (vb) li.push(['Tiempo', 'Verbo «' + vb[0] + '»' + (vb[3] ? ' (' + vb[3] + ')' : '')]);     // sin auxiliar al lado: no se dice el tiempo
      if (neg && x && vb) li[0][1] += ' · negativa: el auxiliar va delante del verbo';
      var sx = a.filter(function(p){ return p.length > 5 && p[1] !== 'aditza' && KAS[pk(p)]; }).map(function(p){
        var k = pk(p), role = '';
        if (k === 'nor') role = kop ? 'sujeto o atributo, con izan' : x ? (x[1] === 'nor' || x[1] === 'nori' ? 'sujeto' : 'objeto') : '';
        else if (k === 'nork') role = 'sujeto que actúa';
        else if (k === 'nori') role = 'a quién';
        else role = ROLE[k] ? ROLE[k].es.replace(/\s*\(.*?\)/g, '') : '';
        return KAS[k].eu + (isPl(p) ? ' pl' : '') + ' ' + p[0] + (role ? ' (' + role + ')' : '');
      });
      if (sx.length) li.push(['Sintaxis', sx.join(' · ')]);
      var seen = {}, lx = [];
      function lex(lem, es){ if (!lem || !es || seen[lc(lem)] || lc(es) === lc(lem)) return; seen[lc(lem)] = 1; lx.push(lem + ' = ' + es); }
      a.forEach(function(p){
        if (p[1] === 'aux'){ var y = axOf(p); if (y && y[7]) lex(y[7], vEs(y[7], 'ad')); return; }
        if (p.length > 5 && p[1] !== 'aditza'){ var t = D.FT[p[5]]; lex(t[0], decap(String(t[1]).split(/[;(]/)[0].trim())); return; }
        if (p[2]) lex(p[2], vEs(p[2], p[1] === 'aditza' ? 'ad' : null));
      });
      if (lx.length) li.push(['Léxico', lx.join(' · ')]);
      return li;
    }
    function hzPick(P, ix, l, arau, W, used){
      var by = ix[arau][l]; if (!by) return null;
      var cats = Object.keys(W).filter(function(c){ return by[c] && by[c].length; });
      while (cats.length){
        var tot = 0, r, c = cats[0], i;
        cats.forEach(function(x){ tot += W[x]; }); r = rnd() * tot;
        for (i = 0; i < cats.length; i++){ r -= W[cats[i]]; if (r <= 0){ c = cats[i]; break; } }
        for (var t = 0; t < 10; t++){ var sd = P[pick(by[c])]; if (!used[hzN(sd.a)]){ used[hzN(sd.a)] = 1; return hzLetra(l, arau, sd); } }
        cats.splice(cats.indexOf(c), 1);
      }
      return null;
    }
    function hzOk(L, a){ var x = hzN(a); return !!x && L.ok.some(function(o){ return hzN(o) === x; }); }
    function distinctPairs(ws){ var se = {}, su = {}, out = []; ws.forEach(function(vi){ var v = D.V[vi], a = lc(v[0]), b = lc(v[1]); if (se[a] || su[b] || !b) return; se[a] = su[b] = 1; out.push(vi); }); return out; }
    function sentSeeds(lo, hi){ var out = []; D.S.forEach(function(s, si){ if (!s[1] || !okS(si)) return; var n = s[0].split(/\s+/).length; if (n >= lo && n <= hi) out.push(si); }); return out; }
    // Osatu · Erraza fuera de Mintzamena: otro nombre del mismo campo en la misma casilla (el castellano decide)
    function swapOptions(x){
      var p = D.A[x.si][x.j], t = D.FT[p[5]], r = readings(p[5], p[0]).filter(function(o){ return o.k === x.k; })[0]; if (!r) return [];
      var out = [], seen = {}; seen[lc(p[0])] = 1;
      var cand = SWAPC[t[5] + ':' + t[4] + ':' + t[3]] || (SWAPC[t[5] + ':' + t[4] + ':' + t[3]] = D.FT.map(function(u, ui){ return ui; }).filter(function(ui){ var u = D.FT[ui]; return u[5] === t[5] && u[4] === t[4] && u[3] === t[3]; }));
      var c = shuffle(cand);
      for (var i = 0; i < c.length && out.length < 2; i++){
        if (c[i] === p[5]) continue;
        var f = forma(c[i], r.g); if (!f || seen[lc(f)]) continue;
        var bad = formak(c[i]).filter(function(o){ return o.g === r.g; })[0].bad; if (bad) continue;
        seen[lc(f)] = 1; out.push({ f:f, ti:c[i] });
      }
      return out;
    }
    var SWAPC = {};
    // Denbora · Ertaina: verbo + auxiliar en los cinco tiempos con las mismas personas
    function combos(d){
      var a = D.A[d[0]], v = a[d[1]], ax = axOf(a[d[2]]); if (!ax || v.length < 6) return [];
      var vt = D.VT[v[5]], out = [];
      Object.keys(TENSE).forEach(function(tt){
        var asp = TENSE[tt][0], ald = TENSE[tt][1], f = vt[ASP[asp]];
        var x = ald === ax[2] ? ax : null;
        if (!x) for (var i = 0; i < D.AX.length; i++){ var y = D.AX[i]; if (!y[7] && y[1] === ax[1] && y[2] === ald && y[4] === ax[4] && y[5] === ax[5] && y[6] === ax[6]){ x = y; break; } }
        if (f && x) out.push({ t:tt, txt:f + ' ' + x[0] });
      });
      var seen = {}; return out.filter(function(o){ if (seen[lc(o.txt)]) return false; seen[lc(o.txt)] = 1; return true; });
    }
    // Ispilua: opciones de auxiliar (Erraza: misma tabla, cambia una persona · Ertaina: otro marco, misma persona principal)
    function ispOptions(si, j, lv){
      var x = axOf(D.A[si][j]), out = [x[0]];
      if (lv === 0){
        var same = D.AX.filter(function(y){ return !y[7] && y[3] === x[3] && y[0] !== x[0] && AXF[lc(y[0])].length === 1; });
        var one = same.filter(function(y){ var d = 0; if (y[4] !== x[4]) d++; if (y[5] !== x[5]) d++; if (y[6] !== x[6]) d++; return d === 1; });
        shuffle(one.length >= 2 ? one : same).slice(0, 3).forEach(function(y){ if (out.indexOf(y[0]) < 0) out.push(y[0]); });
      } else {
        var main = x[5] || x[4];
        ['nor', 'nork', 'nori', 'dio'].forEach(function(fr){
          if (fr === x[1]) return;
          var c = D.AX.filter(function(y){ return !y[7] && y[1] === fr && y[2] === x[2] && (y[5] || y[4]) === main && (fr !== 'nori' || y[4] === '3s') && (fr !== 'dio' || y[4] === '3s') && AXF[lc(y[0])].length === 1; });
          var p = c.filter(function(y){ return !x[6] || y[6] === x[6]; })[0] || c[0];
          if (p && out.indexOf(p[0]) < 0) out.push(p[0]);
        });
      }
      return out;
    }

    // ── construir una pregunta a partir de su semilla
    function besteOpts(list, right, n, key){ var seen = {}, out = []; seen[lc(key ? key(right) : right)] = 1; shuffle(list).forEach(function(x){ var k = lc(key ? key(x) : x); if (out.length < n && !seen[k] && k){ seen[k] = 1; out.push(x); } }); return out; }
    function kasuOpts(k, n){
      var fam = KAS[k].fam, sib = FAM[fam].kasuak.filter(function(c){ return c !== k; });
      var rest = KAS_ORD.filter(function(c){ return c !== k && sib.indexOf(c) < 0 && c !== 'mugagabe'; });
      return [k].concat(shuffle(sib).slice(0, 2), shuffle(rest)).slice(0, n);
    }
    function lab(k){ return KAS[k] ? KAS[k].eu : k; }
    function sinfo(si){ var s = S(si); return { si:si, es:s.es, cl:s.cl, src:s.lab || D.I[s.i][1], p:s.p, m:s.m }; }

    var MAKE = {
      lotu: function(lv, sd){
        if (lv === 0){
          var ws = sample(sd.ws, 5);
          return { mota:'lotu', titulua:sd.label, pairs: ws.map(function(vi){ var v = D.V[vi]; return { l:v[0], r:v[1], cl:v[2], tags:['w:' + vi] }; }), tags:[] };
        }
        if (lv === 1){
          var five1 = [], ks = {}, all = shuffle(pool('lotu', 1)); if (sd) all.unshift(sd);
          all.forEach(function(x){ if (five1.length < 5 && !ks[x.k]){ ks[x.k] = 1; five1.push(x); } });
          return { mota:'lotu', titulua:'Cada forma con su caso', pairs: five1.map(function(x){ return { l:x.f, r:lab(x.k) + ' · ' + KAS[x.k].qw, sub:D.FT[x.ti][0] + ' · ' + D.FT[x.ti][1], tags:['k:' + x.k] }; }), tags:[] };
        }
        var used = {}, mir = {}, five = [];
        var ax = shuffle(pool('lotu', 2)); if (sd) ax.unshift(sd);
        ax.forEach(function(x){ var y = D.AX[x.ax], m = mirror(y); if (five.length < 5 && !used[y[0]] && !mir[m]){ used[y[0]] = mir[m] = 1; five.push(x); } });
        return { mota:'lotu', titulua:'Cada auxiliar con sus personas', pairs: five.map(function(x){ var y = D.AX[x.ax]; return { l:y[0], r:mirror(y), sub:FR_LBL[y[1]] + ' · ' + (y[2] === 'orain' ? 'presente' : 'pasado'), tags:auxTags(y) }; }), tags:[] };
      },
      osatu: function(lv, sd){
        if (lv === 0 && sd.mz != null){
          var m = D.J.mz[sd.mz], opts = shuffle([m[2]].concat(m[3].slice(0, 2)));
          return { mota:'aukera', galdera:{ q:m[0] }, cue:m[1], aukerak:opts, ok:opts.indexOf(m[2]), eu:m[0].replace('___', m[2]), es:m[1], info:{ es:m[1], cl:0, src:'Mintzamena · ' + m[5], p:m[6] }, tags:sd.tags };
        }
        var p = D.A[sd.si][sd.j], s = S(sd.si);
        if (lv === 0){
          var sw = swapOptions(sd), o0 = shuffle([p[0]].concat(sw.map(function(x){ return x.f; })));
          return { mota:'aukera', galdera:{ si:sd.si, blank:sd.j }, cue:s.es, aukerak:o0, ok:o0.indexOf(p[0]), eu:s.eu, es:s.es, info:sinfo(sd.si), j:sd.j, tags:sd.tags };
        }
        var lem = D.FT[p[5]][0];
        if (lv === 1){
          var bf = besteFormak(p[5], p[0], sd.k, sd.z, 2), o1 = shuffle([p[0]].concat(bf.map(function(x){ return x.f; })));
          return { mota:'aukera', galdera:{ si:sd.si, blank:sd.j }, cue:s.es, lema:lem, aukerak:o1, ok:o1.indexOf(p[0]), eu:s.eu, es:s.es, info:sinfo(sd.si), j:sd.j, k:sd.k, tags:sd.tags };
        }
        return { mota:'idatzi', galdera:{ si:sd.si, blank:sd.j }, cue:s.es, lema:lem, ok:[p[0]], eu:s.eu, es:s.es, info:sinfo(sd.si), j:sd.j, k:sd.k, tags:sd.tags };
      },
      zein: function(lv, sd){
        if (lv === 0){
          var v = D.V[sd.vi], same = pool('zein', 0).filter(function(x){ var w = D.V[x.vi]; return w[4] === v[4] && w[3] === v[3]; }).map(function(x){ return x.vi; });
          if (same.length < 6) same = pool('zein', 0).map(function(x){ return x.vi; });
          same = same.filter(function(i){ return lc(D.V[i][0]) !== lc(v[0]) && lc(D.V[i][1]) !== lc(v[1]); });
          var oth = besteOpts(same, sd.vi, 3, function(i){ return D.V[i][0]; });
          var opts = shuffle([sd.vi].concat(oth));
          return { mota:'aukera', galdera:{ prompt:'«' + v[1] + '» euskaraz?' }, aukerak:opts.map(function(i){ return D.V[i][0]; }), ok:opts.indexOf(sd.vi), eu:v[0], es:v[1], info:{ es:v[1], cl:v[2], src:iturriaV(v) }, tags:sd.tags };
        }
        if (lv === 1){
          var s = S(sd.si), n = s.eu.split(/\s+/).length;
          var difEs = function(i){ return i !== sd.si && norm(D.S[i][1]) !== norm(s.es); };
          var near = pool('zein', 1).filter(function(x){ var m = D.S[x.si][0].split(/\s+/).length; return Math.abs(m - n) <= 2 && group(x.si) === group(sd.si); }).map(function(x){ return x.si; }).filter(difEs);
          if (near.length < 3) near = pool('zein', 1).map(function(x){ return x.si; }).filter(difEs);
          var o = shuffle([sd.si].concat(besteOpts(near, sd.si, 3, function(i){ return D.S[i][0]; })));
          return { mota:'aukera', galdera:{ prompt:'«' + s.es + '» euskaraz?' }, aukerak:o.map(function(i){ return D.S[i][0]; }), ok:o.indexOf(sd.si), eu:s.eu, es:s.es, info:sinfo(sd.si), luzea:1, tags:sd.tags };
        }
        var s2 = S(sd.si), vs = sd.vs.slice(0, 3), all = [{ t:s2.eu, ok:1 }].concat(vs.map(function(v){ var r = {}; r[v[0]] = v[1]; return { t:testua(sd.si, { rep:r }), v:v }; }));
        all = shuffle(all);
        return { mota:'aukera', galdera:{ prompt:'«' + s2.es + '» euskaraz?' }, aukerak:all.map(function(x){ return x.t; }), ok:all.map(function(x){ return !!x.ok; }).indexOf(true), eu:s2.eu, es:s2.es, info:sinfo(sd.si), zergatik:vs.map(function(v){ return zergatik(sd.si, v); }), luzea:1, tags:sd.tags.concat(varTags(sd.si, vs)) };
      },
      ordena: function(lv, sd){
        var s = S(sd.si), t = s.eu.replace(/^[¿¡]/, ''), end = (/[.?!]+$/.exec(t) || [''])[0];
        var toks = t.replace(/[.?!]+$/, '').split(/\s+/);
        if (!properFirst(sd.si, toks[0])) toks[0] = toks[0].charAt(0).toLowerCase() + toks[0].slice(1);
        return { mota:'ordenatu', toks:toks, end:end, cue:s.es, eu:s.eu, es:s.es, info:sinfo(sd.si), tags:sd.tags };
      },
      egia: function(lv, sd){
        var tru = rnd() < 0.5;
        if (lv === 0){
          var v = D.V[sd.vi], same = pool('egia', 0).filter(function(x){ var w = D.V[x.vi]; return w[4] === v[4] && lc(w[1]) !== lc(v[1]); });
          var other = same.length ? D.V[pick(same).vi] : null; if (!other) tru = true;
          return { mota:'egia', galdera:{ eu:v[0], es: tru ? v[1] : other[1] }, ok:tru, eu:v[0], es:v[1], info:{ es:v[1], cl:v[2], src:iturriaV(v) }, tags:sd.tags };
        }
        if (lv === 1){
          var s = S(sd.si), n = s.eu.split(/\s+/).length;
          var near = pool('egia', 1).filter(function(x){ var m = D.S[x.si][0].split(/\s+/).length; return x.si !== sd.si && Math.abs(m - n) <= 3 && group(x.si) === group(sd.si) && norm(D.S[x.si][1]) !== norm(s.es); });
          if (!near.length) tru = true;
          return { mota:'egia', galdera:{ eu:s.eu, es: tru ? s.es : D.S[pick(near).si][1] }, ok:tru, eu:s.eu, es:s.es, info:sinfo(sd.si), tags:sd.tags };
        }
        var s2 = S(sd.si), v2 = pick(sd.vs), r = {}; r[v2[0]] = v2[1];
        return { mota:'egia', galdera:{ es:s2.es, eu: tru ? s2.eu : testua(sd.si, { rep:r }), alderantziz:1 }, ok:tru, eu:s2.eu, es:s2.es, info:sinfo(sd.si), zergatik: tru ? [] : [zergatik(sd.si, v2)], tags:sd.tags.concat(varTags(sd.si, [v2])) };
      },
      sailkatu: function(lv, sd){
        if (egoeraModua()){
          var s = S(sd.si), z = D.Z[sd.z], opts;
          if (lv === 0){
            var bl = Object.keys(D.B).filter(function(b){ return b.indexOf(z[1] + ':') === 0; });
            opts = bl.map(function(b){ return D.B[b]; });
            return { mota:'aukera', galdera:{ prompt:s.eu }, aukerak:opts, ok:opts.indexOf(D.B[z[2]]), eu:s.eu, es:s.es, info:sinfo(sd.si), hint:'¿En qué parte del libro se diría esta frase?', zuzenaTxt:D.B[z[2]] + ' · ' + z[0], tags:sd.tags };
          }
          var zs = D.Z.map(function(x, i){ return i; }).filter(function(i){ return i !== sd.z && D.Z[i][1] === z[1] && (lv === 2 ? D.Z[i][2] !== z[2] || rnd() < 0.3 : D.Z[i][2] === z[2]); });
          if (zs.length < 3) zs = D.Z.map(function(x, i){ return i; }).filter(function(i){ return i !== sd.z && D.Z[i][1] === z[1]; });
          var o = shuffle([sd.z].concat(sample(zs, 3)));
          return { mota:'aukera', galdera:{ prompt:s.eu }, aukerak:o.map(function(i){ return D.Z[i][0]; }), ok:o.indexOf(sd.z), eu:s.eu, es:s.es, info:sinfo(sd.si), hint:'¿En qué situación la oirías?', zuzenaTxt:D.Z[sd.z][0], tags:sd.tags };
        }
        if (lv === 0){
          var ks = kasuOpts(sd.k, 4), o0 = shuffle(ks);
          return { mota:'aukera', galdera:{ forma:sd.f, sub:D.FT[sd.ti][0] + ' · ' + D.FT[sd.ti][1] }, aukerak:o0.map(lab), ok:o0.indexOf(sd.k), k:sd.k, eu:sd.f, es:'', azalpena:kasuAzalpena(sd.k), hint:'¿En qué caso está esta forma?', tags:sd.tags };
        }
        if (lv === 1){
          var k1 = shuffle(kasuOpts(sd.k, 4));
          return { mota:'aukera', galdera:{ si:sd.si, mark:sd.j }, aukerak:k1.map(lab), ok:k1.indexOf(sd.k), k:sd.k, eu:S(sd.si).eu, es:S(sd.si).es, info:sinfo(sd.si), j:sd.j, azalpena:kasuAzalpena(sd.k), hint:'¿En qué caso está la palabra marcada?', tags:sd.tags };
        }
        var gram = ['subj', 'obj', 'zeh'], rs = gram.indexOf(sd.r) >= 0 ? gram.concat([pick(['non', 'nora', 'noren', 'norekin'])]) : [sd.r].concat(sample(Object.keys(ROLE).filter(function(r){ return r !== sd.r && r !== 'mugagabe'; }), 3));
        rs = shuffle(rs);
        return { mota:'aukera', galdera:{ si:sd.si, mark:sd.j }, aukerak:rs.map(function(r){ return ROLE[r].eu + ' · ' + ROLE[r].es; }), ok:rs.indexOf(sd.r), k:sd.k, eu:S(sd.si).eu, es:S(sd.si).es, info:sinfo(sd.si), j:sd.j, azalpena:kasuAzalpena(sd.k), hint:'¿Qué función tiene la palabra marcada?', tags:sd.tags };
      },
      denbora: function(lv, sd){
        var s = S(sd.si), a = D.A[sd.si], v = a[sd.vj], T = TENS[sd.t];
        if (sd.t === 'si'){
          var x = axOf(v);
          return { mota:'idatzi', galdera:{ si:sd.si, blank:sd.vj }, cue:s.es, lema:x[7], ezaugarri:T.eu + ' · ' + (x[2] === 'orain' ? 'orainaldia' : 'lehenaldia') + ' · ' + mirror(x), ok:[v[0]], eu:s.eu, es:s.es, info:sinfo(sd.si), j:sd.vj, tags:sd.tags };
        }
        var vt = D.VT[v[5]];
        if (lv === 0){
          var o = shuffle([vt[1], vt[2], vt[3]]);
          return { mota:'aukera', galdera:{ si:sd.si, blank:sd.vj }, cue:s.es, lema:vt[0], ezaugarri:T.eu + ' · ' + T.es, aukerak:o, ok:o.map(lc).indexOf(lc(v[0])), eu:s.eu, es:s.es, info:sinfo(sd.si), j:sd.vj, t:sd.t, tags:sd.tags };
        }
        if (lv === 1){
          var cs = combos([sd.si, sd.vj, sd.aj, sd.t]), right = v[0] + ' ' + a[sd.aj][0];
          var others = shuffle(cs.filter(function(c){ return lc(c.txt) !== lc(right); })).slice(0, 3);
          var all = shuffle([{ txt:right, t:sd.t }].concat(others));
          return { mota:'aukera', galdera:{ si:sd.si, blanks:[sd.vj, sd.aj] }, cue:s.es, lema:vt[0], aukerak:all.map(function(c){ return c.txt; }), ok:all.map(function(c){ return lc(c.txt); }).indexOf(lc(right)), eu:s.eu, es:s.es, info:sinfo(sd.si), j:sd.vj, t:sd.t, denborak:all.map(function(c){ return c.t; }), tags:sd.tags };
        }
        return { mota:'idatzi', galdera:{ si:sd.si, blank:sd.vj }, cue:s.es, lema:vt[0], ezaugarri:T.eu + ' · ' + T.es, ok:[v[0]], eu:s.eu, es:s.es, info:sinfo(sd.si), j:sd.vj, t:sd.t, tags:sd.tags };
      },
      ispilua: function(lv, sd){
        var s = S(sd.si), x = axOf(D.A[sd.si][sd.j]);
        if (lv === 2) return { mota:'idatzi', galdera:{ si:sd.si, blank:sd.j }, cue:s.es, ezaugarri:FR_LBL[x[1]] + ' · ' + (x[2] === 'orain' ? 'orainaldia' : 'lehenaldia') + ' · ' + mirror(x), ok:[x[0]], eu:s.eu, es:s.es, info:sinfo(sd.si), j:sd.j, ax:x, tags:sd.tags };
        var o = shuffle(ispOptions(sd.si, sd.j, lv).slice(0, 4));
        return { mota:'aukera', galdera:{ si:sd.si, blank:sd.j }, cue: lv === 0 ? '' : s.es, ezaugarri: lv === 0 ? mirror(x) : '', aukerak:o, ok:o.indexOf(x[0]), eu:s.eu, es:s.es, info:sinfo(sd.si), j:sd.j, ax:x, aukerakAx:o.map(function(f){ return D.AX[AXF[lc(f)][0]]; }), tags:sd.tags };
      },
      zuhaitza: function(lv, sd){
        var s = S(sd.si);
        return { mota:'zuhaitza', galdera:{ si:sd.si, mark:sd.j }, lv:lv, ok:{ fam:KAS[sd.k].fam, k:sd.k, z:sd.z }, aukeraZ: lv === 2, eu:s.eu, es:s.es, info:sinfo(sd.si), j:sd.j, k:sd.k, azalpena:kasuAzalpena(sd.k), tags:sd.tags };
      },
      adarra: function(lv, sd){
        var s = S(sd.si), p = D.A[sd.si][sd.j], t = {};
        formak(p[5]).forEach(function(o){ t[o.g] = o.f; });
        return { mota:'adarra', galdera:{ si:sd.si, blank:sd.j }, lv:lv, cue:s.es, lema:D.FT[p[5]][0], taula:t, zFixed: lv < 2 ? sd.z : null, famHint: lv === 0 ? KAS[sd.k].fam : null, ok:{ f:p[0], k:sd.k, z:sd.z }, eu:s.eu, es:s.es, info:sinfo(sd.si), j:sd.j, k:sd.k, azalpena:kasuAzalpena(sd.k), tags:sd.tags };
      },
      puzzlea: function(lv, sd){
        var s = S(sd.si), a = D.A[sd.si], chips = [];
        a.forEach(function(p, j){
          var c = { j:j, ok:p[0], k:p[1], lema:p[2] || '', p:p[4] };
          if (lv > 0){
            if (p.length > 5 && p[1] !== 'aditza' && KAS[pk(p)]) c.opts = shuffle([p[0]].concat(besteFormak(p[5], p[0], pk(p), isPl(p) ? 'pl' : zOfPiece(p), 2).map(function(o){ return o.f; })));
            else if (p[1] === 'aditza' && p.length > 5){ var vt = D.VT[p[5]]; c.opts = shuffle([p[0]].concat([vt[1], vt[2], vt[3]].filter(function(f){ return lc(f) !== lc(p[0]); })).filter(function(f, i, arr){ return arr.map(lc).indexOf(lc(f)) === i; })); }
            else { var x = axOf(p); if (x && !x[7]){ var same = shuffle(D.AX.filter(function(y){ return !y[7] && y[3] === x[3] && y[0] !== x[0]; })).slice(0, 2).map(function(y){ return y[0]; }); c.opts = shuffle([p[0]].concat(same)); } }
            if (c.opts && c.opts.length < 2) delete c.opts;
            if (c.opts) c.lema = c.lema || (p[1] === 'aux' ? 'laguntzailea' : p[0]);
          }
          chips.push(c);
        });
        var decoys = lv === 2 ? sd.dec.slice(0, 2).map(function(ti, n){
          var fs = shuffle(formak(ti).filter(function(o){ return !o.bad && /^(sg|pl)\.(nor|non|nork|nora|noren)$/.test(o.g); })).slice(0, 3).map(function(o){ return o.f; });
          return { j:'d' + n, decoy:1, ok:null, lema:D.FT[ti][0], opts:fs.length >= 2 ? fs : null, f0:fs[0] || D.FT[ti][0] };
        }) : [];
        var esc = sd.esc >= 0 ? D.EL.eszenak[sd.esc] : null;
        return { mota:'puzzlea', chips:chips, decoys:decoys, lv:lv, cue:s.es, eszena: esc && lv === 2 ? esc[1] + (esc[2] ? ' · ' + esc[2] : '') : '', eu:s.eu, es:s.es, info:sinfo(sd.si), si:sd.si, tags:sd.tags };
      },
      lokuzioak: function(lv, sd){
        var LK = D.J.lok.L, CL = { es:'', cl:2, src:'⚠ frase de Claude · Lokuzioak' };
        if (lv === 0){
          var L = LK[sd.lk], info = { es:L[1], cl:1, src:'Hiztegia · Bakarka (traducción ⚠ Claude)' }, opts, why;
          function izena(p, lv2){ var x = lokPieza(p).filter(function(li){ return LK[li][5] === lv2; })[0]; return x != null ? '«' + p + ' ' + lv2 + '» = ' + LK[x][1] : '«' + p + ' ' + lv2 + '» no está en el Hiztegia'; }
          if (sd.rev){      // la pieza en el centro: ¿con qué verbo? (lo egin = dormir · lo egon = estar dormido)
            opts = shuffle(['egin', 'egon', 'izan']);
            why = opts.map(function(v){ return izena(L[4], v); });
            return { mota:'aukera', gurpila:{ erdia:L[4], zer:'aditza' }, galdera:{ prompt:'«' + L[1] + '»' }, aukerak:opts, ok:opts.indexOf(L[5]), eu:L[0], es:L[1], info:info, zergatik:why, azalpena:lokAzal(L), hint:'¿Con qué verbo va la pieza del centro?', tags:sd.tags };
          }
          var seen = {}; seen[L[4]] = 1;
          var cand = shuffle(LK.map(function(x, i){ return i; }).filter(function(i){ var M2 = LK[i]; return M2[3] !== 'nori' && M2[4] && M2[5] === L[5] && !lokSin(L, M2); }));
          var oth = [];
          cand.forEach(function(i){ if (oth.length < 3 && !seen[LK[i][4]]){ seen[LK[i][4]] = 1; oth.push(LK[i][4]); } });
          if (oth.length < 3) shuffle(LK.map(function(x, i){ return i; })).forEach(function(i){   // con hartu no hay tres: piezas de otros verbos que con este no forman lokuzio
            var p = LK[i][4]; if (oth.length >= 3 || !p || seen[p] || LK[i][3] === 'nori' || lokSin(L, LK[i]) || lokPieza(p).some(function(li){ return LK[li][5] === L[5]; })) return;
            seen[p] = 1; oth.push(p);
          });
          opts = shuffle([L[4]].concat(oth));
          why = opts.map(function(p){ return izena(p, L[5]); });
          return { mota:'aukera', gurpila:{ erdia:L[5], zer:'zatia' }, galdera:{ prompt:'«' + L[1] + '»' }, aukerak:opts, ok:opts.indexOf(L[4]), eu:L[0], es:L[1], info:info, zergatik:why, azalpena:lokAzal(L), hint:'Elige la pieza que va con «' + L[5] + '».', tags:sd.tags };
        }
        if (lv === 1){
          var x = D.J.lok.lag[sd.lg], L1 = LK[x[0]], axs = shuffle([x[3]].concat(x[4])), base;
          if (x[1] >= 0){ var s = S(x[1]); base = { galdera:{ si:x[1], blank:x[2] }, cue:s.es, eu:s.eu, es:s.es, info:sinfo(x[1]), j:x[2] }; }
          else { var eu = cap(x[2].replace('___', D.AX[x[3]][0])); base = { galdera:{ q:x[2] }, cue:x[5], eu:eu, es:x[5], info:Object.assign({}, CL, { es:x[5] }) }; }
          return Object.assign(base, { mota:'aukera', lema:L1[0], aukerak:axs.map(function(i){ return D.AX[i][0]; }), ok:axs.indexOf(x[3]), aukerakAx:axs.map(function(i){ return D.AX[i]; }), azalpena:lokAzal(L1), hint:'¿Qué auxiliar pide «' + L1[0] + '»?', tags:sd.tags });
        }
        var k = D.J.lok.kas[sd.ks], L2 = LK[k[0]], ti = k[1], seenF = {}, fs = [];
        [k[2]].concat(k[3]).forEach(function(g){ var f = forma(ti, g); if (f && !seenF[lc(f)]){ seenF[lc(f)] = 1; fs.push({ g:g, f:f }); } });
        fs = shuffle(fs);
        var right = forma(ti, k[2]), full = cap(k[4].replace('___', right));
        return { mota:'aukera', galdera:{ q:k[4] }, cue:k[5], lema:D.FT[ti][0], ezaugarri:L2[0], aukerak:fs.map(function(o){ return o.f; }), ok:fs.map(function(o){ return o.g; }).indexOf(k[2]),
          k:caseOf(k[2]), eu:full, es:k[5], info:Object.assign({}, CL, { es:k[5] }), azalpena:k[6], hint:'¿Qué forma pide «' + L2[0] + '»?', tags:sd.tags };
      },
      // Ordu Asmatu: el reloj, la frase (con la parte del día o en cifras) y la hora digital para escribir
      orduak: function(lv, sd){
        var O = OR(), J = orJ(); if (!O || !J) return null;
        var why = function(o){ return o.mota === 'ordua' ? o.why : '«' + cap(o.f) + '»: ' + o.why; };
        if (sd.t === 'erlojua'){
          var x = O.formak(sd.h, sd.m, 'nor'), tr = O.tranpak(sd.h, sd.m, 'nor', { rnd:rnd, n:3, forma:1 }), ar = orArauak(x.mota, 'nor');
          var opts = shuffle([{ f:x.kanon, ok:1 }].concat(tr)), lbl = sd.h + ':' + orPad(sd.m);
          return { mota:'aukera', galdera:{ ordua:{ h:sd.h, m:sd.m, erlojua:1 }, prompt:'Zer ordu da?' }, aukerak:opts.map(function(o){ return cap(o.f); }), ok:opts.map(function(o){ return o.ok; }).indexOf(1),
            zergatik:opts.filter(function(o){ return !o.ok; }).map(why), azalpena:ar.azalpena, arauak:ar.arauak, besteak:orBesteak(x.onak, x.kanon), eredua:orEredua(sd.h, sd.m, 'nor'),
            eu:cap(x.kanon), es:lbl, ordua:{ h:sd.h, m:sd.m, kasua:'nor' }, info:{ src:'Ordu Asmatu · el reloj (formas de las reglas)', cl:0 }, hint:'Lee el reloj: la aguja corta es la hora y la larga, los minutos.', tags:sd.tags };
        }
        if (sd.t === 'digitala'){      // 2: la hora digital, a escribir con la parte del día
          var D2 = O.formak(sd.h24, sd.m, sd.kasua, { formala:1, h24:sd.h24 }), Zt = O.zatiak(sd.h24), ok2 = Zt.kanon + ' ' + D2.kanon, ar4 = orArauak(D2.mota, sd.kasua, ['zatiak']);
          // también valen: las otras formas con su parte del día y, desde las 13:00, la lectura de 24 horas (hamazazpiak eta berrogeita bost), que no la lleva
          var normal = O.formak(sd.h24, sd.m, sd.kasua).onak, w24 = O.zenb(sd.h24), bes2 = [];
          var is24 = function(f){ return sd.h24 >= 13 && normal.indexOf(f) < 0 && (f.indexOf(w24 + ' ') === 0 || f.indexOf(w24 + 'ak ') === 0); };
          Zt.onak.forEach(function(zz){ D2.onak.forEach(function(f){ var g2 = zz + ' ' + f; if (!is24(f) && g2 !== ok2) bes2.push(cap(g2)); }); });
          D2.onak.forEach(function(f){ if (is24(f)) bes2.push(cap(f)); });
          return { mota:'idatzi', galdera:{ ordua:{ h:O.h12(sd.h24), m:sd.m, h24:sd.h24, erlojua:0 }, prompt:O.GALDERA[sd.kasua] }, ezaugarri:'con la parte del día: goizeko, eguerdiko, arratsaldeko, gaueko…', ok:[ok2].concat(bes2),
            ordua:{ h:O.h12(sd.h24), m:sd.m, kasua:sd.kasua, h24:sd.h24, zatia:'behar' }, azalpena:ar4.azalpena, arauak:ar4.arauak, besteak:bes2, eredua:orEredua(O.h12(sd.h24), sd.m, sd.kasua),
            eu:cap(ok2), es:O.irakurri(sd.h24, sd.m), info:{ src:'Ordu Asmatu · la hora digital (formas de las reglas)', cl:0 }, tags:sd.tags };
        }
        var e = J.E[sd.ei], info = { src:J.I[e[3]][1], p:e[4], cl:e[2] };
        if (sd.t === 'zifra'){
          var z = e[6][sd.zfi], Z = O.zifra(z[2], z[3], z[4]), base = z[1].slice(0, 5), right = base + Z.ok;
          var zo = shuffle([Z.ok].concat(sample(Z.tranpak, 3))), ar2 = orArauak('zifra', null);
          var lee = z[3] === 0 ? (z[2] === 1 ? '01:00 es «ordu bata», singular: -ean, -etik, -era.' : 'En punto, la hora va en plural: -etan, -etatik, -etara.') : 'El minuto se lee «' + O.zenb(z[3]) + '» y va en singular: «' + O.zenb(z[3]) + '» + -' + Z.ok + ' → ' + right + '.';
          return { mota:'aukera', galdera:{ q:e[0].slice(0, z[0]) + '___' + e[0].slice(z[0] + z[1].length) }, cue:e[1], aukerak:zo.map(function(x){ return base + x; }), ok:zo.indexOf(Z.ok),
            zergatik:[lee].concat(zo.filter(function(x){ return x !== Z.ok; }).map(function(x){ return '«' + base + x + '»: ' + Z.why; })), azalpena:ar2.azalpena, arauak:ar2.arauak,
            eu:e[0], es:e[1], info:info, hint:'¿Qué terminación lleva la hora en cifras?', tags:sd.tags };
        }
        var o = e[5][sd.oi], h = o[3], m = o[4], k = o[5], h24 = o[6], X = O.formak(h, m, k);
        var i0 = sd.z ? orHasi(e, o) : o[0], i1 = o[0] + o[1].length, right2 = e[0].slice(i0, i1), up = /^[A-ZÁÉÍÓÚÑ]/.test(right2);
        var q = e[0].slice(0, i0) + '___' + e[0].slice(i1), ord = { h:h, m:m, h24:h24, erlojua:1 };
        var ar3 = orArauak(X.mota, k, sd.z ? ['zatiak'] : []), ered = orEredua(h, m, k, sd.ei), bes = orBesteak(X.onak, o[1]);
        if (lv === 2){
          var zt = o[2] ? 'ez' : h24 != null ? 'aukeran' : null;
          return { mota:'idatzi', galdera:{ q:q, ordua:ord }, cue:e[1], ezaugarri:O.GALDERA[k] + (o[2] ? ' · la parte del día ya está' : ''), ok:[o[1]].concat(bes), ordua:{ h:h, m:m, kasua:k, h24:h24, zatia:zt },
            azalpena:ar3.azalpena, arauak:ar3.arauak, besteak:bes, eredua:ered, eu:e[0], es:e[1], info:info, tags:sd.tags };
        }
        // 1: la forma de la frase entre trampas (errores de las fichas, otro caso, otra hora); con la parte del día, una con la que no toca
        var pre = sd.z ? (up ? cap(o[2]) : o[2]) + ' ' : '', ops = [];
        if (sd.z){ var zb = orZatiTranpa(h24); if (zb) ops.push({ f:(up ? cap(zb) : zb) + ' ' + e[0].slice(o[0], i1), why:'A las ' + O.irakurri(h24, m) + ' es «' + O.zatiak(h24).onak.join('» o «') + '»; «' + zb + '» es ' + O.ZATI_ES[zb] + '.', mota:'zatia' }); }
        O.tranpak(h, m, k, { rnd:rnd, n:3, h24:h24 }).forEach(function(t){ ops.push({ f:pre + (sd.z || !up ? t.f : cap(t.f)), why:t.why, mota:t.mota }); });
        var nr = O.nrm(right2); ops = ops.filter(function(x, ix){ return O.nrm(x.f) !== nr && ops.map(function(y){ return O.nrm(y.f); }).indexOf(O.nrm(x.f)) === ix; });
        var all3 = shuffle([{ f:right2, ok:1 }].concat(ops.slice(0, 3)));
        return { mota:'aukera', galdera:{ q:q, ordua:ord }, cue:e[1], ezaugarri: e[8] ? O.GALDERA[k] : '', aukerak:all3.map(function(x){ return x.f; }), ok:all3.map(function(x){ return x.ok; }).indexOf(1), luzea:1,
          zergatik:all3.filter(function(x){ return !x.ok; }).map(function(x){ return x.mota === 'ordua' ? x.why : '«' + x.f + '»: ' + x.why; }), azalpena:ar3.azalpena, arauak:ar3.arauak, besteak:bes, eredua:ered,
          eu:e[0], es:e[1], info:info, hint: sd.z ? '¿Cómo se dice la hora del reloj, con la parte del día?' : '¿Cómo se dice en esta frase la hora del reloj?', tags:sd.tags };
      },
      // una rueda: una pista por letra, del tipo que toque según el nivel; si una letra no tiene pistas con «empieza», va con «contiene»
      hizkiak: function(lv){
        var P = WF || pool('hizkiak', lv), ix = hzIndex(P), used = {}, letrak = [];
        HZ_LETRAK.forEach(function(l){
          var arau = (l === 'r' || rnd() < HZ_BADU[lv]) ? 'badu' : 'hasi';
          var o = hzPick(P, ix, l, arau, HZ_W[lv], used) || hzPick(P, ix, l, arau === 'hasi' ? 'badu' : 'hasi', HZ_W[lv], used);
          if (o) letrak.push(o);
        });
        return letrak.length >= (WF ? 8 : 1) ? { mota:'hizkiak', letrak:letrak, lv:lv, eu:'', es:'', tags:[] } : null;
      },
      // la misma rueda, pero cada letra con cuatro opciones: la buena y tres trampas (L.aukInfo dice qué es cada una)
      hizkiaukerak: function(lv){
        var it = MAKE.hizkiak(lv); if (!it) return null;
        var P = pool('hizkiak', lv);
        it.aukerak = 1;
        it.letrak.forEach(function(L){ var o = shuffle([{ f:L.eu, info:null }].concat(hzAukerak(P, L, lv))); L.aukerak = o.map(function(x){ return x.f; }); L.aukInfo = o.map(function(x){ return x.info; }); });
        return it;
      },
      // la rueda de definiciones: una palabra por letra con su definición del EEH; si una letra no tiene palabras con «empieza», va con «contiene»
      azalpenak: function(lv){
        var P = WF || pool('azalpenak', lv), ix = hzIndex(P), used = {}, letrak = [], W = { az:1 };
        HZ_LETRAK.forEach(function(l){
          var arau = (l === 'r' || rnd() < HZ_BADU[lv]) ? 'badu' : 'hasi';
          var o = hzPick(P, ix, l, arau, W, used) || hzPick(P, ix, l, arau === 'hasi' ? 'badu' : 'hasi', W, used);
          if (o) letrak.push(o);
        });
        return letrak.length >= (WF ? 8 : 1) ? { mota:'hizkiak', az:1, letrak:letrak, lv:lv, eu:'', es:'', tags:[] } : null;
      }
    };

    // ── Hitz bikiak, Alderantziz y Bikoteak: sinónimos y antónimos (D.J.hb, de tools/jokoa/sinonimoak.mjs)
    // W = [palabra, tipo, [V], frase, forma] · P = [a, b, s|a, eeh|cl, [E], camino] · E = [palabra, homógrafo, acepción, etiqueta, definición, cómo] · H = cercanas
    // Las parejas de Claude (cl, ⚠) solo salen con la fuente «Denak» o «Hiztegia», como las frases de Claude de Lokuzioak.
    function hbJ(){ return D.J && D.J.hb && D.J.hb.P ? D.J.hb : null; }
    var HBX = null;
    // el índice: sinónimos (s) y antónimos (a) de cada palabra, sus parejas (p) y las cercanas (n), que nunca salen de trampa:
    // lo que el EEH relaciona, lo que comparte traducción, la familia de sinónimos (también en cadena: ahul = flako = argal),
    // sus contrarios y los sinónimos de esos contrarios
    function hbIx(){
      if (HBX) return HBX;
      var J = hbJ(), n = J.W.length, X = { s:[], a:[], n:[], p:[], t:{} }, fam = [], f = [], i;
      J.W.forEach(function(w, wi){ var k = lc(w[0]); (X.t[k] = X.t[k] || []).push(wi); });
      for (i = 0; i < n; i++){ X.s.push([]); X.a.push([]); X.n.push({}); X.p.push([]); }
      J.P.forEach(function(p, pi){ X[p[2]][p[0]].push(p[1]); X[p[2]][p[1]].push(p[0]); X.p[p[0]].push(pi); X.p[p[1]].push(pi); });
      J.H.forEach(function(h){ X.n[h[0]][h[1]] = X.n[h[1]][h[0]] = 1; });
      for (i = 0; i < n; i++){
        if (f[i] != null) continue;
        var q = [i], g = []; f[i] = fam.length;
        while (q.length){ var x = q.pop(); g.push(x); X.s[x].forEach(function(y){ if (f[y] == null){ f[y] = fam.length; q.push(y); } }); }
        fam.push(g);
      }
      for (i = 0; i < n; i++){
        var nn = X.n[i];
        fam[f[i]].forEach(function(y){ nn[y] = 1; X.a[y].forEach(function(z){ fam[f[z]].forEach(function(u){ nn[u] = 1; }); }); });
        delete nn[i];
      }
      return (HBX = X);
    }
    // ¿se pueden confundir dos palabras? Si se escriben igual, o si alguna lectura de una (berri «noticia» / berri
    // «nuevo», hil «mes» / hil «morir») es pariente de alguna de la otra: en pantalla solo se ve la palabra escrita.
    function hbHur(i, j){
      var X = hbIx(), W = hbJ().W, A = X.t[lc(W[i][0])], B = X.t[lc(W[j][0])];
      if (A === B) return true;
      return A.some(function(a){ return B.some(function(b){ return X.n[a][b]; }); });
    }
    function hbOkW(wi){ return hbJ().W[wi][2].some(okV); }
    function hbOkP(pi){ var p = hbJ().P[pi]; if (p[3] === 'cl' && F.iturria !== 'denak' && F.iturria !== 'bk') return false; return hbOkW(p[0]) && hbOkW(p[1]); }
    function hbVi(wi){ var vs = hbJ().W[wi][2], ok = vs.filter(okV); return (ok.length ? ok : vs)[0]; }
    // el castellano del banco, sin repetir y con minúscula («Limpiar» → limpiar; «ONG» se queda)
    function hbEs(wi){ var seen = {}, out = []; hbJ().W[wi][2].forEach(function(vi){ var e = String(D.V[vi][1] || '').trim().replace(/\s+,/g, ',');
      if (/^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]/.test(e)) e = e.charAt(0).toLowerCase() + e.slice(1);
      if (e && !seen[lc(e)]){ seen[lc(e)] = 1; out.push(e); } }); return out.join(' · '); }
    // las dos palabras cuentan como trabajadas; el elemento de la lista es la clase y el tipo de la pregunta (h:s:izl, h:a:ad…)
    function hbTags(pi, wi){ var p = hbJ().P[pi], o = p[0] === wi ? p[1] : p[0]; return ['w:' + hbVi(wi), 'w:' + hbVi(o), 'h:' + p[2] + ':' + hbJ().W[wi][1]]; }
    function hbSeeds(m){
      var J = hbJ(), out = []; if (!J) return out;
      J.P.forEach(function(p, pi){
        if (p[2] !== m || !hbOkP(pi)) return;
        [0, 1].forEach(function(r){ var x = p[r]; out.push({ hb:pi, rev:r, vi:hbVi(x), grp:J.W[x][1], tags:hbTags(pi, x) }); });
      });
      return out;
    }
    POOLS.sinonimoak = function(){ return hbSeeds('s'); };
    POOLS.antonimoak = function(){ return hbSeeds('a'); };
    // Bikoteak: una semilla por pareja; un tablero de una sola clase (nivel 0) necesita cinco parejas de esa clase
    POOLS.bikoteak = function(lv){
      var J = hbJ(), out = []; if (!J) return out;
      var ok = J.P.map(function(p, pi){ return pi; }).filter(hbOkP), nm = { s:0, a:0 };
      ok.forEach(function(pi){ nm[J.P[pi][2]]++; });
      if (ok.length < (lv === 2 ? 8 : 5)) return out;
      ok.forEach(function(pi){ var p = J.P[pi]; if (lv === 0 && nm[p[2]] < 5) return; out.push({ hb:pi, vi:hbVi(p[0]), grp:p[2], tags:hbTags(pi, p[0]) }); });
      return out;
    };
    // las trampas: palabras del mismo tipo, con traducción y sin relación con la pregunta ni con la respuesta. Desde el nivel 1, primero
    // una de las de verdad (el contrario de la palabra en Hitz bikiak, un sinónimo suyo en Alderantziz) y luego las del mismo campo
    function hbTranpak(m, lv, x, y, n){
      var J = hbJ(), X = hbIx(), W = J.W, c = W[x][1], out = [], used = {}, onak = {};
      used[x] = used[y] = 1; X[m][x].forEach(function(i){ onak[i] = 1; });
      if (lv >= 1){
        var tr = (m === 's' ? X.a[x] : X.s[x]).filter(function(i){ return !used[i] && !onak[i] && hbOkW(i) && hbOkP(X.p[x].filter(function(pi){ var p = J.P[pi]; return p[0] === i || p[1] === i; })[0]); });
        if (tr.length){ var t = pick(tr); out.push({ i:t, tr:1 }); used[t] = 1; }
      }
      var cand = [];
      W.forEach(function(w, i){ if (!used[i] && !onak[i] && w[1] === c && !hbHur(x, i) && !hbHur(y, i) && hbOkW(i)) cand.push(i); });
      var fy = D.V[hbVi(y)][4], same = lv >= 1 ? cand.filter(function(i){ return D.V[hbVi(i)][4] === fy; }) : [];
      shuffle(same).concat(shuffle(cand)).forEach(function(i){ if (out.length < n && !used[i]){ used[i] = 1; out.push({ i:i }); } });
      return out;
    }
    // la letra que se da al escribir: la primera, y un guion por cada una de las demás (los espacios se ven)
    function hbPatroia(t){ return String(t).split('').map(function(ch, k){ return k === 0 ? ch : ch === ' ' ? ' ' : '_'; }).join(' '); }
    function hbGaldera(m, lv, sd){
      var J = hbJ(), X = hbIx(), W = J.W, p = J.P[sd.hb], x = p[sd.rev], y = p[1 - sd.rev], c = W[x][1], Z = HB_ZER[m];
      var besteak = X[m][x].filter(function(i){ return i !== y && hbOkW(i) && hbOkP(X.p[x].filter(function(pi){ var q = J.P[pi]; return q[2] === m && (q[0] === i || q[1] === i); })[0]); });
      var it = { hb:{ x:x, y:y, m:m, pi:sd.hb, besteak:besteak }, eu:W[x][0] + ' ' + Z[2] + ' ' + W[y][0], es:hbEs(x) + ' ' + Z[2] + ' ' + hbEs(y), tags:sd.tags };
      if (lv === 2){
        it.mota = 'idatzi';
        it.galdera = { forma:W[x][0], sub:HB_KAT[c] + ' · «' + hbEs(x) + '» · Idatzi bere ' + Z[0] + ': ' + hbPatroia(W[y][0]) + ' (' + W[y][0].replace(/\s/g, '').length + ' letra)' };
        it.ok = [W[y][0]].concat(besteak.map(function(i){ return W[i][0]; }));
        it.besteak = besteak.map(function(i){ return W[i][0]; });
        return it;
      }
      var tr = hbTranpak(m, lv, x, y, 3), o = shuffle([{ i:y }].concat(tr));
      it.mota = 'aukera';
      it.galdera = { forma:W[x][0], sub:HB_KAT[c] + (lv === 0 ? ' · «' + hbEs(x) + '»' : '') + ' · Zein da bere ' + Z[0] + '?' };
      it.aukerak = o.map(function(q){ return W[q.i][0]; });
      it.ok = o.map(function(q){ return q.i; }).indexOf(y);
      it.hb.aukerak = o.map(function(q){ return q.i; });
      it.hb.tranpa = tr.filter(function(q){ return q.tr; }).map(function(q){ return q.i; })[0];
      return it;
    }
    MAKE.sinonimoak = function(lv, sd){ return hbGaldera('s', lv, sd); };
    MAKE.antonimoak = function(lv, sd){ return hbGaldera('a', lv, sd); };
    // Bikoteak: 5 parejas (6 en el nivel 2) sin ninguna relación cruzada entre palabras de parejas distintas. 0 = de una sola clase;
    // 1 = las dos clases, con = o ↔ en cada palabra de la izquierda; 2 = sin pista y con dos palabras de más a la derecha
    MAKE.bikoteak = function(lv, sd){
      var J = hbJ(), X = hbIx(), W = J.W, n = lv === 2 ? 6 : 5, m0 = J.P[sd.hb][2];
      var cand = pool('bikoteak', lv).map(function(s){ return s.hb; }).filter(function(pi){ return pi !== sd.hb && (lv > 0 || J.P[pi][2] === m0); });
      var chosen = [sd.hb], ws = [J.P[sd.hb][0], J.P[sd.hb][1]];
      function libre(w){ return ws.every(function(u){ return !hbHur(u, w); }); }
      var byM = { s:shuffle(cand.filter(function(pi){ return J.P[pi][2] === 's'; })), a:shuffle(cand.filter(function(pi){ return J.P[pi][2] === 'a'; })) };
      var turn = m0 === 's' ? 'a' : 's';
      while (chosen.length < n){
        var list = lv === 0 ? byM[m0] : (byM[turn].length ? byM[turn] : byM[turn === 's' ? 'a' : 's']);
        if (!list.length) break;
        var pi = list.shift(), q = J.P[pi];
        if (libre(q[0]) && libre(q[1])){ chosen.push(pi); ws.push(q[0], q[1]); if (lv > 0) turn = turn === 's' ? 'a' : 's'; }
      }
      if (chosen.length < 3) return null;
      var pairs = shuffle(chosen).map(function(pi){
        var p = J.P[pi], r = rnd() < 0.5, a = r ? p[1] : p[0], b = r ? p[0] : p[1];
        return { l:W[a][0], r:W[b][0], sub:HB_ZER[p[2]][2] + ' ' + HB_ZER[p[2]][0], rel:p[2], pi:pi, a:a, b:b, tags:hbTags(pi, a) };
      });
      var dek = [];
      if (lv === 2){
        var mo = {}; ws.forEach(function(u){ mo[W[u][1]] = 1; });
        var dc = shuffle(W.map(function(w, i){ return i; }).filter(function(i){ return hbOkW(i) && libre(i); }));
        dek = dc.filter(function(i){ return mo[W[i][1]]; }).concat(dc.filter(function(i){ return !mo[W[i][1]]; })).slice(0, 2).map(function(i){ return W[i][0]; });
      }
      var tit = lv === 0 ? (m0 === 's' ? 'Sinonimoak (=): cada palabra con la que dice lo mismo' : 'Aurkakoak (↔): cada palabra con su contraria')
        : lv === 1 ? 'Sinonimoak (=) eta aurkakoak (↔): cada palabra con su pareja' : 'Sinonimoak eta aurkakoak, sin pista: a la derecha sobran dos';
      return { mota:'lotu', titulua:tit, pairs:pairs, dekoiak:dek, subak: lv === 1 ? 1 : 0, euEu:1, hb:{ pis:chosen }, eu:'', es:'', tags:[] };
    };
    function properFirst(si, t){
      var a = D.A[si]; if (a && a[0] && a[0][2]) return /^[A-ZÁÉÍÓÚÑ]/.test(a[0][2]);
      if (a && a[0] && a[0][1] === 'beste' && /propio|berezi/i.test(a[0][3])) return true;
      return /^[A-ZÁÉÍÓÚÑ]{2}/.test(t) || (/^[A-ZÁÉÍÓÚÑ]/.test(t) && a && a[0] && a[0][1] === 'unk');
    }
    function iturriaV(v){ return v[6] === 'mz' ? 'Mintzamena · hiztegia' : v[6] === 'os' ? 'Ostalaritza · glosarioa' : 'Hiztegia · Bakarka'; }
    function kasuAzalpena(k){ var c = KAS[k]; if (!c) return ''; return c.eu + ' · ' + c.qw + (c.tipo ? ' · ' + c.tipo : '') + (c.short ? ' (' + c.short + ')' : '') + (c.key ? '. ' + c.key : ''); }
    function varTags(si, vs){
      var t = []; vs.forEach(function(v){ var p = D.A[si][v[0]], c = v[2].charAt(0);
        if (c === 'k' && KAS[pk(p)]) t.push('k:' + pk(p));
        if (c === 'x'){ auxTags(axOf(p)).forEach(function(x){ t.push(x); }); }
      }); return t;
    }
    function zergatik(si, v){
      var p = D.A[si][v[0]], c = v[2].charAt(0), val = v[2].slice(2);
      if (c === 'k') return '«' + v[1] + '» (' + lab(val) + ') en lugar de «' + p[0] + '» (' + lab(pk(p)) + ')';
      if (c === 'a') return '«' + v[1] + '» (' + val + ') en lugar de «' + p[0] + '» (' + (p[3] || 'aditza') + ')';
      if (c === 'x'){ var x = D.AX[+val], y = axOf(p); return '«' + v[1] + '» (' + mirror(x) + ') no concuerda: «' + p[0] + '» es ' + mirror(y); }
      return '';
    }

    // ── API de preguntas
    var RECENT = [];
    function galdera(g, lv, o){
      o = o || {};
      var P = pool(g, lv);
      if (o.fokua){ var f = o.fokua; P = P.filter(function(sd){ return seedHas(sd, f); }); }
      if (!P.length) return null;
      // en los juegos de casos se elige primero el caso y luego la pieza: así salen también los casos raros
      // en Ordu Asmatu, primero el tipo de pregunta (grp): si no, casi todo sería la hora digital
      var byK = null, gk = function(sd){ return sd.k || sd.grp; };
      if (gk(P[0]) && !(g === 'sailkatu' && egoeraModua())){ byK = P._byK; if (!byK){ byK = {}; P.forEach(function(sd){ (byK[gk(sd)] = byK[gk(sd)] || []).push(sd); }); if (!o.fokua) P._byK = byK; } }
      var tries = 0, sd;
      do { sd = byK ? pick(byK[pick(Object.keys(byK))]) : pick(P); tries++; } while (tries < 12 && P.length > 6 && RECENT.indexOf(seedId(g, lv, sd)) >= 0);
      var id = seedId(g, lv, sd);
      RECENT.push(id); if (RECENT.length > 40) RECENT.shift();
      WF = o.fokua && HZ_JOKOAK[g] ? P : null;     // las ruedas se montan con todo el pool: con foco, solo con lo que lo cumple
      var it; try { it = MAKE[g](lv, sd); } finally { WF = null; }
      if (!it) return null;
      if (g === 'hizkiak') it.id = 'hizkiak:' + lv + ':' + hash(it.letrak.map(function(x){ return x.eu; }).join('|'));
      it.g = g; it.lv = lv; it.id = id; it.seed = sd;
      if (!it.tags) it.tags = sd.tags || [];
      return it;
    }
    var WF = null, HZ_JOKOAK = { hizkiak:1, hizkiaukerak:1, azalpenak:1 };
    function berriro(it){ var n = MAKE[it.g](it.lv, it.seed); n.g = it.g; n.lv = it.lv; n.id = it.id; n.seed = it.seed; n.berriz = 1; return n; }
    function seedId(g, lv, sd){ return g + ':' + lv + ':' + (sd.hb != null ? 'h' + sd.hb + (sd.rev ? 'r' : '') : sd.oid != null ? 'o' + sd.oid : sd.si != null ? sd.si + '.' + (sd.j != null ? sd.j : sd.vj != null ? sd.vj : '') : sd.vi != null ? 'v' + sd.vi : sd.ti != null ? 't' + sd.ti + sd.g + sd.f : sd.mz != null ? 'm' + sd.mz : sd.ax != null ? 'a' + sd.ax : sd.g != null ? 'g' + sd.g + (sd.label || '') : sd.lk != null ? 'l' + sd.lk + (sd.rev ? 'r' : '') : sd.lg != null ? 'lg' + sd.lg : sd.ks != null ? 'ks' + sd.ks : sd.zi != null ? 'z' + sd.zi : '?'); }
    function seedHas(sd, f){
      if (f.indexOf('c:') === 0){            // c:<tipo de palabra> (iz, ad, izl, zenb…) → los juegos de palabras sueltas y las ruedas
        var ct = f.slice(2);
        if (sd.c === 'zenb' || sd.zi != null) return ct === 'zenb';
        if (sd.c === 'kasu' || sd.si != null || sd.vi == null) return false;
        return D.V[sd.vi][3] === ct;
      }
      if (f.indexOf('e:') === 0){            // e:<campo>:<nivel> → palabras
        var bits = f.split(':'); if (sd.vi != null){ var v = D.V[sd.vi]; return v[4] === bits[1] && v[5] === bits[2]; }
        if (sd.ws) return sd.ws.some(function(vi){ var w = D.V[vi]; return w[4] === bits[1] && w[5] === bits[2]; });
        return false;
      }
      return (sd.tags || []).indexOf(f) >= 0;
    }
    function zenbat(g, lv){ return pool(g, lv).length; }

    // ── corrección
    function zuzendu(it, ans){
      if (it.mota === 'aukera') return { ok: +ans === it.ok };
      if (it.mota === 'egia') return { ok: !!ans === !!it.ok };
      if (it.mota === 'idatzi' && it.ordua && OR()){ var od = it.ordua; return OR().zuzendu(od.h, od.m, od.kasua, ans, { h24:od.h24, zatia:od.zatia }); }
      if (it.mota === 'idatzi'){ var a = norm(ans); return { ok: it.ok.some(function(x){ return norm(x) === a; }), gertu: it.ok.some(function(x){ return lev(norm(x), a) === 1; }) }; }
      if (it.mota === 'ordenatu'){ var got = (ans || []).map(norm).join(' '), want = it.toks.map(norm).join(' '); return { ok: got === want }; }
      if (it.mota === 'zuhaitza'){ var okk = ans && ans.k === it.ok.k && (!it.aukeraZ || ans.z === it.ok.z); return { ok: !!okk, fam: ans && ans.fam === it.ok.fam }; }
      if (it.mota === 'adarra'){ var f = ans && it.taula[ans.g]; return { ok: !!f && lc(f) === lc(it.ok.f), forma: f || null }; }
      if (it.mota === 'puzzlea'){
        var seq = (ans || []).map(function(x){ return lc(x.f); }), want2 = it.chips.map(function(c){ return lc(c.ok); });
        var formsOk = (ans || []).every(function(x){ return !x.decoy && x.ok != null && lc(x.f) === lc(x.ok); });
        return { ok: seq.join(' ') === want2.join(' '), formak: formsOk, sobra: (ans || []).some(function(x){ return x.decoy; }) };
      }
      if (it.mota === 'lotu') return { ok: (ans || []).every(Boolean), emaitzak: ans };
      if (it.mota === 'hizkiak'){
        // ans[i] = { a: lo escrito ('' si se pasó), ikusi: la letra llegó a salir, p: pistas pedidas (0–2) } → 1 bien · 0 mal · -1 pasada · null sin ver
        // las pistas no cambian la corrección: una letra acertada con pista cuenta como bien; solo se dice en el resumen
        var em = it.letrak.map(function(L, i){ var a = ans && ans[i]; if (!a || !a.ikusi) return null; if (!a.a) return -1; return hzOk(L, a.a) ? 1 : 0; });
        var bai = em.filter(function(r){ return r === 1; }).length, huts = em.filter(function(r){ return r === 0; }).length, pas = em.filter(function(r){ return r === -1; }).length;
        var pis = it.letrak.filter(function(L, i){ var a = ans && ans[i]; return a && a.ikusi && a.p > 0; }).length;
        return { ok: bai === em.length, emaitzak: em, bai: bai, huts: huts, pasa: pas, gabe: em.length - bai - huts - pas, pistak: pis };
      }
      return { ok:false };
    }
    // Hizkiak: una sola letra mientras se juega la rueda
    function hizkia(L, a){ var ok = hzOk(L, a); return { ok: ok, gertu: !ok && !!hzN(a) && L.ok.some(function(o){ return lev(hzN(o), hzN(a)) === 1; }) }; }
    function lev(a, b){
      if (Math.abs(a.length - b.length) > 1) return 2;
      var m = [], i, j; for (i = 0; i <= a.length; i++){ m[i] = [i]; } for (j = 0; j <= b.length; j++) m[0][j] = j;
      for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      return m[a.length][b.length];
    }

    // ── progreso: lista de preparación del examen
    function fix(st){ st = st && typeof st === 'object' ? st : {}; st.v = 1; st.el = st.el || {}; st.w = st.w || {}; st.s = st.s || {}; return st; }
    function push(rec, ok){ var m = /^(\d+)\|([01]*)$/.exec(rec || '') || [0, '0', '']; return (+m[1] + 1) + '|' + (m[2] + (ok ? '1' : '0')).slice(-BITS); }
    function erregistratu(st, it, res){
      st = fix(st);
      var ok = typeof res === 'object' && res ? !!res.ok : !!res;
      function tag(t, r){
        if (t.indexOf('w:') === 0){ var k = wkey(+t.slice(2)); st.w[k] = ((st.w[k] || '') + (r ? '1' : '0')).slice(-2); return; }
        if (t.indexOf('s:') === 0){ if (r) st.s[t.slice(2)] = 1; return; }
        st.el[t] = push(st.el[t], r);
      }
      if (it.mota === 'lotu' && res && res.emaitzak) it.pairs.forEach(function(p, i){ (p.tags || []).forEach(function(t){ tag(t, !!res.emaitzak[i]); }); });
      // la rueda: cada letra que salió cuenta para lo suyo (pasada = no la sabías); las que no llegaron a salir, no cuentan
      if (it.mota === 'hizkiak' && res && res.emaitzak) it.letrak.forEach(function(L, i){ var r = res.emaitzak[i]; if (r == null) return; (L.tags || []).forEach(function(t){ tag(t, r === 1); }); });
      var seen = {};
      (it.tags || []).forEach(function(t){ if (seen[t]) return; seen[t] = 1; tag(t, ok); });
      st.t = Date.now();
      return st;
    }
    function egoera(rec){
      var m = /^(\d+)\|([01]*)$/.exec(rec || ''); if (!m || !+m[1]) return { n:0, bai:0, azk:0, st:'⬜', r:0 };
      var bits = m[2], bai = bits.replace(/0/g, '').length, r = bits.length ? bai / bits.length : 0;
      return { n:+m[1], bai:bai, azk:bits.length, r:r, st: (+m[1] >= MASTER_N && r >= MASTER_R) ? '✓' : '◐' };
    }
    function zerrenda(st){
      st = fix(st);
      function row(tag, eu, es){ var e = egoera(st.el[tag]); return { tag:tag, eu:eu, es:es, n:e.n, bai:e.bai, azk:e.azk, r:e.r, st:e.st }; }
      var out = { kasuak:[], aditza:[], esaldia:[], orduak:[], harremanak:[], eremuak:[], iturriak:[] };
      D.EL.familiak.forEach(function(f){
        out.kasuak.push({ fam:f[0], eu:f[1], desc:f[3], rows: f[2].map(function(k){ var c = KAS[k]; return row('k:' + k, c.eu, c.qw + (c.short ? ' · ' + c.short : '')); }) });
      });
      out.aditza.push({ eu:'Denborak · tiempos', rows: D.EL.denborak.map(function(t){ return row('t:' + t[0], t[1], t[2] + ' · ' + t[3]); }) });
      out.aditza.push({ eu:'Laguntzailearen markoak · marcos', rows: D.EL.markoak.map(function(m){ return row('f:' + m[0], m[1], m[2] + ' · ' + m[3]); }) });
      out.aditza.push({ eu:'Pertsonak · personas', rows: D.EL.pertsonak.map(function(p){ return row('p:' + p[0], p[1], ''); }) });
      out.aditza.push({ eu:'Lokuzioak · aditz-lokuzioak', rows: D.EL.lokuzioak.map(function(l){ return row('l:' + l[0], l[1], l[2]); }) });
      out.esaldia = D.EL.esaldia.map(function(x){ return row('x:' + x[0], x[1], x[2]); });
      out.orduak = orJ() ? OR_EL.map(function(x){ return row('o:' + x[0], x[1], x[2]); }) : [];
      out.harremanak = hbJ() ? HB_EL.map(function(x){ return row('h:' + x[0], x[1], x[2]); }) : [];
      // campos × nivel
      var cells = {};
      D.V.forEach(function(v, vi){
        var key = v[4] + ':' + v[5], c = cells[key] || (cells[key] = { tot:0, ikasi:0, ikusi:0 });
        c.tot++; var r = st.w[wkey(vi)]; if (r){ c.ikusi++; if (r === '11') c.ikasi++; }
      });
      D.EL.eremuak.forEach(function(e){
        var r = { id:e[0], eu:e[1], es:e[2], mailak:{} };
        ['A1', 'A2', 'B1'].forEach(function(m){ var c = cells[e[0] + ':' + m]; if (!c) return; r.mailak[m] = { tot:c.tot, ikasi:c.ikasi, ikusi:c.ikusi, st: !c.ikusi ? '⬜' : (c.ikasi / c.tot >= MASTER_R ? '✓' : '◐') }; });
        if (Object.keys(r.mailak).length) out.eremuak.push(r);
      });
      // fuentes: frases trabajadas
      var by = {}; D.S.forEach(function(s){ var c = by[s[3]] || (by[s[3]] = { tot:0, ondo:0 }); c.tot++; if (st.s[hash(s[0])]) c.ondo++; });
      D.I.forEach(function(x, i){ var c = by[i] || { tot:0, ondo:0 }; out.iturriak.push({ tag:'i:' + x[0], eu:x[1], tot:c.tot, ondo:c.ondo, el:egoera(st.el['i:' + x[0]]), st: !c.ondo ? '⬜' : (c.ondo / c.tot >= MASTER_R ? '✓' : '◐') }); });
      // resumen
      var all = [].concat.apply([], out.kasuak.map(function(f){ return f.rows; })).concat([].concat.apply([], out.aditza.map(function(g){ return g.rows; })), out.esaldia, out.orduak, out.harremanak);
      var w = 0, wt = 0; out.eremuak.forEach(function(e){ Object.keys(e.mailak).forEach(function(m){ w += e.mailak[m].ikasi; wt += e.mailak[m].tot; }); });
      var sOk = Object.keys(st.s).length;
      out.laburpena = { elementuak:all.length, menderatuak:all.filter(function(r){ return r.st === '✓'; }).length, martxan:all.filter(function(r){ return r.st === '◐'; }).length, hitzak:w, hitzakGuztira:wt, esaldiak:sOk, esaldiakGuztira:D.S.length };
      return out;
    }
    // elementos para «Prestatu ahulenak»: los empezados y flojos primero, luego los que faltan (en orden de programa)
    function ahulenak(st, n){
      var z = zerrenda(st), rows = [].concat.apply([], z.kasuak.map(function(f){ return f.rows; })).concat([].concat.apply([], z.aditza.map(function(g){ return g.rows; })), z.esaldia, z.orduak, z.harremanak);
      rows = rows.filter(function(r){ return r.st !== '✓' && jokoakFor(r.tag).some(function(x){ return zenbat(x[0], x[1]) > 0 && pool(x[0], x[1]).some(function(sd){ return seedHas(sd, r.tag); }); }); });
      var started = rows.filter(function(r){ return r.st === '◐'; }).sort(function(a, b){ return a.r - b.r || b.n - a.n; });
      var fresh = rows.filter(function(r){ return r.st === '⬜'; });
      return started.concat(fresh).slice(0, n || 4);
    }
    // qué juegos entrenan cada elemento
    function jokoakFor(tag){
      var t = tag.split(':')[0], id = tag.slice(t.length + 1);
      if (t === 'k') return id === 'mugagabe' ? [['zuhaitza', 1], ['osatu', 1], ['adarra', 1]] : [['sailkatu', 1], ['osatu', 1], ['zuhaitza', 1], ['adarra', 1], ['sailkatu', 0], ['lotu', 1], ['lokuzioak', 2]];
      if (t === 'l') return id === 'nori' ? [['lokuzioak', 1], ['lokuzioak', 2]] : [['lokuzioak', 0], ['lokuzioak', 1], ['lokuzioak', 2]];
      if (tag === 'x:erregimena') return [['lokuzioak', 2]];
      if (t === 't') return id === 'si' ? [['denbora', 2]] : [['denbora', 0], ['denbora', 1], ['denbora', 2]];
      if (t === 'f' || t === 'p') return [['ispilua', 0], ['ispilua', 1], ['ispilua', 2], ['lotu', 2]];
      if (tag === 'x:ordena') return [['ordena', 0], ['ordena', 1], ['puzzlea', 0], ['puzzlea', 1]];
      if (tag === 'x:funtzioa') return [['sailkatu', 2]];
      if (tag === 'x:egoera') return [['sailkatu', 1]];
      if (tag === 'x:esanahia') return [['zein', 0], ['zein', 1], ['egia', 1], ['osatu', 0]];
      if (tag === 'x:zuzena') return [['zein', 2], ['egia', 2]];
      if (t === 'e') return [['zein', 0], ['egia', 0]];
      if (t === 'o') return [['orduak', 0], ['orduak', 1], ['orduak', 2]];
      if (t === 'h'){ var hg = id.charAt(0) === 's' ? 'sinonimoak' : 'antonimoak'; return [[hg, 0], [hg, 1], [hg, 2], ['bikoteak', 1], ['bikoteak', 2]]; }
      return [['zein', 1], ['egia', 1], ['ordena', 1]];
    }
    // plan de un saio: lista de [juego, nivel, foco]
    var AZTERKETA = [['zein', 0], ['egia', 0], ['lotu', 0], ['sinonimoak', 0], ['antonimoak', 0], ['zein', 1], ['egia', 1], ['osatu', 0], ['sailkatu', 1], ['osatu', 1], ['zuhaitza', 1], ['adarra', 1], ['sailkatu', 0],
      ['denbora', 0], ['denbora', 1], ['ispilua', 0], ['ispilua', 1], ['lokuzioak', 0], ['lokuzioak', 1], ['lokuzioak', 2], ['ordena', 1], ['puzzlea', 1], ['orduak', 0], ['orduak', 1], ['bikoteak', 1], ['sailkatu', 2], ['zein', 2], ['egia', 2]];
    function plana(mota, st, n){
      var out = [];
      if (mota === 'azterketa'){ AZTERKETA.forEach(function(x){ if (zenbat(x[0], x[1]) > 0) out.push([x[0], x[1], null]); }); return out; }
      var ah = ahulenak(st, 4); if (!ah.length) return out;
      n = n || 12;
      for (var i = 0; out.length < n && i < n * 4; i++){
        var r = ah[i % ah.length], js = jokoakFor(r.tag).filter(function(x){ return pool(x[0], x[1]).some(function(sd){ return seedHas(sd, r.tag); }); });
        if (js.length) out.push(js[i % js.length].concat([r.tag]));
      }
      return out;
    }

    // ── Txapeldun: una macro partida a la carta
    // cfg = { jokoak: [ids] (vacío = todos, al azar), maila: 0|1|2|'nahasia'|'goraka', n: pruebas, gaiak: [k:…, t:…, c:…] }
    // Cada prueba es [juego, nivel, foco]. Con temas, cada prueba trabaja uno (por turnos, barajados) en un juego elegido que
    // tenga preguntas de ese tema; si en su nivel no hay, se busca en el nivel más cercano. Sin temas, juegos al azar
    // sin repetir el anterior. → { plan, falta: temas sin ningún juego, jokoak: juegos con preguntas }
    var HZ_OSO = { hizkiak:1, hizkiaukerak:1, azalpenak:1 };
    function txapLv(cfg, i, n){ var m = cfg.maila; if (m === 'nahasia') return Math.floor(rnd() * 3); if (m === 'goraka') return Math.min(2, Math.floor(i * 3 / Math.max(1, n))); return +m || 0; }
    // ¿tiene el juego preguntas de ese tema en ese nivel? (con los filtros de ahora; se guarda hasta que cambian)
    // una rueda con foco necesita bastantes palabras de ese tema (al menos 8 letras): se piden 40
    function txBadu(g, lv, tag){
      var k = 'tx:' + g + ':' + lv + ':' + (tag || '') + ':' + F.maila + ':' + F.iturria;
      if (!(k in CACHE)) CACHE[k] = !tag ? zenbat(g, lv) > 0 : HZ_OSO[g] ? pool(g, lv).filter(function(sd){ return seedHas(sd, tag); }).length >= 40 : pool(g, lv).some(function(sd){ return seedHas(sd, tag); });
      return CACHE[k];
    }
    // los juegos que tienen preguntas de cada tema, en algún nivel: { tag: [juegos] }
    function txGaiak(tags){
      var out = {};
      tags.forEach(function(t){ out[t] = JOKOAK.map(function(j){ return j.id; }).filter(function(g){ return [0, 1, 2].some(function(lv){ return txBadu(g, lv, t); }); }); });
      return out;
    }
    function txapelduna(cfg){
      cfg = cfg || {};
      var ids = (cfg.jokoak && cfg.jokoak.length ? cfg.jokoak : JOKOAK.map(function(j){ return j.id; })).filter(function(id){ return BYID[id]; });
      var n = Math.max(1, Math.min(60, +cfg.n || 15)), gaiak = shuffle(cfg.gaiak || []), plan = [], falta = [], prev = null;
      var lvsOf = function(lv){ return lv === 0 ? [0, 1, 2] : lv === 1 ? [1, 0, 2] : [2, 1, 0]; }, badu = txBadu;
      var hasGames = ids.filter(function(g){ return [0, 1, 2].some(function(lv){ return badu(g, lv, null); }); });
      var ok = gaiak.filter(function(t){ var any = hasGames.some(function(g){ return [0, 1, 2].some(function(lv){ return badu(g, lv, t); }); }); if (!any) falta.push(t); return any; });
      for (var i = 0; i < n && hasGames.length; i++){
        var lv = txapLv(cfg, i, n), tag = ok.length ? ok[i % ok.length] : null, pickd = null;
        var tries = lvsOf(lv);
        for (var a = 0; a < tries.length && !pickd; a++){
          var c = hasGames.filter(function(g){ return badu(g, tries[a], tag); });
          if (c.length > 1 && prev) c = c.filter(function(g){ return g !== prev; });
          if (c.length > 2){ var c2 = c.filter(function(g){ return !HZ_OSO[g] || rnd() < 0.5; }); if (c2.length) c = c2; }     // las ruedas (21 letras) salen menos
          if (c.length) pickd = [pick(c), tries[a]];
        }
        if (!pickd) continue;
        prev = pickd[0];
        plan.push([pickd[0], pickd[1], tag]);
      }
      return { plan:plan, falta:falta, jokoak:hasGames };
    }

    return {
      D:D, JOKOAK:JOKOAK, BYID:BYID, OR_EL:OR_EL, HB_EL:HB_EL, HB_KAT:HB_KAT, HB_ZER:HB_ZER, hbEs:hbEs, KAS:KAS, KAS_ORD:KAS_ORD, FAM:FAM, ROLE:ROLE, TENS:TENS, EREMU:EREMU, FR_LBL:FR_LBL, ZENB_LBL:ZENB_LBL, TENSE:TENSE,
      iragazi:function(f){ if (f){ if (f.maila) F.maila = f.maila; if (f.iturria) F.iturria = f.iturria; } CACHE = {}; return { maila:F.maila, iturria:F.iturria }; },
      iragazkiak:function(){ return { maila:F.maila, iturria:F.iturria }; },
      egoeraModua:egoeraModua,
      zenbat:zenbat, galdera:galdera, berriro:berriro, zuzendu:zuzendu, hizkia:hizkia, hzPista:hzPista, hzAzalpena:hzAzalpena, azAnalisia:azAnalisia, esaldiLerroak:esaldiLerroak,
      badu:function(g, lv, tag){ return pool(g, lv).some(function(sd){ return seedHas(sd, tag); }); },
      tokens:tokens, testua:testua, piezak:piezak, mirror:mirror, axOf:axOf, formak:formak, lab:lab, kasuAzalpena:kasuAzalpena, wkey:wkey, hash:hash,
      erregistratu:erregistratu, zerrenda:zerrenda, ahulenak:ahulenak, jokoakFor:jokoakFor, plana:plana, txapelduna:txapelduna, txGaiak:txGaiak, egoera:egoera, fix:fix,
      _pool:pool, norm:norm
    };
  }

  root.JOKOA_MOTORRA = { sortu:sortu, JOKOAK:JOKOAK };
})(typeof window !== 'undefined' ? window : globalThis);
