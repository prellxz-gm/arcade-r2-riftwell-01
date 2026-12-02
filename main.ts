// Riftwell Harvest — hand-in program.
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts (the kit's copy, unchanged).
//
// The output directory is MAKEFUN_OUTPUT_DIR outside the grader, and
// /output inside it. The program only ever creates directories and files
// under the output directory; it never removes anything. It runs twice
// and both runs write the same bytes: files are copied in sorted order
// and the dossier is built from the copied tree.

import { mkdirSync, copyFileSync, readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  const entries = readdirSync(sourceDir).sort();
  for (const name of entries) {
    const from = join(sourceDir, name);
    const to = join(targetDir, name);
    const info = statSync(from);
    if (info.isDirectory()) {
      copyTree(from, to);
    } else if (info.isFile()) {
      copyFileSync(from, to);
    }
  }
}

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyTree(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'));
  copyTree(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'));
  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  // Read back what was written: the dossier on disk must be exactly the
  // bytes buildDossier produced, or the run is not reproducible.
  const written = readFileSync(dossierPath);
  if (written.length !== dossier.length || !written.equals(Buffer.from(dossier))) {
    throw new Error('dossier.json on disk does not match buildDossier output');
  }
  console.log(`Riftwell Harvest: wrote ${dossier.length} byte dossier to ${OUTPUT_DIR}`);
}

main();
