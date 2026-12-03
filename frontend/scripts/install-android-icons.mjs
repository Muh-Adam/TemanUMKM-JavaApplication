import { cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontend = fileURLToPath(new URL('../', import.meta.url));
const source = join(frontend, 'android-icons', 'res');
const destination = join(frontend, 'android', 'app', 'src', 'main', 'res');

if (!existsSync(destination)) {
  throw new Error('Android project is missing. Run "npx cap add android" first.');
}

cpSync(source, destination, { recursive: true });
console.log('Installed TemanUMKM launcher icons.');
