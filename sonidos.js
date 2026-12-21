/* sonidos.js · Orquesta del inframundo. Todo sintetizado con WebAudio: sin archivos y sin derechos de autor
   (la zorra no paga a la SGAE).
   - ZDM.audio: desbloqueo en iPhone (suena aunque el interruptor de silencio esté puesto) y contexto propio.
   - ZDM.efectos(ac, salida): POLO, MARCO, campana, cántico, risa, aullido, ding, tono de llamada, sirena…
   - ZDM.voz: el narrador, con la voz del sistema (también sin red). */
(function () {
  const ZDM = window.ZDM = window.ZDM || {};

  function silencioWav() {
    const sr = 8000, n = sr * 8, b = new ArrayBuffer(44 + n), v = new DataView(b);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    w(36, 'data'); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  }
  ZDM.silencioWav = silencioWav;

  /* Contexto de audio propio (para páginas que no tienen el suyo, como el juego). Llamar a desbloquear() dentro de un toque. */
  ZDM.audio = {
    ac: null, salida: null, silencio: null, fx: null,
    desbloquear() {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      if (!this.ac) {
        try {
          this.ac = new (window.AudioContext || window.webkitAudioContext)();
          this.salida = this.ac.createGain(); this.salida.gain.value = 0.8;
          const comp = this.ac.createDynamicsCompressor();
          this.salida.connect(comp); comp.connect(this.ac.destination);
          this.fx = ZDM.efectos(this.ac, this.salida);
        } catch (e) { this.ac = null; }
      }
      try { if (this.ac && this.ac.state !== 'running') this.ac.resume(); } catch (e) {}
      try {
        if (!this.silencio) { this.silencio = new Audio(silencioWav()); this.silencio.loop = true; this.silencio.setAttribute('playsinline', ''); }
        const p = this.silencio.play(); if (p && p.catch) p.catch(() => {});
      } catch (e) {}
      return !!this.ac;
    },
    revivir() {
      try { if (this.ac && this.ac.state !== 'running') this.ac.resume(); } catch (e) {}
      try { if (this.silencio && this.silencio.paused) this.silencio.play().catch(() => {}); } catch (e) {}
    }
  };

  ZDM.efectos = function (ac, salida) {
    const ahora = () => ac.currentTime;
    const curva = k => { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } return c; };
    const dist = (k) => { const w = ac.createWaveShaper(); w.curve = curva(k); w.oversample = '2x'; return w; };
    const ganancia = v => { const g = ac.createGain(); g.gain.value = v; return g; };
    const osc = (tipo, f) => { const o = ac.createOscillator(); o.type = tipo; o.frequency.value = f; return o; };
    const filtro = (tipo, f, q) => { const b = ac.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q || 1; return b; };
    function eco(destino, t, fb, mezcla) {
      const d = ac.createDelay(2); d.delayTime.value = t;
      const g = ganancia(fb), m = ganancia(mezcla);
      d.connect(g); g.connect(d); d.connect(m); m.connect(destino);
      setTimeout(() => { try { g.disconnect(); m.disconnect(); d.disconnect(); } catch (e) {} }, 12000);   // que los ecos no se acumulen
      return d;
    }
    function ruidoBuf(seg) {
      const b = ac.createBuffer(1, Math.floor(ac.sampleRate * seg), ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return b;
    }
    // Vocal sintetizada con dos formantes (a: 800/1200, o: 500/900, u: 320/800).
    function vocal(entrada, f1, f2, destino) {
      const a = filtro('bandpass', f1, 6), b = filtro('bandpass', f2, 8), g1 = ganancia(1), g2 = ganancia(0.6);
      entrada.connect(a); entrada.connect(b); a.connect(g1); b.connect(g2); g1.connect(destino); g2.connect(destino);
      return [a, b];
    }
    function nota(f, t0, dur, tipo, vol, destino) {
      const o = osc(tipo || 'sine', f), g = ganancia(0);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(destino || salida); o.start(t0); o.stop(t0 + dur + 0.05);
    }

    const fx = {
      blip(f, vol) { nota(f || 880, ahora(), 0.18, 'square', vol || 0.15); },
      ding() { const t = ahora(); nota(1318.5, t, 0.5, 'sine', 0.3); nota(1760, t + 0.12, 0.8, 'sine', 0.3); },
      // ¡POLO! Aullido demoníaco: sierra con caída de tono + subarmónico, formantes de «o», distorsión y compresor a tope.
      polo(dur) {
        dur = dur || 1.4;
        const t = ahora(), g = ganancia(0), comp = ac.createDynamicsCompressor(), d = dist(40), suma = ganancia(1);
        comp.threshold.value = -30; comp.ratio.value = 20;
        const o = osc('sawtooth', 720), sub = osc('square', 360), vib = osc('sine', 7), vg = ganancia(25);
        vib.connect(vg); vg.connect(o.frequency); vg.connect(sub.frequency);
        o.frequency.setValueAtTime(720, t); o.frequency.exponentialRampToValueAtTime(150, t + dur);
        sub.frequency.setValueAtTime(360, t); sub.frequency.exponentialRampToValueAtTime(75, t + dur);
        o.connect(suma); sub.connect(suma);
        vocal(suma, 500, 900, d);
        d.connect(g); g.connect(comp); comp.connect(salida);
        const e = eco(salida, 0.23, 0.35, 0.4); comp.connect(e);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.05);
        g.gain.setValueAtTime(0.9, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        [o, sub, vib].forEach(x => { x.start(t); x.stop(t + dur + 0.1); });
      },
      // ¡MARCO! Bocina de dos tonos con eco de catedral.
      marco() {
        const t = ahora(), e = eco(salida, 0.3, 0.45, 0.5);
        [[392, 0], [523.3, 0.22]].forEach(([f, dt]) => {
          const o = osc('sawtooth', f), g = ganancia(0), fl = filtro('lowpass', 1800, 2);
          g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(0.35, t + dt + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.3);
          o.connect(fl); fl.connect(g); g.connect(salida); g.connect(e); o.start(t + dt); o.stop(t + dt + 0.35);
        });
      },
      // Campana de exorcismo: parciales inarmónicos que se apagan despacio.
      campana(veces) {
        const t0 = ahora();
        for (let k = 0; k < (veces || 3); k++) {
          const t = t0 + k * 1.1;
          [[1, 0.4, 3.5], [2.76, 0.22, 2.2], [5.4, 0.12, 1.4], [8.93, 0.06, 0.9]].forEach(([r, v, d]) => nota(440 * r, t, d, 'sine', v));
        }
      },
      // Cántico «gregoriano»: tres voces en quinta con formantes de «a» y mucho eco. Dura `dur` segundos.
      cantico(dur) {
        dur = dur || 5;
        const t = ahora(), g = ganancia(0), e = eco(salida, 0.37, 0.55, 0.6), suma = ganancia(0.5);
        [146.8, 220, 293.7].forEach((f, i) => {
          const o = osc('sawtooth', f), vb = osc('sine', 5 + i * 0.3), vg = ganancia(f * 0.012);
          vb.connect(vg); vg.connect(o.frequency); o.connect(suma);
          // la melodía sube y baja un tono, como un salmo
          o.frequency.setValueAtTime(f, t); o.frequency.setValueAtTime(f * 1.122, t + dur * 0.35); o.frequency.setValueAtTime(f, t + dur * 0.7);
          [o, vb].forEach(x => { x.start(t); x.stop(t + dur + 0.2); });
        });
        vocal(suma, 750, 1150, g);
        g.connect(salida); g.connect(e);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.6);
        g.gain.setValueAtTime(0.7, t + dur - 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      },
      // Risa demoníaca: «JA JA JA JAAA» grave y distorsionada.
      risa() {
        const t0 = ahora(), d = dist(15), g = ganancia(0.7), e = eco(salida, 0.18, 0.3, 0.35);
        d.connect(g); g.connect(salida); g.connect(e);
        for (let k = 0; k < 7; k++) {
          const t = t0 + k * 0.21, f = 190 - k * 12, dur = k === 6 ? 0.6 : 0.14;
          const o = osc('sawtooth', f), og = ganancia(0);
          o.frequency.setValueAtTime(f * 1.15, t); o.frequency.exponentialRampToValueAtTime(f * 0.8, t + dur);
          og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(1, t + 0.02); og.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          o.connect(og); vocal(og, 800, 1200, d); o.start(t); o.stop(t + dur + 0.05);
        }
      },
      // Aullido a la luna (llena de azufre).
      aullido() {
        const t = ahora(), o = osc('triangle', 380), o2 = osc('sine', 760), g = ganancia(0), vb = osc('sine', 5.5), vg = ganancia(12);
        vb.connect(vg); vg.connect(o.frequency);
        o.frequency.setValueAtTime(380, t); o.frequency.exponentialRampToValueAtTime(820, t + 0.8);
        o.frequency.setValueAtTime(820, t + 1.6); o.frequency.exponentialRampToValueAtTime(420, t + 2.6);
        o2.frequency.setValueAtTime(760, t); o2.frequency.exponentialRampToValueAtTime(1640, t + 0.8); o2.frequency.exponentialRampToValueAtTime(840, t + 2.6);
        const g2 = ganancia(0.15); o2.connect(g2); g2.connect(g); o.connect(g);
        g.connect(salida); g.connect(eco(salida, 0.4, 0.4, 0.5));
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.45, t + 0.3); g.gain.setValueAtTime(0.45, t + 2.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.7);
        [o, o2, vb].forEach(x => { x.start(t); x.stop(t + 2.8); });
      },
      // Tono de llamada de marimba en bucle. Devuelve { parar() }.
      tonoLlamada() {
        let vivo = true;
        const frase = () => {
          if (!vivo) return;
          const t = ahora();
          [659.3, 987.8, 880, 659.3, 987.8, 1318.5, 987.8, 880].forEach((f, i) => nota(f, t + i * 0.16, 0.35, 'sine', 0.28));
          setTimeout(frase, 2000);
        };
        frase();
        return { parar() { vivo = false; } };
      },
      // Sirena de alerta. Devuelve { parar() }.
      sirena(vol) {
        const o1 = osc('sawtooth', 860), o2 = osc('square', 866), lfo = osc('sine', 1.4), lg = ganancia(380), g = ganancia(vol || 0.16);
        lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
        o1.connect(g); o2.connect(g); g.connect(salida);
        [o1, o2, lfo].forEach(x => x.start());
        return { parar() { g.gain.setTargetAtTime(0, ahora(), 0.05); setTimeout(() => { [o1, o2, lfo].forEach(x => { try { x.stop(); } catch (e) {} }); g.disconnect(); }, 300); } };
      },
      // Zumbido grave que hace retumbar el móvil (la «vibración» de los iPhone sin vibración).
      zumbido(ms) {
        const t = ahora(), o = osc('square', 52), o2 = osc('sawtooth', 104), g = ganancia(0.0001);
        g.gain.exponentialRampToValueAtTime(0.5, t + 0.015);
        g.gain.setValueAtTime(0.5, t + ms / 1000 - 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
        o.connect(g); o2.connect(g); g.connect(salida);
        [o, o2].forEach(x => { x.start(t); x.stop(t + ms / 1000 + 0.05); });
      },
      // Pitido casi inaudible (17,5–19,5 kHz) para el sonar de azufre: rampas suaves para que no haga «clic» audible.
      ultrasonido(ms, f, vol) { const t = ahora(), v = vol || 0.25; const o = osc('sine', f || 18500), g = ganancia(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.setValueAtTime(v, t + ms / 1000 - 0.03); g.gain.linearRampToValueAtTime(0, t + ms / 1000); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + ms / 1000 + 0.02); },
      ruido(seg, vol) { const s = ac.createBufferSource(), g = ganancia(vol || 0.2); s.buffer = ruidoBuf(seg || 0.3); s.connect(g); g.connect(salida); s.start(); }
    };
    return fx;
  };

  /* El narrador. En iPhone hay que «cebar» la voz dentro de un toque: cebar() dice algo cortito y bajito. */
  ZDM.voz = {
    activa: true,
    _voz: null,
    _elegir() {
      if (this._voz || !window.speechSynthesis) return this._voz;
      const vs = speechSynthesis.getVoices();
      this._voz = vs.find(v => /^es[-_]ES/i.test(v.lang)) || vs.find(v => /^es/i.test(v.lang)) || null;
      return this._voz;
    },
    cebar(texto) { this.decir(texto || 'Listo', { volumen: 0.6, cortar: true }); },
    decir(texto, op) {
      op = op || {};
      if (!this.activa || !window.speechSynthesis || !texto) return;
      try {
        if (op.cortar) speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(texto);
        u.lang = 'es-ES';
        const v = this._elegir(); if (v) u.voice = v;
        u.pitch = op.tono != null ? op.tono : 0.6;      // grave por defecto: más infernal
        u.rate = op.velocidad || 1;
        u.volume = op.volumen != null ? op.volumen : 1;
        speechSynthesis.speak(u);
      } catch (e) {}
    },
    callar() { try { speechSynthesis.cancel(); } catch (e) {} }
  };
  if (window.speechSynthesis) try { speechSynthesis.onvoiceschanged = () => { ZDM.voz._voz = null; ZDM.voz._elegir(); }; } catch (e) {}
})();
