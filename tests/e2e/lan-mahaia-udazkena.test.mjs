// Lan-mahaia · Udazkena (lan-mahaia-udazkena.html): las fichas del euskaltegi cargan,
// un ejercicio de rellenar corrige bien y mal, una lectura de prensa sale como hoja de
// casillas (sin el texto del artículo), no hay nada de DBH 1, los botones de Claude no
// se ven fuera de claude.ai y lo hecho se guarda en la clave que viaja con el perfil.
export default async function(t){
  const p = await t.tab({ width:1280, height:900 });
  await p.go(t.base + '/lan-mahaia-udazkena.html', 300);
  await p.ev(`localStorage.removeItem('euskara-udazkena-prog')`);
  await p.go(t.base + '/lan-mahaia-udazkena.html', 1500);

  const cards = await p.ev(`document.querySelectorAll('#cat .card-f').length`);
  t.ok(cards >= 20, 'el catálogo muestra las fichas (' + cards + ')');
  t.ok(await p.ev(`!/DBH|Pamiela/.test(document.body.innerText)`), 'sin los temas de DBH 1 (libro comercial)');
  t.ok(await p.ev(`[...document.querySelectorAll('.btn.ai')].every(b => getComputedStyle(b).display === 'none')`), 'los botones «con Claude» no se ven');
  t.ok(await p.ev(`!!document.getElementById('who') && !!document.getElementById('gate')`), 'cabecera del sitio y pantalla de perfil');

  // ficha 1, sufijos: el 1 bien (ak) y el 2 mal
  const r = await p.ev(`(async function(){
    var w = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };
    document.querySelector('#fpick [data-f="gramatika"]').click(); await w(30);
    var a = document.querySelector('#setbody input[data-id="1"]'), b = document.querySelector('#setbody input[data-id="2"]');
    a.value = 'ak'; b.value = 'ak';
    document.querySelector('#ws [data-all="check"]').click(); await w(30);
    return [a.closest('.it').className, b.closest('.it').className];
  })()`);
  t.ok(/\bok\b/.test(r[0]) && /\bko\b/.test(r[1]), 'rellenar: uno bien y uno mal (' + r.join(' / ') + ')');
  const saved = await p.ev(`JSON.parse(localStorage.getItem('euskara-udazkena-prog') || '{}')`);
  t.ok(saved['gramatika.atz.1'] && saved['gramatika.atz.1'].ok === true && saved['gramatika.atz.2'].ok === false, 'el progreso se guarda en euskara-udazkena-prog');

  // lectura de prensa: hoja de casillas, la clave funciona
  const cap = await p.ev(`(async function(){
    var w = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };
    document.querySelector('#fpick [data-f="irakurmena"]').click(); await w(30);
    var txt = document.querySelector('#setbody .reading').innerText;
    var s = document.querySelector('#setbody select[data-n="1"]'); s.value = '1'; s.dispatchEvent(new Event('change', { bubbles:true })); await w(30);
    return { txt: txt, cls: document.querySelector('#setbody select[data-n="1"]').className };
  })()`);
  t.ok(/derechos de autor/.test(cap.txt) && !/Dantza eta borroka/.test(cap.txt), 'Capoeira: sin el texto del artículo, con el aviso');
  t.ok(/\bok\b/.test(cap.cls), 'Capoeira: el hueco 1 se corrige con la clave (' + cap.cls + ')');
  await p.close();
}
