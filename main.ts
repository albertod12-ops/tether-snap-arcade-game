// TETHER SNAP entry program: copy game/ + screenshots/ to the output dir and
// write the dossier buildDossier derives from them. Node 22 standard library only.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copySorted(srcDir, destDir) {
  mkdirSync(destDir, { recursive: true });
  for (const name of readdirSync(srcDir).sort()) {
    cpSync(join(srcDir, name), join(destDir, name), { recursive: true });
  }
}

function main() {
  mkdirSync(outDir, { recursive: true });
  // Clear only the output directory's contents: the directory itself may be a
  // bind mount on the grader, so it is never removed or recreated.
  for (const name of readdirSync(outDir).sort()) {
    rmSync(join(outDir, name), { recursive: true, force: true });
  }
  copySorted(join(repoRoot, 'game'), join(outDir, 'game'));
  copySorted(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const indexBytes = readFileSync(join(outDir, 'game', 'index.html')).length;
  const shotCount = readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.')).length;
  const outEntries = readdirSync(outDir).length;
  const gameEntries = readdirSync(join(outDir, 'game')).length;
  // A tiny run report on stdout only; the graded bytes are the files, not this.
  const lines = [
    `tether-snap: game index.html ${indexBytes} bytes`,
    `tether-snap: screenshots ${shotCount} files`,
    `tether-snap: output top-level entries ${outEntries}, game top-level entries ${gameEntries}`,
    `tether-snap: dossier.json ${dossier.length} bytes`,
  ];
  for (const line of lines) process.stdout.write(`${line}\n`);
}

main();
