import * as THREE from 'three';
import { Chunk } from './Chunk.js';
import { generateChunkTerrain } from './WorldGenerator.js';
import { WorldStorage } from './WorldStorage.js';

export class World {
  constructor({ scene, registry, seed=1 }){
    this.scene = scene;
    this.registry = registry;
    this.seed = seed;

    this.CHUNK_SIZE = 16;
    this.CHUNK_HEIGHT = 48;
    this.VIEW_DIST = 3;

    this.chunks = new Map();
    this.chunkKey = (cx,cz)=>`${cx},${cz}`;

    this.group = new THREE.Group();
    this.group.name = 'WorldChunks';
    this.scene.add(this.group);

    // Persistence
    this.storage = new WorldStorage({ seed: this.seed });
    this.saveQueue = new Set();

    // initial load near origin
    this.ensureAround({ pos: new THREE.Vector3(0,0,0) });
  }

  isOpaque(id){
    const def = this.registry.get(id);
    // default opaque unless explicitly false
    return def ? (def.opaque !== false) : true;
  }

  worldToChunk(x,z){
    const s=this.CHUNK_SIZE;
    return { cx: Math.floor(x/s), cz: Math.floor(z/s) };
  }

  getChunk(cx,cz){
    return this.chunks.get(this.chunkKey(cx,cz)) ?? null;
  }

  _createChunk(cx,cz){
    return new Chunk({
      cx, cz,
      size: this.CHUNK_SIZE,
      height: this.CHUNK_HEIGHT,
      registry: this.registry
    });
  }

  // Gets block id at world coords WITHOUT loading chunks
  getBlock(x,y,z){
    const { cx, cz } = this.worldToChunk(x,z);
    const chunk = this.getChunk(cx,cz);
    if (!chunk) return null;

    const lx = x - cx*this.CHUNK_SIZE;
    const lz = z - cz*this.CHUNK_SIZE;
    if (y<0 || y>=this.CHUNK_HEIGHT) return null;

    return chunk.getLocal(lx,y,lz) ?? null;
  }

  _rebuildChunkIfLoaded(cx,cz){
    const ch = this.getChunk(cx,cz);
    if (!ch) return;
    ch.rebuild({
      getBlockWorld: (x,y,z)=>this.getBlock(x,y,z),
      isOpaque: (id)=>this.isOpaque(id)
    });
  }

  loadChunk(cx,cz){
    const k=this.chunkKey(cx,cz);
    if (this.chunks.has(k)) return this.chunks.get(k);

    const chunk = this._createChunk(cx,cz);

    // If saved, load from storage; else generate new terrain.
    const saved = this.storage.load(cx,cz);
    if (saved && Array.isArray(saved.blocks)){
      chunk.loadFromList(saved.blocks);
    } else {
      generateChunkTerrain({ chunk, seed: this.seed });
      chunk.dirty = false;
    }

    this.chunks.set(k, chunk);
    this.group.add(chunk.group);

    // Build mesh after insertion so neighbor queries work
    chunk.rebuild({
      getBlockWorld: (x,y,z)=>this.getBlock(x,y,z),
      isOpaque: (id)=>this.isOpaque(id)
    });

    // Rebuild neighbors to remove boundary faces now that this chunk exists
    this._rebuildChunkIfLoaded(cx-1,cz);
    this._rebuildChunkIfLoaded(cx+1,cz);
    this._rebuildChunkIfLoaded(cx,cz-1);
    this._rebuildChunkIfLoaded(cx,cz+1);

    return chunk;
  }

  unloadChunk(cx,cz){
    const k=this.chunkKey(cx,cz);
    const chunk=this.chunks.get(k);
    if (!chunk) return;

    if (chunk.dirty || this.saveQueue.has(k)){
      this._saveChunk(cx,cz,chunk);
    }

    this.group.remove(chunk.group);
    this.chunks.delete(k);
    this.saveQueue.delete(k);

    // Neighbors might now need boundary faces back
    this._rebuildChunkIfLoaded(cx-1,cz);
    this._rebuildChunkIfLoaded(cx+1,cz);
    this._rebuildChunkIfLoaded(cx,cz-1);
    this._rebuildChunkIfLoaded(cx,cz+1);
  }

  _saveChunk(cx,cz,chunk){
    const data = {
      v: 1,
      cx, cz,
      size: chunk.size,
      height: chunk.height,
      blocks: chunk.toList()
    };
    this.storage.save(cx,cz,data);
    chunk.dirty = false;
  }

  flushSaves(){
    for (const k of Array.from(this.saveQueue.values())){
      const chunk = this.chunks.get(k);
      if (!chunk) { this.saveQueue.delete(k); continue; }
      if (chunk.dirty){
        const [cx,cz]=k.split(',').map(Number);
        this._saveChunk(cx,cz,chunk);
      }
      this.saveQueue.delete(k);
    }
  }

  ensureAround(player){
    const px = player.pos?.x ?? 0;
    const pz = player.pos?.z ?? 0;
    const { cx:pcx, cz:pcz } = this.worldToChunk(px,pz);

    const want = new Set();
    for(let dz=-this.VIEW_DIST; dz<=this.VIEW_DIST; dz++){
      for(let dx=-this.VIEW_DIST; dx<=this.VIEW_DIST; dx++){
        const cx=pcx+dx, cz=pcz+dz;
        want.add(this.chunkKey(cx,cz));
        this.loadChunk(cx,cz);
      }
    }

    for(const k of Array.from(this.chunks.keys())){
      if (!want.has(k)){
        const [cx,cz]=k.split(',').map(Number);
        this.unloadChunk(cx,cz);
      }
    }
  }

  setBlock(x,y,z,id){
    const { cx, cz } = this.worldToChunk(x,z);
    const chunk = this.loadChunk(cx,cz);

    const lx = x - cx*this.CHUNK_SIZE;
    const lz = z - cz*this.CHUNK_SIZE;
    if (y<0 || y>=this.CHUNK_HEIGHT) return;

    chunk.setLocal(lx,y,lz,id);
    chunk.rebuild({
      getBlockWorld: (x,y,z)=>this.getBlock(x,y,z),
      isOpaque: (id)=>this.isOpaque(id)
    });

    // Neighbor chunks need rebuild if we changed a boundary block
    if (lx === 0) this._rebuildChunkIfLoaded(cx-1, cz);
    if (lx === this.CHUNK_SIZE-1) this._rebuildChunkIfLoaded(cx+1, cz);
    if (lz === 0) this._rebuildChunkIfLoaded(cx, cz-1);
    if (lz === this.CHUNK_SIZE-1) this._rebuildChunkIfLoaded(cx, cz+1);

    // Queue save
    this.saveQueue.add(this.chunkKey(cx,cz));
  }

  canPlaceAt(player, x,y,z){
    const px = Math.floor(player.pos.x);
    const py = Math.floor(player.pos.y);
    const pz = Math.floor(player.pos.z);
    if (x===px && z===pz && (y===py || y===py+1)) return false;
    return !this.getBlock(x,y,z);
  }

  getTargets(){
    return [this.group];
  }

  clearSavedWorld(){
    this.storage.clearAll();
  }
}
