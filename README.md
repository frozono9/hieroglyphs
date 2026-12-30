# Jeroglíficos

[**Jugar en el teléfono**](https://frozono9.github.io/hieroglyphs/) · [Niveles](https://frozono9.github.io/hieroglyphs/#story)

[**Edición histórica de 1008 jeroglíficos**](https://frozono9.github.io/hieroglyphs/historicos/) · [Fuentes y soluciones](investigacion/jeroglificos-1023-1034.md)

La web y la edición histórica comparten **1008 jeroglíficos** de 23 publicaciones de 1845 a 1932. De ellos, 376 salen también en Hoy, y los otros 632 solo en Niveles. Guardan las partidas por separado. La web y la app añaden al principio de Niveles **50 retos fáciles creados con IA**. [Procedencia y criterio de dominio público en España](REFERENCIAS.md#procedencia-de-los-retos-de-hoy-y-niveles).

El reto de **Hoy** abre la portada. Combina los emojis, las letras y los signos para responder a la pregunta. Tienes seis intentos. Es todo o nada: solo vale la respuesta entera, y el juego no dice qué letras van bien. Si fallas, las casillas tiemblan y se vacían; repetir una respuesta ya probada no gasta intento.

Escribe con el teclado de tu teléfono directamente en las casillas, agrupadas por palabra. Puedes tocar una casilla para corregirla. Pulsa **Enviar** en el teclado o toca la flecha. Si pides una letra, el juego la coloca en su casilla. Los retos resueltos se quedan en su nivel, con la respuesta debajo del dibujo.

<a href="https://frozono9.github.io/hieroglyphs/"><img src="assets/jugar.png" width="154" height="154" alt="Escanea este código para abrir Jeroglíficos"></a>

La app para iPhone y iPad está en [APP_STORE.md](docs/APP_STORE.md) y la de Android, en [GOOGLE_PLAY.md](docs/GOOGLE_PLAY.md). Aparte están el [dominio propio](docs/DOMINIO.md) y las [estadísticas anónimas](docs/ESTADISTICAS.md).

En el iPhone, abre el juego en Safari y toca **Compartir → Añadir a la pantalla de inicio**. En Android, abre el menú del navegador y elige **Instalar aplicación** o **Añadir a pantalla de inicio**.

Hay reto nuevo cada día a las **8:34**, hora local. La partida, las letras que has destapado y los niveles se guardan en ese navegador. Tras la primera carga puedes jugar sin conexión. Los enlaces a fuentes externas requieren internet.

## Qué puedes jugar

- **[Reto diario](https://frozono9.github.io/hieroglyphs/#daily)**. Una partida de seis intentos. La racha mide días consecutivos con al menos un acierto en el reto de ese día. Al terminar puedes seguir en Niveles, y su hoja se va de la portada hasta el día siguiente. En Ajustes se puede volver a ver.
- **[Niveles](https://frozono9.github.io/hieroglyphs/#story)**. Hay 100 niveles, con 10 u 11 retos cada uno. Los cinco primeros son modernos y muy sencillos, y los otros 95 son históricos y van de fácil a difícil. Más de la mitad son de «comprimidos», enigmas cortos que juegan con dónde están las letras. Cada ocho aciertos se abre otro. Cada nivel es una hoja de color y la del que estás jugando sale abierta. A la lista completa se llega por la hoja azul «Todos los niveles», justo detrás del nivel en la portada. Dentro, cada reto es otra hoja: los que faltan van pálidos y los resueltos, con todo su color, se encogen y dicen la respuesta con un ✓ delante. Al tocar una hoja, sube y ocupa la pantalla (`design/sms/src/sheets.js`). Los intentos son ilimitados y las flechas de arriba pasan de un reto a otro.
- **Guía del principio.** A quien llega por primera vez, la pantalla se le oscurece menos lo que importa, cuatro veces y cada una a su hora: dónde tocar, cómo se lee el dibujo, las ayudas (solo si falla o pasa 20 segundos sin escribir) y qué hay detrás, al volver a la portada con algo resuelto (`design/sms/src/tour.js`). Quien ya ha jugado no la ve. El recorrido entero está en Ajustes, en «Cómo se juega».
- **Flechas.** A los lados del dibujo, para pasar de un reto a otro dentro de un nivel o en Cine, resueltos o no.
- **Comodines.** Uno resuelve un reto de Niveles o de Cine y explica la respuesta. Se empieza con diez y se gana uno cada día que se resuelve el reto de Hoy, más otro por cada siete días seguidos. No caducan ni tienen tope. El botón «Resolver» está siempre a mano, con los que quedan en un globito; también se ven en Ajustes. En el reto de Hoy no se pueden usar.

Hoy tiene 376, más de un año sin repetir: 263 jeroglíficos de revista y 113 comprimidos. Niveles tiene esos mismos retos, otros 545 comprimidos, los 49 iniciales y uno propio. Quien ya jugaba conserva abiertos sus niveles, aunque algunos hayan cambiado de número. El progreso de Niveles se guarda por separado de la racha diaria. Los aciertos históricos se conservan al cambiar de catálogo. Los retos retirados dejan de contar para desbloquear niveles.

## Los retos llegan a las apps sin versión nueva

La web siempre está al día. Las apps llevan todos los retos dentro y, al abrirse o volver a ellas, miran si la web tiene otros más nuevos. Si los hay, los descargan y los usan **la siguiente vez que se abren**. Sin conexión juegan con los que tienen.

- **Qué viaja:** preguntas, dibujos, respuestas, pistas, orden de los niveles, calendario de Hoy, dibujos propios (`src/data/drawings.ts`) y el pack de tiempo limitado (`src/data/pack.ts`). Todo son datos, reunidos en `src/data/content.ts`. Nunca viaja código.
- **Cómo se publica:** solo. Cada compilación calcula si algo ha cambiado (`scripts/content.mjs`), anota la revisión en `src/data/version.json` y deja el archivo en `retos/1/`. Ese `version.json` se sube con el resto del cambio.
- **Si algo sale mal:** un archivo incompleto o con código no se guarda. Si los retos descargados no llegan a la primera pantalla, la app vuelve a los suyos y no los descarga más.
- **Qué necesita una versión nueva:** pantallas, funciones y signos que las apps no sepan leer. En ese caso hay que subir `FORMAT` en `content.ts`, para que las apps antiguas no reciban algo que no entienden.

## La versión en catalán

La aplicación es solo en castellano. La edición catalana se guarda completa en la rama [`catala`](https://github.com/frozono9/hieroglyphs/tree/catala): sus 189 retos con fuente, la historia, las colecciones y el selector de idioma, tal como funcionaban el 22 de diciembre de 2026. En esa rama están los ficheros `ca.ts` y `bonus-ca.ts` de `src/data`. Los textos de la interfaz en catalán siguen en el código de `main`. El progreso de quien jugaba en catalán se conserva en su navegador.

## Cómo avanzar en Niveles

Empieza por el [nivel 1](https://frozono9.github.io/hieroglyphs/?modo=historia&l=es&nivel=1). Los cinco primeros enseñan los signos que después usan los retos históricos: dibujos que se leen tal cual, acciones, palabras partidas, signos y frases hechas.

En [Referencias](REFERENCIAS.md) encontrarás enlaces directos a cada colección, ejemplos de prensa y el criterio de selección.

## Propuestas de interfaz

Las maquetas anteriores se conservan como documentación del diseño y quedan fuera del juego.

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

El [flujo de publicación](.github/workflows/pages.yml) despliega `dist-pages/`. Las rutas antiguas `clasico/` y `propuesta/` sirven el juego actual. La ruta `historicos/` conserva el espacio de guardado de la edición independiente.

Para ejecutar las pruebas móviles del sitio ya compilado, instala los navegadores como se explica más abajo y ejecuta `pnpm test:pages`. Con `PAGES_URL=https://frozono9.github.io/hieroglyphs/ pnpm test:pages` puedes comprobar el despliegue público.

## Desarrollo y comprobaciones

```sh
pnpm dev --host 127.0.0.1 --port 5174
pnpm test
pnpm build
pnpm exec playwright install chromium webkit
ALL_HISTORICAL=1 pnpm test:e2e
```

El servidor local muestra la compilación móvil. Reinícialo para incorporar cambios. La orden `pnpm build` genera también una copia de producción en `dist/`. Las pruebas con `ALL_HISTORICAL=1` comprueban los 279 enlaces históricos en Chromium y WebKit.

## Contenido y partidas

- [Catálogo](src/data/historical.ts) y [niveles](src/data/historicalEdition.ts). El empaquetador rechaza las colecciones retiradas. Las fuentes de desarrollo del prototipo anterior quedan fuera de la publicación.
- [Notación](src/data/anthology/notation.ts). Cada ficha contiene la respuesta, la lectura del dibujo, la escena, la pregunta, la primera pista y la explicación. La segunda y la tercera pista de cada reto están en [hints.json](src/data/hints.json). Los créditos enlazan el original.
- Los intentos, borradores, pistas, estadísticas y preferencias se guardan en el navegador mediante `localStorage`. Los datos no se sincronizan entre dispositivos.
- Los enlaces como `?reto=es-355` identifican el número de la ficha. Las direcciones con números retirados o con retos personalizados vuelven a la portada.
