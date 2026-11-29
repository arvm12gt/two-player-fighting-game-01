// main.ts — Ember Clash entrypoint for make.fun (program/v1, Node 22).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from the
// kit's vendored library. Standard library only; run twice, same bytes.

import { chmodSync, cpSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
}

// Start from a clean output directory so two runs write identical bytes.
// Never remove outDir itself: in the grader it is a root-owned mount point
// the program cannot remove (rmSync on it fails EACCES and exits 1) —
// clear only the entries inside it, which the program is allowed to do.
// Entries copied out of the read-only repo keep mode 0444/0555, so a plain
// rmSync cannot remove them either: make each directory writable BEFORE
// touching its children (removing a child needs write permission on its
// parent), and make files writable where we own them. chmod failures on
// entries we do not own are ignored — the rmSync below still decides.
function removeTree(p: string): void {
  const st = lstatSync(p);
  if (st.isSymbolicLink()) {
    rmSync(p, { force: true });
    return;
  }
  if (st.isDirectory()) {
    try { chmodSync(p, 0o755); } catch { /* not ours to chmod */ }
    for (const entry of readdirSync(p)) removeTree(join(p, entry));
  } else {
    try { chmodSync(p, 0o644); } catch { /* not ours to chmod */ }
  }
  rmSync(p, { recursive: true, force: true });
}

mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  removeTree(join(outDir, entry));
}

copyTree(join(repoRoot, 'game'), join(outDir, 'game'));
copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

// Sanity: the dossier must be valid JSON with the expected top-level shape.
const parsed = JSON.parse(new TextDecoder().decode(dossier)) as unknown;
if (typeof parsed !== 'object' || parsed === null) {
  throw new Error('main.ts: buildDossier returned no dossier object');
}
console.log(`main.ts: wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
