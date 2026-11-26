/* ══ Armairua · pesos de los fallos, compartidos ════════════════════════════════
   Una sola cuenta de lo que se resiste, para todas las páginas que corrigen:
     · por caso (k): nor, nork, nori, norekin… y «aux» (el auxiliar);
     · por tema de Geruzak (g): los números de los temas (6 Los casos, 13 Cuando
       entra un tercero…), los que usa Lan-mahaia para «Hoy te toca».
   Un fallo de un caso sube también su tema; un acierto los baja.
   Guardado en «euskara-pisuak», que viaja con el perfil (armairua-cloud.js
   sincroniza todo lo que empieza por «euskara-»).
   Lo usan Sarea mintzatzen (Elkarrizketa, Gidoia, Sortu) y Lan-mahaia.
   ════════════════════════════════════════════════════════════════════════ */
(function(root){
  'use strict';
  if (root.PISUAK) return;
  var KEY = 'euskara-pisuak';
  /* tema de Geruzak de cada caso (⚠ Claude): los de persona en la capa NORENGAN van a «Animados y nombres propios» */
  var GAIA = { nor:6, nork:6, nori:13, noren:6, norekin:6, norentzat:6, non:6, nora:6, nondik:6, nongo:6, norako:6,
    norengan:7, norengana:7, norengandik:7, mugagabe:15, rik:15, aux:10 };
  var subs = [];
  function fix(v){ v = v && typeof v === 'object' ? v : {}; v.v = 1; v.k = v.k || {}; v.g = v.g || {}; return v; }
  function load(){ try { return fix(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { return fix(null); } }
  function save(s){ try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} subs.forEach(function(f){ try { f(); } catch (e) {} }); }
  function r1(n){ return Math.round(n * 100) / 100; }

  var P = {
    KEY:KEY, GAIA:GAIA,
    kasuak:function(){ return load().k; },
    /* los temas; la primera vez recoge los pesos viejos de Lan-mahaia («euskara-lanmahaia-pisuak») */
    gaiak:function(zaharrak){
      var s = load();
      if (!Object.keys(s.g).length && zaharrak && typeof zaharrak === 'object' && Object.keys(zaharrak).length){ Object.keys(zaharrak).forEach(function(k){ s.g[k] = +zaharrak[k] || 0; }); save(s); }
      return s.g;
    },
    gordeGaiak:function(g){ var s = load(); s.g = {}; Object.keys(g || {}).forEach(function(k){ if (g[k] > 0) s.g[k] = r1(g[k]); }); save(s); },
    /* peso de un caso para elegir qué practicar: el suyo más la mitad del de su tema */
    pisua:function(k){ var s = load(); return r1((s.k[k] || 0) + .5 * (s.g[GAIA[k]] || 0)); },
    huts:function(k, gaia){ var s = load(); s.k[k] = r1((s.k[k] || 0) + 1); var g = gaia || GAIA[k]; if (g) s.g[g] = r1((s.g[g] || 0) + .5); save(s); },
    ondo:function(k, gaia){ var s = load(); s.k[k] = r1(Math.max(0, (s.k[k] || 0) - .5)); var g = gaia || GAIA[k]; if (g) s.g[g] = r1(Math.max(0, (s.g[g] || 0) - .2)); save(s); },
    garbitu:function(){ save(fix(null)); },
    on:function(f){ subs.push(f); }
  };
  root.PISUAK = P;
})(typeof window !== 'undefined' ? window : globalThis);
