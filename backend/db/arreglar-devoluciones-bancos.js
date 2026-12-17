// Las devoluciones a clientes (IdMovimiento 5) salen de la cuenta, pero Cuentas bancarias las sumaba como INGRESO.
// Corrige los dos procedimientos de bancos para que las resten:
//   Se_ResumenCuentaBancos (saldos de cada cuenta)  y  Se_EstadoCuentaBancos (detalle de movimientos).
// Toma la definición ACTUAL de la base y solo cambia la parte de pagos de clientes.
// Uso (desde la carpeta backend):
//   node db/arreglar-devoluciones-bancos.js            → prueba: muestra qué cambia en cada cuenta
//   node db/arreglar-devoluciones-bancos.js --aplicar  → corrige los procedimientos
const { poolPromise } = require('./connection');
const aplicar = process.argv.includes('--aplicar');

const CAMBIOS = {
  Se_ResumenCuentaBancos: [
    [/SELECT\s+IdCuentaBanco\s*,\s*ABS\(\s*Monto\s*\)\s+FROM\s+vw_Pagos/i,
     'SELECT IdCuentaBanco, CASE WHEN IdTipoMovimiento = 5 THEN -ABS(Monto) ELSE ABS(Monto) END\n        FROM vw_Pagos']
  ],
  Se_EstadoCuentaBancos: [
    [/'Pago cliente: '\s*\+\s*ISNULL\(\s*NombreCompleto\s*,\s*''\s*\)\s*,\s*NumeroReferencia\s*,\s*'Ingreso'\s*,\s*'Pagos'\s*,\s*NULL\s*,\s*ABS\(\s*Monto\s*\)/i,
     `CASE WHEN IdTipoMovimiento = 5 THEN 'Devolución a cliente: ' ELSE 'Pago cliente: ' END + ISNULL(NombreCompleto,''),
               NumeroReferencia,
               CASE WHEN IdTipoMovimiento = 5 THEN 'Egreso' ELSE 'Ingreso' END,
               CASE WHEN IdTipoMovimiento = 5 THEN 'Devoluciones' ELSE 'Pagos' END,
               NULL,
               CASE WHEN IdTipoMovimiento = 5 THEN -ABS(Monto) ELSE ABS(Monto) END`]
  ]
};

(async () => {
  try {
    const pool = await poolPromise;
    const dev = (await pool.request().query(`
      SELECT ISNULL(CB.NombreCuenta, 'Sin cuenta') AS Cuenta, COUNT(*) AS N, SUM(ABS(MC.Monto)) AS Total
      FROM C_MovimientoClientes MC LEFT JOIN A_CuentaBanco CB ON CB.IdCuentaBanco = MC.IdCuentaBanco
      WHERE MC.IdMovimiento = 5 GROUP BY CB.NombreCuenta`)).recordset;
    console.log('Devoluciones a clientes por cuenta:');
    dev.forEach(d => console.log(`  ${d.Cuenta.padEnd(24)} ${String(d.N).padStart(3)}  L ${Number(d.Total).toFixed(2).padStart(10)}  → la cuenta baja L ${(2 * d.Total).toFixed(2)} (antes sumaba, ahora resta)`));
    if (!dev.length) console.log('  (no hay devoluciones registradas)');

    const nuevos = {};
    for (const [proc, reglas] of Object.entries(CAMBIOS)) {
      const def = (await pool.request().query(`SELECT OBJECT_DEFINITION(OBJECT_ID('dbo.${proc}')) AS D`)).recordset[0].D;
      if (!def) throw new Error(`No encontré el procedimiento ${proc}`);
      if (/IdTipoMovimiento\s*=\s*5/i.test(def)) { console.log(`\n${proc}: ya estaba corregido.`); continue; }
      let s = def;
      for (const [re, rep] of reglas) {
        if (!re.test(s)) throw new Error(`${proc}: no encontré la parte de pagos de clientes como esperaba. No se cambió nada; mandale esto a Claudia.`);
        s = s.replace(re, rep);
      }
      nuevos[proc] = s.replace(/CREATE\s+PROCEDURE/i, 'ALTER PROCEDURE');
      console.log(`\n${proc}: listo para corregir.`);
    }
    if (!aplicar) { console.log('\nPrueba: no se cambió nada. Para corregir: node db/arreglar-devoluciones-bancos.js --aplicar'); process.exit(0); }
    for (const [proc, s] of Object.entries(nuevos)) { await pool.request().batch(s); console.log(`${proc}: corregido.`); }
    console.log('\nListo. Recargá Cuentas bancarias: las devoluciones ahora salen como Egreso y restan del saldo.');
    process.exit(0);
  } catch (e) { console.error('Error:', e.message); process.exit(1); }
})();
