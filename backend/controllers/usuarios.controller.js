// Usuarios (A_Vendedores) y perfiles de permisos (A_Perfiles)
const { sql, poolPromise } = require('../db/connection');
const { limpiarCache } = require('../middleware/auth.middleware');

const txt = v => (v == null ? null : String(v).trim() || null);
const MODULOS = ['dashboard', 'crear-pedidos', 'pedidos', 'trazabilidad', 'tracking', 'cotizaciones', 'asignar-precios', 'clientes', 'catalogo', 'cuentas', 'finanzas', 'usuarios'];
const NIVELES = ['no', 'ver', 'editar'];
const fotoOk = f => f == null || f === '' || (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f) && f.length < 400000);
const err = (res, e, n = 500) => res.status(n).json({ ok: false, error: e.message || e });

// Ventas del mes de cada vendedor (por fecha del pedido), para las metas
const VENTAS_MES = `
  SELECT D.IdVendedor, SUM(ISNULL(D.ValorCobroCliente, 0)) AS VentasMes, SUM(CASE WHEN ISNULL(D.ValorCobroCliente, 0) > 0 THEN ISNULL(D.CantidadArticulos, 1) ELSE 0 END) AS ArticulosMes
  FROM C_DetallePedido D JOIN C_Pedidos P ON P.IdPedido = D.IdPedido
  WHERE P.FechaPedido >= DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1) AND P.FechaPedido < DATEADD(MONTH, 1, DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1))
  GROUP BY D.IdVendedor`;

async function yo(req, res) {
  try {
    const pool = await poolPromise;
    const r = (await pool.request().input('Id', sql.Int, req.usuario.id).query(`
      SELECT V.IdVendedor, V.Nombres, V.Apellidos, V.Foto, V.MetaVentas, V.MetaArticulos, P.Nombre AS Perfil,
             ISNULL(M.VentasMes, 0) AS VentasMes, ISNULL(M.ArticulosMes, 0) AS ArticulosMes
      FROM A_Vendedores V LEFT JOIN A_Perfiles P ON P.IdPerfil = V.IdPerfil
      LEFT JOIN (${VENTAS_MES}) M ON M.IdVendedor = V.IdVendedor WHERE V.IdVendedor = @Id`)).recordset[0];
    if (!r) return err(res, 'No encontré tu usuario', 404);
    res.json({ ok: true, data: { ...r, esAdmin: req.usuario.esAdmin, permisos: req.usuario.permisos || {} } });
  } catch (e) { err(res, e); }
}

async function listar(req, res) {
  try {
    const pool = await poolPromise;
    const [u, p] = await Promise.all([
      pool.request().query(`
        SELECT V.IdVendedor, V.Nombres, V.Apellidos, V.DNI, V.Celular, V.Correo, V.CodigoVendedor, V.IdPerfil, P.Nombre AS Perfil, ISNULL(P.EsAdmin, 0) AS EsAdmin,
               ISNULL(V.Activo, 1) AS Activo, V.Foto, V.MetaVentas, V.MetaArticulos, ISNULL(M.VentasMes, 0) AS VentasMes, ISNULL(M.ArticulosMes, 0) AS ArticulosMes
        FROM A_Vendedores V LEFT JOIN A_Perfiles P ON P.IdPerfil = V.IdPerfil
        LEFT JOIN (${VENTAS_MES}) M ON M.IdVendedor = V.IdVendedor
        ORDER BY ISNULL(V.Activo, 1) DESC, V.Nombres`),
      pool.request().query(`SELECT P.IdPerfil, P.Nombre, P.EsAdmin, P.Permisos, (SELECT COUNT(*) FROM A_Vendedores V WHERE V.IdPerfil = P.IdPerfil) AS Usuarios FROM A_Perfiles P ORDER BY P.EsAdmin DESC, P.Nombre`)
    ]);
    res.json({ ok: true, usuarios: u.recordset, perfiles: p.recordset.map(x => { let m = {}; try { m = JSON.parse(x.Permisos || '{}'); } catch (e) {} return { ...x, Permisos: m }; }) });
  } catch (e) { err(res, e); }
}

// Datos de un usuario desde el formulario; la contraseña solo cambia si viene escrita
function leerUsuario(b) {
  const u = { nombres: txt(b.nombres), apellidos: txt(b.apellidos), dni: txt(b.dni), celular: txt(b.celular), correo: txt(b.correo), codigo: txt(b.codigo),
    idPerfil: parseInt(b.idPerfil) || null, activo: b.activo === false || b.activo === 0 || b.activo === '0' ? 0 : 1,
    metaVentas: parseFloat(b.metaVentas) > 0 ? parseFloat(b.metaVentas) : null, metaArticulos: parseInt(b.metaArticulos) > 0 ? parseInt(b.metaArticulos) : null,
    foto: b.foto === undefined ? undefined : (b.foto || null), clave: txt(b.contrasena) };
  if (!u.nombres) throw new Error('El nombre es obligatorio');
  if (!u.correo) throw new Error('El correo (usuario para entrar) es obligatorio');
  if (!u.idPerfil) throw new Error('Elegí un perfil');
  if (u.clave && u.clave.length < 4) throw new Error('La contraseña debe tener al menos 4 caracteres');
  if (u.foto !== undefined && !fotoOk(u.foto)) throw new Error('La foto no es válida o es muy grande');
  return u;
}
const entradas = (r, u) => r.input('Nom', sql.NVarChar(sql.MAX), u.nombres).input('Ape', sql.NVarChar(sql.MAX), u.apellidos).input('DNI', sql.NVarChar(sql.MAX), u.dni)
  .input('Cel', sql.NVarChar(sql.MAX), u.celular).input('Cor', sql.NVarChar(sql.MAX), u.correo).input('Cod', sql.NVarChar(sql.MAX), u.codigo)
  .input('Per', sql.Int, u.idPerfil).input('Act', sql.Bit, u.activo).input('MV', sql.Decimal(18, 2), u.metaVentas).input('MA', sql.Int, u.metaArticulos);

async function revisar(tx, u, id) {
  const r = (await new sql.Request(tx).input('Cor', sql.NVarChar(400), u.correo).input('Id', sql.Int, id || 0).input('Per', sql.Int, u.idPerfil).query(`
    SELECT (SELECT COUNT(*) FROM A_Vendedores WHERE LOWER(LTRIM(RTRIM(Correo))) = LOWER(@Cor) AND IdVendedor <> @Id) AS Repetido,
           (SELECT EsAdmin FROM A_Perfiles WHERE IdPerfil = @Per) AS EsAdmin`)).recordset[0];
  if (r.Repetido) throw new Error('Ya hay otro usuario con ese correo');
  if (r.EsAdmin == null) throw new Error('Ese perfil no existe');
  return !!r.EsAdmin;
}

async function crear(req, res) {
  const pool = await poolPromise, tx = new sql.Transaction(pool);
  try {
    const u = leerUsuario(req.body || {});
    if (!u.clave) throw new Error('Poné una contraseña');
    await tx.begin();
    const esAdmin = await revisar(tx, u);
    const r = await entradas(new sql.Request(tx), u).input('Cla', sql.NVarChar(sql.MAX), u.clave).input('Adm', sql.Bit, esAdmin).input('Foto', sql.NVarChar(sql.MAX), u.foto || null).query(`
      DECLARE @Id int;
      IF COLUMNPROPERTY(OBJECT_ID('dbo.A_Vendedores'), 'IdVendedor', 'IsIdentity') = 1
      BEGIN
        INSERT INTO A_Vendedores (DNI, Nombres, Apellidos, Celular, Correo, CodigoVendedor, Contraseña, EsAdministrador, IdPerfil, Activo, MetaVentas, MetaArticulos, Foto)
        VALUES (@DNI, @Nom, @Ape, @Cel, @Cor, @Cod, @Cla, @Adm, @Per, @Act, @MV, @MA, @Foto);
        SET @Id = SCOPE_IDENTITY();
      END
      ELSE
      BEGIN
        SELECT @Id = ISNULL(MAX(IdVendedor), 0) + 1 FROM A_Vendedores WITH (UPDLOCK, HOLDLOCK);
        INSERT INTO A_Vendedores (IdVendedor, DNI, Nombres, Apellidos, Celular, Correo, CodigoVendedor, Contraseña, EsAdministrador, IdPerfil, Activo, MetaVentas, MetaArticulos, Foto)
        VALUES (@Id, @DNI, @Nom, @Ape, @Cel, @Cor, @Cod, @Cla, @Adm, @Per, @Act, @MV, @MA, @Foto);
      END
      SELECT @Id AS Id;`);
    await tx.commit();
    res.json({ ok: true, id: r.recordset[0].Id });
  } catch (e) { try { await tx.rollback(); } catch (_) {} err(res, e, /obligatorio|Elegí|Poné|Ya hay|no existe|contraseña|foto/i.test(e.message) ? 400 : 500); }
}

async function editar(req, res) {
  const pool = await poolPromise, tx = new sql.Transaction(pool);
  try {
    const id = parseInt(req.params.id), u = leerUsuario(req.body || {});
    if (!id) throw new Error('Usuario no válido');
    await tx.begin();
    const esAdmin = await revisar(tx, u, id);
    // nunca dejar el sistema sin un administrador activo
    if (!esAdmin || !u.activo) {
      const otros = (await new sql.Request(tx).input('Id', sql.Int, id).query(`
        SELECT COUNT(*) AS N FROM A_Vendedores V JOIN A_Perfiles P ON P.IdPerfil = V.IdPerfil WHERE P.EsAdmin = 1 AND ISNULL(V.Activo, 1) = 1 AND V.IdVendedor <> @Id`)).recordset[0].N;
      if (!otros) throw new Error('Tiene que quedar al menos un administrador activo');
    }
    if (id === req.usuario.id && !u.activo) throw new Error('No podés desactivar tu propio usuario');
    const rq = entradas(new sql.Request(tx), u).input('Id', sql.Int, id).input('Adm', sql.Bit, esAdmin);
    const sets = ['DNI = @DNI', 'Nombres = @Nom', 'Apellidos = @Ape', 'Celular = @Cel', 'Correo = @Cor', 'CodigoVendedor = @Cod', 'IdPerfil = @Per', 'EsAdministrador = @Adm', 'Activo = @Act', 'MetaVentas = @MV', 'MetaArticulos = @MA'];
    if (u.clave) { rq.input('Cla', sql.NVarChar(sql.MAX), u.clave); sets.push('Contraseña = @Cla'); }
    if (u.foto !== undefined) { rq.input('Foto', sql.NVarChar(sql.MAX), u.foto); sets.push('Foto = @Foto'); }
    const r = await rq.query(`UPDATE A_Vendedores SET ${sets.join(', ')} WHERE IdVendedor = @Id`);
    if (!r.rowsAffected[0]) throw new Error('No encontré ese usuario');
    await tx.commit();
    limpiarCache();
    res.json({ ok: true });
  } catch (e) { try { await tx.rollback(); } catch (_) {} err(res, e, /obligatorio|Elegí|Ya hay|no existe|contraseña|foto|administrador|propio|válido|encontré/i.test(e.message) ? 400 : 500); }
}

// Cada usuario puede cambiar su propia foto y su contraseña
async function miPerfil(req, res) {
  try {
    const b = req.body || {}, rq = (await poolPromise).request().input('Id', sql.Int, req.usuario.id), sets = [];
    if (b.foto !== undefined) { if (!fotoOk(b.foto || null)) throw new Error('La foto no es válida o es muy grande'); rq.input('Foto', sql.NVarChar(sql.MAX), b.foto || null); sets.push('Foto = @Foto'); }
    if (txt(b.nueva)) {
      if (txt(b.nueva).length < 4) throw new Error('La contraseña debe tener al menos 4 caracteres');
      const ok = (await (await poolPromise).request().input('Id', sql.Int, req.usuario.id).input('A', sql.NVarChar(sql.MAX), txt(b.actual) || '')
        .query(`SELECT COUNT(*) AS N FROM A_Vendedores WHERE IdVendedor = @Id AND Contraseña = @A`)).recordset[0].N;
      if (!ok) throw new Error('La contraseña actual no es correcta');
      rq.input('Cla', sql.NVarChar(sql.MAX), txt(b.nueva)); sets.push('Contraseña = @Cla');
    }
    if (!sets.length) return res.json({ ok: true });
    await rq.query(`UPDATE A_Vendedores SET ${sets.join(', ')} WHERE IdVendedor = @Id`);
    res.json({ ok: true });
  } catch (e) { err(res, e, 400); }
}

function leerPerfil(b) {
  const nombre = txt(b.nombre); if (!nombre) throw new Error('Poné el nombre del perfil');
  const permisos = {};
  MODULOS.forEach(m => { const n = (b.permisos || {})[m]; if (NIVELES.includes(n)) permisos[m] = n; });
  return { nombre: nombre.substring(0, 60), esAdmin: !!b.esAdmin, permisos: JSON.stringify(permisos) };
}
async function guardarPerfil(req, res) {
  try {
    const id = parseInt(req.params.id) || null, p = leerPerfil(req.body || {}), pool = await poolPromise;
    const rq = pool.request().input('Nom', sql.NVarChar(60), p.nombre).input('Adm', sql.Bit, p.esAdmin).input('Per', sql.NVarChar(sql.MAX), p.permisos).input('Id', sql.Int, id || 0);
    if ((await pool.request().input('Nom', sql.NVarChar(60), p.nombre).input('Id', sql.Int, id || 0).query(`SELECT COUNT(*) AS N FROM A_Perfiles WHERE Nombre = @Nom AND IdPerfil <> @Id`)).recordset[0].N)
      throw new Error('Ya hay un perfil con ese nombre');
    if (id && !p.esAdmin) {   // quitarle lo de administrador a un perfil: que quede otro admin activo
      const otros = (await pool.request().input('Id', sql.Int, id).query(`SELECT COUNT(*) AS N FROM A_Vendedores V JOIN A_Perfiles P ON P.IdPerfil = V.IdPerfil WHERE P.EsAdmin = 1 AND ISNULL(V.Activo, 1) = 1 AND P.IdPerfil <> @Id`)).recordset[0].N;
      if (!otros) throw new Error('Tiene que quedar al menos un administrador activo');
    }
    if (id) await rq.query(`UPDATE A_Perfiles SET Nombre = @Nom, EsAdmin = @Adm, Permisos = @Per WHERE IdPerfil = @Id; UPDATE A_Vendedores SET EsAdministrador = @Adm WHERE IdPerfil = @Id;`);
    else await rq.query(`INSERT INTO A_Perfiles (Nombre, EsAdmin, Permisos) VALUES (@Nom, @Adm, @Per)`);
    limpiarCache();
    res.json({ ok: true });
  } catch (e) { err(res, e, 400); }
}
async function eliminarPerfil(req, res) {
  try {
    const id = parseInt(req.params.id), pool = await poolPromise;
    const n = (await pool.request().input('Id', sql.Int, id).query(`SELECT COUNT(*) AS N FROM A_Vendedores WHERE IdPerfil = @Id`)).recordset[0].N;
    if (n) throw new Error(`Hay ${n} usuario(s) con este perfil: cambiales el perfil primero`);
    await pool.request().input('Id', sql.Int, id).query(`DELETE FROM A_Perfiles WHERE IdPerfil = @Id`);
    res.json({ ok: true });
  } catch (e) { err(res, e, 400); }
}

module.exports = { yo, listar, crear, editar, miPerfil, guardarPerfil, eliminarPerfil };
