/* ══ Armairua · Orduak: las reglas de la hora en euskera (sin DOM) ══════════════════
   Lo usan el juego «Ordu Asmatu» de jokoa.html (armairua-jokoa-motorra.js) y el
   extractor de frases tools/jokoa/orduak.mjs.

   Las reglas salen de los documentos de la carpeta EUS, no de Claude:
   · Euskaltzaindia, «Orduak nola esan» y «Zenbakien deklinabideaz (hiru, lau)»
     (recopilación de arauak del euskaltegi): ordu bata, ordu biak, hirurak…;
     ordu bat eta erdiak, hiru eta erdiak; ordu bata eta laurden / ordu bat eta
     laurdenak; hamarrak hamar gutxi(ago)(tan); seiak eta bostean; hiruretan,
     lauretan (no *hiruetan, *lauetan); zazpirak, zortzirak «bigarren mailan»;
     cifras: 15:00etan, 15:03an, 15:30ean.
   · IVAP, libro de estilo, «Ordua» (pp. 106–107): *lau t'erdiak no; 01:00ean,
     09:00etan, 22:00etatik 23:00etara, 05:20an, 05:15ean, 05:30ean.
   · Fichas del euskaltegi (B1 · ORDUA ETA DATA): ORDUAK (teoría), ORDUA
     ariketatxoa (tabla 13:05 … 23:55) y el test ORDUAK DATAK (los errores:
     *ordubiak, *hiruetan, *seiretan, *zazpirak, *t'erdietan, *hamarretan…).
   · Mintzamena (Gobierno Vasco), pp. 24–25, y Ostalaritza 10 · Itxiera (HABE):
     las tablas «Zer ordu da?», «Zer ordutan?» y «Zer ordutatik zer ordutara?».
   · Abarrak (A2), Maldrilgo apunteak (A1) y los Gramatika lan-koadernoak de HABE
     (A1.2, A2.2): las partes del día (goizaldeko, goizeko, eguerdiko,
     arratsaldeko, arratseko, gaueko) con la hora en que sale cada una.

   API (window.ORDUAK en el navegador, module.exports en node):
   · formak(h, m, kasua, { formala }) → { onak:[…], kanon, mota } | null
       h: 0–23 (o 1–12), m: 0–59; kasua: nor | non | nondik | nora | arte.
       Solo los minutos que salen en las fuentes: todos hasta y media; después,
       de cinco en cinco (…hogeita bost gutxi, laurden gutxi, bost gutxi).
   · zatiak(h24) → { kanon, onak } · la parte del día.
   · tranpak(h, m, kasua, { rnd, n, h24 }) → [{ f, why, mota }] · respuestas
       falsas: errores documentados y otras horas (con la hora que dicen).
   · zuzendu(h, m, kasua, testua, { h24, zatia:'behar'|'aukeran'|'ez' }) → { ok, gertu, oharra }
       zatia: behar = hay que decir la parte del día (menos en la lectura de 24 horas);
       aukeran = puede ir; ez = ya está en la frase. Sin h24 ni zatia, no puede ir.
   · bilatu(testua) → [{ i, f, zatia, h, m, kasua }] · las horas de un texto.
   · zifra(h24, m, kasua) → { ok, tranpak } · 07:30ean, 09:00etatik…
   · ARAUAK[mota] · la regla y su fuente, para la explicación.
   ════════════════════════════════════════════════════════════════════════ */
(function(root){
  'use strict';

  var UNI = ['', 'bat', 'bi', 'hiru', 'lau', 'bost', 'sei', 'zazpi', 'zortzi', 'bederatzi', 'hamar', 'hamaika', 'hamabi', 'hamahiru', 'hamalau', 'hamabost', 'hamasei', 'hamazazpi', 'hemezortzi', 'hemeretzi'];
  function zenb(n){
    if (n < 20) return UNI[n];
    if (n === 20) return 'hogei';
    if (n < 40) return 'hogeita ' + UNI[n - 20];
    if (n === 40) return 'berrogei';
    return 'berrogeita ' + UNI[n - 40];
  }
  // el número con su caso en singular (seiak eta bostean, hirurak eta hiruan): la última palabra manda
  function atz(w, k){
    var i = w.lastIndexOf(' '), a = w.slice(0, i + 1), b = w.slice(i + 1), c = b.slice(-1);
    var S = { non:['n', 'an', 'rean', 'ean'], nondik:['tik', 'tik', 'retik', 'etik'], nora:['ra', 'ra', 'rera', 'era'] }[k];
    var j = c === 'a' ? 0 : /[eiou]/.test(c) ? 1 : c === 'r' ? 2 : 3;
    return a + b + S[j];
  }

  // las horas: nominativo (Zer ordu da?), la base de «eta erdiak» y los tres casos de lugar en el tiempo
  var HN = [null, 'ordu bata', 'ordu biak', 'hirurak', 'laurak', 'bostak', 'seiak', 'zazpiak', 'zortziak', 'bederatziak', 'hamarrak', 'hamaikak', 'hamabiak'];
  var HE = [null, 'ordu bat', 'ordu bi', 'hiru', 'lau', 'bost', 'sei', 'zazpi', 'zortzi', 'bederatzi', 'hamar', 'hamaika', 'hamabi'];
  var HON = [null, 'ordu batean', 'ordu bietan', 'hiruretan', 'lauretan', 'bostetan', 'seietan', 'zazpietan', 'zortzietan', 'bederatzietan', 'hamarretan', 'hamaiketan', 'hamabietan'];
  var HONDIK = [null, 'ordu batetik', 'ordu bietatik', 'hiruretatik', 'lauretatik', 'bostetatik', 'seietatik', 'zazpietatik', 'zortzietatik', 'bederatzietatik', 'hamarretatik', 'hamaiketatik', 'hamabietatik'];
  var HNORA = [null, 'ordu batera', 'ordu bietara', 'hiruretara', 'lauretara', 'bostetara', 'seietara', 'zazpietara', 'zortzietara', 'bederatzietara', 'hamarretara', 'hamaiketara', 'hamabietara'];
  var KASUAK = ['nor', 'non', 'nondik', 'nora', 'arte'];
  var GALDERA = { nor:'Zer ordu da?', non:'Zer ordutan?', nondik:'Zer ordutatik?', nora:'Zer ordutara?', arte:'Zer ordu arte?' };

  function h12(h){ h = ((+h % 12) + 12) % 12; return h === 0 ? 12 : h; }
  function hurrengoa(h){ return h12(h) % 12 + 1; }
  function badago(m){ return m >= 0 && m < 60 && (m <= 30 || m % 5 === 0); }
  function motaOf(m){ return m === 0 ? 'puntu' : m === 15 ? 'laurden' : m === 30 ? 'erdi' : m === 45 ? 'laurdengutxi' : m < 30 ? 'eta' : 'gutxi'; }

  // ── todas las formas buenas de una hora en un caso
  function formak(h, m, kasua, o){
    o = o || {}; m = +m; if (!badago(m) || KASUAK.indexOf(kasua) < 0) return null;
    var H = h12(h), N = hurrengoa(h), mota = motaOf(m), onak = [], formal = [];
    var G = m > 30 ? (m === 45 ? 'laurden' : zenb(60 - m)) : '';
    function gu(suf){ return [HN[N] + ' ' + G + ' gutxi' + suf, HN[N] + ' ' + G + ' gutxiago' + suf]; }
    if (kasua === 'nor' || kasua === 'arte'){
      if (mota === 'puntu') onak = [HN[H]];
      else if (mota === 'laurden'){ onak = [HN[H] + ' eta laurden', HE[H] + ' eta laurdenak']; formal = [HN[H] + ' eta hamabost']; }
      else if (mota === 'erdi'){ onak = [HE[H] + ' eta erdiak']; formal = [HN[H] + ' eta hogeita hamar']; }
      else if (mota === 'eta') onak = [HN[H] + ' eta ' + zenb(m)];
      else onak = gu('');
      if (kasua === 'arte'){ onak = onak.map(function(f){ return f + ' arte'; }); formal = []; }
    } else if (kasua === 'non'){
      if (mota === 'puntu'){ onak = [HON[H]]; if (H === 2) formal = ['bietan']; }
      else if (mota === 'laurden') onak = [HN[H] + ' eta laurdenetan', HE[H] + ' eta laurdenetan', HN[H] + ' eta hamabostean'];
      else if (mota === 'erdi'){ onak = [HE[H] + ' eta erdietan']; formal = [HN[H] + ' eta hogeita hamarrean']; }
      else if (mota === 'eta') onak = [HN[H] + ' eta ' + atz(zenb(m), 'non')];
      else onak = gu('tan');
    } else {
      var T = kasua === 'nondik' ? HONDIK : HNORA, suf = kasua === 'nondik' ? 'tik' : 'ra';
      if (mota === 'puntu') onak = [T[H]];
      else if (mota === 'laurden') onak = [HN[H] + ' eta laurdenet' + (suf === 'tik' ? 'atik' : 'ara'), HE[H] + ' eta laurdenet' + (suf === 'tik' ? 'atik' : 'ara')];
      else if (mota === 'erdi') onak = [HE[H] + ' eta erdiet' + (suf === 'tik' ? 'atik' : 'ara')];
      else if (mota === 'eta') onak = [HN[H] + ' eta ' + atz(zenb(m), kasua)];
      else onak = gu(suf === 'tik' ? 'tatik' : 'tara');
    }
    // la lectura de 24 horas (hamazazpiak eta berrogeita bostean): Mintzamena y Euskaltzaindia la dan para usos formales
    if (o.formala && o.h24 != null && o.h24 >= 13 && m > 0 && (kasua === 'nor' || kasua === 'non')){
      var w = zenb(o.h24), mm = kasua === 'non' ? atz(zenb(m), 'non') : zenb(m);
      formal.push(w + 'ak eta ' + mm, w + ' eta ' + mm);
    }
    return { onak: o.formala ? onak.concat(formal) : onak, kanon: onak[0], mota: mota === 'laurdengutxi' ? 'gutxi' : mota, kasua: kasua };
  }

  // ── la parte del día: la que dicen las fuentes para cada hora (la primera es la que se enseña)
  // 01:00 goizaldeko (Abarrak), 04:00 y 06:30 goizaldeko (HABE A1.2); 02:00, 03:00, 04:15, 05:15 goizeko (Ostalaritza, test);
  // 12:00–13:30 eguerdiko; 14:25 «eguerdiko (arratsaldeko)» (HABE A1.2); 14:00–20:30 arratsaldeko; 20:35 arratseko (HABE A1.2);
  // 21:00–23:45 y 00:00–00:05 gaueko.
  function zatiak(h24){
    h24 = ((+h24 % 24) + 24) % 24;
    if (h24 === 0) return { kanon:'gaueko', onak:['gaueko'] };
    if (h24 <= 5) return { kanon:'goizaldeko', onak:['goizaldeko', 'goizeko'] };
    if (h24 === 6) return { kanon:'goizeko', onak:['goizeko', 'goizaldeko'] };
    if (h24 <= 11) return { kanon:'goizeko', onak:['goizeko'] };
    if (h24 <= 13) return { kanon:'eguerdiko', onak:['eguerdiko'] };
    if (h24 === 14) return { kanon:'arratsaldeko', onak:['arratsaldeko', 'eguerdiko'] };
    if (h24 <= 19) return { kanon:'arratsaldeko', onak:['arratsaldeko'] };
    if (h24 === 20) return { kanon:'arratsaldeko', onak:['arratsaldeko', 'arratseko'] };
    if (h24 === 21) return { kanon:'gaueko', onak:['gaueko', 'arratseko'] };
    return { kanon:'gaueko', onak:['gaueko'] };
  }
  var ZATIAK = ['goizaldeko', 'goizeko', 'eguerdiko', 'arratsaldeko', 'arratseko', 'iluntzeko', 'gaueko'];
  var ZATI_ES = { goizaldeko:'de la madrugada', goizeko:'de la mañana', eguerdiko:'del mediodía', arratsaldeko:'de la tarde', arratseko:'del anochecer', iluntzeko:'del anochecer', gaueko:'de la noche' };

  // ── las reglas, con su fuente (la explicación que sale al contestar)
  var IT = {
    eus:'Euskaltzaindia · «Orduak nola esan»', ivap:'IVAP · libro de estilo, «Ordua» (pp. 106–107)', fitxa:'Euskaltegiko fitxa · ORDUAK (ORDUA ETA DATA)',
    test:'Euskaltegiko fitxa · test ORDUAK DATAK', mz:'Mintzamena (Gobierno Vasco), pp. 24–25', os:'Ostalaritza 10 · Itxiera (HABE)',
    abarrak:'Abarrak · oinarrizko gramatika (A2)', habe:'HABE · Gramatika lan-koadernoa (A1.2 y A2.2)', zenb:'Euskaltzaindia · «Zenbakien deklinabideaz (hiru, lau)»'
  };
  var ARAUAK = {
    puntu:{ eu:'Ordu osoak: ordu bata, ordu biak, hirurak, laurak… hamabiak (plurala; bata singularra).', es:'Las horas en punto van en plural con -ak, menos «ordu bata».', it:[IT.eus, IT.fitxa, IT.mz, IT.os] },
    laurden:{ eu:'Laurdena: hirurak eta laurden edo hiru eta laurdenak; ordu bata eta laurden edo ordu bat eta laurdenak.', es:'Y cuarto: la hora con -ak + «eta laurden», o el número solo + «eta laurdenak».', it:[IT.eus, IT.ivap, IT.fitxa, IT.mz] },
    erdi:{ eu:'Erdia: ordu bat eta erdiak, ordu bi eta erdiak, hiru eta erdiak (zenbakia bakarrik + eta erdiak). Ez *hirurak eta erdiak, ez *lau t\'erdiak.', es:'Y media: el número sin -ak + «eta erdiak».', it:[IT.eus, IT.ivap, IT.fitxa, IT.habe] },
    eta:{ eu:'Minutuak, eta erdiak arte: ordua (-ak) + eta + minutuak: bostak eta hamar, ordu biak eta hogei.', es:'Hasta la media: la hora con -ak + «eta» + los minutos.', it:[IT.eus, IT.ivap, IT.fitxa, IT.os] },
    gutxi:{ eu:'Eta erdietatik aurrera, hurrengo ordua + falta diren minutuak + gutxi (edo gutxiago): 07:40 = zortziak hogei gutxi; 08:45 = bederatziak laurden gutxi.', es:'Pasada la media: la hora siguiente + los minutos que faltan + «gutxi» (o «gutxiago»).', it:[IT.eus, IT.fitxa, IT.os, IT.mz] },
    non:{ eu:'Zer ordutan? Orduei plurala: hiruretan, lauretan, seietan (ordu batean, singularra); minutuei singularra: seiak eta bostean, laurak eta hogeian; erdietan, laurdenetan, gutxitan.', es:'¿A qué hora?: la hora en plural (-etan), los minutos en singular (-(e)an).', it:[IT.eus, IT.fitxa, IT.mz, IT.os] },
    nondik:{ eu:'Zer ordutatik zer ordutara? Ordutik: -etatik (bederatzietatik, ordu batetik); ordura: -etara (ordu bietara, hamabiak laurden gutxitara).', es:'De… a…: -etatik y -etara (ordu bat: batetik, batera).', it:[IT.mz, IT.os, IT.ivap] },
    arte:{ eu:'Arte: ordua nominatiboan + arte (zazpiak arte, gaueko hamabiak arte).', es:'«Hasta»: la hora tal cual + «arte».', it:[IT.test, IT.eus] },
    zatiak:{ eu:'Orduaren aurretik: goizaldeko, goizeko, eguerdiko, arratsaldeko, gaueko (goizeko hamar eta erdiak; gaueko hamar eta erdiak).', es:'La parte del día va delante: de la madrugada, de la mañana, del mediodía, de la tarde, de la noche.', it:[IT.os, IT.abarrak, IT.habe, IT.mz] },
    zifra:{ eu:'Zifretan: orduei plurala (09:00etan, 22:00etatik 23:00etara; 01:00ean), minutuei singularra, irakurtzen den bezala (05:05ean, 05:20an, 05:30ean).', es:'En cifras: la hora en punto en plural (-etan), menos la una; con minutos, la terminación de cómo se lee el minuto.', it:[IT.ivap, IT.eus, IT.habe, IT.test] }
  };
  ARAUAK.nora = ARAUAK.nondik;

  // ── errores documentados (las trampas de las fichas y de las normas)
  var HUTSAK = {
    r:'«hiru» y «lau» toman -r- en plural: hirurak, laurak, hiruretan, lauretan (Euskaltzaindia; el test marca *hiruetan, *lauetan, *lauak).',
    rPlus:'*seirak, *zazpirak, *zortzirak, *seiretan: la -r- solo la llevan hiru y lau (Euskaltzaindia: zazpirak, zortzirak «bigarren mailan»; test ORDUAK).',
    lotua:'«ordu biak», «ordu bata» se escriben separados (test ORDUAK: *ordubiak).',
    terdi:'«t\'erdiak» es coloquial: en la norma, «eta erdiak» (IVAP: *lau t\'erdiak).',
    erdiak:'Con «eta erdiak» el número va solo: hiru eta erdiak, no *hirurak eta erdiak (Euskaltzaindia; HABE A1.2).',
    minPl:'Los minutos van en singular: seiak eta bostean, hamarrak eta hamarrean (no *hamarretan, *bostetan; test ORDUAK).',
    gutxigo:'Se escribe «gutxiagotan» o «gutxitan» (test ORDUAK: *gutxigotan).',
    kasuaNon:'«Zer ordutan?» pide -(e)tan / -(e)an: la hora sola (nominativo) responde a «Zer ordu da?».',
    kasuaNor:'«Zer ordu da?» se contesta con la hora tal cual: -(e)tan / -(e)an es «a las…».',
    kasuaBeste:'Mira el caso: -tik es «desde», -ra es «hasta / a», -(e)tan es «a las».',
    eta1:'Hasta la media se dice la hora que ha pasado + «eta»; pasada la media, la hora que viene + «gutxi».',
    zifraPl:'En cifras, la hora en punto va en plural (09:00etan, 09:00etatik), y los minutos en singular (07:30ean, 11:20an) (IVAP; HABE A1.2).'
  };

  function dropR(f){ return f.replace(/\b(hiru|lau)r(ak|etan|etatik|etara)\b/g, '$1$2'); }
  function addR(f){ return f.replace(/\b(sei|zazpi|zortzi)(ak|etan|etatik|etara)\b/g, '$1r$2'); }
  function lotu(f){ return f.replace(/\bordu (bata|biak|bat|bi)\b/, 'ordu$1'); }
  function terdi(f){ return f.replace(/ eta erdi/, ' t\'erdi'); }
  function minPl(f){
    var m = / eta ((?:hogeita |berrogeita )?[a-z]+?)(r?ean|an|n)$/.exec(f); if (!m) return null;
    var w = m[1]; if (/^(laurden|erdi)/.test(w)) return null;
    var c = w.slice(-1); return f.slice(0, m.index) + ' eta ' + w + (c === 'r' ? 'retan' : /[aeiou]/.test(c) ? 'etan' : 'etan');
  }
  function irakurri(H, m){ var s = String(H).padStart ? String(H).padStart(2, '0') : ('0' + H).slice(-2); return s + ':' + ('0' + m).slice(-2); }

  // ── las respuestas falsas de una pregunta: primero errores de forma documentados, luego otras horas
  function tranpak(h, m, kasua, o){
    o = o || {}; var rnd = o.rnd || Math.random, n = o.n || 3;
    var F = formak(h, m, kasua); if (!F) return [];
    var good = {}; KASUAK.forEach(function(k){ var x = formak(h, m, k, { formala:1, h24:o.h24 }); if (x && k === kasua) x.onak.forEach(function(f){ good[f] = 1; }); });
    var k0 = F.kanon, H = h12(h), forma = [], beste = [];
    function add(arr, f, why, mota){ if (!f || good[f] || f === k0) return; if (forma.concat(beste).some(function(x){ return x.f === f; })) return; arr.push({ f:f, why:why, mota:mota }); }
    // forma: lo que marcan las fichas y las normas
    if (/\b(hiru|lau)r(ak|etan|etatik|etara)\b/.test(k0)) add(forma, dropR(k0), HUTSAK.r, 'r');
    if (/\b(sei|zazpi|zortzi)(ak|etan|etatik|etara)\b/.test(k0)) add(forma, addR(k0), HUTSAK.rPlus, 'rPlus');
    if (/\bordu (bata|biak)\b/.test(k0) && rnd() < 0.5) add(forma, lotu(k0), HUTSAK.lotua, 'lotua');
    if (F.mota === 'erdi'){
      add(forma, terdi(k0), HUTSAK.terdi, 'terdi');
      if (H >= 3) add(forma, k0.replace(HE[H] + ' eta erdi', HN[H] + ' eta erdi'), HUTSAK.erdiak, 'erdiak');
    }
    if (kasua === 'non' && F.mota === 'eta') add(forma, minPl(k0), HUTSAK.minPl, 'minPl');
    if (kasua === 'non' && F.mota === 'gutxi' && rnd() < 0.4) add(forma, k0.replace(/gutxitan$/, 'gutxigotan'), HUTSAK.gutxigo, 'gutxigo');
    // el caso
    if (kasua === 'non') add(forma, formak(h, m, 'nor').kanon, HUTSAK.kasuaNon, 'kasua');
    else if (kasua === 'nor') add(forma, formak(h, m, 'non').kanon, HUTSAK.kasuaNor, 'kasua');
    else { var ot = formak(h, m, kasua === 'nondik' ? 'nora' : 'nondik'); if (ot && kasua !== 'arte') add(forma, ot.kanon, HUTSAK.kasuaBeste, 'kasua'); if (kasua === 'arte') add(forma, formak(h, m, 'nora').kanon, HUTSAK.kasuaBeste, 'kasua'); }
    // otras horas: la de antes / la de después con «eta» y «gutxi» cambiados, y las agujas al revés
    function other(h2, m2, why){ var x = formak(h2, m2, kasua); if (x) add(beste, x.kanon, why + ' «' + x.kanon + '» = ' + irakurri(h12(h2), m2) + '.', 'ordua'); }
    if (m > 30 && m !== 45) other(H, 60 - m, HUTSAK.eta1);
    if (m > 0 && m < 30 && m !== 15) other(hurrengoa(H), 60 - m, HUTSAK.eta1);
    if (m > 30) other(H === 1 ? 12 : H - 1, m, 'La hora que viene, no la que ha pasado:');
    if (m === 45) other(H, 15, HUTSAK.eta1);
    if (m === 15) other(hurrengoa(H), 45, HUTSAK.eta1);
    if (m % 5 === 0){ var hh = m / 5 || 12, mm = (H % 12) * 5; if (badago(mm) && !(hh === H && mm === m)) other(hh, mm, 'Las agujas al revés:'); }
    other(hurrengoa(H), m, 'Una hora de más:');
    other(H === 1 ? 12 : H - 1, m, 'Una hora de menos:');
    function shuf(a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    // o.forma: cuántas de forma como mucho (en el nivel fácil, una: el juego es leer el reloj)
    var nf = Math.min(o.forma != null ? o.forma : n, forma.length);
    return shuf(forma).slice(0, nf).concat(shuf(beste)).slice(0, n);
  }

  // ── corrección de lo escrito
  function nrm(s){
    return String(s == null ? '' : s).toLowerCase().replace(/[’´`‘]/g, "'").replace(/\(ago\)/g, '').replace(/[¿?¡!.,;:«»"“”]/g, ' ')
      .replace(/\s+/g, ' ').trim().replace(/\s+(da|dira)$/, '').replace(/\s+\(?(puntuan|puntu-puntuan)\)?$/, '').trim();
  }
  function zuzendu(h, m, kasua, testua, o){
    o = o || {}; var t = nrm(testua), z = null;
    var w0 = t.split(' ')[0];
    if (ZATIAK.indexOf(w0) >= 0){ z = w0; t = t.slice(w0.length).trim(); }
    var F = formak(h, m, kasua, { formala:1, h24:o.h24 }); if (!F) return { ok:false };
    var onak = F.onak.map(nrm), hit = onak.indexOf(t) >= 0;
    var oharra = '';
    if (!hit){
      // los errores documentados, en cualquiera de las formas buenas (bost eta laurdenetan → *bost eta laurdenetan no; hamabostean → *hamabostetan)
      var tr = tranpak(h, m, kasua, { n:20, rnd:function(){ return 0; }, h24:o.h24 });
      tr.slice().forEach(function(x){ if (x.mota !== 'ordua') tr.push({ f:dropR(x.f), why:x.why }); });   // dos errores juntos: *lauak eta erdiak
      F.onak.forEach(function(f){
        tr.push({ f:dropR(f), why:HUTSAK.r }, { f:addR(f), why:HUTSAK.rPlus }, { f:lotu(f), why:HUTSAK.lotua }, { f:terdi(f), why:HUTSAK.terdi });
        var mp = minPl(f); if (mp) tr.push({ f:mp, why:HUTSAK.minPl });
        if (/gutxitan$/.test(f)) tr.push({ f:f.replace(/gutxitan$/, 'gutxigotan'), why:HUTSAK.gutxigo });
      });
      tr.forEach(function(x){ if (!oharra && x.f && onak.indexOf(nrm(x.f)) < 0 && nrm(x.f) === t) oharra = x.why; });
      var gertu = !oharra && onak.some(function(x){ return lev(x, t) === 1; });
      return { ok:false, gertu:gertu, oharra:oharra };
    }
    // la lectura de 24 horas (hamazazpiak eta berrogeita bost) ya dice la parte del día: no se pide
    var h24f = o.h24 != null && formak(h, m, kasua).onak.map(nrm).indexOf(t) < 0;
    if (z && o.zatia === 'ez') return { ok:false, gertu:true, oharra:'La parte del día ya está en la frase: escribe solo la hora.' };
    if (o.h24 != null){
      var Z = zatiak(o.h24);
      if (z && Z.onak.indexOf(z) < 0) return { ok:false, oharra:'A las ' + irakurri(o.h24, m) + ' no es «' + z + '»: es ' + Z.onak.map(function(x){ return '«' + x + '»'; }).join(' o ') + '.' };
      if (!z && !h24f && o.zatia === 'behar') return { ok:false, gertu:true, oharra:'Falta la parte del día: «' + Z.kanon + ' …».' };
    } else if (z && o.zatia !== 'aukeran') return { ok:false, oharra:'Aquí no se pide la parte del día.' };
    return { ok:true };
  }
  function lev(a, b){
    if (Math.abs(a.length - b.length) > 1) return 2;
    var m = [], i, j; for (i = 0; i <= a.length; i++) m[i] = [i]; for (j = 0; j <= b.length; j++) m[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length];
  }

  // ── las horas de un texto (para indexar frases): la forma más larga gana; delante puede ir la parte del día
  var IDX = null, RE = null;
  function index(){
    if (IDX) return;
    IDX = {};
    for (var h = 1; h <= 12; h++) for (var m = 0; m < 60; m++){
      if (!badago(m)) continue;
      KASUAK.forEach(function(k){
        var F = formak(h, m, k, { formala:1 }); if (!F) return;
        F.onak.forEach(function(f){
          if (f === 'bietan') return;                         // suelto, «bietan» no es siempre una hora
          var v = [f]; if (/gutxi(ago)?/.test(f)) v.push(f.replace(/gutxi(ago)?/, 'gutxi(ago)'));
          v.forEach(function(x){ var key = x.toLowerCase(); if (!IDX[key]) IDX[key] = { h:h, m:m, kasua:k, mota:F.mota }; });
        });
      });
    }
    var keys = Object.keys(IDX).sort(function(a, b){ return b.length - a.length; });
    var esc = function(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'); };
    RE = new RegExp('(^|[^a-zñ\\-])((?:(' + ZATIAK.join('|') + ')\\s+)?(' + keys.map(esc).join('|') + '))(?![a-zñ])', 'gi');
  }
  function bilatu(testua){
    index(); var out = [], s = String(testua || ''), r; RE.lastIndex = 0;
    while ((r = RE.exec(s))){
      var f = r[4].toLowerCase().replace(/\s+/g, ' '), x = IDX[f]; if (!x) continue;
      out.push({ i: r.index + r[1].length, f: r[2], forma: r[4], zatia: r[3] ? r[3].toLowerCase() : null, h:x.h, m:x.m, kasua:x.kasua, mota:x.mota });
    }
    return out;
  }

  // ── en cifras: la terminación (07:30ean, 09:00etatik, 11:20an)
  function zifraAtz(h24, m, kasua){
    var k = kasua === 'nondik' ? 1 : kasua === 'nora' ? 2 : 0;
    if (m === 0) return h24 === 1 ? ['ean', 'etik', 'era'][k] : ['etan', 'etatik', 'etara'][k];
    var w = zenb(m), c = w.slice(-1);
    if (c === 'a') return ['n', 'tik', 'ra'][k];
    if (/[eiou]/.test(c)) return ['an', 'tik', 'ra'][k];
    return ['ean', 'etik', 'era'][k];
  }
  function zifra(h24, m, kasua){
    if (['non', 'nondik', 'nora'].indexOf(kasua) < 0 || (m === 0 && h24 === 13)) return null;
    var ok = zifraAtz(h24, m, kasua), all = {
      non:['etan', 'ean', 'an', 'tan', 'n'], nondik:['etatik', 'etik', 'tik', 'tatik'], nora:['etara', 'era', 'ra', 'tara']
    }[kasua];
    return { ok:ok, testua: irakurri(h24, m), tranpak: all.filter(function(x){ return x !== ok; }), why: HUTSAK.zifraPl };
  }

  var ORDUAK = { formak:formak, zatiak:zatiak, tranpak:tranpak, zuzendu:zuzendu, bilatu:bilatu, zifra:zifra, zenb:zenb, h12:h12, irakurri:irakurri, nrm:nrm,
    badago:badago, ARAUAK:ARAUAK, HUTSAK:HUTSAK, ITURRIAK:IT, ZATIAK:ZATIAK, ZATI_ES:ZATI_ES, GALDERA:GALDERA, KASUAK:KASUAK };
  if (typeof module !== 'undefined' && module.exports) module.exports = ORDUAK;
  root.ORDUAK = ORDUAK;
})(typeof window !== 'undefined' ? window : this);
