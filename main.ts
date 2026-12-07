// Kampung Cup — hand-in program for best-soccer-game-20261207-1600.
// Node 22+, standard library only. Copies game/ and screenshots/ from beside
// this file into the output directory and writes /output/dossier.json with the
// kit's vendored buildDossier. Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output; when the chosen directory cannot be created we fall back to
// a local ./output folder instead of failing outright.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

// Pick the output directory: the grader's env var, else /output. Probe that we
// can actually create it; a read-only or missing parent falls back to ./output.
function pickOutputDir(): string {
  const wanted = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  for (const candidate of [wanted, join(here, 'output')]) {
    try {
      mkdirSync(candidate, { recursive: true });
      return candidate;
    } catch {
      // try the next candidate
    }
  }
  throw new Error('main.ts: cannot create any output directory (tried ' + wanted + ' and ./output)');
}

const out = pickOutputDir();

// Hand in the game exactly as it sits in this repo: every static file under
// game/ (index.html at its root) and the screenshots taken from the game.
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this competition: at most 4 screenshots of 256 KiB
// each, game/ at most 993 files and 48 MiB in all, paths under 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('main.ts: wrote ' + join(out, 'dossier.json') + ' (' + dossier.length + ' bytes)');
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier stops at its first refusal; print it plainly so a local run
    // shows what to fix before submitting.
    console.error('main.ts: no dossier.json written: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
