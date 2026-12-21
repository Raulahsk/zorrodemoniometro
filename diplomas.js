/* Diplomas y tarjetas para compartir: certificados de broma (evidentemente falsos) y la tarjeta del test.
   Todo se dibuja en un canvas y se comparte como PNG. */
(function () {
  const ZDM = window.ZDM = window.ZDM || {};

  function envolver(x, t, cx, y, ancho, alto) {
    const pal = String(t).split(' '); let l = '', n = 0;
    pal.forEach(p => { const prueba = l ? l + ' ' + p : p; if (x.measureText(prueba).width > ancho && l) { x.fillText(l, cx, y + n * alto); n++; l = p; } else l = prueba; });
    if (l) { x.fillText(l, cx, y + n * alto); n++; }
    return y + n * alto;
  }
  ZDM.envolver = envolver;

  async function fuentes() {
    try { await Promise.all([document.fonts.load('60px Bungee'), document.fonts.load('600 30px Rubik'), document.fonts.load('italic 30px Rubik')]); } catch (e) {}
  }

  function zorro(x, cx, cy, s) {
    x.save(); x.translate(cx - 100 * s, cy - 95 * s); x.scale(s, s);
    const P = (d, c) => { x.fillStyle = c; x.fill(new Path2D(d)); };
    P('M72 64 Q46 40 42 4 Q66 28 88 54 Z', '#b3121f'); P('M128 64 Q154 40 158 4 Q134 28 112 54 Z', '#b3121f');
    P('M44 28 L86 70 L36 94 Z', '#ff6a13'); P('M156 28 L114 70 L164 94 Z', '#ff6a13');
    P('M28 92 Q100 38 172 92 Q168 134 100 186 Q32 134 28 92 Z', '#ff6a13');
    P('M56 122 Q100 112 144 122 Q126 152 100 186 Q74 152 56 122 Z', '#fff1e6');
    P('M58 104 L92 114 L66 126 Z', '#ff1a1a'); P('M142 104 L108 114 L134 126 Z', '#ff1a1a');
    P('M90 170 a10 7 0 1 0 20 0 a10 7 0 1 0 -20 0', '#1a0606');
    x.restore();
  }

  const TIPOS = {
    exorcista: { tit: 'EXORCISTA TITULADO', intro: 'El Arzobispado del Azufre certifica que', pie: 'ha devuelto al infierno a una zorra del demonio sin despeinarse (mucho).' },
    zorra: { tit: 'ZORRA DEL DEMONIO', intro: 'La Real Academia del Inframundo reconoce oficialmente a', pie: 'como zorra del demonio de pleno derecho, con todos sus cuernos y obligaciones.' },
    inexorcizable: { tit: 'ZORRA INEXORCIZABLE', intro: 'El Consejo Superior de Azufre otorga a', pie: 'el título de zorra inexorcizable por escapar de toda una cuadrilla de exorcistas.' },
    exorcizada: { tit: 'ZORRA EXORCIZADA', intro: 'Consta en los archivos del Purgatorio que', pie: 'fue exorcizada con honores. Descanse en paz… hasta la revancha.' },
    asistencia: { tit: 'ASISTENCIA A EXORCISMO', intro: 'Se hace constar que', pie: 'estuvo presente en un exorcismo. Hacer, lo que se dice hacer, no hizo nada.' },
    limpio: { tit: 'CERTIFICADO DE PUREZA', intro: 'Tras exhaustivo análisis de azufre, se declara que', pie: 'está limpio de zorrismo. Por ahora. Se recomienda revisión anual.' }
  };
  ZDM.TIPOS_DIPLOMA = TIPOS;

  /* opciones: { tipo, nombre, motivo, fecha } → canvas 1080×1350 */
  ZDM.diploma = async function (o) {
    await fuentes();
    const T = TIPOS[o.tipo] || TIPOS.zorra;
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    // pergamino
    const g = x.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 900); g.addColorStop(0, '#fbefd2'); g.addColorStop(1, '#d9bb84');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { x.fillStyle = 'rgba(120,70,20,' + (Math.random() * 0.06) + ')'; x.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    x.strokeStyle = '#7a0f18'; x.lineWidth = 14; x.strokeRect(36, 36, W - 72, H - 72);
    x.strokeStyle = '#b8860b'; x.lineWidth = 4; x.strokeRect(62, 62, W - 124, H - 124);
    // esquinas con cuernos
    x.font = '54px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    [[110, 110], [W - 110, 110], [110, H - 110], [W - 110, H - 110]].forEach(([a, b]) => x.fillText('😈', a, b));
    x.textBaseline = 'alphabetic';
    zorro(x, W / 2, 205, 0.85);
    x.fillStyle = '#7a0f18'; x.font = '40px Bungee, Impact, sans-serif'; x.fillText('CERTIFICADO OFICIAL', W / 2, 350);
    x.fillStyle = '#b3121f'; x.font = '58px Bungee, Impact, sans-serif';
    let y = envolver(x, T.tit, W / 2, 430, W - 220, 64);
    x.fillStyle = '#3a1a0a'; x.font = 'italic 34px Rubik, Georgia, serif'; x.fillText(T.intro, W / 2, y + 40);
    // nombre
    const nom = String(o.nombre || 'Alguien sin nombre').slice(0, 24);
    let tam = 92; x.font = tam + 'px Bungee, Impact, sans-serif';
    while (x.measureText(nom).width > W - 200 && tam > 40) { tam -= 4; x.font = tam + 'px Bungee, Impact, sans-serif'; }
    x.fillStyle = '#12060a'; x.fillText(nom, W / 2, y + 150);
    x.strokeStyle = '#b8860b'; x.lineWidth = 3; x.beginPath(); x.moveTo(170, y + 180); x.lineTo(W - 170, y + 180); x.stroke();
    x.fillStyle = '#3a1a0a'; x.font = '600 34px Rubik, sans-serif';
    y = envolver(x, T.pie, W / 2, y + 250, W - 220, 46);
    if (o.motivo) { x.font = 'italic 30px Rubik, Georgia, serif'; x.fillStyle = '#6a2a10'; y = envolver(x, '«' + o.motivo + '»', W / 2, y + 30, W - 240, 40); }
    // sello
    const sx = W - 250, sy = H - 300;
    x.save(); x.translate(sx, sy); x.rotate(-0.25);
    x.fillStyle = 'rgba(179,18,31,.85)'; x.beginPath();
    for (let i = 0; i < 48; i++) { const r = i % 2 ? 128 : 140, a = i / 48 * Math.PI * 2; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    x.closePath(); x.fill();
    x.strokeStyle = '#fbefd2'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 104, 0, Math.PI * 2); x.stroke();
    x.fillStyle = '#fbefd2'; x.font = '26px Bungee, Impact, sans-serif'; x.fillText('NO VÁLIDO', 0, -18); x.fillText('EN EL CIELO', 0, 16);
    x.font = '40px serif'; x.fillText('🔥', 0, 66);
    x.restore();
    // firma y fecha
    x.textAlign = 'left'; x.fillStyle = '#3a1a0a'; x.font = 'italic 44px "Brush Script MT", "Segoe Script", cursive';
    x.fillText('Lucifer M.', 150, H - 300);
    x.strokeStyle = '#3a1a0a'; x.lineWidth = 2; x.beginPath(); x.moveTo(140, H - 285); x.lineTo(520, H - 285); x.stroke();
    x.font = '600 24px Rubik, sans-serif'; x.fillText('Firmado de su puño y garra', 150, H - 250);
    x.fillText('Fecha: ' + (o.fecha || new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })), 150, H - 210);
    x.fillText('N.º de registro: 666-' + Math.floor(1000 + Math.random() * 9000), 150, H - 172);
    x.textAlign = 'center'; x.fillStyle = 'rgba(58,26,10,.75)'; x.font = '22px Rubik, sans-serif';
    x.fillText('Documento 100 % falso. Si alguien se lo cree, también es zorra.', W / 2, H - 92);
    return cv;
  };

  /* Tarjeta del test de zorrismo: { nombre, pct, titulo, texto } → canvas 1080×1350 */
  ZDM.tarjetaTest = async function (o) {
    await fuentes();
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a0c12'); g.addColorStop(1, '#12060a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.textAlign = 'center';
    x.fillStyle = '#ff5a1f'; x.font = '54px Bungee, Impact, sans-serif'; x.fillText('TEST DE ZORRISMO', W / 2, 110);
    x.fillStyle = '#d7b4aa'; x.font = '600 32px Rubik, sans-serif'; x.fillText(String(o.nombre || 'Alguien').slice(0, 28) + ' es…', W / 2, 175);
    // tubo
    const tx = 120, ty = 240, tw = 150, th = 900;
    x.fillStyle = '#0a0305'; x.strokeStyle = '#ffe3d6'; x.lineWidth = 6;
    x.beginPath(); x.roundRect(tx, ty, tw, th, [70, 70, 24, 24]); x.fill(); x.stroke();
    const lg = x.createLinearGradient(0, ty + th, 0, ty); [['#39d353', 0], ['#ffd400', .3], ['#ff9500', .5], ['#ff5a1f', .7], ['#ff1f3d', .9], ['#ff0033', 1]].forEach(([c, p]) => lg.addColorStop(p, c));
    const alto = th * o.pct / 100;
    x.save(); x.beginPath(); x.roundRect(tx + 3, ty + 3, tw - 6, th - 6, [66, 66, 20, 20]); x.clip();
    x.fillStyle = lg; x.fillRect(tx, ty + th - alto, tw, alto); x.restore();
    // número y textos
    x.fillStyle = '#ffd400'; x.font = '200px Bungee, Impact, sans-serif'; x.fillText(o.pct + '%', 680, 520);
    x.fillStyle = '#fff3e8'; x.font = '52px Bungee, Impact, sans-serif';
    let y = envolver(x, o.titulo, 680, 640, 640, 60);
    x.fillStyle = '#d7b4aa'; x.font = '600 32px Rubik, sans-serif';
    envolver(x, o.texto, 680, y + 40, 620, 44);
    zorro(x, 680, 1080, 0.8);
    x.fillStyle = '#d7b4aa'; x.font = '26px Rubik, sans-serif';
    x.fillText('Zorradeldemoniómetro · test sin ninguna validez científica (ni infernal)', W / 2, H - 50);
    return cv;
  };

  /* Enseña la imagen en un diálogo con «Compartir» y «Guardar». La imagen se prepara antes, así el toque de
     Compartir llama a navigator.share al momento (iPhone no deja compartir si se tarda en preparar). */
  ZDM.mostrarImagen = function (cv, nombre, titulo, texto) {
    let d = document.getElementById('zdmVista');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'zdmVista';
      d.style.cssText = 'background:#1e0a10;color:#fff3e8;border:2px solid #4a1820;border-radius:20px;padding:14px;width:min(520px,94vw);max-height:94vh;overflow:auto';
      d.innerHTML = '<img alt="" style="display:block;width:100%;border-radius:12px;margin-bottom:12px">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
        '<button type="button" data-nofs data-a="compartir" style="min-height:54px;border:0;border-radius:999px;background:#ff2a2a;color:#fff;font:800 17px Rubik,sans-serif">📤 Compartir</button>' +
        '<button type="button" data-nofs data-a="guardar" style="min-height:54px;border:2px solid #ff9500;border-radius:999px;background:none;color:#fff;font:800 17px Rubik,sans-serif">💾 Guardar</button></div>' +
        '<button type="button" data-a="cerrar" style="margin-top:10px;width:100%;min-height:44px;border:0;background:none;color:#d7b4aa;text-decoration:underline;font:15px Rubik,sans-serif">Cerrar</button>';
      document.body.append(d);
    }
    const img = d.querySelector('img');
    let blob = null, file = null;
    img.src = cv.toDataURL('image/png'); img.alt = titulo;
    cv.toBlob(b => { blob = b; file = b && new File([b], nombre, { type: 'image/png' }); }, 'image/png');
    const guardar = () => { if (!blob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.append(a); a.click(); a.remove(); };
    d.querySelector('[data-a=compartir]').onclick = () => {
      if (!file) return;
      if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: titulo, text: texto }).catch(e => { if (!e || e.name !== 'AbortError') guardar(); });
      else guardar();
    };
    d.querySelector('[data-a=guardar]').onclick = guardar;
    d.querySelector('[data-a=cerrar]').onclick = () => d.close();
    if (!d.open) d.showModal();
  };

  /* Comparte un canvas como PNG (o lo descarga si el móvil no deja compartir archivos). */
  ZDM.compartirImagen = function (cv, nombre, titulo, texto) {
    return new Promise(res => cv.toBlob(async b => {
      if (!b) return res(false);
      const file = new File([b], nombre, { type: 'image/png' });
      try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: titulo, text: texto }); return res(true); } }
      catch (e) { if (e && e.name === 'AbortError') return res(true); }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nombre; document.body.append(a); a.click(); a.remove();
      res(true);
    }, 'image/png'));
  };
})();
