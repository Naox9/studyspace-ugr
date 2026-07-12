const express = require('express');
const router = express.Router();

const rateLimit = require('express-rate-limit');
const { verifyToken, authorize } = require('../middleware/auth');
const { validate, registerRules, loginRules, espacioRules, reservaRules } = require('../middleware/validate');

const authCtrl = require('../controllers/authController');
const espaciosCtrl = require('../controllers/espaciosController');
const reservasCtrl = require('../controllers/reservasController');
const adminCtrl = require('../controllers/adminController');

const passport = require('passport');

// ─── RATE LIMITER LOGIN ───────────────────────────────────────────────────────
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10,
  message: { status: 'error', message: 'Demasiados intentos de login. Espera 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── AUTH ─────────────────────────────────────────────────────────────────────
router.post('/auth/register', registerRules, validate, authCtrl.register);
router.post('/auth/login', loginLimiter, loginRules, validate, authCtrl.login);
router.post('/auth/refresh', authCtrl.refresh);
router.post('/auth/logout', authCtrl.logout);
router.get('/auth/me', verifyToken, authCtrl.me);

// Google OAuth 2.0
process.env.GOOGLE_CLIENT_ID && router.get('/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);
process.env.GOOGLE_CLIENT_ID && router.get('/auth/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login?error=oauth' }),
  authCtrl.googleCallback || ((req, res) => {
    res.redirect(`${process.env.FRONTEND_URL}?token=${req.user?.accessToken}`);
  })
);

// ─── ESPACIOS ─────────────────────────────────────────────────────────────────
router.get('/espacios', verifyToken, espaciosCtrl.getEspacios);
router.get('/espacios/:id', verifyToken, espaciosCtrl.getEspacio);
router.post('/espacios', verifyToken, authorize('admin'), espacioRules, validate, espaciosCtrl.createEspacio);
router.put('/espacios/:id', verifyToken, authorize('admin'), espacioRules, validate, espaciosCtrl.updateEspacio);
router.patch('/espacios/:id/estado', verifyToken, authorize('admin', 'gestor'), espaciosCtrl.updateEstado);
router.delete('/espacios/:id', verifyToken, authorize('admin'), espaciosCtrl.deleteEspacio);

// ─── RESERVAS ─────────────────────────────────────────────────────────────────
router.post('/reservas', verifyToken, reservaRules, validate, reservasCtrl.createReserva);
router.get('/reservas/mis-reservas', verifyToken, reservasCtrl.getMisReservas);
router.post('/reservas/:id/checkin', verifyToken, reservasCtrl.checkin);
router.delete('/reservas/:id', verifyToken, reservasCtrl.cancelarReserva);
// Solo admin y gestor pueden ver todas las reservas
router.get('/reservas', verifyToken, authorize('admin', 'gestor'), reservasCtrl.getAllReservas);

// ─── ADMIN ─────────────────────────────────────────────────────────────────────
router.get('/admin/usuarios', verifyToken, authorize('admin'), adminCtrl.getUsuarios);
router.patch('/admin/usuarios/:id', verifyToken, authorize('admin'), adminCtrl.updateUsuario);
router.delete('/admin/usuarios/:id', verifyToken, authorize('admin'), adminCtrl.deleteUsuario);
router.post('/admin/reportes', verifyToken, authorize('admin'), adminCtrl.generarReporte);
router.get('/admin/reportes', verifyToken, authorize('admin'), adminCtrl.getReportes);

module.exports = router;
