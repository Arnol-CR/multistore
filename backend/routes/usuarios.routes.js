const express = require('express');
const router = express.Router();
const { permiso } = require('../middleware/auth.middleware');
const { yo, listar, crear, editar, miPerfil, guardarPerfil, eliminarPerfil } = require('../controllers/usuarios.controller');

// Lo propio: cualquier usuario con sesión
router.get('/yo', yo);
router.put('/yo', miPerfil);
// Administración de usuarios y perfiles: según el permiso "usuarios" del perfil
router.use(permiso('usuarios'));
router.get('/', listar);
router.post('/', crear);
router.put('/perfiles/:id', guardarPerfil);
router.post('/perfiles', guardarPerfil);
router.delete('/perfiles/:id', eliminarPerfil);
router.put('/:id', editar);

module.exports = router;
