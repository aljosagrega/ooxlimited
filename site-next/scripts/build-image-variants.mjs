// Prepare the most frequently viewed artwork before Next starts. The original
// WebP files stay available to other browsers, link previews and the photo viewer.
import { mkdir, readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = "public/arcade";
const changed = (await stat(new URL(import.meta.url))).mtimeMs;
const games = JSON.parse(await readFile("src/data/games.json", "utf8"));

async function encode(name, width, quality, suffix = "") {
  const input = path.join(root, name + ".webp");
  const output = path.join(root, "optimized", name + suffix + ".avif");
  const prior = await stat(output).catch(() => null);
  if (prior && prior.mtimeMs >= Math.max(changed, (await stat(input)).mtimeMs)) return;
  await mkdir(path.dirname(output), { recursive: true });
  await sharp(input).resize({ width, withoutEnlargement: true }).avif({ quality, effort: 4 }).toFile(output);
}

await encode("islands", 1120, 63, "-mobile");
await encode("islands", 1817, 63);
for (const name of ["crew", "journal", "about", "lost", "contact", "cover"]) {
  await encode(name, 1024, 61);
}
for (const { id } of games) await encode("games/" + id, 288, 61);
for (const file of await readdir(path.join(root, "services"))) {
  if (!file.endsWith(".webp") || file.endsWith("-small.webp")) continue;
  await encode("services/" + path.parse(file).name, 762, 58);
}
for (const file of await readdir(path.join(root, "studio"))) {
  if (!/^(team-|post-)\S+\.webp$/.test(file)) continue;
  await encode("studio/" + path.parse(file).name, file.startsWith("team-") ? 420 : 680, 60);
}
await encode("studio/anniversary-2026", 864, 62, "-mobile");
await encode("studio/anniversary-2026", 1536, 64);
