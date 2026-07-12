const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { loginConGoogle } = require('../services/authService');
const logger = require('./logger');

// Google OAuth solo se activa si hay credenciales configuradas.
// Sin credenciales, el login normal (email + password) funciona igualmente.
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const result = await loginConGoogle(profile);
          return done(null, result);
        } catch (error) {
          logger.error(`Error en Google OAuth: ${error.message}`);
          return done(error, null);
        }
      }
    )
  );
  logger.info('✅ Google OAuth configurado');
} else {
  logger.warn('⚠️  Google OAuth no configurado (faltan credenciales). Login por email/password disponible.');
}

module.exports = passport;
