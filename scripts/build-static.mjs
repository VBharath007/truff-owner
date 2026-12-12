import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const appRoot = process.cwd();
const stageDir = path.join(appRoot, '.tmp-static-export');
const nextBin = path.join(appRoot, 'node_modules', 'next', 'dist', 'bin', 'next');
const outTarget = path.join(appRoot, 'out');

function copyDirFiltered(src, dest, skipRelativePrefixes = []) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const rel = path.relative(appRoot, srcPath).replace(/\\/g, '/');
    if (skipRelativePrefixes.some((p) => rel === p || rel.startsWith(`${p}/`))) {
      continue;
    }
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirFiltered(srcPath, destPath, skipRelativePrefixes);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

try {
  if (fs.existsSync(stageDir)) {
    fs.rmSync(stageDir, { recursive: true, force: true });
  }
  fs.mkdirSync(stageDir, { recursive: true });

  // Copy project files needed for static build without touching live src/app/api
  copyDirFiltered(path.join(appRoot, 'src'), path.join(stageDir, 'src'), ['src/app/api']);
  if (fs.existsSync(path.join(appRoot, 'public'))) {
    copyDirFiltered(path.join(appRoot, 'public'), path.join(stageDir, 'public'));
  }

  for (const file of ['package.json', 'next.config.ts', 'tsconfig.json', 'next-env.d.ts']) {
    const srcFile = path.join(appRoot, file);
    if (fs.existsSync(srcFile)) {
      fs.copyFileSync(srcFile, path.join(stageDir, file));
    }
  }

  const nmSrc = path.join(appRoot, 'node_modules');

  const result = spawnSync(process.execPath, [nextBin, 'build', '--webpack'], {
    cwd: stageDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      NEXT_OUTPUT_EXPORT: '1',
      NODE_PATH: nmSrc,
    },
  });

  if (result.error) {
    throw result.error;
  }
  if (typeof result.status === 'number' && result.status !== 0) {
    process.exit(result.status);
  }

  const stagedOut = path.join(stageDir, 'out');
  if (!fs.existsSync(stagedOut)) {
    throw new Error('Static export failed: staged out directory was not generated.');
  }

  if (fs.existsSync(outTarget)) {
    fs.rmSync(outTarget, { recursive: true, force: true });
  }
  fs.cpSync(stagedOut, outTarget, { recursive: true });
  console.log(`✓ Static export generated at ${outTarget}`);
} finally {
  if (fs.existsSync(stageDir)) {
    try {
      const nmDest = path.join(stageDir, 'node_modules');
      if (fs.existsSync(nmDest)) {
        fs.unlinkSync(nmDest);
      }
    } catch {}
    fs.rmSync(stageDir, { recursive: true, force: true });
  }
}
