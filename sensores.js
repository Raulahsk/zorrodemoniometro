/* sensores.js · El olfato de la zorra: GPS, brújula, movimiento, micrófono, pantalla encendida y vibración.
   Funciona igual en Safari de iPhone y en Chrome de Android. Los permisos de iPhone (brújula y movimiento)
   tienen que pedirse DENTRO de un toque: usar ZDM.sensores.permisosMovimiento() en un onclick. */
(function () {
  const ZDM = window.ZDM = window.ZDM || {};
  const R = 6371000, rad = x => x * Math.PI / 180, deg = x => x * 180 / Math.PI;

  const geo = {
    distancia(a, b) {
      const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
      return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
    },
    rumbo(a, b) {
      const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
      const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
      return (deg(Math.atan2(y, x)) + 360) % 360;
    },
    // Proyección local en metros (x hacia el este, y hacia el norte) alrededor de un centro.
    proyectar(c, p) { return { x: rad(p.lon - c.lon) * R * Math.cos(rad(c.lat)), y: rad(p.lat - c.lat) * R }; },
    puntoCardinal(g) { return ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'][Math.round(((g % 360) + 360) % 360 / 45) % 8]; }
  };
  ZDM.geo = geo;

  /* ---------- vibración en capas ---------- */
  let hapLbl = null, vibTimers = [];
  function haptico() {
    try {
      if (!hapLbl) {
        hapLbl = document.createElement('label');
        hapLbl.setAttribute('aria-hidden', 'true');
        hapLbl.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
        hapLbl.innerHTML = '<input type="checkbox" switch tabindex="-1">';
        document.body.append(hapLbl);
      }
      hapLbl.click();
    } catch (e) {}
  }
  // p: ms o patrón [vibra, pausa, vibra…]. fx: efectos de sonido (para el zumbido por el altavoz), opcional.
  ZDM.vibrar = function (p, fx) {
    vibTimers.forEach(clearTimeout); vibTimers = [];
    try { if (window.ZorroApp) ZorroApp.vibrar(JSON.stringify(Array.isArray(p) ? p : [p || 0])); else if (navigator.vibrate) navigator.vibrate(p); } catch (e) {}
    const pat = Array.isArray(p) ? p : (p ? [p] : []);
    let at = 0;
    pat.forEach((ms, i) => {
      if (i % 2 === 0 && ms > 0) {
        if (fx) vibTimers.push(setTimeout(() => fx.zumbido(Math.min(ms, 600)), at));
        for (let k = 0; k < ms; k += 70) vibTimers.push(setTimeout(haptico, at + k));
      }
      at += ms;
    });
  };

  const sensores = {
    /* ---------- GPS con filtro ---------- */
    gpsId: null,
    gps(alPos, alError, op) {
      op = op || {};
      const maxAcc = op.maxAcc || 50;
      let suave = null, ult = null;
      if (!navigator.geolocation) { alError && alError({ code: 0, message: 'sin GPS' }); return false; }
      if (this.gpsId != null) navigator.geolocation.clearWatch(this.gpsId);
      this.gpsId = navigator.geolocation.watchPosition(p => {
        const c = p.coords, ahora = Date.now();
        const crudo = { lat: c.latitude, lon: c.longitude, acc: c.accuracy || 999, t: ahora };
        let vel = c.speed != null && c.speed >= 0 ? c.speed : null;
        if (ult && vel == null) { const dt = (ahora - ult.t) / 1000; if (dt > 0.5) vel = geo.distancia(ult, crudo) / dt; }
        if (crudo.acc > maxAcc) { alPos(Object.assign({}, suave || crudo, { malo: true, accReal: crudo.acc, vel: vel || 0 })); return; }
        // Suavizado: cuanto más precisa la lectura nueva, más pesa.
        if (!suave || ahora - suave.t > 30000) suave = crudo;
        else {
          const w = Math.min(0.85, Math.max(0.2, 12 / crudo.acc));
          suave = { lat: suave.lat + (crudo.lat - suave.lat) * w, lon: suave.lon + (crudo.lon - suave.lon) * w, acc: Math.min(crudo.acc, suave.acc * 0.5 + crudo.acc * 0.5), t: ahora };
        }
        ult = crudo;
        alPos(Object.assign({}, suave, { vel: vel || 0 }));
      }, e => { alError && alError(e); }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
      return true;
    },
    pararGps() { if (this.gpsId != null && navigator.geolocation) navigator.geolocation.clearWatch(this.gpsId); this.gpsId = null; },

    /* ---------- permisos de brújula y movimiento (iPhone: dentro de un toque) ---------- */
    async permisosMovimiento() {
      // Las dos peticiones salen a la vez, sin esperar entre ellas: si no, Safari da por perdido el toque.
      const pedir = o => { try { return o && o.requestPermission ? o.requestPermission().then(r => r === 'granted', () => false) : Promise.resolve(true); } catch (e) { return Promise.resolve(false); } };
      const [brujula, movimiento] = await Promise.all([pedir(window.DeviceOrientationEvent), pedir(window.DeviceMotionEvent)]);
      return { brujula, movimiento };
    },

    /* ---------- brújula unificada ----------
       alRumbo(grados desde el norte, precisión en grados o null). iPhone: webkitCompassHeading.
       Android: deviceorientationabsolute (alpha cuenta al revés) corregido con la orientación de la pantalla. */
    brujula(alRumbo) {
      let ultimo = null, abs = false;
      const pantalla = () => (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      const h = e => {
        let g = null, acc = null;
        if (e.webkitCompassHeading != null) { g = e.webkitCompassHeading; acc = e.webkitCompassAccuracy; }
        else if (e.alpha != null && (e.absolute || e.type === 'deviceorientationabsolute')) { g = 360 - e.alpha; if (e.type === 'deviceorientationabsolute') abs = true; }
        else return;
        if (e.type === 'deviceorientation' && abs && e.webkitCompassHeading == null) return;   // ya tenemos la absoluta
        g = (g + pantalla() + 360) % 360;
        ultimo = g;
        alRumbo(g, acc != null && acc >= 0 ? acc : null);
      };
      addEventListener('deviceorientationabsolute', h);
      addEventListener('deviceorientation', h);
      return { parar() { removeEventListener('deviceorientationabsolute', h); removeEventListener('deviceorientation', h); }, get ultimo() { return ultimo; } };
    },

    /* ---------- agitar el móvil ---------- alAgitar(intensidad 0…1 aprox.) varias veces por segundo */
    movimiento(alAgitar) {
      let ultimoT = 0;
      const h = e => {
        const a = e.acceleration && e.acceleration.x != null ? e.acceleration : null;
        const g = e.accelerationIncludingGravity;
        let m;
        if (a) m = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
        else if (g) m = Math.abs(Math.hypot(g.x || 0, g.y || 0, g.z || 0) - 9.81);
        else return;
        const t = performance.now();
        if (t - ultimoT < 100) return;
        ultimoT = t;
        alAgitar(Math.min(1, m / 25));
      };
      addEventListener('devicemotion', h);
      return { parar() { removeEventListener('devicemotion', h); } };
    },

    /* ---------- micrófono: soplido ---------- alSoplo(fuerza 0…1). Usa graves fuertes y anchos (el soplido es ruido). */
    async soplido(ac, alSoplo) {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const src = ac.createMediaStreamSource(s), an = ac.createAnalyser();
      an.fftSize = 512; src.connect(an);
      const d = new Uint8Array(an.frequencyBinCount);
      let vivo = true;
      const bucle = () => {
        if (!vivo) return;
        an.getByteFrequencyData(d);
        let graves = 0; for (let i = 1; i < 12; i++) graves += d[i];
        graves /= 11 * 255;
        alSoplo(Math.max(0, (graves - 0.45) / 0.45));
        setTimeout(bucle, 120);
      };
      bucle();
      return { parar() { vivo = false; s.getTracks().forEach(t => t.stop()); try { src.disconnect(); } catch (e) {} } };
    },

    /* ---------- oído de murciélago: detecta el pitido de ~18,5 kHz (experimental; en iPhone Safari lo filtra) ---------- */
    /* Sonar: escucha varios tonos agudos a la vez y da, para cada uno, cuántos dB asoma por encima del ruido
       (la mediana de la banda 16,5–20 kHz, quitando los propios tonos). Llama a alOir([dB, dB, …]) cada ~100 ms. */
    async oirTonos(ac, frecs, alOir) {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const src = ac.createMediaStreamSource(s), an = ac.createAnalyser();
      an.fftSize = 8192; an.smoothingTimeConstant = 0; src.connect(an);
      const d = new Float32Array(an.frequencyBinCount), hz = ac.sampleRate / an.fftSize, bin = f => Math.round(f / hz);
      const bs = frecs.map(bin), anchoQuitar = Math.ceil(150 / hz);
      const fondoIdx = [];
      for (let i = bin(16500); i <= Math.min(bin(20000), d.length - 1); i++) if (!bs.some(b => Math.abs(i - b) <= anchoQuitar)) fondoIdx.push(i);
      const tmp = new Float32Array(fondoIdx.length);
      let vivo = true;
      const bucle = () => {
        if (!vivo) return;
        an.getFloatFrequencyData(d);
        fondoIdx.forEach((i, k) => { tmp[k] = d[i]; });
        tmp.sort();
        const fondo = Math.max(tmp[tmp.length >> 1], -140);   // con silencio digital puro saldría -Infinity
        alOir(bs.map(b => Math.max(-60, Math.max(d[b - 1], d[b], d[b + 1]) - fondo)));
        setTimeout(bucle, 100);
      };
      bucle();
      return { parar() { vivo = false; s.getTracks().forEach(t => t.stop()); try { src.disconnect(); } catch (e) {} } };
    },
    async oirUltrasonido(ac, alOir) { return this.oirTonos(ac, [18500], v => alOir(v[0])); },

    /* ---------- pantalla siempre encendida ---------- */
    _wake: null, _video: null,
    async pantallaEncendida() {
      let ok = false;
      try { if (navigator.wakeLock) { this._wake = await navigator.wakeLock.request('screen'); ok = true; } } catch (e) {}
      if (!ok) {
        // Respaldo: un vídeo mudo en bucle hecho con un canvas (los navegadores no apagan la pantalla mientras «se ve» un vídeo).
        try {
          if (!this._video) {
            const c = document.createElement('canvas'); c.width = c.height = 2;
            const x = c.getContext('2d'); let k = 0;
            setInterval(() => { x.fillStyle = (k++ % 2) ? '#000' : '#010101'; x.fillRect(0, 0, 2, 2); }, 1000);
            const v = document.createElement('video');
            v.muted = true; v.loop = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
            v.style.cssText = 'position:fixed;left:-10px;top:-10px;width:1px;height:1px;opacity:0.01;pointer-events:none';
            v.srcObject = c.captureStream(1);
            document.body.append(v);
            this._video = v;
          }
          await this._video.play(); ok = true;
        } catch (e) {}
      }
      return ok;
    },

    async bateria() { try { if (navigator.getBattery) { const b = await navigator.getBattery(); return { nivel: b.level, cargando: b.charging }; } } catch (e) {} return null; }
  };
  ZDM.sensores = sensores;

  /* ---------- pantalla completa automática ----------
     Ningún navegador deja ponerla sin un toque, así que se pide en el primer toque (y en cada toque si se ha salido).
     Truco para no gastar el «permiso del toque» que necesitan Compartir o la cámara: con dedo se pide en pointerup
     (luego touchend da otro permiso) y con ratón en pointerdown (luego mousedown da otro).
     iPhone no tiene pantalla completa para páginas: allí solo vale «Añadir a pantalla de inicio» (devuelve soporta:false).
     La app de Android ya va a pantalla completa (modo inmersivo). */
  ZDM.pantallaCompleta = function () {
    const el = document.documentElement;
    const dentro = () => document.fullscreenElement || document.webkitFullscreenElement;
    const soporta = !!(el.requestFullscreen || el.webkitRequestFullscreen) && !window.ZorroApp;
    if (!soporta) return { soporta: false };
    const pedir = e => {
      if (dentro()) return;
      const t = e && e.target;
      if (t && t.closest && t.closest('[data-nofs], input, textarea, select')) return;   // no cerrar el teclado ni romper Compartir
      try {
        const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen();
        if (p && p.then) p.then(() => { try { screen.orientation.lock('portrait').catch(() => {}); } catch (x) {} }, () => {});
      } catch (x) {}
    };
    addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') pedir(e); }, true);
    addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') pedir(e); }, true);
    addEventListener('keydown', e => { if (e.key !== 'Escape' && e.key !== 'F11') pedir(e); }, true);
    return { soporta: true, pedir };
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (sensores._wake || sensores._video)) sensores.pantallaEncendida(); });
})();
