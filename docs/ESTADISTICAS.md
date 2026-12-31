# Estadísticas anónimas

Sirven para responder a tres preguntas: cuánta gente vuelve, en qué reto se atascan y qué ayudas usan. Están encendidas en el código desde el 25 de diciembre de 2026, con la cuenta de TelemetryDeck `com.alexlatorre`. Las compilaciones de TestFlight y las páginas locales se marcan como prueba y no se mezclan con los jugadores; en el panel se ven con el modo de prueba (*Test Mode*).

## Qué se cuenta

| Aviso | Cuándo |
|---|---|
| `app_open` | Al abrir, con los días que hace que se juega |
| `puzzle_solved` | Al acertar, con el reto y los intentos |
| `puzzle_skipped` | Al pasar al siguiente sin acertar |
| `help_used` | Al usar una pista o una letra (`number` dice cuál de las tres, y `paid`, 1 si se pagó con comodines) o al resolver con comodines |
| `share_tapped` | Al enviar un reto a alguien |
| `ad_shown` | Al ver un anuncio |
| `adfree_bought` | Al quitar los anuncios |
| `golden` | Reto dorado: `step` dice si ha salido, se ha ganado o se ha perdido |
| `streak_saved` | Al salvar la racha con comodines, con los días que faltaban |

No se envía nada escrito por la persona, ni nombre, ni identificador del teléfono. El número de visita es al azar y no se guarda. Se apaga en *Ajustes → Datos de uso anónimos*.

El código está en `src/lib/usage.ts` y `design/sms/src/usage.js`.

## «Solo el 12 % lo ha sacado a la primera»

La API de TelemetryDeck es de pago, así que esto va aparte: un contador propio en Cloudflare, dentro del plan gratuito (`servidor/porcentajes`). Guarda dos números por reto: cuántas personas han dado una primera respuesta y cuántas acertaron. Nada más. Un reto no enseña su porcentaje hasta que tiene 100 respuestas. Con *Datos de uso anónimos* apagado no se envía nada.

Está **apagado** hasta que `design/sms/rates.json` tenga la dirección. Para encenderlo:

1. Crea una cuenta gratuita en [Cloudflare](https://dash.cloudflare.com/sign-up) y entra desde el terminal con `npx wrangler login`.
2. En `servidor/porcentajes`: `npx wrangler d1 create jeroglificos-porcentajes`, y copia el `database_id` en `wrangler.toml`.
3. `npx wrangler d1 execute jeroglificos-porcentajes --remote --file tabla.sql` y `npx wrangler deploy`.
4. Copia la dirección que salga en `design/sms/rates.json`. El apartado de la política de privacidad aparece solo.

## Encenderlas

Hecho todo menos el punto 4, que se rellena en las tiendas al enviar la versión.

1. Crea una cuenta en [TelemetryDeck](https://telemetrydeck.com) y una app. Mira el límite del plan gratuito.
2. Copia el *App ID* y el *namespace* en `design/sms/telemetry.json`. No son secretos. Con los dos rellenos aparecen el interruptor de Ajustes y el apartado de la política de privacidad.
3. En `ios/App/App/PrivacyInfo.xcprivacy`, cambia `<key>NSPrivacyCollectedDataTypes</key><array/>` por:

   ```xml
   <key>NSPrivacyCollectedDataTypes</key>
   <array>
     <dict>
       <key>NSPrivacyCollectedDataType</key>
       <string>NSPrivacyCollectedDataTypeProductInteraction</string>
       <key>NSPrivacyCollectedDataTypeLinked</key>
       <false/>
       <key>NSPrivacyCollectedDataTypeTracking</key>
       <false/>
       <key>NSPrivacyCollectedDataTypePurposes</key>
       <array>
         <string>NSPrivacyCollectedDataTypePurposeAnalytics</string>
       </array>
     </dict>
   </array>
   ```

4. En las dos tiendas, declara *Interacción con el producto*, para *análisis*, sin vincular a la persona y sin rastreo.
5. Cambia la frase «There is no analytics…» de la nota para el revisor en [FICHA_APP_STORE.md](FICHA_APP_STORE.md).

## Qué mirar

- **Vuelven al día siguiente:** por debajo del 20 % hay un problema en los primeros minutos.
- **Primer reto en que muchos paran:** ahí la dificultad sube demasiado.
