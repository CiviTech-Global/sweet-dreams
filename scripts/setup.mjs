// Creates .env.local for development, with a random owner password. Never overwrites an existing file.
import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
if (existsSync('.env.local')) {
  console.log('.env.local already exists, so nothing was changed.');
  process.exit(0);
}
const password = randomBytes(12).toString('base64url');
writeFileSync(
  '.env.local',
  `SITE_URL=http://localhost:3000\nADMIN_EMAIL=owner@example.com\nADMIN_PASSWORD=${password}\n`,
);
console.log(
  `Created .env.local.\n\n  npm run dev        then open http://localhost:3000\n  Staff sign-in      http://localhost:3000/admin\n  Email              owner@example.com\n  Password           ${password}\n`,
);
