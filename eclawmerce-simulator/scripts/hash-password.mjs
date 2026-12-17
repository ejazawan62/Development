// Usage: npm run hash-password -- "your password"
// Prints the value for ADMIN_PASSWORD_HASH and also saves it to ADMIN_PASSWORD_HASH.txt in this folder,
// so it can be copied from Notepad. The password itself is not stored anywhere.
import { writeFileSync } from 'node:fs';
import { hashPassword } from '../lib/password.js';

const pw = process.argv[2];
if (!pw || pw.length < 10) {
  console.error('Give a password of at least 10 characters: npm run hash-password -- "your password"');
  process.exit(1);
}
const h = hashPassword(pw);
writeFileSync('ADMIN_PASSWORD_HASH.txt', h + '\n');
console.log(h);
console.log('\nSaved to ADMIN_PASSWORD_HASH.txt. Open it with:  notepad ADMIN_PASSWORD_HASH.txt');
console.log(`Your password is ${pw.length} characters long. Log in with exactly what you typed between the quotes.`);
