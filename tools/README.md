# Herramientas

Scripts para preparar contenidos. Ninguno hace falta para que la web funcione.

## `geruzak/` · diccionario de las gafas de Geruzak

`armairua-geruzak-betaurrekoak.js` **se genera**: no se edita a mano.

- `morf.mjs`: los tipos de pieza (raíz, artículo, caso…) y el inventario de morfemas, con su explicación y el bloque de la guía donde se trata.
- `words.mjs`: el diccionario de formas. Los paradigmas se generan (declinación de *etxe* / *lagun*, demostrativos, pronombres…) y el resto va a mano.
- `extra.mjs`: formas que también son palabras castellanas (*su*, *da*, *ni*…), que solo se desglosan dentro de una frase vasca, y la traducción de frases sueltas.

Para añadir o corregir una forma, edita `words.mjs` y ejecuta:

```
npm run gafas          # valida y regenera el fichero
node tools/geruzak/build.mjs --check   # solo comprueba que está al día
```

Si una pieza usa un morfema que no existe, o si las piezas no forman la palabra, no escribe nada y dice qué falla. La prueba `datos/gafas` avisa si alguien ha tocado el fichero generado a mano.

## `pdf/pdf-a-texto.swift` · PDF → texto e imágenes (macOS)

Primer paso para transcribir un material nuevo:

```
swift tools/pdf/pdf-a-texto.swift materiala.pdf salida/ --png
```

Deja `salida/texto.txt` con marcas `===== PDF PAGE n =====` y, con `--png`, una imagen por página. Las imágenes sirven para revisar lo que el texto no recoge bien: tablas, columnas, dibujos y erratas. Opciones: `--desde N --hasta M --escala 2`.

## `hiztegia/berriak.mjs` · palabras que faltan en el Hiztegia

Segundo paso: a partir del texto, las formas vascas que aún no están en el vocabulario del A1, ordenadas por frecuencia.

```
node tools/hiztegia/berriak.mjs salida/texto.txt --min 2
```

Es una criba, no una lista final:
- compara formas escritas, no lemas;
- descarta las derivadas obvias de una palabra conocida (*etxe* → *etxean*); con `--todas` salen también;
- deja pasar el castellano del documento.

La selección, la traducción y el tema se deciden a mano. Así se hizo con Mintzamena: son las palabras con `src:"mz"` de `armairua-a1-data.js`.

## `hiztegia/salbuespenak.mjs` · correcciones de las formas del Hiztegia · Bakarka

El hiztegia de Bakarka (`bakarka-hiztegia.json`) trae unas 31.000 formas generadas por reglas: declinación, tiempos del verbo y grados. Una auditoría del 2026-11-19 las comparó una a una con una declinación de control. Las que estaban mal se corrigen con una lista revisada, `tools/hiztegia/salbuespenak.json`. Cada corrección indica:
- la palabra: `id`, `lema` y `kat`;
- la forma: `gakoa`, por ejemplo `sg.non`, `nora` o `konparatiboa`;
- la mala y la buena: `okerra` y `zuzena`;
- el motivo, la fuente y el estado.

Solo se aplican las de estado `onartua`. Las dudas que no tienen corrección van en `zalantzak`. Las comprobaciones hechas en el nomenclátor de Euskaltzaindia van en `egiaztatuak`.

En `jatorriak` están los 46 lemas que son formas declinadas de otro (*goizean* = *goiz* + *-ean*, NON; *soineko* = *soin* + *-eko*, NONGO; *pozik* = *poz* + *-ik*, -RIK; *gainera* = *gain* + *-era*, NORA; *mesedez* = *mesede* + *-z*, ZEREZ). Se quedan como palabras propias y reciben un campo `jatorria` con su origen, para que el análisis de Buruko neurona explique su lectura y no los cuente como choque. Trece de ellos (*euskaraz*, *oinez*, *negarrez*…) salen de una forma ZEREZ que no está en el Hiztegia y que calcula el motor; llevan la nota «forma que calcula el motor».

```
node tools/hiztegia/salbuespenak.mjs              # comprueba
node tools/hiztegia/salbuespenak.mjs --aplikatu   # aplica las aprobadas a bakarka-hiztegia.json
```

`fitxak/bakarka.mjs` las aplica solo al reimportar, y se para si alguna ya no cuadra. La prueba `datos/hiztegia-formak` comprueba que estén aplicadas y que no vuelvan los patrones corregidos. Después de cambiar el JSON, sube la versión de `sw.js`.

## `iturriak/hiztegia.mjs` · vocabulario de las unidades personales → Hiztegia

Si en `pribatua/` (carpeta local, ignorada por git) hay unidades personales con bloques de vocabulario, este script lleva sus palabras al Hiztegia, un tema por lección («Bakarka 1 · 2. Zer da hau?») y con `src:"bk1"`:

```
node tools/iturriak/hiztegia.mjs             # muestra lo que añadiría
node tools/iturriak/hiztegia.mjs --escribir  # lo añade
```

- Solo pasan **palabras sueltas con su traducción**, y solo se **añade al final**: el progreso de cada palabra se guarda por su posición, así que nunca cambia ni renumera lo que ya está.
- No repite una palabra en su propio tema. Si es igual (euskera y traducción) a otra de otro tema, la app las une en una sola ficha.
- Después: actualiza los totales que se muestran (`npm run test:rapido` dice cuáles no cuadran) y sube la versión de `sw.js`.

## `iturriak/liburua.mjs` · tu libro al lado de las hojas de respuestas

Las hojas de respuestas de *Arian A1* (`armairua-a1-arian-orria.js`) no llevan el texto del libro. Para no depender del libro en papel, este script **enlaza** tu propio PDF y tus audios dentro de `pribatua/arian-a1/` y escribe el índice que usa el visor (`armairua-koadernoa-liburua.js`, que solo se carga en local):

```
node tools/iturriak/liburua.mjs               # dice lo que haría
node tools/iturriak/liburua.mjs --escribir    # lo hace (enlaces simbólicos)
node tools/iturriak/liburua.mjs --escribir --pdf <ruta> --audio <carpeta> [--kopiatu]
```

- Por defecto busca el PDF en `~/Documents/EUS/A1/` y las pistas (`NNN- ….mp3`) en la carpeta de audios de Arian. `--kopiatu` copia en vez de enlazar.
- El índice (`pribatua/arian-a1/index.js`) lleva el **mapa de páginas**: qué página del PDF es cada página impresa. El escaneado no trae todas (faltan las portadas de unidad, la 108–109 y la 205–207), por eso va por tramos; está en `LIBURUAK` dentro del script. Las 205–207 salen de otro PDF tuyo, el de la unidad 10 suelta (`gehigarriak`).
- Con la app abierta en local (`python3 -m http.server` en la raíz y `http://localhost:8000/a1.html`), cada ejercicio de las hojas ofrece «📖 página» (abre tu PDF en un panel al lado; en pantallas estrechas, en otra pestaña) y «▶ pista» para los audios que tengas.
- Nada de esto sale de tu ordenador: `pribatua/` está fuera de git y la web publicada ni lo pide.

### Cómo se prepara una hoja

Con las páginas de la unidad delante (`pdf/pdf-a-texto.swift … --png`), se anota de cada ejercicio su número, su página, su pista y la forma de sus casillas: cuántas, con qué rótulo (a–e, 1–10) y de qué tipo (escribir, elegir una opción, marcar, tabla, verdadero o falso), y qué trae ya resuelto el libro. **No se copian enunciados, diálogos ni lecturas.** Los tipos están descritos en la cabecera de `armairua-koadernoa-iturriak.js`; la prueba `datos/orriak` vigila que ningún rótulo sea una frase. El `id` de cada unidad (`aro-01`…) no se cambia: de él salen las claves de lo que ya has escrito.

### `pribatua/` · lo que no se publica

El texto de libros con derechos (*Bakarka 1*, *Arian A1*…) no va en el repositorio ni en la web. Lo que guardes ahí para tu estudio (apuntes, ejercicios copiados de tu libro) solo existe en tu ordenador: `a1.html` lo lee únicamente cuando se abre en local (`localhost` o `file:`), con el formato descrito en la cabecera de `armairua-koadernoa-iturriak.js`. La prueba `datos/iturriak` vigila que esa carpeta siga ignorada, que el service worker no la precachee y que ninguna página la cargue fuera de local.

## `fitxak/` · fichas A1 de los casos (artifacts de claude.ai)

Las cinco páginas de las fichas de los casos (`kasuen-zuhaitza.html`, `nire-herria.html`, `nor-naiz.html`, `esaldi-eraikitzailea.html` y `kasuak-aurkezpena.html`; en la portada, pestaña «Neurona», salen el mural, el constructor y la presentación) y `gramatika-sakonean.html` (en Tresnak, junto al buscador) **salen de artifacts de claude.ai**. `integrar.mjs` las adapta al sitio sin cambiar su aspecto:

- enlaces entre ellas y al sitio en relativo, sin pestaña nueva;
- cabecera del sitio (manifest, iconos, descripción), «Fichas A1» de la ruta lleva a `index.html#kasuak`;
- aviso ⚠ Claude en el pie;
- `window.ARMAIRUA_HASH_OK` en el mural y el constructor, para que `e2e/enlaces` reconozca las anclas que resuelve su script (`#nor`, `#non-bizi`…);
- la presentación (artifact de tipo Slides) se monta como página estática: cada diapositiva en su lienzo de 1920 × 1080 escalado, y un modo «Presentar» a pantalla completa.

Si se cambia un artifact en claude.ai: descargar sus ficheros a una carpeta (página de cada uno en `src/`, `project/` de la presentación en `deck/`), ejecutar `node tools/fitxak/integrar.mjs <carpeta> .`, subir la versión de `sw.js` y pasar `npm test`. Se pueden editar las páginas a mano, pero la siguiente importación lo pisaría.

**Pestaña «Hiztegia Mingaina»** (segunda del selector de la portada, `index.html#hiztegiak`): `bakarka-hiztegia.html` + `bakarka-hiztegia.json` (artifact MuSaLbS1TWnkcYmhh14X4N), `bakarka-1-sintesia.html` (Ps5ia2R6FHRuG7rDKPcJhY) y `bakarka-3-sintesia.html` (6vNeXq6GBbJVDWehBMmJoZ). Se importan con `bakarka.mjs`: descargar a una carpeta `hiztegia.html` y `hiztegia.json` (página y fichero del hiztegia), `bakarka-1.html` y `bakarka-3.html` (página de cada síntesis), y ejecutar `node tools/fitxak/bakarka.mjs <carpeta> .`. Pone la cabecera del sitio y el aviso ⚠ en el pie, lleva la ruta a la portada y al grupo, cambia los enlaces a artifacts por las páginas del sitio (falla si alguno no está integrado), enlaza las tres entre sí, renombra el JSON y corrige el pie de las síntesis (decía «no copiados»; las frases clave y parte de los ejemplos son citas breves del libro: en Bakarka 1, medido contra la transcripción privada, el 1,3 % del texto del libro). Falla también si cambia el texto que espera sustituir. Después: subir la versión de `sw.js` y pasar `npm test`; la prueba `datos/bakarka` para la reimportación si el hiztegia trae frases o una síntesis pasa de 3 citas por texto.

## `lan-mahaia/integrar.mjs` · la mesa de trabajo (Lan-mahaia)

`lan-mahaia.html` sale de una maqueta (artifact de claude.ai) cuyo generador vive fuera del repositorio, en `docs/informes/lan-mahaia/`: `build.mjs` lee los datos reales (arian-a1, Ostalaritza, Mintzamena, índices de los cuadernos) y los de Aisa escritos a mano desde los PDF (`aisa-data*.mjs`) y crea `katalogoa.json`; los recortes de Aisa se hacen con `recortes/crop.swift` + `spec.json`.

`node tools/lan-mahaia/integrar.mjs docs/informes/lan-mahaia .` lo pasa al sitio:

- la página, con la cabecera del sitio y la pantalla de perfil de Buruko neurona, `config.js` y `armairua-cloud.js` (el progreso, en `euskara-lanmahaia-pisuak` y `euskara-lanmahaia-eginak`, viaja con el perfil);
- sin la pestaña de propuesta («Por dónde empezar») ni los textos de maqueta; «Hoy te toca» empieza sin fallos de ejemplo;
- el catálogo en `lan-mahaia/katalogoa.json`, con los enlaces al propio sitio en relativo, y las imágenes en `lan-mahaia/img/`;
- `testu-librea.js` como `armairua-testu-librea.js`.

- los pesos de los fallos por tema se leen y se guardan con `armairua-pisuak.js` (`euskara-pisuak`), la cuenta compartida con Sarea mintzatzen; la primera vez recoge los que hubiera en `euskara-lanmahaia-pisuak`.

- la barra de pestañas termina en **Udazkena · otoño**, que lleva a `lan-mahaia-udazkena.html`.

Falla si no encuentra un texto que tiene que sustituir o si quedan restos de la maqueta. Después: subir la versión de `sw.js` y pasar `npm test` (la prueba `e2e/lan-mahaia` hace los ejercicios de Aisa con sus soluciones).

**Pestaña Udazkena.** `lan-mahaia-udazkena.html` sale de otro artifact (fichas del euskaltegi de este otoño y Arian A1): `node tools/lan-mahaia/udazkena.mjs docs/informes/lan-mahaia-udazkena/index.html .` le pone la cabecera de Lan-mahaia («Tresnak · Lan-mahaia», vuelta a `index.html#tresnak`) y la misma barra de pestañas que la página principal, con Udazkena marcada; así las dos páginas se ven como un solo sitio. Si se cambia una pestaña en `integrar.mjs`, hay que cambiarla también en `udazkena.mjs` (la prueba `e2e/tresnak` comprueba que las dos barras cuadren).

## `jokoa/eraiki.mjs` · el banco de *Jokoa · orokorra*

`node tools/jokoa/eraiki.mjs` escribe `armairua-jokoa-data.js` (≈1 MB) con todo lo que necesitan los 19 juegos de `jokoa.html` (Ordu Asmatu lee además `tools/jokoa/orduak.json`, y los de sinónimos y antónimos `tools/jokoa/sinonimoak.json`: ver más abajo). Así la página no carga el Hiztegia entero ni pasa el analizador al jugar, y cada pregunta sale al momento. Con `--check` solo cuenta.

- **Frases**: Mintzamena (con el castellano del libro), los diálogos de Ostalaritza y las frases sueltas de los documentos de Hitz-motorra (traducción ⚠ Claude, marcada). Cada frase va analizada por piezas con el motor de armairua (`TESTU_LIBREA`, sin búsqueda de arreglos). Las frases con paréntesis o comillas quedan sin analizar.
- **Palabras**: Hiztegia · Bakarka, Mintzamena y el glosario de Ostalaritza. Las formas declinadas de cada nombre y las de cada verbo y auxiliar vienen de Hitz-motorra y Buruko neurona, comprimidas como sufijos.
- **Bancos especiales**: variantes con error (caso, auxiliar o tiempo cambiados), solo cuando el castellano deja claro que la variante está mal; función de cada pieza; tiempo del verbo sin modales; piezas sobrantes de la misma escena para el puzle.
- **Catálogo de la lista de preparación**: los casos con sus familias (Kasuen zuhaitza), los tiempos, los marcos, las personas, los campos y las fuentes.
- **Lokuzioak** (`jokoa/lokuzioak.mjs`, ⚠ Claude, para revisar): el catálogo sale de los verbos compuestos del Hiztegia (*barre egin*, *zain egon*…) más unos verbos con NORI (*gustatu*, *deitu*…). La tabla de `lokuzioak.mjs` dice qué queda fuera y por qué (`KANPOAN`), qué auxiliares no se ofrecen como error porque darían otra frase correcta (`MARKOAK`) y qué palabras significan lo mismo (`SINONIMOAK`). Trae también las frases de Claude para el auxiliar (`LAG`) y para el caso del complemento (`KAS`). Las frases reales se buscan en las fuentes de arriba. Para *Gurpila* con una fuente, cada lokuzio guarda las fuentes donde sale. Se busca en el texto, porque el analizador junta a veces la lokuzio en una pieza: la pieza y su verbo ligero, con *asko* o *gutxi* en medio como mucho; o, sin verbo ligero, la pieza y un auxiliar de su marco. Cada frase de Claude pasa por el analizador: si una falla, si el auxiliar no es de su marco o si no hay distractores, el generador se para y no escribe nada.
- **Hizkiak** e **Hizki-aukerak**: las palabras y los números (0–1000, `zenbakiak` del Hiztegia) para las dos ruedas. El índice por letra, las tres trampas de cada letra y su explicación (con la frase del banco y las líneas Tiempo, Sintaxis y Léxico) los monta la página al jugar, con los datos que ya trae el banco.
- **Azalpenak** (`jokoa/eeh.mjs` → `jokoa/azalpenak.json`): la definición de cada palabra A1–A2 que sale en las frases, tal cual, de *Egungo Euskararen Hiztegia* (EEH · Ibon Sarasola, UPV/EHU · CC BY 4.0), y una pista fácil escrita por Claude (⚠ Claude). El banco elige aquí la frase de debajo (`jokoa/azalpenak-lib.mjs`). Pasos:
  1. Bajar el volcado del EEH (`http://www.ehu.eus/eeh/EEH.sql.zip`) a `~/.armairua-corpus/eeh/` (fuera del repositorio).
  2. `node tools/jokoa/eeh.mjs falta "" <carpeta>` escribe hojas con las palabras que aún no tienen pista y todas sus acepciones (★ = la que se elige si no se dice otra).
  3. Las pistas van en `tools/jokoa/azalpenak/NN.json`: `["etxe","iz","pista."]`; con otra acepción, `["jan","iz","pista.","jan2",1]`; con la frase obligada (palabras con dos sentidos), un sexto campo, `"Gozoa ala mina"`; fuera, `["gertu","adb","-","por qué"]`.
  4. `node tools/jokoa/eeh.mjs bete ""` comprueba (pista sin la palabra ni su raíz, ≤ 120 caracteres, con punto; acepción existente) y escribe `azalpenak.json`. Luego, `eraiki.mjs`.
  `bete` guarda además, en `gakoak`, las claves de la entrada entera para la pista «🧠 Análisis»: todas las acepciones de cada homógrafo con su etiqueta (*iz*, *du ad*, *izond*, *ipar*…) y sus notas de uso (las que solo son una nota también: *non*, *nora*, *hitz elkartuetan…*), la frecuencia de la nota de cabecera (agerraldiak del corpus del EEH y de ETC) y las formas de la cabecera de los verbos (*eman, ematen du*), con la palabra y su familia entre ⟦ ⟧; se para si alguna queda a la vista. `eraiki.mjs` añade a cada palabra la clasificación y las formas del Hiztegia, la tabla de declinación del banco (o una marca para calcularla con las reglas del curso) y sus escenas y patrones de Buruko neurona.
  `ikusi "" w1,w2` enseña todas las acepciones de unas palabras; `gordin "" w` las filas tal cual; `hautuak` la acepción ★ de cada una (para comparar después de tocar el análisis).
- **Ordu Asmatu** (`jokoa/orduak.mjs` → `jokoa/orduak.json`, en el banco como `J.or`): las frases con horas, cada una con la hora, el caso y la parte del día de cada expresión, y las horas en cifras (*07:30ean*). Las reglas no van en el banco: están en `armairua-orduak.js`, que usan el extractor y la página (formas buenas, trampas y corrección de lo escrito). Salen de Euskaltzaindia («Orduak nola esan», «Zenbakien deklinabideaz»), del IVAP («Ordua», pp. 106–107) y de las fichas del euskaltegi (ORDUAK, ORDUA ariketatxoa, el test ORDUAK DATAK); las partes del día, de Abarrak, Maldrilgo apunteak y los cuadernos de gramática de HABE. Pasos:
  1. `node tools/jokoa/orduak.mjs` lee Mintzamena y Ostalaritza (sus ficheros de datos, con el castellano del libro) y el texto ya extraído de la carpeta EUS (`~/.armairua-corpus`, o `ARMAIRUA_CORPUS`), sin los documentos `kanpo` (libros comerciales). Escribe `orduak.json` y cuenta lo que deja fuera y por qué.
  2. Fuera quedan las frases con una forma mal escrita (la versión con error de los ejercicios), con una pieza de hora que no se reconoce, los ejercicios, listas, títulos y metalenguaje, y las que no son una hora (*ordu batean* = en una hora; *hiruretan* = en tres). Lo que el filtro no ve va a mano en `KANPOAN`, con el motivo.
  3. `node tools/jokoa/orduak.mjs --zerrenda` enseña todas las frases que entran, para leerlas una a una antes de regenerar el banco con `eraiki.mjs`.
- **Hitz bikiak, Alderantziz y Bikoteak** (`jokoa/sinonimoak.mjs` → `jokoa/sinonimoak.json`, en el banco como `J.hb`): los sinónimos y antónimos, solo entre palabras del banco. Lee el volcado del EEH con `jokoa/eeh-lib.mjs` (el mismo analizador que usa `eeh.mjs` para Azalpenak). Pasos:
  1. Candidatas: el EEH une dos palabras del mismo tipo cuando marca el contrario (*txiki 1: … ant handi*), define una por lo contrario (*zail 1: erraza ez dena*), da la otra como definición o en su lista (*bukatu 1: amaitu*; *sarri 1: maiz, asko aldiz, askotan*) o remite a ella (*polit 1: … ik eder*).
  2. Entran solo las de `ONAK`, leídas a mano: el sentido de la acepción tiene que ser el de la traducción del banco (fuera *baso* = «bosque», *molde* = «molde», *gizen* = «grasa»…). Las candidatas fuertes que no entran están en `KANPOAN` con el motivo.
  3. `KLAUDE` (⚠ Claude): opuestos básicos que el EEH no marca (*ireki ↔ itxi*, *erosi ↔ saldu*), con el camino si se deduce del EEH (*pobre = behartsua*; *behartsu ↔ aberats*). La página los marca con ⚠ y solo los saca con la fuente «Denak» o «Hiztegia».
  4. `node tools/jokoa/sinonimoak.mjs --zerrenda` enseña las parejas que entran, con el castellano del banco, y las candidatas que se quedaron fuera. Luego, `eraiki.mjs`: elige la frase del banco de cada palabra y añade las cercanas (las que el EEH relaciona o comparten traducción), que la página nunca pone como trampa.

No se incluyen los bancos escritos a mano del A1 (declinación, completar, ordenar, clasificar, frases del A1). Esos juegos siguen en `a1.html`. Después de regenerar: subir la versión de `sw.js` y pasar `node tests/run.mjs jokoa`.

