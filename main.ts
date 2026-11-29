// Emberfall Duel entrypoint: hand the game to the grader.
// Copies game/ and screenshots/ into the output directory (clearing its
// contents first, never the directory itself — the grader's uid cannot
// remove its own output dir), then writes dossier.json with the kit's
// buildDossier under the bounty's caps. Node standard library only, and
// two runs produce byte-identical output.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR;
if (!outDir) throw new Error('MAKEFUN_OUTPUT_DIR is not set');
const out = resolve(outDir);

mkdirSync(out, { recursive: true });
for (const name of readdirSync(out)) {
  rmSync(join(out, name), { recursive: true, force: true });
}

for (const name of ['game', 'screenshots']) {
  const src = join(repoDir, name);
  if (!existsSync(src)) throw new Error(`missing ${name}/ beside main.ts`);
  cpSync(src, join(out, name), { recursive: true });
}

writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
