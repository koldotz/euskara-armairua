// ══════════════════════════════════════════════════════════════════════
// Gramatika · Aditzak eta kasuak: qué caso pide cada verbo (régimen)
// ----------------------------------------------------------------------
// ⚠ Claude, PARA REVISAR. Todo lo de este fichero lo ha escrito Claude el
// 2026-12-28 para la pestaña «Aditzak · kasuak» de gramatika.html. Se suma a
// la tabla KAS de tools/jokoa/lokuzioak.mjs (también ⚠ Claude), que no se
// repite aquí: el generador (aditz-kasuak.mjs) las lee las dos.
//
// El generador comprueba cada frase con el analizador de armairua: que el
// verbo esté en el Hiztegia, que la palabra del hueco salga de las tablas de
// formas (Hiztegia y motor de Buruko neurona, no de aquí), que la frase no
// tenga errores y que el analizador lea esa palabra en el caso que dice la
// tabla. El auxiliar de la frase tiene que ser de un marco del verbo.
//
// Formato: [verbo, casilla, palabra, frase con ___, castellano, nota]
//   casilla  sg.<caso> · pl.<caso> · mg.<caso>  → nombre del Hiztegia (iz)
//            <caso>                              → lugar del Hiztegia (lek)
//            pr.<caso>                           → pronombre personal (ni, zu…)
//            er.<caso>                           → demostrativo (hau, hori…)
//   caso     los de Kasuen zuhaitza: nor nork nori noren norekin norentzat
//            zerez non nongo nondik nora norako norengana…
// El analizador aún no lee -taz en los demostrativos (horretaz) ni el -z
// determinado (lagunaz): con er.zerez, sg.zerez y pl.zerez no se le pide el caso.
// ══════════════════════════════════════════════════════════════════════

export const ERREGIMENAK = [
  // ── movimiento: adónde (NORA), de dónde (NONDIK), hacia quién (NORENGANA)
  ['joan', 'sg.nora', 'mendi', 'Igandean ___ joan gara.', 'El domingo hemos ido al monte.', 'Adónde: NORA (-ra). Es la «a» de movimiento del castellano.'],
  ['joan', 'sg.norengana', 'mediku', 'Bihar ___ joango naiz.', 'Mañana iré al médico.', 'Si el destino es una persona, NORENGANA (-arengana), no NORA: *medikura no.'],
  ['joan', 'mg.zerez', 'tren', '___ joango gara Bilbora.', 'Iremos a Bilbao en tren.', 'El medio de transporte va con -z (trenez, autoz, oinez): no «en» (NON).'],
  ['etorri', 'sg.nondik', 'lan', '___ etorri naiz.', 'He venido del trabajo.', 'De dónde: NONDIK (-tik). «Del trabajo» no es posesión: no se usa NOREN.'],
  ['etorri', 'sg.nora', 'etxe', 'Gaur ___ etorriko zara?', '¿Vendrás hoy a casa?', 'Adónde: NORA (-ra).'],
  ['iritsi', 'nora', 'Bilbo', 'Trena ___ iritsi da.', 'El tren ha llegado a Bilbao.', 'Llegar a: NORA (-ra), con nombres de lugar sin artículo (Bilbora).'],
  ['heldu', 'sg.nora', 'geltoki', 'Autobusa ___ heldu da.', 'El autobús ha llegado a la estación.', 'En el sentido de «llegar», NOR + NORA. En el de «agarrar» pide NORI (ver la nota del verbo).'],
  ['irten', 'sg.nondik', 'etxe', 'Goizean ___ irten naiz.', 'Por la mañana he salido de casa.', 'Salir de: NONDIK (-tik).'],
  ['atera', 'sg.nondik', 'poltsa', 'Giltzak ___ atera ditut.', 'He sacado las llaves del bolso.', 'Sacar de: NONDIK. Con objeto (giltzak) el auxiliar es NOR-NORK (ditut).'],
  ['sartu', 'sg.nora', 'gela', 'Umeak ___ sartu dira.', 'Los niños han entrado en la clase.', 'Entrar EN se dice con NORA (-ra), no con NON: gelara sartu.'],
  ['igo', 'sg.nora', 'mendi', '___ igo gara.', 'Hemos subido al monte.', 'Subir a: NORA (-ra).'],
  ['jaitsi', 'sg.nondik', 'autobus', '___ jaitsi naiz.', 'Me he bajado del autobús.', 'Bajar de: NONDIK (-tik).'],
  ['itzuli', 'sg.nora', 'etxe', 'Gauean ___ itzuli naiz.', 'Por la noche he vuelto a casa.', 'Volver a: NORA. Con el sentido de «traducir» es NOR-NORK (ver abajo).'],
  ['itzuli', 'sg.nora', 'euskara', 'Liburua ___ itzuli dut.', 'He traducido el libro al euskera.', 'Traducir a una lengua: NORA (euskarara, gaztelaniara) y auxiliar NOR-NORK.'],
  ['erori', 'sg.nondik', 'zuhaitz', 'Umea ___ erori da.', 'El niño se ha caído del árbol.', 'Caerse de: NONDIK (-tik).'],
  ['desagertu', 'sg.nondik', 'poltsa', 'Giltzak ___ desagertu dira.', 'Las llaves han desaparecido del bolso.', 'Desaparecer de: NONDIK.'],
  ['edan', 'sg.nondik', 'botila', 'Ura ___ edan dut.', 'He bebido agua de la botella.', 'Beber de (un recipiente): NONDIK (-tik).'],
  ['gonbidatu', 'sg.nora', 'afari', 'Lagunak ___ gonbidatu nau.', 'Mi amigo me ha invitado a la cena.', 'Invitar a algo: NORA (-ra). La persona invitada va en NOR (nau = a mí).'],

  // ── lugar: dónde (NON)
  ['egon', 'sg.non', 'etxe', 'Ama ___ dago.', 'Mamá está en casa.', 'Dónde se está: NON (-an). Es sintético: dago, sin participio.'],
  ['geratu', 'sg.non', 'etxe', 'Gaur ___ geratuko naiz.', 'Hoy me quedaré en casa.', 'Quedarse en: NON (-an).'],
  ['geratu', 'pl.norekin', 'lagun', '___ geratu naiz.', 'He quedado con mis amigos.', 'Quedar con alguien: NOREKIN (-ekin).'],
  ['jaio', 'non', 'Bilbo', '___ jaio nintzen.', 'Nací en Bilbao.', 'Nacer en: NON (Bilbon).'],
  ['hazi', 'sg.non', 'baserri', 'Ni ___ hazi nintzen.', 'Yo me crié en el caserío.', 'Criarse en: NON (-an).'],
  ['lan egin', 'sg.non', 'ospitale', 'Amak ___ lan egiten du.', 'Mi madre trabaja en el hospital.', 'Dónde se trabaja: NON. Ojo: el sujeto lleva -k (amak), porque lan egin va con NOR-NORK.'],
  ['eseri', 'sg.non', 'aulki', '___ eseri naiz.', 'Me he sentado en la silla.', 'Sentarse en: NON (-an).'],
  ['jarri', 'sg.non', 'mahai', 'Liburua ___ jarri dut.', 'He puesto el libro en la mesa.', 'Poner en un sitio: NON (-an). Lo que se pone es NOR.'],
  ['hasi', 'sg.non', 'eskola', 'Umea iaz ___ hasi zen.', 'El niño empezó en la escuela el año pasado.', 'Empezar en un sitio: NON. Empezar a hacer algo: -t(z)en hasi (ikasten hasi naiz).'],

  // ── compañía e instrumento: con quién, con qué (NOREKIN)
  ['ezkondu', 'sg.norekin', 'mediku', 'Nire ahizpa ___ ezkondu da.', 'Mi hermana se ha casado con el médico.', 'Casarse con: NOREKIN (-ekin).'],
  ['mintzatu', 'sg.norekin', 'irakasle', '___ mintzatu naiz.', 'He hablado con el profesor.', 'Hablar con: NOREKIN. Es NOR (naiz), a diferencia de hitz egin (dut).'],
  ['haserretu', 'sg.norekin', 'anaia', '___ haserretu naiz.', 'Me he enfadado con mi hermano.', 'Enfadarse con: NOREKIN.'],
  ['txateatu', 'pl.norekin', 'lagun', '___ txateatzen dut askotan.', 'Chateo a menudo con mis amigos.', 'Con quién: NOREKIN.'],
  ['dantza egin', 'sg.norekin', 'lagun', 'Festan ___ dantza egin dut.', 'En la fiesta he bailado con mi amigo.', 'Con quién: NOREKIN.'],
  ['ohitu', 'sg.norekin', 'bero', '___ ohitu naiz.', 'Me he acostumbrado al calor.', 'Acostumbrarse A algo: aquí con -ekin (EEH: «-ekin atzizkiarekin»). Con un verbo: -tzen (goiz jaikitzen ohitu naiz).'],
  ['gozatu', 'sg.norekin', 'kontzertu', 'Asko gozatu dut ___.', 'He disfrutado mucho del concierto.', 'Disfrutar DE algo: -ekin o -z (el EEH da los dos), no NOREN.'],
  ['ordaindu', 'sg.norekin', 'txartel', '___ ordaindu dut.', 'He pagado con tarjeta.', 'El instrumento, con -ekin.'],
  ['moztu', 'sg.norekin', 'labana', 'Ogia ___ moztu dut.', 'He cortado el pan con el cuchillo.', 'El instrumento, con -ekin.'],

  // ── destinatario: para quién (NORENTZAT)
  ['erosi', 'sg.norentzat', 'ama', '___ opari bat erosi dut.', 'He comprado un regalo para mi madre.', 'Para quién: NORENTZAT (-arentzat). Si se lo das, NORI y diot: amari erosi diot.'],
  ['prestatu', 'pl.norentzat', 'ume', '___ afaria prestatu dut.', 'He preparado la cena para los niños.', 'Para quién: NORENTZAT (-entzat en plural).'],

  // ── tema, materia y medio: de qué, en qué (-z · ZEREZ)
  ['pentsatu', 'pr.zerez', 'zu', 'Askotan ___ pentsatzen dut.', 'Pienso en ti a menudo.', 'Pensar EN alguien o algo: -z (zutaz), no NON. Pensar algo concreto: NOR (zer pentsatzen duzu?).'],
  ['oroitu', 'pr.zerez', 'zu', 'Askotan ___ oroitzen naiz.', 'Me acuerdo de ti a menudo.', 'Acordarse de: -z (EEH: «osagaia -z atzizkiarekin») y auxiliar NOR (naiz). Con gogoratu es NOR-NORK: zu gogoratzen zaitut.'],
  ['maitemindu', 'pr.zerez', 'zu', '___ maitemindu naiz.', 'Me he enamorado de ti.', 'Enamorarse de: -z (zutaz).'],
  ['arduratu', 'pr.zerez', 'gu', 'Amona ___ arduratzen da.', 'La abuela se ocupa de nosotros.', 'Ocuparse de, encargarse de: -z.'],
  ['konturatu', 'er.zerez', 'hori', 'Orain konturatu naiz ___.', 'Ahora me he dado cuenta de eso.', 'Darse cuenta de: -z (horretaz, de eso).'],
  ['ohartu', 'er.zerez', 'hori', 'Ez naiz ___ ohartu.', 'No me he dado cuenta de eso.', 'Darse cuenta de: -z (EEH: «osagaia -z atzikiaz»).'],
  ['aspertu', 'mg.zerez', 'telebista', '___ aspertu naiz.', 'Me he aburrido de la televisión.', 'Aburrirse de: -z.'],
  ['nazkatu', 'mg.zerez', 'zarata', '___ nazkatu naiz.', 'Me he hartado del ruido.', 'Hartarse de: -z.'],
  ['baliatu', 'mg.zerez', 'aukera', '___ baliatu naiz.', 'He aprovechado la ocasión.', 'Servirse de, aprovechar: -z (EEH: «osagarriak -z atzizkia hartzen duela»).'],
  ['bete', 'mg.zerez', 'ur', 'Botila ___ bete dut.', 'He llenado la botella de agua.', 'Llenar DE: -z (urez). La botella es NOR.'],
  ['aldatu', 'mg.zerez', 'etxe', 'Iaz ___ aldatu nintzen.', 'El año pasado me cambié de casa.', 'Cambiar de: -z sin artículo (etxez, lanez). EEH: «-z atzizkiaren eskuinean».'],
  ['hitz egin', 'mg.zerez', 'politika', 'Afarian ___ hitz egin dugu.', 'En la cena hemos hablado de política.', 'De qué se habla: -z (politikaz) o -ri buruz (politikari buruz).'],

  // ── a quién: NORI (y el auxiliar pasa a NOR-NORI-NORK)
  ['itxaron', 'sg.nori', 'lagun', 'Geltokian ___ itxaron diot.', 'He esperado a mi amigo en la estación.', 'Esperar a alguien: NORI y auxiliar diot. También norbaiten zain egon (NOREN).'],
  ['jarraitu', 'sg.nori', 'irakasle', 'Ikasleek ___ jarraitu diote.', 'Los alumnos han seguido al profesor.', 'Seguir a: NORI (irakasleari), no NOR.'],
  ['obeditu', 'pl.nori', 'guraso', 'Umeek ___ obeditzen diete.', 'Los niños obedecen a sus padres.', 'Obedecer a: NORI (gurasoei).'],
  ['ekin', 'sg.nori', 'lan', 'Gaur goizean ___ ekin diot.', 'Esta mañana me he puesto con el trabajo.', 'Emprender, ponerse con: NORI (lanari).'],
  ['barkatu', 'sg.nori', 'anaia', '___ barkatu diot.', 'He perdonado a mi hermano.', 'Perdonar a alguien: NORI y diot (lo perdonado es NOR).'],
  ['barre egin', 'sg.nori', 'lagun', '___ barre egin diogu.', 'Nos hemos reído de nuestro amigo.', 'Reírse DE alguien: NORI. Sin NORI, barre egin dugu (nos hemos reído).'],
  ['kendu', 'sg.nori', 'ume', '___ jostailua kendu diot.', 'Le he quitado el juguete al niño.', 'Quitar algo a alguien: NORI.'],
  ['min egin', 'sg.nori', 'lagun', '___ min egin diot.', 'Le he hecho daño a mi amigo.', 'Hacer daño a: NORI. «Me duele»: min egiten dit (NORI = a mí).'],
  ['gertatu', 'sg.nori', 'lagun', 'Zer gertatu zaio ___?', '¿Qué le ha pasado a tu amigo?', 'A quién le pasa algo: NORI y auxiliar NOR-NORI (zaio).'],
  ['bidali', 'sg.nori', 'ama', '___ mezu bat bidali diot.', 'Le he enviado un mensaje a mi madre.', 'A quién: NORI; lo enviado, NOR.'],
  ['erakutsi', 'sg.nori', 'lagun', 'Gaur ___ etxea erakutsi diot.', 'Hoy le he enseñado la casa a mi amigo.', 'A quién: NORI.'],
  ['irakatsi', 'pl.nori', 'ume', 'Amonak ___ euskara irakatsi die.', 'La abuela les ha enseñado euskera a los niños.', 'A quién: NORI (umeei) y auxiliar die (a ellos).'],
  ['gomendatu', 'sg.nori', 'ikasle', '___ liburu hau gomendatu diot.', 'Le he recomendado este libro al alumno.', 'A quién: NORI.'],
  ['idatzi', 'sg.nori', 'amona', '___ gutun bat idatzi diot.', 'Le he escrito una carta a la abuela.', 'A quién se escribe: NORI y diot. Sin destinatario: idatzi dut.'],

  // ── la persona en NOR: el castellano pone «a», el euskera no
  ['agurtu', 'sg.nor', 'bizilagun', '___ agurtu dut.', 'He saludado al vecino.', 'Saludar A alguien: NOR (bizilaguna), sin «a». No *bizilagunari.'],
  ['ezagutu', 'sg.nor', 'irakasle', 'Atzo ___ ezagutu nuen.', 'Ayer conocí al profesor.', 'Conocer A alguien: NOR, sin «a».'],
  ['zaindu', 'pl.nor', 'ume', 'Amonak ___ zaintzen ditu.', 'La abuela cuida a los niños.', 'Cuidar A alguien: NOR (umeak) y el auxiliar en plural (ditu).'],
  ['jo', 'sg.nor', 'ate', 'Norbaitek ___ jo du.', 'Alguien ha llamado a la puerta.', 'Llamar A la puerta: atea jo (NOR). Llamar a una persona es deitu (NORI).'],
  ['gogoratu', 'sg.nor', 'helbide', 'Ez dut ___ gogoratzen.', 'No recuerdo la dirección.', 'Recordar algo: NOR y auxiliar NOR-NORK. Acordarse de alguien con -z va con oroitu.'],
  ['ahaztu', 'sg.nor', 'giltza', '___ ahaztu dut.', 'He olvidado la llave.', 'Olvidar algo: NOR (dut). También con NOR-NORI: giltza ahaztu zait (se me ha olvidado).']
];

// Verbos que el Hiztegia marca como NOR-NORI y que en batua van con NOR-NORI-NORK (itxaron diot, no *itxaron zait).
// La pestaña enseña el marco de batua y avisa de la diferencia. Lo confirma el EEH (dio ad.) salvo itxoin y eutsi,
// que el EEH no trae como entrada propia (itxoin sale como «orobat» de itxaron).
export const BATUA = {
  itxaron: 'dio', itxoin: 'dio', jarraitu: 'dio', ekin: 'dio', eutsi: 'dio', obeditu: 'dio'
};

// Notas sueltas por verbo (⚠ Claude): lo que no cabe en una casilla
export const OHARRAK = {
  heldu: 'Dos verbos en uno: «llegar» (NOR: heldu naiz) y «agarrar» (NORI, heldu diot: eskuari heldu diot).',
  itxaron: 'El Hiztegia lo marca NOR-NORI; en batua es NOR-NORI-NORK (itxaron diot), como dice el EEH (dio ad.).',
  itxoin: 'Variante de itxaron. El Hiztegia lo marca NOR-NORI; en batua es itxoin diot.',
  jarraitu: 'El Hiztegia lo marca NOR-NORI; en batua es jarraitu diot (EEH: dio ad.).',
  ekin: 'El Hiztegia lo marca NOR-NORI; en batua es ekin diot (EEH: dio ad.).',
  eutsi: 'El Hiztegia lo marca NOR-NORI; en batua es eutsi diot (sujetar algo: NORI, sokari eutsi diot).',
  obeditu: 'El Hiztegia lo marca NOR-NORI; en batua es obeditu diot (EEH: dio-du ad.).',
  ikusi: 'Ver A alguien: NOR, sin «a» (laguna ikusi dut).',
  'maite izan': 'Querer A alguien: NOR, sin «a» (ama maite dut).',
  ahaztu: 'Dos maneras: giltza ahaztu dut (NOR-NORK) o giltza ahaztu zait (NOR-NORI, «se me ha olvidado»).',
  gogoratu: 'Con NOR-NORK (gogoratzen dut) o NOR-NORI (gogoratzen zait). Para «acordarse de» con -z, oroitu.',
  'hitz egin': 'Con quién: NOREKIN. A quién (dirigirse a alguien): NORI y diot. En qué lengua o de qué: -z.',
  hasi: 'Dos marcos: hasi naiz (empezar, NOR) y hasi dut (empezar algo, NOR-NORK).'
};
