const express = require('express');
const router = express.Router();
const { permiso } = require('../middleware/auth.middleware');
const { editarPago, eliminarPago, registrarPago, getDatos, getBancos, crearGasto, editarGasto, editarCombustible, editarPuntos, guardarCapital, crearTransferencia, anularTransferencia } = require('../controllers/finanzas.controller');

router.use(permiso('finanzas'));  // según el perfil: ver (solo consultar) o editar; el administrador, todo
router.get('/datos', getDatos);
router.get('/bancos', getBancos);
router.post('/gastos', crearGasto);
router.put('/gastos', editarGasto);
router.put('/combustible', editarCombustible);
router.put('/puntos', editarPuntos);
router.post('/capital', guardarCapital);
router.post('/pago', registrarPago);
router.put('/pago/:id', editarPago);
router.delete('/pago/:id', eliminarPago);
router.post('/transferencia', crearTransferencia);
router.delete('/transferencia/:ref', anularTransferencia);

module.exports = router;
