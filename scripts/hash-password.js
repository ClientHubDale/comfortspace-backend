/**
 * Prints a bcrypt hash for the admin password. Paste it into .env as ADMIN_PASSWORD_HASH.
 *   npm run hash-password -- "your-strong-password"
 * The plain password itself is never stored anywhere.
 */
import bcrypt from 'bcryptjs';

const password = process.argv[2];

if (!password || password.length < 8) {
  console.error('Usage: npm run hash-password -- "your-strong-password"   (at least 8 characters)');
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);
// single quotes keep the "$" characters literal for both dotenv and docker compose
console.log(`\nADMIN_PASSWORD_HASH='${hash}'\n`);
console.log('Copy the line above (including the quotes) into comfortspace-backend/.env\n');
