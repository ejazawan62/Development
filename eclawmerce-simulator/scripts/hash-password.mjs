// Usage: npm run hash-password -- "your password"
// Prints a value for ADMIN_PASSWORD_HASH. The password itself is not stored anywhere.
import { hashPassword } from '../lib/password.js';

const pw = process.argv[2];
if (!pw || pw.length < 10) {
  console.error('Give a password of at least 10 characters: npm run hash-password -- "your password"');
  process.exit(1);
}
console.log(hashPassword(pw));
