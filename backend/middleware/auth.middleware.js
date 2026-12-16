/**
 * Sesión con token (JWT) y permisos por perfil.
 * - El login firma un token con el Id del usuario (vendedor).
 * - Toda llamada a /api/* debe traer "Authorization: Bearer <token>".
 * - El servidor toma la identidad del TOKEN, no de lo que mande el navegador:
 *   idVendedor/esAdmin en la URL e idUsuario en el cuerpo se reemplazan por los del token.
 * - Si es administrador y qué módulos ve se leen del PERFIL en la base (A_Perfiles),
 *   así un cambio de perfil aplica sin volver a iniciar sesión (se guarda 30 s en memoria).
 */
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { sql, poolPromise } = require('../db/connection');

let SECRET = process.env.JWT_SECRET;
if (!SECRET) {
  SECRET = crypto.randomBytes(48).toString('hex');
  console.warn('⚠  Falta JWT_SECRET en el .env: se usa una clave temporal y las sesiones se cierran al reiniciar el servidor.');
}
const DURACION = process.env.JWT_DURACION || '12h';

// Rutas que NO piden sesión (relativas a /api)
const PUBLICAS = [/^\/auth\/login$/, /^\/cotizaciones\/img$/];

function firmar(u) {
  return jwt.sign({ id: u.id, esAdmin: !!u.esAdmin }, SECRET, { expiresIn: DURACION });
}

// ── Perfil de cada usuario (con caché corta) ──
const cache = new Map();
let hayPerfiles = null;   // false = todavía no se corrió db/crear-perfiles.js
async function perfilDe(id) {
  const c = cache.get(id);
  if (c && Date.now() - c.t < 30000) return c.p;
  const pool = await poolPromise;
  if (hayPerfiles !== true) {
    hayPerfiles = !!(await pool.request().query(`SELECT CASE WHEN OBJECT_ID('dbo.A_Perfiles') IS NOT NULL AND COL_LENGTH('dbo.A_Vendedores', 'IdPerfil') IS NOT NULL THEN 1 ELSE 0 END AS Si`)).recordset[0].Si;
    if (!hayPerfiles) return null;
  }
  const r = (await pool.request().input('Id', sql.Int, id).query(`
    SELECT V.IdVendedor, ISNULL(V.Activo, 1) AS Activo, ISNULL(V.EsAdministrador, 0) AS EsAdministrador,
           P.IdPerfil, P.Nombre AS Perfil, P.EsAdmin, P.Permisos
    FROM A_Vendedores V LEFT JOIN A_Perfiles P ON P.IdPerfil = V.IdPerfil WHERE V.IdVendedor = @Id`)).recordset[0];
  let permisos = {};
  try { permisos = JSON.parse((r && r.Permisos) || '{}') || {}; } catch (e) {}
  const p = r ? { activo: !!r.Activo, esAdmin: r.IdPerfil ? !!r.EsAdmin : !!r.EsAdministrador, perfil: r.Perfil || null, idPerfil: r.IdPerfil || null, permisos } : { activo: false };
  cache.set(id, { t: Date.now(), p });
  return p;
}
function limpiarCache() { cache.clear(); }

async function requiereSesion(req, res, next) {
  if (PUBLICAS.some(r => r.test(req.path))) return next();
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ ok: false, sesion: false, error: 'Iniciá sesión para continuar.' });
  let datos;
  try { datos = jwt.verify(token, SECRET); }
  catch (e) { return res.status(401).json({ ok: false, sesion: false, error: 'La sesión expiró. Volvé a iniciar sesión.' }); }

  let p = null;
  try { p = await perfilDe(datos.id); } catch (e) { console.error('Permisos:', e.message); }
  if (p && !p.activo) return res.status(401).json({ ok: false, sesion: false, error: 'Tu usuario está desactivado.' });
  const esAdmin = p ? p.esAdmin : !!datos.esAdmin;
  req.usuario = { id: datos.id, esAdmin, perfil: p ? p.perfil : null, permisos: p ? p.permisos : {} };
  // Identidad desde el token: nadie puede hacerse pasar por otro usuario o por administrador
  const q = { ...req.query };
  if ('idVendedor' in q || 'esAdmin' in q) { q.idVendedor = String(datos.id); q.esAdmin = esAdmin ? '1' : '0'; }
  Object.defineProperty(req, 'query', { value: q, writable: true, configurable: true, enumerable: true });
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) req.body.idUsuario = datos.id;
  next();
}

function soloAdmin(req, res, next) {
  if (req.usuario && req.usuario.esAdmin) return next();
  res.status(403).json({ ok: false, error: 'Solo el administrador puede hacer esto.' });
}

// Permiso de un módulo según el perfil: 'no' | 'ver' | 'editar'. Consultar (GET) pide 'ver'; lo demás, 'editar'.
function permiso(modulo) {
  return (req, res, next) => {
    const u = req.usuario || {};
    if (u.esAdmin) return next();
    const n = (u.permisos || {})[modulo] || 'no';
    if (n === 'editar' || (n === 'ver' && req.method === 'GET')) return next();
    res.status(403).json({ ok: false, error: n === 'ver' ? 'Tu perfil solo puede ver este módulo.' : 'Tu perfil no tiene acceso a este módulo.' });
  };
}

module.exports = { firmar, requiereSesion, soloAdmin, permiso, limpiarCache, perfilDe };
