# Anuncios (Google AdMob)

En las apps para iPhone y Android. La web no lleva anuncios. El código está en `design/sms/src/ads.js`.

**TestFlight lleva anuncios de prueba de Google**, que se pueden tocar sin riesgo. Los reales solo van en la versión de la App Store, que se sube con `pnpm ios:upload --store`. No instales esa versión para probarla ni toques sus anuncios: Google puede cerrar la cuenta.

En Android es igual: `pnpm android:release` lleva anuncios de prueba y `pnpm android:release --store`, reales.

## Cómo funcionan

- **Letra a cambio de un vídeo.** Un panel lo explica cada vez, porque Google lo exige. Si se cierra antes de tiempo, no hay letra.
- **Resolver un reto sin comodines.** Con 0 comodines, un vídeo resuelve ese reto, hasta tres al día (`VIDEOS_A_DAY` en `play.js`). Usa el mismo bloque bonificado. Si no hay vídeo disponible, la solución no se regala.
- **Pausa entre retos.** Un anuncio a pantalla completa cada tres aciertos, desde el nivel 2 y en Cine, al pulsar «Siguiente». Los diez primeros aciertos de cada persona no llevan pausa ni cuentan para ella, así que la primera sale como pronto tras el decimotercero. Nunca en el nivel 1 ni en el reto del día, ni menos de un minuto después de otro anuncio. Se cambia en `QUIET_WINS`, `WINS_PER_PAUSE` y `REST`.
- **Segunda y tercera pista a cambio de un vídeo.** Cada reto tiene tres pistas, cada una más clara. Funcionan igual que la letra y usan el mismo bloque bonificado.
- **Seis vídeos de ayuda al día** (`HELPS_A_DAY` en `play.js`), entre pistas y letras. Después, un comodín o esperar a mañana. Quien quitó los anuncios no tiene tope.
- **Gratis siempre:** la primera pista y pasar de reto.
- **Sin conexión o sin anuncios disponibles,** las pistas y la letra son gratis y no hay pausa.
- **Permiso.** En Europa, el formulario de Google sale justo antes del primer anuncio. Después se cambia en *Ajustes → Privacidad de los anuncios*.
- **No personalizados** (`npa`), sin permiso de rastreo de Apple (ATT) y sin el ID de publicidad de Android.

## Quitar los anuncios (compra)

Un solo pago, para siempre. Está en *Ajustes → Anuncios* y en el panel del vídeo. Quien paga tiene las pistas y las letras sin vídeo (siguen siendo tres por reto), no tiene pausas, gana un comodín más con cada reto de Hoy y su app no contacta con Google. Apple o Google guardan la compra: vuelve sola en otro teléfono con la misma cuenta, y hay botón para restaurarla. No pasa de iPhone a Android ni al revés.

El código está en `design/sms/src/adfree.js`, `ios/App/App/AdFreePlugin.swift` (StoreKit 2) y `AdFreePlugin.java` (Google Play Billing). El precio no está en el código: se pone y se cambia en cada tienda. Desde el 25 de diciembre de 2026 son 1,99 €.

Para Android, sigue [GOOGLE_PLAY.md](GOOGLE_PLAY.md#4-la-compra-sin-anuncios). Para el iPhone:

1. En App Store Connect → *Negocios*, acepta el **acuerdo de apps de pago** y rellena los datos bancarios y fiscales. Sin él, la compra no aparece, ni siquiera en TestFlight.
2. Crea una compra **no consumible** con el ID `com.jeroglificos834.app.sinanuncios`, nombre «Sin anuncios», descripción «Un solo pago, para siempre.» y el precio elegido.
3. *En familia* es opcional, y una vez activado no se puede quitar.
4. La primera compra se envía a revisión **junto con una versión de la app**: añádela a esa versión antes de enviarla.
5. Apúntate al [Small Business Program](https://developer.apple.com/app-store/small-business-program/): Apple se queda el 15 %. Hay que solicitarlo.

Para probarla sin App Store Connect, abre el proyecto en Xcode y elige `ios/App/SinAnuncios.storekit` en *Product → Scheme → Edit Scheme → Run → Options → StoreKit Configuration*.

## Pasar a anuncios de verdad

1. Crea la cuenta en [AdMob](https://admob.google.com) y añade la app de iOS.
2. Crea dos bloques: uno **bonificado** y otro **intersticial**.
3. En *Privacidad y mensajes*, publica el mensaje del **RGPD**. Sin él no habrá anuncios en Europa. No publiques el de IDFA: haría aparecer el permiso de rastreo.
4. Pon los dos identificadores de bloque en `FORMATS` (`design/sms/src/ads.js`) y el de la app en `GADApplicationIdentifier` (`ios/App/App/Info.plist`).
5. Cuando la app esté en la App Store y la uses tú, paga «Sin anuncios» o no toques ninguno. **No toques anuncios reales en tu propia app:** Google puede cerrar la cuenta.
6. Publica `app-ads.txt` en la raíz del dominio que figure en la App Store. Está explicado en [DOMINIO.md](DOMINIO.md).
7. Cuando la app esté publicada, enlázala con su ficha desde AdMob.

`pnpm ios:upload` comprueba que la versión lleve solo los anuncios que tocan: de prueba o, con `--store`, reales.

## Android

Google pide una app y unos bloques distintos para Android, **dentro de la misma cuenta de AdMob**. No crees otra cuenta: Google cierra las duplicadas.

1. En AdMob → *Aplicaciones → Añadir aplicación*, elige Android. Si aún no está publicada, di que no.
2. Crea un bloque **bonificado** y otro **intersticial**.
3. Añade la app al mensaje del **RGPD** en *Privacidad y mensajes*.
4. Copia en `android/admob.json` los diez dígitos finales de cada identificador: `app`, `reward` (bonificado) y `pause` (intersticial).

Hasta entonces, `pnpm android:release --store` se niega a compilar.
