// Takes the plain addresses out of the public filter lists and writes them to mod/ads.txt, one per line.
//   bun adblock.ts [--fetch]     --fetch downloads fresh lists first
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const folder = join(import.meta.dir, 'filters');
mkdirSync(folder, { recursive: true });
const LISTS = {
  'easylist.txt': 'easylist/easylist.txt',
  'easyprivacy.txt': 'easylist/easyprivacy.txt',
  'easylistgermany.txt': 'easylistgermany/easylistgermany.txt',
};

for (const [file, path] of Object.entries(LISTS)) {
  if (!process.argv.includes('--fetch') && existsSync(join(folder, file))) continue;
  const answer = await fetch('https://easylist.to/' + path, { signal: AbortSignal.timeout(30000) });
  const text = await answer.text();
  if (!answer.ok || !text.startsWith('[Adblock') || text.length < 100000)
    throw new Error(`${file}: the download is not a filter list`);
  writeFileSync(join(folder, file), text);
}

// only rules that block a whole address, such as ||ads.example.com^ or ||ads.example.com^$third-party
const hosts = new Set<string>();
for (const file of Object.keys(LISTS))
  for (const line of readFileSync(join(folder, file), 'utf8').split('\n')) {
    const rule = line.trim().match(/^\|\|([a-z0-9-]+(?:\.[a-z0-9-]+)+)\^(?:\$third-party)?$/);
    if (rule) hosts.add(rule[1]);
  }

// a name below another name in the list adds nothing
const parents = (host: string) =>
  host
    .split('.')
    .slice(1)
    .map((_, i, parts) => parts.slice(i).join('.'));
const short = [...hosts].filter(host => !parents(host).some(parent => hosts.has(parent))).sort();
const head = [
  '# Addresses of ads and trackers that the SoundCloud window does not load, see ads.cjs.',
  '# Taken from EasyList, EasyPrivacy and EasyList Germany by The EasyList authors, https://easylist.to',
  '# Licence of this file: Creative Commons Attribution-ShareAlike 3.0, https://creativecommons.org/licenses/by-sa/3.0/',
];
writeFileSync(join(import.meta.dir, 'mod', 'ads.txt'), [...head, ...short].join('\n') + '\n');
console.log(short.length, 'addresses');
