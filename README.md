# Euskara Armairua

Recurso web interactivo para aprender **euskara**, organizado **por niveles** (A1, A2, B1… y más adelante B2–C2). Cada nivel es un bloque cerrado, con sus propios materiales; los niveles **no se mezclan**. Son páginas estáticas, autónomas y sin dependencias de servidor: cada una contiene su HTML, CSS y JS en línea.

El sistema visual se llama *«Geruzak»* (estratos): toma como metáfora el carácter aglutinante del euskera —las palabras se construyen por capas, como el flysch de la costa vasca— con una paleta mineral (caliza, mar cantábrico y hierro oxidado, *burdina gorria*). Cada nivel es una capa del flysch.

## Niveles

- **A1** (`a1.html`) — Oinarria. Egutegia (plan de 28 días), Hiztegia (1.457 palabras, con repaso espaciado y un modo «Idatzi» para escribirlas en euskera a partir del castellano), Koadernoa (ejercicios editables con solución), Mintzamena (los *Modelos de conversaciones castellano-euskera* del Gobierno Vasco, transcritos, con voz; PDF en `materialak/mintzamena/`) y Jokoa. El botón **📓 Libreta** reúne todo lo trabajado (plan, gramática desbloqueada, ejercicios con tus respuestas y la solución, vocabulario, conversaciones, juegos y oraciones resueltas) en un documento para guardar como PDF; cada nueva libreta marca lo trabajado desde la anterior.
- **A2** (`a2.html`) — Jatetxean. Koadernoa sobre los temas de *Ostalaritza · Jatetxean* (HABE/Elhuyar): «eduki», futuro, casos y subordinación; y en Materialak, el método transcrito.

**Procedencia.** Cada contenido dice de dónde sale. Lo que ha preparado Claude (el plan, los cuadernos propios, la guía Geruzak, las tablas de gramática, los análisis) lleva la etiqueta «⚠ Claude»; lo transcrito de un documento público lleva su fuente (*Eusko Jaurlaritza*, *HABE · Elhuyar*), y el vocabulario de las lecciones de *Bakarka 1*, la suya. El Hiztegia se puede filtrar por fuente (`armairua-iturriak.js`).

**Libros con derechos.** El texto de libros comerciales (*Bakarka 1*, *Arian A1*…) no forma parte de la web ni del repositorio. Si en tu ordenador guardas transcripciones personales para estudiar, van en `pribatua/` (ignorada por git) y la app solo las lee cuando se abre en local.

**Hojas de respuestas (*erantzun-orriak*).** Para trabajar *Arian A1* desde la app sin copiarlo, el Koadernoa del A1 lleva sus doce unidades como hoja de respuestas (`armairua-a1-arian-orria.js`): de cada ejercicio, el número, la página, la pista de audio y las casillas justas; los enunciados se leen en el libro. Lo que escribes se guarda en tu perfil y entra en la libreta. No hay soluciones, así que no hay «Egiaztatu»: cada ejercicio se marca «Eginda». En tu ordenador puedes tener **tu PDF y tus audios al lado**: `node tools/iturriak/liburua.mjs --escribir` los enlaza en `pribatua/` y, con la app abierta en local, la página de cada ejercicio abre el libro por ahí.
- **B1 · Akademia** (`b1.html`) — curso intensivo guiado, del A2 de la EOI al B1 de HABE. **Irakasle** lleva de la mano por 44 sesiones: repaso de fallos, explicación, tabla de memoria, 12 ejercicios (se pasa con 10) y una pieza de examen. Lleva 32 lecciones de gramática, los tipos de ejercicio de los dos exámenes, 4 simulacros con reloj y baremo, y un plan con las fechas. Todo es contenido propio (⚠ Claude). Datos en `armairua-b1-ikasgaiak.js` y `armairua-b1-azterketa.js`; la app, en `armairua-b1-akademia.js`; el progreso, en `euskara-b1-akademia`. Los audios (`audio/b1/`) son voces sintéticas Piper «antton» y «maider» (corpus de itzune, CC BY 4.0), se regeneran con `tools/b1/audioak.py` y necesitan conexión.
- **B2–C2** — en preparación.

La **portada** (`index.html`) es el selector de nivel. El **perfil y el progreso** se comparten entre páginas (mismo origen en GitHub Pages) y cada material guarda con claves propias por nivel (p. ej. `koadernoa:*` en A1, `koadernoa-a2:*` en A2) para que nunca colisionen.

**Perfiles entre dispositivos.** Cada perfil es *nombre + PIN de 4 cifras*. El progreso se guarda en el navegador y, si `config.js` apunta a un proyecto de Supabase, se sincroniza con la nube: al entrar con el mismo nombre y PIN en otro dispositivo se recupera todo, y los cambios se fusionan clave a clave (gana el más reciente), así que dos dispositivos no se pisan. La base de datos se crea con [`supabase/armairua-perfilak.sql`](supabase/armairua-perfilak.sql) (instrucciones en `config.js`); el PIN se guarda cifrado (bcrypt) y tras 5 intentos fallidos el perfil se bloquea 15 minutos. Para restablecer un PIN olvidado, vacía su `pin_hash` en el *Table Editor* de Supabase: el siguiente PIN con el que se entre pasará a ser el nuevo. Los proyectos gratuitos de Supabase se pausan tras una semana sin actividad; la tarea de GitHub [`supabase-esnatuta`](.github/workflows/supabase-esnatuta.yml) hace una consulta de solo lectura los lunes y jueves para evitarlo, y si el proyecto no responde falla y GitHub avisa por correo.

## Uso

No requiere instalación ni compilación. Basta con abrir el archivo:

```bash
open index.html
```

O servirlo localmente (recomendado, para que el enrutado por hash funcione igual que en producción):

```bash
python3 -m http.server 8000
# luego abre http://localhost:8000
```

## Estructura

```
euskara-armairua/
├── index.html      # Portada · selector de nivel
├── a1.html         # Nivel A1 (egutegia + hiztegia + koadernoa)
├── a2.html         # Nivel A2 (koadernoa · Jatetxean)
├── b1.html         # Akademia A2 → B1 (Irakasle, gramática, ejercicios de examen, simulacros, plan)
├── gramatika.html  # Tresnak · Gramatika bilatu: buscador eu↔es + pestaña Glosarioa
├── glosario.html   # Redirige a gramatika.html#glosarioa (conserva las anclas #g-…)
├── ikasgela.html   # Tresnak · Ikasgela, pestaña Taulak: tablas y patrones de oración
├── geruzak.html    # Tresnak · Ikasgela, pestaña Geruzak: guía de gramática completa (20 bloques) + «gafas de aprendizaje»
├── gramatika-sakonean.html  # El buscador explicado a fondo (⚠ Claude)
├── kasuen-zuhaitza.html     # Neurona · mural de los 17 casos
├── buruko-neurona.html      # Neurona · motor de creación: red asociativa conectada (foco, casos en 3 capas, conexiones a mano), puzzle y análisis (⚠ Claude)
├── sarea-mintzatzen.html    # Neurona · la red que habla: 1 Esaldia, 2 Elkarrizketa, 3 Gidoia (Mintzamena + Sortu)
├── nire-herria.html, nor-naiz.html   # Fichas A1 explicadas (se abren desde el mural)
├── esaldi-eraikitzailea.html         # Neurona · constructor de frases
├── kasuak-aurkezpena.html            # Neurona · diapositivas de los casos
├── eskemak.html (+ armairua-eskemak-motorra.js)  # Neurona · Eskemak: 4 láminas interactivas (declinación, lugar, pregunta → caso, auxiliar)
├── bakarka-hiztegia.html (+ .json)   # Léxico de Bakarka 1 y 3 con sus formas (⚠ Claude)
├── bakarka-1-sintesia.html, bakarka-3-sintesia.html  # Lecciones de Bakarka 1 y 3 resumidas (⚠ Claude)
├── bilduma.html    # Hiztegia Mingaina · Euskara bilduma: todos los materiales en una estantería (integrada desde su artifact)
├── lan-mahaia.html (+ lan-mahaia/)  # Tresnak · mesa de trabajo: catálogo de todos los ejercicios; Aisa, Ostalaritza y Mintzamena se hacen aquí
├── lan-mahaia-udazkena.html  # Tresnak · Lan-mahaia, pestaña Udazkena: fichas de clase de otoño y Arian A1
├── jokoa.html      # Tresnak · Jokoa orokorra: en la cabecera, un dado que rueda 5 s entre los iconos de los juegos y abre el que sale; 19 juegos (tres ruedas de letras, una con definiciones del EEH y la pista «🧠 Análisis»; Ordu Asmatu, para decir la hora; Hitz bikiak, Alderantziz y Bikoteak, de sinónimos y antónimos con parejas del EEH), la lista de preparación del examen y 🏆 Txapeldun, la macro partida que se programa (juegos, dificultad, número de pruebas, tiempo y temas: casos, tipos de palabra, tiempos verbales)
├── .nojekyll       # Evita el procesado de Jekyll en GitHub Pages
└── README.md
```

`gramatika.html` es un buscador transversal (compartido por todos los niveles): conjugaciones de auxiliares y verbos sintéticos con sus tiempos, formas verbales, casos de la declinación, determinantes, morfemas, posposiciones y adverbios, cada uno comparado con el castellano. La búsqueda funciona en euskera y en castellano y es insensible a tildes. Su segunda pestaña, **Glosarioa**, reúne los 28 términos clásicos de la gramática (ergativo, aspecto…) explicados en llano y cómo se dicen en euskera; al buscar uno de ellos en el buscador sale una pista que lleva a su entrada. Era `glosario.html`, que ahora solo redirige aquí y conserva las anclas `#g-…`. Los términos que `armairua-glosario.js` enlaza en Geruzak y en los cuadernos van a esa pestaña.

En Tresnak, **Ikasgela** son dos páginas con la misma cabecera y dos pestañas: **Taulak** (`ikasgela.html`, las tablas) y **Geruzak** (`geruzak.html`). `geruzak.html` es la guía de gramática completa en prosa (20 bloques, A1). Su botón **👓 Ikasteko betaurrekoak** («gafas de aprendizaje») pone la guía en modo interlineado: cada palabra vasca aparece troceada en sus morfemas —raíz, artículo, caso, enlace, aspecto, persona, derivación y partícula, cada tipo con su color— con la traducción al castellano debajo. Al tocar una palabra se abre su ficha, que explica cada pieza y enlaza al bloque donde se trata. Los datos (≈ 850 formas) están en `armairua-geruzak-betaurrekoak.js`; el desglose se preparó con ayuda de IA y conviene contrastarlo con las tablas.

El bloque **«Neurona eta Hiztegia»** de la portada tiene un selector con dos pestañas:

- **Neurona** (`#kasuak`): el mural *Kasuen zuhaitza*, las láminas *Eskemak*, el motor *Buruko neurona*, *Sarea mintzatzen* (la red que habla), el constructor de frases y la presentación. Las fichas *Nire herria* y *Nor naiz?* ya no salen en la portada; se abren desde el mural.
- **Hiztegia Mingaina** (`#hiztegiak`): el vocabulario y las lecciones resumidas de *Bakarka 1* y *3*.

Las páginas de las fichas y del vocabulario y `gramatika-sakonean.html` (en Tresnak) vienen de artifacts de Claude y se importan con `tools/fitxak/integrar.mjs` y `tools/fitxak/bakarka.mjs` (ver [tools/README.md](tools/README.md)): conservan su aspecto propio. De los libros solo llevan palabras sueltas, resúmenes propios y citas breves (lo vigila la prueba `datos/bakarka`).

`sarea-mintzatzen.html` (en Neurona, junto a Buruko neurona) es la red que habla. Usa el motor de Buruko neurona y el analizador de texto libre sin cambiarlos; su lógica sin DOM está en `armairua-sarea-mintzatzen-motorra.js` y la interfaz en `armairua-sarea-mintzatzen.js`. Pestaña **1 · Esaldia**: el verbo en el centro. Eliges escena, tiempo y verbo (los de la escena o cualquiera del Hiztegia con marco); cada hueco del marco deja pasar solo lo que encaja; el auxiliar se calcula al momento y se ve como espejo de sus argumentos, con un hilo a cada uno; un destino animado baja a NORENGANA. El motor genera variantes («Beste bat») y frases nuevas, rompe la frase con errores típicos que el análisis caza («Hautsi») y deja escribir el auxiliar («Zuk osatu»). Sin formas de objeto plural con NORI (*dizkio*), que el Hiztegia no trae. Se guarda en `euskara-sarea-mintzatzen` (viaja con el perfil); la primera vez toma el contexto activo de Buruko neurona. Pestaña **2 · Elkarrizketa**: la frase de la pestaña 1 se vuelve pregunta por el hueco que elijas (la pregunta dice el caso; con «zu → ni» el auxiliar pasa a primera persona y el protagonista desaparece); se responde con fichas (con trampas) o escribiendo, y se corrige el foco antes del verbo, el auxiliar detrás y la respuesta corta. «Elkarrizketa osoa» encadena una conversación entera de la escena: el saludo de Mintzamena (o01), cuatro preguntas que genera el motor (verbos variados, solo con lo que encaja con cada verbo: los objetos de su patrón, los lugares de la escena, el papel de cada persona), las gracias (o08) y «Ez horregatik. Agur!», con el resultado al final. Debajo, preguntas reales de Mintzamena para responder libremente: la palabra interrogativa da el caso que se espera y el analizador revisa la concordancia y el cambio de persona. Pestaña **3 · Gidoia**: las situaciones de Mintzamena como guion (Jatetxean: j01–j10 en el orden del libro; Dendan: o01, d01, o09, d20 y o08, orden ⚠ Claude), con sus frases, las palabras que faltan en el Hiztegia y «Probatu» para escribirlas (también cada opción de las casillas de sustitución; una etapa queda hecha ✓ con tres frases bien, y se guarda); y «Sortu», que pide la forma de una palabra de la escena en tu caso más débil, por capas (la 2 y la 3 se abren al dominar la anterior), con repaso espaciado: lo fallado vuelve a las 3 preguntas y, acertado como repaso, a las 8, y sale. Los fallos suben `euskara-pisuak` (`armairua-pisuak.js`): un peso por caso y por tema de Geruzak, la misma cuenta que usa Lan-mahaia para «Hoy te toca»; los de frase van además a Nire akatsak.

`lan-mahaia.html` (en Tresnak) reúne en un catálogo los 1.158 ejercicios de armairua y arian-a1, con filtros por fuente, nivel, destreza y tema. Los de Aisa (HABE, unidades 1–20, material público), Ostalaritza y Mintzamena se hacen en la propia página con la corrección por piezas de Buruko neurona; los de los libros (Arian, Bakarka, Ikasgaiak) se abren en arian-a1. Sin audio ni vídeo. Cada ejercicio de Aisa dice de dónde sale su clave: la del libro, la respuesta escrita en el libro o deducida (⚠). Datos en `lan-mahaia/katalogoa.json` y recortes del libro en `lan-mahaia/img/`; «Idatzi zeuk» usa `armairua-testu-librea.js`. Lo hecho se guarda en `euskara-lanmahaia-eginak` y los pesos por tema en `euskara-pisuak` (compartidos con Sarea mintzatzen); los dos viajan con el perfil. Se importa con `tools/lan-mahaia/integrar.mjs` (ver [tools/README.md](tools/README.md)). Su quinta pestaña, **Udazkena**, es `lan-mahaia-udazkena.html`: las fichas de clase de este otoño (A1 y B1) y Arian A1, con la misma cabecera y la misma barra de pestañas; se importa con `tools/lan-mahaia/udazkena.mjs`.

Para añadir un nivel nuevo, copia `a2.html` como plantilla, cambia el prefijo de las claves de guardado (p. ej. `koadernoa-b1:*`) y añade su tarjeta en `index.html`.

## Pruebas y herramientas

La web no necesita compilación ni dependencias. Para desarrollar hay pruebas automáticas y algunas herramientas (Node 22 y Chrome; `npm install` una vez):

- `npm test`: todas las pruebas (~8 min): el SQL del banco de perfiles en una base de datos en memoria, la integridad de los datos, y la web entera en Chrome sin ventana (perfiles y sincronización con Supabase emulado, las 7 páginas en escritorio y móvil, las gafas de Geruzak). `npm run test:rapido` hace solo las que no necesitan navegador. Detalles en [tests/README.md](tests/README.md).
- [tools/](tools/README.md): el generador del diccionario de las gafas (`npm run gafas`), un extractor de PDF a texto e imágenes con reconocimiento de texto (macOS), un buscador de palabras que aún no están en el Hiztegia, el que lleva al Hiztegia el vocabulario de las unidades personales y la medición de procedencia (`tools/procedencia`). Son los pasos para incorporar materiales nuevos.

## Créditos

Creado originalmente como un artefacto de Claude y exportado a este repositorio.
