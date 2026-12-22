# Anuncios (Google AdMob)

Solo en la app para iPhone. La web no lleva anuncios. El código está en `design/sms/src/ads.js`.

**La app ya usa los identificadores reales de AdMob** (`ca-app-pub-5200883175618387~2552233336`). No toques anuncios reales en tu propio iPhone sin haberlo registrado antes como dispositivo de prueba en AdMob.

## Cómo funcionan

- **Letra a cambio de un vídeo.** Un panel lo explica cada vez, porque Google lo exige. Si se cierra antes de tiempo, no hay letra.
- **Pausa entre retos.** Un anuncio a pantalla completa cada cinco aciertos, desde el nivel 6 y al pulsar «Siguiente reto». Nunca en los cinco primeros niveles ni en el reto del día. Ver un vídeo pone la cuenta a cero. Se cambia en `WINS_PER_PAUSE`.
- **Gratis siempre:** la pista escrita y pasar de reto.
- **Sin conexión o sin anuncios disponibles,** la letra es gratis y no hay pausa.
- **Permiso.** En Europa, el formulario de Google sale justo antes del primer anuncio. Después se cambia en *Ajustes → Privacidad de los anuncios*.
- **No personalizados** (`npa`) y sin permiso de rastreo de Apple (ATT).

## Quitar los anuncios (compra)

Un solo pago, para siempre. Está en *Ajustes → Anuncios* y en el panel del vídeo. Quien paga descubre las letras sin vídeo (siguen siendo tres por reto), no tiene pausas y su app no contacta con Google. Apple guarda la compra: vuelve sola en otro iPhone con la misma cuenta, y hay botón para restaurarla.

El código está en `ios/App/App/AdFreePlugin.swift` (StoreKit 2) y `design/sms/src/adfree.js`. El precio no está en el código: se pone y se cambia en App Store Connect.

1. En App Store Connect → *Negocios*, acepta el **acuerdo de apps de pago** y rellena los datos bancarios y fiscales. Sin él, la compra no aparece, ni siquiera en TestFlight.
2. Crea una compra **no consumible** con el ID `com.hieroglyphs.jeroglificos.sinanuncios`, nombre «Sin anuncios», descripción «Un solo pago, para siempre.» y el precio elegido.
3. *En familia* es opcional, y una vez activado no se puede quitar.
4. La primera compra se envía a revisión **junto con una versión de la app**: añádela a esa versión antes de enviarla.
5. Apúntate al [Small Business Program](https://developer.apple.com/app-store/small-business-program/): Apple se queda el 15 %. Hay que solicitarlo.

Para probarla sin App Store Connect, abre el proyecto en Xcode y elige `ios/App/SinAnuncios.storekit` en *Product → Scheme → Edit Scheme → Run → Options → StoreKit Configuration*.

## Pasar a anuncios de verdad

1. Crea la cuenta en [AdMob](https://admob.google.com) y añade la app de iOS.
2. Crea dos bloques: uno **bonificado** y otro **intersticial**.
3. En *Privacidad y mensajes*, publica el mensaje del **RGPD**. Sin él no habrá anuncios en Europa. No publiques el de IDFA: haría aparecer el permiso de rastreo.
4. Pon los dos identificadores de bloque en `FORMATS` (`design/sms/src/ads.js`) y el de la app en `GADApplicationIdentifier` (`ios/App/App/Info.plist`). `tests/ads.pages.ts` comprueba los de prueba: actualízalo.
5. Registra tus iPhone como dispositivos de prueba en AdMob. **No toques anuncios reales en tu propia app:** Google puede cerrar la cuenta.
6. Publica `app-ads.txt` en la raíz del dominio que figure en la App Store. Con la web actual sería `https://frozono9.github.io/app-ads.txt`, que necesita un repositorio llamado `frozono9.github.io`.
7. Cuando la app esté publicada, enlázala con su ficha desde AdMob.

`pnpm ios:upload` avisa si la versión lleva anuncios de prueba y se detiene si los identificadores están a medias.
