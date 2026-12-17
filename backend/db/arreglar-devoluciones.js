// Corrige cómo se calculan las devoluciones a clientes (IdMovimiento 5) en el saldo guardado (C_Clientes.Saldo).
// Una devolución es dinero que le REGRESAMOS al cliente: su saldo SUBE (o baja su saldo a favor).
// El procedimiento RecalcularSaldoClientes las restaba, como si fueran pagos.
// (El saldo que muestra la web ya las sumaba bien; esto arregla el saldo guardado que usan otras pantallas.)
// Uso (desde la carpeta backend):
//   node db/arreglar-devoluciones.js            → solo muestra las devoluciones y a quién les cambia el saldo
//   node db/arreglar-devoluciones.js --aplicar  → corrige el procedimiento y recalcula los saldos
const { sql, poolPromise } = require('./connection');
const aplicar = process.argv.includes('--aplicar');

(async () => {
  try {
    const pool = await poolPromise;
    const dev = (await pool.request().query(`
      SELECT MC.IdMovimientoCliente, CONVERT(varchar(10), MC.FechaMovimiento, 23) AS Fecha, CONCAT(C.Nombre, ' ', C.Apellido) AS Cliente,
             MC.Monto, CB.NombreCuenta AS Cuenta, MC.NumeroReferencia AS Ref
      FROM C_MovimientoClientes MC JOIN C_Clientes C ON C.IdCliente = MC.IdCliente
      LEFT JOIN A_CuentaBanco CB ON CB.IdCuentaBanco = MC.IdCuentaBanco
      WHERE MC.IdMovimiento = 5 ORDER BY MC.FechaMovimiento`)).recordset;
    console.log(`Devoluciones registradas: ${dev.length}`);
    dev.forEach(d => console.log(`  ${d.Fecha}  ${d.Cliente.padEnd(32)} L ${Number(d.Monto).toFixed(2).padStart(10)}  ${d.Cuenta || 'sin cuenta'}  ${d.Ref || ''}`));
    const tot = dev.reduce((a, d) => a + Number(d.Monto), 0);
    console.log(`Total devuelto: L ${tot.toFixed(2)}. En el saldo guardado cada una estaba restando en vez de sumar (diferencia del doble).`);
    if (!aplicar) { console.log('\nPrueba: no se cambió nada. Para corregir: node db/arreglar-devoluciones.js --aplicar'); process.exit(0); }
    await pool.request().query(`
      ALTER PROCEDURE RecalcularSaldoClientes
      AS
      BEGIN
          SET NOCOUNT ON;
          -- Saldo = compras + devoluciones (dinero que le regresamos) - pagos
          UPDATE C_Clientes
          SET SALDO =
              (SELECT ISNULL(SUM(MC.Monto), 0) FROM C_MovimientoClientes MC WHERE MC.IdCliente = C_Clientes.IdCliente AND MC.IdMovimiento = 4)
            + (SELECT ISNULL(SUM(ABS(MC.Monto)), 0) FROM C_MovimientoClientes MC WHERE MC.IdCliente = C_Clientes.IdCliente AND MC.IdMovimiento = 5)
            - (SELECT ISNULL(SUM(MC.Monto), 0) FROM C_MovimientoClientes MC WHERE MC.IdCliente = C_Clientes.IdCliente AND MC.IdMovimiento = 3);
      END`);
    await pool.request().execute('RecalcularSaldoClientes');
    console.log('\nListo: el procedimiento quedó corregido y los saldos recalculados.');
    process.exit(0);
  } catch (e) { console.error('Error:', e.message); process.exit(1); }
})();
