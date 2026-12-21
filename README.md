# Zorradeldemoniómetro

Detector portátil de zorras del demonio. Una broma: un medidor que se llena de abajo arriba y, al llegar al tope, se vuelve loco con sirenas, vibración, pantalla roja y ventanas de alerta.

**Ábrelo:** https://zorrademoniometro.rappul.boo/ (espejo: https://raulahsk.github.io/zorrodemoniometro/)

## Cómo se usa

1. Abre el enlace en el móvil que hará de medidor y pulsa **Activar sensor**.
2. Para usar otro móvil como mando, escanea con su cámara el código QR de la pantalla de inicio, o envíale el enlace con **Enviar el enlace del mando**.
3. Opcional: añádelo a la pantalla de inicio (Android: «Instalar como app»; iPhone: Compartir → «Añadir a pantalla de inicio»). Así abre a pantalla completa y funciona sin cobertura.

## El juego: Caza a la Zorra del Demonio

Desde la pantalla de inicio, **🦊 Jugar: Caza a la Zorra** (o `caza.html`). Uno crea la sala, los demás escanean el QR. Una zorra se esconde y los exorcistas la buscan con el **medidor de azufre**, que funciona con el GPS: cuanto más cerca, más se llena (y más te pide que no hagas contacto visual). Tienen una flecha que miente un poco, el botón **¡MARCO!** que hace gritar «¡POLO!» al móvil de la zorra, y cartas de poder. Para pillarla hay que escanear el QR de su pantalla o teclear su código.

- Modos: clásica, pilla-pilla (la maldición pasa de mano) e infección.
- Lugar: casa, parque o barrio (cambia el tamaño de la zona y la ventaja).
- Al final: informe del exorcismo con mapa animado, premios absurdos y revancha.
- Todo va cifrado con el código de la sala; nadie más ve las posiciones.
- **Sonar de azufre** para jugar dentro de casa: el móvil de la zorra pita casi en silencio y los de los cazadores lo oyen (las paredes frenan el sonido, así que si se oye, está en esa habitación o en la de al lado). Funciona en iPhone y Android desde la web; pide micrófono.
- La app de Android añade Bluetooth (caliente/frío hasta unos 15 m, también en interiores) y volumen + = ¡MARCO!. En iPhone no hay Bluetooth para webs.
- **Ruleta infernal** en la sala: todos los móviles giran a la vez y el infierno elige a la zorra.
- Al final, **certificado oficial** (y falsísimo) para compartir.

## El Confesionario Infernal

`extras.html`: test de zorrismo con tarjeta para compartir, ruleta con nombres para cuando no hay juego y fábrica de títulos del Arzobispado del Azufre («No válido en el Cielo»).

## Bromas del mando

El mando también tiene una botonera de bromas para el medidor: llamada entrante del Infierno que no se deja rechazar, avisos falsos, ojos que miran, radar de «zorra del demonio próxima» que acaba detrás de ti, cámara infernal que «identifica» zorras, agitar o soplar para exorcizar, narrador y modo **sensor real** (el medidor sube cuando el mando se acerca de verdad, por GPS).

## Pantalla completa

Se pone sola al primer toque en cualquier móvil u ordenador. En iPhone Safari no deja a las webs hacerlo: Compartir → «Añadir a pantalla de inicio» y ábrelo desde ahí.

## Sin cobertura

El mando necesita internet. El medidor, no: tiene gestos secretos.

- Toque en la esquina de arriba a la derecha: sube.
- Toque en la esquina de abajo a la izquierda: baja.
- Mantener el dedo 1 segundo en el centro: alerta máxima.
- Doble toque en la barra: calma.
- Tres toques en el título: modo automático.
- Un clicker de presentaciones Bluetooth también lo controla: RePág sube, AvPág baja, Intro alerta.

## Cómo funciona

- Web estática sin compilar: `index.html` (medidor y mando), `caza.html` (juego) y módulos compartidos (`red.js`, `cripto.js`, `sonidos.js`, `sensores.js`). Dependencias incluidas: `qrcode.js` (Kazuhiko Arase, MIT) y `jsqr.js` (Cosmo Wolfe, Apache-2.0).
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
