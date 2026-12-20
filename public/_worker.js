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

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/health') return json({ ok: true, sitio: 'FARO México — Vuelve', reportes: !!env.REPORTES });
    if (url.pathname === '/api/assistant' || url.pathname === '/api/analyze-document') {
      return json({ error: 'El servicio de IA en servidor no está configurado en este entorno. Usa el «Modo local gratuito».' }, 503);
    }
    if (url.pathname.startsWith('/api/reportes/foto/')) return handleFoto(env, decodeURIComponent(url.pathname.split('/').pop()).toUpperCase());
    if (url.pathname.startsWith('/api/reportes')) return handleReportes(req, env, url);
    if (url.pathname.startsWith('/api/admin/reportes')) return handleAdmin(req, env, url);
    const res = await env.ASSETS.fetch(req);
    if (res.status === 404 && !url.pathname.includes('.')) {
      return env.ASSETS.fetch(new Request(new URL('/index.html', url), req));
    }
    // Etiqueta destacada al inicio: acceso directo a reportar con foto sin registro.
    if ((url.pathname === '/' || url.pathname === '/index.html') && (res.headers.get('content-type') || '').includes('text/html')) {
      const banner = '<a href="/reportar.html" style="display:block;background:#8a1f1f;color:#fff;text-align:center;padding:12px 16px;font:700 15px system-ui,sans-serif;text-decoration:none">📷 Reportar con foto sin registro · Desaparecidos por estado y municipio →</a>';
      return new HTMLRewriter()
        .on('body', { element(el) { el.prepend(banner, { html: true }); } })
        .transform(res);
    }
    return res;
  }
};
