/**
 * Recipe Pack Loader
 * Loads JSON recipe pack files from /data/recipes.
 *
 * Note:
 * - If you open index.html via file://, many browsers block fetch.
 * - In that case, this loader fails and CraftingSystem keeps built-in fallback recipes.
 */
export class RecipePackLoader {
  constructor({ baseUrl = 'data/recipes' } = {}){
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
      if (Array.isArray(arr)){
        for (const r of arr) recipes.push(r);
      }
    }

    return {
      packName: idx?.packName ?? 'unknown',
      version: idx?.version ?? 0,
      recipes
    };
  }
}
