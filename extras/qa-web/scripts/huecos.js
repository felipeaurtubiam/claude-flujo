// Huecos blancos entre tarjetas que comparten fila en un grid o flex.
// Pegar en javascript_tool y llamar huecos() en cada pestaña y con cada opción de filtro.
// Devuelve una línea por tarjeta con >= min px de blanco:
//   "vacío dentro"            -> la tarjeta se estira al alto de la fila y su contenido no la llena
//   "más corta que su vecina" -> la tarjeta no se estira y el blanco queda bajo ella
// Solo cuentan los hijos que se ven como caja (borde, fondo o sombra): dos columnas sin borde dentro de
// una misma tarjeta pueden tener distinto alto sin que se vea un escalón.
const caja = k => { const cs = getComputedStyle(k);
  return parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderBottomWidth) > 0 || cs.boxShadow !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor); };
const huecos = (min = 40) => {
  const out = [], nom = el => (el.querySelector('h2,h3')?.textContent || el.id || el.textContent.replace(/\s+/g, ' ')).trim().slice(0, 45);
  for (const box of document.querySelectorAll('body *')) {
    if (!/grid|flex/.test(getComputedStyle(box).display) || box.offsetParent === null) continue;
    const filas = {};
    for (const k of box.children) {
      const r = k.getBoundingClientRect();
      if (k.offsetParent && r.height > 60 && caja(k)) (filas[Math.round(r.top)] ??= []).push(k);
    }
    for (const fila of Object.values(filas)) {
      if (fila.length < 2) continue;
      const fondo = Math.max(...fila.map(k => k.getBoundingClientRect().bottom));
      for (const k of fila) {
        const r = k.getBoundingClientRect(), pb = parseFloat(getComputedStyle(k).paddingBottom) || 0;
        const hijos = [...k.children].filter(c => c.offsetParent);
        const fin = hijos.length ? Math.max(...hijos.map(c => c.getBoundingClientRect().bottom)) : r.bottom - pb;
        const dentro = Math.round(r.bottom - pb - fin), fuera = Math.round(fondo - r.bottom);
        if (dentro + fuera >= min) out.push(`${box.id ? '#' + box.id : '.' + box.classList[0]} · ${nom(k)} · alto ${Math.round(r.height)} · blanco ${dentro + fuera}px (${fuera ? 'más corta que su vecina' : 'vacío dentro'})`);
      }
    }
  }
  return out;
};
// Verificación fina: tarjetas lado a lado que no terminan a la misma altura (tolerancia en px).
// Atrapa los restos que huecos() deja pasar, ej. un relleno por filas enteras que queda 16 px corto.
const desalineadas = (tol = 1) => {
  const out = [], nom = el => (el.querySelector('h2,h3')?.textContent || el.id || el.textContent.replace(/\s+/g, ' ')).trim().slice(0, 45);
  for (const box of document.querySelectorAll('body *')) {
    if (!/grid|flex/.test(getComputedStyle(box).display) || box.offsetParent === null) continue;
    const filas = {};
    for (const k of box.children) {
      const r = k.getBoundingClientRect();
      if (k.offsetParent && r.height > 60 && caja(k)) (filas[Math.round(r.top)] ??= []).push(k);
    }
    for (const fila of Object.values(filas)) {
      if (fila.length < 2) continue;
      const bajos = fila.map(k => k.getBoundingClientRect().bottom), dif = Math.round(Math.max(...bajos) - Math.min(...bajos));
      if (dif > tol) out.push(`${box.id ? '#' + box.id : '.' + box.classList[0]} · ${fila.map(nom).join(' | ')} · ${dif}px de diferencia`);
    }
  }
  return out;
};
window.huecos = huecos;
window.desalineadas = desalineadas;
({huecos: huecos(), desalineadas: desalineadas()});
