// Ouvre un navigateur installé sur la machine (Brave, Chrome ou Edge ; ou NAVIGATEUR=chemin)
import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright-core';
const L = process.env.LOCALAPPDATA || '', CHEMINS = { brave: ['C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe', L + '/BraveSoftware/Brave-Browser/Application/brave.exe', '/usr/bin/brave-browser', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'], chrome: ['C:/Program Files/Google/Chrome/Application/chrome.exe', L + '/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'], edge: ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'] };
export function ouvrir(o = {}) {
  const l = process.env.NAVIGATEUR ? [process.env.NAVIGATEUR] : [...(CHEMINS[o.nav] || []), ...Object.values(CHEMINS).flat()], exe = l.find((f) => fs.existsSync(f)); if (!exe) throw new Error('Aucun navigateur trouvé : indique NAVIGATEUR=chemin');
  const { nav, profil = 'essai', gpu, ...reste } = o; const args = ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), ...(gpu === 'faible' ? ['--force_low_power_gpu'] : gpu === 'fort' ? ['--force_high_performance_gpu'] : [])];
  return chromium.launchPersistentContext(path.resolve('.cache/' + profil), { executablePath: exe, headless: true, args, ...reste });
}
