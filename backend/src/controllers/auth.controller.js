// ============================================================
// CONTROLADOR DE AUTENTICACION
// ------------------------------------------------------------
// register -> crea usuario con password hasheada (bcrypt)
// login    -> valida credenciales y devuelve JWT
// me       -> devuelve el usuario autenticado (a partir del token)
// ============================================================
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const { asyncHandler, httpError } = require('../utils/asyncHandler');

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    phoneCountry: user.phoneCountry,
    phoneCode: user.phoneCode,
    preferredLanguage: user.preferredLanguage,
    createdAt: user.createdAt,
  };
}

const register = asyncHandler(async (req, res) => {
  const {
    firstName,
    lastName,
    email,
    phone,
    phoneCountry,
    phoneCode,
    password,
    confirmPassword,
  } = req.body;

  if (
    !firstName ||
    !lastName ||
    !email ||
    !phone ||
    !phoneCountry ||
    !phoneCode ||
    !password ||
    !confirmPassword
  ) {
    throw httpError(400, 'Nombre, apellido, email, telefono, pais y contrasena son obligatorios.');
  }
  if (password.length < 6) {
    throw httpError(400, 'La contrasena debe tener al menos 6 caracteres.');
  }
  if (password !== confirmPassword) {
    throw httpError(400, 'Las contrasenas no coinciden.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedFirstName = firstName.trim();
  const normalizedLastName = lastName.trim();
  const normalizedPhone = phone.trim();
  const normalizedPhoneCode = phoneCode.trim();
  const normalizedPhoneCountry = phoneCountry.trim();

  if (!/^[0-9\s().-]{6,20}$/.test(normalizedPhone)) {
    throw httpError(400, 'Ingresa un telefono valido.');
  }

  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    throw httpError(409, 'Ya existe una cuenta con ese email.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const name = `${normalizedFirstName} ${normalizedLastName}`.trim();

  const user = await prisma.user.create({
    data: {
      name,
      firstName: normalizedFirstName,
      lastName: normalizedLastName,
      email: normalizedEmail,
      phone: normalizedPhone,
      phoneCountry: normalizedPhoneCountry,
      phoneCode: normalizedPhoneCode,
      passwordHash,
    },
  });

  const token = signToken(user);
  res.status(201).json({ user: publicUser(user), token });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw httpError(400, 'Email y contrasena son obligatorios.');
  }

  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user) {
    throw httpError(401, 'Credenciales invalidas.');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw httpError(401, 'Credenciales invalidas.');
  }

  const token = signToken(user);
  res.json({ user: publicUser(user), token });
});

const me = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) throw httpError(404, 'Usuario no encontrado.');
  res.json({ user: publicUser(user) });
});

module.exports = { register, login, me };
