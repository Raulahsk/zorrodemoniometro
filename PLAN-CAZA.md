# Plan: «Caza a la Zorra del Demonio» y extras del Zorradeldemoniómetro

Estado: **pendiente de construir**. Escrito el 21-12-2026. Antes de empezar, lee `CONTEXTO.md`: describe cómo está hecha la app hoy, qué funciona y las reglas del proyecto.

Progreso: Fase 0 ☑ · Fase 1 ☑ (falta la partida real con móviles) · Fase 2 ☑ · Fase 3 ☑ · Fase 4 ☑ (salvo la firma estable, que espera permiso) · Fase 5 ☑ (sonar, Bluetooth continuo, ruleta, certificados, test y radar)

Este documento es el plan completo para añadir un juego de proximidad al Zorradeldemoniómetro (pilla-pilla, Marco Polo, «encuentra a la zorra»). También recoge más bromas para el medidor. La prioridad es que funcione igual de bien en iPhone y en Android, con la menor fricción posible.

---

## 1. Principios

1. **Un enlace y un QR, y nada más.**
   - Sin cuentas, sin instalar nada y sin tienda de apps.
   - La cámara normal del móvil, en iPhone y en Android, lee el QR y abre la partida.
2. **Todo lo básico en la web.**
   - Solo se usa lo que funciona en Safari de iPhone y en Chrome de Android.
   - La app de Android es un extra, nunca un requisito.
3. **Un solo toque para preparar el móvil.**
   - Todos los permisos (ubicación, brújula, sonido, vibración, pantalla encendida) se piden en una pantalla, «Preparar mi móvil», con una lista de comprobación.
4. **Aguantar los fallos reales.** Ni el GPS en interiores, ni una recarga de la página, ni que alguien pierda la cobertura un momento, ni que se apague el móvil del anfitrión pueden romper la partida.
5. **Gracioso antes que preciso.** Nada de mapa durante el juego, solo «frío/caliente» y una flecha con error. Es más divertido y protege la ubicación.
6. **El medidor y el mando actuales no cambian.** El juego es una sección nueva y comparte piezas con ellos.

---

## 2. Qué tecnología usamos y por qué

| Pieza | iPhone (Safari / app en pantalla de inicio) | Android (Chrome / app) | Uso |
|---|---|---|---|
| Red entre móviles | MQTT por WebSocket (ya funciona) | ídem | Todo el juego. |
| GPS (`watchPosition`) | ✅ (pide permiso) | ✅ | Distancia en bandas de calor. |
| Brújula | ✅ `webkitCompassHeading`, con permiso (`DeviceOrientationEvent.requestPermission`) dentro de un toque | ✅ evento `deviceorientationabsolute` | Flecha hacia la zorra. |
| Sonido | ✅ WebAudio + `audioSession.type='playback'` + bucle silencioso (ya hecho, suena aunque esté en silencio) | ✅ | «¡POLO!», narrador, alertas. |
| Voz | ✅ `speechSynthesis` (hay que «cebarla» en el primer toque) | ✅ | Narrador, también sin red. |
| Vibración | ⚠️ háptico del interruptor de iOS 18 + zumbido por altavoz (ya hecho) | ✅ `navigator.vibrate` / app | Avisos. |
| Pantalla encendida | ✅ Wake Lock (iOS 16.4+, y en PWA desde iOS 18.4) + truco de vídeo en bucle como respaldo | ✅ | Imprescindible: ver §7. |
| Cámara para escanear el QR | ✅ `getUserMedia` + lector **jsQR** incluido (Safari no tiene `BarcodeDetector`) | ✅ `BarcodeDetector`, con jsQR de respaldo | Pillar a la zorra. |
| Cifrado | ✅ WebCrypto (AES-GCM) | ✅ | Que el servidor público solo vea ruido. |
| Sensor de movimiento | ✅ con permiso (`DeviceMotionEvent.requestPermission`) | ✅ | Agitar para exorcizar. |
| Compartir imagen | ✅ Web Share con archivos | ✅ | Informe final. |

**Descartado, con motivo:**
- **AirTags:** Apple no da acceso.
- **UWB:** solo apps nativas.
- **Web Bluetooth:** no existe en Safari, y en Chrome el escaneo va detrás de una opción.
- **Ultrasonido en iPhone:** Safari filtra por encima de ~16 kHz.
- **App nativa de iPhone:** exige Xcode y una cuenta de desarrollador de 99 €/año.

El Bluetooth queda como extra **solo para Android** (Fase 4). El ultrasonido acabó siendo el «sonar de azufre» y va también en iPhone desde la web (Fase 5).

---

## 3. Experiencia de usuario, paso a paso

### 3.1 Crear y unirse (objetivo: jugando en menos de 60 s)
1. En la pantalla de inicio actual se añade el botón **«🦊 Jugar: Caza a la Zorra»**.
2. **Crear partida.** El anfitrión elige tres cosas, con valores por defecto para no pensar:
   - **Modo:** Caza clásica por defecto.
   - **Lugar:**
     - «Casa / interior»: sin GPS, solo Marco Polo.
     - «Parque»: zona de 300 m, opción por defecto.
     - «Barrio»: zona de 800 m.
   - **Duración:** 10, 20 o 30 min (por defecto 15).
3. Sale un **QR grande** con el botón «Enviar enlace». El enlace es `caza.html#<sala>.<clave>`:
   - la clave va en el `#`, así que nunca llega a ningún servidor;
   - la sala es un código corto que también se puede dictar («ZORRA-7K3»), por si alguien no puede escanear.
4. Quien escanea escribe **solo su nombre** (se recuerda para la próxima vez) y entra en la sala de espera.
5. La sala de espera tiene:
   - la lista de jugadores, con un semáforo por persona: 🟢 listo / 🟡 sin GPS / 🔴 sin conexión;
   - el botón **«Preparar mi móvil»** (§3.2).
6. El anfitrión pulsa **«Empezar»**. Se sortea la zorra, o se elige a mano.

### 3.2 «Preparar mi móvil»: un toque, una lista
Al pulsar, en este orden y dentro del mismo toque (necesario en iPhone):
1. Desbloquear el audio y suena un pequeño «¡blip!». Esto activa también el modo «suena aunque esté en silencio».
2. Cebar la voz con una frase muy corta: «Listo».
3. Pedir permiso de brújula y de movimiento. En iPhone es obligatorio que ocurra dentro del toque.
4. Pedir la ubicación (`watchPosition` con alta precisión).
5. Activar la pantalla encendida (Wake Lock, con respaldo de vídeo).
6. Probar la vibración.

Después aparece una lista de comprobación con ✅ o ⚠️, y un consejo para arreglar cada aviso. Por ejemplo:
- *«Ubicación denegada → Ajustes › Safari › Ubicación › Permitir»*, con instrucciones distintas para iPhone y Android según el móvil.
- *«Sube el volumen: ¿has oído el blip?»*, con los botones Sí / Repetir.
- *«Brújula sin calibrar: haz un 8 con el móvil»*. Se muestra si `webkitCompassAccuracy` es mala o la lectura salta.

Ningún aviso bloquea el juego. Sin GPS se juega con Marco Polo, y sin brújula la flecha no aparece.

### 3.3 Pantalla del cazador
- **El zorradeldemoniómetro como radar.** Reutiliza el tubo del medidor y se llena según la distancia a la zorra más cercana:
  - Lejísimos: más de 150 m.
  - Frío: 80–150 m.
  - Templado: 40–80 m.
  - Caliente: 15–40 m.
  - **¡TE QUEMAS!**: menos de 15 m, con alerta completa (sirena, vibración, pantalla roja).
  - Los umbrales se escalan según el lugar elegido.
- **Flecha de brújula** hacia la zorra:
  - tiene un error intencionado de ±40° lejos que baja a ±10° al acercarse;
  - se suaviza para que no tiemble.
- **Si el GPS va mal:**
  - Si la precisión combinada de los dos móviles es peor que la propia distancia, se muestra **«Muy cerca… o el GPS está borracho»** y se sugiere usar MARCO.
  - Si la precisión pasa de 50 m, se ignora la lectura.
- **Botón ¡MARCO!:** el móvil de la zorra grita «¡POLO!» (§3.5). Lo comparte todo el equipo y se recarga cada 45 s. Se ve quién lo gastó.
- **Botón «¡PILLADA!»:** abre el escáner (§3.6).
- **Cartas de poder** del equipo (§4).
- Un **marcador** pequeño con el tiempo que queda y el estado de cada cazador.

### 3.4 Pantalla de la zorra
- Su medidor al revés: **«Riesgo de exorcismo»**. Sube cuando el cazador más cercano se acerca. No muestra dirección, solo la amenaza.
- Las **cartas de poder** de la zorra (§4).
- **QR de captura** siempre a mano. Debajo lleva un código de 4 cifras de respaldo, y los dos cambian cada 10 s.
- **Bloqueo de bolsillo:**
  - la pantalla se queda negra pero encendida y el GPS sigue enviando;
  - ignora los toques;
  - se desbloquea manteniendo el dedo 1,5 s;
  - al recibir un MARCO se enciende sola a tope.
- Avisos: *«¡Te han hecho MARCO!»*, *«Cazador a menos de 15 m»* (vibración larga) y el aviso de que se sale de la zona.

### 3.5 Marco Polo
- Un cazador pulsa MARCO. Su móvil hace el «¡MARCO!» con voz y eco, y se envía el evento.
- El móvil de la zorra, en menos de 1 s, toca el **«¡POLO!»**:
  - un aullido demoníaco sintetizado con WebAudio: sierra con caída de tono, filtro de formantes, distorsión y compresor al máximo, sin archivos con derechos;
  - la voz del sistema dice «¡Polo!»;
  - destellos en pantalla y vibración.
- La zorra no puede silenciarlo, salvo con una carta.
- En el modo «Casa / interior» el juego **solo** usa esto, sin GPS: el MARCO se recarga en 20 s y hay que encontrar a la zorra de oído.

### 3.6 Pillar (sin trampas y sin fricción)
- **Opción rápida:** el cazador pulsa ¡PILLADA! y se abre la cámara trasera. Al leer el QR de la zorra, la captura cuenta al momento.
- **Prueba del QR:** contiene `HMAC(clave, idZorra, franja de 10 s)`, así que una captura de pantalla enviada por WhatsApp caduca enseguida. El cazador la valida en local con la clave, y el árbitro acepta la franja actual o la anterior.
- **Respaldo sin cámara:** escribir las 4 cifras que se ven en la pantalla de la zorra, sacadas del mismo HMAC.
- **Comprobación extra:** si los dos tienen buen GPS y están a más de 60 m, el árbitro rechaza la captura con el mensaje *«¿Telepatía? Acércate más»*.
- Celebración: pantalla de **«¡EXORCISMO COMPLETADO!»** en todos los móviles, el narrador lo anuncia y suena la campana.

### 3.7 Fin de partida: el informe del exorcismo
- **Repetición animada** de la cacería: los recorridos de todos sobre una cuadrícula con norte y escala, dibujados en un canvas, sin mapa externo y sin internet. Si hay conexión, se puede activar un fondo de OpenStreetMap con atribución.
- **Premios automáticos:**
  - 🏆 Exorcista más inútil: más metros andados sin acercarse.
  - 🌀 Rey de los círculos.
  - 📣 El que más MARCO gastó.
  - 😱 Casi la pilla: la distancia mínima a la que estuvo alguien sin pillarla.
  - 🦊 Zorra más escurridiza.
  - 🐢 Más lento.
  - 🚀 Sospechoso de ir en patinete (velocidad > 15 km/h).
- **Imagen para compartir** en el grupo (PNG con Web Share), con los resultados y la zorra dibujada.
- **Botón «Revancha»:** la misma sala y los mismos jugadores, con una zorra nueva.

---

## 4. Modos y cartas

### Modos
1. **Caza clásica:** una zorra contra todos. Gana la zorra si no la pillan antes de que acabe el tiempo.
2. **Pilla-pilla infernal:**
   - quien pilla pasa a ser la zorra, y hay 30 s de inmunidad tras el cambio;
   - gana quien menos tiempo total haya sido zorra.
3. **Infección:**
   - la zorra persigue y pilla escaneando el QR del humano (los papeles del QR se invierten);
   - cada pillado se convierte en zorra;
   - gana el último humano o, si se acaba el tiempo, los humanos que queden.
4. **Marco Polo de interior:** sin GPS (§3.5).
5. **Varias zorras:** con 6 jugadores o más, 2 zorras. El radar apunta a la más cercana.

### Cartas de poder (una de cada por partida, configurable)
**Zorra:**
- 🌫️ **Niebla de azufre:** el radar de los cazadores muestra datos falsos durante 30 s.
- 📣 **Señuelo:** el móvil de un cazador al azar grita «¡POLO!». Los demás le persiguen a él.
- 🔄 **Brújula maldita:** la flecha apunta al revés durante 20 s y el narrador miente.
- 🤫 **Silencio infernal:** el siguiente MARCO no hace sonar a la zorra.

**Cazadores** (las comparte el equipo):
- 💧 **Agua bendita:** distancia exacta en metros durante 10 s.
- 📿 **Exorcismo:** el móvil de la zorra suena 5 s con un cántico «gregoriano» sintetizado.
- 🔦 **Detector:** anula la próxima carta de la zorra.

### El narrador (por voz y con texto en pantalla)
Habla cada 60–90 s y en los momentos clave. Tiene frases con variables y algo de azar, por ejemplo:
- *«Atención: la zorra se desplaza hacia el {norte}. Se detecta olor a azufre.»*
- *«{Pablo} lleva tres minutos andando en círculos. Patético.»*
- *«Quedan {5} minutos. La zorra se ríe de vosotros.»*
- *«{Lucía} está ardiendo… pero no ve nada.»*

Respeta el modo silencio del juego: un botón quita la voz.

---

## 5. Seguridad, privacidad y juego limpio
- **Cifrado de extremo a extremo:**
  - cada mensaje va cifrado con AES-GCM y una clave sacada del secreto del enlace;
  - el tema MQTT es un hash de la sala, así que el servidor no ve ni nombres ni posiciones.
- **Nada se guarda:**
  - no hay base de datos;
  - el único mensaje retenido es el estado de la partida, y se borra al acabar (se publica un retenido vacío);
  - los recorridos solo existen en los móviles hasta que se cierra la página.
- **Sin mapa durante la partida:** solo bandas y flecha.
- **Zona de juego:**
  - aviso por voz y vibración al salir;
  - si alguien sigue fuera 60 s, se notifica a todos.
- **Botón de pausa de seguridad,** para el anfitrión y para cualquiera durante 1 minuto (cruzar una calle, alguien se cae…).
- **Aviso al empezar:** *«No crucéis carreteras corriendo. La zorra no merece tanto.»*
- **Detección de velocidad:** por encima de 15 km/h se avisa, para pillar a quien vaya en patinete o en coche.

---

## 6. Arquitectura

### Archivos (mismo repositorio, mismo GitHub Pages)
- `red.js`: el cliente MQTT que ya existe, sacado de `index.html` para compartirlo. Añade:
  - suscripción a varios temas y a comodín `#`;
  - mensaje de última voluntad (Last Will), para detectar desconexiones;
  - los dos servidores a la vez con deduplicación (como ahora).
- `cripto.js`: derivar la clave (HKDF) y cifrar y descifrar con AES-GCM y HMAC para los QR de captura.
- `sonidos.js`: síntesis de POLO, MARCO, campana, cántico y aullidos, más la gestión del audio en iOS. Parte se saca de `index.html`.
- `sensores.js`:
  - GPS con filtro (suavizado y descarte por precisión);
  - brújula unificada para iPhone y Android, con corrección por la orientación de la pantalla;
  - movimiento;
  - Wake Lock con respaldo.
- `caza.html` + `caza.js`: el juego (sala de espera, partida, informe).
- `jsqr.js`: lector de QR incluido (licencia Apache-2.0), para iPhone.
- `sw.js`: añadir los archivos nuevos a la caché y subir la versión.
- `index.html`: botón «Jugar» y uso de los módulos compartidos, sin cambios visibles en el medidor ni en el mando.

### Protocolo (JSON cifrado)
- **Temas:**
  - `zdm/v2/<hash(sala)>/estado`: retenido, solo lo publica el árbitro.
  - `zdm/v2/<hash(sala)>/ev`: eventos.
- **Mensajes:** todos llevan `{id, de, t}`.
  - `hola {nombre, listo, gps, brujula}` cada 5 s y al entrar.
  - `pos {lat, lon, acc, vel}` cada 2 s si se mueve y cada 5 s si está quieto.
  - `marco {}` / `polo {}`
  - `carta {tipo, objetivo}`
  - `pillada {zorra, prueba}`
  - `pausa {si}`
- **Estado** (lo publica el árbitro):
  ```
  {fase: espera|cuenta|juego|fin, modo, lugar, zona{lat,lon,r}, inicio, fin,
   jugadores{id:{nombre, rol, tiempoZorra, …}}, cartasUsadas, marcoListo, pausa}
  ```
- **Árbitro:**
  - es el anfitrión; si se calla 10 s, toma el relevo el siguiente jugador por orden de llegada;
  - el estado retenido permite recargar la página o entrar tarde sin perder nada.
- **Reloj común:** cada móvil calcula su desfase respecto al árbitro (ping de ida y vuelta), para que los temporizadores coincidan.
- **Identidad:** `id` aleatorio guardado en `localStorage`. Al recargar eres el mismo jugador.

### App de Android (WebView), cambios necesarios
- Permisos `ACCESS_FINE_LOCATION` y `CAMERA`.
- `onGeolocationPermissionsShowPrompt` y `onPermissionRequest` en el `WebChromeClient`.
- Abrir `caza.html` dentro de la app (hoy solo se abre la portada).
- Fase 4: Bluetooth.

---

## 7. Limitaciones conocidas y cómo las resolvemos
| Problema | Solución |
|---|---|
| Con la pantalla bloqueada, iPhone y Android congelan la web y el GPS deja de enviarse | Pantalla siempre encendida (Wake Lock + vídeo) y bloqueo de bolsillo. Si la zorra desaparece del radar más de 30 s, todos oyen **«LA ZORRA SE HA ESCONDIDO EN EL INFIERNO»** y se revela su última posición como penalización. |
| GPS malo en interiores o entre edificios | Descarte por precisión, el mensaje del «GPS borracho», sugerencia de MARCO y el modo interior sin GPS. |
| La brújula de iPhone pide permiso y la de Android a veces no está calibrada | Se pide en «Preparar mi móvil», con consejo del «8». Sin brújula se juega igual, sin flecha. |
| El móvil está en silencio o con poco volumen | Truco de sesión de audio (iOS) y la prueba «¿has oído el blip?». |
| Retraso de red (0,1–0,5 s) | No afecta: el juego no depende de reflejos. |
| Batería | Interfaz oscura y GPS cada 2–5 s. Unos 10–15 % por partida de 20 min. Aviso si la batería baja del 20 %, donde se pueda saber. |
| Servidores MQTT públicos | Ya usamos dos a la vez. Si los dos caen, el modo interior sigue funcionando con el MARCO… que también necesita red. Lo decimos claramente en pantalla. |
| La web no puede leer el botón de volumen ni el Bluetooth en iPhone | Lo asumimos. No hace falta para jugar. |

---

## 8. Más bromas para el Zorradeldemoniómetro (sin juego)
Se lanzan desde el mando y funcionan también en iPhone:
- 📞 **Llamada entrante falsa** de «ZORRA DEL DEMONIO»: pantalla de llamada a pantalla completa, tono y vibración, con «Rechazar» que no rechaza nada.
- 🔔 **Avisos falsos del sistema:** *«Zorra del Demonio quiere acceder a tu ubicación»*, con «Permitir» y «Permitir siempre». También *«Batería poseída: 666 %»*.
- 📷 **Cámara infernal:**
  - visor tipo radar sobre la cámara;
  - el mando pulsa y aparece un recuadro rojo con «ZORRA IDENTIFICADA 98 %» sobre quien esté en el centro;
  - captura para compartir.
- 🫨 **Exorcismo agitando:** si agitas el móvil, el nivel baja; si paras, vuelve a subir. Va con el sensor de movimiento y el permiso en iPhone.
- 💨 **Soplido antizorra:** soplar al micrófono baja el nivel. Pide el micro solo al usarlo.
- 🎛️ **Botonera de sonidos en el mando:** aullido, risa demoníaca, campana, «ding» de mensaje y cántico. Suenan en el medidor y todos son sintetizados.
- 🗣️ **Narrador en el medidor:** *«Nivel de zorra: crítico. Evacuen la zona.»*
- 📡 **Modo sensor real:** el medidor sube según la distancia GPS a un móvil «zorra» emparejado. Reutiliza el radar del juego.

---

## 9. Fases y criterios de «terminado»

### Fase 0: base común (sin cambios visibles) ☑
- Sacar `red.js`, `sonidos.js` y `sensores.js` de `index.html`, y crear `cripto.js`.
- **Terminado cuando:** el medidor y el mando funcionan igual que hoy, con las mismas pruebas automáticas en verde.

### Fase 1: juego jugable en iPhone y Android ☑
> Hecho en `caza.html` + `caza.js`. Prueba automática de 3 pestañas en verde (crear, unirse, preparar, ventaja, radar, MARCO/POLO, carta, recarga a mitad, pillada por código, premios, revancha). **Falta la partida real en la calle** con un iPhone y un Android.
- Crear y unirse por QR, sala de espera y «Preparar mi móvil».
- Caza clásica con el radar por GPS, la flecha de brújula, MARCO/POLO y la captura por QR o código.
- Modo interior, narrador básico, árbitro con relevo, recarga sin pérdida, cifrado.
- Informe final con premios e imagen para compartir.
- **Terminado cuando:**
  - una prueba automática con 3 pestañas (posiciones y brújula simuladas por CDP) completa una partida entera;
  - una recarga en mitad de la partida no rompe nada;
  - una partida real con al menos 1 iPhone y 1 Android funciona en la calle y en casa.

### Fase 2: más juego y más risas ☑
- Cartas de poder; modos pilla-pilla, infección y varias zorras.
- Repetición animada, zona con avisos y pausa de seguridad, detección de velocidad.

### Fase 3: bromas del medidor (§8) ☑
> Llamada que no se deja rechazar, avisos falsos (ubicación, batería, contactos, actualización), notificaciones, ojos, cámara infernal con «identificar» y captura, agitar y soplar para exorcizar, narrador, botonera de sonidos y modo «sensor real» por GPS del mando.
- Llamada falsa, avisos falsos, cámara infernal, agitar, soplar, botonera y narrador.

### Fase 4: extras solo para Android (app) ☑ (menos la firma estable)
- Proximidad por Bluetooth entre móviles con la app: se anuncian y escanean entre sí por intensidad de señal. Da un «caliente/frío» sin GPS ni internet, en interiores.
- Ultrasonido experimental (~18,5 kHz) para el «te quemas» en la misma habitación.
- Firma estable del APK, que necesita guardar la clave como secreto del repositorio (pendiente de permiso).

### Fase 5: localizar en interiores y más risas ☑
- Sonar de azufre: pitidos casi inaudibles (18–19,5 kHz, uno por presa), escucha con FFT y autoprueba. Va en iPhone y Android sin app.
- Bluetooth continuo (app Android): caliente/frío por intensidad de señal, suavizado, sustituye al GPS de cerca.
- Ruleta infernal sincronizada, certificados (`diplomas.js`), `extras.html` (test de zorrismo, ruleta, títulos) y broma del radar falso.
- Descartado a petición del usuario: «exorcismo a gritos».

---

## 10. Cómo se prueba
- **Automático:**
  - Edge sin interfaz por CDP con varias pestañas;
  - `Emulation.setGeolocationOverride` para simular paseos y `DeviceOrientation.setDeviceOrientationOverride` para la brújula;
  - toques simulados para la cámara y el código;
  - una prueba sin red para el modo autónomo.
- **Dispositivos reales:** lista de comprobación para
  - iPhone con Safari;
  - iPhone con la web en pantalla de inicio;
  - Android con Chrome;
  - Android con la app.

  En cada uno se revisa: permisos, sonido con el modo silencio puesto, brújula, bloqueo de bolsillo, Wake Lock durante 20 min y batería al final.
