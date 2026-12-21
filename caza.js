/* caza.js · «Caza a la Zorra del Demonio»: pilla-pilla con GPS, brújula, Marco Polo y QR.
   Todo viaja cifrado (AES-GCM) por dos servidores MQTT públicos. La sala es un código tipo «ZORRA-7K3Q-M9XP».
   Hay un «árbitro» (el anfitrión, o quien le releve si desaparece) que guarda el estado de la partida
   en un mensaje retenido: así, si alguien recarga, vuelve a donde estaba. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmtT = ms => { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const COLORES = ['#ff5a1f', '#39d353', '#7fd6ff', '#ffd400', '#d8b4ff', '#ff7ab6', '#00e0c0', '#ffffff', '#ff9500', '#9fa8ff'];

  /* ------------------------------------------------------------------ textos con azufre ------------------------------------------------------------------ */
  const LEMAS = [
    'Pilla-pilla con GPS, brújula y Marco Polo. Sin mapa, sin piedad y con mucho azufre.',
    'El único deporte en el que mirar a la zorra a los ojos está desaconsejado por la OMS.',
    'Zorra del demonio próxima. Trae agua bendita, zapatillas y un cargador.',
    'Aprobado por 9 de cada 10 exorcistas. El décimo sigue corriendo.',
    'Juego de caza sostenible: ninguna zorra real ha sido molestada. Las del demonio, sí.'
  ];
  const BANDAS_CAZ = [
    { t: 'Frío polar', c: '#39d353', subs: ['Ni rastro de azufre. Huele a suavizante.', 'Aquí solo hay palomas y desesperanza.', 'La zorra está tan lejos que paga otro código postal.', 'Medidor de azufre: bostezando.'] },
    { t: 'Templado', c: '#ffd400', subs: ['Leve tufillo a azufre. Puede que sea el vecino.', 'Algo zorruno ha pasado por aquí hace poco.', 'Tu olfato infernal se despereza.', 'Huele a cerilla recién apagada.'] },
    { t: 'Caliente', c: '#ff9500', subs: ['Zorra del demonio próxima. Afina el oído.', 'El azufre ya se nota en los empastes.', 'Está cerca. Camina como si no supieras nada.', 'Silba algo religioso y sigue.'] },
    { t: 'Muy caliente', c: '#ff5a1f', subs: ['NO HAGAS CONTACTO VISUAL. Bueno, sí: es el juego.', 'El medidor de azufre echa humo.', 'Mira detrás de los árboles. Y de las personas.', 'Te está oyendo respirar. Respira menos.'] },
    { t: 'Quemando', c: '#ff1f3d', subs: ['¡Está aquí al lado! Mira detrás de ti. No, más detrás.', 'Azufre en estado gaseoso. Abre ventanas.', 'Si fuera un gato ya la habrías acariciado.', 'Distancia exorcizable. Prepara la cámara.'] },
    { t: '¡LA TIENES ENCIMA!', c: '#ff0033', subs: ['¡PULSA PILLADA! ¡YA! ¡QUE SE ESCAPA!', 'Está tan cerca que compartís oxígeno.', 'O es la zorra o es tu sombra. Pilla a las dos.', 'Medidor de azufre: REVENTADO.'] }
  ];
  const BANDAS_PRESA = [
    { t: 'Tranquila', c: '#39d353', subs: ['Nadie cerca. Ríete un poco, con maldad.', 'Los exorcistas están perdidos. Como siempre.', 'Hazte un café. Infernal, pero café.'] },
    { t: 'Te huelen', c: '#ffd400', subs: ['Alguien ha olido tu azufre. Echa desodorante.', 'Un exorcista se acerca sin saberlo.', 'Muévete con disimulo. Más disimulo que eso.'] },
    { t: 'Te buscan', c: '#ff9500', subs: ['Hay un cazador cerca. No hagas contacto visual.', 'Escóndete detrás de algo más ancho que tú.', 'Modo sigilo: activa tu zorra interior.'] },
    { t: 'Te pisan los talones', c: '#ff5a1f', subs: ['¡Muévete! Huele a agua bendita.', 'Los oyes rezar. Cambia de escondite.', 'Esto ya no es un paseo, es una huida.'] },
    { t: '¡CORRE!', c: '#ff1f3d', subs: ['¡CORRE, ZORRA, CORRE!', 'Lo tienes al lado. Haz como que eres una farola.', 'Respira por la nariz y reza al revés.'] },
    { t: '¡TE VEN!', c: '#ff0033', subs: ['Demasiado tarde. Enseña el QR con dignidad.', 'Te han visto. Corre en zigzag, como en las pelis.', 'Fin del camuflaje. Activa el modo drama.'] }
  ];
  const N = {
    inicioCaz: ['Que empiece la cacería. La zorra se esconde. No hagáis contacto visual, contad hasta {s} y rezad.', 'Zorra del demonio liberada. Repito: zorra del demonio liberada. Tenéis {s} segundos para arrepentiros.'],
    inicioPresa: ['Eres la zorra. Tienes {s} segundos para esconderte. Huele a azufre con discreción.', 'Te ha tocado ser la zorra del demonio. Corre. Y no te rías, que se oye.'],
    salida: ['¡A cazar! El medidor de azufre está activo.', '¡Tiempo! Salid a buscarla. Y no miréis directamente a sus ojos.'],
    bandaCaz: [null, 'Templado. Algo huele a azufre.', 'Caliente. Zorra del demonio próxima.', 'Muy caliente. No hagas contacto visual.', 'Quemando. Está aquí mismo.', '¡La tienes encima! ¡Pilla, pilla!'],
    bandaPresa: [null, null, 'Te buscan. Disimula.', 'Te pisan los talones.', '¡Corre!', '¡Te ven! Corre en zigzag.'],
    marco: ['¡Marco!', '¡Marco! Y que conteste la zorra.', '¡Marco! Se oye hasta en el purgatorio.'],
    marcoRecibido: ['Te han hecho Marco. Tu móvil ha cantado Polo. Lo siento, no lo siento.', 'Has gritado Polo. Bueno, tu móvil. Tú disimula.', 'Polo emitido. Ahora todos saben dónde estás. Corre.'],
    polo: ['¡Polo! Viene del {dir}, a unos {m} metros.', 'La zorra ha gritado Polo hacia el {dir}. Unos {m} metros. Qué poca vergüenza.', '¡Polo! Hacia el {dir}. Unos {m} metros. Corred, insensatos.'],
    poloSinGps: ['¡La zorra ha contestado Polo! Escucha bien de dónde viene.', 'Polo. Afina el oído: el sonido sale de su móvil.'],
    captura: ['{caz} ha exorcizado a {presa}. Que alguien traiga una fregona para el azufre.', '¡Pillada! {presa} cae ante {caz}. El infierno pierde un empleado.', '{caz} ha pillado a {presa}. Contacto visual confirmado.'],
    capturaPilla: ['¡{caz} ha pasado la maldición a {presa}! Ahora la lleva {presa}. Cuenta hasta diez.', '{presa} ya es la zorra del demonio. {caz} respira aliviado.'],
    capturaInf: ['{presa} ha sido infectado. Ya huele a azufre. Quedan {n} humanos.', '¡Mordisco infernal! {presa} se pasa al lado zorruno.'],
    minuto: ['Queda un minuto. La zorra ya está eligiendo canción para celebrarlo.', 'Último minuto. Si no la pilláis ahora, tendréis que pagar la cena.'],
    diez: ['Diez segundos.'],
    perdida: ['La zorra se ha escondido en el infierno. Sin señal. Probad con Marco.'],
    pausa: ['Pausa de seguridad. Nadie se mueve. Ni la zorra.'],
    reanudar: ['Se reanuda la cacería. El azufre vuelve a fluir.'],
    zona: ['Te estás saliendo de la zona. Ahí fuera no hay zorras, solo Hacienda.', 'Fuera de zona. Vuelve, que la zorra no va a ir a buscarte.'],
    veloz: ['¿Vas en patinete? Eso es trampa infernal.', 'Velocidad sospechosa. Si vas en coche, bájate y reza.'],
    carta: {
      niebla: ['{q} ha invocado niebla infernal. Radares cegados.'], brujula: ['{q} ha maldecido las brújulas. Que os vaya bonito.'],
      silencio: [null], senuelo: [null],
      agua: ['{q} ha lanzado agua bendita. A la zorra le pica todo.'], exorcismo: ['{q} ha recitado un exorcismo. El móvil de la zorra se va a chivar.'], detector: ['{q} ha encendido el detector de azufre de alta precisión.']
    }
  };
  const CARTAS = {
    niebla: { ic: '🌫️', n: 'Niebla', d: 60, z: true, txt: 'Ciega los radares de los cazadores 60 s' },
    senuelo: { ic: '🪆', n: 'Señuelo', d: 60, z: true, txt: 'Tu GPS miente 70 m durante 60 s' },
    brujula: { ic: '🌀', n: 'Brújula maldita', d: 45, z: true, txt: 'Las flechas de los cazadores giran 45 s' },
    silencio: { ic: '🤫', n: 'Silencio', d: 90, z: true, txt: 'Tu móvil no contesta Polo durante 90 s' },
    agua: { ic: '💧', n: 'Agua bendita', d: 6, z: false, txt: 'El móvil de la zorra suena como una sirena' },
    exorcismo: { ic: '✝️', n: 'Exorcismo', d: 8, z: false, txt: 'El móvil de la zorra grita «¡aquí estoy!»' },
    detector: { ic: '📡', n: 'Detector', d: 30, z: false, txt: 'Ves los metros exactos 30 s' }
  };

  /* ------------------------------------------------------------------ estado local ------------------------------------------------------------------ */
  let sala = null, K = null, temaE = '', temaV = '', bus = null, conectado = false;
  let off = 0, offOk = false;                         // diferencia con el reloj del árbitro
  const now = () => Date.now() + off;
  const yo = { id: '', nombre: '' };
  let E = null;                                       // estado de la partida (lo publica el árbitro)
  const vistos = new Map();                           // id → {nombre, visto, listo, gps, orden}
  const posiciones = new Map();                       // id → {lat, lon, acc, t}
  let miPos = null, rumbo = null, brujulaOk = false, gpsOk = false, preparado = false;
  let pantalla = 'portada', ordenVisto = 0;
  let pista = {};                                     // recorridos para la repetición: id → [[t, lat, lon]]
  let reaccionados = new Set();                       // capturas/cartas ya celebradas (también tras recargar)
  let primeraVez = true;

  const audio = ZDM.audio, voz = ZDM.voz;
  const fx = () => audio.fx;
  const vibrar = p => ZDM.vibrar(p, null);
  let toastT = 0;
  function toast(t, ms) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, ms || 3200); }
  let narrT = 0;
  function narrar(texto, op) {
    if (!texto) return;
    const el = $('narr'); el.textContent = texto; el.hidden = false; void el.offsetWidth;
    clearTimeout(narrT); narrT = setTimeout(() => { el.hidden = true; }, Math.max(3500, texto.length * 70));
    voz.decir(texto, op);
  }
  const plantilla = (t, o) => t && t.replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : ''));
  const nombreDe = id => { const j = E && E.jug && E.jug.find(x => x.id === id); return (j && j.nombre) || (vistos.get(id) || {}).nombre || 'Alguien'; };
  const colorDe = id => { const i = E && E.jug ? E.jug.findIndex(x => x.id === id) : -1; return COLORES[(i < 0 ? 0 : i) % COLORES.length]; };

  function ir(p) {
    pantalla = p;
    ['portada', 'crear', 'sala', 'juego', 'fin'].forEach(s => { $(s).hidden = s !== p; });
    window.scrollTo(0, 0);
  }

  /* ------------------------------------------------------------------ roles ------------------------------------------------------------------ */
  const enJuego = id => !!(E && E.jug && E.jug.some(j => j.id === id));
  const esZorra = id => !!(E && E.zorras && E.zorras.includes(id));
  const fuera = id => !!(E && E.fuera && E.fuera.includes(id));
  const esCazador = id => E.modo === 'clasica' ? !(esZorra(id) && !fuera(id)) : esZorra(id);
  const esPresa = id => enJuego(id) && !esCazador(id);
  const presas = () => (E.jug || []).map(j => j.id).filter(esPresa);
  const cazadores = () => (E.jug || []).map(j => j.id).filter(esCazador);
  function nombreRol(id) {
    if (!E || !enJuego(id)) return 'Espectador';
    if (E.modo === 'clasica') return esZorra(id) ? (fuera(id) ? 'Exorcizada ✝ (ahora cazas)' : 'ZORRA 🦊') : 'Exorcista ✝';
    if (E.modo === 'pilla') return esZorra(id) ? 'LA LLEVAS 🔥' : 'Humano';
    return esZorra(id) ? 'Zorra zombi 🧟' : 'Humano (de momento)';
  }
  const efectoActivo = c => E && (E.ef || []).some(e => e.c === c && now() < e.hasta && now() >= e.de);
  const efectoMio = c => E && (E.ef || []).some(e => e.c === c && e.q === yo.id && now() < e.hasta);
  const enCuenta = () => E && E.fase === 'juego' && now() < E.inicio + E.head;
  const congelado = id => E && ((E.cong && E.cong.id === id && now() < E.cong.hasta) || (enCuenta() && esCazador(id)));

  /* ------------------------------------------------------------------ red ------------------------------------------------------------------ */
  async function enviar(o) {
    if (!bus) return;
    o.id = yo.id; o.ts = now();
    bus.publicar(temaV, await ZDM.cripto.cifrar(K, o), false);
  }
  async function publicarEstado() {
    if (!bus || !E) return;
    E.ahora = now();
    bus.publicar(temaE, await ZDM.cripto.cifrar(K, E), true);
  }
  async function entrarSala(codigo) {
    sala = codigo;
    yo.id = sessionStorage.getItem('zdm-yo-' + sala) || Array.from(crypto.getRandomValues(new Uint8Array(6)), x => x.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem('zdm-yo-' + sala, yo.id);
    try { pista = JSON.parse(sessionStorage.getItem('zdm-pista-' + sala) || '{}'); } catch (e) { pista = {}; }
    try { reaccionados = new Set(JSON.parse(sessionStorage.getItem('zdm-vistos-' + sala) || '[]')); } catch (e) { reaccionados = new Set(); }
    history.replaceState(null, '', '#' + sala);
    K = await ZDM.cripto.derivar(sala);
    temaE = 'zdm/v2/' + K.tema + '/estado'; temaV = 'zdm/v2/' + K.tema + '/ev';
    vistos.set(yo.id, { nombre: yo.nombre, visto: Date.now(), listo: preparado, gps: gpsOk, orden: ordenVisto++ });
    bus = ZDM.bus([temaE, temaV], alMsg, v => { conectado = v; pintarRed(); if (v) hola(); });
    $('salaCod').textContent = sala;
    pintarQRSala();
    ir('sala');
    pintarSala();
    setTimeout(() => { if (!E && pantalla === 'sala') toast('Aún no hay noticias del anfitrión… ¿el portal sigue abierto?', 5000); }, 7000);
  }
  async function alMsg(texto, ret, tema) {
    const o = await ZDM.cripto.descifrar(K, texto);
    if (!o) return;
    if (tema === temaE) recibirEstado(o, ret); else recibirEv(o);
  }
  function hola() { enviar({ t: 'hola', nombre: yo.nombre, listo: preparado, gps: gpsOk }); }

  /* Estado: el árbitro manda. Se acepta si es más nuevo (n mayor) o es el latido del mismo árbitro. */
  function recibirEstado(o, ret) {
    if (!o || o.v !== 2) return;
    if (o.ahora && Math.abs(Date.now() - o.ahora) > 3 * 3600e3 && Math.abs(now() - o.ahora) > 3 * 3600e3) return;   // estado de hace más de 3 h: basura
    if (o.arb !== yo.id && o.ahora && (!ret || !offOk)) { off = o.ahora - Date.now(); offOk = offOk || !ret; }
    if (E && o.n < E.n) return;
    if (E && o.n === E.n && o.arb !== E.arb) return;
    const prev = E; E = o;
    if (E.arb === yo.id) ultimoEstado = Date.now(); else ultimoEstado = Date.now();
    procesar(prev);
  }
  let ultimoEstado = 0;

  function recibirEv(o) {
    if (!o || !o.id || typeof o.t !== 'string') return;
    if (o.ts && Math.abs(now() - o.ts) > 90000) return;   // mensaje rancio
    const v = vistos.get(o.id) || { orden: ordenVisto++ };
    v.visto = Date.now();
    if (o.t === 'hola') { v.nombre = String(o.nombre || 'Anónimo').slice(0, 18); v.listo = !!o.listo; v.gps = !!o.gps; }
    vistos.set(o.id, v);
    if (o.t === 'pos' && isFinite(o.lat) && isFinite(o.lon)) {
      posiciones.set(o.id, { lat: +o.lat, lon: +o.lon, acc: +o.acc || 30, t: Date.now() });
      v.gps = true;
      apuntar(o.id, o.lat, o.lon);
    }
    if (o.t === 'adios') vistos.delete(o.id);
    if (o.t === 'cerrar' && o.id !== yo.id && E && E.anf === o.id && pantalla === 'sala') toast('El anfitrión ha cerrado el portal. Que descanse en paz.', 6000);
    if (o.t === 'marco') alMarco(o);
    if (o.t === 'polo') alPolo(o);
    if (o.t === 'nop' && o.a === yo.id) { toast(o.m || 'El infierno dice que no', 5000); const f = fx(); if (f) f.blip(220, 0.3); }
    if (E && E.arb === yo.id) arbitrar(o);
    if (pantalla === 'sala') pintarSala();
  }

  /* ------------------------------------------------------------------ árbitro ------------------------------------------------------------------ */
  const soyArbitro = () => E && E.arb === yo.id;
  function cambiar(fn) {
    const prev = JSON.parse(JSON.stringify(E));
    fn(E); E.n++;
    publicarEstado();
    procesar(prev);
  }
  async function arbitrar(o) {
    if (o.t === 'hola' && E.fase === 'juego' && !enJuego(o.id)) {
      // Alguien llega tarde: entra como cazador (o como humano en pilla/infección).
      cambiar(e => {
        e.jug.push({ id: o.id, nombre: String(o.nombre || 'Anónimo').slice(0, 18) });
        if (e.modo === 'clasica' && e.cartas) e.mano[o.id] = [rnd(['agua', 'exorcismo', 'detector'])];
      });
    }
    if (o.t === 'marco' && E.fase === 'juego') cambiar(e => { e.marcos[o.id] = (e.marcos[o.id] || 0) + 1; });
    if (o.t === 'pausa' && E.fase === 'juego') {
      if (o.on && !E.pausa) cambiar(e => { e.pausa = { q: o.id, desde: now(), hasta: now() + 60000 }; });
      else if (!o.on && E.pausa) reanudar();
    }
    if (o.t === 'carta' && E.fase === 'juego' && !E.pausa) {
      const mano = E.mano[o.id] || [], c = o.c, info = CARTAS[c];
      if (!info || !mano.includes(c) || congelado(o.id) || enCuenta()) return;
      if (info.z !== esPresa(o.id)) return;
      cambiar(e => {
        e.mano[o.id] = mano.filter((x, i) => i !== mano.indexOf(c));
        e.ef.push({ c, q: o.id, de: now(), hasta: now() + info.d * 1000, ang: Math.random() * 360 });
        if (e.ef.length > 30) e.ef.shift();
      });
    }
    if (o.t === 'pillada' && E.fase === 'juego') {
      const no = m => enviar({ t: 'nop', a: o.id, m });
      if (E.pausa) return no('Estamos en pausa de seguridad. Ni el demonio pilla en pausa.');
      if (!esCazador(o.id) || !enJuego(o.id)) return no('Tú no cazas. Tú huyes. Lee tu papel.');
      if (congelado(o.id)) return no('Aún estás contando. Paciencia, que el infierno no tiene prisa.');
      const cand = o.presa ? [o.presa] : presas();
      const cur = ZDM.cripto.franja(now());
      let presa = null;
      for (const id of cand) {
        if (!esPresa(id)) continue;
        for (const f of [cur, cur - 1, cur - 2, cur + 1]) {
          const p = await ZDM.cripto.prueba(K, id, f);
          if ((o.firma && p.firma === o.firma) || (!o.firma && o.codigo && p.codigo === o.codigo)) { presa = id; break; }
        }
        if (presa) break;
      }
      if (!presa) return no(o.presa && !esPresa(o.presa) ? 'Esa ya no es una presa. Llegas tarde, exorcista.' : 'Código caducado o falso. La zorra se ríe en tu cara.');
      if (E.inm && E.inm.id === presa && now() < E.inm.hasta) return no('Inmunidad infernal: no se puede devolver la pillada tan rápido.');
      cambiar(e => {
        const t = now();
        e.caps.push({ caz: o.id, presa, t });
        if (e.modo === 'clasica') {
          e.fuera.push(presa);
          if (e.zorras.every(z => e.fuera.includes(z))) terminar(e, 'cazadores');
        } else if (e.modo === 'pilla') {
          e.tz[o.id] = (e.tz[o.id] || 0) + Math.max(0, t - (e.desde[o.id] || t));
          e.zorras = [presa]; e.desde[presa] = t;
          e.inm = { id: o.id, hasta: t + 30000 };
          e.cong = { id: presa, hasta: t + 10000 };
        } else {
          e.zorras.push(presa); e.desde[presa] = t;
          e.cong = { id: presa, hasta: t + 10000 };
          if (!e.jug.some(j => !e.zorras.includes(j.id))) terminar(e, 'zorras');
        }
      });
    }
  }
  function terminar(e, quien) {
    const t = now();
    if (e.modo === 'pilla') e.zorras.forEach(z => { e.tz[z] = (e.tz[z] || 0) + Math.max(0, t - (e.desde[z] || t)); });
    e.fase = 'fin'; e.gana = quien; e.acabo = t;
  }
  function reanudar() {
    cambiar(e => {
      const d = now() - e.pausa.desde;
      e.fin += d; if (e.cong) e.cong.hasta += d; if (e.inm) e.inm.hasta += d;
      e.ef.forEach(x => { if (x.hasta > e.pausa.desde) x.hasta += d; });
      e.pausa = null;
    });
  }
  let latido = 0;
  setInterval(() => {
    if (!E || !bus) return;
    if (soyArbitro()) {
      if (E.fase === 'juego') {
        if (E.pausa && now() >= E.pausa.hasta) reanudar();
        else if (!E.pausa && now() >= E.fin) cambiar(e => terminar(e, e.modo === 'clasica' ? 'zorras' : e.modo === 'pilla' ? 'tiempo' : 'humanos'));
      }
      if (Date.now() - latido > 5000) { latido = Date.now(); ultimoEstado = Date.now(); publicarEstado(); }
    } else if (E.fase === 'juego' && conectado && Date.now() - ultimoEstado > 12000) {
      // El árbitro calla: releva el primer jugador vivo por orden de llegada.
      const vivo = id => id === yo.id || (vistos.get(id) && Date.now() - vistos.get(id).visto < 10000);
      const sucesor = E.jug.map(j => j.id).find(vivo);
      if (sucesor === yo.id) {
        cambiar(e => { e.arb = yo.id; });
        toast('El árbitro ha desaparecido en el infierno. Ahora arbitras tú (sin cobrar).', 5000);
      }
      ultimoEstado = Date.now();
    }
  }, 1000);

  /* ------------------------------------------------------------------ reacciones al estado ------------------------------------------------------------------ */
  function guardarVistos() { try { sessionStorage.setItem('zdm-vistos-' + sala, JSON.stringify([...reaccionados].slice(-200))); } catch (e) {} }
  function procesar(prev) {
    const inicial = primeraVez; primeraVez = false;
    if (E.fase === 'sala') {
      if (pantalla !== 'sala') { ir('sala'); pararJuego(); }
      if (E.ultra && chk.sonido !== undefined && ultraMic === null && chk.sonar == null) activarUltra(true);   // pulsó «Preparar» antes de saber que había sonar
      if (E.ruleta && !inicial && (!prev || !prev.ruleta || prev.ruleta.n !== E.ruleta.n) && now() - E.ruleta.t < 6000) girarRuleta(E.ruleta);
      pintarSala(); return;
    }
    if (E.fase === 'juego') {
      const ronda = 'r' + E.ronda;
      if (pantalla !== 'juego') {
        if (!reaccionados.has(ronda)) { reaccionados.add(ronda); guardarVistos(); pista = {}; if (!inicial || now() < E.inicio + E.head) iniciarCuenta(); }
        ir('juego'); empezarJuego();
      }
      // capturas nuevas
      E.caps.forEach(c => {
        const key = 'c' + c.t + c.presa;
        if (reaccionados.has(key)) return;
        reaccionados.add(key); guardarVistos();
        if (!inicial) celebrarCaptura(c);
      });
      // cartas nuevas
      E.ef.forEach(x => {
        const key = 'e' + x.de + x.c + x.q;
        if (reaccionados.has(key)) return;
        reaccionados.add(key); guardarVistos();
        if (!inicial) alCarta(x);
      });
      // pausa
      const enPausa = !!E.pausa;
      if (prev && !!prev.pausa !== enPausa && !inicial) narrar(rnd(enPausa ? N.pausa : N.reanudar));
      $('pausaCapa').hidden = !enPausa;
      if (enPausa) $('pausaTxt').textContent = 'La ha pedido ' + nombreDe(E.pausa.q) + '. Nadie se mueve, nadie pilla, nadie mira a la zorra.';
      // cambio de rol
      if (prev && prev.fase === 'juego' && !inicial) {
        const antes = prev.zorras.includes(yo.id), ahora = esZorra(yo.id);
        if (!antes && ahora && E.modo !== 'clasica') { vibrar([400, 100, 400, 100, 800]); cuentaRol(); }
      }
      pintarCartas(); pintarMarcador();
      return;
    }
    if (E.fase === 'fin') {
      if (pantalla !== 'fin') { pararJuego(); mostrarFin(inicial); }
    }
  }

  /* ------------------------------------------------------------------ portada / crear ------------------------------------------------------------------ */
  $('lemaCaza').textContent = rnd(LEMAS);
  $('nombre').value = localStorage.getItem('zdm-nombre') || '';
  function leerNombre() {
    const n = $('nombre').value.trim().slice(0, 18);
    if (!n) { $('nombre').focus(); toast('Ponte un nombre. «Exorcista anónimo» ya está cogido.'); return false; }
    yo.nombre = n; localStorage.setItem('zdm-nombre', n);
    audio.desbloquear();
    return true;
  }
  document.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => ir(b.dataset.ir));
  $('bCrear').onclick = () => { if (leerNombre()) ir('crear'); };
  // En casa el GPS no sirve: el sonar se marca solo.
  document.querySelectorAll('input[name=lugar]').forEach(r => r.addEventListener('change', () => { if (r.checked && r.value === 'casa') $('optUltra').checked = true; }));
  $('bCrearSala').onclick = async () => {
    const val = n => (document.querySelector('input[name="' + n + '"]:checked') || {}).value;
    const codigo = ZDM.nuevaSala();
    await entrarSala(codigo);
    E = {
      v: 2, n: 1, fase: 'sala', anf: yo.id, arb: yo.id,
      modo: val('modo'), lugar: val('lugar'), dur: +val('dur'),
      cartas: $('optCartas').checked, varias: $('optVarias').checked, ultra: $('optUltra').checked, ronda: 0
    };
    publicarEstado(); procesar(null);
  };
  function unirse(texto) {
    const c = ZDM.normalizarSala(texto);
    if (!c) { toast('Ese código no huele a zorra. Son 8 letras y números, tipo ZORRA-7K3Q-M9XP.'); return; }
    if (leerNombre()) entrarSala(c);
  }
  $('bCodigo').onclick = () => unirse($('codigo').value);
  $('codigo').addEventListener('keydown', e => { if (e.key === 'Enter') unirse($('codigo').value); });
  $('bEntrar').onclick = () => unirse(location.hash);

  /* ------------------------------------------------------------------ sala de espera ------------------------------------------------------------------ */
  const urlSala = () => location.href.split('#')[0] + '#' + sala;
  function qrSvg(texto, etiqueta) {
    if (typeof qrcode !== 'function') return '';
    const qr = qrcode(0, 'M'); qr.addData(texto); qr.make();
    const n = qr.getModuleCount(), q = 3, s = n + q * 2;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + (c + q) + ' ' + (r + q) + 'h1v1h-1z';
    return '<svg viewBox="0 0 ' + s + ' ' + s + '" role="img" aria-label="' + etiqueta + '" shape-rendering="crispEdges"><rect width="' + s + '" height="' + s + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }
  function pintarQRSala() { $('qrSala').innerHTML = qrSvg(urlSala(), 'Código QR para unirse a la sala'); }
  $('bInvitar').onclick = async () => {
    const url = urlSala();
    try { if (navigator.share) { await navigator.share({ title: 'Caza a la Zorra del Demonio', text: '😈 Te invito a cazar a la zorra del demonio. Sala ' + sala + '. Trae agua bendita.', url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); toast('Enlace copiado. Pégalo en el grupo y que tiemblen.'); } catch (e) { toast(url, 8000); }
  };
  const MODOS_TXT = { clasica: 'Caza clásica', pilla: 'Pilla-pilla infernal', infeccion: 'Infección' };
  const LUGAR_TXT = { casa: 'en casa (sin GPS)', parque: 'en el parque (300 m)', barrio: 'por el barrio (800 m)' };
  function vivoEnSala(id) { const v = vistos.get(id); return id === yo.id || (v && Date.now() - v.visto < 12000); }
  function pintarSala() {
    if (pantalla !== 'sala') return;
    const ids = [...vistos.keys()].sort((a, b) => vistos.get(a).orden - vistos.get(b).orden);
    $('nJug').textContent = ids.filter(vivoEnSala).length;
    const casa = E && E.lugar === 'casa';
    $('listaJug').replaceChildren(...ids.map(id => {
      const v = vistos.get(id), li = document.createElement('li');
      const sem = !vivoEnSala(id) ? '🔴' : (v.listo && (v.gps || casa)) ? '🟢' : '🟡';
      const nom = document.createElement('span'); nom.className = 'nom'; nom.textContent = (id === yo.id ? yo.nombre + ' (tú)' : v.nombre || '…');
      const ext = document.createElement('span'); ext.className = 'ext';
      ext.textContent = (E && E.anf === id ? '👑 ' : '') + (!vivoEnSala(id) ? 'en el limbo' : !v.listo ? 'sin preparar' : (!v.gps && !casa) ? 'sin GPS' : 'listo');
      li.append(sem, nom, ext); return li;
    }));
    if (E) {
      $('salaModo').textContent = MODOS_TXT[E.modo] + ' ' + LUGAR_TXT[E.lugar] + ', ' + E.dur + ' min.';
      const anf = E.anf === yo.id;
      $('panelAnf').hidden = !anf; $('esperaTxt').hidden = anf;
      if (anf) {
        const sel = $('elegirZorra'), elegido = sel.value;
        const ops = ids.filter(vivoEnSala).map(id => { const o = document.createElement('option'); o.value = id; o.textContent = id === yo.id ? yo.nombre + ' (tú)' : vistos.get(id).nombre || '…'; return o; });
        const az = document.createElement('option'); az.value = ''; az.textContent = 'Que lo decida el infierno (al azar)';
        sel.replaceChildren(az, ...ops); sel.value = ops.some(o => o.value === elegido) ? elegido : '';
        $('bEmpezar').disabled = ids.filter(vivoEnSala).length < 2;
        $('bEmpezar').textContent = ids.filter(vivoEnSala).length < 2 ? 'Esperando a más exorcistas…' : 'Empezar la cacería';
      }
    }
  }
  setInterval(() => { if (pantalla === 'sala') { hola(); pintarSala(); } }, 4000);
  $('bSalir').onclick = () => salir();
  async function salir() {
    if (bus) {
      if (E && E.anf === yo.id && E.fase === 'sala') { await enviar({ t: 'cerrar' }); bus.publicar(temaE, '', true); }
      else await enviar({ t: 'adios' });
      setTimeout(() => { bus.cerrar(); location.href = location.pathname; }, 300);
    } else location.href = location.pathname;
  }

  /* Ruleta infernal: el anfitrión la lanza y todos los móviles giran a la vez y paran en la misma persona. */
  $('bRuleta').onclick = () => {
    if (!soyArbitro() && E.anf !== yo.id) return;
    audio.desbloquear();
    const ids = [...vistos.keys()].filter(vivoEnSala).sort((a, b) => vistos.get(a).orden - vistos.get(b).orden);
    if (ids.length < 2) { toast('Una ruleta con una sola persona es un espejo.'); return; }
    const id = rnd(ids);
    cambiar(e => { e.ruleta = { n: ((e.ruleta && e.ruleta.n) || 0) + 1, id, nombres: ids.map(i => i === yo.id ? yo.nombre : vistos.get(i).nombre || '…'), t: now() + 400 }; });
  };
  const RULETA_SUB = ['Consultando con Satanás…', 'Agitando los huesos…', 'Leyendo el azufre…', 'Preguntando a la ouija…', 'Sacrificando una galleta…'];
  let ruletaGirando = 0;
  function girarRuleta(r) {
    const n = r.n; ruletaGirando = n;
    const capa = $('ruleta'), nom = $('ruletaNom');
    const nombreGan = r.id === yo.id ? yo.nombre : (vistos.get(r.id) || {}).nombre || 'Alguien';
    capa.classList.remove('fin'); capa.hidden = false; $('ruletaFin').textContent = ''; $('ruletaSub').textContent = rnd(RULETA_SUB);
    const f = fx(); voz.decir('Ruleta infernal. Que el infierno decida.', { cortar: true });
    const fin = r.t + 5200;
    let ult = '', paso = 70;
    const tic = () => {
      if (ruletaGirando !== n) return;
      if (now() >= fin) {
        nom.textContent = nombreGan;
        capa.classList.add('fin');
        const yoMismo = r.id === yo.id;
        $('ruletaFin').textContent = yoMismo ? '¡ERES TÚ! Eres la zorra del demonio. Disimula.' : '¡ES LA ZORRA DEL DEMONIO! No hagas contacto visual.';
        $('ruletaSub').textContent = 'El Infierno ha hablado:';
        if (f) { f.campana(3); setTimeout(() => f.risa(), 600); }
        vibrar(yoMismo ? [300, 100, 300, 100, 800] : [200, 80, 200]);
        voz.decir('El Infierno ha hablado. ' + (yoMismo ? 'Eres tú. Eres la zorra del demonio.' : nombreGan + ' es la zorra del demonio.'));
        if (E.anf === yo.id) { pintarSala(); $('elegirZorra').value = r.id; }
        setTimeout(() => { if (ruletaGirando === n) capa.hidden = true; }, 4200);
        return;
      }
      let s; do { s = rnd(r.nombres); } while (r.nombres.length > 1 && s === ult);
      ult = s; nom.textContent = s;
      if (f) f.blip(500 + Math.random() * 400, 0.06);
      const queda = fin - now();
      paso = queda < 1500 ? 380 : queda < 2800 ? 200 : queda < 4000 ? 120 : 70;
      setTimeout(tic, Math.min(paso, Math.max(20, queda)));
    };
    setTimeout(tic, Math.max(0, r.t - now()));
  }

  $('bEmpezar').onclick = () => {
    if (!soyArbitro() && E.anf !== yo.id) return;
    audio.desbloquear();
    const ids = [...vistos.keys()].filter(vivoEnSala).sort((a, b) => vistos.get(a).orden - vistos.get(b).orden);
    if (ids.length < 2) { toast('Hacen falta al menos dos: una zorra y alguien con fe.'); return; }
    const elegida = $('elegirZorra').value;
    const barajar = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
    let zorras = elegida && ids.includes(elegida) ? [elegida] : [rnd(ids)];
    if (E.modo === 'clasica' && E.varias && ids.length >= 6) zorras.push(rnd(ids.filter(i => !zorras.includes(i))));
    const casa = E.lugar === 'casa';
    const head = (E.modo === 'clasica' ? (casa ? 30 : 60) : (casa ? 10 : 20)) * 1000;
    const inicio = now() + 6000;
    const mano = {};
    if (E.modo === 'clasica' && E.cartas) ids.forEach(id => {
      mano[id] = zorras.includes(id) ? barajar(['niebla', 'senuelo', 'brujula', 'silencio']).slice(0, 2) : [rnd(['agua', 'exorcismo', 'detector'])];
      if (casa) mano[id] = mano[id].filter(c => c !== 'senuelo' && c !== 'detector');
    });
    // Centro de la zona: la media de las posiciones frescas.
    const ps = ids.map(id => id === yo.id ? miPos : posiciones.get(id)).filter(p => p && (!p.t || Date.now() - p.t < 60000));
    const centro = !casa && ps.length ? { lat: ps.reduce((s, p) => s + p.lat, 0) / ps.length, lon: ps.reduce((s, p) => s + p.lon, 0) / ps.length } : null;
    const desde = {}; if (E.modo !== 'clasica') zorras.forEach(z => { desde[z] = inicio + head; });
    cambiar(e => Object.assign(e, {
      fase: 'juego', arb: yo.id, ronda: (e.ronda || 0) + 1,
      jug: ids.map(id => ({ id, nombre: id === yo.id ? yo.nombre : vistos.get(id).nombre || 'Anónimo' })),
      zorras, fuera: [], caps: [], ef: [], mano, marcos: {}, tz: {}, desde, inm: null, cong: null, pausa: null,
      inicio, head, fin: inicio + head + e.dur * 60000, centro, radio: e.lugar === 'barrio' ? 800 : 300, gana: null
    }));
  };

  /* ------------------------------------------------------------------ preparar el móvil ------------------------------------------------------------------ */
  const chk = {};
  const CHK = [
    ['sonido', '🔊', 'Sonido', 'Si no suena, sube el volumen y quita el modo silencio.'],
    ['sonar', '🦇', 'Sonar de azufre (oído de murciélago)', 'Este móvil no oye bien los pitidos: tira de MARCO y de orejas. Prueba a quitar la funda.'],
    ['voz', '🗣️', 'Voz del narrador', 'Sin voz: el narrador escribirá abajo, como un subtítulo.'],
    ['brujula', '🧭', 'Brújula', 'Sin brújula: la flecha dirá «hacia el norte, sur…» en texto. Usa MARCO.'],
    ['gps', '📍', 'Ubicación', 'Actívala en Ajustes → Privacidad → Localización → navegador.'],
    ['camara', '📷', 'Cámara (para pillar)', 'Sin cámara podrás teclear el código de 4 cifras.'],
    ['pantalla', '💡', 'Pantalla siempre encendida', 'Si se apaga, baja el brillo y mantenla despierta tú.'],
    ['vibracion', '📳', 'Vibración', 'iPhone vibra poco en web: confía en el sonido.']
  ];
  function pintarChecklist() {
    [$('checklist'), $('checklist2')].forEach(ul => {
      ul.hidden = false;
      ul.replaceChildren(...CHK.filter(([k]) => k !== 'sonar' || (E && E.ultra)).map(([k, ic, nom, ayuda]) => {
        const li = document.createElement('li'), st = chk[k];
        const icono = document.createElement('span'); icono.textContent = st === true ? '✅' : st === false ? '⚠️' : '⏳';
        const b = document.createElement('b'); b.textContent = ic + ' ' + nom;
        li.append(icono, b);
        if (st === false) { const sm = document.createElement('small'); sm.textContent = ayuda; li.append(sm); }
        if (k === 'sonido' && st != null) {
          const acc = document.createElement('div'); acc.className = 'acc';
          const pb = document.createElement('button'); pb.type = 'button'; pb.textContent = '¿Se oye? Probar';
          pb.onclick = () => { audio.desbloquear(); const f = fx(); if (f) f.polo(0.8); };
          acc.append(pb); li.append(acc);
        }
        return li;
      }));
    });
  }
  async function preparar() {
    // Todo lo que necesita un toque va primero y sin esperas (iPhone es tiquismiquis).
    chk.sonido = audio.desbloquear();
    voz.cebar(rnd(['Móvil preparado. Que Dios nos pille confesados.', 'Medidor de azufre calibrado.', 'Listo. No hagas contacto visual.']));
    chk.voz = !!window.speechSynthesis;
    vibrar([60, 60, 120]); chk.vibracion = !!(navigator.vibrate || window.ZorroApp);
    const pMov = ZDM.sensores.permisosMovimiento();
    const pCam = navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(s => { s.getTracks().forEach(t => t.stop()); return true; }, () => false) : Promise.resolve(false);
    if (E && E.ultra) activarUltra(true);
    arrancarGps();
    chk.pantalla = await ZDM.sensores.pantallaEncendida();
    pintarChecklist();
    const p = await pMov;
    arrancarBrujula(p.brujula);
    chk.camara = await pCam;
    pintarChecklist();
    setTimeout(() => { chk.brujula = brujulaOk; chk.gps = gpsOk || (E && E.lugar === 'casa') || false; pintarChecklist(); preparado = true; if (vistos.get(yo.id)) vistos.get(yo.id).listo = true; hola(); pintarSala(); }, 3500);
  }
  $('bPreparar').onclick = preparar;
  $('bPreparar2').onclick = preparar;

  let gpsArrancado = false, brujula = null;
  function arrancarGps() {
    if (gpsArrancado) return; gpsArrancado = true;
    const r = ZDM.sensores.gps(p => {
      miPos = p; gpsOk = true; chk.gps = true;
      const v = vistos.get(yo.id); if (v) v.gps = true;
    }, () => { chk.gps = false; gpsArrancado = false; pintarChecklist(); }, { maxAcc: 60 });
    if (r === false) chk.gps = false;
  }
  function arrancarBrujula(permiso) {
    if (brujula || !permiso) { if (!permiso) chk.brujula = false; return; }
    brujula = ZDM.sensores.brujula(g => { rumbo = g; brujulaOk = true; chk.brujula = true; });
  }
  // Envío de posición: cada 2 s en partida, cada 4 s en la sala (para centrar la zona).
  let ultPos = 0, senueloAng = null;
  setInterval(() => {
    if (!bus || !miPos || (E && E.lugar === 'casa')) return;
    const enPartida = E && E.fase === 'juego';
    if (!enPartida && pantalla !== 'sala') return;
    if (Date.now() - ultPos < (enPartida ? 2000 : 4000)) return;
    ultPos = Date.now();
    let p = { lat: miPos.lat, lon: miPos.lon };
    const sen = enPartida && (E.ef || []).find(e => e.c === 'senuelo' && e.q === yo.id && now() < e.hasta);
    if (sen) p = desplazar(p, sen.ang, 70);
    enviar({ t: 'pos', lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6), acc: Math.round(miPos.acc) });
  }, 500);
  function desplazar(p, ang, m) {
    const R = 6371000, a = ang * Math.PI / 180;
    return { lat: p.lat + (m * Math.cos(a) / R) * 180 / Math.PI, lon: p.lon + (m * Math.sin(a) / (R * Math.cos(p.lat * Math.PI / 180))) * 180 / Math.PI };
  }
  function apuntar(id, lat, lon) {
    if (!E || E.fase !== 'juego' || now() < E.inicio) return;
    const a = pista[id] || (pista[id] = []);
    const t = now(), u = a[a.length - 1];
    if (u && t - u[0] < 4000) return;
    a.push([t, +(+lat).toFixed(6), +(+lon).toFixed(6)]);
  }
  setInterval(() => { if (sala && E && E.fase === 'juego') try { sessionStorage.setItem('zdm-pista-' + sala, JSON.stringify(pista)); } catch (e) {} }, 15000);

  /* ------------------------------------------------------------------ partida ------------------------------------------------------------------ */
  let bucleJ = 0, ultBanda = -1, subT = 0, errFlecha = 0, errT = 0, avisoZona = 0, avisoVel = 0, rapido = 0, minutoDicho = false, diezDicho = false, perdidaDicha = false;
  let marcoHasta = 0, poloInfo = null, detectorHasta = 0;
  function empezarJuego() {
    if (bucleJ) return;
    ultBanda = -1; minutoDicho = false; diezDicho = false; perdidaDicha = false;
    audio.desbloquear();
    ZDM.sensores.pantallaEncendida();
    if (E.lugar !== 'casa') arrancarGps();
    if (window.ZorroApp && ZorroApp.ble) try { ZorroApp.ble(yo.id.slice(0, 8)); $('bleTxt').hidden = false; $('bleTxt').textContent = '📶 Bluetooth activo: los móviles con la app se huelen entre sí hasta unos 15 m.'; } catch (e) {}
    $('ultraCaja').hidden = !E.ultra;
    if (E.ultra && esCazador(yo.id) && ultraMic === null) activarUltra(true);
    if (E.ultra && esPresa(yo.id) && ultraMic) activarUltra(false);   // la zorra pita, no escucha
    if (E.ultra && esPresa(yo.id)) toast('🦇 Sonar activo: sube el volumen a tope. Tu móvil pitará casi en silencio (los perros no opinan igual).', 6000);
    bucleJ = setInterval(tick, 250);
    tick();
  }
  function pararJuego() {
    clearInterval(bucleJ); bucleJ = 0;
    cerrarEscaner(); $('bolsillo').hidden = true; $('pausaCapa').hidden = true; $('cuenta').hidden = true; $('infierno').hidden = true;
    document.body.classList.remove('quemas');
    if (sirena) { sirena.parar(); sirena = null; }
    activarUltra(false);
    if (window.ZorroApp && ZorroApp.ble) try { ZorroApp.ble(''); } catch (e) {}
  }
  function iniciarCuenta() {
    const presa = esPresa(yo.id), s = Math.round(E.head / 1000);
    narrar(plantilla(rnd(presa ? N.inicioPresa : N.inicioCaz), { s }));
    vibrar(presa ? [200, 100, 200, 100, 600] : 200);
  }
  function cuentaRol() {
    const txt = E.modo === 'pilla' ? '¡La llevas! Cuenta hasta diez y pasa la maldición.' : '¡Te han infectado! Ya eres zorra zombi. Cuenta hasta diez y muerde.';
    narrar(txt); const f = fx(); if (f) f.risa();
  }
  function bandaDe(nivel) { return nivel >= 92 ? 5 : nivel >= 75 ? 4 : nivel >= 55 ? 3 : nivel >= 35 ? 2 : nivel >= 15 ? 1 : 0; }
  const nivelDe = d => clamp(100 * (1 - Math.log(Math.max(d, 5) / 5) / Math.log(50)), 0, 100);
  function masCercano(ids) {
    if (!miPos) return null;
    let mejor = null;
    ids.forEach(id => {
      if (id === yo.id) return;
      const p = posiciones.get(id);
      if (!p || Date.now() - p.t > 30000) return;
      const d = ZDM.geo.distancia(miPos, p);
      if (!mejor || d < mejor.d) mejor = { id, d, p };
    });
    return mejor;
  }
  let bleVistos = new Map();
  // Bluetooth (app Android): de -95 dBm (nada) a -50 dBm (pegados), suavizado porque la señal baila mucho.
  window.zdmBle = (h, rssi) => {
    h = String(h).toLowerCase();
    const n = clamp((+rssi + 95) / 45 * 100, 0, 100), prev = bleVistos.get(h);
    const suave = prev && Date.now() - prev.t < 6000 ? prev.suave * 0.7 + n * 0.3 : n;
    bleVistos.set(h, { rssi: +rssi, t: Date.now(), suave });
  };
  window.zdmTecla = t => { if (t === 'up' && E && E.fase === 'juego' && esCazador(yo.id)) $('bMarco').click(); };
  /* Sonar de azufre: cada presa pita en su frecuencia (casi inaudible); los cazadores escuchan todas.
     Las paredes frenan el sonido: si se oye, está en tu habitación o en la de al lado. */
  const SONAR_F = [18500, 19000, 18000, 19500];
  const frecDe = id => SONAR_F[Math.max(0, presas().indexOf(id)) % SONAR_F.length];
  let ultraMic = null, ultraEmisor = 0, sonarAuto = null;
  const sonarHist = SONAR_F.map(() => []), sonarSuave = SONAR_F.map(() => 0);
  function alOirSonar(v) {
    v.forEach((db, i) => { const h = sonarHist[i]; h.push(db); if (h.length > 16) h.shift(); });
    if (sonarAuto) sonarAuto.max = Math.max(sonarAuto.max, v[0]);
  }
  function sonarNivel(id) {
    const i = SONAR_F.indexOf(frecDe(id)), h = sonarHist[i];
    if (h.length < 8) return null;
    const pico = h.slice().sort((a, b) => b - a)[2];     // el tercer más alto: el pitido dura más que un chasquido
    const n = clamp((pico - 9) / 32 * 100, 0, 100);
    sonarSuave[i] = sonarSuave[i] * 0.75 + n * 0.25;
    return sonarSuave[i];
  }
  function proximidad() {
    let mejor = null;
    presas().forEach(id => {
      const b = bleVistos.get(id.slice(0, 8));
      if (b && Date.now() - b.t < 6000 && (!mejor || b.suave > mejor.nivel)) mejor = { id, nivel: b.suave, fuente: 'ble' };
      if (ultraMic) { const s = sonarNivel(id); if (s != null && (!mejor || s > mejor.nivel)) mejor = { id, nivel: s, fuente: 'sonar' }; }
    });
    return mejor;
  }
  function pintarFuente(prox, nivelGps) {
    const el = $('fuenteJ');
    if (!prox || (nivelGps != null && prox.nivel < nivelGps)) { el.hidden = true; return; }
    el.hidden = false;
    const n = prox.nivel;
    el.textContent = prox.fuente === 'ble'
      ? '📶 Bluetooth: ' + (n > 85 ? '¡a un par de metros! Huele a azufre fresco.' : n > 55 ? 'a pocos metros. Las paredes engañan, ella también.' : 'anda por la zona, o eso dice la antena.')
      : n < 8 ? '🦇 Sonar: silencio absoluto. No está en esta habitación (o se ha comido el móvil).'
      : '🦇 Sonar: ' + (n > 80 ? '¡está en ESTA habitación, muy cerca! No hagas contacto visual.' : n > 45 ? 'está en esta habitación o en la de al lado.' : 'se oye flojito: habitación de al lado, armario o ultratumba.') + ' Gira despacio: tu cuerpo tapa el pitido y te chiva la dirección.';
  }
  function nivelCaz(nivel) {
    const banda = bandaDe(nivel);
    pintarTubo('J', nivel, banda, BANDAS_CAZ);
    if (banda !== ultBanda) {
      if (banda > ultBanda && ultBanda >= 0) { narrar(N.bandaCaz[banda]); vibrar(banda >= 4 ? [200, 80, 200, 80, 200] : 120); const f = fx(); if (f) f.blip(400 + banda * 160, 0.2); }
      ultBanda = banda;
    }
    return banda;
  }

  let capturaApp = null;   // en la app de Android, volumen + = ¡MARCO! (solo cazadores en partida)
  setInterval(() => {
    const q = !!(E && E.fase === 'juego' && yo && esCazador(yo.id));
    if (q !== capturaApp && window.ZorroApp && ZorroApp.captura) { capturaApp = q; try { ZorroApp.captura(q); } catch (e) {} }
  }, 1000);

  function tick() {
    if (!E || E.fase !== 'juego') return;
    const t = now(), casa = E.lugar === 'casa', soyPresa = esPresa(yo.id), cong = congelado(yo.id);
    // Reloj
    const resta = E.pausa ? E.fin - E.pausa.desde : E.fin - t;
    const enCuentaYa = t < E.inicio + E.head;
    $('reloj').textContent = t < E.inicio ? fmtT(E.dur * 60000) : enCuentaYa ? fmtT(E.inicio + E.head - t) : fmtT(resta);
    if (E.pausa) $('pausaReloj').textContent = fmtT(E.pausa.hasta - t);
    if (!enCuentaYa && !E.pausa) {
      if (resta < 60000 && !minutoDicho) { minutoDicho = true; narrar(rnd(N.minuto)); const f = fx(); if (f) f.campana(2); }
      if (resta < 10500 && !diezDicho) { diezDicho = true; narrar('Diez segundos.'); }
    }
    // Cuenta atrás (al empezar, o la zorra nueva en pilla/infección)
    const cuentaHasta = t < E.inicio ? E.inicio : enCuentaYa ? E.inicio + E.head : (E.cong && E.cong.id === yo.id && t < E.cong.hasta) ? E.cong.hasta : 0;
    if (cuentaHasta && !E.pausa) {
      $('cuenta').hidden = false;
      const s = Math.ceil((cuentaHasta - t) / 1000);
      if ($('cuentaN').textContent !== String(s)) { $('cuentaN').textContent = s; const f = fx(); if (f && s <= 5) f.blip(s === 1 ? 1320 : 660, 0.2); }
      $('cuentaTxt').textContent = t < E.inicio ? (soyPresa ? 'Eres la zorra. Prepárate para correr.' : 'Preparad las cruces…')
        : cong ? (soyPresa ? '' : 'Cierra los ojos y cuenta. No hagas contacto visual. Ni de reojo.') : '¡CORRE A ESCONDERTE! Los exorcistas están contando.';
      if (cuentaHasta - t < 300 && !$('cuenta').dataset.dicho) { $('cuenta').dataset.dicho = '1'; if (!soyPresa && t >= E.inicio) narrar(rnd(N.salida)); }
    } else { $('cuenta').hidden = true; delete $('cuenta').dataset.dicho; }

    $('rolTxt').textContent = nombreRol(yo.id);
    $('rolTxt').classList.toggle('zorra', esZorra(yo.id) && !fuera(yo.id));
    $('vCaz').hidden = soyPresa; $('vPresa').hidden = !soyPresa;
    $('estadoRed').textContent = (conectado ? '🟢 Conectado' : '🔴 Sin conexión: reintentando…') + ' · árbitro: ' + (soyArbitro() ? 'tú' : nombreDe(E.arb)) + (miPos && !casa ? ' · GPS ±' + Math.round(miPos.accReal || miPos.acc) + ' m' : '');

    // Seguridad: zona y velocidad
    if (miPos && E.centro && !casa) {
      const dz = ZDM.geo.distancia(miPos, E.centro);
      if (dz > E.radio && Date.now() - avisoZona > 30000) { avisoZona = Date.now(); narrar(rnd(N.zona)); vibrar([300, 200, 300]); }
      if (miPos.vel > 4.2) rapido++; else rapido = Math.max(0, rapido - 1);
      if (rapido > 40 && Date.now() - avisoVel > 60000) { avisoVel = Date.now(); narrar(rnd(N.veloz)); }
    }
    // Ultrasonido
    if (E.ultra && !soyPresa && ultraMic === null && $('optUltraLocal').checked) activarUltra(true);
    if (E.ultra && soyPresa && !enCuentaYa && !E.pausa && Date.now() - ultraEmisor > 1200) { ultraEmisor = Date.now(); const f = fx(); if (f) f.ultrasonido(700, frecDe(yo.id), 0.4); }

    if (soyPresa) tickPresa(t, casa); else tickCazador(t, casa, cong);
  }

  function pintarTubo(pre, nivel, banda, B) {
    const b = B[banda];
    document.documentElement.style.setProperty('--c', b.c);
    document.documentElement.style.setProperty('--g', (nivel / 100).toFixed(2));
    $('relleno' + pre).style.height = nivel + '%';
    $('relleno' + pre).parentNode.style.setProperty('--h', $('relleno' + pre).parentNode.clientHeight + 'px');
    $('tubo' + pre).setAttribute('aria-valuenow', Math.round(nivel));
    $('banda' + pre).textContent = b.t;
    if (Date.now() - subT > 7000 || banda !== ultBanda) { subT = Date.now(); $('sub' + pre).textContent = rnd(b.subs); }
  }

  function tickCazador(t, casa, cong) {
    $('bMarco').disabled = Date.now() < marcoHasta || cong || !!E.pausa;
    const cd = (casa ? 20 : 45) * 1000;
    $('bMarco').querySelector('i').style.width = Date.now() < marcoHasta ? (100 * (1 - (marcoHasta - Date.now()) / cd)) + '%' : '0';
    $('bPillada').disabled = cong || !!E.pausa;
    const flecha = $('flecha');
    if (efectoActivo('niebla')) {
      $('brujulaJ').hidden = casa; $('fuenteJ').hidden = true;
      document.documentElement.style.setProperty('--c', '#9a9a9a');
      $('bandaJ').textContent = 'NIEBLA INFERNAL'; $('subJ').textContent = 'La zorra ha soltado niebla. No se ve ni el azufre.';
      $('rellenoJ').style.height = (40 + 30 * Math.sin(t / 300)) + '%'; flecha.style.opacity = '0.15'; $('distJ').hidden = true;
      return;
    }
    const prox = proximidad();
    if (casa) {
      const polo = poloInfo && Date.now() < poloInfo.hasta;
      $('brujulaJ').hidden = true; $('distJ').hidden = true;
      if (prox) {
        nivelCaz(prox.nivel); pintarFuente(prox, null);
        if (polo) { $('bandaJ').textContent = '¡POLO!'; $('subJ').textContent = 'Escucha: el grito sale de su móvil.'; }
        return;
      }
      $('fuenteJ').hidden = true;
      $('bandaJ').textContent = polo ? '¡POLO!' : 'Modo casa';
      $('subJ').textContent = polo ? 'Escucha: el grito sale de su móvil.' : E.ultra ? 'Activa el oído de murciélago (⚙️) para el sonar. Mientras, MARCO y orejas.' : 'Sin radar: usa MARCO y las orejas. La zorra no puede no contestar.';
      $('rellenoJ').style.height = '0';
      return;
    }
    $('brujulaJ').hidden = false;
    flecha.style.opacity = '1';
    const obj = masCercano(presas());
    let objetivo = obj;
    if (poloInfo && Date.now() < poloInfo.hasta && poloInfo.p) objetivo = { id: poloInfo.id, p: poloInfo.p, d: ZDM.geo.distancia(miPos || poloInfo.p, poloInfo.p), polo: true };
    if ((!objetivo || !miPos) && prox && prox.nivel > 2) {
      nivelCaz(prox.nivel); pintarFuente(prox, null);
      flecha.style.opacity = '0.15'; $('distJ').hidden = true; $('brujulaTxt').textContent = 'Sin GPS, pero el oído no falla.';
      return;
    }
    if (!objetivo || !miPos) {
      $('fuenteJ').hidden = true;
      $('bandaJ').textContent = !miPos ? 'Sin GPS' : 'En el infierno';
      $('subJ').textContent = !miPos ? 'Buscando satélites… o demonios. Sal a cielo abierto.' : 'La zorra se ha escondido en el infierno (no llega su señal). Prueba con MARCO.';
      $('rellenoJ').style.height = '0'; $('brujulaTxt').textContent = 'La flecha está de vacaciones.'; $('distJ').hidden = true;
      if (miPos && presas().some(id => posiciones.has(id)) && !perdidaDicha) { perdidaDicha = true; $('infierno').hidden = false; setTimeout(() => { $('infierno').hidden = true; }, 2500); narrar(rnd(N.perdida)); }
      return;
    }
    perdidaDicha = false;
    let nivel = nivelDe(objetivo.d);
    const borracho = (miPos.accReal || miPos.acc) > 25 || objetivo.p.acc > 25;
    if (borracho) nivel = clamp(nivel + Math.sin(t / 700) * 8, 0, 100);
    // De cerca mandan el Bluetooth y el sonar: el GPS no da para tanto.
    const nivelGps = nivel;
    if (prox && prox.nivel > nivel) nivel = prox.nivel;
    const banda = nivelCaz(nivel);
    pintarFuente(prox, nivelGps);
    if (borracho && Math.random() < 0.01) $('subJ').textContent = 'GPS borracho: ha bebido agua bendita y ve doble.';
    if (objetivo.polo) { $('bandaJ').textContent = '¡POLO!'; $('subJ').textContent = 'Grito localizado. La flecha apunta al eco.'; }
    // Flecha con error a propósito (más error cuanto más cerca: el GPS no da para tanto).
    if (Date.now() - errT > 15000) { errT = Date.now(); errFlecha = (Math.random() * 2 - 1) * (objetivo.polo ? 5 : 22); }
    const r = ZDM.geo.rumbo(miPos, objetivo.p) + errFlecha + (banda >= 4 ? Math.sin(t / 400) * 35 : 0);
    let giro = rumbo == null ? r : r - rumbo;
    if (efectoActivo('brujula')) giro = (t / 3) % 360;
    flecha.style.transform = 'rotate(' + giro + 'deg)';
    $('brujulaTxt').textContent = efectoActivo('brujula') ? 'Brújula maldita: gira como una peonza poseída.'
      : rumbo == null ? 'Sin brújula: está hacia el ' + ZDM.geo.puntoCardinal(r) + ' (pon el móvil mirando al norte).'
      : banda >= 4 ? 'Tan cerca que la flecha se marea. ¡Mira alrededor!' : 'Hacia el ' + ZDM.geo.puntoCardinal(r) + ', más o menos (error infernal incluido).';
    const det = Date.now() < detectorHasta;
    $('distJ').hidden = !det;
    if (det) $('distJ').textContent = '📡 ' + Math.round(objetivo.d) + ' m';
  }

  let ultBandaP = -1, qrFranja = -1, bolsilloVib = 0;
  function tickPresa(t, casa) {
    // QR de captura que caduca cada 10 s
    const f = ZDM.cripto.franja(t);
    if (f !== qrFranja) {
      qrFranja = f;
      ZDM.cripto.prueba(K, yo.id, f).then(p => {
        $('qrPresa').innerHTML = qrSvg('ZDM1:' + yo.id + ':' + f + ':' + p.firma, 'Código QR de captura') + '<i></i>';
        $('codigoPresa').textContent = p.codigo;
      });
    }
    const barra = $('qrPresa').querySelector('i'); if (barra) barra.style.width = (100 * (1 - (t % 10000) / 10000)) + '%';
    if (casa) {
      $('bandaP').textContent = 'Modo casa'; $('subP').textContent = 'Escóndete y no respires fuerte. Si te hacen MARCO, tu móvil cantará POLO (lo siento).';
      document.documentElement.style.setProperty('--c', '#7fd6ff'); $('rellenoP').style.height = '0';
      return;
    }
    const caz = masCercano(cazadores());
    const nivel = caz ? nivelDe(caz.d) : 0;
    const banda = bandaDe(nivel);
    pintarTubo('P', nivel, banda, BANDAS_PRESA);
    if (!miPos) { $('bandaP').textContent = 'Sin GPS'; $('subP').textContent = 'Los cazadores tampoco te ven. Ventaja zorruna… de momento.'; }
    if (efectoMio('senuelo')) $('subP').textContent = '🪆 Señuelo activo: tu GPS está mintiendo por ti.';
    if (efectoMio('silencio')) $('subP').textContent = '🤫 Silencio activo: tu móvil no contestará POLO.';
    if (banda !== ultBandaP) {
      if (banda > ultBandaP && ultBandaP >= 0 && N.bandaPresa[banda]) { narrar(N.bandaPresa[banda]); vibrar([150, 80, 150]); }
      ultBandaP = banda;
    }
    if (!$('bolsillo').hidden && banda >= 3 && Date.now() - bolsilloVib > 4000) { bolsilloVib = Date.now(); vibrar(banda >= 4 ? [400, 100, 400] : 200); }
  }

  /* ------------------------------------------------------------------ MARCO / POLO ------------------------------------------------------------------ */
  $('bMarco').onclick = () => {
    if (!E || E.fase !== 'juego' || congelado(yo.id) || Date.now() < marcoHasta) return;
    audio.desbloquear();
    marcoHasta = Date.now() + (E.lugar === 'casa' ? 20 : 45) * 1000;
    const f = fx(); if (f) f.marco();
    vibrar(80);
    enviar({ t: 'marco' });
    toast(rnd(N.marco));
  };
  function alMarco(o) {
    if (!E || E.fase !== 'juego' || o.id === yo.id || !esPresa(yo.id) || E.pausa) return;
    if (efectoMio('silencio')) { toast('🤫 Te han hecho MARCO, pero tu silencio infernal te protege.'); return; }
    const f = fx(); if (f) f.polo(1.4);
    vibrar([500, 100, 500]);
    $('polo').hidden = false; setTimeout(() => { $('polo').hidden = true; }, 1600);
    const p = miPos && E.lugar !== 'casa' ? (efectoMio('senuelo') ? desplazar(miPos, (E.ef.find(e => e.c === 'senuelo' && e.q === yo.id) || {}).ang || 0, 70) : miPos) : null;
    enviar(p ? { t: 'polo', lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6), acc: Math.round(miPos.acc) } : { t: 'polo' });
    setTimeout(() => narrar(rnd(N.marcoRecibido)), 1700);
  }
  function alPolo(o) {
    if (!E || E.fase !== 'juego' || o.id === yo.id || esPresa(yo.id)) return;
    if (isFinite(o.lat) && miPos) {
      const p = { lat: +o.lat, lon: +o.lon, acc: +o.acc || 20 };
      poloInfo = { id: o.id, p, hasta: Date.now() + 7000 };
      const d = ZDM.geo.distancia(miPos, p), r = ZDM.geo.rumbo(miPos, p);
      narrar(plantilla(rnd(N.polo), { dir: ZDM.geo.puntoCardinal(r), m: Math.max(10, Math.round(d / 10) * 10) }));
    } else {
      poloInfo = { id: o.id, p: null, hasta: Date.now() + 5000 };
      narrar(rnd(N.poloSinGps));
    }
    vibrar([100, 50, 100]);
  }

  /* ------------------------------------------------------------------ cartas ------------------------------------------------------------------ */
  function pintarCartas() {
    const mano = (E.mano && E.mano[yo.id]) || [];
    $('cartasCaja').hidden = !mano.length;
    $('cartas').replaceChildren(...mano.map(c => {
      const info = CARTAS[c], b = document.createElement('button');
      b.type = 'button'; b.title = info.txt;
      b.innerHTML = '<b></b><span></span><small></small>';
      b.querySelector('b').textContent = info.ic; b.querySelector('span').textContent = info.n; b.querySelector('small').textContent = info.txt;
      b.disabled = info.z !== esPresa(yo.id);
      b.onclick = () => {
        if (enCuenta() || E.pausa) { toast('Las cartas se guardan hasta que empiece la caza de verdad.'); return; }
        b.disabled = true; audio.desbloquear(); enviar({ t: 'carta', c });
        if (c === 'detector') detectorHasta = Date.now() + 30000;
        const f = fx(); if (f) f.campana(1);
      };
      return b;
    }));
  }
  let sirena = null;
  function alCarta(x) {
    const soyPresa = esPresa(yo.id), mia = x.q === yo.id;
    const frase = (N.carta[x.c] || [null])[0];
    if (frase && (!CARTAS[x.c].z || !soyPresa || mia)) narrar(plantilla(frase, { q: mia ? 'Has' : nombreDe(x.q) }).replace(/^Has ha /, 'Has '));
    if (mia && x.c === 'senuelo') narrar('Señuelo activado. Tu GPS miente 70 metros durante un minuto. Como un político.');
    if (mia && x.c === 'silencio') narrar('Silencio infernal. Durante noventa segundos no contestarás Polo.');
    if (mia && x.c === 'detector') detectorHasta = Date.now() + 30000;
    if (soyPresa && x.c === 'agua') {
      const f = fx(); if (f) { if (sirena) sirena.parar(); sirena = f.sirena(1); setTimeout(() => { if (sirena) sirena.parar(); sirena = null; }, 6000); }
      document.body.classList.add('quemas'); setTimeout(() => document.body.classList.remove('quemas'), 6000);
      vibrar([1000, 200, 1000, 200, 1000]); voz.decir('¡Agua bendita! ¡Quema, quema!', { cortar: true, tono: 1.4 });
    }
    if (soyPresa && x.c === 'exorcismo') {
      const f = fx(); if (f) f.campana(5);
      voz.decir('¡Aquí está la zorra! ¡Aquí, aquí! ¡Que me escondo fatal!', { cortar: true, volumen: 1, tono: 1.2 });
      setTimeout(() => voz.decir('¡Aquí! ¡Aquí estoy!', { volumen: 1, tono: 1.3 }), 3500);
    }
  }

  /* ------------------------------------------------------------------ capturas ------------------------------------------------------------------ */
  function celebrarCaptura(c) {
    const o = { caz: c.caz === yo.id ? 'Tú' : nombreDe(c.caz), presa: c.presa === yo.id ? 'ti' : nombreDe(c.presa), n: presas().length };
    const lista = E.modo === 'clasica' ? N.captura : E.modo === 'pilla' ? N.capturaPilla : N.capturaInf;
    let frase = plantilla(rnd(lista), o);
    frase = frase.replace(/Tú ha /g, 'Has ').replace(/^Tú /, 'Tú ');
    const f = fx();
    if (c.caz === yo.id || c.presa === yo.id) {
      $('celebraTit').textContent = c.caz === yo.id ? rnd(['¡EXORCISMO COMPLETADO!', '¡PILLADA!', '¡ZORRA FUERA!']) : rnd(['¡TE HAN PILLADO!', '¡EXORCIZADA!', 'FIN DEL AZUFRE']);
      if (E.modo !== 'clasica' && c.caz === yo.id) $('celebraTit').textContent = '¡MALDICIÓN PASADA!';
      $('celebraSub').textContent = frase;
      $('celebra').hidden = false; setTimeout(() => { $('celebra').hidden = true; }, 3500);
      vibrar([300, 100, 300, 100, 900]);
      if (f) { if (c.caz === yo.id) f.campana(4); else f.aullido(); }
      cerrarEscaner();
    } else if (f) f.ding();
    narrar(frase);
  }

  /* ------------------------------------------------------------------ escáner de captura ------------------------------------------------------------------ */
  let escStream = null, escT = 0, detector = null, escLienzo = null;
  $('bPillada').onclick = abrirEscaner;
  async function abrirEscaner() {
    if (!E || E.fase !== 'juego' || congelado(yo.id)) return;
    audio.desbloquear();
    $('escaner').hidden = false; $('escTxt').textContent = rnd(['Apunta al QR de la presa', 'Enfoca el QR. No a los ojos.', 'Escanea el QR antes de que caduque (10 s)']);
    $('escCodigo').value = '';
    try {
      escStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      const v = $('escVideo'); v.srcObject = escStream; try { await v.play(); } catch (e) {}
      if ('BarcodeDetector' in window) try { detector = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { detector = null; }
      clearInterval(escT); escT = setInterval(leerQR, 220);
    } catch (e) { $('escTxt').textContent = 'Sin cámara: escribe las 4 cifras que enseña la presa.'; $('escCodigo').focus(); }
  }
  let leyendo = false;
  async function leerQR() {
    const v = $('escVideo');
    if (leyendo || !v.videoWidth) return;
    leyendo = true;
    try {
      let texto = null;
      if (detector) { const r = await detector.detect(v); if (r && r[0]) texto = r[0].rawValue; }
      else if (window.jsQR) {
        const w = 480, h = Math.round(v.videoHeight * w / v.videoWidth);
        escLienzo = escLienzo || document.createElement('canvas'); escLienzo.width = w; escLienzo.height = h;
        const x = escLienzo.getContext('2d', { willReadFrequently: true }); x.drawImage(v, 0, 0, w, h);
        const r = jsQR(x.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
        if (r) texto = r.data;
      }
      if (texto) {
        const m = /^ZDM1:([0-9a-f]{12}):(\d+):([0-9a-f]{16})$/.exec(texto);
        if (m) {
          clearInterval(escT);
          const f = fx(); if (f) f.blip(1500, 0.3); vibrar(100);
          $('escTxt').textContent = 'Comprobando con el infierno…';
          enviar({ t: 'pillada', presa: m[1], franja: +m[2], firma: m[3] });
          setTimeout(cerrarEscaner, 900);
        } else $('escTxt').textContent = 'Eso no es un QR de zorra. ¿Es la carta de un bar?';
      }
    } catch (e) {}
    leyendo = false;
  }
  function cerrarEscaner() {
    clearInterval(escT);
    if (escStream) escStream.getTracks().forEach(t => t.stop()); escStream = null;
    $('escaner').hidden = true;
  }
  $('escCerrar').onclick = cerrarEscaner;
  $('escOk').onclick = () => {
    const c = $('escCodigo').value.replace(/\D/g, '');
    if (c.length !== 4) { toast('Son 4 cifras. Las de su pantalla, no las de tu PIN.'); return; }
    enviar({ t: 'pillada', codigo: c });
    $('escTxt').textContent = 'Comprobando con el infierno…'; setTimeout(cerrarEscaner, 900);
  };
  $('escCodigo').addEventListener('keydown', e => { if (e.key === 'Enter') $('escOk').click(); });

  /* ------------------------------------------------------------------ bolsillo, pausa, ajustes ------------------------------------------------------------------ */
  $('bBolsillo').onclick = () => { $('bolsillo').hidden = false; toast('Bloqueo de bolsillo: mantén el dedo 1,5 s para salir.'); };
  let bolT = 0;
  $('bolsillo').addEventListener('pointerdown', e => { e.preventDefault(); bolT = setTimeout(() => { $('bolsillo').hidden = true; vibrar(60); }, 1500); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => $('bolsillo').addEventListener(ev, () => clearTimeout(bolT)));
  $('bPausa').onclick = () => { if (E && E.fase === 'juego' && !E.pausa) enviar({ t: 'pausa', on: true }); };
  $('bReanudar').onclick = () => enviar({ t: 'pausa', on: false });
  $('bVoz').onclick = () => { voz.activa = !voz.activa; if (!voz.activa) voz.callar(); $('bVoz').textContent = voz.activa ? '🔊' : '🔇'; $('optVoz').checked = voz.activa; $('bVoz').setAttribute('aria-label', voz.activa ? 'Quitar la voz del narrador' : 'Poner la voz del narrador'); };
  $('optVoz').onchange = () => { if ($('optVoz').checked !== voz.activa) $('bVoz').click(); };
  $('bAjustes').onclick = () => { pintarChecklist(); $('ajustes').showModal(); };
  $('bCerrarAj').onclick = () => $('ajustes').close();
  $('bAbandonar').onclick = () => { if (confirm('¿Abandonar la cacería? La zorra se reirá de ti para siempre.')) salir(); };
  $('optUltraLocal').onchange = () => activarUltra($('optUltraLocal').checked);
  async function activarUltra(on) {
    if (!on) { if (ultraMic && ultraMic.parar) ultraMic.parar(); ultraMic = null; return; }
    if (ultraMic) return;
    ultraMic = false;            // pidiendo
    audio.desbloquear();
    try {
      ultraMic = await ZDM.sensores.oirTonos(audio.ac, SONAR_F, alOirSonar);
      $('optUltraLocal').checked = true;
      // Autoprueba: el móvil se pita a sí mismo. Si no se oye ni a sí mismo, malo.
      if (chk.sonar == null) {
        sonarAuto = { max: -99 };
        const f = fx(); if (f) [0, 900, 1800].forEach(d => setTimeout(() => f.ultrasonido(600, SONAR_F[0], 0.4), d));
        setTimeout(() => { chk.sonar = !!sonarAuto && sonarAuto.max > 12; sonarAuto = null; pintarChecklist(); }, 3000);
      }
    } catch (e) { ultraMic = null; $('optUltraLocal').checked = false; chk.sonar = false; pintarChecklist(); toast('Sin micrófono no hay oído de murciélago.'); }
  }

  /* ------------------------------------------------------------------ marcador ------------------------------------------------------------------ */
  function pintarMarcador() {
    if (!E || !E.jug) return;
    $('marcador').replaceChildren(...E.jug.map(j => {
      const li = document.createElement('li');
      li.textContent = (esZorra(j.id) && !fuera(j.id) ? '🦊 ' : fuera(j.id) ? '✝ ' : '') + j.nombre + (j.id === yo.id ? ' (tú)' : '') + (E.modo === 'pilla' ? ' · ' + fmtT((E.tz[j.id] || 0) + (esZorra(j.id) && E.desde[j.id] ? Math.max(0, now() - E.desde[j.id]) : 0)) : '');
      li.classList.toggle('zorra', esZorra(j.id) && !fuera(j.id)); li.classList.toggle('fuera', fuera(j.id));
      li.style.borderLeft = '4px solid ' + colorDe(j.id);
      return li;
    }));
  }
  setInterval(() => { if (E && E.fase === 'juego' && E.modo === 'pilla' && pantalla === 'juego') pintarMarcador(); }, 1000);

  /* ------------------------------------------------------------------ fin: informe, premios, repetición ------------------------------------------------------------------ */
  let premiosCalc = [];
  function mostrarFin(inicial) {
    ir('fin');
    try { sessionStorage.setItem('zdm-pista-' + sala, JSON.stringify(pista)); } catch (e) {}
    const yoGano = quienGana().includes(yo.id);
    $('resultado').textContent = textoResultado();
    $('resultadoSub').textContent = yoGano ? rnd(['Has ganado. El infierno te manda una postal.', 'Victoria. Hueles a azufre y a gloria.']) : rnd(['Has perdido. Pero con estilo (poco).', 'Derrota. La próxima vez, más fe y mejores zapatillas.']);
    premiosCalc = calcularPremios();
    $('premios').replaceChildren(...premiosCalc.map(p => {
      const li = document.createElement('li');
      li.innerHTML = '<i></i><b></b><small></small>';
      li.querySelector('i').textContent = p.ic; li.querySelector('b').textContent = p.t + ': ' + p.quien; li.querySelector('small').textContent = p.d;
      return li;
    }));
    $('bRevancha').hidden = E.anf !== yo.id; $('revanchaTxt').hidden = E.anf === yo.id;
    if (!inicial) {
      narrar(textoResultado() + '. ' + (yoGano ? 'Enhorabuena, criatura.' : 'Lo siento, no lo siento.'));
      const f = fx(); if (f) { if (yoGano) f.campana(6); else f.risa(); }
      vibrar(yoGano ? [200, 100, 200, 100, 800] : 600);
    }
    animar();
  }
  function quienGana() {
    const ids = E.jug.map(j => j.id);
    if (E.modo === 'clasica') return E.gana === 'cazadores' ? ids.filter(id => !E.zorras.includes(id)) : E.zorras;
    if (E.modo === 'pilla') { const min = Math.min(...ids.map(id => E.tz[id] || 0)); return ids.filter(id => (E.tz[id] || 0) === min); }
    return E.gana === 'zorras' ? ids.filter(id => E.zorras.includes(id)) : ids.filter(id => !E.zorras.includes(id));
  }
  function textoResultado() {
    const g = quienGana().map(nombreDe).join(', ');
    if (E.modo === 'clasica') return E.gana === 'cazadores' ? '¡Zorra exorcizada! Ganan los exorcistas' : '¡La zorra del demonio se ha salido con la suya!';
    if (E.modo === 'pilla') return 'Gana ' + g + ': fue la zorra menos rato';
    return E.gana === 'zorras' ? 'La infección ha ganado. El mundo huele a azufre' : 'Sobreviven: ' + g;
  }
  function distanciaPista(a) { let d = 0; for (let i = 1; i < (a || []).length; i++) d += ZDM.geo.distancia({ lat: a[i - 1][1], lon: a[i - 1][2] }, { lat: a[i][1], lon: a[i][2] }); return d; }
  function calcularPremios() {
    const ids = E.jug.map(j => j.id), P = [];
    const mejor = (fn, mayor) => { let r = null; ids.forEach(id => { const v = fn(id); if (v == null || !isFinite(v)) return; if (!r || (mayor ? v > r.v : v < r.v)) r = { id, v }; }); return r; };
    const dist = id => (pista[id] && pista[id].length > 1) ? distanciaPista(pista[id]) : null;
    let r = mejor(dist, true); if (r && r.v > 20) P.push({ ic: '🏃', t: 'Correcaminos del averno', quien: nombreDe(r.id), d: Math.round(r.v) + ' m recorridos. Ni huyendo de Hacienda.' });
    r = mejor(dist, false); if (r && ids.length > 2) P.push({ ic: '🗿', t: 'Estatua de sal', quien: nombreDe(r.id), d: 'Solo ' + Math.round(r.v) + ' m. ¿Estabas escondida o echando la siesta?' });
    r = mejor(id => E.marcos[id] || 0, true); if (r && r.v > 0) P.push({ ic: '📣', t: 'Pulmones de acero', quien: nombreDe(r.id), d: (r.v === 1 ? 'Un «¡MARCO!»' : r.v + ' veces «¡MARCO!»') + '. Los vecinos ya te conocen.' });
    const caps = {}; E.caps.forEach(c => { caps[c.caz] = (caps[c.caz] || 0) + 1; });
    r = mejor(id => caps[id] || null, true); if (r) P.push({ ic: '✝️', t: 'Exorcista mayor del reino', quien: nombreDe(r.id), d: r.v + (r.v === 1 ? ' pillada' : ' pilladas') + '. Cobra en indulgencias.' });
    if (E.modo === 'clasica') E.zorras.forEach(z => {
      const c = E.caps.find(x => x.presa === z), vivio = (c ? c.t : E.acabo) - (E.inicio + E.head);
      P.push({ ic: '🦊', t: c ? 'Zorra con fecha de caducidad' : 'Zorra inexorcizable', quien: nombreDe(z), d: c ? 'Aguantó ' + fmtT(vivio) + '. El infierno espera más de ti.' : 'Nadie pudo con ella. Cobra el doble de azufre.' });
    });
    if (E.modo === 'pilla') { r = mejor(id => E.tz[id] || 0, true); if (r) P.push({ ic: '🔥', t: 'Zorra vocacional', quien: nombreDe(r.id), d: fmtT(r.v) + ' siendo la zorra. Ya tiene contrato indefinido.' }); }
    // Susto del día: la vez que un cazador estuvo más cerca de una zorra sin pillarla.
    let susto = null;
    const zs = E.modo === 'clasica' ? E.zorras : [];
    zs.forEach(z => (pista[z] || []).forEach(pz => ids.filter(i => !E.zorras.includes(i)).forEach(c => (pista[c] || []).forEach(pc => {
      if (Math.abs(pc[0] - pz[0]) > 6000 || E.caps.some(k => k.caz === c && k.presa === z)) return;
      const d = ZDM.geo.distancia({ lat: pz[1], lon: pz[2] }, { lat: pc[1], lon: pc[2] });
      if (!susto || d < susto.d) susto = { d, z, c };
    }))));
    if (susto && susto.d < 40) P.push({ ic: '😱', t: 'Infarto del día', quien: nombreDe(susto.c) + ' y ' + nombreDe(susto.z), d: 'Estuvieron a ' + Math.max(1, Math.round(susto.d)) + ' m sin enterarse. Contacto visual evitado con éxito.' });
    if (E.centro) { r = mejor(id => (pista[id] || []).reduce((m, p) => Math.max(m, ZDM.geo.distancia(E.centro, { lat: p[1], lon: p[2] })), 0) || null, true); if (r && r.v > E.radio) P.push({ ic: '🧳', t: 'Turista infernal', quien: nombreDe(r.id), d: 'Llegó a ' + Math.round(r.v) + ' m del centro. Ahí ya no hay zorras, hay otra provincia.' }); }
    const usadas = {}; (E.ef || []).forEach(x => { usadas[x.q] = (usadas[x.q] || 0) + 1; });
    r = mejor(id => usadas[id] || null, true); if (r) P.push({ ic: '🃏', t: 'Tahúr del inframundo', quien: nombreDe(r.id), d: r.v + (r.v === 1 ? ' carta jugada' : ' cartas jugadas') + '. Ojo con las mangas.' });
    if (!P.length) P.push({ ic: '🫠', t: 'Premio a la participación', quien: 'Todos', d: 'No ha pasado gran cosa. Como un domingo en el purgatorio.' });
    return P;
  }

  // Repetición: proyección Web Mercator, para poder poner debajo un mapa de OpenStreetMap si se quiere.
  let animT = 0, conMapa = false, teselas = null;
  const merc = (lat, lon, z) => { const n = 256 * Math.pow(2, z), s = Math.sin(lat * Math.PI / 180); return { x: (lon + 180) / 360 * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n }; };
  function marco() {
    const todos = [].concat(...Object.values(pista));
    if (E && E.centro) todos.push([0, E.centro.lat, E.centro.lon]);
    if (!todos.length) return null;
    const lat = todos.map(p => p[1]), lon = todos.map(p => p[2]);
    const c = { lat: (Math.min(...lat) + Math.max(...lat)) / 2, lon: (Math.min(...lon) + Math.max(...lon)) / 2 };
    let z = 19;
    for (; z > 3; z--) {
      const a = merc(Math.max(...lat), Math.min(...lon), z), b = merc(Math.min(...lat), Math.max(...lon), z);
      if (b.x - a.x < 760 && b.y - a.y < 760) break;
    }
    const cc = merc(c.lat, c.lon, z);
    return { z, ox: cc.x - 450, oy: cc.y - 450 };
  }
  function pintarLienzo(hastaT) {
    const cv = $('lienzo'), x = cv.getContext('2d'), W = 900;
    x.fillStyle = '#0a0305'; x.fillRect(0, 0, W, W);
    const m = marco();
    if (!m) { x.fillStyle = '#d7b4aa'; x.font = '600 34px Rubik, sans-serif'; x.textAlign = 'center'; x.fillText(E && E.lugar === 'casa' ? 'Partida en casa: sin recorridos.' : 'Sin GPS no hay repetición.', W / 2, W / 2 - 10); x.fillText('El infierno no deja huellas.', W / 2, W / 2 + 40); x.textAlign = 'left'; return; }
    if (conMapa && teselas) teselas.forEach(t => { if (t.img.complete && t.img.naturalWidth) x.drawImage(t.img, t.x - m.ox, t.y - m.oy, 256, 256); });
    if (conMapa) { x.fillStyle = 'rgba(10,3,5,.35)'; x.fillRect(0, 0, W, W); }
    // Cuadrícula y escala
    const latC = E.centro ? E.centro.lat : Object.values(pista)[0][0][1];
    const mpp = 156543.03 * Math.cos(latC * Math.PI / 180) / Math.pow(2, m.z);
    const paso = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(s => s / mpp > 90) || 5000;
    x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1;
    for (let p = 0; p < W; p += paso / mpp) { x.beginPath(); x.moveTo(p, 0); x.lineTo(p, W); x.moveTo(0, p); x.lineTo(W, p); x.stroke(); }
    x.fillStyle = '#fff'; x.fillRect(30, W - 40, paso / mpp, 6); x.font = '600 22px Rubik, sans-serif'; x.fillText(paso >= 1000 ? paso / 1000 + ' km' : paso + ' m', 30, W - 52);
    x.font = 'bold 30px Rubik, sans-serif'; x.fillText('N ↑', W - 80, 50);
    if (E.centro && E.radio) { const c = merc(E.centro.lat, E.centro.lon, m.z); x.strokeStyle = 'rgba(255,149,0,.4)'; x.setLineDash([10, 10]); x.lineWidth = 3; x.beginPath(); x.arc(c.x - m.ox, c.y - m.oy, E.radio / mpp, 0, Math.PI * 2); x.stroke(); x.setLineDash([]); }
    Object.entries(pista).forEach(([id, a]) => {
      const pts = a.filter(p => p[0] <= hastaT);
      if (!pts.length) return;
      x.strokeStyle = colorDe(id); x.lineWidth = esZorraFinal(id) ? 7 : 4; x.lineJoin = x.lineCap = 'round';
      x.beginPath(); pts.forEach((p, i) => { const q = merc(p[1], p[2], m.z); if (i) x.lineTo(q.x - m.ox, q.y - m.oy); else x.moveTo(q.x - m.ox, q.y - m.oy); }); x.stroke();
      const u = pts[pts.length - 1], q = merc(u[1], u[2], m.z);
      x.font = '34px sans-serif'; x.textAlign = 'center'; x.fillText(E.zorras.includes(id) ? '🦊' : '✝️', q.x - m.ox, q.y - m.oy + 12);
      x.font = '600 20px Rubik, sans-serif'; x.fillStyle = colorDe(id); x.fillText(nombreDe(id), q.x - m.ox, q.y - m.oy - 26); x.textAlign = 'left'; x.fillStyle = '#fff';
    });
    E.caps.filter(c => c.t <= hastaT).forEach(c => {
      const a = pista[c.presa] || []; let p = null; a.forEach(pp => { if (pp[0] <= c.t) p = pp; });
      if (!p) return; const q = merc(p[1], p[2], m.z);
      x.font = '44px sans-serif'; x.textAlign = 'center'; x.fillText('💥', q.x - m.ox, q.y - m.oy + 15); x.textAlign = 'left';
    });
    if (conMapa) { x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(W - 270, W - 34, 270, 34); x.fillStyle = '#fff'; x.font = '18px sans-serif'; x.fillText('© colaboradores de OpenStreetMap', W - 262, W - 11); }
  }
  const esZorraFinal = id => E.zorras.includes(id);
  function animar() {
    cancelAnimationFrame(animT);
    const ts = [].concat(...Object.values(pista)).map(p => p[0]);
    if (!ts.length) { pintarLienzo(Infinity); return; }
    const t0 = Math.min(...ts), t1 = Math.max(...ts), dur = 8000, ini = performance.now();
    const paso = () => { const k = Math.min(1, (performance.now() - ini) / dur); pintarLienzo(t0 + (t1 - t0) * k); if (k < 1) animT = requestAnimationFrame(paso); };
    paso();
  }
  $('bRepetir').onclick = animar;
  $('bMapa').onclick = () => {
    conMapa = !conMapa; $('bMapa').setAttribute('aria-pressed', String(conMapa));
    if (conMapa && !teselas) {
      const m = marco(); if (!m) return;
      teselas = [];
      for (let tx = Math.floor(m.ox / 256); tx <= Math.floor((m.ox + 900) / 256); tx++) for (let ty = Math.floor(m.oy / 256); ty <= Math.floor((m.oy + 900) / 256); ty++) {
        const img = new Image(); img.crossOrigin = 'anonymous';
        img.onload = () => pintarLienzo(Infinity);
        img.src = 'https://tile.openstreetmap.org/' + m.z + '/' + tx + '/' + ty + '.png';
        teselas.push({ img, x: tx * 256, y: ty * 256 });
      }
    }
    pintarLienzo(Infinity);
  };
  // Certificado oficial (y falsísimo) según cómo te haya ido.
  $('bDiploma').onclick = async () => {
    if (!E) return;
    const caps = (E.caps || []).filter(c => c.caz === yo.id).length;
    const fuiZorra = esZorra(yo.id) || (E.caps || []).some(c => c.presa === yo.id);
    const pillada = (E.caps || []).some(c => c.presa === yo.id);
    const tipo = caps ? 'exorcista' : fuiZorra ? (pillada ? 'exorcizada' : 'inexorcizable') : 'asistencia';
    const p = premiosCalc.find(x => String(x.quien).includes(yo.nombre));
    const cv = await ZDM.diploma({ tipo, nombre: yo.nombre, motivo: p ? p.t + '. ' + p.d : (caps > 1 ? caps + ' zorras devueltas al infierno.' : '') });
    ZDM.mostrarImagen(cv, 'certificado-' + tipo + '.png', 'Certificado oficial', 'Mi certificado del Zorradeldemoniómetro 🔥');
  };
  $('bCompartir').onclick = async () => {
    const W = 1080, H = 1500, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a0c12'); g.addColorStop(1, '#12060a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ff5a1f'; x.font = '64px Bungee, Impact, sans-serif'; x.textAlign = 'center'; x.fillText('CAZA A LA ZORRA', W / 2, 100);
    x.fillStyle = '#ffd400'; x.font = '40px Bungee, Impact, sans-serif'; envolver(x, textoResultado(), W / 2, 170, W - 100, 48);
    pintarLienzo(Infinity);
    try { x.drawImage($('lienzo'), 150, 260, 780, 780); } catch (e) {}
    x.textAlign = 'left'; let y = 1100;
    premiosCalc.slice(0, 6).forEach(p => { x.fillStyle = '#fff'; x.font = '600 32px Rubik, sans-serif'; x.fillText(p.ic + ' ' + p.t + ': ' + p.quien, 70, y); y += 54; });
    x.fillStyle = '#d7b4aa'; x.font = '26px Rubik, sans-serif'; x.textAlign = 'center'; x.fillText('Zorradeldemoniómetro · ningún exorcista resultó herido (mucho)', W / 2, H - 40);
    const fin = async b => {
      const file = new File([b], 'informe-exorcismo.png', { type: 'image/png' });
      try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Informe del exorcismo', text: textoResultado() }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = file.name; a.click();
    };
    try { cv.toBlob(b => { if (b) fin(b); else toast('El mapa no deja exportar la imagen: quita el fondo de mapa.'); }, 'image/png'); }
    catch (e) { conMapa = false; $('bMapa').setAttribute('aria-pressed', 'false'); toast('El mapa no deja exportar la imagen. Pruébalo sin fondo de mapa.'); }
  };
  function envolver(x, t, cx, y, ancho, alto) {
    const pal = t.split(' '); let l = '';
    pal.forEach(p => { const prueba = l ? l + ' ' + p : p; if (x.measureText(prueba).width > ancho && l) { x.fillText(l, cx, y); y += alto; l = p; } else l = prueba; });
    if (l) x.fillText(l, cx, y);
  }
  $('bRevancha').onclick = () => {
    if (E.anf !== yo.id) return;
    cambiar(e => { e.fase = 'sala'; e.arb = yo.id; delete e.gana; });
    pista = {}; teselas = null;
  };
  $('bSalirFin').onclick = () => salir();

  /* ------------------------------------------------------------------ arranque ------------------------------------------------------------------ */
  function pintarRed() { if (pantalla === 'juego' && E) $('estadoRed').textContent = conectado ? '🟢 Conectado' : '🔴 Sin conexión: reintentando…'; }
  addEventListener('online', () => bus && bus.reintentar());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { audio.revivir(); if (bus) bus.reintentar(); } });
  const pc = ZDM.pantallaCompleta();
  const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  $('iosTipCaza').hidden = pc.soporta || standalone || !!window.ZorroApp;
  const deHash = ZDM.normalizarSala(location.hash);
  if (deHash) {
    $('salaInv').textContent = deHash; $('unirseCaja').hidden = false; $('bEntrar').hidden = false;
    $('bCrear').hidden = true; $('codigoCaja').hidden = true;
    // Si ya estabas dentro (recarga a mitad de partida), vuelves directamente.
    if (sessionStorage.getItem('zdm-yo-' + deHash) && localStorage.getItem('zdm-nombre')) { yo.nombre = localStorage.getItem('zdm-nombre'); entrarSala(deHash); }
    else ir('portada');
  } else ir('portada');
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
