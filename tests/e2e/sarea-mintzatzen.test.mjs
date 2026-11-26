// Sarea mintzatzen (sarea-mintzatzen.html), pestaña 1 · Esaldia: la primera vez
// toma el contexto de Buruko neurona; la frase se pinta con sus piezas y los hilos
// del espejo; cambiar un hueco recalcula el auxiliar; «Beste bat» genera otra frase
// buena; romperla marca la pieza en rojo con el error del análisis; «Zuk osatu»
// corrige el auxiliar escrito; otro verbo del Hiztegia abre su marco; y lo elegido
// queda en «euskara-sarea-mintzatzen», que viaja con el perfil.
// Elkarrizketa: la frase se vuelve pregunta (zu → ni), las fichas en orden salen
// bien, el foco detrás del verbo se avisa y las preguntas de Mintzamena se corrigen.
// Gidoia: las etapas del guion, «Probatu» con la frase de Mintzamena y Sortu; los
// fallos suben «euskara-pisuak» y van a Nire akatsak.
export default async function(t){
  const p = await t.tab({ width:1280, height:1000 });
  await p.go(t.base + '/sarea-mintzatzen.html', 300);
  await p.ev(`localStorage.removeItem('euskara-sarea-mintzatzen'); localStorage.setItem('euskara-buruko-neurona', JSON.stringify({ v:1, aktiboa:'x', tt:{ x:{ id:'x', eszena:'jatetxea', prot:'p:Jon', denbora:'atzo', esaldiak:[] } } }))`);
  await p.go(t.base + '/sarea-mintzatzen.html', 2500);
  const ready = async () => { for (let i = 0; i < 30; i++){ if (await p.ev(`!!(window.SM && document.querySelector('#sm-pcs .pc'))`)) return true; await p.sleep(300); } return false; };
  t.ok(await ready(), 'carga el Hiztegia y pinta la frase');
  const plain = () => p.ev(`document.getElementById('sm-plain').textContent`);
  t.ok(await p.ev(`document.querySelector('#sm-eszena [aria-pressed="true"]').textContent.indexOf('Jatetxean') >= 0 && document.querySelector('#sm-denbora [aria-pressed="true"]').textContent === 'atzo'`), 'la primera vez toma la escena y el tiempo de Buruko neurona (Jatetxean, atzo)');
  t.ok(/Jonek/.test(await plain()), 'y su protagonista: ' + await plain());

  // tienda, erosi: la frase de partida con sus hilos
  await p.ev(`[...document.querySelectorAll('#sm-eszena .chip')].find(b => /Dendan/.test(b.textContent)).click()`); await p.sleep(150);
  await p.ev(`[...document.querySelectorAll('#sm-denbora .chip')].find(b => b.textContent === 'gaur').click()`); await p.sleep(150);
  t.ok(/Gaur Jonek dendan ogia erosi du/.test(await plain()), 'Dendan + gaur: ' + await plain());
  t.ok(await p.ev(`document.querySelectorAll('#sm-wires path').length === 2 && document.querySelectorAll('#sm-pcs .mirror i').length === 2`), 'el auxiliar marca NORK y NOR, con un hilo a cada argumento');

  // cambiar un hueco recalcula el auxiliar
  await p.ev(`(function(s){ s.value = 'pr:ni'; s.dispatchEvent(new Event('change')); })(document.getElementById('sm-h-nork'))`); await p.sleep(150);
  t.ok(/Gaur nik dendan ogia erosi dut/.test(await plain()), 'NORK = ni → «dut»: ' + await plain());
  await p.ev(`[...document.querySelectorAll('#sm-slots .seg button')].find(b => /pl/.test(b.textContent)).click()`); await p.sleep(150);
  t.ok(/ogiak erosi ditut/.test(await plain()), 'objeto plural → «ditut»: ' + await plain());

  // destino animado
  await p.ev(`[...document.querySelectorAll('#sm-aditza .chip')].find(b => b.textContent.startsWith('joan')).click()`); await p.sleep(150);
  const amona = await p.ev(`[...document.getElementById('sm-h-lek').options].find(o => o.textContent === 'amona').value`);
  await p.ev(`(function(s){ s.value = '${amona}'; s.dispatchEvent(new Event('change')); })(document.getElementById('sm-h-lek'))`); await p.sleep(150);
  await p.ev(`[...document.querySelectorAll('#sm-slots .seg button')].find(b => b.textContent === 'NORA').click()`); await p.sleep(150);
  t.ok(/amonarengana joan da/.test(await plain()) && /amonarengan/.test(await p.ev(`document.querySelector('#sm-msgs .layers').textContent`)), 'amona como destino: NORENGANA, con las capas a la vista');

  // generar
  const antes = await plain();
  await p.ev(`document.getElementById('sm-aldaera').click()`); await p.sleep(200);
  t.ok(await plain() !== antes && /ona|buena/.test(await p.ev(`document.getElementById('sm-msgs').textContent`)), '«Beste bat» genera otra frase buena: ' + await plain());
  await p.ev(`document.getElementById('sm-berria').click()`); await p.sleep(200);
  t.ok(await p.ev(`/buena/.test(document.getElementById('sm-msgs').textContent) && !document.querySelector('#sm-msgs .msg.bad')`), '«Esaldi berria» da una frase de la escena que pasa el análisis: ' + await plain());

  // romper: eman (dio) sin la -k
  await p.ev(`[...document.querySelectorAll('#sm-aditza .chip')].find(b => b.textContent.startsWith('eman')).click()`); await p.sleep(150);
  await p.ev(`[...document.querySelectorAll('#sm-breaks .chip')].find(b => b.textContent === 'Kendu -k').click()`); await p.sleep(200);
  t.ok(await p.ev(`!!document.querySelector('#sm-pcs .pc.bad') && /NORK/.test(document.querySelector('#sm-msgs .msg.bad').textContent) && !!document.querySelector('#sm-wires path[stroke-dasharray]')`), 'sin la -k: la pieza en rojo, su hilo discontinuo y el error del análisis');
  await p.ev(`[...document.querySelectorAll('#sm-breaks .btn')].find(b => /Konpondu/.test(b.textContent)).click()`); await p.sleep(150);
  t.ok(await p.ev(`!document.querySelector('#sm-pcs .pc.bad') && !document.querySelector('#sm-msgs .msg.bad')`), '«Konpondu» la arregla');

  // escribir el auxiliar
  await p.ev(`document.getElementById('sm-zuk').click()`); await p.sleep(150);
  t.ok(await p.ev(`!!document.getElementById('sm-zuk-in') && !document.querySelector('#sm-pcs .mirror')`), '«Zuk osatu» deja el auxiliar en blanco y esconde el espejo');
  await p.ev(`document.getElementById('sm-zuk-in').value = 'diot'; document.getElementById('sm-zuk-go').click()`); await p.sleep(150);
  t.ok(/NORK/.test(await p.ev(`document.querySelector('#sm-msgs .msg.bad').textContent`)), 'un auxiliar de otra persona sale mal y dice por qué');
  const aux = await p.ev(`SM.S.eraiki(SM.egoera().esaldia).info.aux`);
  await p.ev(`document.getElementById('sm-zuk-in').value = '${aux}'; document.getElementById('sm-zuk-go').click()`); await p.sleep(150);
  t.ok(await p.ev(`!!document.querySelector('#sm-msgs .msg.ok') && !!document.querySelector('#sm-pcs .mirror i')`), 'el auxiliar bueno sale bien y vuelve el espejo');
  await p.ev(`document.getElementById('sm-zuk').click()`); await p.sleep(100);

  // otro verbo del Hiztegia
  await p.ev(`document.getElementById('sm-beste').value = 'gustatu'; document.getElementById('sm-beste-go').click()`); await p.sleep(200);
  t.ok(await p.ev(`document.querySelector('#sm-chain').textContent.indexOf('NOR-NORI') >= 0 && !!document.getElementById('sm-h-nori')`), 'otro verbo (gustatu) abre su marco NOR-NORI con su hueco NORI: ' + await plain());

  // se guarda y sigue tras recargar
  const guardado = await plain();
  await p.go(t.base + '/sarea-mintzatzen.html', 2500); await ready();
  const gorde = await p.ev(`(function(){ var s = JSON.parse(localStorage.getItem('euskara-sarea-mintzatzen')); return String(s.esaldia.aditza) === String(SM.M.lemma('gustatu', 'ad').id); })()`);
  t.ok(await plain() === guardado && gorde, 'lo elegido queda en euskara-sarea-mintzatzen y sigue tras recargar (' + await plain() + ')');

  // ═════════ 2 · Elkarrizketa
  await p.ev(`localStorage.removeItem('euskara-pisuak'); localStorage.removeItem('euskara-akatsak-v1')`);
  await p.ev(`location.hash = 'esaldia'`); await p.sleep(200);
  await p.ev(`[...document.querySelectorAll('#sm-eszena .chip')].find(b => /Dendan/.test(b.textContent)).click()`); await p.sleep(150);
  await p.ev(`[...document.querySelectorAll('#sm-aditza .chip')].find(b => b.textContent.startsWith('eman')).click()`); await p.sleep(150);
  await p.ev(`[...document.querySelectorAll('#sm-denbora .chip')].find(b => b.textContent === 'gaur').click()`); await p.sleep(150);
  await p.ev(`location.hash = 'elkarrizketa'`); await p.sleep(300);
  t.ok(await p.ev(`!document.getElementById('v-elkarrizketa').hidden && document.getElementById('v-esaldia').hidden && document.querySelector('nav.tabs a[aria-current]').getAttribute('href') === '#elkarrizketa'`), 'la pestaña Elkarrizketa se abre por su ancla');
  await p.ev(`[...document.querySelectorAll('#k-ask .chip')].find(b => /^NOR ·/.test(b.textContent)).click()`); await p.sleep(150);
  const q = await p.ev(`SM.txanda().galderaTestua`);
  t.ok(/^Zer (eman|ematen|emango) diozu/.test(q) && !/Anek/.test(q) && /diozu/.test(await p.ev(`document.getElementById('k-q').textContent`)), 'la frase se vuelve pregunta a ti: «' + q + '»');
  await p.ev(`(function(){ var G = SM.txanda(); G.erantzuna.forEach(function(x){ var b = [...document.querySelectorAll('#k-tiles .tile')].find(t => !t.disabled && t.textContent === x.form); b.click(); }); document.getElementById('k-check').click(); })()`); await p.sleep(150);
  t.ok(await p.ev(`!!document.querySelector('#k-res .msg.ok') && /diot/.test(document.getElementById('k-a').textContent)`), 'las fichas en orden salen bien (Dirua eman diot…)');
  await p.ev(`[...document.querySelectorAll('#k-modua .chip')].find(b => /Idatzi/.test(b.textContent)).click()`); await p.sleep(100);
  await p.ev(`(function(){ var G = SM.txanda(); document.getElementById('k-in').value = G.erantzuna[1].form + ' ' + G.aaux + ' ' + G.erantzuna[0].form; document.getElementById('k-check').click(); })()`); await p.sleep(150);
  t.ok(/antes del verbo/.test(await p.ev(`document.querySelector('#k-res .msg.bad').textContent`)), 'escrito con el foco detrás del verbo: aviso de galdegaia');
  t.ok(await p.ev(`(JSON.parse(localStorage.getItem('euskara-pisuak')).k.nor || 0) > 0`), 'el fallo sube NOR en euskara-pisuak');
  t.ok(await p.ev(`Object.keys(JSON.parse(localStorage.getItem('euskara-akatsak-v1') || '{}').j || {}).length > 0`), 'y queda en Nire akatsak');
  t.ok(await p.ev(`document.querySelectorAll('#k-mz-g .chip').length === 3 && /\\?/.test(document.querySelector('#k-mz-q b').textContent)`), 'una pregunta real de Mintzamena, con sus grupos (Jatetxean, Dendan, Orokorrak)');
  await p.ev(`document.getElementById('k-mz-in').value = 'Bai, ogia nahi dut'; document.getElementById('k-mz-go').click()`); await p.sleep(200);
  t.ok(await p.ev(`document.querySelectorAll('#k-mz-res .msg').length > 0`), 'la respuesta libre a la pregunta de Mintzamena se analiza');

  // ═════════ 3 · Gidoia
  await p.ev(`location.hash = 'gidoia'`); await p.sleep(300);
  await p.ev(`[...document.querySelectorAll('#g-gidoia .chip')].find(b => /Dendan/.test(b.textContent)).click()`); await p.sleep(200);
  t.ok(await p.ev(`document.querySelectorAll('#g-etapak .stage').length === 5 && document.querySelectorAll('#g-etapa .rows li').length > 5`), 'el guion Dendan tiene sus 5 etapas y las frases de la primera');
  await p.ev(`document.querySelectorAll('#g-etapak .stage')[1].click()`); await p.sleep(200);
  t.ok(/d01/.test(await p.ev(`document.querySelector('#g-etapa').textContent`)) && await p.ev(`!!document.querySelector('#g-etapa a[href="a1.html#mz-d01"]')`), 'la etapa 2 es d01 · Janari-dendan, con su enlace a Mintzamena en A1');
  await p.ev(`document.getElementById('g-pr-in').value = SM.probatu().variantes[0]; document.getElementById('g-pr-go').click()`); await p.sleep(150);
  t.ok(await p.ev(`!!document.querySelector('#g-pr-res .msg.ok')`), '«Probatu»: la frase de Mintzamena escrita bien sale bien');
  await p.ev(`document.getElementById('g-pr-in').value = 'zerbait txarto'; document.getElementById('g-pr-go').click()`); await p.sleep(150);
  t.ok(await p.ev(`!!document.querySelector('#g-pr-res .msg.bad') && !!document.querySelector('#g-pr-res .diff')`), 'escrita mal: lo que falta y lo que sobra, palabra a palabra');
  const s1 = await p.ev(`JSON.stringify([SM.sortu().e.eu, SM.sortu().k])`);
  await p.ev(`document.getElementById('s-in').value = 'xx'; document.getElementById('s-go').click()`); await p.sleep(150);
  t.ok(await p.ev(`!!document.querySelector('#s-res .msg.bad')`) && await p.ev(`(JSON.parse(localStorage.getItem('euskara-pisuak')).k[SM.sortu().k] || 0) > 0`), 'Sortu: una forma inventada sale mal y sube el peso de su caso ' + s1);
  await p.ev(`document.getElementById('s-in').value = SM.sortu().erantzunak[0]; document.getElementById('s-go').click()`); await p.sleep(150);
  t.ok(await p.ev(`!!document.querySelector('#s-res .msg.ok')`) && await p.ev(`JSON.stringify([SM.sortu().e.eu, SM.sortu().k])`) !== s1, 'la forma buena sale bien y pasa a otra palabra');
  t.ok(await p.ev(`document.querySelectorAll('#s-bars .bar').length === 13 && document.querySelectorAll('#s-geruzak span.on').length >= 1`), 'las barras de los 13 casos y las capas abiertas');

  // etapa hecha con tres frases bien
  for (let i = 0; i < 2; i++) { await p.ev(`document.getElementById('g-pr-next').click()`); await p.sleep(80); await p.ev(`document.getElementById('g-pr-in').value = SM.probatu().variantes[0]; document.getElementById('g-pr-go').click()`); await p.sleep(120); }
  t.ok(await p.ev(`document.querySelectorAll('#g-etapak .stage')[1].classList.contains('done') && (SM.egoera().eginak.d01 || []).length >= 3`), 'con tres frases escritas bien, la etapa d01 queda hecha (✓)');
  // repaso espaciado: lo fallado vuelve a las 3 preguntas
  const fallo = await p.ev(`(function(){ var g = SM.sortu(); document.getElementById('s-in').value = 'xx'; document.getElementById('s-go').click(); return g.e.eu + '|' + g.k; })()`); await p.sleep(100);
  t.ok(/pendiente/.test(await p.ev(`document.getElementById('s-rep').textContent`)), 'la forma fallada entra en el repaso: ' + fallo);
  const vistas = [];
  for (let i = 0; i < 4; i++) { vistas.push(await p.ev(`SM.sortu().e.eu + '|' + SM.sortu().k`)); await p.ev(`document.getElementById('s-in').value = SM.sortu().erantzunak[0]; document.getElementById('s-go').click()`); await p.sleep(100); }
  t.ok(vistas.slice(1).includes(fallo), 'y vuelve a salir al cabo de unas preguntas: ' + vistas.join(', '));

  // ═════════ Elkarrizketa osoa
  await p.ev(`location.hash = 'elkarrizketa'`); await p.sleep(250);
  await p.ev(`document.getElementById('eo-start').click()`); await p.sleep(150);
  const pasos = await p.ev(`(function(){ var E = SM.osoa().E; return JSON.stringify(['Egun on!'].concat(E.txandak.map(function(G, i){ return i === 1 ? G.erantzuna[1].form + ' ' + G.aaux + ' ' + G.erantzuna[0].form : G.testua; })).concat(['Eskerrik asko'])); })()`);
  for (const a of JSON.parse(pasos)) { await p.ev(`document.getElementById('eo-in').value = ${JSON.stringify(a)}; document.getElementById('eo-go').click()`); await p.sleep(80); }
  t.ok(/5 de 6/.test(await p.ev(`document.querySelector('#eo-log .sum').textContent`)) && /Agur/.test(await p.ev(`document.getElementById('eo-log').textContent`)) && await p.ev(`document.getElementById('eo-write').hidden`), 'una conversación entera: saludo, cuatro turnos (uno con el foco detrás del verbo, mal), gracias y «Ez horregatik. Agur!» → 5 de 6');

  t.ok(!p.errs.length, 'sin errores de JavaScript' + (p.errs.length ? ' — ' + p.errs.slice(0, 2).join(' | ') : ''));
  await p.close();
}
