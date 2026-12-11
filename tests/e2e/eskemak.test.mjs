// Eskemak · láminas (eskemak.html), tarjeta de Neurona: la portada la enseña en #kasuak
// con el contador al día y la cabecera vuelve allí; las cuatro láminas cargan del Hiztegia y
// de Kasuen zuhaitza y responden: 1) la tabla de casos con sus formas (etxeari, lagunarengan),
// «Ezkutatu» y destapar; 2) la escena de lugar con su forma y la versión con personas (-gan-);
// 3) la rueda de preguntas en Ikasi y Asmatu; 4) el árbol ¿NORK? ¿NORI? lleva a «diot» y la
// frase cambia con la persona. Cada lámina tiene su #ancla y se llega a ella con el enlace.
export default async function(t){
  const p = await t.tab({ width: 1280, height: 900 });
  const J = async expr => JSON.parse(await p.ev('JSON.stringify(' + expr + ')'));

  // ── portada
  await p.go(t.base + '/index.html', 1500);
  const home = await J(`(function(){
    var a = [...document.querySelectorAll('#kasuak a.tool')].map(x => x.getAttribute('href'));
    return { k: a, n: +document.querySelector('#fx-t-kasuak .n').textContent };
  })()`);
  t.ok(home.k.includes('eskemak.html') && home.n === home.k.length && home.n === 7, 'la tarjeta Eskemak está en Neurona y el contador dice ' + home.n + ' (' + home.k.length + ' tarjetas)');

  // ── la página
  await p.go(t.base + '/eskemak.html', 2500);
  const h = await J(`({ back: document.querySelector('.brand a').getAttribute('href'), tabs: document.querySelectorAll('.lams [role=tab]').length,
    l1: !!document.querySelector('table.dk'), txt: document.body.textContent })`);
  t.ok(h.back === 'index.html#kasuak', 'la cabecera vuelve a la pestaña Neurona');
  t.ok(h.tabs === 4 && h.l1, 'cuatro láminas, y la primera abre con su tabla de casos');
  t.ok(!/muestra local|sin publicar/i.test(h.txt), 'ya no dice «muestra local» ni «sin publicar»');

  // 1 · deklinabidea
  const l1 = await J(`(function(){
    var cell = document.querySelector('td.cell[data-g="sg.nori"]');
    var o = { nori: cell ? cell.textContent.replace(/\\*/g, '') : '' };
    cell.click();
    o.exp = document.getElementById('l1exp').className;
    document.querySelector('[data-a="hide"]').click();
    o.hid = document.querySelectorAll('td.cell.hid').length;
    document.querySelector('td.cell[data-g="sg.nork"]').click();
    o.hid2 = document.querySelectorAll('td.cell.hid').length;
    document.querySelector('[data-a="showall"]').click();
    o.hid3 = document.querySelectorAll('td.cell.hid').length;
    document.querySelector('[data-a="hide"]').click();
    ESKEMAK_UI.setWord('lagun');
    var g = document.querySelector('td.cell[data-g="sg.norengan"]');
    o.gan = g ? g.textContent.replace(/\\*/g, '') : '';
    ESKEMAK_UI.setWord('etxe');
    return o;
  })()`);
  t.ok(l1.nori === 'etxeari' && /k-nori/.test(l1.exp), 'lámina 1: etxe → etxeari en NORI singular, y el panel explica NORI');
  t.ok(l1.hid > 20 && l1.hid2 === l1.hid - 1 && l1.hid3 === 0, '«Ezkutatu» tapa ' + l1.hid + ' formas, una se destapa al tocarla y «Destapar todo» las enseña');
  t.ok(l1.gan === 'lagunarengan', 'con lagun sale NORENGAN: ' + l1.gan);

  // 2 · lekuzkoak
  await p.ev(`ESKEMAK_UI.go('l2')`); await p.sleep(400);
  const l2 = await J(`(function(){
    document.querySelector('[data-l2="nondik"]').click();
    var o = { hash: location.hash, svg: !!document.querySelector('.scene svg'), say: document.getElementById('say1').textContent };
    o.gan = [...document.querySelectorAll('[data-l2g]')].map(b => b.querySelector('.frm').textContent.replace(/\\*/g, ''));
    return o;
  })()`);
  t.ok(l2.hash === '#l2' && l2.svg && /etxetik/.test(l2.say), 'lámina 2: la escena dibuja NONDIK y dice «etxetik» (' + l2.say.trim().slice(0, 40) + ')');
  t.ok(l2.gan.join(',') === 'lagunarengandik,lagunarengan,lagunarengana', 'con personas, -gan-: ' + l2.gan.join(', '));

  // 3 · galdera → kasua
  await p.ev(`ESKEMAK_UI.go('l3')`); await p.sleep(400);
  const l3 = await J(`(function(){
    var o = { secs: document.querySelectorAll('.wheel .sec').length };
    document.querySelector('.wheel .sec[data-k="norekin"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    o.on = document.querySelector('.wheel .sec.on') ? document.querySelector('.wheel .sec.on').dataset.k : '';
    document.querySelector('[data-l3m="asmatu"]').click();
    var q = ESKEMAK_UI.S.l3.q;
    document.querySelector('.wheel .sec[data-k="' + q.c + '"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    o.fb = document.querySelector('.asmatu .fb') ? document.querySelector('.asmatu .fb').className : '';
    o.score = ESKEMAK_UI.S.l3.ok + '/' + ESKEMAK_UI.S.l3.n;
    return o;
  })()`);
  t.ok(l3.secs === 17 && l3.on === 'norekin', 'lámina 3: la rueda tiene 17 preguntas y marca la tocada (' + l3.on + ')');
  t.ok(/ok/.test(l3.fb) && l3.score === '1/1', 'en Asmatu, la respuesta buena sale bien (' + l3.score + ')');

  // 4 · laguntzailea
  await p.ev(`ESKEMAK_UI.go('l4')`); await p.sleep(500);
  const l4 = await J(`(function(){
    document.querySelector('[data-yn="nork"][data-v="1"]').click();
    var nori = [...document.querySelectorAll('[data-yn="nori"][data-v="1"]')].find(b => b.dataset.side === 'true');
    nori.click();
    var o = { fr: ESKEMAK_UI.S.l4.fr, leaf: document.querySelector('.leaf.on') ? document.querySelector('.leaf.on').id : '', s1: document.querySelector('.sent').textContent };
    var chip = [...document.querySelectorAll('[data-rl="NORI"]')].find(b => b.getAttribute('aria-pressed') !== 'true' && !b.classList.contains('alt'));
    chip.click();
    o.s2 = document.querySelector('.sent').textContent;
    o.warn = !!document.querySelector('.sent-es .warn');
    return o;
  })()`);
  t.ok(l4.fr === 'dio' && l4.leaf === 'lf-dio', 'lámina 4: ¿NORK? sí y ¿NORI? sí llevan a NOR-NORI-NORK');
  t.ok(l4.s1 !== l4.s2 && l4.warn, 'la frase cambia con la persona de NORI y lleva «⚠ frase de Claude» (' + l4.s1.trim() + ' → ' + l4.s2.trim() + ')');

  // ancla al llegar
  await p.go(t.base + '/eskemak.html#l3', 2000);
  t.ok(await J(`document.querySelector('.lams [aria-selected="true"]').dataset.l === 'l3' && document.querySelectorAll('.wheel .sec').length === 17`), 'al llegar con #l3 se abre la rueda de preguntas');
  t.ok(!p.errs.length, 'sin errores de JavaScript' + (p.errs.length ? ' — ' + p.errs.slice(0, 2).join(' | ') : ''));
  await p.close();
}
