# Publicación en la App Store (iOS)

Este proyecto utiliza **Capacitor** para empaquetar el juego web (`dist-ios/`) como aplicación nativa de iOS en `ios/App/`.

Los textos de la ficha, la nota para el revisor y las capturas están en [FICHA_APP_STORE.md](FICHA_APP_STORE.md). Los anuncios, en [ANUNCIOS.md](ANUNCIOS.md).

## Qué incluye la versión iOS

- **Se juega sin conexión:** los 279 jeroglíficos históricos, los 50 retos iniciales, tipografías, iconos y estilos se empaquetan dentro de la app (`dist-ios/index.html`).
- **Respuesta háptica** (`@capacitor/haptics`) al enviar intentos, pedir pistas, cometer errores, acertar o desbloquear niveles.
- **Aviso diario a las 8:34** (`@capacitor/local-notifications`) configurable en *Ajustes → Avísame a las 8:34*.
- **Hoja de compartir nativa de iOS** (`@capacitor/share`) con enlaces públicos a `https://frozono9.github.io/hieroglyphs/`.
- **Widget del reto diario** (`ios/App/DailyWidget`) para la pantalla de inicio (pequeño y mediano) y la de bloqueo. Cambia solo a las 8:34, muestra el resultado y la racha, y abre el reto con `jeroglificos://hoy`. Dibuja los emojis como texto del sistema: no los incluyas como imágenes (Guideline 4.5.6).
- **Partidas en archivos de la app** (`GameStorePlugin.swift`, en `Application Support/Partidas`), que iOS no borra y que entran en la copia de seguridad del iPhone.
- **Solo iPhone, iOS 16 o posterior**, y solo en modo claro.
- **Privacy Manifest** (`ios/App/App/PrivacyInfo.xcprivacy`) declarado con `NSPrivacyTracking = false`. El SDK de Google trae el suyo.
- **Sin avisos de instalación PWA** dentro de la app nativa (para cumplir la Guideline 4.2 de Apple).

## Flujo de desarrollo

Cada vez que modifiques el juego web:

```sh
pnpm ios:sync
pnpm ios:open
```

- `node scripts/widget-data.mjs` regenera los retos del widget (`daily.json`). `pnpm build:ios` ya lo ejecuta y una prueba avisa si se queda atrás.
- `pnpm build:ios` compila `dist-ios/` (solo la edición histórica jugable, sin Service Worker ni rutas de demostración).
- `pnpm ios:sync` ejecuta `build:ios` y sincroniza los archivos y plugins nativos con `ios/App/`.
- `pnpm ios:open` abre el proyecto en Xcode.
- `node scripts/icon.mjs` redibuja el icono de la app y de la web y la pantalla de arranque.

## Subir sin abrir Xcode (CLI o GitHub Actions)

### Opción A — Desde GitHub Actions (sin usar tu Mac)

1. En [App Store Connect → Integrations → App Store Connect API](https://appstoreconnect.apple.com/access/integrations/api), crea una clave API (*Admin* o *App Manager*) y descarga el archivo `.p8`.
2. Añade estos tres secretos en **GitHub → Settings → Secrets and variables → Actions**:
   - `ASC_KEY_ID` (el Key ID)
   - `ASC_ISSUER_ID` (el Issuer ID)
   - `ASC_KEY_P8` (el contenido completo del archivo `.p8`)
3. Crea la app en App Store Connect con Bundle ID `com.hieroglyphs.jeroglificos`. El widget usa `com.hieroglyphs.jeroglificos.widget`, y los dos comparten el App Group `group.com.hieroglyphs.jeroglificos`. Con la firma automática, Xcode registra los identificadores en la primera subida.
4. En **GitHub → Actions → Publicar iOS en TestFlight / App Store**, pulsa **Run workflow**.

### Opción B — Desde tu terminal (sin abrir la interfaz de Xcode)

```sh
ASC_KEY_PATH=~/Downloads/AuthKey_XXXX.p8 \
ASC_KEY_ID=XXXX \
ASC_ISSUER_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx \
pnpm ios:upload
```

## Pasos manuales con Xcode (alternativa)

1. **Cuenta de Apple Developer:** inicia sesión en Xcode (*Settings → Accounts*) con tu cuenta del Apple Developer Program (99 $/año).
2. **Bundle Identifier y firma:**
   - Abre `ios/App/App.xcworkspace` (o `App.xcodeproj` si usa SPM) con `pnpm ios:open`.
   - En el target **App → Signing & Capabilities**, elige tu **Team**.
   - Si `com.hieroglyphs.jeroglificos` ya estuviera ocupado o prefieres tu propio dominio inverso (por ejemplo `com.tudominio.jeroglificos`), cámbialo en `capacitor.config.ts` (`appId`) y en Xcode (*Bundle Identifier*).
3. **Probar en tu iPhone:** conecta el iPhone por cable, selecciónalo en la barra superior de Xcode y pulsa **Run (⌘R)**.
4. **Crear la ficha en App Store Connect:**
   - **Nombre:** Jeroglíficos · 8:34 (o Jeroglíficos)
   - **Categoría:** Juegos → Palabras (secundaria: Puzles)
   - **Idioma principal:** Español (España)
   - **URL de política de privacidad:** `https://frozono9.github.io/hieroglyphs/privacidad.html`
   - **Privacidad de la app:** sigue el apartado *Cuestionarios* de [FICHA_APP_STORE.md](FICHA_APP_STORE.md): el SDK de anuncios recopila datos.
   - **Clasificación por edades:** 4+
   - **Derechos de contenido:** los 279 retos proceden de publicaciones históricas de 1845–1911 de presumible dominio público en España (documentados en `REFERENCIAS.md`). Los 50 de los cinco primeros niveles son propios, escritos con IA para este juego.
5. **Archivar y subir:**
   - En Xcode, selecciona **Any iOS Device (arm64)**.
   - Menú **Product → Archive**.
   - En el Organizer, pulsa **Distribute App → App Store Connect → Upload**.
6. **TestFlight y revisión:**
   - Prueba la build en TestFlight con tu padre y amigos antes de enviarla a revisión.
   - Añade las capturas de `docs/capturas/` y envía a revisión.
