// Copies the single-threaded lite Stockfish WASM build into public/engine so the browser can load it as a Web Worker.
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules', 'stockfish', 'bin');
const dst = join(root, 'public', 'engine');
mkdirSync(dst, { recursive: true });
for (const [from, to] of [['stockfish-19-lite-single.js', 'stockfish.js'], ['stockfish-19-lite-single.wasm', 'stockfish.wasm']]) {
  if (!existsSync(join(src, from))) { console.error(`Missing ${from}. Run npm install.`); process.exit(1); }
  copyFileSync(join(src, from), join(dst, to));
}
console.log('Stockfish engine copied to public/engine');
