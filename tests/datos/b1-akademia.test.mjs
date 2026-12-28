// Akademia (b1.html): los datos están bien formados, las sesiones usan todas las
// piezas, cada escucha y cada ejemplo tienen su audio, y las tablas de verbos
// coinciden con las del buscador de gramática.
import fs from 'fs';
import path from 'path';
import vm from 'vm';

export default async function(t){
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  for (const f of ['armairua-gramatika-data.js', 'armairua-b1-ikasgaiak.js', 'armairua-b1-azterketa.js']) vm.runInContext(fs.readFileSync(path.join(t.root, f), 'utf8'), ctx, { filename: f });
  const L = ctx.B1_IKASGAIAK, A = ctx.B1_AZTERKETA.ariketak, bad = [];
  const uniq = a => new Set(a).size === a.length;

  t.ok(L.length === 32 && L.every((l, i) => l.id === 'g' + String(i + 1).padStart(2, '0')), '32 lecciones, g01 … g32 (de ese id salen las claves guardadas)');
  L.forEach(l => {
    if (l.it.length !== 12) bad.push(l.id + ': ' + l.it.length + ' ejercicios');
    l.t.forEach(x => x.r.forEach(r => { if (r.length !== x.h.length) bad.push(l.id + ': fila de tabla ' + r[0]); }));
    l.it.forEach((x, i) => {
      if (x[0] === 'a' && !(x[2].length === 3 && uniq(x[2]))) bad.push(`${l.id}:${i} opciones`);
      if (x[0] === 'h' && !(/___/.test(x[1]) && x[2] && x[3])) bad.push(`${l.id}:${i} hueco`);
      if (x[0] === 'o' && x[2].split('|')[0].split(' ').length < 3) bad.push(`${l.id}:${i} frase corta para ordenar`);
    });
  });
  t.ok(!bad.length, 'las lecciones están bien formadas' + (bad.length ? ' — ' + bad.slice(0, 5).join(' | ') : ''));

  const b2 = [];
  t.ok(uniq(A.map(a => a.id)), 'ids de pieza sin repetir');
  A.forEach(a => {
    if (a.m === 'hutsune') { const n = (a.txt.match(/\{\d+\}/g) || []).length; if (n !== a.op.length || !a.op.every(o => o.length === 3 && uniq(o))) b2.push(a.id + ': huecos'); }
    if (['ulermen', 'sinonimo', 'entzun'].includes(a.m) && !a.q.every(q => uniq(q[1]) && q[1].length === (a.eg ? 2 : 3))) b2.push(a.id + ': opciones');
    if (a.m === 'lotu' && !a.q.every(q => 'ABC'.includes(q[1]))) b2.push(a.id + ': letra');
    if (a.modelo) { const n = a.modelo.trim().split(/\s+/).length; if (n < a.min || n > a.max) b2.push(`${a.id}: el modelo tiene ${n} palabras`); }
  });
  t.ok(!b2.length, 'las piezas de examen están bien formadas y los modelos cumplen la longitud' + (b2.length ? ' — ' + b2.join(' | ') : ''));

  // simulacros B1 con el reparto del modelo de HABE: 10 + 5 + 2 × 2,5 en lectura y 6 + 7 + 7 en escucha
  [1, 2].forEach(n => {
    const s = A.filter(a => a.sim === n && a.lv === 'B1');
    t.ok(s.filter(a => ['hutsune', 'ulermen'].includes(a.m)).reduce((x, a) => x + (a.op || a.q).length * (a.pt || 1), 0) === 20, `B1-${n}: la lectura suma 20 puntos`);
    t.ok(s.filter(a => a.m === 'entzun').map(a => a.q.length).join() === '6,7,7', `B1-${n}: la escucha tiene 6 + 7 + 7 preguntas`);
  });

  const aud = L.flatMap(l => l.ex.map((_, i) => `${l.id}-${i + 1}`)).concat(A.filter(a => a.scr).map(a => a.id));
  const falta = aud.filter(x => { const f = path.join(t.root, 'audio/b1', x + '.mp3'); return !fs.existsSync(f) || fs.statSync(f).size < 3000; });
  t.ok(!falta.length, `los ${aud.length} audios existen` + (falta.length ? ' — faltan ' + falta.slice(0, 5).join(', ') : ''));

  const app = fs.readFileSync(path.join(t.root, 'armairua-b1-akademia.js'), 'utf8');
  const sueltas = A.filter(a => !a.sim && !app.includes(`'${a.id}'`)).map(a => a.id);
  t.ok(!sueltas.length, 'todas las piezas sueltas salen en alguna sesión' + (sueltas.length ? ' — ' + sueltas.join(', ') : ''));

  // tablas de verbos frente al buscador de gramática (fuente anterior e independiente)
  const col = (rx, c) => { const d = ctx.D.find(x => rx.test(x.eu)); return d && d.t.map(r => r[c]).join(); };
  const mia = (id, k, c) => L.find(l => l.id === id).t[k].r.map(r => r[c]).join();
  [['izan', /^IZAN \(NOR\) · orain/, 1, 'g01', 0, 1], ['egon', /^EGON/, 1, 'g01', 0, 2], ['dut', /NOR-NORK\) · orain/, 1, 'g02', 0, 1], ['ditut', /NOR-NORK\) · orain/, 2, 'g02', 0, 2], ['daukat', /^EDUKI/, 1, 'g02', 1, 1], ['dauzkat', /^EDUKI/, 2, 'g02', 1, 2],
   ['joan', /^JOAN/, 1, 'g03', 0, 1], ['etorri', /^ETORRI/, 1, 'g03', 0, 2], ['ibili', /^IBILI/, 1, 'g03', 0, 3], ['jakin', /^JAKIN/, 1, 'g03', 1, 1], ['zait', /^NOR-NORI/, 1, 'g07', 0, 1], ['nintzen', /^IZAN \(NOR\) · lehen/, 1, 'g09', 0, 1], ['nuen', /NOR-NORK\) · lehen/, 1, 'g09', 0, 3], ['nituen', /NOR-NORK\) · lehen/, 2, 'g09', 0, 4]]
    .forEach(([n, rx, c, id, k, m]) => { const a = col(rx, c), b = mia(id, k, m); t.ok(a === b, `«${n}»: la tabla coincide con la del buscador` + (a === b ? '' : ` — ${a} / ${b}`)); });
}
