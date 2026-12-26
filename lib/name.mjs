// The kit's name, folder and version, in one place.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const KIT_NAME = 'connect-ai-accountant';
export const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const VERSION = JSON.parse(fs.readFileSync(path.join(KIT, 'package.json'), 'utf8')).version;
export const REPO = 'wonseokjung/connect-ai-accountant';
// How people run the kit: it is not on npm yet. npm 12 opens a GitHub package only with --allow-git.
export const RUN = `npx --allow-git=root github:${REPO}`;
