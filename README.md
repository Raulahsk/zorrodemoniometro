# Zorradeldemoniómetro

Detector portátil de zorras del demonio. Una broma: un medidor que se llena de abajo arriba y, al llegar al tope, se vuelve loco con sirenas, vibración, pantalla roja y ventanas de alerta.

**Ábrelo:** https://zorrademoniometro.rappul.boo/ (espejo: https://raulahsk.github.io/zorrodemoniometro/)

## Cómo se usa

1. Abre el enlace en el móvil que hará de medidor y pulsa **Activar sensor**.
2. Para usar otro móvil como mando, escanea con su cámara el código QR de la pantalla de inicio, o envíale el enlace con **Enviar el enlace del mando**.
3. Opcional: añádelo a la pantalla de inicio (Android: «Instalar como app»; iPhone: Compartir → «Añadir a pantalla de inicio»). Así abre a pantalla completa y funciona sin cobertura.

## Sin cobertura

El mando necesita internet. El medidor, no: tiene gestos secretos.

- Toque en la esquina de arriba a la derecha: sube.
- Toque en la esquina de abajo a la izquierda: baja.
- Mantener el dedo 1 segundo en el centro: alerta máxima.
- Doble toque en la barra: calma.
- Tres toques en el título: modo automático.
- Un clicker de presentaciones Bluetooth también lo controla: RePág sube, AvPág baja, Intro alerta.

## Cómo funciona

- Un único `index.html`, sin dependencias salvo `qrcode.js` (Kazuhiko Arase, licencia MIT).
- El mando y el medidor se comunican por MQTT sobre WebSocket a través de servidores públicos gratuitos (HiveMQ y EMQX, los dos a la vez). Cada medidor usa un canal aleatorio; solo viajan números del 0 al 100.
- `sw.js` guarda la app en el móvil para abrirla sin red.

## Controles discretos

- **Deslizar el dedo** hacia arriba o hacia abajo en cualquier parte del medidor: sube o baja, como un scroll.
- **Mando en modo discreto**: pulsa «Modo discreto: pantalla negra» en el mando. La pantalla se queda negra, como apagada.
  - Deslizar arriba o abajo: sube o baja.
  - Mantener 1 s: alerta.
  - Doble toque: calma.
  - Dos dedos 1 s (o atrás): salir.
- **Auriculares o cascos Bluetooth, y controles de música de la pantalla de bloqueo**: siguiente sube, anterior baja, play/pausa da alerta o calma.
- **Teclas de volumen**: los navegadores no dejan a las webs leerlas. Para eso está la app de Android ([descargar APK](https://github.com/Raulahsk/zorrodemoniometro/releases/download/app/zorrodemoniometro.apk)), que abre la misma web.
  - Volumen +: sube.
  - Volumen −: baja.
  - Mantener volumen +: alerta.
  - Mantener volumen −: calma.
  - En iPhone no es posible: Apple no deja a ninguna app que no sea la cámara usar los botones de volumen así.
