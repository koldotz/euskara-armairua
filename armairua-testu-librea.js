/* Testu librea (Lan-mahaia · «Idatzi zeuk», ⚠ Claude, en pruebas): texto escrito a mano → piezas del motor → análisis,
   red encendida, arreglos posibles y continuaciones. Usa el motor real
   (BN_MOTORRA) y el Hiztegia entero; lo único nuevo es este fichero. */
(function(root){
  function sortu(M, K){
    /* índice de formas: cada forma escrita → las piezas que puede ser */
    var IDX = new Map(), MAXW = 1;
    function put(form, p){ var k = form.toLowerCase(); if (!IDX.has(k)) IDX.set(k, []); IDX.get(k).push(p); var n = k.split(' ').length; if (n > MAXW) MAXW = n; }
    M.E.forEach(function(e){
      var fs = M.formak(e), seen = {};
      fs.forEach(function(p){ if (p.form){ put(p.form, p); seen[p.form] = 1; } });
      if (!seen[e.eu] && e.cat !== 'iz') put(e.eu, { w:e.id, form:e.eu, gakoa:'lema', kasua:null, mota:e.cat === 'ad' ? 'aditza' : 'beste', lbl:e.cat });
    });
    M.PRON.forEach(function(e){ M.formak(e).forEach(function(p){ if (p.form) put(p.form, p); }); });
    Object.keys(M.AUX).forEach(function(f){ put(f, { w:'aux', form:f, kasua:null, mota:'aux', lbl:'' }); });
    var NOMBRES = (K.izenak || []).map(function(x){ return x.id; });
    var SUF = ['rengandik','engandik','rengana','engana','rentzat','entzat','rekin','ekin','ren','ri','ek','en','k','i'];
    function izenBerezia(tok){
      if (!/^[A-ZÑ]/.test(tok)) return [];
      var out = [], cands = [tok].concat(SUF.filter(function(s){ return tok.length > s.length + 1 && tok.slice(-s.length) === s; }).map(function(s){ return tok.slice(0, -s.length); }));
      cands.forEach(function(b){
        var e = M.izenBerezia(b); Object.keys(e.forms.sg).forEach(function(k){ if (e.forms.sg[k] === tok) out.push({ w:'p:' + b, form:tok, gakoa:'sg.' + k, kasua:k, zenb:'sg', mota:'izena', lbl:M.CASE_LBL[k], pers:'3s', izena:true, ezaguna:NOMBRES.indexOf(b) >= 0 }); });
      });
      return out;
    }
    /* distancia de edición para sugerir una forma cuando la palabra no está */
    function lev(a, b){ var m = a.length, n = b.length, d = [], i, j; for (i = 0; i <= m; i++){ d[i] = [i]; } for (j = 1; j <= n; j++) d[0][j] = j;
      for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1)); return d[m][n]; }
    function iradoki(tok){
      var t = tok.toLowerCase(), best = [], lim = t.length > 6 ? 2 : 1;
      IDX.forEach(function(v, k){ if (Math.abs(k.length - t.length) > lim || k[0] !== t[0]) return; var d = lev(t, k); if (d <= lim) best.push([d, k]); });
      best.sort(function(a, b){ return a[0] - b[0]; }); return best.slice(0, 3).map(function(x){ return x[1]; });
    }

    function esaldiak(text){
      return String(text || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).map(function(s){ return s.trim(); }).filter(Boolean);
    }
    function tokenak(s){
      var raw = s.replace(/[«»"“”()]/g, ' ').split(/\s+/).filter(Boolean), out = [];
      for (var i = 0; i < raw.length; ){
        var hit = null;
        for (var n = Math.min(MAXW, raw.length - i); n >= 1 && !hit; n--){
          var chunk = raw.slice(i, i + n).join(' '), punct = (chunk.match(/[,.!?;:]+$/) || [''])[0], clean = chunk.replace(/[,.!?;:]+$/, '');
          if (n > 1 && /[,.!?;:]/.test(raw.slice(i, i + n - 1).join(' '))) continue;
          var lc = clean.toLowerCase(), c = (IDX.get(lc) || IDX.get(lc + punct.replace(/[,.;:]/g, '')) || []).slice();
          if (n === 1 && (!c.length || i > 0)) c = c.concat(izenBerezia(clean));
          if (c.length || n === 1) hit = { text:clean, p:punct, n:n, c:c };
        }
        out.push(hit); i += hit.n;
      }
      return out;
    }
    function bizia(p){ if (!p || p.mota !== 'izena') return false; if (p.izena || /^pr:/.test(p.w)) return true; var e = M.sarrera(p.w); return !!(e && e.biz); }
    /* regla nueva del prototipo: con un auxiliar NOR-NORK, dos NOR y ningún NORK → al animado le falta la -k */
    function arauBerriak(piezak, an){
      var ak = [], oh = [], r = an.irakurketa;
      if (!r) return { ak:ak, oh:oh, zigorra:0 };
      var nors = piezak.filter(function(p){ return p.kasua === 'nor' && p.mota === 'izena'; });
      var norks = piezak.filter(function(p){ return p.kasua === 'nork'; });
      var z = 0, koord = piezak.some(function(p){ return p.koord || p.p === ','; });
      nors = nors.filter(function(p, i, a){ return !(p.koord && i > 0 && a[i-1].koord); });
      nors = nors.filter(function(p, i, a){ return !(p.izena && i > 0 && a[i-1].izena && a[i-1].ti === p.ti - 1); });   // Julio Iglesias = un solo nombre
      if (!koord){
        if ((r.fr === 'nork' || r.fr === 'dio') && !norks.length && nors.length >= 2){
          var biz = nors.filter(bizia)[0];
          ak.push('Dos NOR y ningún NORK con «' + r.form + '» (' + M.FR_LBL[r.fr] + ')' + (biz ? ': «' + biz.form + '» hace la acción, así que va en NORK.' : '.'));
        } else if (nors.length >= 2) ak.push('Dos NOR en la misma frase (' + nors.map(function(p){ return p.form; }).join(', ') + '): solo cabe uno.');
        if (norks.length >= 2) ak.push('Dos NORK en la misma frase (' + norks.map(function(p){ return p.form; }).join(', ') + '): solo cabe uno; el otro será NOR (quizá plural).');
        var noris = piezak.filter(function(p){ return p.kasua === 'nori'; });
        if (noris.length >= 2) ak.push('Dos NORI en la misma frase (' + noris.map(function(p){ return p.form; }).join(', ') + ').');
      }
      /* jerarquía de animación: un NORK inanimado junto a un NOR animado suena al revés */
      norks.concat(piezak.filter(function(p){ return p.kasua === 'nori'; })).forEach(function(p){ if (!bizia(p) && nors.some(bizia)) z += 14; });
      return { ak:ak, oh:oh, zigorra:z };
    }
    function koordinatu(ps){
      ps = ps.map(function(p){ return Object.assign({}, p); });
      for (var i = 1; i < ps.length - 1; i++) if (ps[i].form.toLowerCase() === 'eta' && ps[i-1].kasua && ps[i-1].kasua === ps[i+1].kasua){ ps[i-1].pers = '3p'; ps[i+1].pers = '3p'; ps[i-1].koord = ps[i+1].koord = true; }
      return ps;
    }
    function ebaluatu(piezak){
      piezak = koordinatu(piezak);
      var an = M.aztertu(piezak), nb = arauBerriak(piezak, an);
      var akatsak = an.akatsak.concat(nb.ak);
      var s = akatsak.length * 10 + nb.zigorra;
      piezak.forEach(function(p){ if (p.zenb === 'pl') s += .3; if (p.zenb === 'mg' && p.kasua !== 'rik') s += .6; if (p.mota === 'beste' && (p.lbl === 'iz' || p.lbl === 'izord')) s += .5; if (p.izena && !p.ezaguna) s += .2; });
      s += (an.talkak || []).length * .2;
      s += an.oharrak.filter(function(o){ return /suele ir con|intransitivo|auxiliar suelto/.test(o); }).length * 3;
      return { piezak:piezak, akatsak:akatsak, oharrak:an.oharrak, talkak:an.talkak || [], irakurketa:an.irakurketa, puntuak:s };
    }
    function konbinazioak(lists, cap){
      var out = [[]];
      lists.forEach(function(l){ var nx = []; out.forEach(function(o){ l.forEach(function(x){ if (nx.length < cap) nx.push(o.concat([x])); }); }); out = nx; });
      return out;
    }
    function bakarrak(c){ var s = {}; return c.filter(function(p){ var k = p.w + '|' + p.kasua + '|' + p.zenb + '|' + p.mota + '|' + p.gakoa; if (s[k]) return false; s[k] = 1; return true; }); }
    function zerrendak(toks){
      var lists = [], ezezagunak = [];
      toks.forEach(function(t, i){
        var c = bakarrak(t.c).map(function(p){ return Object.assign({}, p, { form:t.text, p:t.p, ti:i }); });
        if (c.some(function(p){ return /^pr:/.test(p.w); })) c = c.filter(function(p){ return p.mota !== 'beste'; });
        if (!c.length){ ezezagunak.push({ ti:i, text:t.text, iradokizunak:iradoki(t.text) }); c = [{ w:null, form:t.text, p:t.p, kasua:null, mota:'ezezaguna', lbl:'?', ti:i }]; }
        lists.push(c.slice(0, 6));
      });
      return { lists:lists, ezezagunak:ezezagunak };
    }
    function onena(lists){
      var best = null;
      konbinazioak(lists, 3000).forEach(function(k){ var r = ebaluatu(k.filter(function(p){ return p.mota !== 'ezezaguna'; })); r.osoa = k; if (!best || r.puntuak < best.puntuak) best = r; });
      return best;
    }
    function zatiAnalisia(toks){
      var z = zerrendak(toks), best = onena(z.lists);
      best.tokenak = toks; best.ezezagunak = z.ezezagunak; best.anbiguoak = z.lists.map(function(l){ return l.length; });
      best.konponbideak = best.akatsak.length ? konpondu(toks, z.lists, best) : [];
      return best;
    }
    /* una frase con dos verbos unidos por eta / baina / edo se analiza por partes */
    var LOKAILUAK = { eta:1, baina:1, edo:1 };
    function hasAux(ts){ return ts.some(function(t){ return t.c.some(function(p){ return p.mota === 'aux'; }); }); }
    function analizatuEsaldia(s){
      var toks = tokenak(s), zatiak = [], from = 0, lok = [];
      toks.forEach(function(t, i){ if (LOKAILUAK[t.text.toLowerCase()] && hasAux(toks.slice(from, i)) && hasAux(toks.slice(i + 1))){ zatiak.push(toks.slice(from, i)); lok.push(t); from = i + 1; } });
      zatiak.push(toks.slice(from));
      if (zatiak.length === 1) return zatiAnalisia(toks);
      var an = zatiak.map(zatiAnalisia), out = { zatiak:an, osoa:[], piezak:[], akatsak:[], oharrak:[], talkak:[], ezezagunak:[], tokenak:toks, konponbideak:[] };
      function lokP(t){ return { w:M.lemma(t.text.toLowerCase(), 'jun') ? M.lemma(t.text.toLowerCase(), 'jun').id : null, form:t.text, p:t.p, kasua:null, mota:'beste', lbl:'jun' }; }
      an.forEach(function(a, k){
        if (k) { out.osoa.push(lokP(lok[k - 1])); out.piezak.push(lokP(lok[k - 1])); }
        out.osoa = out.osoa.concat(a.osoa); out.piezak = out.piezak.concat(a.piezak);
        out.akatsak = out.akatsak.concat(a.akatsak); out.oharrak = out.oharrak.concat(a.oharrak); out.talkak = out.talkak.concat(a.talkak); out.ezezagunak = out.ezezagunak.concat(a.ezezagunak);
      });
      /* arreglos de la frase entera: cada parte con su mejor arreglo */
      if (out.akatsak.length && an.every(function(a){ return !a.akatsak.length || a.konponbideak.length; })){
        var ps = [], ald = [];
        an.forEach(function(a, k){ if (k) ps.push(lokP(lok[k - 1])); var r = a.akatsak.length ? a.konponbideak[0] : null; ps = ps.concat(r ? r.piezak : a.osoa); if (r) ald = ald.concat(r.aldatuak); });
        out.konponbideak.push({ piezak:ps, aldatuak:ald, puntuak:0 });
      }
      return out;
    }
    /* arreglos: cambiar una palabra por otra forma del mismo lema (caso, número o persona del pronombre)
       o el auxiliar por otro del mismo tiempo; después se vuelve a leer la frase entera */
    var PRON_BY = {}; M.PRON.forEach(function(e){ PRON_BY[e.pers] = e; });
    function aldaerak(list, r){
      var out = {};
      list.forEach(function(p){
        if (p.mota === 'izena' && p.w != null){
          var e = M.sarrera(p.w); if (!e) return;
          var es = [e];
          if (/^pr:/.test(p.w)) Object.keys(PRON_BY).forEach(function(k){ if (PRON_BY[k] !== e) es.push(PRON_BY[k]); });
          es.forEach(function(x){ M.formak(x).forEach(function(q){ if ((q.kasua === 'nor' || q.kasua === 'nork' || q.kasua === 'nori') && q.zenb !== 'mg' && q.form !== p.form && (x === e || q.kasua === p.kasua)) out[q.form] = 1; }); });
        } else if (p.mota === 'aux' && r){
          M.AUXL.forEach(function(x){ if (x.ald === r.ald && !x.sint && x.form !== p.form) out[x.form] = 1; });
        }
      });
      return Object.keys(out);
    }
    function konpondu(toks, lists, b){
      var r = b.irakurketa, res = [], cap = b.osoa[0] && /^[A-ZÑ]/.test(b.osoa[0].form);
      function ordeztu(ts, i, form){ ts = ts.slice(); var t = ts[i], lc = form.toLowerCase(), c = (IDX.get(lc) || []).slice(); if (!c.length || /^[A-ZÑ]/.test(form)) c = c.concat(izenBerezia(form)); ts[i] = { text:(i === 0 && cap ? form.charAt(0).toUpperCase() + form.slice(1) : form), p:t.p, n:1, c:c }; return ts; }
      function proba(ts, aldatuak){
        var z = zerrendak(ts), e = onena(z.lists); if (!e || e.akatsak.length) return;
        if (aldatuak.some(function(a){ var q = e.osoa.find(function(p){ return p.form.toLowerCase() === a[1].toLowerCase(); }); return !q || (q.mota !== 'izena' && q.mota !== 'aux'); })) return;
        var fr = 0; aldatuak.forEach(function(a){ var x = (M.AUX[a[1]] || [])[0]; if (!x) fr += .5; if (x && r && x.fr !== r.fr) fr += 4; if (x && r && (x.NORK !== r.NORK || x.NORI !== r.NORI)) fr += 1; });
        res.push({ piezak:e.osoa, aldatuak:aldatuak, puntuak:e.puntuak + aldatuak.length * 3 + fr });
      }
      var alts = lists.map(function(l){ return aldaerak(l, r); });
      toks.forEach(function(t, i){ alts[i].forEach(function(f){ proba(ordeztu(toks, i, f), [[t.text, f]]); }); });
      res.sort(function(a, b){ return a.puntuak - b.puntuak; });
      if (!res.length || res[0].puntuak >= 10) toks.forEach(function(t, i){ toks.forEach(function(t2, j){ if (j <= i) return; alts[i].slice(0, 12).forEach(function(f){ alts[j].slice(0, 12).forEach(function(f2){ proba(ordeztu(ordeztu(toks, i, f), j, f2), [[t.text, f], [t2.text, f2]]); }); }); }); });
      res.sort(function(a, b){ return a.puntuak - b.puntuak; });
      var seen = {}, top = res.length ? res[0].puntuak : 0; return res.filter(function(x){ var k = x.piezak.map(function(p){ return p.form; }).join(' '); if (seen[k] || x.puntuak >= top + 10) return false; seen[k] = 1; return true; }).slice(0, 3);
    }
    /* la red: qué escena reconoce el texto y qué nodos enciende */
    function sarea(ans){
      var cnt = {}, kasuak = {}, aditzak = [], prot = null, denb = null;
      ans.forEach(function(a){ a.piezak.forEach(function(p){
        if (p.kasua) kasuak[M.kasuGakoa(p)] = (kasuak[M.kasuGakoa(p)] || 0) + 1;
        if (typeof p.w === 'number'){ var e = M.byId[p.w]; (M.PAR[e._i] || []).forEach(function(n){ cnt[n] = (cnt[n] || 0) + 1; }); if (p.mota === 'aditza') aditzak.push(e.eu); if (!denb && K.denbora.some(function(d){ return d.id === e.eu; })) denb = e.eu; }
        if (!prot && p.izena) prot = p.w;
      }); });
      var esz = Object.keys(cnt).filter(function(n){ return /^e:/.test(n); }).sort(function(a, b){ return cnt[b] - cnt[a]; });
      var nodoak = Object.keys(cnt).sort(function(a, b){ return cnt[b] - cnt[a]; }).slice(0, 10).map(function(n){ return { id:n, n:cnt[n], es:(M.NODES[n] || {}).es || n, mota:(M.NODES[n] || {}).mota }; });
      return { eszena:esz.length ? esz[0].slice(2) : 'etxea', nodoak:nodoak, kasuak:kasuak, aditzak:aditzak, prot:prot || 'p:Ane', denbora:denb || 'gaur' };
    }
    function aukerak(sr, n){
      var ctx = { eszena:sr.eszena, prot:sr.prot, denbora:sr.denbora }, used = sr.aditzak.slice(), out = [];
      for (var i = 0; i < 8 && out.length < (n || 3); i++){ var r = M.proposatu(ctx, { erabiliak:used }); if (!r) break; used.push(r.aditza); if (sr.aditzak.indexOf(r.aditza) < 0) out.push({ aditza:r.aditza, piezak:r.piezak, testua:M.testua(r.piezak) }); }
      return out;
    }
    function aztertu(text){
      var ss = esaldiak(text), ans = ss.map(analizatuEsaldia), last = null;
      /* discurso: un NORK o NOR omitido remite a la última persona nombrada */
      ans.forEach(function(a){
        if (last) a.oharrak = a.oharrak.map(function(o){ return /se sobreentiende «hark»/.test(o) ? o.replace(/\.$/, '') + ', que aquí es ' + last + ' (la persona de antes).' : o; });
        a.piezak.forEach(function(p){ if ((p.kasua === 'nork' || p.kasua === 'nor') && p.pers === '3s' && bizia(p)){ var e = M.sarrera(p.w); last = e ? e.eu : p.form; } });
      });
      var sr = sarea(ans);
      return { esaldiak:ss, analisiak:ans, sarea:sr, aukerak:aukerak(sr, 3) };
    }
    return { M:M, bizia:bizia, aztertu:aztertu, analizatuEsaldia:analizatuEsaldia, ebaluatu:ebaluatu, tamaina:IDX.size, iradoki:iradoki, testua:function(ps){ return M.testua(ps.map(function(p){ return Object.assign({}, p, { p:p.p && /[,]/.test(p.p) ? ',' : '' }); })); } };
  }
  root.TESTU_LIBREA = { sortu:sortu };
})(typeof window !== 'undefined' ? window : globalThis);
