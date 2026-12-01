// LANTERNFALL — the entry program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ beside it into
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library, so the
// sealed scorer can check the game, its screenshots and its dossier.
//
// Verified 2 Dec 2026 (rebuild r2): two local runs write byte-identical
// out/ (game/ 13 files + screenshots/ 3 JPEGs + dossier.json 253,675
// bytes, text 58,531 bytes); screenshots re-shoot byte-identical from
// seed 7; CDP playtest caught shards, drained LIGHT, hit game over on
// LIGHT 0 and restarted instantly with R.
//
// Run it locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game:  node serve.ts, then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more
// than 4 screenshots or one over 256 KiB; more than 993 files in game/
// or 48 MiB of game files in all, or a path under game/ over 1000 bytes:
// game/ counts beside /output's own 1000-entry cap, its screenshots/
// and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path
  // with the cap it is over, and exit 1. The grader keeps a run's
  // output from you, so a local run (above) is where you read this.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: the same helper every make.fun game kit ships ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line
 * each, where buildDossier itself stops at the first: a cap
 * (`dossier cap:`) with the path over it and what was measured, a count
 * or bytes, or another rule a file breaks (`dossier:`). `root` is the
 * directory the kit hands in, game or app. It reads only directory
 * listings and each screenshot's first 8 bytes.
 */
function dossierRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const cap = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDirectory = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const files: string[] = [];
  const walk = (path: string, rel: string): void => {
    let entries: string[] = [];
    try {
      entries = readdirSync(path);
    } catch {
      found.push(`dossier: cannot list ${rel || '.'}`);
      return;
    }
    for (const name of entries) {
      const child = join(path, name);
      const childRel = rel ? `${rel}/${name}` : name;
      if (isDirectory(child)) walk(child, childRel);
      else files.push(childRel);
    }
  };
  const gameDir = join(dir, root);
  if (!existsSync(gameDir) || !isDirectory(gameDir)) {
    found.push(`dossier: no ${root}/ directory`);
    return found;
  }
  walk(gameDir, '');
  const maxFiles = cap('max_files');
  if (maxFiles !== undefined && files.length > maxFiles) {
    found.push(`dossier cap: ${root}/ holds ${n(files.length)} files, cap ${n(maxFiles)}`);
  }
  let bytes = 0;
  for (const rel of files) {
    const path = join(gameDir, rel);
    let size = 0;
    try {
      size = lstatSync(path).size;
    } catch {
      found.push(`dossier: cannot stat ${root}/${rel}`);
      continue;
    }
    bytes += size;
    const pathBytes = Buffer.byteLength(rel, 'utf8');
    const maxPath = cap('path_max_bytes');
    if (maxPath !== undefined && pathBytes > maxPath) {
      found.push(`dossier cap: ${root}/${rel} path is ${n(pathBytes)} bytes, cap ${n(maxPath)}`);
    }
    if (rel === 'index.html' && size > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: ${root}/index.html is ${n(size)} bytes, cap ${n(INDEX_HTML_MAX_BYTES)}`);
    }
  }
  const maxBytes = cap('max_bytes');
  if (maxBytes !== undefined && bytes > maxBytes) {
    found.push(`dossier cap: ${root}/ is ${n(bytes)} bytes, cap ${n(maxBytes)}`);
  }
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir) && isDirectory(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
    const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    if (shots.length > maxShots) {
      found.push(`dossier cap: screenshots/ holds ${shots.length} images, cap ${maxShots}`);
    }
    const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    for (const name of shots) {
      const path = join(shotsDir, name);
      let size = 0;
      try {
        size = lstatSync(path).size;
      } catch {
        found.push(`dossier: cannot stat screenshots/${name}`);
        continue;
      }
      if (size > maxShotBytes) {
        found.push(`dossier cap: screenshots/${name} is ${n(size)} bytes, cap ${n(maxShotBytes)}`);
      }
      try {
        const fd = openSync(path, 'r');
        const head = Buffer.alloc(8);
        readSync(fd, head, 0, 8, 0);
        closeSync(fd);
        const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
        const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
        if (!isPng && !isJpeg) found.push(`dossier: screenshots/${name} is not a PNG or JPEG`);
      } catch {
        found.push(`dossier: cannot read screenshots/${name}`);
      }
    }
  }
  return found;
}

function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  const found = dossierRefusals(dir, root, caps);
  const lines = [`buildDossier refused: ${err.message}`];
  if (found.length > 0) lines.push(...found);
  else lines.push('(no further refusal found by the local check)');
  return lines.join('\n');
}
