// Combustible automático: L 50 por día a Nestor en las órdenes de casillero que no tienen combustible.
// - Al arrancar el servidor y cada 12 horas: órdenes desde el 1 de enero de 2026 que ya cumplieron 3 meses sin combustible.
// - El script db/combustible-nestor.js hace lo mismo con todas las órdenes de este año (una sola vez).
// Solo actúa sobre órdenes que NUNCA tuvieron registro de combustible. Un registro que ya existe no se toca,
// aunque esté en cero: si alguien lo borró o lo puso en cero a mano, se respeta. El pago se marca en Finanzas.
const { sql, poolPromise } = require('../db/connection');

const MONTO = 50, DESDE_SIEMPRE = '2026-01-01';

async function idNestor(pool) {
  const r = await pool.request().query(`SELECT IdVendedor, LTRIM(RTRIM(CONCAT(Nombres, ' ', Apellidos))) AS Nombre
                                        FROM A_Vendedores WHERE Nombres LIKE 'Nestor%' OR Nombres LIKE 'Néstor%'`);
  if (r.recordset.length !== 1) throw new Error(`Esperaba un solo vendedor llamado Nestor y encontré ${r.recordset.length}`);
  return r.recordset[0];
}

// desde/hasta: 'YYYY-MM-DD'. Con tx (transacción) para poder probar sin guardar.
async function aplicar({ desde, hasta, tx }) {
  const pool = await poolPromise;
  const q = () => (tx ? new sql.Request(tx) : pool.request());
  const nestor = await idNestor(pool);
  // 1) órdenes sin registro de combustible: se ligan al de su fecha o se crea uno
  const sueltas = (await q().input('D', sql.Date, desde).input('H', sql.Date, hasta)
    .query(`SELECT IdOrden, Fecha FROM C_OrdenesEntrega WHERE IdCombustible IS NULL AND Fecha BETWEEN @D AND @H`)).recordset;
  const tocados = new Set();
  for (const o of sueltas) {
    let nuevo = false;
    let idc = ((await q().input('F', sql.Date, o.Fecha).query(`SELECT TOP 1 IdCombustible FROM C_Combustible WHERE Fecha = @F ORDER BY IdCombustible`)).recordset[0] || {}).IdCombustible;
    if (!idc) nuevo = true;
    if (!idc) idc = (await q().input('F', sql.Date, o.Fecha).query(`
      IF COLUMNPROPERTY(OBJECT_ID('dbo.C_Combustible'), 'IdCombustible', 'IsIdentity') = 1
        BEGIN INSERT INTO C_Combustible (Fecha, EstaCancelado) VALUES (@F, 0); SELECT CAST(SCOPE_IDENTITY() AS int) AS Id; END
      ELSE
        BEGIN DECLARE @N int = (SELECT ISNULL(MAX(IdCombustible), 0) + 1 FROM C_Combustible WITH (UPDLOCK, HOLDLOCK));
              INSERT INTO C_Combustible (IdCombustible, Fecha, EstaCancelado) VALUES (@N, @F, 0); SELECT @N AS Id; END`)).recordset[0].Id;
    await q().input('O', sql.Int, o.IdOrden).input('C', sql.Int, idc).query(`UPDATE C_OrdenesEntrega SET IdCombustible = @C WHERE IdOrden = @O`);
    if (nuevo) tocados.add(idc);   // un registro que ya existía (aunque esté en cero) no se toca
  }
  if (!tocados.size) return { nestor: nestor.Nombre, fechas: [], ligadas: sueltas.length };
  // 2) solo los registros de esas órdenes nuevas, si están sin monto → L 50 a Nestor
  const ids = [...tocados].map(n => parseInt(n)).filter(Boolean).join(',');
  const r = await q().input('D', sql.Date, desde).input('H', sql.Date, hasta).input('M', sql.Decimal(18, 2), MONTO).input('V', sql.Int, nestor.IdVendedor)
    .query(`DECLARE @Ids TABLE (Id int, Fecha date);
            INSERT INTO @Ids SELECT C.IdCombustible, C.Fecha FROM C_Combustible C
            WHERE ISNULL(C.CantidadPagar, 0) = 0 AND C.Fecha BETWEEN @D AND @H AND C.IdCombustible IN (${ids})
              AND EXISTS (SELECT 1 FROM C_OrdenesEntrega OE WHERE OE.IdCombustible = C.IdCombustible);
            UPDATE C SET CantidadPagar = @M, IdVendedor = @V,
                Observaciones = CASE WHEN ISNULL(C.Observaciones, '') = '' THEN 'Automático: L 50 a Nestor' ELSE C.Observaciones END
            FROM C_Combustible C JOIN @Ids I ON I.Id = C.IdCombustible;
            SELECT CONVERT(varchar(10), Fecha, 23) AS Fecha FROM @Ids;`);
  return { nestor: nestor.Nombre, fechas: r.recordset.map(x => x.Fecha).sort(), ligadas: sueltas.length };
}

// Órdenes desde 2026 con más de 3 meses sin combustible
async function automatico() {
  const h = new Date(); h.setMonth(h.getMonth() - 3);
  const hasta = h.toISOString().slice(0, 10);
  if (hasta < DESDE_SIEMPRE) return;
  try {
    const r = await aplicar({ desde: DESDE_SIEMPRE, hasta });
    if (r.fechas.length) console.log(`Combustible automático: L ${MONTO} a ${r.nestor} en ${r.fechas.length} día(s): ${r.fechas.join(', ')}`);
  } catch (e) { console.error('Combustible automático:', e.message); }
}
function iniciar() { setTimeout(automatico, 30 * 1000); setInterval(automatico, 12 * 60 * 60 * 1000); }

module.exports = { aplicar, automatico, iniciar, MONTO };
