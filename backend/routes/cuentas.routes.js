const express = require('express');
const router  = express.Router();
const { getResumenCuentas, getDetalleCuenta } = require('../controllers/cuentas.controller');
const { permiso } = require('../middleware/auth.middleware');
router.use(permiso('cuentas'));   // según el perfil (solo consulta); el administrador, todo

router.get('/resumen',  getResumenCuentas);
router.get('/detalle',  getDetalleCuenta);

module.exports = router;
