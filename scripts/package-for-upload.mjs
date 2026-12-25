// Builds deploy/super-admin.zip, ready to upload to cPanel. Run with `npm run package`.
import { execFileSync } from 'node:child_process';
import { cp, lstat, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const site = 'deploy/site';
const zip = path.resolve('deploy/super-admin.zip');
await rm('deploy', { recursive: true, force: true });
await mkdir('deploy');
await cp('.next/standalone', site, { recursive: true, verbatimSymlinks: true });
await cp('.next/static', path.join(site, '.next/static'), { recursive: true });
// Only for resizing pictures, which this project has none of, and compiled for this computer.
await rm(path.join(site, 'node_modules/sharp'), { recursive: true, force: true });
await rm(path.join(site, 'node_modules/@img'), { recursive: true, force: true });

const problems = [];
async function check(dir) {
  for (const entry of await readdir(dir)) {
    const full = path.join(dir, entry);
    // Secrets belong in cPanel's environment variables, never in the upload.
    if (/^\.env|\.local\.md$/.test(entry)) {
      await rm(full, { force: true });
      continue;
    }
    const info = await lstat(full);
    if (info.isSymbolicLink()) problems.push(`link that won't survive a zip: ${full}`);
    else if (info.isDirectory()) await check(full);
    else if (/\.(node|dll|exe)$/.test(entry)) problems.push(`Windows-only file: ${full}`);
  }
}
await check(site);
if (problems.length) {
  console.error(`Not safe to upload:\n${problems.join('\n')}`);
  process.exit(1);
}

const entries = await readdir(site);
if (process.platform === 'win32') {
  // Windows' own tar makes zips. Git Bash's, which may come first, can't.
  const tar = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe');
  execFileSync(tar, ['-a', '-c', '-f', zip, ...entries], { cwd: site, stdio: 'inherit' });
} else {
  execFileSync('zip', ['-qr', zip, ...entries], { cwd: site, stdio: 'inherit' });
}
console.log('Ready to upload: deploy/super-admin.zip');
