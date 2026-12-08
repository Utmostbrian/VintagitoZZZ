import { connect, disconnect } from '../src/lib/connection.js';
import { assertDatabaseAllowed, loadEnvFile, readRequired } from '../src/lib/env.js';
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '../src/lib/passwordPolicy.js';
import { hashPassword } from '../src/lib/passwords.js';
import { User } from '../src/models/user.js';

loadEnvFile();
assertDatabaseAllowed(readRequired('MONGODB_DB'));
const email = readRequired('ADMIN_EMAIL').toLowerCase();
const password = readRequired('ADMIN_PASSWORD');
if (!isStrongPassword(password)) throw new Error(`ADMIN_PASSWORD: ${PASSWORD_POLICY_MESSAGE}`);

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
