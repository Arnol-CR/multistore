const express = require('express');
const router = express.Router();
const { soloAdmin } = require('../middleware/auth.middleware');
const {
    getTrackingsOrden,
    editarOrden,
    eliminarOrden,
    getDetalleArticulo,
    getNoLlego,
    guardarCombustibleOrden,
    marcarNoLlego,
    // Pestaña 1
    getArticulosSinSeguimiento,
    crearSeguimiento,
    asignarSeguimientoArticulo,
    asignarSeguimientoMasivo,
    // Pestaña 2
    getSeguimientos,
    registrarEntradaCasillero,
    // Pestaña 3
    getEntradasCasillero,
    getArticulosPorSeguimiento,
    getCuentasBanco,
    crearOrdenEntrega,
    asignarOrdenAEntradas,
    // Pestaña 4
    getOrdenes,
    getDetalleOrden,
    marcarEntregado
} = require('../controllers/tracking.controller');

/* PESTAÑA 1 — Ver / asignar / editar tracking a artículos sin seguimiento */
router.get('/sin-seguimiento', getArticulosSinSeguimiento);
router.post('/seguimientos', crearSeguimiento);
router.put('/asignar-seguimiento', asignarSeguimientoArticulo);
router.put('/asignar-seguimiento-masivo', asignarSeguimientoMasivo);

/* PESTAÑA 2 — Entrada a casillero */
router.get('/seguimientos', getSeguimientos);
router.post('/entrada-casillero', registrarEntradaCasillero);

/* PESTAÑA 3 — Orden de pago de casillero (multi-tracking) */
router.get('/entradas-casillero', getEntradasCasillero);
router.get('/articulos/:idSeguimiento', getArticulosPorSeguimiento);
router.get('/detalle-articulo/:id', getDetalleArticulo);
router.get('/no-llego/:id', getNoLlego);
router.put('/no-llego', marcarNoLlego);
router.put('/ordenes/:idOrden/combustible', guardarCombustibleOrden);
router.get('/cuentas', getCuentasBanco);
router.post('/ordenes-entrega', crearOrdenEntrega);
router.put('/ordenes-entrega/asignar', asignarOrdenAEntradas);

/* PESTAÑA 4 — Consulta de órdenes */
router.get('/ordenes', getOrdenes);
router.get('/ordenes/:idOrden/detalle', getDetalleOrden);
router.get('/ordenes/:idOrden/trackings', getTrackingsOrden);
router.put('/ordenes-entrega/:idOrden', editarOrden);
router.delete('/ordenes-entrega/:idOrden', soloAdmin, eliminarOrden);
router.put('/entregado', marcarEntregado);

module.exports = router;
