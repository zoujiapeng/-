import { spawnSync } from 'node:child_process';
import path from 'node:path';

const isWindows = process.platform === 'win32';
const npmCommand = isWindows ? 'npm.cmd' : 'npm';
const builderCommand = path.resolve(
  'node_modules',
  '.bin',
  isWindows ? 'electron-builder.cmd' : 'electron-builder'
);

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    env: process.env,
    stdio: 'inherit',
    shell: false
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run(npmCommand, ['run', 'clean']);
run(npmCommand, ['run', 'build']);
run(builderCommand, ['--win', 'nsis', '--publish', 'never']);
run(builderCommand, [
  '--win',
  'portable',
  '--publish',
  'never',
  '--config.win.artifactName=Kuro-Desk-${version}-${arch}-portable.${ext}'
]);
