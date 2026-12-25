# Estadísticas anónimas

Sirven para responder a cuatro preguntas: cuánta gente vuelve, en qué reto se atascan, qué ayudas usan y si comparten. Están encendidas en el código desde el 25 de diciembre de 2026, con la cuenta de TelemetryDeck `com.alexlatorre`. Las compilaciones de TestFlight y las páginas locales se marcan como prueba y no se mezclan con los jugadores; en el panel se ven con el modo de prueba (*Test Mode*).

## Qué se cuenta

| Aviso | Cuándo |
|---|---|
| `app_open` | Al abrir, con los días que hace que se juega |
| `puzzle_solved` | Al acertar, con el reto y los intentos |
| `puzzle_skipped` | Al pasar al siguiente sin acertar |
| `help_used` | Al usar una pista (`number` dice cuál de las tres), una letra o un comodín |
| `ad_shown` | Al ver un anuncio |
| `adfree_bought` | Al quitar los anuncios |
| `share_tapped` | Al compartir |

No se envía nada escrito por la persona, ni nombre, ni identificador del teléfono. El número de visita es al azar y no se guarda. Se apaga en *Ajustes → Datos de uso anónimos*.

El código está en `src/lib/usage.ts` y `design/sms/src/usage.js`.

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
- **Compartir:** si pasa de un 5 % de quienes resuelven Hoy, compensa hacer «crea tu jeroglífico».
