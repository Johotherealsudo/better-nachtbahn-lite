// Turns the public filter lists into one ready engine: mod/{engine.cjs,rules.bin}.
//   bun adblock.ts [--fetch]     --fetch downloads fresh lists first
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { FiltersEngine } from "@ghostery/adblocker";
const here = import.meta.dir, lists = join(here, "filters"), out = join(here, "mod"); mkdirSync(lists, { recursive: true }); mkdirSync(out, { recursive: true });
const LISTS = { "easylist.txt": "easylist/easylist.txt", "easyprivacy.txt": "easylist/easyprivacy.txt", "easylistgermany.txt": "easylistgermany/easylistgermany.txt" };
// SoundCloud's own robot check sits on this host; the login needs it
const OWN = "@@||dwt.soundcloud.com^";
for (const [f, path] of Object.entries(LISTS)) if (process.argv.includes("--fetch") || !existsSync(join(lists, f))) {
  const r = await fetch("https://easylist.to/" + path, { signal: AbortSignal.timeout(30000) }), t = await r.text();
  if (!r.ok || !t.startsWith("[Adblock") || t.length < 100000) throw new Error(`${f}: the download is not a filter list`); writeFileSync(join(lists, f), t);
}
const text = Object.keys(LISTS).map(f => readFileSync(join(lists, f), "utf8")).join("\n") + "\n" + OWN;
writeFileSync(join(out, "rules.bin"), FiltersEngine.parse(text, { loadCosmeticFilters: false, enableCompression: false }).serialize());
const b = await Bun.build({ entrypoints: [join(here, "ads.cjs")], target: "node", format: "cjs", minify: true }); if (!b.success) throw new Error(b.logs.join("\n"));
writeFileSync(join(out, "engine.cjs"), await b.outputs[0].text());
