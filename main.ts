/* TARGA SOLARE '66 — program/v1 Entrypoint (Node 22)
 * Copies static offline game/ and screenshots/ into /output and writes dossier.json
 * via the unchanged vendored make.fun helper (vendor/makefun-game.ts).
 */
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const TARGA_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageDeliverables(srcRoot: string, destRoot: string): void {
  mkdirSync(destRoot, { recursive: true });
  const gameSrc = join(srcRoot, 'game');
  const shotsSrc = join(srcRoot, 'screenshots');

  if (!existsSync(gameSrc)) {
    throw new Error(`TARGA SOLARE '66: missing game/ directory at ${gameSrc}`);
  }
  cpSync(gameSrc, join(destRoot, 'game'), { recursive: true });

  mkdirSync(join(destRoot, 'screenshots'), { recursive: true });
  if (existsSync(shotsSrc)) {
    cpSync(shotsSrc, join(destRoot, 'screenshots'), { recursive: true });
  }
}

function main(): void {
  stageDeliverables(ROOT_DIR, OUTPUT_DIR);
  try {
    const dossierPayload = buildDossier(OUTPUT_DIR, TARGA_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierPayload);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`TARGA SOLARE '66 dossier check refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
