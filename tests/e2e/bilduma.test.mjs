// Neurona eta Hiztegia y la bilduma: Hitz-motorra está en la pestaña Neurona (y su
// cabecera vuelve allí); Hiztegia Mingaina lleva la bilduma más Bakarka · hiztegia y
// las dos síntesis; los contadores de las pestañas cuadran. bilduma.html: 27 fichas en
// 7 baldas, sin las fichas internas (derechos, imágenes, Errepasoa, copias); las que
// tienen página en armairua la abren aquí (y la página existe), las demás van a
// claude.ai en otra pestaña; los filtros (también desde el enlace #grupo) y el buscador.
export default async function(t){
  const p = await t.tab({ width: 1280, height: 900 });
  const J = async expr => JSON.parse(await p.ev('JSON.stringify(' + expr + ')'));

  // ── portada
  await p.go(t.base + '/index.html', 1500);
  const home = await J(`(function(){
    var cards = function(id){ return [...document.querySelectorAll('#' + id + ' a.tool')].map(a => a.getAttribute('href')); };
    var n = function(id){ return +document.querySelector('#fx-t-' + id + ' .n').textContent; };
    return { k: cards('kasuak'), h: cards('hiztegiak'), nk: n('kasuak'), nh: n('hiztegiak') };
  })()`);
  t.ok(home.k.includes('hitz-motorra.html') && !home.h.includes('hitz-motorra.html'), 'Hitz-motorra está en la pestaña Neurona y ya no en Hiztegia Mingaina');
  t.ok(['bilduma.html', 'bakarka-hiztegia.html', 'bakarka-1-sintesia.html', 'bakarka-3-sintesia.html'].every(h => home.h.includes(h)) && home.h.length === 4, 'Hiztegia Mingaina: la bilduma, Bakarka · hiztegia y las dos síntesis (' + home.h.join(', ') + ')');
  t.ok(home.nk === home.k.length && home.nh === home.h.length, 'los contadores de las pestañas cuadran con sus tarjetas (' + home.nk + ' y ' + home.nh + ')');
  await p.go(t.base + '/hitz-motorra.html', 1500);
  t.ok(await J(`document.querySelector('.brand a').getAttribute('href')`) === 'index.html#kasuak', 'la cabecera de Hitz-motorra vuelve a la pestaña Neurona');

  // ── la bilduma
  await p.go(t.base + '/bilduma.html', 1200);
  const b = await J(`(function(){
    var cards = [...document.querySelectorAll('#main a.card')];
    return {
      n: cards.length, shelves: document.querySelectorAll('#main .shelf').length, count: document.getElementById('count').textContent,
      local: cards.filter(a => !/^https:/.test(a.getAttribute('href'))).map(a => a.getAttribute('href')),
      ext: cards.filter(a => /^https:\\/\\/claude\\.ai\\/artifact\\/[A-Za-z0-9]{22}$/.test(a.getAttribute('href'))).map(a => a.target + '|' + a.rel),
      txt: document.getElementById('main').textContent,
      crumb: document.querySelector('.crumbs a[href="index.html#hiztegiak"]') ? 1 : 0
    };
  })()`);
  t.ok(b.n === 27 && b.shelves === 7 && /27 materiales/.test(b.count) && b.crumb, '27 fichas en 7 baldas, con la ruta de vuelta a Hiztegia Mingaina');
  t.ok(!/Inventario de ejercicios|Imágenes del catálogo|Errepasoa|copia 26-11/.test(b.txt), 'sin las fichas internas: derechos, imágenes, Errepasoa ni copias de seguridad');
  t.ok(b.local.length + b.ext.length === b.n && b.ext.every(x => x === '_blank|noopener'), b.local.length + ' fichas abren su página de armairua y ' + b.ext.length + ' el artifact en claude.ai, en otra pestaña');
  const missing = [];
  for (const h of b.local) { const st = await p.ev(`fetch('${h.split('#')[0]}', { method: 'HEAD' }).then(r => r.status)`); if (st !== 200) missing.push(h + ' ' + st); }
  t.ok(!missing.length, 'cada página de armairua a la que apunta existe' + (missing.length ? ' — ' + missing.join(', ') : ''));

  // filtros y buscador
  const f = await J(`(function(){
    document.querySelector('#chips [data-g="sar"]').click();
    var o = { sar: document.querySelectorAll('#main .shelf').length, sarN: document.querySelectorAll('#main a.card').length, hash: location.hash, on: document.querySelector('#chips [data-g="sar"]').getAttribute('aria-pressed') };
    document.querySelector('#chips [data-g="all"]').click();
    var q = document.getElementById('q'); q.value = 'casos'; q.dispatchEvent(new Event('input', { bubbles: true }));
    o.q = document.querySelectorAll('#main a.card').length;
    q.value = 'zzzz'; q.dispatchEvent(new Event('input', { bubbles: true }));
    o.empty = !!document.querySelector('#main .empty');
    q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true }));
    return o;
  })()`);
  t.ok(f.sar === 1 && f.sarN === 7 && f.hash === '#sar' && f.on === 'true', 'el filtro «La red» deja una balda con sus 7 fichas y lo pone en el enlace (#sar)');
  t.ok(f.q > 0 && f.q < 27 && f.empty, 'el buscador filtra («casos»: ' + f.q + ' fichas) y avisa cuando no hay nada');
  await p.go(t.base + '/bilduma.html#hiz', 1000);
  t.ok(await J(`document.querySelectorAll('#main .shelf').length === 1 && document.querySelectorAll('#main a.card').length === 2`), 'al llegar con #hiz se abre solo la balda de vocabulario');
  t.ok(!p.errs.length, 'sin errores de JavaScript' + (p.errs.length ? ' — ' + p.errs.slice(0, 2).join(' | ') : ''));
  await p.close();
}
