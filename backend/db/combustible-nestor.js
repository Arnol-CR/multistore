// Pone L 50 de combustible a Nestor en cada día con órdenes de casillero de ESTE AÑO que no tiene combustible.
// Uso (desde la carpeta backend):
//   node db/combustible-nestor.js            → PRUEBA: muestra los días y deshace todo
//   node db/combustible-nestor.js --aplicar  → lo guarda
const { sql, poolPromise } = require('./connection');
const { aplicar, MONTO } = require('../jobs/combustible-nestor');
const guardar = process.argv.includes('--aplicar');

(async () => {
  const pool = await poolPromise;
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    const y = new Date().getFullYear();
    const r = await aplicar({ desde: `${y}-01-01`, hasta: `${y}-12-31`, tx });
    console.log(`Persona: ${r.nestor}`);
    if (r.ligadas) console.log(`Órdenes que no tenían registro de combustible y se ligaron a su día: ${r.ligadas}`);
    console.log(`Días que reciben L ${MONTO}: ${r.fechas.length}  (total L ${(r.fechas.length * MONTO).toFixed(2)})`);
    r.fechas.forEach(f => console.log('  ' + f));
    if (guardar) { await tx.commit(); console.log('\nGuardado.'); }
    else { await tx.rollback(); console.log('\nPRUEBA: no se guardó nada. Si está bien, corré:  node db/combustible-nestor.js --aplicar'); }
    process.exit(0);
  } catch (e) { try { await tx.rollback(); } catch (_) {} console.error('Error:', e.message); process.exit(1); }
})();
