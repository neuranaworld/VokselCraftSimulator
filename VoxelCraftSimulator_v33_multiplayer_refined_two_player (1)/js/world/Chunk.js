import * as THREE from 'three';
import { buildGreedyMeshes } from './meshing/GreedyMesher.js';

export class Chunk {
  constructor({ cx, cz, size, height, registry }){
    this.cx = cx;
    this.cz = cz;
    this.size = size;
    this.height = height;
    this.registry = registry;

    this.blocks = new Map(); // localKey -> id
    this.key = (lx,ly,lz)=>`${lx},${ly},${lz}`;

    this.group = new THREE.Group();
    this.group.userData.cx = cx;
    this.group.userData.cz = cz;

    this._meshes = [];
    this.dirty = false;
  }

  setLocal(lx,ly,lz,id){
    const k=this.key(lx,ly,lz);
    if (id==null){
      if (this.blocks.has(k)){
        this.blocks.delete(k);
        this.dirty = true;
      }
      return;
    }
    const prev = this.blocks.get(k);
    if (prev !== id){
      this.blocks.set(k,id);
      this.dirty = true;
    }
  }

  getLocal(lx,ly,lz){
    return this.blocks.get(this.key(lx,ly,lz));
  }

  loadFromList(list){
    this.blocks.clear();
    for (const it of list){
      if (!it || it.length < 4) continue;
      const lx = it[0]|0, ly = it[1]|0, lz = it[2]|0;
      const id = String(it[3]);
      this.blocks.set(this.key(lx,ly,lz), id);
    }
    this.dirty = false;
  }

  toList(){
    const out = [];
    for (const [k,id] of this.blocks){
      const [lx,ly,lz] = k.split(',').map(Number);
      out.push([lx,ly,lz,id]);
    }
    return out;
  }

  /**
   * Rebuild mesh using greedy meshing (face culling + quad merging).
   * @param {Function} getBlockWorld - (wx,wy,wz) => id|null (may look in neighbor chunks)
   * @param {Function} isOpaque - (id) => boolean
   */
  rebuild({ getBlockWorld, isOpaque }){
    for(const m of this._meshes) this.group.remove(m);
    this._meshes.length = 0;

    const S = this.size;
    const H = this.height;
    const ox = this.cx * S;
    const oz = this.cz * S;

    const getIdLocal = (lx,ly,lz)=>{
      if (ly < 0 || ly >= H) return null;
      if (lx < 0 || lx >= S || lz < 0 || lz >= S){
        // outside chunk bounds -> query world
        return getBlockWorld(ox + lx, ly, oz + lz);
      }
      // inside -> use our map for speed
      return this.getLocal(lx,ly,lz) ?? null;
    };

    const geos = buildGreedyMeshes({
      getId: getIdLocal,
      isOpaque,
      dims: { sx:S, sy:H, sz:S },
      origin: { ox: ox, oy: 0, oz: oz }
    });

    for (const [id, geo] of geos.entries()){
      const def = this.registry.get(id);
      if (!def) continue;
      const mesh = new THREE.Mesh(geo, def.mat);
      mesh.userData.blockId = id;
      this.group.add(mesh);
      this._meshes.push(mesh);
    }
  }
}
