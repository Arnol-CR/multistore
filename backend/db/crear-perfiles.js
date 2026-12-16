// Crea lo necesario para Usuarios y permisos (se puede correr varias veces, no borra nada):
//  - Tabla A_Perfiles (nombre, si es administrador y los módulos que ve)
//  - En A_Vendedores: IdPerfil, Foto, Activo, MetaVentas, MetaArticulos
//  - Perfiles "Administrador" y "Vendedor"; a cada usuario le asigna el suyo según EsAdministrador
// Uso (desde la carpeta backend):  node db/crear-perfiles.js
const { sql, poolPromise } = require('./connection');

const VENDEDOR = { finanzas: 'ver' };   // lo demás queda como hoy; Finanzas solo lectura

(async () => {
  const pool = await poolPromise;
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    const q = t => new sql.Request(tx).query(t);
    await q(`
      IF OBJECT_ID('dbo.A_Perfiles') IS NULL
        CREATE TABLE dbo.A_Perfiles (
          IdPerfil int IDENTITY(1,1) NOT NULL PRIMARY KEY,
          Nombre nvarchar(60) NOT NULL,
          EsAdmin bit NOT NULL DEFAULT 0,
          Permisos nvarchar(max) NULL
        );`);
    const cols = [['IdPerfil', 'int NULL'], ['Foto', 'nvarchar(max) NULL'], ['Activo', 'bit NOT NULL DEFAULT 1'], ['MetaVentas', 'decimal(18,2) NULL'], ['MetaArticulos', 'int NULL']];
    for (const [c, tipo] of cols)
      await q(`IF COL_LENGTH('dbo.A_Vendedores', '${c}') IS NULL ALTER TABLE dbo.A_Vendedores ADD ${c} ${tipo};`);
    await new sql.Request(tx).input('P', sql.NVarChar(sql.MAX), JSON.stringify(VENDEDOR)).query(`
      IF NOT EXISTS (SELECT 1 FROM A_Perfiles WHERE Nombre = 'Administrador') INSERT INTO A_Perfiles (Nombre, EsAdmin, Permisos) VALUES ('Administrador', 1, '{}');
      IF NOT EXISTS (SELECT 1 FROM A_Perfiles WHERE Nombre = 'Vendedor') INSERT INTO A_Perfiles (Nombre, EsAdmin, Permisos) VALUES ('Vendedor', 0, @P);`);
    const r = await q(`
      UPDATE V SET IdPerfil = P.IdPerfil
      FROM A_Vendedores V JOIN A_Perfiles P ON P.Nombre = CASE WHEN ISNULL(V.EsAdministrador, 0) = 1 THEN 'Administrador' ELSE 'Vendedor' END
      WHERE V.IdPerfil IS NULL;`);
    await tx.commit();
    const u = (await pool.request().query(`
      SELECT LTRIM(RTRIM(CONCAT(V.Nombres, ' ', V.Apellidos))) AS N, P.Nombre AS Perfil
      FROM A_Vendedores V LEFT JOIN A_Perfiles P ON P.IdPerfil = V.IdPerfil ORDER BY P.EsAdmin DESC, V.Nombres`)).recordset;
    console.log(`Listo. Usuarios a los que se les puso perfil ahora: ${r.rowsAffected[0]}`);
    u.forEach(x => console.log(`  ${x.N} → ${x.Perfil || 'sin perfil'}`));
    process.exit(0);
  } catch (e) { try { await tx.rollback(); } catch (_) {} console.error('Error:', e.message); process.exit(1); }
})();
