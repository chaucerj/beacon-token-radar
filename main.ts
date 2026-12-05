// Beacon Token Launch Radar CLI entrypoint (Node 22+ erasable TypeScript, stdlib only).
// Reads /input/snapshot.json (or --input <path>), runs two-stage empirical valuation + token-odds
// + blind CV + costed farm engine, writes /output/board.json, /output/data.js, /output/dashboard/,
// /output/screenshots/, and canonical /output/dossier.json via vendored makefun-board.ts.

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRadar, dataScript, parseSnapshot, validateBoard } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const DASHBOARD_CAPS = { max_files: 400, max_bytes: 4_194_304 };
const VALID_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

function readFlag(name: string, fallback: string): string {
  const exactIdx = process.argv.indexOf(`--${name}`);
  if (exactIdx >= 0 && exactIdx + 1 < process.argv.length) {
    return process.argv[exactIdx + 1]!;
  }
  const prefix = `--${name}=`;
  const matched = process.argv.find((a) => a.startsWith(prefix));
  return matched === undefined ? fallback : matched.slice(prefix.length);
}

function copyFlatDir(srcDir: string, dstDir: string): string[] {
  if (!existsSync(srcDir)) return [];
  mkdirSync(dstDir, { recursive: true });
  const copied: string[] = [];
  const entries = readdirSync(srcDir).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  for (const name of entries) {
    if (name.startsWith('.')) continue;
    const srcPath = join(srcDir, name);
    const st = statSync(srcPath);
    if (!st.isFile()) continue;
    copyFileSync(srcPath, join(dstDir, name));
    copied.push(name);
  }
  return copied;
}

function main(): void {
  const inputArg = readFlag('input', '/input');
  const snapshotPath = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
  if (!existsSync(snapshotPath)) {
    process.stderr.write(`beacon-radar: missing snapshot at ${snapshotPath}\n`);
    process.exit(2);
  }

  const outDir = readFlag('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
  const snapshot = parseSnapshot(readFileSync(snapshotPath, 'utf8'));
  const { board, radar } = buildRadar(snapshot);
  const issue = validateBoard(board, snapshot);
  if (issue !== null) {
    process.stderr.write(`beacon-radar: board failed validation: ${issue}\n`);
    process.exit(1);
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
  writeFileSync(join(outDir, 'data.js'), dataScript(radar));

  const dashFiles = copyFlatDir(join(ROOT, 'dashboard'), join(outDir, 'dashboard'));
  const shotFiles = copyFlatDir(join(ROOT, 'screenshots'), join(outDir, 'screenshots'));

  if (shotFiles.length < 3 || shotFiles.length > 4) {
    process.stderr.write(`beacon-radar: expected 3..4 screenshots in screenshots/, found ${shotFiles.length}\n`);
    process.exit(1);
  }
  for (const name of shotFiles) {
    if (!VALID_NAME.test(name)) {
      process.stderr.write(`beacon-radar: invalid screenshot filename ${name}\n`);
      process.exit(1);
    }
  }

  const dossier = buildDossier(outDir, {
    text_max_bytes: TEXT_MAX_BYTES,
    screenshots: SCREENSHOT_CAPS,
    dashboard: DASHBOARD_CAPS,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  const farmCount = board.filter((r) => r.verdict === 'FARM').length;
  process.stdout.write(
    `beacon-radar: ${radar.total_protocols} protocols accounted (${radar.lane_counts.watchlist} watchlist, ${radar.lane_counts.early} early, ${radar.lane_counts.parent_linked} parent-linked, ${radar.lane_counts.excluded_pre} excluded-pre, ${radar.lane_counts.live} live); ${board.length} board rows (${farmCount} FARM)\n` +
      `beacon-radar: wrote board.json, data.js, dashboard (${dashFiles.length} files), screenshots (${shotFiles.length} images), dossier.json (${dossier.length} bytes)\n`,
  );
}

main();
