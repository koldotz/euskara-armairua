// ══════════════════════════════════════════════════════════════════════
// Ordu Asmatu: las frases con horas de las fuentes, indexadas para el juego
// ----------------------------------------------------------------------
// Busca en las fuentes las frases que dicen una hora («Sei eta erdietan
// heltzen naiz etxera egunero», «Goizeko bederatzietatik eguerdiko ordu bat
// eta erdietara») y guarda cada una con la hora que dice, el caso (Zer ordu
// da? / Zer ordutan? / -tik / -ra / arte) y de dónde sale. Las reglas que
// reconocen la hora son las de armairua-orduak.js (Euskaltzaindia, IVAP y las
// fichas del euskaltegi); una frase con una forma que esas reglas marcan como
// error (*hiruetan, *zazpirak, *t'erdietan…) no entra.
//
// Fuentes:
//   · Mintzamena (Gobierno Vasco) y Ostalaritza (HABE), ya publicadas en
//     armairua: se leen de sus ficheros de datos, con su castellano;
//   · la carpeta EUS ya pasada a texto (~/.armairua-corpus, fuera del repo),
//     sin los libros comerciales (clase «kanpo» de klase.mjs): fichas del
//     euskaltegi, exámenes, unidades de HABE y Aisa. Son frases sueltas, fuera
//     de su ejercicio, como las de Hitz-motorra (decisión del 30-11-2026).
//     El castellano solo va si la frase está en Hitz-motorra (con su marca).
// Todas las frases se leyeron a mano: las que no sirven están en KANPOAN con
// el motivo.
//
//   node tools/jokoa/orduak.mjs            → escribe tools/jokoa/orduak.json
//   node tools/jokoa/orduak.mjs --zerrenda → además, lista todas las frases
// Después: node tools/jokoa/eraiki.mjs (las mete en armairua-jokoa-data.js).
// ══════════════════════════════════════════════════════════════════════
import fs from 'fs';
import path from 'path';
import os from 'os';
import vm from 'vm';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const O = createRequire(import.meta.url)(path.join(ROOT, 'armairua-orduak.js'));
const CORPUS = process.env.ARMAIRUA_CORPUS || path.join(os.homedir(), '.armairua-corpus');
const ZERRENDA = process.argv.includes('--zerrenda');

// ── frases que no entran (texto normalizado → motivo), leídas a mano
// [comienzo de la frase, motivo]: se compara normalizado (minúsculas, sin puntuación)
const KANPOAN = [
  // no es una hora
  ['mendira igotzeko ordu bi behar izan genuen', '«ordu batean» = en una hora (duración)'],
  ['euskal telebistak hiruretan parte hartu du', '«hiruretan» = en tres (programas)'],
  ['guretzat oso denboraldi ona izan da', '«bostetan» = en cinco (regatas)'],
  ['bai 28 arauan esaten denaren arabera', '«hirurak» = los tres'],
  // ejercicios: opciones sin clave, versiones con error, trozos
  ['ez bostetan etorri izan zen', 'opción de un test sin clave'],
  ['bostak baino beranduago ez dira etorriko', 'opción de EGA sin clave'],
  ['bostak aurretik etortzeke', 'opción de EGA sin clave'],
  ['etortzekotan bostak aurretik', 'opción de EGA sin clave'],
  ['beranduenean ere bostetan etorriko dira', 'opción de EGA sin clave'],
  ['iraileko 4an elkartuko gara', 'ejercicio de EGA con «13:00an» (la norma: 13:00etan)'],
  ['otsailak 17ko', 'opción de EGA (fecha mal escrita)'],
  ['otsailaren 17ko', 'trozo de un ejercicio de EGA'],
  ['martxoaren 20ko ordu bat eta erdietan', 'trozo de un ejercicio de EGA'],
  ['zazpiak baino lehen jaiki naiz', 'ejercicio de puntuación: la coma es lo que se pregunta'],
  ['ixone gure lehengusina', 'ejercicio de puntuación (la otra versión ya está)'],
  ['jon gaur hamarretan oheratuko', 'ejercicio de ordenar palabras'],
  ['ahaztu zaigu iratzargailua seietan jartzen', 'versión con error del ejercicio (la clave: jartzea)'],
  ['zortzietan afalduko gara eta gero kontzertua ikusiko gara', 'frase con error (ikusiko gara)'],
  ['ez naiz zortzietan iritsi ze', 'variante del mismo ejercicio (ya está la de -eta)'],
  ['ez naiz zortzietan iritsi eske', 'variante del mismo ejercicio'],
  ['martinez eta otxandiok', 'repetida (la invitación de boda ya está)'],
  // frases pegadas, texto roto, castellano o metalenguaje
  ['ez dago egutegi finkorik', 'dos frases pegadas'],
  ['hileko hirugarren larunbatean 17 30etik 20 00etara bitartean irakaslea', 'dos frases pegadas'],
  ['marí apain harekin', 'dos frases pegadas'],
  ['goizeko bostak jo zituenean', 'pegada a otra línea'],
  ['bideozaintzaren inguruko dokumentala', 'título pegado'],
  ['eguzkitakoak aulkiak eta aldagelak', 'título pegado'],
  ['artisau azoka maiatzaren', 'título pegado'],
  ['ordutegia 13 00etatik 15 30era', 'puntuación rota'],
  ['klase hau seietan hasiko ba', 'frase rota'],
  ['irailaren 1tetik', 'cifras mal escritas (10:30tik)'],
  ['zierbenan 2011ko apirilaren', '«arratsaldeko 08:00etan» y texto roto'],
  ['goizeko hamarrak dira umeak goseak', 'pegada al comentario de la ficha'],
  ['brastakoan', 'texto roto'],
  ['itsasbehera gaur', 'opciones de un examen'],
  ['itsasgora gaur', 'opciones de un examen'],
  ['gune seinalatuetan', 'texto roto («zama- -lanak») y «8:00ak»'],
  ['orduak eta kiroletako markak', 'metalenguaje de la ficha'],
  ['seigarren puntuko adibideetan', 'metalenguaje'],
  ['arauaren laburpenean', 'metalenguaje'],
  ['badirudi ordu bat eta erdiak', 'metalenguaje'],
  ['alegia hirurak eta laurden', 'metalenguaje'],
  ['hala ere batasunerako', 'metalenguaje'],
  ['ordu bat eta erdiak ala', 'metalenguaje'],
  ['era berean orduak esaten ikasiko duzu', 'presentación de la unidad (metalenguaje)'],
  ['zer ordutegi daukazu lanean', 'enunciado de ejercicio'],
  ['zein txanda duzu', 'enunciado de ejercicio'],
  ['zortziak eta hamarrean iritsiko da autobusa eztabaidatzen', 'claves de dos ejercicios pegadas'],
  ['administ', 'diálogo pegado'],
  // literatura y ortografía antigua
  ['abenduko gau ilun bateko', 'literatura (traducción)'],
  ['ahalegin guztiak ustelak izan ziren', 'literatura'],
  ['iñauteri egunetan', 'ortografía antigua'],
];
const kanpoan = k => { const x = KANPOAN.find(([h]) => k.startsWith(h)); return x ? x[1] : null; };

// ── utilidades
const clean = s => String(s == null ? '' : s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const nrm = s => clean(s).toLowerCase().replace(/[’´`‘]/g, "'").replace(/[¿?¡!.,;:«»"“”()\-–—]/g, ' ').replace(/\s+/g, ' ').trim();
// formas que las reglas marcan como error: la frase entera queda fuera
const TXARRAK = /\b(hiruak|lauak|hiruetan|lauetan|hiruetatik|lauetatik|hiruetara|lauetara|seirak|zazpirak|zortzirak|seiretan|zazpiretan|zortziretan|ordubiak|ordubata|gutxigotan)\b|t['’´]erdi/i;
// lo que no es una frase hecha: huecos, opciones, tablas
const EZ_FRASEA = /_{2,}|\.{4,}|…{2,}|\/|\s[a-d]\)\s|\(\d\d?[:.]\d\d|\d\d?[:.]\d\d\s*[-–]\s*\d|^\d\d?[:.]\d\d\s/;
// detrás de la hora sigue otra pieza de hora que las reglas no reconocen (*zazpiak eta erdian, *seiak eta erdiak): fuera
const ZATIKIA = /^\s*(eta|laurden\w*|erdi\w*|gutxi\w*|bost|hamar|hogei\w*|hamabost|hiru|lau|sei|zazpi|zortzi|bederatzi|hamaika|hamabi|t['’´]?erdi\w*)\b/i;
// una palabra sola (hirurak, lauretan) es muchas veces «los tres», «en los cuatro»: en las fichas y exámenes solo cuenta
// con la parte del día, con lo que suele ir detrás de una hora o con algo de horario en la frase
const OSTEAN = /^\s*\(?(da|dira|zen|ziren|arte|aldera|inguruan|inguru|puntuan|puntu-puntuan|baino|aurretik|ondoren|ezkero|jo|jotzeko|jotzen|joko|arterako|bitartean)\b/i;
const ORDUTEGIA = /\b(ordu\w*|goiz\w*|arratsalde\w*|gau\w*|eguerdi\w*|egunero|jaiki\w*|esna\w*|bazkal\w*|afal\w*|gosal\w*|has(i|ten|iko)|amai\w*|buka\w*|irten|irteten|irtengo|atera|ateratzen|aterako|iritsi|iristen|iritsiko|heldu|heltzen|helduko|ireki\w*|itxi\w*|ixten|etorri\w*|etortzen|sartu|sartzen|sartuko|geratu\w*|elkartu\w*|zabal\w*|itzuli\w*|itzultzen|dator|datoz|zain|tren\w*|autobus\w*|klase\w*|ohera|ohetik|telebist\w*|filma\w*|pelikul\w*|kontzertu\w*|bilera\w*|hitzordu\w*|denda\w*|ordutegi\w*|meza\w*|partid\w*)\b/i;
function sendoa(x, eu){
  if (x.zatia || / /.test(x.forma)) return true;
  const ondoren = eu.slice(x.i + x.f.length);
  if ((x.kasua === 'nor' || x.kasua === 'arte') && OSTEAN.test(ondoren)) return true;
  if (x.kasua !== 'nor' && x.kasua !== 'arte' && ORDUTEGIA.test(eu)) return true;
  return false;
}

// la hora en 24 h a partir de la parte del día (si la hay)
function h24Of(h, z){
  if (!z) return null;
  if (z === 'goizaldeko' || z === 'goizeko') return h === 12 ? 0 : h;
  if (z === 'eguerdiko') return h === 12 ? 12 : h + 12;
  if (z === 'arratsaldeko' || z === 'arratseko' || z === 'iluntzeko') return h === 12 ? 12 : h + 12;
  if (z === 'gaueko') return h === 12 ? 0 : h <= 4 ? h : h + 12;
  return null;
}
// las horas de una frase, comprobadas: [i, forma, parte del día, h (1–12), m, caso, h24|null]
// (ofiziala: Mintzamena y Ostalaritza, donde cada hora es una hora; en el resto, solo las que dan sendoa)
function orduak(eu, ofiziala){
  const xs = O.bilatu(eu);
  if (xs.some(x => ZATIKIA.test(eu.slice(x.i + x.f.length)))) return null;
  return xs.filter(x => ofiziala || sendoa(x, eu))
    .map(x => [x.i + (x.zatia ? x.f.length - x.forma.length : 0), x.forma, x.zatia, x.h, x.m, x.kasua, h24Of(x.h, x.zatia)])
    .filter(o => o[6] == null || O.zatiak(o[6]).onak.indexOf(o[2]) >= 0);
}
// las horas en cifras con su terminación (13:30ean, 09:00etatik): [i, texto, h24, m, caso]
function zifrak(eu){
  const out = [], re = /(^|[^\d:])(\d\d):(\d\d)(etatik|etara|etan|ean|etik|era|an|tik|ra|n)(?![a-zñ])/gi; let r;
  while ((r = re.exec(eu))){
    const h = +r[2], m = +r[3], suf = r[4].toLowerCase();
    const k = /tik$/.test(suf) ? 'nondik' : /ra$/.test(suf) ? 'nora' : 'non';
    const z = O.zifra(h, m, k);
    if (h < 24 && m < 60 && O.badago(m) && z && z.ok === suf) out.push([r.index + r[1].length, r[2] + ':' + r[3] + r[4], h, m, k]);
    else if (z && h < 24 && m < 60 && z.ok !== suf) return null;       // terminación contra la norma (17:30etan): la frase no entra
  }
  return out;
}

const ITUR = [], Iidx = {};
function src(id, label, group){ if (Iidx[id] == null){ Iidx[id] = ITUR.length; ITUR.push([id, label, group]); } return Iidx[id]; }
const E = [], seen = new Map(), stats = { kanpoan:0, txarrak:0, bikoitzak:0, zatikiak:0, zatiak:0, ariketa:0 };
// lo que no es frase de uso en las fichas y exámenes: correcciones (*), huecos numerados (20), pistas de ejercicio (hartu),
// listas de respuestas (; 3.), palabras en MAYÚSCULAS de las fichas de reescritura, metalenguaje (honela, e.a., =)
const ARIKETA = /\*|\(_|=|\(\s*\d+\s*\)|\(\s*[a-zñ -]+\s*\)|;\s*\d+\s*[.,]|\(°\)|\b[A-ZÁÉÍÓÚÑ]{3,}\b|\bhonela\b|\be\.\s?a\b|\bea\.|[◗•●]|:\s*$|\s\.\.(\s|$)|\.\.\.\s*$|…\s*$|\w\.{2,}\w|(^|[^.])\.\.(?!\.)|(?:\b\S\s){3,}|(^|[^\d:])\d:\d\d/;
// castellano pegado a la frase (glosas, traducciones de la ficha)
const ERDARA = /\b(de|la|las|el|los|que|hasta|desde|qué|cuando|estar|suelo|tener|y|en|con|por|para|es|son|también|del|al)\b/gi;
const BETEGARRI = /^(da|dira|zen|ziren|bai|ez|eta|aldera|inguruan|inguru|puntuan|puntu-puntuan|arte|ba|beno|jada|orain|gaur|bihar)$/i;
function edukia(eu, ord, zf){
  // las palabras de la frase que no son la hora ni la parte del día
  let t = eu; ord.concat(zf).map(o => o[1]).concat(ord.map(o => o[2] || '')).forEach(f => { if (f) t = t.replace(f, ' '); });
  return t.split(/[^a-zñáéíóúü0-9-]+/i).filter(w => w && !BETEGARRI.test(w)).length;
}
function add(o){
  let eu = clean(o.eu);
  if (!o.ofiziala){
    eu = eu.replace(/^(\(?\d{1,3}\s*[.)\-–]+\s*-?\s*|\d{1,3}\s+(?=[A-ZÁÉÍÓÚÑ¿¡“"«])|[a-h][.)]\s+|[-–•·*◗]\s*)+/, '').replace(/\s+\d{1,3}\.?$/, '')
      .replace(/\b([A-ZÁÉÍÓÚÑ]?[a-záéíóúñ]+)([A-ZÁÉÍÓÚÑ]{2,})\b/g, (w, a, b) => a + b.toLowerCase())   // laurdenETAN, HamaikETAN (Abarrak)
      .replace(/\s+([.,;:!?])/g, '$1').trim();
    // comillas sin pareja
    if ((eu.match(/“/g) || []).length !== (eu.match(/”/g) || []).length) eu = eu.replace(/[“”]/g, '');
    if ((eu.match(/"/g) || []).length % 2) eu = eu.replace(/"/g, '');
    if ((eu.match(/«/g) || []).length !== (eu.match(/»/g) || []).length) eu = eu.replace(/[«»]/g, '');
  }
  if (!eu || eu.split(' ').length < 2 || eu.length > 220) return;
  if (TXARRAK.test(eu)){ stats.txarrak++; return; }
  const k = nrm(eu);
  if (kanpoan(k)){ stats.kanpoan++; return; }
  const ord = orduak(eu, o.ofiziala), zf = zifrak(eu);
  if (ord === null || zf === null){ stats.zatikiak++; return; }
  if (!ord.length && !zf.length) return;
  if (seen.has(k)){ stats.bikoitzak++; return; }
  if (!o.ofiziala){
    if (EZ_FRASEA.test(eu) || ARIKETA.test(eu) || ord.length + zf.length > 3 || (eu.match(ERDARA) || []).length >= 2){ stats.ariketa++; return; }
    if (!/^[A-ZÁÉÍÓÚÑ¿¡“"«(]/.test(eu) || !/[.!?»"”)]$/.test(eu)){ stats.zatiak++; return; }
  }
  // las filas cortas de las tablas de Mintzamena y Ostalaritza («Hamaikak eta laurden dira.») se quedan como modelo (laburra = 1)
  const laburra = edukia(eu, ord, zf) < 2 ? 1 : 0;
  if (laburra && !o.ofiziala){ stats.zatiak++; return; }
  seen.set(k, E.length);
  E.push([eu, o.es || '', o.cl || 0, o.i, o.p == null ? null : o.p, ord, zf, o.key || null, laburra]);
}

// ── 1 · Mintzamena (los pares de a1.html, con el castellano del libro; key = la hora de la tabla)
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['armairua-a1-mintzamena-data.js', 'armairua-a2-ostalaritza-data.js', 'armairua-hitz-esaldiak.js']) vm.runInContext(R(f), ctx, { filename: f });
{ const a1 = R('a1.html'), i = a1.indexOf('window.MZ = (function(){'); vm.runInContext(a1.slice(i, a1.indexOf('</script>', i)), ctx, { filename: 'a1.html#MZ' }); }
const MZ = ctx.MZ;
MZ.pairs.forEach(p => {
  if (p.w) return;
  const st = MZ.byId[p.s];
  const i = src('mz:' + p.s, 'Mintzamena · ' + st.n + '. ' + st.eu, 'mz');
  add({ eu: p.eu, es: p.es, i, p: st.p || null, key: p.key, ofiziala: 1 });
  (p.alt || []).forEach(a => add({ eu: a, es: p.es, i, p: st.p || null, key: p.key, ofiziala: 1 }));
});
// ── 2 · Ostalaritza: diálogos, ejemplo de la situación y soluciones de los ejercicios
ctx.A2_OSTALARITZA.units.forEach(u => {
  const i = src('os:' + u.n, 'Ostalaritza · ' + u.n + '. ' + u.eu, 'os');
  if (u.eg) add({ eu: u.eg[0], es: u.eg[1], i, p: u.orr, ofiziala: 1 });
  (u.dial || []).forEach(d => { if (Array.isArray(d) && typeof d[1] === 'string') add({ eu: d[1], es: d[2], i, p: u.orr, ofiziala: 1 }); });
  (u.ar || []).forEach(a => (Array.isArray(a.sol) ? a.sol : []).forEach((s, j) => {
    if (typeof s !== 'string') return;
    const es = /euskaratu/i.test(a.eu || '') && a.it && typeof a.it[j] === 'string' ? a.it[j] : '';
    String(s).split(/\s*·\s*|\s+…\s+/).forEach(x => { const t = /\((\d{1,2}:\d\d)\)/.exec(x); add({ eu: x.replace(/\s*\(\d{1,2}:\d\d\)\s*\.?$/, ''), es, i, p: a.o || u.orr, key: t ? t[1] : null, ofiziala: 1 }); });
  }));
});
const nMzOs = E.length;
// ── 3 · la carpeta EUS (sin libros comerciales)
const HE = new Map(); for (const ts of Object.values(ctx.HITZ_ESALDIAK.e)) for (const arr of Object.values(ts)) arr.forEach(f => HE.set(nrm(f[0]), f));
let dokN = 0;
if (fs.existsSync(path.join(CORPUS, 'klaseak.json'))){
  const KL = JSON.parse(fs.readFileSync(path.join(CORPUS, 'klaseak.json'), 'utf8'));
  const byH = new Map(KL.map(d => [d.h, d]));
  const TXT = path.join(CORPUS, 'txt');
  const files = new Map();
  for (const e of fs.readdirSync(TXT, { withFileTypes: true })){
    const h = e.name.replace(/\.txt$/, '').replace(/^[a-z0-9]+-/, '');
    if (e.isDirectory()) files.set(h, fs.readdirSync(path.join(TXT, e.name)).filter(f => f.endsWith('.txt')).sort().map(f => path.join(TXT, e.name, f)));
    else if (e.name.endsWith('.txt')) files.set(h, [path.join(TXT, e.name)]);
  }
  for (const [h, ps] of files){
    const d = byH.get(h);
    if (!d || d.k === 'kanpo' || /ModelosdeConversaciones|^HOSTELERIA EUS\//.test(d.rel)) continue;   // Mintzamena y Ostalaritza ya están arriba
    const name = d.rel.replace(/\.(pdf|docx?|odt|rtf|txt|html?)$/i, '').split('/').slice(-2).join(' / ');
    const i = src('dok:' + h, d.it + ' · ' + name, 'dok');
    const pdf = /^pdf-/.test(path.basename(path.dirname(ps[0]))) || /^pdf-/.test(path.basename(ps[0]));
    for (const p of ps){
      let page = null;
      const txt = fs.readFileSync(p, 'utf8');
      // párrafos: en los PDF, las líneas cortadas se juntan (con guion al final, sin espacio); en Word, cada línea es un párrafo
      const pars = []; let buf = '', bufP = null;
      const flush = () => { if (buf.trim()) pars.push([buf.trim(), bufP]); buf = ''; };
      for (const line of txt.split(/\n/)){
        const pm = /=====\s*PDF PAGE (\d+)\s*=====/.exec(line); if (pm){ flush(); page = +pm[1]; continue; }
        const l = line.trim();
        if (!l){ flush(); continue; }
        if (!buf) bufP = page;
        if (!pdf){ buf = l; flush(); continue; }
        if (/[a-zñ]-$/.test(buf) && /^[a-zñ]/.test(l)) buf = buf.slice(0, -1) + l; else buf += (buf ? ' ' : '') + l;
        if (/[.!?»"”:]$/.test(l)) flush();
      }
      flush();
      for (const [par, pg] of pars){
        for (const s of par.split(/(?<=[.!?»”"])\s+(?=[A-ZÁÉÍÓÚÑ¿¡“"«\d-])/)){
          if (!O.bilatu(s).length && !(zifrak(s) || [1]).length) continue;
          const f = HE.get(nrm(s.replace(/^(\d{1,2}|[a-h])[.)]\s+/i, '')));
          dokN++;
          add({ eu: s, es: f ? f[3] : '', cl: f ? (f[4] === 1 ? 1 : 0) : 0, i, p: pg });
        }
      }
    }
  }
} else console.error('⚠ sin corpus en ' + CORPUS + ': solo Mintzamena y Ostalaritza');

// ── salida
const used = new Set(E.map(e => e[3])), map = {}, I2 = [];
ITUR.forEach((x, k) => { if (used.has(k)){ map[k] = I2.length; I2.push(x); } });
const OUT = {
  sortua: new Date().toISOString().slice(0, 10),
  iturria: 'Reglas: Euskaltzaindia, IVAP y fichas del euskaltegi (armairua-orduak.js). Frases: Mintzamena (Gobierno Vasco), Ostalaritza (HABE) y la carpeta EUS sin libros comerciales; leídas a mano (tools/jokoa/orduak.mjs).',
  I: I2,
  // [eu, es, cl, fuente, página, horas [i, forma, parte del día, h, m, caso, h24], cifras [i, texto, h24, m, caso], hora de la tabla, laburra]
  E: E.map(e => [e[0], e[1], e[2], map[e[3]], e[4], e[5], e[6], e[7], e[8]])
};
fs.writeFileSync(path.join(ROOT, 'tools/jokoa/orduak.json'), JSON.stringify(OUT, null, 0).replace(/\],\[/g, '],\n['));
const nOrd = E.reduce((a, e) => a + e[5].length, 0), nZf = E.reduce((a, e) => a + e[6].length, 0);
const byK = {}; E.forEach(e => e[5].forEach(o => { byK[o[5]] = (byK[o[5]] || 0) + 1; }));
console.log('frases ' + E.length + ' (Mintzamena y Ostalaritza ' + nMzOs + ', carpeta EUS ' + (E.length - nMzOs) + ' de ' + dokN + ' candidatas) · horas ' + nOrd + ' ' + JSON.stringify(byK) + ' · en cifras ' + nZf + ' · fuentes ' + I2.length);
console.log('fuera: con error de forma ' + stats.txarrak + ' · con una pieza de hora sin reconocer ' + stats.zatikiak + ' · ejercicio, lista o metalenguaje ' + stats.ariketa + ' · trozos sin frase ' + stats.zatiak + ' · a mano ' + stats.kanpoan + ' · repetidas ' + stats.bikoitzak);
if (ZERRENDA) E.forEach((e, k) => console.log(k + '\t' + I2[map[e[3]]][1] + (e[4] ? ' p' + e[4] : '') + '\t' + e[0] + '\t' + e[5].map(o => o[1] + '=' + o[3] + ':' + ('0' + o[4]).slice(-2) + ' ' + o[5] + (o[2] ? ' [' + o[2] + ']' : '')).concat(e[6].map(z => z[1])).join(' | ')));
