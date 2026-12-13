import { randomBytes, scryptSync } from 'node:crypto';
import { readFileSync } from 'node:fs';

const password = readFileSync(0, 'utf8').replace(/\r?\n$/, '');
if (!password || password.length > 256) {
  process.stderr.write('Supply a non-empty password of at most 256 characters through standard input.\n');
  process.exitCode = 1;
} else {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  process.stdout.write(`${salt.toString('hex')}:${hash.toString('hex')}\n`);
}
