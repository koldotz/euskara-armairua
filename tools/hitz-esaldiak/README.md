# Frases de los documentos para Hitz-motorra

`bilatu.mjs` busca, en los documentos de `~/Documents/EUS` y en las transcripciones de armairua, frases donde un verbo del Hiztegia · Bakarka aparece en uno de los tiempos de su ficha. Los tiempos son:

- presente perfecto, presente habitual y futuro;
- pasado y pasado habitual;
- formas sintéticas.

Cada frase pasa por el analizador de armairua (`armairua-testu-librea.js`), el mismo que usa Lan-mahaia. La ficha de Hitz-motorra las pinta debajo del verbo con los colores de los casos, el lema con su terminación y el auxiliar como espejo de sus argumentos.

## Procedencia

Se aplica la norma de armairua: **los libros comerciales no se usan**.

- En `klaseak.json` quedan marcados como `kanpo`: Bakarka, Arian, Assimil, Ibaizabal, Batxilergoa, IKA, EGA 1–2, gramáticas editadas, Euskara Egokia, Elhuyar, Aditu, lecturas y libros electrónicos.
- Todas las frases que pasan los filtros se publican en `armairua-hitz-esaldiak.js`. Van sueltas, fuera de su ejercicio y sin el resto del documento (decisión del 30-11-2026).
- Primero se eligen las del material que armairua ya publica (Aisa, Ostalaritza y Mintzamena) y después las de **exámenes, fichas del euskaltegi y unidades de HABE**.
- En el nombre de la fuente se quitan los nombres de personas y los restos de Word (`LABEL` en `bilatu.mjs`).

## Traducción al castellano

Debajo de cada frase va su traducción, sola y sin análisis. Mintzamena y Ostalaritza traen la suya; las demás están en `itzulpenak.json` (hechas por Claude el 30-11-2026). Si al volver a generar sale una frase nueva, `bilatu.mjs` avisa y la prueba falla hasta que se añade su traducción a ese fichero.

## Volver a generar

1. **Corpus de texto.** Hay que hacerlo una vez, o cuando cambie la carpeta EUS. Va en `~/.armairua-corpus` y se monta con los scripts de `tools/procedencia`:
   - `inventario.mjs`, `pdf-pass1.sh`, `pdf-ocr.sh` y `ofi.sh`;
   - `klase.mjs`, que está en esa carpeta y no en el repositorio, y que se rehace con las reglas de arriba.
2. **Frases.**

   ```sh
   node --max-old-space-size=8000 tools/hitz-esaldiak/bilatu.mjs
   ```

   Tarda unos 3 segundos. Escribe `armairua-hitz-esaldiak.js` y `~/.armairua-corpus/hitz-esaldiak-txostena.json`.
3. **Revisar a mano las frases nuevas.** Las que no valgan se añaden a `baztertuak.json`, con el motivo: incorrectas a propósito, cortadas, rotas por el OCR o metalingüísticas. Después se vuelve a ejecutar.
4. **Pruebas.**

   ```sh
   node tests/run.mjs hitz-esaldiak hitz-motorra
   ```

## Reglas de búsqueda (resumen)

- **Afirmativa:** forma del verbo (+ al, omen u ote) + auxiliar del motor del mismo tiempo y de un marco compatible con el verbo.
- **Negativa:** ez + auxiliar + hasta 2 palabras + forma del verbo. Ninguna de esas palabras puede ser un verbo, y detrás de la forma no puede venir behar, nahi, ahal o ezin, ni otro verbo.
- **Verbos compuestos:** un verbo simple no cuenta dentro de un compuesto («hitz egiten» → hitz egin) ni detrás de otro participio («edan izan da»).
- **Frases que se aceptan:** de 3 a 22 palabras; empiezan en mayúscula; sin huecos, opciones, paréntesis ni asteriscos; ninguna palabra desconocida en minúscula; el analizador no encuentra errores.
- **Cantidad:** hasta 3 frases del material de armairua y 3 de los demás documentos por verbo y tiempo. Tienen prioridad las transcripciones (luego el texto del documento y al final el OCR), las frases de unas 8 palabras y las que traen su traducción.
