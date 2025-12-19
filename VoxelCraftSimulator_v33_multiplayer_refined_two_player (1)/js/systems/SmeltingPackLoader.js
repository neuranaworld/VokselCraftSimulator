/**
 * Smelting Pack Loader
 * Loads JSON smelting recipes from /data/smelting.
 *
 * Note: file:// may block fetch in some browsers.
 * We always ship an embedded default smelting pack as fallback.
 */
export class SmeltingPackLoader {
  constructor({ baseUrl = 'data/smelting' } = {}){
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async _fetchJSON(url){
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.json();
  }

  async load(){
    const indexUrl = `${this.baseUrl}/index.json`;
    const idx = await this._fetchJSON(indexUrl);
    const files = Array.isArray(idx?.files) ? idx.files : [];
    const recipes = [];
    for (const f of files){
      const url = `${this.baseUrl}/${f}`;
      const arr = await this._fetchJSON(url);
      if (Array.isArray(arr)) for (const r of arr) recipes.push(r);
    }
    return { packName: idx?.packName ?? 'smelt', version: idx?.version ?? 0, recipes };
  }
}
