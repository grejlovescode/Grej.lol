// Runs after `next build`: puts the assets next to the standalone server, so
// `.next/standalone` can be copied to a machine and started with plain Node.
import { cpSync, existsSync, rmSync } from 'node:fs';

const out = '.next/standalone';
if (!existsSync(`${out}/server.js`)) throw new Error('No standalone build found. Run "next build" first.');
for (const [from, to] of [['.next/static', `${out}/.next/static`], ['public', `${out}/public`]]) {
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}
console.log(`Ready: node ${out}/server.js`);
