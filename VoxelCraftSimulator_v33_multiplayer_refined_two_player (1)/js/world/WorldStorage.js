/**
 * localStorage-based chunk persistence.
 * Notes:
 * - Saves only loaded/edited chunks.
 * - Storage key includes seed to avoid mixing worlds.
 * - For demo purposes; localStorage has size limits.
 */
export class WorldStorage {
  constructor({ seed=1, namespace='minicraft_save_v1' } = {}){
    this.seed = seed|0;
    this.namespace = namespace;
    this.prefix = `${this.namespace}:seed=${this.seed}:chunk=`;
  }

  key(cx,cz){
    return this.prefix + cx + ',' + cz;
  }

  has(cx,cz){
    try { return localStorage.getItem(this.key(cx,cz)) != null; }
    catch { return false; }
  }

  load(cx,cz){
    try {
      const raw = localStorage.getItem(this.key(cx,cz));
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.blocks)) return null;
      return data;
    } catch {
      return null;
    }
  }

  save(cx,cz, data){
    try {
      localStorage.setItem(this.key(cx,cz), JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  remove(cx,cz){
    try { localStorage.removeItem(this.key(cx,cz)); } catch {}
  }

  clearAll(){
    // Remove only keys for this seed/namespace
    try {
      const keys = [];
      for (let i=0;i<localStorage.length;i++){
        const k = localStorage.key(i);
        if (k && k.startsWith(this.prefix)) keys.push(k);
      }
      for (const k of keys) localStorage.removeItem(k);
    } catch {}
  }
}
