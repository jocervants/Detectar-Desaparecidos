// FARO México / Vuelve — Worker de despliegue (no modifica el repo).
// Sirve el sitio estático, /api/assistant y /api/analyze-document honestos sin clave,
// y el apartado de reportes con foto sin registro, con moderación previa.
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const clean = (v, max) => String(v ?? '').trim().slice(0, max);
async function sha256(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const ESTADOS = ['buscando', 'aparecido', 'encontrado'];
const CONDICIONES = ['', 'con-vida-bien', 'con-vida-atencion-medica', 'sin-vida-confirmado-autoridad', 'no-se-sabe'];

async function rateLimit(env, req, bucket, limit, windowSec) {
  if (!env.REPORTES) return true;
  const ip = req.headers.get('cf-connecting-ip') || 'sin-ip';
  const key = `rl:${bucket}:${await sha256(ip)}:${Math.floor(Date.now() / 1000 / windowSec)}`;
  const cur = parseInt((await env.REPORTES.get(key)) || '0', 10);
  if (cur >= limit) return false;
  await env.REPORTES.put(key, String(cur + 1), { expirationTtl: windowSec + 60 });
  return true;
}

async function handleReportes(req, env, url) {
  if (!env.REPORTES) return json({ error: 'El apartado de reportes aún no está activado en el servidor.' }, 503);
  if (req.method === 'GET') {
    const list = await env.REPORTES.list({ prefix: 'rep:', limit: 200 });
    const out = [];
    for (const k of list.keys) {
      const raw = await env.REPORTES.get(k.name);
      if (!raw) continue;
      const r = JSON.parse(raw);
      if (r.moderacion !== 'aprobado') continue;
      out.push({ folio: r.folio, nombre: r.nombre, edad: r.edad, rasgos: r.rasgos, estadoBusqueda: r.estadoBusqueda, entidadEncontrado: r.entidadEncontrado, entidadDesaparicion: r.entidadDesaparicion||'', municipioDesaparicion: r.municipioDesaparicion||'', condicion: r.condicion, fecha: r.fecha, foto: r.foto ? `/api/reportes/foto/${r.folio}` : null });
    }
    out.sort((a, b) => b.fecha.localeCompare(a.fecha));
    return json({ reportes: out.slice(0, 60) });
  }
  if (req.method === 'POST' && url.pathname === '/api/reportes') {
    if (!(await rateLimit(env, req, 'crear', 5, 3600))) return json({ error: 'Demasiados reportes desde esta conexión. Espera una hora o usa los canales oficiales (911 / 089).' }, 429);
    let b; try { b = await req.json(); } catch { return json({ error: 'Datos no válidos.' }, 400); }
    if (b.website) return json({ error: 'No se pudo enviar.' }, 400); // honeypot anti-bots
    const nombre = clean(b.nombre, 90), rasgos = clean(b.rasgos, 600);
    const edad = Math.floor(Number(b.edad));
    const estadoBusqueda = ESTADOS.includes(b.estadoBusqueda) ? b.estadoBusqueda : 'buscando';
    const condicion = CONDICIONES.includes(b.condicion) ? b.condicion : '';
    const entidadEncontrado = clean(b.entidadEncontrado, 60);
    const entidadDesaparicion = clean(b.entidadDesaparicion, 60);
    const municipioDesaparicion = clean(b.municipioDesaparicion, 80);
    if (nombre.length < 3) return json({ error: 'Escribe el nombre de la persona.' }, 400);
    if (!(edad >= 0 && edad <= 120)) return json({ error: 'Escribe una edad válida.' }, 400);
    if (rasgos.length < 8) return json({ error: 'Describe rasgos o señas distintivas.' }, 400);
    if ((estadoBusqueda !== 'buscando') && !entidadEncontrado) return json({ error: 'Indica en qué estado/entidad se encontró.' }, 400);
    let foto = null;
    if (b.foto) {
      const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.foto));
      if (!m) return json({ error: 'La foto debe ser JPG, PNG o WebP.' }, 400);
      if (m[2].length > 900000) return json({ error: 'La foto es demasiado grande; se reduce sola al elegirla, intenta otra.' }, 400);
      foto = { tipo: `image/${m[1]}`, datos: m[2] };
    }
    const folio = 'VLV-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const codigo = Math.random().toString(36).slice(2, 10).toUpperCase();
    const rec = { folio, codigoHash: await sha256(codigo), nombre, edad, rasgos, estadoBusqueda, entidadEncontrado, entidadDesaparicion, municipioDesaparicion, condicion, contacto: clean(b.contacto, 120), foto: !!foto, moderacion: 'pendiente', fecha: new Date().toISOString() };
    await env.REPORTES.put('rep:' + folio, JSON.stringify(rec));
    if (foto) await env.REPORTES.put('foto:' + folio, JSON.stringify(foto));
    return json({ ok: true, folio, codigo, mensaje: 'Reporte recibido. Queda en revisión antes de publicarse para evitar abusos y datos falsos. Guarda tu folio y código: con ellos puedes avisar si aparece.' });
  }
  if (req.method === 'POST' && url.pathname === '/api/reportes/actualizar') {
    if (!(await rateLimit(env, req, 'actualizar', 20, 3600))) return json({ error: 'Demasiados intentos. Espera un poco.' }, 429);
    let b; try { b = await req.json(); } catch { return json({ error: 'Datos no válidos.' }, 400); }
    const folio = clean(b.folio, 40).toUpperCase();
    const raw = await env.REPORTES.get('rep:' + folio);
    if (!raw) return json({ error: 'No se encontró ese folio.' }, 404);
    const r = JSON.parse(raw);
    if ((await sha256(clean(b.codigo, 30).toUpperCase())) !== r.codigoHash) return json({ error: 'Código incorrecto.' }, 403);
    if (!ESTADOS.includes(b.estadoBusqueda)) return json({ error: 'Elige aparecido o encontrado.' }, 400);
    r.estadoBusqueda = b.estadoBusqueda;
    r.entidadEncontrado = clean(b.entidadEncontrado, 60) || r.entidadEncontrado;
    r.condicion = CONDICIONES.includes(b.condicion) ? b.condicion : r.condicion;
    r.moderacion = 'pendiente'; // toda actualización se revisa antes de republicar
    r.actualizado = new Date().toISOString();
    await env.REPORTES.put('rep:' + folio, JSON.stringify(r));
    return json({ ok: true, mensaje: 'Gracias por avisar. La actualización queda en revisión antes de publicarse.' });
  }
  return json({ error: 'Método no permitido.' }, 405);
}

async function handleFoto(env, folio) {
  if (!env.REPORTES) return new Response('No disponible', { status: 503 });
  const rawRep = await env.REPORTES.get('rep:' + folio);
  if (!rawRep || JSON.parse(rawRep).moderacion !== 'aprobado') return new Response('No disponible', { status: 404 });
  const raw = await env.REPORTES.get('foto:' + folio);
  if (!raw) return new Response('Sin foto', { status: 404 });
  const f = JSON.parse(raw);
  const bin = atob(f.datos); const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return new Response(buf, { headers: { 'content-type': f.tipo, 'cache-control': 'public, max-age=3600' } });
}

async function handleAdmin(req, env, url) {
  if (!env.REPORTES) return json({ error: 'Reportes no activados.' }, 503);
  if (!env.ADMIN_PASSWORD) return json({ error: 'Moderación aún no configurada: falta ADMIN_PASSWORD en Cloudflare.' }, 503);
  const pass = req.headers.get('x-admin-password') || '';
  if ((await sha256(pass)) !== (await sha256(env.ADMIN_PASSWORD))) return json({ error: 'Contraseña incorrecta.' }, 403);
  if (req.method === 'GET') {
    const list = await env.REPORTES.list({ prefix: 'rep:', limit: 200 });
    const out = [];
    for (const k of list.keys) { const raw = await env.REPORTES.get(k.name); if (raw) { const r = JSON.parse(raw); delete r.codigoHash; out.push(r); } }
    out.sort((a, b) => b.fecha.localeCompare(a.fecha));
    return json({ reportes: out });
  }
  if (req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const folio = clean(b.folio, 40).toUpperCase();
    const raw = await env.REPORTES.get('rep:' + folio);
    if (!raw) return json({ error: 'No existe.' }, 404);
    const r = JSON.parse(raw);
    if (b.accion === 'aprobar') r.moderacion = 'aprobado';
    else if (b.accion === 'rechazar') r.moderacion = 'rechazado';
    else if (b.accion === 'borrar') { await env.REPORTES.delete('rep:' + folio); await env.REPORTES.delete('foto:' + folio); return json({ ok: true }); }
    else return json({ error: 'Acción no válida.' }, 400);
    await env.REPORTES.put('rep:' + folio, JSON.stringify(r));
    return json({ ok: true, moderacion: r.moderacion });
  }
  return json({ error: 'Método no permitido.' }, 405);
}

// --- Indicios y avistamientos: solo se publican con confianza >= 95/100 ---
// Método declarado (puntaje de evidencia, NO probabilidad estadística calibrada
// ni certeza absoluta): moderación humana aprobada 25 + foto 15 + estado y
// municipio coinciden con reporte aprobado 20 + nombre/folio coincide 15 +
// >=3 rasgos distintivos coinciden 15 + fecha/hora/lugar concretos 10 = 100.
// Sin inventar ubicaciones ni fosas: solo datos reportados por la gente.
const TIPOS_INDICIO = ['avistamiento', 'foto-camara', 'ropa-objeto', 'vehiculo', 'ultimo-lugar', 'otro'];
const UMBRAL_CONFIANZA = 95;
const norm = v => String(v ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const palabras = v => new Set(norm(v).split(/[^a-z0-9ñ]+/).filter(w => w.length >= 4));

async function reportesAprobados(env) {
  const list = await env.REPORTES.list({ prefix: 'rep:', limit: 200 });
  const out = [];
  for (const k of list.keys) { const raw = await env.REPORTES.get(k.name); if (raw) { const r = JSON.parse(raw); if (r.moderacion === 'aprobado') out.push(r); } }
  return out;
}

// Cruce indicio <-> reporte aprobado y puntaje de evidencia con desglose.
function puntuarIndicio(ind, reportes) {
  let mejor = null;
  for (const r of reportes) {
    let pts = 0; const razones = [];
    if (norm(ind.entidad) && norm(ind.entidad) === norm(r.entidadDesaparicion)) { pts += 10; razones.push('estado coincide'); }
    if (norm(ind.municipio) && norm(ind.municipio) === norm(r.municipioDesaparicion)) { pts += 10; razones.push('municipio coincide'); }
    const nombreOk = (ind.nombre && norm(ind.nombre) === norm(r.nombre)) || (ind.folioPersona && ind.folioPersona.toUpperCase() === String(r.folio).toUpperCase());
    if (nombreOk) { pts += 15; razones.push('nombre/folio coincide'); }
    const rasgosInd = palabras(ind.rasgos + ' ' + ind.descripcion);
    const rasgosRep = palabras(r.rasgos);
    const comunes = [...rasgosInd].filter(w => rasgosRep.has(w));
    const ptsRasgos = Math.min(15, comunes.length * 5);
    if (ptsRasgos) { pts += ptsRasgos; razones.push(comunes.length + ' rasgos coinciden'); }
    if (!mejor || pts > mejor.ptsCruce) mejor = { ptsCruce: pts, razones, reporte: { folio: r.folio, nombre: r.nombre } };
  }
  const desglose = {
    moderacionAprobada: ind.moderacion === 'aprobado' ? 25 : 0,
    foto: ind.foto ? 15 : 0,
    cruceEstadoMunicipioNombreRasgos: mejor ? mejor.ptsCruce : 0,
    fechaHoraLugarConcretos: (ind.fechaVista && ind.lugar && ind.lugar.length >= 8) ? 10 : 0,
  };
  const confianza = Object.values(desglose).reduce((a, b) => a + b, 0);
  return { confianza, desglose, coincidencia: mejor && mejor.ptsCruce > 0 ? { ...mejor.reporte, razones: mejor.razones } : null };
}

async function handleIndicios(req, env, url) {
  if (!env.REPORTES) return json({ error: 'El apartado de indicios aún no está activado en el servidor.' }, 503);
  if (req.method === 'GET') {
    const reportes = await reportesAprobados(env);
    const list = await env.REPORTES.list({ prefix: 'ind:', limit: 200 });
    const out = [];
    for (const k of list.keys) {
      const raw = await env.REPORTES.get(k.name); if (!raw) continue;
      const i = JSON.parse(raw);
      if (i.moderacion !== 'aprobado') continue;
      const { confianza, desglose, coincidencia } = puntuarIndicio(i, reportes);
      if (confianza < UMBRAL_CONFIANZA) continue; // no mostrar <95: no difundir datos falsos
      out.push({ folio: i.folio, tipo: i.tipo, nombre: i.nombre, descripcion: i.descripcion, rasgos: i.rasgos, entidad: i.entidad, municipio: i.municipio, lugar: i.lugar, fechaVista: i.fechaVista, lat: i.lat, lng: i.lng, confianza, desglose, coincidencia, foto: i.foto ? `/api/indicios/foto/${i.folio}` : null });
    }
    out.sort((a, b) => b.fechaVista.localeCompare(a.fechaVista));
    return json({ umbral: UMBRAL_CONFIANZA, metodo: 'Puntaje de evidencia declarado (moderación 25 + foto 15 + cruce estado/municipio/nombre/rasgos 50 + fecha/hora/lugar 10). No es probabilidad estadística calibrada ni certeza absoluta; no confirma identidad ni ubicación.', indicios: out.slice(0, 60) });
  }
  if (req.method === 'POST' && url.pathname === '/api/indicios') {
    if (!(await rateLimit(env, req, 'indicios', 5, 3600))) return json({ error: 'Demasiados indicios desde esta conexión. Espera una hora o usa los canales oficiales (911 / 089).' }, 429);
    let b; try { b = await req.json(); } catch { return json({ error: 'Datos no válidos.' }, 400); }
    if (b.website) return json({ error: 'No se pudo enviar.' }, 400);
    const tipo = TIPOS_INDICIO.includes(b.tipo) ? b.tipo : 'otro';
    const descripcion = clean(b.descripcion, 800), rasgos = clean(b.rasgos, 600);
    const entidad = clean(b.entidad, 60), municipio = clean(b.municipio, 80), lugar = clean(b.lugar, 160);
    const fechaVista = clean(b.fechaVista, 40);
    const t = Date.parse(fechaVista);
    if (descripcion.length < 12) return json({ error: 'Describe qué viste, con detalle.' }, 400);
    if (!entidad || !municipio || lugar.length < 8) return json({ error: 'Indica estado, municipio y lugar de referencia concretos.' }, 400);
    if (!Number.isFinite(t) || t > Date.now() + 86400000) return json({ error: 'Indica una fecha y hora válidas, no futuras.' }, 400);
    let lat = null, lng = null;
    if (b.lat != null && b.lng != null) {
      lat = Math.round(Number(b.lat) * 1000) / 1000; lng = Math.round(Number(b.lng) * 1000) / 1000;
      if (!(lat >= 14 && lat <= 33 && lng >= -118 && lng <= -86)) return json({ error: 'Coordenadas fuera de México.' }, 400);
    }
    let foto = null;
    if (b.foto) {
      const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.foto));
      if (!m) return json({ error: 'La foto debe ser JPG, PNG o WebP.' }, 400);
      if (m[2].length > 900000) return json({ error: 'La foto es demasiado grande; intenta otra.' }, 400);
      foto = { tipo: `image/${m[1]}`, datos: m[2] };
    }
    const folio = 'IND-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const rec = { folio, tipo, nombre: clean(b.nombre, 90), folioPersona: clean(b.folio, 40), descripcion, rasgos, entidad, municipio, lugar, fechaVista: new Date(t).toISOString(), lat, lng, contacto: clean(b.contacto, 120), foto: !!foto, moderacion: 'pendiente', fecha: new Date().toISOString() };
    await env.REPORTES.put('ind:' + folio, JSON.stringify(rec));
    if (foto) await env.REPORTES.put('indfoto:' + folio, JSON.stringify(foto));
    return json({ ok: true, folio, mensaje: 'Indicio recibido. Queda en revisión; solo se publica si alcanza confianza de 95/100 o más según el método declarado. Si hay peligro ahora, llama al 911.' });
  }
  return json({ error: 'Método no permitido.' }, 405);
}

async function handleFotoIndicio(env, folio) {
  if (!env.REPORTES) return new Response('No disponible', { status: 503 });
  const rawInd = await env.REPORTES.get('ind:' + folio);
  if (!rawInd) return new Response('No disponible', { status: 404 });
  const ind = JSON.parse(rawInd);
  if (ind.moderacion !== 'aprobado') return new Response('No disponible', { status: 404 });
  const { confianza } = puntuarIndicio(ind, await reportesAprobados(env));
  if (confianza < UMBRAL_CONFIANZA) return new Response('No disponible', { status: 404 });
  const raw = await env.REPORTES.get('indfoto:' + folio);
  if (!raw) return new Response('Sin foto', { status: 404 });
  const f = JSON.parse(raw);
  const bin = atob(f.datos); const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return new Response(buf, { headers: { 'content-type': f.tipo, 'cache-control': 'public, max-age=3600' } });
}

async function handleAdminIndicios(req, env) {
  if (!env.REPORTES) return json({ error: 'Indicios no activados.' }, 503);
  if (!env.ADMIN_PASSWORD) return json({ error: 'Moderación aún no configurada: falta ADMIN_PASSWORD en Cloudflare.' }, 503);
  const pass = req.headers.get('x-admin-password') || '';
  if ((await sha256(pass)) !== (await sha256(env.ADMIN_PASSWORD))) return json({ error: 'Contraseña incorrecta.' }, 403);
  if (req.method === 'GET') {
    const reportes = await reportesAprobados(env);
    const list = await env.REPORTES.list({ prefix: 'ind:', limit: 200 });
    const out = [];
    for (const k of list.keys) { const raw = await env.REPORTES.get(k.name); if (raw) { const i = JSON.parse(raw); out.push({ ...i, ...puntuarIndicio(i, reportes) }); } }
    out.sort((a, b) => b.fecha.localeCompare(a.fecha));
    return json({ umbral: UMBRAL_CONFIANZA, indicios: out });
  }
  if (req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const folio = clean(b.folio, 40).toUpperCase();
    const raw = await env.REPORTES.get('ind:' + folio);
    if (!raw) return json({ error: 'No existe.' }, 404);
    const i = JSON.parse(raw);
    if (b.accion === 'aprobar') i.moderacion = 'aprobado';
    else if (b.accion === 'rechazar') i.moderacion = 'rechazado';
    else if (b.accion === 'borrar') { await env.REPORTES.delete('ind:' + folio); await env.REPORTES.delete('indfoto:' + folio); return json({ ok: true }); }
    else return json({ error: 'Acción no válida.' }, 400);
    await env.REPORTES.put('ind:' + folio, JSON.stringify(i));
    return json({ ok: true, moderacion: i.moderacion, ...puntuarIndicio(i, await reportesAprobados(env)) });
  }
  return json({ error: 'Método no permitido.' }, 405);
}


export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/health') return json({ ok: true, sitio: 'FARO México — Vuelve', reportes: !!env.REPORTES, indicios: !!env.REPORTES, umbralConfianza: 95 });
    if (url.pathname === '/api/assistant' || url.pathname === '/api/analyze-document') {
      return json({ error: 'El servicio de IA en servidor no está configurado en este entorno. Usa el «Modo local gratuito».' }, 503);
    }
    if (url.pathname.startsWith('/api/reportes/foto/')) return handleFoto(env, decodeURIComponent(url.pathname.split('/').pop()).toUpperCase());
    if (url.pathname.startsWith('/api/reportes')) return handleReportes(req, env, url);
    if (url.pathname.startsWith('/api/admin/reportes')) return handleAdmin(req, env, url);
    if (url.pathname.startsWith('/api/indicios/foto/')) return handleFotoIndicio(env, decodeURIComponent(url.pathname.split('/').pop()).toUpperCase());
    if (url.pathname.startsWith('/api/indicios')) return handleIndicios(req, env, url);
    if (url.pathname.startsWith('/api/admin/indicios')) return handleAdminIndicios(req, env);
    const res = await env.ASSETS.fetch(req);
    if (res.status === 404 && !url.pathname.includes('.')) {
      return env.ASSETS.fetch(new Request(new URL('/index.html', url), req));
    }
    // Etiqueta destacada al inicio: acceso directo a reportar con foto sin registro.
    if ((url.pathname === '/' || url.pathname === '/index.html') && (res.headers.get('content-type') || '').includes('text/html')) {
      const banner = '<div style="background:#8a1f1f;text-align:center;padding:12px 16px;font:700 15px system-ui,sans-serif"><a href="/reportar.html" style="color:#fff;text-decoration:none">📷 Reportar con foto sin registro · Desaparecidos por estado y municipio</a><br><a href="/indicios.html" style="color:#ffe9a8;text-decoration:none">🔎 Indicios y avistamientos · solo confianza ≥95/100 →</a></div>';
      return new HTMLRewriter()
        .on('body', { element(el) { el.prepend(banner, { html: true }); } })
        .transform(res);
    }
    return res;
  }
};
