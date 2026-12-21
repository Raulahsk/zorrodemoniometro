/* red.js · Antena satánica del Zorradeldemoniómetro.
   Cliente MQTT 3.1.1 mínimo sobre WebSocket (sin dependencias), compartido por el medidor, el mando y el juego.
   - mqttCliente(url, alMsg(texto, retenido, tema, bytes), alEstado(vivo), opciones) → un servidor.
   - bus(temas, alMsg, alEstado, opciones) → los dos servidores públicos a la vez, con mensajes deduplicados.
   opciones.will = { tema, texto, retenido }: «última voluntad» que el servidor publica si nos caemos. */
(function () {
  const ZDM = window.ZDM = window.ZDM || {};
  ZDM.BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
  const enc = new TextEncoder(), dec = new TextDecoder();

  function nuevoCodigo(n, alfabeto) {
    const a = alfabeto || 'abcdefghijkmnpqrstuvwxyz23456789', r = new Uint8Array(n);
    crypto.getRandomValues(r);
    return Array.from(r, x => a[x % a.length]).join('');
  }
  ZDM.nuevoCodigo = nuevoCodigo;

  function mqttCliente(url, alMsg, alEstado, opciones) {
    const op = opciones || {};
    let ws = null, buf = new Uint8Array(0), ping = 0, retry = 0, vivo = false, subs = [], cerrado = false, espera = 1500;
    const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
    const bin = b => [b.length >> 8, b.length & 255, ...b];
    const lenBytes = n => { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; };
    const paquete = (h, cuerpo) => new Uint8Array([h, ...lenBytes(cuerpo.length), ...cuerpo]);
    const tx = p => { if (ws && ws.readyState === 1) ws.send(p); };
    function caido() { clearInterval(ping); buf = new Uint8Array(0); if (vivo) { vivo = false; alEstado(false); } }
    function conectarPaquete() {
      let flags = 0x02, extra = [];
      const w = op.will;
      if (w && w.tema) {
        flags |= 0x04 | (w.retenido ? 0x20 : 0);
        extra = [...str(w.tema), ...bin(enc.encode(w.texto || ''))];
      }
      return paquete(0x10, [...str('MQTT'), 4, flags, 0, 60, ...str('zdm' + nuevoCodigo(12)), ...extra]);
    }
    function abrir() {
      clearTimeout(retry);
      if (cerrado || !subs.length || ws) return;
      let yo;
      try { yo = ws = new WebSocket(url, 'mqtt'); } catch (e) { ws = null; programar(); return; }
      yo.binaryType = 'arraybuffer';
      yo.onopen = () => { if (yo === ws) tx(conectarPaquete()); };
      yo.onmessage = e => {
        if (yo !== ws) return;
        const d = new Uint8Array(e.data), n = new Uint8Array(buf.length + d.length);
        n.set(buf); n.set(d, buf.length); buf = n; leer();
      };
      yo.onclose = yo.onerror = () => { if (yo !== ws) return; ws = null; caido(); programar(); };
    }
    function programar() { clearTimeout(retry); if (cerrado) return; retry = setTimeout(abrir, espera); espera = Math.min(espera * 1.7, 15000); }
    function suscribirTodo() {
      const cuerpo = [0, 1];
      subs.forEach(t => cuerpo.push(...str(t), 0));   // QoS 0
      tx(paquete(0x82, cuerpo));
    }
    function leer() {
      while (buf.length >= 2) {
        let mult = 1, len = 0, i = 1, b;
        do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mult; mult *= 128; } while (b & 128);
        if (buf.length < i + len) return;
        const tipo = buf[0] >> 4, flags = buf[0] & 15, cuerpo = buf.subarray(i, i + len);
        buf = buf.slice(i + len);
        if (tipo === 2) {                       // CONNACK
          if (cuerpo[1] !== 0) { const w = ws; ws = null; caido(); if (w) w.close(); programar(); return; }
          suscribirTodo();
          vivo = true; espera = 1500; alEstado(true);
          clearInterval(ping); ping = setInterval(() => tx(new Uint8Array([0xC0, 0])), 25000);
        } else if (tipo === 3) {                // PUBLISH
          const tl = (cuerpo[0] << 8) | cuerpo[1];
          let p = 2 + tl;
          if ((flags >> 1) & 3) p += 2;
          const bytes = cuerpo.subarray(p);
          try { alMsg(dec.decode(bytes), !!(flags & 1), dec.decode(cuerpo.subarray(2, 2 + tl)), bytes); } catch (e) {}
        }
      }
    }
    return {
      get vivo() { return vivo; },
      suscribir(t) {
        const nuevos = (Array.isArray(t) ? t : [t]).filter(Boolean);
        const cambia = nuevos.join('|') !== subs.join('|');
        subs = nuevos; cerrado = false; espera = 1500;
        if (ws && vivo && cambia) suscribirTodo(); else abrir();
      },
      publicar(t, s, retain) {
        if (!vivo) return false;
        const cuerpo = typeof s === 'string' ? enc.encode(s) : s;
        tx(paquete(0x30 | (retain ? 1 : 0), [...str(t), ...cuerpo]));
        return true;
      },
      cerrar() {
        cerrado = true; clearTimeout(retry);
        const w = ws; ws = null; caido();
        if (w) { try { if (w.readyState === 1) w.send(new Uint8Array([0xE0, 0])); } catch (e) {} w.close(); }   // DISCONNECT: sin última voluntad
      },
      reintentar() { if (!cerrado && subs.length && !ws) { espera = 1500; abrir(); } }
    };
  }
  ZDM.mqttCliente = mqttCliente;

  /* Los dos servidores a la vez. Un mismo mensaje llega dos veces (una por servidor):
     se descarta por su contenido exacto, que es único porque lleva un id o un IV aleatorio. */
  ZDM.bus = function (temas, alMsg, alEstado, opciones) {
    let vistos = new Map();
    const estado = () => clientes.some(c => c.vivo);
    let antes = false;
    const clientes = ZDM.BROKERS.map(u => mqttCliente(u, (texto, ret, tema, bytes) => {
      const k = tema + '|' + ret + '|' + texto;
      if (vistos.has(k)) return;
      if (vistos.size > 600) vistos = new Map();
      vistos.set(k, 1);
      alMsg(texto, ret, tema, bytes);
    }, () => { const v = estado(); if (v !== antes) { antes = v; } alEstado && alEstado(v); }, opciones));
    clientes.forEach(c => c.suscribir(temas));
    return {
      get vivo() { return estado(); },
      publicar(t, s, retain) {
        let ok = false;
        clientes.forEach(c => { if (c.publicar(t, s, retain)) ok = true; });
        return ok;
      },
      cerrar() { clientes.forEach(c => c.cerrar()); },
      reintentar() { clientes.forEach(c => c.reintentar()); }
    };
  };
})();
