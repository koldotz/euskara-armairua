// ══════════════════════════════════════════════════════════════════════
// Jokoa · Lokuzioak: la tabla que el generador no puede sacar de las fuentes
// ----------------------------------------------------------------------
// ⚠ Claude, PARA REVISAR. Todo lo de este fichero lo ha escrito Claude:
//   · LAG: frases con el auxiliar en blanco (nivel «Laguntzailea»). Solo se
//     usan donde faltan frases reales; las reales salen de las fuentes.
//   · KAS: el caso que pide cada verbo o lokuzio (nivel «Kasua»), con su
//     frase y las formas que se dan como opciones falsas.
//   · MARKOAK: qué auxiliares se ofrecen como opciones falsas en cada grupo.
//     Se evitan los que darían otra frase correcta: «hitz egin diot» (le he
//     hablado) es buena, así que con «egin» nunca sale NOR-NORI-NORK.
// El generador (eraiki.mjs) comprueba cada frase con el analizador de
// armairua: que no tenga errores y que el auxiliar o el caso se lean como
// dice la tabla. Las formas de los nombres salen del motor, no de aquí.
// En la página estas frases llevan la marca «⚠ frase de Claude».
// ══════════════════════════════════════════════════════════════════════

// Lokuzioak y verbos que no entran en «Laguntzailea» (y por qué)
export const KANPOAN = {
  'ahal izan': 'el auxiliar depende del verbo que acompaña (joan ahal naiz / egin ahal dut)',
  'ezin izan': 'el auxiliar depende del verbo que acompaña (ezin naiz joan / ezin dut egin)',
  'atsegin izan': 'admite NOR-NORK y NOR-NORI (atsegin dut / atsegin zait)',
  'gogoko izan': 'admite NOR-NORK y NOR-NORI (gogoko dut / gogoko zait)',
  'begiko izan': 'admite NOR-NORK y NOR-NORI (begiko zaitut / begiko zait)',
  'hobe izan': 'admite NOR y NOR-NORK (hobe da / hobe duzu)',
  'min egin': 'casi siempre lleva NORI (min egiten dit) y el Hiztegia da dos marcos',
  'bultza egin': 'suele llevar NORI (ateari bultza egin diot)',
  'atzamarka egin': 'suele llevar NORI (katuak atzamarka egin dit)',
  'leher egin': 'casi siempre en «leher eginda egon» (estar reventado)',
  // verbos que el Hiztegia marca como NOR-NORI y en batua son NOR-NORI-NORK
  // (el motor genera «itxaron zait»): fuera hasta que se arregle la entrada
  'itxaron': 'el Hiztegia lo marca NOR-NORI; en batua es itxaron diot',
  'itxoin': 'el Hiztegia lo marca NOR-NORI; en batua es itxoin diot',
  'jarraitu': 'el Hiztegia lo marca NOR-NORI; en batua es jarraitu diot',
  'ekin': 'el Hiztegia lo marca NOR-NORI; en batua es ekin diot',
  'eutsi': 'el Hiztegia lo marca NOR-NORI; en batua es eutsi diot',
  'obeditu': 'el Hiztegia lo marca NOR-NORI; en batua es obeditu diot',
  'heldu': 'NOR (llegar) o NOR-NORI-NORK (agarrar): depende del sentido',
  // solo en «Kasua»: con el auxiliar en blanco habría dos respuestas buenas
  'ikusi': 'ikusi naiz (me he visto) también es correcta; sale solo en «Kasua» (laguna ikusi, sin «a»)',
  'begiratu': 'begiratu dut (lo he mirado, lo he comprobado) también es correcta; sale solo en «Kasua»'
};

// Verbos con NORI que entran en el juego aunque no sean lokuzioak: el dativo
// que el castellano no hace sentir (gustar, llamar a, ayudar a…).
// [verbo, marco, castellano]
export const DATIBOA = [
  ['gustatu', 'nori', 'gustar'],
  ['iruditu', 'nori', 'parecer'],
  ['damutu', 'nori', 'arrepentirse'],
  ['deitu', 'dio', 'llamar (a alguien)'],
  ['lagundu', 'dio', 'ayudar (a alguien)'],
  ['erantzun', 'dio', 'contestar (a alguien)'],
  ['galdetu', 'dio', 'preguntar (a alguien)'],
  ['esan', 'dio', 'decir (a alguien)'],
  ['eman', 'dio', 'dar (a alguien)'],
  ['utzi', 'dio', 'dejar (a alguien)'],
  ['eskatu', 'dio', 'pedir (a alguien)'],
  ['begiratu', 'dio', 'mirar (algo o a alguien)'],
  ['ikusi', 'nork', 'ver (a alguien)'],
  ['komeni izan', 'nori', 'convenir'],
  ['falta izan', 'nori', 'faltar']
];

// Auxiliares falsos según el auxiliar bueno. Se toman con la misma persona
// principal y el mismo tiempo: naiz / dut / zait / diot, nago / daukat…
//   nor, nork, nori, dio: los cuatro marcos · eduki: daukat (sintético)
export const MARKOAK = {
  'izan:nor': ['nork', 'dio'],         // bizi naiz → bizi dut, bizi diot («bizi zait» puede ser buena: aitona bizi zait)
  'izan:nork': ['nor', 'nori'],        // maite dut → maite naiz, maite zait
  'izan:nori': ['nor', 'nork'],        // falta zait → falta naiz, falta dut
  'izan:dio': ['nork', 'nor', 'nori'], // (zuri) opa dizut → opa dut, opa naiz, opa zait
  'egin:nork': ['nor', 'nori'],        // barre egin dut → barre egin naiz, barre egin zait (nunca «diot»: lagunari barre egin diot es buena)
  'egon:nor': ['nork', 'nori'],        // zain egon naiz → zain egon dut
  'egon:sint': ['eduki', 'nork'],      // zain nago → zain daukat, zain dut
  'hartu:nork': ['nor', 'nori'],       // parte hartu dut → parte hartu naiz, parte hartu zait
  'nori:nori': ['nor', 'nork'],        // gustatzen zait → gustatzen naiz, gustatzen dut (no «dit»: en algunos dialectos se dice)
  'nori:dio': ['nork', 'nor', 'nori'], // (amari) deitu diot → deitu dut, deitu naiz, deitu zait
  'nori:nork': ['nor', 'nori']
};
// «naiz» solo se ofrece como opción falsa en estas lokuzioak con egon, donde
// seguro que no vale («prest naiz» o «zain izango naiz» sí se dicen)
export const NAIZ_EZ = ['lo egon', 'zutik egon'];

// Gurpila: partes que nunca salen juntas como opciones, porque significan lo mismo
export const SINONIMOAK = [
  ['korrika', 'lasterka'], ['gai', 'gauza'], ['eztanda', 'leher'], ['alde', 'ihes'],
  ['atsegin', 'gogoko', 'begiko', 'maite', 'nahi'], ['hobe', 'komeni'], ['espero', 'zain']
];

// LAG · frases con el auxiliar en blanco: [lokuzio o verbo, frase con ___, auxiliar, castellano]
// El sujeto va explícito (ni, nik, niri…) para que solo valga un auxiliar.
export const LAG = [
  // izan · NOR
  ['bizi izan', 'Ni Bilbon bizi ___.', 'naiz', 'Vivo en Bilbao.'],
  ['bizi izan', 'Gu Gasteizen bizi ___.', 'gara', 'Vivimos en Vitoria-Gasteiz.'],
  ['bizi izan', 'Aitona baserrian bizi ___.', 'zen', 'El abuelo vivía en el caserío.'],
  ['beldur izan', 'Ni txakurren beldur ___.', 'naiz', 'Tengo miedo a los perros.'],
  ['beldur izan', 'Zu ekaitzen beldur ___?', 'zara', '¿Tienes miedo a las tormentas?'],
  ['ari izan', 'Ni lanean ari ___.', 'naiz', 'Estoy trabajando.'],
  ['ari izan', 'Haurrak jolasean ari ___.', 'dira', 'Los niños están jugando.'],
  ['ageri izan', 'Zure izena zerrendan ageri ___.', 'da', 'Tu nombre aparece en la lista.'],
  ['gai izan', 'Ni hori egiteko gai ___.', 'naiz', 'Soy capaz de hacer eso.'],
  ['gauza izan', 'Zu bakarrik joateko gauza ___.', 'zara', 'Eres capaz de ir sin nadie.'],
  ['gose izan', 'Ni oso gose ___.', 'naiz', 'Tengo mucha hambre.'],
  ['egarri izan', 'Gu egarri ___.', 'gara', 'Tenemos sed.'],
  // izan · NOR-NORK
  ['maite izan', 'Nik nire herria maite ___.', 'dut', 'Quiero a mi pueblo.'],
  ['maite izan', 'Guk mendia maite ___.', 'dugu', 'Amamos el monte.'],
  ['gorroto izan', 'Nik ilara luzeak gorroto ___.', 'ditut', 'Odio las colas largas.'],
  ['uste izan', 'Nik bihar euria egingo duela uste ___.', 'dut', 'Creo que mañana lloverá.'],
  ['espero izan', 'Nik zure erantzuna espero ___.', 'dut', 'Espero tu respuesta.'],
  ['nahi izan', 'Nik kafe bat nahi ___.', 'dut', 'Quiero un café.'],
  ['behar izan', 'Nik zure laguntza behar ___.', 'dut', 'Necesito tu ayuda.'],
  ['behar izan', 'Guk diru gehiago behar ___.', 'dugu', 'Necesitamos más dinero.'],
  ['balio izan', 'Liburuak hamar euro balio ___.', 'du', 'El libro vale diez euros.'],
  ['merezi izan', 'Film honek merezi ___.', 'du', 'Esta película merece la pena.'],
  // izan · NOR-NORI y NOR-NORI-NORK
  ['falta izan', 'Niri dirua falta ___.', 'zait', 'Me falta dinero.'],
  ['komeni izan', 'Zuri atseden hartzea komeni ___.', 'zaizu', 'Te conviene descansar.'],
  ['opa izan', 'Nik zuri zorte ona opa ___.', 'dizut', 'Te deseo buena suerte.'],
  // egin · NOR-NORK
  ['hitz egin', 'Nik euskaraz hitz egiten ___.', 'dut', 'Hablo en euskera.'],
  ['hitz egin', 'Guk medikuarekin hitz egin ___.', 'dugu', 'Hemos hablado con el médico.'],
  ['lan egin', 'Nik ospitale batean lan egiten ___.', 'dut', 'Trabajo en un hospital.'],
  ['barre egin', 'Guk asko barre egin ___.', 'dugu', 'Nos hemos reído mucho.'],
  ['negar egin', 'Umeak negar egin ___.', 'du', 'El niño ha llorado.'],
  ['lo egin', 'Nik zortzi ordu lo egiten ___.', 'dut', 'Duermo ocho horas.'],
  ['korrika egin', 'Nik goizero korrika egiten ___.', 'dut', 'Corro todas las mañanas.'],
  ['dantza egin', 'Guk festan dantza egin ___.', 'dugu', 'Hemos bailado en la fiesta.'],
  ['igeri egin', 'Nik itsasoan igeri egin ___.', 'dut', 'He nadado en el mar.'],
  ['salto egin', 'Txakurrak salto egin ___.', 'du', 'El perro ha saltado.'],
  ['alde egin', 'Lapurrak azkar alde egin ___.', 'du', 'El ladrón se ha marchado deprisa.'],
  ['ihes egin', 'Txoriak kaiolatik ihes egin ___.', 'du', 'El pájaro se ha escapado de la jaula.'],
  ['topo egin', 'Nik kalean Mikelekin topo egin ___.', 'dut', 'Me he encontrado con Mikel en la calle.'],
  ['huts egin', 'Nik bi galderatan huts egin ___.', 'dut', 'He fallado en dos preguntas.'],
  ['borroka egin', 'Haiek askatasunaren alde borroka egin ___.', 'dute', 'Han luchado por la libertad.'],
  ['estropezu egin', 'Nik eskaileretan estropezu egin ___.', 'dut', 'He tropezado en las escaleras.'],
  ['eztanda egin', 'Globoak eztanda egin ___.', 'du', 'El globo ha explotado.'],
  ['lasterka egin', 'Haurrek lasterka egin ___.', 'dute', 'Los niños han corrido.'],
  ['hozka egin', 'Txakurrak hozka egin ___.', 'du', 'El perro ha mordido.'],
  ['entzungor egin', 'Haiek entzungor egin ___.', 'dute', 'Han hecho oídos sordos.'],
  // egon (sintético: nago, dago…)
  ['zain egon', 'Ni zure zain ___.', 'nago', 'Te estoy esperando.'],
  ['zain egon', 'Gu autobusaren zain ___.', 'gaude', 'Estamos esperando el autobús.'],
  ['lo egon', 'Haurra lo ___.', 'dago', 'El niño está dormido.'],
  ['lo egon', 'Haurra lo ___.', 'zegoen', 'El niño estaba dormido.'],
  ['prest egon', 'Ni prest ___.', 'nago', 'Estoy listo.'],
  ['zutik egon', 'Ni zutik ___.', 'nago', 'Estoy de pie.'],
  ['adi egon', 'Ikasleak adi ___.', 'daude', 'Los alumnos están atentos.'],
  ['zintzilik egon', 'Argazkia hormatik zintzilik ___.', 'dago', 'La foto está colgada de la pared.'],
  ['sasoian egon', 'Aitona sasoian ___.', 'dago', 'El abuelo está en forma.'],
  ['txoratuta egon', 'Ni txoratuta ___.', 'nago', 'Estoy encantado.'],
  // hartu · NOR-NORK
  ['parte hartu', 'Nik lasterketan parte hartu ___.', 'dut', 'He participado en la carrera.'],
  ['parte hartu', 'Guk bileran parte hartuko ___.', 'dugu', 'Participaremos en la reunión.'],
  ['arnasa hartu', 'Nik arnasa sakon hartu ___.', 'dut', 'He respirado hondo.'],
  // dativo: NOR-NORI
  ['gustatu', 'Niri kafea gustatzen ___.', 'zait', 'Me gusta el café.'],
  ['gustatu', 'Amari mendia gustatzen ___.', 'zaio', 'A mi madre le gusta el monte.'],
  ['gustatu', 'Zuri filma gustatu ___?', 'zaizu', '¿Te ha gustado la película?'],
  ['iruditu', 'Niri ideia ona iruditzen ___.', 'zait', 'Me parece una buena idea.'],
  ['damutu', 'Niri asko damutu ___.', 'zait', 'Me he arrepentido mucho.'],
  // dativo: NOR-NORI-NORK
  ['deitu', 'Nik amari deitu ___.', 'diot', 'He llamado a mi madre.'],
  ['deitu', 'Atzo nik aitari deitu ___.', 'nion', 'Ayer llamé a mi padre.'],
  ['lagundu', 'Nik lagunari lagundu ___.', 'diot', 'He ayudado a mi amigo.'],
  ['erantzun', 'Nik irakasleari erantzun ___.', 'diot', 'Le he contestado al profesor.'],
  ['galdetu', 'Nik zerbitzariari galdetu ___.', 'diot', 'Le he preguntado al camarero.'],
  ['esan', 'Nik amari egia esan ___.', 'diot', 'Le he dicho la verdad a mi madre.'],
  ['eman', 'Nik zuri opari bat eman ___.', 'dizut', 'Te he dado un regalo.'],
  ['utzi', 'Nik ikaskideari liburua utzi ___.', 'diot', 'Le he dejado el libro a mi compañero.'],
  ['eskatu', 'Nik zerbitzariari kafe bat eskatu ___.', 'diot', 'Le he pedido un café al camarero.']
];

// KAS · el caso que pide el verbo: [verbo o lokuzio, casilla buena, nombre, frase con ___, castellano, [casillas falsas], nota]
// Las casillas son las de las tablas de formas (sg.nori, pl.noren, mg.zerez, non…).
// Las falsas se eligen para que no den otra frase correcta con el mismo sentido.
export const KAS = [
  // NORI donde el castellano dice «a»
  ['deitu', 'sg.nori', 'ama', '___ deitu diot.', 'He llamado a mi madre.', ['sg.nor', 'sg.nork', 'sg.noren'], 'deitu pide NORI: norbaiti deitu (y el auxiliar, diot).'],
  ['lagundu', 'sg.nori', 'lagun', 'Atzo ___ lagundu nion.', 'Ayer ayudé a mi amigo.', ['sg.nor', 'sg.nork', 'sg.noren'], 'lagundu (ayudar) pide NORI: norbaiti lagundu.'],
  ['begiratu', 'sg.nori', 'argazki', '___ begiratu diot.', 'He mirado la foto.', ['sg.nor', 'sg.nork', 'sg.noren'], 'begiratu pide NORI: zerbaiti begiratu.'],
  ['erantzun', 'sg.nori', 'irakasle', '___ erantzun diot.', 'Le he contestado al profesor.', ['sg.nor', 'sg.nork', 'sg.noren'], 'erantzun pide NORI: norbaiti erantzun.'],
  ['galdetu', 'sg.nori', 'zerbitzari', '___ galdetu diot.', 'Le he preguntado al camarero.', ['sg.nor', 'sg.nork', 'sg.noren'], 'galdetu pide NORI para la persona a la que preguntas.'],
  ['eskatu', 'sg.nori', 'bezero', '___ barkamena eskatu diot.', 'Le he pedido perdón al cliente.', ['sg.nor', 'sg.nork'], 'eskatu: lo que pides es NOR (barkamena); a quién, NORI.'],
  ['eman', 'sg.nori', 'ume', '___ opari bat eman diot.', 'Le he dado un regalo al niño.', ['sg.nor', 'sg.nork'], 'eman: lo que das es NOR; a quién, NORI.'],
  ['esan', 'sg.nori', 'anaia', '___ egia esan diot.', 'Le he dicho la verdad a mi hermano.', ['sg.nor', 'sg.nork'], 'esan: lo que dices es NOR; a quién, NORI.'],
  ['utzi', 'sg.nori', 'ikaskide', '___ liburua utzi diot.', 'Le he dejado el libro a mi compañero.', ['sg.nor', 'sg.nork'], 'utzi: lo que dejas es NOR; a quién, NORI.'],
  ['gustatu', 'sg.nori', 'aita', '___ kafea gustatzen zaio.', 'A mi padre le gusta el café.', ['sg.nor', 'sg.nork'], 'gustatu: a quien le gusta va en NORI y lo que gusta en NOR.'],
  ['iruditu', 'sg.nori', 'amona', '___ ideia ona iruditzen zaio.', 'A la abuela le parece una buena idea.', ['sg.nor', 'sg.nork'], 'iruditu: a quien le parece va en NORI.'],
  ['komeni izan', 'pl.nori', 'ikasle', '___ gehiago ikastea komeni zaie.', 'A los alumnos les conviene estudiar más.', ['pl.nor', 'pl.nork'], 'komeni izan: a quien le conviene va en NORI.'],
  ['falta izan', 'sg.nori', 'bizilagun', '___ dirua falta zaio.', 'Al vecino le falta dinero.', ['sg.nor', 'sg.nork'], 'falta izan: a quien le falta va en NORI.'],
  // NOR donde el castellano dice «a»
  ['maite izan', 'sg.nor', 'ama', 'Nik ___ maite dut.', 'Quiero a mi madre.', ['sg.nori', 'sg.nork', 'sg.norekin'], 'En euskera no hay «a» delante de la persona querida: ama maite dut (NOR).'],
  ['ikusi', 'sg.nor', 'lagun', 'Atzo ___ ikusi nuen.', 'Ayer vi a mi amigo.', ['sg.nori', 'sg.nork', 'sg.noren'], 'ikusi: lo que ves, también una persona, va en NOR (laguna ikusi).'],
  // NOREN
  ['zain egon', 'sg.noren', 'lagun', '___ zain nago.', 'Estoy esperando a mi amigo.', ['sg.nori', 'sg.nor', 'sg.nork'], 'zain egon pide NOREN: norbaiten zain egon.'],
  ['zain egon', 'sg.noren', 'autobus', '___ zain gaude.', 'Estamos esperando el autobús.', ['sg.nori', 'sg.nor', 'sg.nork'], 'zain egon pide NOREN: autobusaren zain.'],
  ['beldur izan', 'sg.noren', 'txakur', '___ beldur naiz.', 'Le tengo miedo al perro.', ['sg.nori', 'sg.nor', 'sg.nork'], 'beldur izan pide NOREN: zerbaiten beldur izan.'],
  ['beldur izan', 'pl.noren', 'ekaitz', '___ beldur da.', 'Tiene miedo a las tormentas.', ['pl.nori', 'pl.nor', 'pl.nork'], 'beldur izan pide NOREN, también en plural: ekaitzen beldur.'],
  // NOREKIN
  ['topo egin', 'sg.norekin', 'irakasle', 'Kalean ___ topo egin dut.', 'Me he encontrado con el profesor en la calle.', ['sg.nori', 'sg.nor', 'sg.noren'], 'topo egin pide NOREKIN: norbaitekin topo egin.'],
  ['hitz egin', 'sg.norekin', 'mediku', '___ hitz egin dut.', 'He hablado con el médico.', ['sg.nori', 'sg.nor', 'sg.noren'], 'hitz egin: con quién, NOREKIN (a quién, NORI con diot).'],
  ['bizi izan', 'pl.norekin', 'guraso', '___ bizi naiz.', 'Vivo con mis padres.', ['pl.nori', 'pl.nor', 'pl.noren'], 'bizi izan: con quién, NOREKIN.'],
  // ZEREZ
  ['hitz egin', 'mg.zerez', 'euskara', 'Beti ___ hitz egiten dut.', 'Siempre hablo en euskera.', ['sg.nor', 'sg.non', 'sg.norekin'], 'hitz egin: en qué idioma, -z (euskaraz, gaztelaniaz).'],
  // NON, NORA, NONDIK
  ['bizi izan', 'non', 'Bilbo', '___ bizi naiz.', 'Vivo en Bilbao.', ['nora', 'nondik', 'nongo'], 'bizi izan: dónde, NON (Bilbon).'],
  ['parte hartu', 'sg.non', 'lasterketa', '___ parte hartu dut.', 'He participado en la carrera.', ['sg.nora', 'sg.nor', 'sg.nori'], 'parte hartu pide NON: zerbaitetan parte hartu.'],
  ['ari izan', 'sg.non', 'lan', '___ ari naiz.', 'Estoy trabajando.', ['sg.nor', 'sg.nora', 'sg.norekin'], 'ari izan: la actividad va en NON (lanean, jolasean).'],
  ['alde egin', 'sg.nondik', 'bulego', 'Gaur goiz ___ alde egin dut.', 'Hoy me he ido pronto de la oficina.', ['sg.non', 'sg.nor', 'sg.nori'], 'alde egin: de dónde te vas, NONDIK.'],
  ['ihes egin', 'sg.nondik', 'kaiola', 'Txoriak ___ ihes egin du.', 'El pájaro se ha escapado de la jaula.', ['sg.non', 'sg.nor', 'sg.nori'], 'ihes egin: de dónde escapas, NONDIK.'],
  ['salto egin', 'sg.nora', 'igerileku', '___ salto egin dut.', 'He saltado a la piscina.', ['sg.non', 'sg.nor', 'sg.nori'], 'salto egin: adónde saltas, NORA.']
];
