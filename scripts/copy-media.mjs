import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = process.cwd();
const distDir = resolve(rootDir, 'dist');

for (const folder of ['audios', 'videos']) {
  const src = resolve(rootDir, folder);
  const dest = resolve(distDir, folder);
  if (existsSync(src)) {
    cpSync(src, dest, { recursive: true, force: true });
    console.log(`[copy-media] Copied ${folder}/ -> dist/${folder}/`);
  } else {
    console.warn(`[copy-media] Skipping missing folder: ${folder}/`);
  }
}
