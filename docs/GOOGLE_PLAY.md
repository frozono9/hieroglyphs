# Publicación en Google Play (Android)

El mismo juego que en el iPhone, empaquetado con **Capacitor** en `android/`. Los textos y las imágenes de la ficha están al final. Los anuncios, en [ANUNCIOS.md](ANUNCIOS.md).

## Qué incluye

- **Android 8 o posterior**, solo teléfono en vertical y en modo claro.
- **Emojis de Google dentro de la app** (`assets/emoji`, licencia OFL): todos los móviles ven los mismos dibujos, también los Samsung y los antiguos.
- **Widget del reto del día** en dos tamaños. Cambia solo a las 8:34 y enseña el resultado y la racha.
- **Avisos opcionales** del reto del día y de la racha a punto de acabar. Son alarmas normales: pueden retrasarse unos minutos y no piden el permiso de alarmas exactas.
- **Teclado sin sugerencias** en las casillas, para que no chive la respuesta (`GameWebView.java`).
- **Botón y gesto de atrás**, vibración, menú de compartir y partidas en la copia de seguridad de Google.
- **Anuncios y compra «Sin anuncios»**, como en el iPhone.

## Órdenes

```sh
pnpm android:run              # instala la app en el móvil o el emulador conectado
pnpm android:release          # paquete para las pruebas, con anuncios de prueba
pnpm android:release --store  # paquete para producción, con anuncios REALES
```

Los paquetes (`.aab`) salen en `build/`. Hacen falta Java 21 (`brew install openjdk@21`) y el SDK de Android con la plataforma 36.

**Google no admite dos veces el mismo `versionCode`.** Súbelo en `android/app/build.gradle` antes de cada paquete nuevo.

**El paquete `-TIENDA` es solo para producción.** No lo subas a las pruebas ni lo instales para probar: tocar tus propios anuncios reales puede cerrar la cuenta de AdMob.

## La clave de firma

Está en `~/.jeroglificos-android/`: `subida.jks` y `firma.properties`, que lleva la contraseña. **Guarda una copia de la carpeta** en un gestor de contraseñas o en un disco tuyo. Nunca va al repositorio, que es público.

Es la clave de *subida*. La definitiva la guarda Google (*Firma de apps de Play*, activada por defecto). Si pierdes la tuya, puedes pedir en Play Console que la cambien.

## Pasos en Google

### 1. Crear la cuenta

En [play.google.com/console/signup](https://play.google.com/console/signup), con la cuenta de Google que quieras usar siempre. Es un pago único de 25 $ y Google pide un documento de identidad.

Antes de empezar, ten en cuenta:

- **Hace falta un móvil Android de verdad**, con Android 10 o posterior, para [verificar la cuenta](https://support.google.com/googleplay/android-developer/answer/14316361) con la app de Play Console. Se tarda un minuto y vale uno prestado.
- **Tu dirección será pública.** Google la enseña en la ficha de las cuentas personales que [ganan dinero con la app](https://support.google.com/googleplay/android-developer/answer/13628312). Un apartado de correos solo sirve si Google lo acepta al verificar la dirección.

### 2. Crear la app

*Crear aplicación*: nombre «Jeroglíficos: Pasatiempos», español (España), **juego**, **gratis**.

En *Configurar tu aplicación*, usa los [cuestionarios](#cuestionarios) de abajo.

### 3. Prueba cerrada: 12 personas, 14 días

Es [obligatoria en las cuentas personales nuevas](https://support.google.com/googleplay/android-developer/answer/14151465). Tienen que ser al menos 12 personas con Android apuntadas **14 días seguidos**. Quien se sale antes no cuenta, así que mejor reunir 15 o 20.

1. *Probar y publicar → Pruebas → Prueba cerrada*. Crea la lista con los correos de Google de los testers.
2. Sube `build/Jeroglificos-1.0-1-pruebas.aab`.
3. Cuando Google la apruebe, envía a cada persona el enlace para apuntarse.
4. Pide opiniones y apúntalas. Al solicitar la producción, Google pregunta qué dijeron y qué cambiaste.

### 4. La compra «Sin anuncios»

Se puede crear cuando el primer paquete esté subido.

1. En *Configuración → Perfil de pagos*, pon los datos bancarios y fiscales.
2. En *Monetizar con Play → Productos → Productos únicos*, crea `com.jeroglificos834.app.sinanuncios`, con el nombre «Sin anuncios», la descripción «Un solo pago, para siempre.» y el precio de 1,99 €. Actívalo.
3. En *Configuración → Prueba de licencias*, añade los correos de los testers. Así prueban la compra sin pagar.

### 5. Anuncios reales

Falta crear la app de Android en AdMob. Los pasos están en [ANUNCIOS.md](ANUNCIOS.md#android).

### 6. Producción

1. *Panel de control → Solicitar acceso a producción*. Google suele contestar en 7 días o menos.
2. Sube el `versionCode`, ejecuta `pnpm android:release --store` y sube ese paquete a **Producción**.
3. Cuando esté publicada, enlázala con su ficha desde AdMob.

## Cuestionarios

- **Política de privacidad:** https://frozono9.github.io/hieroglyphs/privacidad.html
- **Acceso a la app:** todo está disponible sin cuenta ni restricciones.
- **Anuncios:** sí, contiene anuncios.
- **ID de publicidad:** no lo usa. La app quita ese permiso.
- **Público objetivo:** 13 años o más. No marques edades inferiores: obligaría a cumplir la política de Familias. A «¿puede atraer a niños sin querer?», contesta lo que creas; si dices que sí, Google solo añade un aviso.
- **Clasificación del contenido:** juego. Tiene referencias leves y poco frecuentes a alcohol, armas (emojis), miedo y temas adultos (títulos de cine). No hay chat, contenido de usuarios ni apuestas. Sí hay compras digitales.
- **App de noticias, sanitaria, financiera o gubernamental:** no.
- **Seguridad de los datos:** sí se recopilan y comparten datos, por el [SDK de anuncios de Google](https://developers.google.com/admob/android/privacy/play-data-disclosure). Compruébalo el día que lo rellenes:
  - Ubicación aproximada (a partir de la IP), interacciones con la app, registros de fallos y diagnósticos, e ID del dispositivo.
  - Las estadísticas anónimas de [TelemetryDeck](ESTADISTICAS.md) también son interacciones con la app, para analíticas.
  - Finalidad: publicidad, analíticas y prevención del fraude. Se cifran en tránsito.
  - No hay cuentas de usuario, así que tampoco hay cuenta que borrar.
- **Contenido creado con IA:** Google pide marcar las [imágenes y vídeos de la ficha](https://support.google.com/googleplay/android-developer/answer/17262077) hechos con IA. El icono, el gráfico y las capturas no lo son: están dibujados con código o son pantallas del juego. La página no habla del contenido de dentro de la app.
- **Países:** los mismos que en la App Store.

## Ficha

- **Nombre (30):** Jeroglíficos: Pasatiempos
- **Categoría:** Juegos → Palabras
- **Contacto:** un correo tuyo, que será público, y la web https://frozono9.github.io/hieroglyphs/

**Descripción breve (80):**

> Acertijos con emojis: míralos, dilo en voz alta y adivina. Uno nuevo cada día.

**Descripción completa (4000):**

> Un perro y un dado. ¿Qué le has puesto a la bici? Un can… dado.
>
> Jeroglíficos recupera el pasatiempo de los periódicos de siempre y lo cuenta con emojis. Mira los dibujos, dilos en voz alta y ahí está la respuesta.
>
> UN RETO CADA MAÑANA
> A las 8:34 llega un jeroglífico nuevo, el mismo para todos. Tienes seis intentos. Es todo o nada: solo vale la respuesta entera.
>
> 95 NIVELES, DE FÁCIL A DIFÍCIL
> Los cinco primeros son para coger el truco. Después te esperan 1008 jeroglíficos adaptados de revistas y periódicos de entre 1845 y 1932. Cada acierto pinta su hoja de color, y puedes probar tantas veces como quieras.
>
> CUANDO NO SALE
> Pide hasta tres pistas, cada una más clara, destapa una letra viendo un anuncio corto o gasta un comodín y resuélvelo. Empiezas con diez comodines y ganas otro cada vez que aciertas el reto del día.
>
> EN TU PANTALLA DE INICIO
> El widget muestra el reto del día y tu racha.
>
> HECHO PARA JUGAR TRANQUILO
> • Sin cuenta ni registro
> • Puedes quitar los anuncios para siempre con un solo pago
> • También sin conexión
> • Avisos opcionales
> • Modo de alto contraste
>
> Al resolver un jeroglífico histórico ves cómo se lee, de qué publicación viene y en qué año salió.
>
> ¿Por qué a las 8:34? Una mañana, a esa hora, un padre mandó por WhatsApp la idea de este juego.

**Novedades (500):**

> Primera versión. ¡A ver quién lo saca a la primera!

**Imágenes**, en [`docs/play/`](play):

- `icono-512.png` y `grafico-1024x500.png`. Se redibujan con `node scripts/icon.mjs --android`.
- `capturas/`, siete pantallas de la app a 1440 × 2560, en el orden en que conviene subirlas. La sexta es de Cine: quítala el 1 de marzo de 2027.
