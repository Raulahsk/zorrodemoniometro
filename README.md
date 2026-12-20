# Zorrodemoniómetro

Detector portátil de zorras del demonio. Una broma: un medidor que se llena de abajo arriba y, al llegar al tope, se vuelve loco con sirenas, vibración, pantalla roja y ventanas de alerta.

**Ábrelo:** https://raulahsk.github.io/zorrodemoniometro/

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
