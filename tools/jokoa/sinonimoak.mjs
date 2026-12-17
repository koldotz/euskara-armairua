// ══════════════════════════════════════════════════════════════════════
// Hitz bikiak, Alderantziz y Bikoteak: los sinónimos y antónimos del banco
// ----------------------------------------------------------------------
// Las parejas salen de Egungo Euskararen Hiztegia (EEH · Ibon Sarasola,
// UPV/EHU · CC BY 4.0), solo entre palabras del banco de Jokoa (las del
// Hiztegia · Bakarka, Mintzamena y Ostalaritza). El EEH las marca así:
//   · ant X              → antónimo (txiki 1: «ohiko tamaina iristen ez duena. ant handi.»)
//   · «Xa ez dena»       → antónimo (zail 1: «erraza ez dena, …»)
//   · la definición es otra palabra (bukatu 1: «amaitu.»), o la lleva en una
//     lista (sarri 1: «maiz, asko aldiz, askotan»), o remite a ella con «ik»
//     (polit 1: «… ik eder.») → sinónimo, si se revisa a mano.
// Todas las candidatas se leyeron a mano: solo entran las de ONAK (el sentido
// de la acepción del EEH tiene que ser el de la traducción del banco). Las que
// no entran se ven con --zerrenda.
//
// KLAUDE (⚠ Claude): opuestos básicos del A1–B1 que el EEH no marca (ireki ↔
// itxi, hasi ↔ bukatu, erosi ↔ saldu…). Van aparte, con la marca ⚠ y, si se
// pueden deducir del EEH, con el camino (pobre = behartsua; behartsu ↔ aberats).
// En la página solo salen con la fuente «Denak» o «Hiztegia», como las frases
// de Claude de Lokuzioak.
//
//   node tools/jokoa/sinonimoak.mjs            → escribe tools/jokoa/sinonimoak.json
//   node tools/jokoa/sinonimoak.mjs --zerrenda → además, lista las parejas que
//        entran (con el castellano del banco) y las candidatas que se dejaron fuera
// Después: node tools/jokoa/eraiki.mjs (las mete en armairua-jokoa-data.js como J.hb).
// ══════════════════════════════════════════════════════════════════════
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';
import { readSql, parseRows, adierak, sarrerak, CAT_TAG, ZIP_DEFAULT } from './eeh-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'tools/jokoa/sinonimoak.json');
const ZIP = process.env.EEH_ZIP || ZIP_DEFAULT;
const ZERRENDA = process.argv.includes('--zerrenda');
const lc = s => String(s == null ? '' : s).toLowerCase();

// ── las parejas del EEH que entran, por tipo de palabra («a~b»), leídas a mano
const ONAK = {
  sin: {
    adb: ['astiro~poliki', 'berehala~segituan', 'agudo~laster', 'antza~dirudienez', 'aski~nahiko', 'askotan~maiz', 'askotan~sarri', 'maiz~sarri',
      'berriro~berriz', 'ederki~ederto', 'gero~ondoren', 'ondo~ongi', 'ados~konforme', 'erabat~zeharo', 'gertu~hurbil', 'behintzat~gutxienez', 'dirudienez~itxuraz'],
    izl: ['bitxi~xelebre', 'goxo~gozo', 'ahul~flako', 'argal~flako', 'altu~garai', 'benetako~egiazko', 'eder~polit', 'ergel~tonto', 'ergel~txoro', 'burugabe~ergel',
      'ero~zoro', 'higuingarri~nazkagarri', 'ikaragarri~izugarri', 'koxkor~txiki', 'makur~oker', 'txintxo~zintzo', 'fin~mehe', 'aberats~dirudun', 'ahul~makal',
      'apain~dotore', 'azkar~bizkor', 'behartsu~pobre', 'bestelako~desberdin', 'faltsu~gezurti', 'labur~motz', 'antzinako~aspaldiko', 'arrotz~ezezagun',
      'bigun~samur', 'gaizto~txar', 'lotsagabe~petral'],
    ad: ['aditu~entzun', 'aditu~ulertu', 'ailegatu~heldu', 'ailegatu~iritsi', 'heldu~iritsi', 'amaitu~bukatu', 'aurkitu~topatu', 'gelditu~geratu', 'konturatu~ohartu',
      'lapurtu~ostu', 'markatu~seinalatu', 'altxatu~jaso', 'apurtu~puskatu', 'apurtu~hautsi', 'hautsi~puskatu', 'atera~irten', 'galdegin~galdetu', 'altxatu~jaiki',
      'baliatu~erabili', 'erotu~zoratu', 'eskegi~zintzilikatu', 'igaro~pasatu', 'ipini~jarri', 'agertu~azaldu', 'arduratu~kezkatu', 'erakutsi~irakatsi',
      'abestu~kantatu', 'asmatu~igarri', 'beldurtu~izutu', 'beldurtu~ikaratu', 'bota~jaurti', 'ebaki~moztu', 'erregutu~eskatu', 'gogoratu~oroitu', 'jaio~sortu',
      'jokatu~jolastu', 'abiatu~hasi', 'erregalatu~oparitu', 'gertatu~pasatu', 'dastatu~probatu', 'gidatu~zuzendu'],
    iz: ['aldapa~malda', 'andre~emakume', 'arbola~zuhaitz', 'azkenburuko~postre', 'babarrun~indaba', 'bazter~ertz', 'deiadar~oihu', 'garrasi~oihu', 'era~modu',
      'errieta~liskar', 'esparrago~zainzuri', 'estualdi~larrialdi', 'eztanda~leherketa', 'gertaera~gertakizun', 'haur~ume',
      'hilerri~kanposantu', 'hitzaldi~mintzaldi', 'hots~soinu', 'izeba~izeko', 'kaxa~kutxa', 'lantegi~tailer',
      'parte~zati', 'abeslari~kantari', 'adiskide~lagun', 'aterki~euritako', 'atsekabe~nahigabe', 'nahigabe~pena', 'barne~barru',
      'bastoi~makila', 'batzar~bilera', 'beira~kristal', 'bolaluma~boligrafo', 'bularki~petxuga', 'dardara~ikara', 'denda~saltoki', 'duda~zalantza',
      'edari~edateko', 'eskumuin~goraintziak', 'eskutitz~gutun', 'eskutitz~karta', 'gutun~karta', 'espetxe~kartzela', 'etorbide~hiribide', 'etxebizitza~pisu',
      'fabore~mesede', 'fruitu~fruta', 'gaitz~gaixotasun', 'geltoki~geraleku', 'gogorkeria~indarkeria', 'higuin~nazka', 'hil~hilabete', 'hizketaldi~solasaldi',
      'hodei~laino', 'horma~pareta', 'hosto~orri', 'ilunabar~iluntze', 'iskanbila~zalaparta', 'zalaparta~zarata', 'izadi~natura',
      'jaka~txamarra', 'joko~jolas', 'kaxuela~kazola', 'kazkabar~txingor', 'koktel~konbinatu', 'korda~soka', 'leku~toki', 'lur~lurzoru', 
      'mediku~sendagile', 'multzo~talde', 'mutiko~mutil', 'nagusi~ugazaba', 'neska~neskatxa', 'neska~neskato', 'neskato~neskatxa', 'partida~partidu',
      'patrika~poltsiko', 'sabel~tripa', 'tontakeria~zozokeria', 'tostada~txigorki', 'udal~udaletxe', 'zine~zinema', 'zori~zorte', 'suerte~zori',
      'axola~garrantzi', 'garai~sasoi', 'kanbio~truke', 'aberastasun~ondasun', 'agintari~buruzagi', 'aitita~aitona', 'amama~amona', 'albiste~berri',
      'arropa~jantzi', 'artazi~guraize', 'bizi~bizitza', 'burusi~tapaki', 'esaldi~perpaus', 'eskabide~eskaera', 'gudari~soldadu', 
      'irakasle~maisu', 'itsasgizon~marinel', 'jangela~jantoki', 'jostorratz~orratz', 'kai~portu', 'opor~oporraldi', 'txakur~zakur']
  },
  ant: {
    ad: ['argaldu~gizendu', 'garbitu~zikindu', 'hartu~utzi', 'igo~jaitsi', 'eman~kendu'],
    adb: ['behera~gora', 'berandu~goiz', 'gaizki~ongi'],
    iz: ['eskuin~ezker', 'behe~goi', 'bero~hotz', 'infernu~zeru'],
    izl: ['garesti~merke', 'labur~luze', 'lodi~mehe', 'on~txar', 'aberats~behartsu', 'argi~ilun', 'arin~astun', 'berri~zahar', 'bigun~gogor', 'ergel~zuhur',
      'ero~zuhur', 'gaizto~zintzo', 'garbi~zikin', 'gazte~zahar', 'handi~txiki', 'kamuts~zorrotz', 'oker~zuzen', 'makur~zuzen', 'erraz~zail', 'ezagun~ezezagun',
      'desegoki~egoki', 'lasai~urduri', 'bitxi~ohiko']
  }
};
// candidatas fuertes que no entran, con el motivo (las débiles, de acepciones lejanas, ni se listan)
const KANPOAN = {
  'adb:han~hemen': 'el EEH remite (ik), pero son lugares distintos: van como opuestos ⚠ Claude',
  'adb:hara~hona': 'remisión entre deícticos, no sinónimos', 'adb:hara~horra': 'remisión entre deícticos', 'adb:han~hor': 'remisión entre deícticos', 'adb:hemen~hor': 'remisión entre deícticos',
  'adb:ondo~oso': 'ondo 2 = «oso» (intensificador): confunde con ondo = bien', 'adb:ongi~oso': 'ídem', 'adb:ederki~oso': 'ídem', 'adb:ederki~ondo': 'ederki = muy bien, no bien', 'adb:ederki~ongi': 'ídem',
  'adb:berehala~bertan': 'bertan = allí mismo en el banco', 'adb:berehala~sarri': 'sarri = a menudo en el banco', 'adb:laster~sarri': 'ídem',
  'izl:estu~larri': 'larri = mal / grave en el banco', 'izl:xuhur~zuhur': 'xuhur = tacaño, zuhur = prudente en el banco', 'izl:ilun~triste': 'ilun 6 (figurado): en el banco, oscuro',
  'izl:garratz~gazi': 'agrio y salado son sabores distintos', 'izl:garratz~mikatz': 'agrio y amargo son sabores distintos', 'izl:galant~handi': 'galant = guapo en el banco',
  'izl:zintzo~zuzen': 'zuzen = recto en el banco (y opuesto de oker)', 'izl:ximel~zimel': 'variante gráfica', 'izl:ergel~ero': 'necio y loco no son lo mismo',
  'izl:estu~zabal': 'el EEH solo remite (ik): va como opuesto ⚠ Claude', 'izl:gizen~potolo': 'gizen = grasa en el banco', 'izl:beltz~ilun': 'remisión, no sinónimo',
  'izl:arin~larri': 'larri = mal en el banco', 'izl:bete~huts': 'huts = solo en el banco', 'izl:samur~zail': 'zail 5 (carne dura): en el banco, difícil',
  'ad:bueltatu~itzuli': 'itzuli = devolver en el banco', 'ad:ireki~zabaldu': 'zabaldu = extender en el banco', 'ad:ebaki~pikatu': 'pikatu = picar (cocina)',
  'ad:moldatu~prestatu': 'moldatu = arreglar, apañar', 'ad:txoratu~zoratu': 'txoratu = fascinar en el banco', 'ad:eseri~jarri': 'jarri = poner en el banco',
  'ad:gizendu~loditu': 'loditu = espesar (cocina) en el banco', 'ad:bihurtu~itzuli': 'itzuli = devolver en el banco', 'ad:eskatu~galdegin': 'galdegin = preguntar en el banco',
  'ad:osatu~sendatu': 'osatu = completar en el banco', 'ad:probatu~saiatu': 'juntaría dastatu con saiatu', 'ad:erantsi~gehitu': 'erantsi = pegar en el banco',
  'iz:baso~edalontzi': 'baso = bosque en el banco', 'iz:azpizun~solomo': 'solomillo y lomo son piezas distintas', 'iz:sarbide~sarrera': 'sarrera = entrante (plato) en el banco',
  'iz:hanka~oin': 'pierna y pie', 'iz:biloba~iloba': 'iloba = sobrino también', 'iz:bero~berotasun': 'bero = caliente en el banco', 'iz:alderdi~partidu': 'partidu = partido (de juego) en el banco',
  'iz:ahizpa~anaia': 'parientes, no sinónimos', 'iz:ahizpa~arreba': 'ahizpa (de mujer) y arreba (de hombre) no se cambian', 'iz:anaia~neba': 'ídem', 'iz:agure~atso': 'hombre y mujer',
  'iz:herri~hiri': 'pueblo y ciudad', 'iz:eskola~ikastola': 'tipos de escuela distintos', 'iz:kanpo~landa': 'kanpo = fuera en el banco', 'iz:gizon~senar': 'gizon 6 (marido): en el banco, hombre',
  'iz:modu~molde': 'molde = molde (cocina) en el banco', 'iz:era~molde': 'ídem', 'iz:izkina~kantoi': 'kantoi = cantón en el banco', 'iz:kanape~sofa': 'kanape = canapé en el banco',
  'iz:azpil~erretilu': 'fuente y bandeja', 'iz:itsasontzi~ontzi': 'ontzi = recipiente en el banco', 'iz:tornu~txanda': 'tornu = torno en el banco', 'iz:kolore~margo': 'margo = pintura en el banco',
  'iz:indar~kemen': 'kemen = valor, ánimo en el banco', 'iz:mandatu~mezu': 'mandatu = encargo en el banco',
  'iz:horma~izotz': 'horma = pared en el banco', 'iz:puru~zigarro': 'puro y cigarro', 'iz:egur~zur': 'leña y madera', 'iz:orri~paper': 'hoja y papel'
};
// ⚠ Claude: opuestos básicos que el EEH no marca. [a, b, tipo, camino desde el EEH si lo hay]
// (fuera: bete ↔ hustu, porque el verbo bete está traducido «relleno» en el banco)
const KLAUDE = [
  ['ireki', 'itxi', 'ad'], ['ireki', 'itxi', 'izl'], ['hasi', 'bukatu', 'ad'], ['sartu', 'irten', 'ad'], ['etorri', 'joan', 'ad'], ['irabazi', 'galdu', 'ad'],
  ['aurkitu', 'galdu', 'ad'], ['jaio', 'hil', 'ad'], ['erosi', 'saldu', 'ad'], ['galdetu', 'erantzun', 'ad'], ['piztu', 'itzali', 'ad'], ['jaiki', 'oheratu', 'ad'],
  ['ekarri', 'eraman', 'ad'], ['eman', 'hartu', 'ad'], ['ikasi', 'irakatsi', 'ad'], ['gogoratu', 'ahaztu', 'ad'], ['lotu', 'askatu', 'ad'], ['jantzi', 'erantzi', 'ad'],
  ['berotu', 'hoztu', 'ad'], ['zahartu', 'gaztetu', 'ad'], ['agertu', 'desagertu', 'ad'], ['aurreratu', 'atzeratu', 'ad'],
  ['indartu', 'ahuldu', 'ad'], ['busti', 'lehortu', 'ad'], ['argitu', 'ilundu', 'ad'], ['bigundu', 'gogortu', 'ad'], ['barre egin', 'negar egin', 'ad'],
  ['maite izan', 'gorroto izan', 'ad'],
  ['polit', 'itsusi', 'izl'], ['eder', 'itsusi', 'izl'], ['alai', 'triste', 'izl'], ['bero', 'hotz', 'izl', 'EEH: bero ↔ hotz como sustantivos (bero 1: «… ant hotz»)'],
  ['azkar', 'motel', 'izl'], ['ahul', 'indartsu', 'izl'], ['ausart', 'beldurti', 'izl'], ['lehengo', 'hurrengo', 'izl'], ['estu', 'zabal', 'izl', 'EEH: zabal 1 remite a estu («ik mehar; estu»)'],
  ['aberats', 'pobre', 'izl', 'EEH: pobre 1 = «behartsua»; behartsu 1: «… ant aberats»'], ['luze', 'motz', 'izl', 'EEH: labur 1 remite a motz («ik motz»); labur ↔ luze'],
  ['ondo', 'gaizki', 'adb', 'EEH: ondo 1 remite a ongi («ik ongi»); gaizki 1: «… ant ongi»'], ['hemen', 'han', 'adb'], ['gertu', 'urruti', 'adb'], ['hurbil', 'urruti', 'adb'],
  ['hona', 'hara', 'adb'], ['hemendik', 'handik', 'adb'], ['bakarrik', 'elkarrekin', 'adb'], ['eserita', 'zutik', 'adb'], ['barrez', 'negarrez', 'adb'],
  ['zorionez', 'zoritxarrez', 'adb'], ['poliki', 'presaka', 'adb'], ['goian', 'behean', 'adb'], ['askotan', 'gutxitan', 'adb'], ['atzo', 'bihar', 'adb'],
  ['lehen', 'gero', 'adb'], ['beti', 'behin ere ez', 'adb'],
  ['egun', 'gau', 'iz'], ['galdera', 'erantzun', 'iz'], ['egia', 'gezur', 'iz', 'EEH: gezur 1: «egiaren kontra ohartuki esaten den gauza»'], ['hasiera', 'amaiera', 'iz'],
  ['barru', 'kanpo', 'iz'], ['aurre', 'atze', 'iz']
];

// La frase del banco que sale debajo (la elige eraiki.mjs) tiene que ser del sentido de la pareja. Primero baja sola la
// que no lleva en su traducción el castellano del banco; para lo que queda, a mano: el texto que tiene que llevar, o
// "" = sin frase (las del banco son de otro sentido o de otra palabra).
const FRASEAK = {
  'izl:garai': '',          // «alto»: las frases son de garai «época»
  'iz:duda': '',            // solo sale «dudan» (dut + -n)
  'iz:edateko': '',         // «bebida»: solo sale «para beber»
  'iz:era': '',             // solo sale «4 Gb-era»
  'izl:lodi': '',           // solo sale «lodiera» (grosor)
  'iz:gaitz': '',           // «enfermedad»: la frase es de gaitz «difícil»
  'ad:jaso': '',            // altxatu = jaso «levantar»: las frases son de «recibir»
  'ad:zuzendu': '',         // gidatu = zuzendu «dirigir»: la frase es de «arreglar»
  'iz:bazter': '',          // bazter = ertz «borde»: la frase es de «los campos»
  'izl:argi': '',           // argi ↔ ilun «claro»: las frases son de «la luz», «listo» y la revista Argia
  'izl:itxi': '',           // «cerrado»: solo salen frases del verbo
  'ad:joan': 'hartara joan da',   // no «joan den ostegunean» (el jueves pasado)
  'iz:bero': 'bero apur bat'      // «calor», no «oso beroa dago»
};

// ── el banco: palabras, tipo, nivel y castellano (armairua-jokoa-data.js)
function bank(){
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'armairua-jokoa-data.js'), 'utf8') + ';this.D=JOKOA_DATA;', ctx);
  return ctx.D;
}
const D = bank();
const CATS = ['izl', 'adb', 'ad', 'iz', 'lek'];
const SAME = { izl: ['izl'], adb: ['adb'], ad: ['ad'], iz: ['iz', 'lek'], lek: ['iz', 'lek'] };
const BW = {};      // palabra → [{ c, m, es }]
D.V.forEach(v => { (BW[lc(v[0])] = BW[lc(v[0])] || []).push({ c: v[3], m: v[5], es: v[1] }); });
const has = (w, c) => (BW[w] || []).some(y => SAME[c].includes(y.c));
const info = (w, c) => { const r = (BW[w] || []).filter(y => SAME[c].includes(y.c)).sort((a, b) => a.m.localeCompare(b.m)); return r.length ? { m: r[0].m, es: r.map(y => y.es).filter(Boolean).join(' | ') } : null; };
const katOf = c => c === 'lek' ? 'iz' : c;

// una palabra del EEH (con artículo, número de acepción…) → la del banco, si la hay
function toBank(t, c){
  t = lc(t).replace(/\s*\d+[a-z]?(\s+\d+[a-z]?)*$/, '').trim();
  if (!/^[a-zñ]+$/.test(t)) return null;
  const cands = [t];
  if (c !== 'ad'){ if (/a$/.test(t)) cands.push(t.slice(0, -1)); if (/ak$/.test(t)) cands.push(t.slice(0, -2)); if (/rra$/.test(t)) cands.push(t.slice(0, -2)); }
  for (const x of cands) if (has(x, c)) return x;
  return null;
}

// ── 1 · candidatas del EEH
const t0 = Date.now();
const by = sarrerak(parseRows(readSql(ZIP)));
const KAND = {};        // 'kat:a~b|mota' → [{ rel, w, h, n, tag, def }]
function add(w, c, x, rel, e, a){
  if (x === w) return;
  const k = katOf(c) + ':' + [w, x].sort().join('~') + '|' + (/^(ant|ezdena|kontra)$/.test(rel) ? 'ant' : 'sin');
  const L = KAND[k] || (KAND[k] = []);
  if (!L.some(o => o.w === w && o.h === e.h && o.n === a.n && o.rel === rel)) L.push({ rel, w, h: e.h, n: a.n, tag: a.tag, def: a.def });
}
const seen = new Set();
for (const [w, list] of Object.entries(BW)){
  if (!/^[a-zñ]+$/.test(w)) continue;
  for (const b of list){
    if (!CATS.includes(b.c) || seen.has(w + '|' + katOf(b.c))) continue;
    seen.add(w + '|' + katOf(b.c));
    const re = CAT_TAG[b.c];
    for (const e of by[w] || []) for (const a of adierak(e)){
      if (re && !re.test(a.tag)) continue;
      const d = a.def;
      const A = (d.match(/\bant\.?\s+([^.()]+)/) || [])[1];
      if (A) A.split(/\bik\b/)[0].split(/[,;]\s*/).forEach(t => { const x = toBank(t, b.c); if (x) add(w, b.c, x, 'ant', e, a); });
      const I = (d.match(/\bik\.?\s+([^.()]+)/) || [])[1];
      if (I) I.split(/\bant\b/)[0].split(/[;,]\s*/).forEach(t => { const x = toBank(t, b.c); if (x) add(w, b.c, x, 'ik', e, a); });
      const body = d.replace(/\bant\.?\s+[^.()]+/, '').replace(/\bik\.?\s+[^.()]+/, '').replace(/\([^)]*\)/g, ' ').trim();
      // «lasaia edo geldia ez dena», «erraza ez dena»
      for (const m of body.matchAll(/((?:[a-zñ]+\s*(?:,|\bedo\b|\beta\b)\s*)*[a-zñ]+) ez (?:dena|duena|dagoena|denez)/g))
        m[1].split(/\s*(?:,|\bedo\b|\beta\b)\s*/).forEach(t => { const x = toBank(t, b.c); if (x) add(w, b.c, x, 'ezdena', e, a); });
      for (const m of body.matchAll(/([a-zñ]+?)(?:aren|ren) kontra/g)){ const x = toBank(m[1], b.c); if (x) add(w, b.c, x, 'kontra', e, a); }
      const segs = body.replace(/[.]\s*$/, '').split(/[,;]\s*/).map(s => s.trim());
      const only = segs.every(s => /^[a-zñ]+$/i.test(s));
      segs.filter(s => /^[a-zñ]+$/i.test(s)).forEach(t => { const x = toBank(t, b.c); if (x) add(w, b.c, x, only ? 'def=' : 'def', e, a); });
    }
  }
}

// ── 2 · las que entran
const errs = [], P = [], used = new Set();
const lehena = (w, c) => {          // la primera acepción del EEH de ese tipo (para dar contexto a las parejas ⚠ Claude)
  const re = CAT_TAG[c];
  for (const e of by[w.split(' ')[0]] || []) for (const a of adierak(e)) if (!re || re.test(a.tag)) return { rel: 'def', w, h: e.h, n: a.n, tag: a.tag, def: a.def };
  return null;
};
for (const mota of ['sin', 'ant']) for (const [c, list] of Object.entries(ONAK[mota])) for (const ab of list){
  const [a, b] = ab.split('~'), key = c + ':' + [a, b].sort().join('~') + '|' + mota;
  if (used.has(key)) { errs.push('repetida: ' + key); continue; }
  used.add(key);
  const ev = KAND[key];
  if (!ev) { errs.push('el EEH no da esta pareja: ' + key); continue; }
  if (!has(a, c) || !has(b, c)) { errs.push('no está en el banco: ' + key); continue; }
  // primero las pruebas más claras: ant / definición de una palabra / ez dena / ik / lista; y las acepciones primeras
  const rank = o => ({ ant: 0, 'def=': 1, ezdena: 1, kontra: 1, ik: 2, def: 3 })[o.rel] * 100 + o.n;
  P.push({ a, b, c, mota, src: 'eeh', ev: ev.slice().sort((x, y) => rank(x) - rank(y)).slice(0, 3) });
}
for (const [a, b, c, oharra] of KLAUDE){
  const key = c + ':' + [a, b].sort().join('~') + '|ant';
  if (used.has(key)) { errs.push('⚠ Claude repite una del EEH: ' + key); continue; }
  used.add(key);
  if (!has(a, c) || !has(b, c)) { errs.push('⚠ Claude: no está en el banco: ' + key); continue; }
  P.push({ a, b, c, mota: 'ant', src: 'cl', ev: [lehena(a, c), lehena(b, c)].filter(Boolean), oharra: oharra || '' });
}
for (const k of Object.keys(KANPOAN)) if (!Object.keys(KAND).some(x => x.startsWith(k + '|'))) errs.push('KANPOAN sin candidata: ' + k);
for (const k of Object.keys(FRASEAK)) { const [c, w] = k.split(':'); if (!P.some(p => p.c === c && (p.a === w || p.b === w))) errs.push('FRASEAK: ' + k + ' no está en ninguna pareja'); }
if (errs.length) { console.log(errs.length + ' problemas:\n  ' + errs.join('\n  ')); process.exit(1); }

// ── 3 · palabras cercanas: todas las candidatas (entren o no) se tocan; la página no las pone de trampa
const hurbil = new Set();
for (const k of Object.keys(KAND)){ const [ck, mota] = k.split('|'), [c, ab] = ck.split(':'); hurbil.add(c + ':' + ab); }

const MN = { A1: 1, A2: 2, B1: 3 };
const maila = (a, b, c) => [info(a, c).m, info(b, c).m].sort((x, y) => (MN[x] || 3) - (MN[y] || 3)).pop();
const out = {
  sortua: new Date().toISOString().slice(0, 10),
  iturria: 'Egungo Euskararen Hiztegia (EEH) · Ibon Sarasola, UPV/EHU · https://www.ehu.eus/eeh/ · CC BY 4.0 · volcado 2024-01-26',
  oharra: 'P = [a, b, tipo, s|a (sinónimo|antónimo), eeh|cl, pruebas [[palabra, homógrafo, acepción, etiqueta, definición literal del EEH, cómo lo dice]], camino]. ' +
    'eeh: el EEH une las dos palabras (ant, «X ez dena», definición, lista o ik), revisado a mano. cl: ⚠ Claude, opuestos que el EEH no marca; sus pruebas son solo la primera acepción de cada palabra, como contexto. ' +
    'H = parejas que el EEH relaciona de alguna manera (también las que no entran): no se ponen como trampa. ' +
    'F = la frase de debajo, a mano: texto que tiene que llevar, o "" = sin frase.',
  P: P.map(p => [p.a, p.b, p.c, p.mota === 'sin' ? 's' : 'a', p.src, p.ev.map(o => [o.w, o.h, o.n, o.tag, o.def, o.rel])].concat(p.oharra ? [p.oharra] : [])),
  H: [...hurbil].sort(),
  F: FRASEAK
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 0).replace(/\],\[/g, '],\n[') + '\n');
const cnt = (m, s) => P.filter(p => p.mota === m && (!s || p.src === s)).length;
console.log('escrito ' + path.relative(ROOT, OUT) + ': ' + P.length + ' parejas · sinónimos ' + cnt('sin') + ' (EEH) · antónimos ' + cnt('ant') + ' (EEH ' + cnt('ant', 'eeh') + ', ⚠ Claude ' + cnt('ant', 'cl') + ')' +
  ' · candidatas del EEH ' + Object.keys(KAND).length + ' · fuera con motivo ' + Object.keys(KANPOAN).length + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');

if (ZERRENDA){
  const lv = {}; P.forEach(p => { const m = maila(p.a, p.b, p.c); lv[m] = (lv[m] || 0) + 1; });
  console.log('por nivel (el más alto de las dos): ' + JSON.stringify(lv));
  P.forEach(p => console.log((p.mota === 'sin' ? '= ' : '↔ ') + p.c.padEnd(4) + maila(p.a, p.b, p.c) + ' ' + (p.src === 'cl' ? '⚠ ' : '  ') + p.a + ' «' + info(p.a, p.c).es + '» ' + (p.mota === 'sin' ? '=' : '↔') + ' ' + p.b + ' «' + info(p.b, p.c).es + '»' +
    (p.src === 'eeh' ? '   ⟵ ' + p.ev.map(o => o.rel + ': ' + o.w + ' ' + o.n + ' «' + o.def.slice(0, 80) + '»').join(' ‖ ') : p.oharra ? '   ⟵ ' + p.oharra : '')));
  console.log('\n── candidatas fuera');
  Object.keys(KAND).filter(k => !used.has(k)).sort().forEach(k => console.log((KANPOAN[k.split('|')[0]] ? '✗ ' + KANPOAN[k.split('|')[0]] + ' · ' : '  ') + k + ' ⟵ ' + KAND[k].map(o => o.rel + ':' + o.w + ' ' + o.n).join(' ‖ ')));
}
