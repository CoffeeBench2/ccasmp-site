// How often the modpack was downloaded, from both sites it is on.
import { get } from './feed.js?v=b7d4683360';

const FROM = {
  modrinth: ['https://api.modrinth.com/v2/project/itRevGSz', d => d.downloads],
  curseforge: ['https://api.curse.tools/v1/mods/1598160', d => d.data.downloadCount],   // CurseForge itself lets no other site read its numbers
};

/** A download can't be undone, so the higher number is the newer one. Anything that isn't a count is ignored. */
export const higher = (a, b) => Math.max(...[a, b].map(v => Number.isInteger(v) && v >= 0 ? v : 0));

/** Shows the numbers that ship with the site, then each site's own number as it arrives. A site that doesn't answer keeps the shipped one. */
export async function downloads(show) {
  const n = await get('data/downloads.json').catch(() => ({}));
  const tell = () => { const modrinth = higher(n.modrinth), curseforge = higher(n.curseforge); if (modrinth && curseforge) show({ modrinth, curseforge, all: modrinth + curseforge }); };
  tell();
  await Promise.all(Object.entries(FROM).map(async ([site, [url, read]]) => { try { n[site] = higher(n[site], read(await get(url))); tell(); } catch { /* the shipped number stays */ } }));
}
