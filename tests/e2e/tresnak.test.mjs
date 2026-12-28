// Tresnak: la portada enseña una sola ventana con el organigrama (Gaur y cinco puertas:
// Ulertu, Landu, Erabili, Hitzak y Nire bidea); las cinco herramientas transversales
// (Ikasgela, Gramatika bilatu, Gramatika sakonean, Lan-mahaia y Jokoa) van destacadas en
// sus puertas. Lan-mahaia lleva Udazkena como pestaña (dos ficheros con
// la misma cabecera), Ikasgela lleva Taulak y Geruzak, y el glosario vive dentro de
// Gramatika bilatu: pestaña propia, pista en el buscador, anclas #g-… y glosario.html
// como redirección para los enlaces antiguos.
export default async function(t){
  const p = await t.tab({ width: 1280, height: 900 });
  const J = async expr => JSON.parse(await p.ev('JSON.stringify(' + expr + ')'));

  // ── portada: la ventana del organigrama ──
  await p.go(t.base + '/index.html', 1500);
  const org = await J(`(function(){
    var doors = [...document.querySelectorAll('#tresnak .door')];
    return { old: document.querySelectorAll('#tresnak a.tool').length,
      doors: doors.map(d => d.id + ':' + d.querySelector('h4').firstChild.textContent.trim()),
      feat: doors.map(d => [...d.querySelectorAll('a.ot.feat')].map(a => a.getAttribute('href')).join('+')),
      gaur: [...document.querySelectorAll('#tresnak .gaur a')].map(a => a.getAttribute('href')),
      links: [...document.querySelectorAll('#tresnak a.ot')].map(a => a.getAttribute('href')) };
  })()`);
  t.ok(!org.old && org.doors.join() === 'door-u:Ulertu,door-l:Landu,door-e:Erabili,door-h:Hitzak,door-n:Nire bidea', 'Tresnak: una ventana con cinco puertas en orden (' + org.doors.join(', ') + ')');
  t.ok(org.feat[0] === 'ikasgela.html+gramatika.html+gramatika-sakonean.html' && org.feat[1] === 'lan-mahaia.html+jokoa.html', 'las cinco herramientas transversales van destacadas: Ikasgela, Gramatika bilatu y sakonean en Ulertu; Lan-mahaia y Jokoa en Landu');
  t.ok(org.gaur.length === 4 && org.gaur.includes('mapa.html') && org.gaur.includes('lan-mahaia.html#gaur'), 'Gaur: cuatro entradas para hoy, con Nire mapa (' + org.gaur.join(', ') + ')');
  t.ok(new Set(org.links).size === org.links.length && org.links.length >= 25, 'cada página sale una sola vez en las puertas (' + org.links.length + ')');
  await p.ev(`document.querySelector('#org .org-q button[data-d="e"]').click()`);
  const hl = await J(`({ on: [...document.querySelectorAll('#org .door.hl')].map(d => d.id), pressed: document.querySelector('#org .org-q button[data-d="e"]').getAttribute('aria-pressed') })`);
  t.ok(hl.on.join() === 'door-e' && hl.pressed === 'true', '«Hablar o escribir» resalta la puerta Erabili');
  await p.ev(`document.querySelector('#org .org-q button[data-d="e"]').click()`);
  t.ok(await p.ev(`!document.querySelector('#org .door.hl')`), 'al volver a tocarla se quita el resaltado');
  await p.ev(`document.getElementById('orgWho').click()`); await p.sleep(150);
  t.ok(await p.ev(`!document.getElementById('gate').hidden`), '«Tu perfil» abre el diálogo del perfil');
  await p.ev(`document.getElementById('gateLater').click()`);
  t.ok(await p.ev(`!document.querySelector('a[href^="glosario.html"], a[href="geruzak.html"], a[href="lan-mahaia-udazkena.html"]')`), 'la portada ya no enlaza Glosarioa, Geruzak ni Udazkena por separado');

  // ── Lan-mahaia: Udazkena es una pestaña ──
  await p.go(t.base + '/lan-mahaia.html#gaur', 1500);
  const lm = await J(`[...document.querySelectorAll('nav.tabs a')].map(a => [a.textContent.trim(), a.getAttribute('href')])`);
  t.ok(lm.length === 5 && /^Udazkena/.test(lm[4][0]), 'Lan-mahaia: cinco pestañas, la última Udazkena (' + lm.map(x => x[0]).join(' | ') + ')');
  await p.ev(`document.querySelector('nav.tabs a[href="lan-mahaia-udazkena.html"]').click()`); await p.sleep(1500);
  const ud = await J(`({ path: location.pathname, title: document.title, label: document.querySelector('.hub .brand span:not(.home)')?.textContent,
    back: document.querySelector('.hub .brand a')?.getAttribute('href'),
    tabs: [...document.querySelectorAll('.lm-tabs a')].map(a => [a.getAttribute('href'), a.getAttribute('aria-current'), a.textContent.trim()]) })`);
  t.ok(/lan-mahaia-udazkena\.html$/.test(ud.path), 'la pestaña Udazkena abre las fichas de otoño');
  t.ok(ud.title === 'Lan-mahaia · Udazkena' && ud.label === 'Tresnak · Lan-mahaia' && ud.back === 'index.html#tresnak', 'Udazkena lleva la cabecera de Lan-mahaia (' + ud.title + ' · ' + ud.label + ')');
  t.ok(ud.tabs.length === 5 && ud.tabs[4][1] === 'page' && ud.tabs.slice(0, 4).every(x => !x[1]), 'Udazkena: las cinco pestañas, con Udazkena marcada');
  const same = ud.tabs.every((x, i) => lm[i] && x[2] === lm[i][0] && x[0] === (i < 4 ? 'lan-mahaia.html' + lm[i][1] : lm[i][1]));
  t.ok(same, 'las barras de Lan-mahaia y de Udazkena dicen lo mismo y llevan al mismo sitio');
  await p.ev(`document.querySelector('.lm-tabs a[href="lan-mahaia.html#ariketak"]').click()`); await p.sleep(1500);
  t.ok(await p.ev(`location.hash === '#ariketak' && document.querySelector('nav.tabs a[aria-current="page"]')?.dataset.v === 'ariketak'`), 'desde Udazkena se vuelve a Lan-mahaia · Ariketak');

  // ── Ikasgela: Taulak y Geruzak ──
  const ik = async page => { await p.go(t.base + '/' + page, 1500); return J(`({ title: document.title,
    label: document.querySelector('.hub .brand a span:not(.home)')?.textContent,
    tabs: [...document.querySelectorAll('.ik-tabs a')].map(a => [a.getAttribute('href'), a.getAttribute('aria-current')]) })`); };
  const taulak = await ik('ikasgela.html'), geruzak = await ik('geruzak.html');
  t.ok(taulak.title === 'Ikasgela · Taulak' && taulak.label === 'Ikasgela' && taulak.tabs.join() === 'ikasgela.html,page,geruzak.html,', 'Ikasgela · Taulak: dos pestañas, Taulak marcada');
  t.ok(geruzak.title === 'Ikasgela · Geruzak' && geruzak.label === 'Ikasgela' && geruzak.tabs.join() === 'ikasgela.html,,geruzak.html,page', 'Ikasgela · Geruzak: dos pestañas, Geruzak marcada');
  const gl = await J(`[...document.querySelectorAll('a.glink')].slice(0, 20).map(a => [a.getAttribute('href'), a.target])`);
  t.ok(gl.length > 0 && gl.every(x => /^gramatika\.html#g-[a-z0-9-]+$/.test(x[0]) && x[1] === '_blank'), 'Geruzak: los términos enlazan al glosario de Gramatika bilatu (' + (gl[0] || []).join(' ') + ')');
  const secs = await p.ev(`document.querySelectorAll('main section[id^="s"]').length`);
  t.ok(secs > 5, 'Geruzak conserva su guía entera (' + secs + ' secciones)');

  // ── Gramatika bilatu: buscador + glosario ──
  await p.go(t.base + '/gramatika.html', 1800);
  const g0 = await J(`({ bil: !document.getElementById('v-bilatu').hidden, glo: !document.getElementById('v-glosarioa').hidden,
    n: document.querySelectorAll('#ggrid article.entry').length, res: document.querySelectorAll('#results > *').length,
    cur: document.querySelector('.gb-tabs a[aria-current="page"]')?.dataset.v })`);
  t.ok(g0.bil && !g0.glo && g0.cur === 'bilatu' && g0.res > 50, 'Gramatika bilatu abre en el buscador (' + g0.res + ' entradas)');
  t.ok(g0.n === 28, 'el glosario entero está dentro: 28 conceptos (' + g0.n + ')');
  const search = async v => { await p.ev(`(q => { q.value = ${JSON.stringify(v)}; q.dispatchEvent(new Event('input', { bubbles: true })); })(document.getElementById('q'))`); await p.sleep(250);
    return J(`({ hidden: document.getElementById('glosHit').hidden, links: [...document.querySelectorAll('#glosHit a')].map(a => a.getAttribute('href')) })`); };
  const h1 = await search('ergativo'), h2 = await search('dut'), h3 = await search('er');
  t.ok(!h1.hidden && h1.links.includes('#g-ergativo'), 'buscar «ergativo» señala la entrada del glosario (' + h1.links.join(' ') + ')');
  t.ok(h2.hidden && h3.hidden, 'sin pista del glosario para «dut» ni para dos letras');
  await search('genitivo');
  await p.ev(`document.querySelector('#glosHit a').click()`); await p.sleep(700);
  const jump = await J(`({ hash: location.hash, glo: !document.getElementById('v-glosarioa').hidden, cur: document.querySelector('.gb-tabs a[aria-current="page"]')?.dataset.v,
    top: document.getElementById('g-genitivo').getBoundingClientRect().top, bar: document.querySelector('#v-glosarioa .tools').getBoundingClientRect().bottom })`);
  t.ok(jump.hash === '#g-genitivo' && jump.glo && jump.cur === 'glosarioa', 'la pista abre la pestaña Glosarioa en su entrada');
  t.ok(jump.top >= jump.bar && jump.top < 400, 'la entrada queda a la vista, bajo la barra de búsqueda (' + Math.round(jump.top) + ' ≥ ' + Math.round(jump.bar) + ')');
  const own = await J(`[...document.querySelectorAll('a.glink')].map(a => [a.getAttribute('href'), a.target])`);
  t.ok(own.length > 0 && own.every(x => /^#g-/.test(x[0]) && !x[1]), 'en Gramatika bilatu, los términos enlazan a la pestaña sin abrir otra ventana');
  const filt = async (v, cat) => { await p.ev(`location.hash = '#glosarioa'`); await p.sleep(250);
    if (cat != null) await p.ev(`document.querySelectorAll('#gchips .chip')[${cat}].click()`);
    await p.ev(`(q => { q.value = ${JSON.stringify(v)}; q.dispatchEvent(new Event('input', { bubbles: true })); })(document.getElementById('gq'))`); await p.sleep(250);
    return J(`({ vis: [...document.querySelectorAll('#ggrid article.entry')].filter(e => e.offsetParent).map(e => e.id), empty: !!document.getElementById('gempty').offsetParent })`); };
  const fa = await filt('absolutivo', 0), fz = await filt('zzzz'), fc = await filt('', 2);
  t.ok(fa.vis.includes('g-absolutivo') && fa.vis.length < 28, 'el filtro del glosario busca (' + fa.vis.length + ' para «absolutivo»)');
  t.ok(!fz.vis.length && fz.empty, 'sin resultados, el glosario lo dice');
  t.ok(fc.vis.length > 0 && fc.vis.length < 28, 'los chips del glosario filtran por tipo (' + fc.vis.length + ')');
  await p.ev(`location.hash = '#bilatu'`); await p.sleep(250);
  t.ok(await p.ev(`!document.getElementById('v-bilatu').hidden && document.getElementById('v-glosarioa').hidden`), 'se vuelve al buscador con su pestaña');

  // ── entrada directa y enlaces antiguos ──
  await p.go(t.base + '/gramatika.html#g-ergativo', 1800);
  const d = await J(`({ glo: !document.getElementById('v-glosarioa').hidden, top: document.getElementById('g-ergativo').getBoundingClientRect().top,
    bar: document.querySelector('#v-glosarioa .tools').getBoundingClientRect().bottom })`);
  t.ok(d.glo && d.top >= d.bar && d.top < 400, 'gramatika.html#g-ergativo entra directo en la entrada');
  await p.go(t.base + '/glosario.html#g-genitivo', 2000);
  t.ok(await p.ev(`location.pathname.endsWith('/gramatika.html') && location.hash === '#g-genitivo' && !document.getElementById('v-glosarioa').hidden`), 'glosario.html#g-… lleva a la misma entrada en Gramatika bilatu');
  await p.go(t.base + '/glosario.html', 2000);
  t.ok(await p.ev(`location.pathname.endsWith('/gramatika.html') && location.hash === '#glosarioa'`), 'glosario.html sin ancla abre la pestaña Glosarioa');
  t.ok(!p.errs.length, 'sin errores de JavaScript' + (p.errs.length ? ' — ' + p.errs.slice(0, 2).join(' | ') : ''));
  await p.close();
}
