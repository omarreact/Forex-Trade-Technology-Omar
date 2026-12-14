import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const sourcePath = path.join(root, 'content', 'brand-assets.json');
const publicDir = path.join(root, 'public');
const assets = JSON.parse(await readFile(sourcePath, 'utf8'));

await mkdir(publicDir, {recursive: true});

const outputs = [
  ['FTT-brand.webp', assets.wordmark],
  ['FTT-site-icon.webp', assets.icon],
];

for (const [filename, asset] of outputs) {
  if (!asset || typeof asset.base64 !== 'string') {
    throw new Error(`Missing base64 WebP payload for ${filename}`);
  }

  const bytes = Buffer.from(asset.base64, 'base64');
  const isWebP =
    bytes.length > 12 &&
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP';

  if (!isWebP) {
    throw new Error(`Invalid WebP asset payload: ${filename}`);
  }

  await writeFile(path.join(publicDir, filename), bytes);
  console.log(`Created public/${filename} (${bytes.length.toLocaleString()} bytes)`);
}
