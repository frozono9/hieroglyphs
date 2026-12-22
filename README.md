# Jeroglíficos

[**Jugar en el teléfono**](https://frozono9.github.io/hieroglyphs/) · [Niveles](https://frozono9.github.io/hieroglyphs/#story) · [Archivo](https://frozono9.github.io/hieroglyphs/#archive) · [Clásicos](https://frozono9.github.io/hieroglyphs/#classics)

[**Edición histórica de 227 jeroglíficos**](https://frozono9.github.io/hieroglyphs/historicos/) · [Fuentes y soluciones](investigacion/jeroglificos-927-938.md)

La edición histórica tiene 21 niveles de 10 a 12 retos y guarda sus partidas por separado. Reúne 227 jeroglíficos de *Blanco y Negro*, *El Diluvio* y *Cuba y América* adaptados con emojis. La edición general conserva también las otras 112 adaptaciones. Para distribuir únicamente la histórica usa el contenido de `dist-pages/historicos/` tras ejecutar `pnpm build:pages`.

El reto de **Hoy** abre la portada. Combina los emojis, las letras y los signos para responder a la pregunta. Tienes seis intentos. Cada intento queda como una fila de fichas de colores, palabra a palabra, que indica qué letras están en su sitio.

Escribe con el teclado de tu teléfono directamente en las casillas, agrupadas por palabra. Puedes tocar una casilla para corregirla. Pulsa **Enviar** en el teclado o toca la flecha. Si pides una letra, el juego la coloca en su casilla. Cada reto que resuelves en Niveles se desbloquea en el archivo, donde puedes buscarlo por su pregunta o número.

<a href="https://frozono9.github.io/hieroglyphs/"><img src="assets/jugar.png" width="154" height="154" alt="Escanea este código para abrir Jeroglíficos"></a>

En el iPhone, abre el juego en Safari y toca **Compartir → Añadir a la pantalla de inicio**. En Android, abre el menú del navegador y elige **Instalar aplicación** o **Añadir a pantalla de inicio**.

Hay reto nuevo cada día a las **8:34**, hora local. La partida, las letras que has destapado y los niveles se guardan en ese navegador. Tras la primera carga puedes jugar sin conexión. Los enlaces a fuentes externas requieren internet.

## Qué puedes jugar

- **[Reto diario](https://frozono9.github.io/hieroglyphs/#daily)**. Una partida de seis intentos. La racha mide días consecutivos con al menos un acierto en el reto de ese día. Al terminar puedes seguir en Niveles.
- **[Niveles](https://frozono9.github.io/hieroglyphs/#story)**. Hay 28 niveles, con 12 o 13 retos cada uno. Cada ocho aciertos se abre otro. La cuadrícula muestra de un vistazo los completados, los abiertos y los que faltan. Elige un dibujo para ver su pregunta. Los intentos son ilimitados y puedes volver a un reto si pulsas **Pasar**.
- **[Archivo](https://frozono9.github.io/hieroglyphs/#archive)**. Guarda los retos que ya has resuelto en Niveles. Puedes repasar la lectura o volver a jugarlos sin perder el acierto. Hay filtros por tipo de respuesta, dificultad y prensa. Un enlace compartido abre su reto aunque todavía no esté en tu archivo.
- **[Clásicos](https://frozono9.github.io/hieroglyphs/#classics)**. Elige entre cuatro colecciones. Escribe la respuesta y vuelve a intentarlo cuantas veces quieras. El lector conserva por separado los aciertos y la última ficha de cada colección. Practicar aquí deja intactas la racha y el progreso de Niveles.

El juego incluye **339 retos distintos con lámina, pista y explicación**, sin repetir respuestas. De ellos, 289 entran en el reto diario. El reto diario y Niveles comparten catálogo. Clásicos permite volver a jugar adaptaciones de los demás modos y añade 14 fichas exclusivas.

## La versión en catalán

La aplicación es solo en castellano. La edición catalana se guarda completa en la rama [`catala`](https://github.com/frozono9/hieroglyphs/tree/catala): sus 189 retos con fuente, la historia, las colecciones y el selector de idioma, tal como funcionaban el 22 de diciembre de 2026. En esa rama están los ficheros `ca.ts` y `bonus-ca.ts` de `src/data`. Los textos de la interfaz en catalán siguen en el código de `main`. El progreso de quien jugaba en catalán se conserva en su navegador.

## Cómo avanzar en Niveles

Empieza por el [nivel 1](https://frozono9.github.io/hieroglyphs/?modo=historia&l=es&nivel=1). Los tres primeros reúnen los retos de la historia original y conservan las partidas guardadas. Los demás reúnen los retos del diario y las fichas exclusivas de Clásicos. Resolverlos aquí cuenta para Niveles y lleva un registro separado de la racha diaria.

## Jugar con el cuaderno de Ángel Montesdeoca

En [Clásicos → Ángel Montesdeoca](https://frozono9.github.io/hieroglyphs/clasico/?modo=clasicos&ficha=1), **Con emojis** recorre 57 adaptaciones. **Colección completa** permite comprobar las 1.163 entradas del [solucionario del autor](https://amontes.webs.ull.es/otrashtm/jerosol.htm), incluidas esas 57. El [cuaderno de dibujos](https://amontes.webs.ull.es/latexps/jeropag.pdf) contiene 1.161 viñetas en 129 páginas. Las dos últimas respuestas tienen su propia adaptación en el juego.

Para consultar un dibujo, abre la página indicada y mira la posición marcada en la cuadrícula. Si has guardado el cuaderno del autor, **Abrir mi PDF** muestra una viñeta cada vez dentro del juego. El lector reconoce el archivo original de 129 páginas, lo procesa en el dispositivo y lo cierra al salir de Clásicos. No hay que subir el documento. Ni el PDF ni el texto del solucionario se distribuyen en la aplicación.

En [Referencias](REFERENCIAS.md) encontrarás enlaces directos a cada colección, ejemplos de prensa y el criterio de selección.

## Propuestas de interfaz

El [recorrido de diseño](https://frozono9.github.io/hieroglyphs/propuesta/) reúne vistas y estados de ejemplo de la app, con el estilo de la propuesta 08. En el teléfono puedes abrir el índice desde Ajustes. En el ordenador también puedes usar las flechas del teclado. Los ejemplos se mantienen separados de tu progreso. La [versión clásica](https://frozono9.github.io/hieroglyphs/clasico/) conserva el tablero y el lector de PDF.

- [PDF interactivo de la propuesta SMS anterior](design/sms/Jeroglifics-SMS.pdf)
- [Capturas de la propuesta SMS anterior](design/sms/Pantallas-SMS.zip)
- [Paquete de la PWA para un servidor HTTPS](design/sms/Jeroglifics-PWA.zip)
- [Estudios de composición y fotografía con ImageGen](design/sms/arte/prompts.md)

La [galería de diseño](design/propuestas/index.html) reúne 20 ideas para móvil y 4 versiones de escritorio. Puedes abrirla directamente, comparar dos pantallas o marcar favoritas en tu navegador. También está disponible como [PDF con índice enlazado](design/propuestas/Jeroglifico.pdf). En [las instrucciones de ImageGen](design/propuestas/prompts.md) encontrarás cada original en PNG. Estas maquetas se guardan por separado y quedan fuera de la compilación en `dist/`.

## Compilar y publicar la app móvil

La versión que abre GitHub Pages está en [design/sms/src](design/sms/src). Comparte el catálogo, la evaluación de respuestas y las reglas de la historia con el juego original. Para generar el sitio necesitas Node 22.12 o posterior, pnpm 10 y el ejecutable `cwebp` de WebP.

```sh
pnpm install --frozen-lockfile
pnpm build:pages
pnpm exec vite preview --outDir dist-pages --host 127.0.0.1 --port 4176
```

El resultado en `dist-pages/` incluye el juego móvil en la raíz, el tablero en `clasico/` y la maqueta en `propuesta/`. El [flujo de publicación](.github/workflows/pages.yml) comprueba el catálogo y despliega esa carpeta en GitHub Pages al actualizar `main`.

Para ejecutar las pruebas móviles del sitio ya compilado, instala los navegadores como se explica más abajo y ejecuta `pnpm test:pages`. Con `PAGES_URL=https://frozono9.github.io/hieroglyphs/ pnpm test:pages` puedes comprobar el despliegue público.

## Desarrollo local de la versión clásica

Con Node 22.12 o posterior y pnpm, ejecuta desde la raíz del proyecto

```sh
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1 --port 5174 --strictPort
```

Abre [la portada](http://127.0.0.1:5174/) o [el reto 14](http://127.0.0.1:5174/?reto=es-14). La dirección local solo funciona en el ordenador que sirve el juego.

La versión clásica conserva la hemeroteca completa. En **Hemeroteca → La Vanguardia** hay 29 adaptaciones. Puedes empezar por la [serie difícil](http://127.0.0.1:5174/?reto=es-9&serie=lv&nivel=3). Al elegir un tema o un nivel, el botón de siguiente reto recorre solo esa selección. El marcador del navegador conserva los filtros y el botón de compartir envía solo la partida.

## Comprobaciones

```sh
pnpm test
pnpm build
```

Las pruebas unitarias comprueban las lecturas, la evaluación de letras repetidas, la rotación diaria, las rachas, los umbrales de desbloqueo, los premios y los enlaces compartidos. El resultado de producción queda en `dist/`.

Para comprobar la interfaz en Chromium y WebKit, instala los navegadores de Playwright la primera vez. Si hay una instalación local de Chrome en macOS, la prueba de escritorio utiliza ese navegador.

```sh
pnpm exec playwright install chromium webkit
pnpm test:e2e
```

La suite compila el sitio y utiliza el puerto local 4175 durante las pruebas. Recorre la campaña completa, comprueba los resultados, las pistas, la continuidad al recargar, el cambio de día y la resolución de los retos de hemeroteca. Intercepta la copia del resultado en el navegador de pruebas y no envía mensajes.

## Contenido y partidas

- Los primeros 31 retos se mantienen en [editions/es.ts](src/data/editions/es.ts). Los demás están en [anthology/es.ts](src/data/anthology/es.ts) y [anthology/blanco-y-negro.ts](src/data/anthology/blanco-y-negro.ts). Una línea como `-12` indica doce fichas retiradas: las siguientes conservan su número. Cada línea contiene el código de categoría, dificultad y fuente, la respuesta, la lectura, el dibujo, la pregunta, la pista y la explicación. [notation.ts](src/data/anthology/notation.ts) describe los signos. El orden fija los enlaces y los identificadores de las partidas guardadas.
- [library.ts](src/data/classics/library.ts) reúne las adaptaciones y las [fichas exclusivas](src/data/anthology/bonus-es.ts). El índice local contiene las longitudes y las huellas de las respuestas normalizadas. Se puede regenerar desde una copia local del HTML original con `python3 scripts/index_collection.py /ruta/jerosol.htm`.
- La campaña se define en [story/es.ts](src/data/story/es.ts). El orden de las fichas determina la parada y el número. Los identificadores incluyen una versión para poder cambiar de campaña sin arrastrar respuestas. Las reglas están en [collection.ts](src/data/story/collection.ts) y [story.ts](src/lib/story.ts).
- En `reading` se escribe la lectura de las piezas ya descifradas. La prueba verifica que coincide con la solución al normalizar los acentos, los espacios y la puntuación. En `sceneDescription` se describe lo que se ve para quien usa un lector de pantalla.
- La fecha local selecciona un reto a partir del 16 de diciembre de 2026. Tras completar el catálogo se reinicia la rotación. La hemeroteca de la versión clásica permite jugar cualquier número desde el principio.
- Los intentos, borradores, pistas, estadísticas y preferencias se guardan en el navegador mediante `localStorage`. Los datos no se sincronizan entre dispositivos. Los enlaces `?modo=historia&l=es&nivel=1&j=4` señalan una ficha concreta de la historia. Los enlaces `?reto=es-31` identifican el número. El juego ya no permite crear retos. Los enlaces `?custom=…` creados antes siguen funcionando e incluyen todos los datos del reto, también la solución codificada. No contienen ningún secreto ni necesitan una cuenta.
