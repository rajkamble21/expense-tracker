// Run: npm run hash-password   (inside the server folder)
// Creates the login values for server/.env. Your password is never stored, only its hash.
import crypto from 'node:crypto';
import readline from 'node:readline';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
rl.stdoutMuted = false;
rl._writeToOutput = function (s) { rl.output.write(rl.stdoutMuted ? '*' : s); };

rl.question('Choose your password: ', (pw) => {
  rl.close();
  console.log('');
  if (pw.length < 8) { console.error('Use at least 8 characters.'); process.exit(1); }
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64);
  console.log('Add these two lines to server/.env (and to your hosting environment variables):\n');
  console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString('hex')}:${hash.toString('hex')}`);
  console.log(`JWT_SECRET=${crypto.randomBytes(32).toString('hex')}`);
});
rl.stdoutMuted = true;