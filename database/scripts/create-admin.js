import { connect, disconnect } from '../src/lib/connection.js';
import { assertNotProduction, loadEnvFile, readRequired } from '../src/lib/env.js';
import { MIN_PASSWORD_LENGTH } from '../src/lib/passwordPolicy.js';
import { hashPassword } from '../src/lib/passwords.js';
import { User } from '../src/models/user.js';

loadEnvFile();
assertNotProduction(readRequired('MONGODB_DB'));
const email = readRequired('ADMIN_EMAIL').toLowerCase();
const password = readRequired('ADMIN_PASSWORD');
if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`ADMIN_PASSWORD necesita ${MIN_PASSWORD_LENGTH} caracteres`);

await connect();
try {
  if (await User.exists({ email })) {
    console.log(`Ya existe un usuario con ${email}; no se cambia su contraseña`);
  } else {
    await User.create({
      nombre: process.env.ADMIN_NOMBRE ?? 'Administrador',
      email,
      password_hash: await hashPassword(password),
      rol: 'admin',
    });
    console.log(`Administrador ${email} creado`);
  }
} finally {
  await disconnect();
}
