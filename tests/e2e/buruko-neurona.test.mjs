// Buruko neurona (buruko-neurona.html): el motor de creación. La red se dibuja
// desde el contexto, las propuestas y las piezas elegidas entran en el puzzle, el
// análisis detecta errores de concordancia, los pesos se editan por contexto,
// todo se guarda en la clave que viaja con el perfil y la Libreta lo exporta.
export default async function(t){
  const p = await t.tab({ width:1360, height:1000 });
  await p.go(t.base + '/buruko-neurona.html', 300);
  await p.ev(`localStorage.removeItem('euskara-buruko-neurona')`);
  await p.go(t.base + '/buruko-neurona.html', 2500);
  const ready = async () => { for (let i = 0; i < 30; i++){ if (await p.ev(`!!(window.BN && document.querySelector('#bn-l2 .word'))`)) return true; await p.sleep(300); } return false; };
  t.ok(await ready(), 'carga el Hiztegia y el árbol y dibuja la red');
  const n = async sel => p.ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
  t.ok(await n('#bn-l1 .node') >= 5 && await n('#bn-l2 .word') >= 10 && await n('#bn-l3 .case') === 17, 'la red tiene nodos, palabras y los 17 casos del árbol');
  t.ok(await n('#bn-edges .e') > 20, 'las aristas unen contexto, nodos y palabras');
  t.ok(await p.ev(`!!document.querySelector('#bn-l0 [data-id="x:eszena"]') && /Dendan/.test(document.querySelector('#bn-l0').textContent)`), 'el contexto de ejemplo empieza en la tienda');

  t.ok(await n('#bn-l3 .tree .case') === 17 && await n('#bn-edges text.suf') === 9, 'los casos van en tres capas, con el sufijo de cada salto');
  t.ok(await n('#bn-edges .e.wc') > 20 && await n('#bn-edges .e.slot') > 0, 'cada palabra se une a los casos que tiene y cada verbo a los huecos que abre');

  // paso 2 · foco: tocar una palabra enciende su camino y pone su forma en cada caso
  const dId = await p.ev(`BN.M.lemma('dendari', 'iz').id`);
  await p.ev(`document.querySelector('#bn-l2 .wb[data-w="${dId}"]').click()`); await p.sleep(200);
  t.ok(await p.ev(`document.getElementById('bn-net').classList.contains('fokua') && document.querySelector('[data-id="w:${dId}"]').classList.contains('sel')`), 'tocar una palabra la pone en foco');
  t.ok(await p.ev(`document.querySelector('#bn-l3 [data-id="c:nori"] .fm').textContent === 'dendariari' && document.querySelector('#bn-l3 [data-id="c:non"] .fm').hidden`), 'cada caso muestra su forma (dendariari) y los que no tiene quedan vacíos (NON)');
  t.ok(await p.ev(`(function(){ var f = document.querySelector('#bn-l3 [data-id="c:norengandik"] .fm'); return f.textContent === 'dendariarengandik' && f.classList.contains('d') && f.querySelector('b').textContent === 'dik'; })()`), 'capa 3: dendariarengan + -dik, calculada por el motor y con el sufijo resaltado');
  t.ok(await p.ev(`document.querySelector('#bn-l3 [data-id="c:norengan"]').classList.contains('hot') && !document.querySelector('#bn-l3 [data-id="c:non"]').classList.contains('hot') && document.querySelectorAll('#bn-edges .e.hot').length >= 4`), 'se encienden sus casos y sus aristas; lo demás se apaga');
  t.ok(/dendariarengan/.test(await p.ev(`document.getElementById('bn-bidea').textContent`)), 'la franja «Bidea» muestra la cadena de formas');
  // una forma que choca con otra palabra sale marcada en el selector (dendari = denda · NORI)
  await p.ev(`document.getElementById('bn-formak').click()`); await p.sleep(150);
  t.ok(await p.ev(`(function(){ var b = [...document.querySelectorAll('.bn-pop.forms .pz')].find(x => x.querySelector('b').textContent.trim() === 'dendari ⚠'); return !!b && b.classList.contains('talka') && /denda · NORI/.test(b.title); })()`), 'el selector marca ⚠ la forma «dendari», que también es denda · NORI');
  t.ok(await p.ev(`[...document.querySelectorAll('.bn-pop.forms .pz.kalk')].some(x => x.querySelector('b').textContent === 'dendariarengan')`), 'el selector ofrece las formas calculadas (dendariarengan) y las marca');
  await p.key('Escape'); await p.sleep(100);
  // un caso en foco: qué palabras pueden llenarlo
  await p.ev(`document.querySelector('#bn-l3 [data-id="c:norengan"]').click()`); await p.sleep(200);
  t.ok(await p.ev(`/dendariarengan/.test(document.getElementById('bn-bidea').textContent) && document.querySelector('[data-id="w:${dId}"]').classList.contains('hot') && document.querySelector('#bn-l3 [data-id="c:noren"]').classList.contains('hot')`), 'un caso en foco enseña sus palabras y la capa de la que sale (NOREN)');
  await p.key('Escape'); await p.sleep(150);
  t.ok(await p.ev(`!document.getElementById('bn-net').classList.contains('fokua')`), 'Escape quita el foco');

  // proponer una frase: entra en el puzzle y el análisis la da por buena
  await p.ev(`document.getElementById('bn-prop').click()`); await p.sleep(250);
  const s1 = await p.ev(`JSON.stringify(BN.ctx().esaldiak[0].piezak.map(x => x.form))`);
  t.ok(JSON.parse(s1).length >= 4, 'la propuesta llena la primera frase: ' + s1);
  t.ok(await n('#bn-anal .an-s.ok, #bn-anal .an-s.warn') === 1 && await n('#bn-anal .an-s.bad') === 0, 'el análisis da la frase propuesta por buena');
  t.ok(await n('#bn-l3 .case.used') >= 2, 'los casos de la frase se encienden en el árbol');
  t.ok(await p.ev(`[...document.querySelectorAll('#bn-anal th')].some(th => th.textContent === 'kat.') && /sustantivo/.test(document.querySelector('#bn-anal tbody').textContent)`), 'la tabla del análisis muestra la categoría de cada pieza');

  // una frase a mano con un error: NORK con un auxiliar NOR
  await p.ev(`document.getElementById('bn-plus').click()`); await p.sleep(150);
  await p.ev(`document.getElementById('bn-chars').click()`); await p.sleep(150);
  await p.ev(`[...document.querySelectorAll('.bn-pop .chip')].find(b => b.textContent === 'Ane').click()`); await p.sleep(150);
  t.ok(await p.ev(`!!document.querySelector('.bn-pop.forms')`), 'un personaje abre sus formas (Ane, Anek, Aneri…)');
  await p.ev(`[...document.querySelectorAll('.bn-pop .pz')].find(b => b.querySelector('b').textContent === 'Anek').click()`); await p.sleep(150);
  await p.ev(`document.getElementById('bn-auxb').click()`); await p.sleep(150);
  await p.ev(`(function(){ var s = document.getElementById('bn-auxt'); s.value = [...s.options].find(o => o.textContent === 'izan (nor)').value; s.dispatchEvent(new Event('change')); })()`); await p.sleep(100);
  await p.ev(`[...document.querySelectorAll('.bn-pop .pz')].find(b => b.querySelector('b').textContent === 'da').click()`); await p.sleep(200);
  t.ok(await p.ev(`JSON.stringify(BN.ctx().esaldiak[1].piezak.map(x => x.form))`) === '["Anek","da"]', 'las piezas elegidas entran en la frase activa');
  t.ok(await n('#bn-anal .an-s.bad') === 1 && /NORK sobra/.test(await p.ev(`document.querySelector('#bn-anal .an-s.bad').textContent`)), 'el análisis marca «NORK sobra» en «Anek da»');
  // mover y quitar piezas
  await p.ev(`document.querySelector('.es-row[data-s="1"] .pz[data-p="1"]').click()`); await p.sleep(100);
  await p.ev(`document.querySelector('.es-tool [data-act="pl"]').click()`); await p.sleep(150);
  t.ok(await p.ev(`BN.ctx().esaldiak[1].piezak[0].form`) === 'da', 'una pieza se mueve a la izquierda');
  await p.ev(`document.querySelector('.es-row[data-s="1"] .pz[data-p="1"]').click()`); await p.sleep(100);
  await p.ev(`document.querySelector('.es-tool [data-act="pd"]').click()`); await p.sleep(150);
  t.ok(await p.ev(`BN.ctx().esaldiak[1].piezak.length`) === 1, 'y se quita');

  // una forma de la franja entra en el puzzle
  const ogi = await p.ev(`BN.M.lemma('ogi', 'iz').id`);
  await p.ev(`document.querySelector('#bn-l2 .wb[data-w="${ogi}"]').click()`); await p.sleep(200);
  const antes = await p.ev(`BN.ctx().esaldiak[BN.ctx().aukeratua].piezak.length`);
  await p.ev(`[...document.querySelectorAll('#bn-bidea [data-bp]')].find(b => /ogitik/.test(b.textContent)).click()`); await p.sleep(200);
  t.ok(await p.ev(`(function(){ var s = BN.ctx().esaldiak[BN.ctx().aukeratua].piezak; return s.length === ${antes} + 1 && s[s.length - 1].form === 'ogitik'; })()`), 'tocar una forma en «Bidea» la lleva a la frase activa');
  await p.ev(`document.getElementById('bn-formak').click()`); await p.sleep(150);
  t.ok(await n('.bn-pop.forms .pz') >= 2, '«Todas las formas…» abre el selector con sus formas declinadas');
  await p.key('Escape'); await p.sleep(100);

  // paso 4 · Lotu: unir a mano el contexto con un nódulo apagado
  await p.key('Escape'); await p.sleep(100);
  await p.ev(`document.getElementById('bn-lotu').click()`); await p.sleep(150);
  t.ok(await p.ev(`document.getElementById('bn-net').classList.contains('lotzen') && /Toca el origen/.test(document.getElementById('bn-bidea').textContent)`), '«Lotu» entra en el modo de conexiones y pide el origen');
  await p.ev(`document.querySelector('#bn-l0 [data-id="x:eszena"]').click()`); await p.sleep(150);
  t.ok(await p.ev(`document.querySelector('[data-id="x:eszena"]').classList.contains('lotu-a') && document.querySelector('#bn-l1 .node').classList.contains('lotu-ok') && !document.querySelector('#bn-l3 .case').classList.contains('lotu-ok')`), 'marca el origen y los nodos que se pueden unir (los casos no)');
  await p.ev(`document.getElementById('bn-offt').click()`); await p.sleep(150);
  await p.ev(`document.querySelector('#bn-l1 .node.off[data-id="f:arr"]').click()`); await p.sleep(250);
  t.ok(await p.ev(`(BN.ctx().loturak || []).some(l => l.a === 'x:eszena' && l.b === 'f:arr' && l.w > 0)`), 'la conexión «Dendan → Ropa y complementos» se guarda en el contexto');
  t.ok(await p.ev(`!!document.querySelector('#bn-l1 .node.esk[data-id="f:arr"]:not(.off)') && !!document.querySelector('#bn-edges .e.esk[data-a="x:eszena"][data-b="f:arr"]')`), 'el nódulo se enciende y la conexión a mano se dibuja');
  await p.ev(`(function(){ var r = document.getElementById('bn-lkw'); r.value = '0.3'; r.dispatchEvent(new Event('input', { bubbles:true })); r.dispatchEvent(new Event('change', { bubbles:true })); })()`); await p.sleep(250);
  t.ok(await p.ev(`BN.ctx().loturak.find(l => l.b === 'f:arr').w === 0.3`), 'el peso de la conexión se ajusta en «Bidea»');
  await p.key('Escape'); await p.sleep(150);
  t.ok(await p.ev(`!document.getElementById('bn-net').classList.contains('lotzen')`), 'Escape sale del modo Lotu');
  // arrastrar con el ratón de un nódulo a una palabra
  const arraina = await p.ev(`BN.M.lemma('arrain', 'iz').id`);
  t.ok(await p.ev(`(function(){
    var a = document.querySelector('#bn-l1 [data-id="f:arr"]'), b = document.querySelector('[data-id="w:${arraina}"] .wb');
    if (!a || !b) return false;
    b.scrollIntoView({ block:'center' });
    var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), x = rb.left + rb.width / 2, y = rb.top + rb.height / 2;
    var o = function(t, X, Y, el){ (el || window).dispatchEvent(new PointerEvent(t, { bubbles:true, pointerType:'mouse', button:0, clientX:X, clientY:Y })); };
    o('pointerdown', ra.left + 10, ra.top + 10, a); o('pointermove', ra.left + 40, ra.top + 30); o('pointermove', x, y); o('pointerup', x, y);
    return true; })()`), 'se puede arrastrar de un nódulo a una palabra');
  await p.sleep(300);
  t.ok(await p.ev(`BN.ctx().loturak.some(l => l.a === 'f:arr' && l.b === 'w:${arraina}' && l.w === 1)`), 'al soltar sobre la palabra queda unida al nódulo');
  // cortar una conexión del Hiztegia en este contexto
  await p.ev(`document.querySelector('#bn-l2 .wb[data-w="${ogi}"]').click()`); await p.sleep(200);
  const a0 = await p.ev(`BN.M.aktibatu(BN.ctx()).a2[BN.M.byId[${ogi}]._i]`);
  await p.ev(`document.querySelector('#bn-bidea [data-haut="f:jan>w:${ogi}"]').click()`); await p.sleep(150);
  await p.ev(`document.querySelector('#bn-bidea [data-lk="moztu"]').click()`); await p.sleep(250);
  t.ok(await p.ev(`BN.ctx().loturak.some(l => l.a === 'f:jan' && l.b === 'w:${ogi}' && l.w === 0) && !!document.querySelector('#bn-bidea .lk.st-moztua')`), 'una conexión del Hiztegia se corta solo en este contexto');
  t.ok(await p.ev(`BN.M.aktibatu(BN.ctx()).a2[BN.M.byId[${ogi}]._i]`) < a0, 'al cortarla baja la activación de la palabra');
  await p.ev(`document.querySelector('#bn-bidea [data-lk="berrezarri"]').click()`); await p.sleep(250);
  t.ok(await p.ev(`!BN.ctx().loturak.some(l => l.a === 'f:jan' && l.b === 'w:${ogi}')`), 'y se recupera');
  await p.key('Escape'); await p.sleep(150);

  // el peso de un nodo se edita solo en este contexto
  const node = await p.ev(`document.querySelector('#bn-l1 [data-node^="f:"]').dataset.node`);
  await p.ev(`document.querySelector('#bn-l1 [data-node="${node}"]').click()`); await p.sleep(150);
  await p.ev(`document.getElementById('bn-noff').click()`); await p.sleep(200);
  t.ok(await p.ev(`BN.ctx().pisuak[${JSON.stringify(node)}]`) === 0, 'apagar un nodo guarda su peso (0) en el contexto');
  await p.key('Escape'); await p.sleep(100);
  await p.sleep(400);
  t.ok(JSON.parse(await p.ev(`localStorage.getItem('euskara-buruko-neurona')`)).tt[await p.ev(`BN.ctx().id`)].loturak.length === 2, 'las conexiones a mano se guardan con el contexto');

  // cambiar la escena cambia la red
  await p.ev(`document.querySelector('#bn-editor .chip[data-g="eszena"][data-v="jatetxea"]').click()`); await p.sleep(300);
  t.ok(/Jatetxean/.test(await p.ev(`document.querySelector('#bn-l0').textContent`)), 'otra escena reconecta la red');

  // un contexto nuevo y la persistencia
  await p.ev(`document.getElementById('bn-new').click()`); await p.sleep(300);
  t.ok(await n('#bn-tabs .bn-tab') === 2, 'se crea un segundo contexto');
  await p.sleep(400);
  const saved = JSON.parse(await p.ev(`localStorage.getItem('euskara-buruko-neurona')`) || '{}');
  t.ok(saved && Object.keys(saved.tt || {}).length === 2, 'los contextos se guardan en «euskara-buruko-neurona» (viaja con el perfil)');
  await p.go(t.base + '/buruko-neurona.html', 2000); await ready();
  t.ok(await n('#bn-tabs .bn-tab') === 2, 'tras recargar siguen los dos contextos');

  // Libreta
  await p.ev(`document.querySelector('#bn-tabs .bn-tab').click()`); await p.sleep(200);
  await p.ev(`document.getElementById('bn-lib').click()`); await p.sleep(500);
  t.ok(await p.ev(`!!document.querySelector('#lbOv') && !document.querySelector('#lbOv').hidden && /Erredakzioak/.test(document.querySelector('#lbOv').textContent)`), 'la Libreta abre con el apartado de redacciones');
  if (process.env.BN_SHOT) { await p.ev(`document.getElementById('lbOv').hidden = true`); await p.shot(process.env.BN_SHOT); }

  t.ok(!p.errs.length, 'sin errores de JavaScript' + (p.errs.length ? ': ' + p.errs.slice(0, 3).join(' | ') : ''));
  await p.close();
}
