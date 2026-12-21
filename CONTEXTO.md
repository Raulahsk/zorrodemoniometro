# CONTEXTO: leer primero para retomar el proyecto (por ejemplo, después de un /clear)

Actualizado el 21-12-2026. En este archivo está todo lo necesario para seguir sin el historial de la conversación.

## 1. Qué es y para quién
- Es una broma del grupo de amigos del usuario: «nos persiguen las zorras del demonio».
- **Nombre oficial: «Zorradeldemoniómetro»**, en femenino; nombre corto «Zorrámetro». El usuario corrigió el antiguo «Zorrodemoniómetro». Usar SIEMPRE la forma femenina en los textos visibles.
- Las URL, el repositorio, el paquete Android y los ids internos siguen con `zorrodemoniometro` / `zorro` para no romper enlaces (ver §8).
- Es un medidor vertical en el móvil que se llena de abajo arriba y, al llegar a 100, lanza una «alerta absoluta aparente»: sirena, vibración, pantalla roja y ventanas de aviso.
- Otro móvil lo controla en secreto.
- **El usuario escribe en español: responder siempre en español.** Suele dar todos los permisos («haz lo necesario»).
- Requisitos clave del usuario:
  - cero fricción;
  - funciona en cualquier móvil (iPhone y Android), desde un enlace y sin cobertura;
  - **no tocar el diseño ni los controles que ya funcionan al añadir cosas.** Se quejó cuando un cambio del mando quitó el diseño anterior, y hubo que restaurarlo.

## 2. Dónde está todo
| Qué | Dónde |
|---|---|
| Código local | `C:\Users\Raul\Documents\zorrodemoniometro\` |
| Repositorio (público) | https://github.com/Raulahsk/zorrodemoniometro (rama `main`) |
| **Web principal (Cloudflare, dominio del usuario)** | **https://zorrademoniometro.rappul.boo/** (Worker de archivos estáticos «zorrademoniometro», cuenta Cloudflare del usuario; también https://zorrademoniometro.zorrodemoniometro.workers.dev) |
| Web espejo (GitHub Pages, raíz de main) | https://raulahsk.github.io/zorrodemoniometro/ (la usa la app Android) |
| Mando | la misma URL con `#mando-<canal>` (sale en el QR de la pantalla de inicio) |
| APK Android | https://github.com/Raulahsk/zorrodemoniometro/releases/download/app/zorrodemoniometro.apk (release `app`) |
| Plan del juego pendiente | `PLAN-CAZA.md` (este repo) |
| Memoria de Claude | `C:\Users\Raul\.claude\projects\C--Windows-System32\memory\zorrodemoniometro.md` |

En git se usa el correo noreply de GitHub; no poner datos personales en ningún sitio. El pie de los commits es el que indique el sistema en cada sesión (Co-Authored-By / Claude-Session).

## 3. Archivos
- `index.html` (~1500 líneas): medidor y mando, con CSS y JS en línea dentro de un bloque `{ … }`. Incluye el motor de bromas (fase 3).
  - Pantalla de inicio (`#inicio`).
  - Medidor (`#medidor`).
  - Mando (`#mando`).
  - Superposición del modo discreto (`#discreto`) y `#toast`.
- `caza.html` + `caza.js`: el juego «Caza a la Zorra del Demonio» (fases 1, 2, 4 y 5 del plan).
  - **Sonar de azufre** (opción `#optUltra`, se marca sola en «casa»): cada presa pita casi en silencio en su frecuencia (`SONAR_F` = 18,5/19/18/19,5 kHz según su orden en `presas()`), 700 ms cada 1,2 s. Los cazadores escuchan con `ZDM.sensores.oirTonos`; el nivel sale del 3.er valor más alto de los últimos 1,6 s. Autoprueba en «Preparar» (`chk.sonar`).
  - `proximidad()` mezcla sonar y Bluetooth (`zdmBle`, suavizado) y manda en el medidor si da más que el GPS; en casa es lo único que mueve el tubo. Texto en `#fuenteJ`.
  - **Ruleta infernal** (`#bRuleta`, `E.ruleta = {n, id, nombres, t}`): todos los móviles giran a la vez y paran en la misma persona; el anfitrión la deja elegida.
  - Fin: `#bDiploma` saca el certificado según el papel.
- `extras.html`: «El Confesionario Infernal»: test de zorrismo (10 preguntas, tarjeta para compartir), ruleta con nombres escritos (canvas) y fábrica de títulos. Enlazada desde el inicio y la portada de la caza.
- `diplomas.js`: `ZDM.diploma({tipo, nombre, motivo})` (certificados 1080×1350 del «Arzobispado del Azufre», «NO VÁLIDO EN EL CIELO»), `ZDM.tarjetaTest`, `ZDM.mostrarImagen` (diálogo con Compartir/Guardar; prepara el PNG antes para que iPhone deje compartir).
- Módulos compartidos (cargan en las dos páginas, todo cuelga de `window.ZDM`):
  - `red.js`: MQTT a mano (`ZDM.mqttCliente`, `ZDM.bus`).
  - `cripto.js`: sala `ZORRA-XXXX-XXXX`, HKDF→AES-GCM, pruebas HMAC de captura en franjas de 10 s.
  - `sonidos.js`: efectos sintetizados (`ZDM.efectos`) y narrador (`ZDM.voz`).
  - `sensores.js`: GPS, brújula, movimiento, soplido, ultrasonido (`oirTonos(ac, frecs, alOir)`: dB sobre el ruido en varias frecuencias), Wake Lock, vibración y **`ZDM.pantallaCompleta()`** (pide pantalla completa en el primer toque, y en cada toque si se sale; no en botones `data-nofs` como Compartir; en iPhone no existe y se muestra el truco de «Añadir a pantalla de inicio»).
- `jsqr.js` (+ `LICENSE-jsqr.txt`, Apache-2.0): lector de QR cuando no hay BarcodeDetector.
- `qrcode.js`: qrcode-generator (MIT) incluido en el repo.
- `sw.js`: service worker «primero la caché y se actualiza de fondo».
  - **Subir `const V = 'zdm-vN'` en cada despliegue.** Ahora mismo es `zdm-v9`.
  - Los archivos nuevos se añaden a `BASE`.
- `manifest.webmanifest`: PWA a pantalla completa, en vertical.
- Iconos: `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`.
- `android/`: app WebView mínima.
  - `AndroidManifest.xml`: paquete `es.zorro.demoniometro`, etiqueta «Zorrámetro»; permisos de internet, vibración, ubicación, cámara, micrófono y Bluetooth.
  - `src/es/zorro/demoniometro/MainActivity.java`: modo inmersivo, teclas de volumen (`zdmTecla`; en la caza volumen + = ¡MARCO!), permisos de la web (`onGeolocationPermissionsShowPrompt`, `onPermissionRequest`) y Bluetooth (`ZorroApp.ble(id8)` anuncia/escanea el UUID `5a6f7272-612d-4465-6d6f-6e696f210001` y llama a `window.zdmBle(id, rssi)`).
  - `res/mipmap-xxxhdpi/ic_launcher.png`.
  - `build.sh`: compila sin Gradle con aapt2, javac, d8, zipalign y apksigner; API 34, minSdk 24.
- `.github/workflows/android.yml`:
  - se dispara al hacer push que toque `android/**` (o con workflow_dispatch);
  - compila, firma y sube el APK a la release `app` con `--clobber`.
- `version-claude-artifact.html`: primera versión, la que se hizo como artifact de claude.ai. Es antigua y no se usa.
- `wrangler.jsonc`, `deploy-cloudflare.sh`, `_headers`: despliegue en Cloudflare. **Tras cada cambio en la web: `bash deploy-cloudflare.sh`** (copia los archivos web a `dist/` y hace `wrangler deploy`). GitHub Pages se actualiza solo con el push.
  - Requiere wrangler con sesión (`npx wrangler login`, ya hecho en este PC; los tokens están en `%APPDATA%\xdg.config\.wrangler\config\default.toml`).
  - Ojo: si existe la carpeta `C:\Users\Raul\.wrangler`, wrangler la usa y «pierde» la sesión → borrarla. Si wrangler dice «not authenticated» aunque el token sea válido, funcionó exportar `CLOUDFLARE_API_TOKEN` (el oauth_token de ese archivo, sin imprimirlo) y `CLOUDFLARE_ACCOUNT_ID`.
  - Cloudflare Pages ya no crea proyectos nuevos (los delega a Workers): por eso es un Worker con `assets`. Al añadir archivos web nuevos, incluirlos en la línea `cp` del script y en `BASE` de `sw.js`.
  - El dominio rappul.boo (DNS en Cloudflare) también aloja `alumnos.rappul.boo` y `pruebas.rappul.boo` (proyectos Pages del usuario, no tocar). La raíz `rappul.boo` no tiene web.
- `README.md`, `PLAN-CAZA.md`, este `CONTEXTO.md`.

## 4. Cómo funciona (lo importante para tocarlo)

**Vista según el hash:** `#mando` o `#mando-<canal 8–32 [a-z0-9]>` abre el mando; cualquier otra cosa, el medidor. Lo decide la función `ruta()`.

**Estado y niveles:**
- `st = {nivel, auto}`. `setNivel(v)` limita el valor a 0–100 y a 100 entra la alerta.
- `BANDAS`, de 0 a 100: Zona tranquila → Algo huele raro → Zorra detectada → Peligro infernal → Zorra del demonio cerca → ¡¡Alerta máxima!!
- `MSGS`: los textos de las ventanas de alerta.

**Red:**
- Cliente MQTT 3.1.1 mínimo sobre WSS, escrito a mano: `mqttCliente(url, alMsg, alEstado)`.
- Dos servidores a la vez: `wss://broker.hivemq.com:8884/mqtt` y `wss://broker.emqx.io:8084/mqtt`. Los mensajes se deduplican por `id`.
- Tema: `zorrodemoniometro/v1/<canal>`. **No cambiarlo**, porque los mandos ya emparejados dejarían de funcionar.
- Mensajes JSON `{k, de, id, t, …}`:

  | `k` | Quién lo envía | Notas |
  |---|---|---|
  | `set {n, a}` | el mando | **retenido**; el medidor ignora los retenidos con más de 10 min o ya aplicados |
  | `falsa` | | falsa alarma |
  | `ping` | el mando | |
  | `hola {n, a}` | el medidor | |

- `enviarEstado()` limita los envíos a uno cada 300 ms y manda siempre el último valor.

**Audio en iOS** (suena con el interruptor de silencio puesto):
- WebAudio con `navigator.audioSession.type = 'playback'`.
- Un WAV silencioso de 8 s en bucle (`iniciarSilencio()`), que también activa Media Session.

**Vibración en tres capas:**
1. `navigator.vibrate`.
2. El háptico de iOS 18 con un `<input type=checkbox switch>` oculto (`#hapLbl`).
3. Un zumbido grave por el altavoz.

En la app Android se usa `ZorroApp.vibrar(json)`.

**Pantalla encendida:** Wake Lock y pantalla completa al pulsar «Activar sensor».

**Controles del medidor (todos a la vez):**
- Gestos secretos:
  - toque arriba a la derecha: +;
  - toque abajo a la izquierda: −;
  - mantener 1 s en el centro: 100;
  - doble toque en la barra: 0;
  - 3 toques en el título: modo automático.
- **Deslizar en vertical en cualquier parte:** `gestoVertical()`, con 14 px de zona muerta, sobre `document`.
- **Teclas:**
  - ↑ / RePág / + y `AudioVolumeUp` (175): +10;
  - ↓ / AvPág / − y `AudioVolumeDown` (174): −10;
  - Intro / espacio y `AudioVolumeMute`: 100;
  - 0: 0.
- **Auriculares y pantalla de bloqueo (Media Session):**
  - siguiente: +;
  - anterior: −;
  - play/pausa: 100 (o 0 si ya está en 100);
  - stop: 0.
- **App Android:**
  - las teclas de volumen llaman a `window.zdmTecla('up'|'down')`;
  - mantener 700 ms llama a `'max'` / `'zero'`;
  - solo «se come» las teclas mientras el medidor está activo (`ZorroApp.captura(bool)`);
  - el User-Agent contiene «ZorroApp».

**Mando:**
- Panel con lectura y barra (`.mlect` / `.mbar`).
- Botones: ¡Zorra ya!, Baja −10, Sube +10, Calma, Falsa alarma, Sensor automático y Modo discreto.
- Justo debajo, el **slider «Nivel exacto» horizontal** con su %, que envía en directo mientras se arrastra. El usuario quería el slider **sin quitar nada** del diseño.
- **Modo discreto:** pantalla negra.
  - Deslizar: sube o baja, con vibración cada 10.
  - Mantener 900 ms: 100.
  - Doble toque: 0.
  - Dos dedos 1 s o atrás: salir.

**Pantalla de inicio:**
- QR del mando y botón para compartir el enlace.
- «Instalar como app», consejo para iOS.
- En Android, enlace al APK (`#apkTip`); dentro de la app, el aviso `#appOk`.

## 5. Cómo se prueba (lo que ya se ha usado)
- Servidor local, por ejemplo `python -m http.server`, en la carpeta del repo.
- Edge sin interfaz con `--remote-debugging-port` y un script CDP en Node:
  - simular toques con `Input.dispatchTouchEvent`;
  - ubicación y brújula con `Emulation.setGeolocationOverride` y `DeviceOrientation.setDeviceOrientationOverride`;
  - capturas con `Page.captureScreenshot`.
- Las pruebas anteriores estaban en la carpeta temporal de la sesión (`…\Temp\claude\s\…\scratchpad\cdp.mjs`, `swipe.mjs`, `slider2.mjs`). Puede que se hayan borrado: si es así, rehacerlas.
- Abrir el medidor y el mando en dos pestañas para comprobar la sincronización real por MQTT.
- Al terminar, parar solo los procesos que se hayan arrancado.
- Después del push y de `bash deploy-cloudflare.sh`, comprobar que las dos webs (rappul.boo y github.io) sirven la nueva versión de `sw.js`.
- Ojo en las pruebas CDP: las pestañas en segundo plano no animan (`requestAnimationFrame` parado); usar `Page.bringToFront` antes de leer `#pct`.

## 6. Qué está hecho (historial)
1. **Medidor, mando por QR, PWA sin red, sonido y vibración** (commit 800359a).
2. **Controles discretos:** deslizar, modo pantalla negra, auriculares y app Android con teclas de volumen (2114287).
3. Slider vertical grande (47ffe15). **Se descartó** porque quitaba el diseño anterior.
4. Se recuperó el diseño anterior y el slider horizontal en directo se añadió debajo de los botones (5f47088).
5. Plan del juego «Caza a la Zorra del Demonio» en `PLAN-CAZA.md` (bad67e1).
6. Cambio de nombre a «Zorradeldemoniómetro» y este `CONTEXTO.md`.
7. Alojada también en **https://zorrademoniometro.rappul.boo** (Cloudflare) — probada de extremo a extremo: service worker, QR, mando↔medidor por MQTT (+20, ¡Zorra ya!, Calma), sin errores.
8. **Fases 0–4 del plan hechas** (diciembre de 2026): módulos compartidos, juego de caza completo (`caza.html`), bromas del medidor, app Android con permisos y Bluetooth, acciones del workflow a v5, pantalla completa automática y mucho más humor (medidor de azufre, «no hagas contacto visual», «zorra del demonio próxima»). Pruebas CDP en verde: medidor+mando con todas las bromas y partida de 3 pestañas.

9. **Fase 5 hecha** (21-12-2026): sonar de azufre por sonido casi inaudible (interiores, iPhone y Android), Bluetooth continuo caliente/frío (app), ruleta infernal sincronizada, certificados, `extras.html` con test de zorrismo y la broma del radar falso en el medidor («Zorra del demonio próxima: 300 m… ESTÁ DETRÁS DE TI»). El usuario pidió **no** hacer el «exorcismo a gritos». Pruebas CDP en verde (sonar con micrófono simulado, ruleta en 3 pestañas, Bluetooth simulado, radar).

No probado en móviles reales: teclas de volumen en la app, botones de auriculares, háptico de iOS, la caza en la calle, el Bluetooth de la app y el sonar (depende de altavoz y micrófono de cada móvil; algunos filtran por encima de 18 kHz). Pedir al usuario que lo pruebe si surge.

## 7. Qué falta (en orden)
1. **Partida real** con al menos un iPhone y un Android, en la calle y en casa (criterio final de la fase 1). Pedir al usuario que la pruebe y ajustar lo que falle (precisión del GPS, flecha, sonido con el modo silencio, Bluetooth de la app).
2. **Firma estable del APK.**
   - Hoy cada compilación genera una clave nueva, así que para actualizar hay que desinstalar la app primero.
   - La solución es crear un keystore, guardarlo en un sitio seguro (por ejemplo `C:\Users\Raul\Documents\zorrodemoniometro-firma\`) y meterlo como secretos del repositorio: `ANDROID_KEYSTORE_B64` y `ANDROID_KEYSTORE_PASS`.
   - Hace falta **permiso explícito** del usuario antes de crear los secretos.

## 8. Decisiones abiertas
- **Decidido (21-12-2026): la web se queda en el subdominio https://zorrademoniometro.rappul.boo/ y nada más.** La broma va totalmente aparte de rappul.boo: no usar la raíz, no enlazar ni mencionar el resto del dominio y no meter nada de esto en otros proyectos del dominio. La app Android sigue cargando github.io.
- **¿Renombrar también la URL y el repositorio a `zorradeldemoniometro`?** No se ha hecho. GitHub Pages **no redirige** al renombrar, así que dejarían de funcionar:
  - los QR y enlaces ya compartidos;
  - las apps instaladas en la pantalla de inicio;
  - la URL que carga la app Android.

  Si el usuario lo quiere, hay que:
  1. renombrar el repositorio;
  2. cambiar las URL en `index.html`, `MainActivity.java`, `README.md`, el workflow y los planes;
  3. opcionalmente, dejar el repositorio viejo como redirección: un `index.html` con `location.replace` que conserve el `#hash`.

  Preguntar antes de hacerlo.
- El nombre del APK y el paquete Android (`es.zorro.demoniometro`) se dejan como están. Cambiar el paquete obliga a reinstalar la app.
