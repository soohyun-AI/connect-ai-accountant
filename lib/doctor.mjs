// `doctor`: what this computer has for the accountant's work, and what to do about what is missing.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {KIT_NAME, VERSION, RUN} from './name.mjs';
import {agentTable} from './install.mjs';
import {textTools} from './receipts.mjs';
import {gold, dimmed} from './banner.mjs';
import {shown} from './show.mjs';
import {findCab, cabStatus, INSTALL_CAB} from './browser.mjs';

export function egoBrowser() {
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['ego-browser'], {encoding: 'utf8'});
  return r.status === 0 ? r.stdout.trim().split('\n')[0] : null;
}

export async function doctor({log = console.log} = {}) {
  const ok = (t) => `  ${gold('ok  ')} ${t}`, no = (t, fix) => `  ${'--  '} ${t}${fix ? dimmed('   ' + fix) : ''}`;
  log(ok(`${KIT_NAME} ${VERSION}`));
  const major = Number(process.versions.node.split('.')[0]);
  log(major >= 20 ? ok(`Node.js ${process.versions.node}`) : no(`Node.js ${process.versions.node}`, 'Node 20 or newer: https://nodejs.org'));
  const t = textTools();
  log(t.pdftotext ? ok(`pdftotext: ${shown(t.pdftotext)}`) : t.mac ? ok(`PDF text + photo OCR: ${t.mac}`) : no('No PDF text tool', 'install poppler (pdftotext) for PDF receipts; csv / xlsx / eml work without it'));
  log(t.tesseract ? ok(`tesseract OCR: ${shown(t.tesseract)}`) : t.mac ? ok('photo OCR: macOS Vision (Korean + English)') : no('No OCR for photos of receipts', 'install tesseract with the kor language, or use a Mac'));
  const cab = findCab(), ego = egoBrowser();
  log(cab ? ok(`ELDO (${cab.how})${cabStatus().running ? '' : ', not running: open ELDO.app or cab start'}  your logged-in browser for 홈택스, mail and card sites, as the agent "accountant" (you log in: handoff)`) : no('ELDO not found', `recommended: ${INSTALL_CAB}`));
  log(ego ? ok(`Ego Lite (ego-browser): ${shown(ego)}  also here for mail and 홈택스 (you log in: handoff)`) : no('Ego Lite not found', cab ? 'optional fallback: https://lite.ego.app' : 'optional: https://lite.ego.app, or read mail and 홈택스 in Chrome'));
  const skills = agentTable().map((a) => ({...a, path: path.join(a.skills, KIT_NAME)})).filter((a) => fs.existsSync(path.join(a.path, 'SKILL.md')));
  log(skills.length ? ok(`skill installed for ${skills.map((a) => a.label).join(', ')}`) : no('Skill not installed yet', `${RUN} install-skill`));
  log('');
  log(dimmed('  Nothing here files, pays or sends anything. Logins, certificates and 2FA are always yours.'));
}
