import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const appRoot = resolve(import.meta.dirname, '..');
const outDir = mkdtempSync(join(tmpdir(), 'akouo-app-test-'));
const bundleFile = join(outDir, 'router.test.mjs');

try {
  const rolldown = join(appRoot, 'node_modules', '.bin', 'rolldown');
  const build = spawnSync(
    rolldown,
    [
      join(appRoot, 'tests', 'router.test.ts'),
      '--format', 'esm',
      '--platform', 'node',
      '--external', 'node:test',
      '--external', 'node:assert/strict',
      '-o', bundleFile,
    ],
    { cwd: appRoot, stdio: 'inherit' },
  );
  if (build.status !== 0) {
    process.exit(build.status ?? 1);
  }
  const run = spawnSync(process.execPath, ['--test', bundleFile], {
    cwd: appRoot,
    stdio: 'inherit',
  });
  process.exit(run.status ?? 1);
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
