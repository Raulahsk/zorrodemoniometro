/* cripto.js · Agua bendita digital: que el servidor público solo vea ruido.
   - La sala es un código corto (p. ej. «ZORRA-7K3Q-M9XP»). De él salen, con HKDF:
       · el tema MQTT (un hash: el servidor no ve el código),
       · la clave AES-GCM con la que va cifrado cada mensaje,
       · la clave HMAC de los QR de captura (caducan cada 10 s: una captura de pantalla por WhatsApp no sirve).
   Solo usa WebCrypto, que existe en Safari y en Chrome (en https o localhost). */
(function () {
  const ZDM = window.ZDM = window.ZDM || {};
  const enc = new TextEncoder(), dec = new TextDecoder();
  const S = crypto.subtle;
  const b64 = u => { let s = ''; u.forEach(x => { s += String.fromCharCode(x); }); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const hex = u => Array.from(u, x => x.toString(16).padStart(2, '0')).join('');

  // Alfabeto sin letras que se confunden al dictarlas (ni 0/O ni 1/I/L).
  ZDM.ALFA_SALA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  ZDM.nuevaSala = () => {
    const r = new Uint8Array(8); crypto.getRandomValues(r);
    const c = Array.from(r, x => ZDM.ALFA_SALA[x % ZDM.ALFA_SALA.length]).join('');
    return 'ZORRA-' + c.slice(0, 4) + '-' + c.slice(4);
  };
  // Acepta «zorra 7k3q m9xp», «7K3QM9XP», «ZORRA-7K3Q-M9XP»… y lo deja en forma canónica.
  ZDM.normalizarSala = s => {
    const c = String(s || '').toUpperCase().replace(/^.*#/, '').replace(/[^A-Z0-9]/g, '').replace(/^ZORRA/, '');
    if (c.length !== 8 || [...c].some(ch => !ZDM.ALFA_SALA.includes(ch))) return null;
    return 'ZORRA-' + c.slice(0, 4) + '-' + c.slice(4);
  };

  ZDM.cripto = {
    async derivar(sala) {
      const base = await S.importKey('raw', enc.encode(sala), 'HKDF', false, ['deriveKey', 'deriveBits']);
      const hk = info => ({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('zorradeldemoniometro-v2'), info: enc.encode(info) });
      const aes = await S.deriveKey(hk('aes'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      const hmac = await S.deriveKey(hk('hmac'), base, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']);
      const tema = hex(new Uint8Array(await S.deriveBits(hk('tema'), base, 96)));
      return { aes, hmac, tema };
    },
    async cifrar(k, obj) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, k.aes, enc.encode(JSON.stringify(obj))));
      const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
      return b64(out);
    },
    async descifrar(k, texto) {
      try {
        const u = unb64(texto);
        const pt = await S.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, k.aes, u.subarray(12));
        return JSON.parse(dec.decode(pt));
      } catch (e) { return null; }
    },
    // Prueba de captura: HMAC(clave, id de la presa + franja de 10 s).
    async prueba(k, idPresa, franja) {
      const f = new Uint8Array(await S.sign('HMAC', k.hmac, enc.encode(idPresa + ':' + franja)));
      const n = ((f[0] << 24) >>> 0) + (f[1] << 16) + (f[2] << 8) + f[3];
      return { firma: hex(f.subarray(4, 12)), codigo: String(n % 10000).padStart(4, '0') };
    },
    franja: ms => Math.floor(ms / 10000)
  };
})();
