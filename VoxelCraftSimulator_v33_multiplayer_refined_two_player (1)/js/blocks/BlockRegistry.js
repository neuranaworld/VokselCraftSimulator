import * as THREE from 'three';

export function createBlockRegistry(textures){
  // Each block defines how it looks and how it behaves.
  const blocks = [
    { id:'grass',  name:'Çimen',    placeable:true, breakTime:0.45, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.grassTop.tex }) },

    { id:'dirt',   name:'Toprak',   placeable:true, breakTime:0.50, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.dirt.tex }) },

    { id:'stone',  name:'Taş',      placeable:true, breakTime:0.65, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.stone.tex }) },

    // Ores (stone base + colored dots)
    { id:'coal_ore',   name:'Kömür Cevheri', placeable:true, breakTime:0.75, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: (textures.pack.coal_ore?.tex ?? textures.pack.stone.tex) }) },

    { id:'iron_ore',   name:'Demir Cevheri', placeable:true, breakTime:0.80, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: (textures.pack.iron_ore?.tex ?? textures.pack.stone.tex) }) },

    { id:'diamond_ore',name:'Elmas Cevheri', placeable:true, breakTime:0.90, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: (textures.pack.diamond_ore?.tex ?? textures.pack.stone.tex) }) },

    { id:'sand',   name:'Kum',      placeable:true, breakTime:0.40, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.sand.tex }) },

    { id:'plank',  name:'Tahta',    placeable:true, breakTime:0.40, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.plank.tex }) },

    { id:'table',  name:'Craft Masası', placeable:true, breakTime:0.55, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.plank.tex }) },

    { id:'furnace', name:'Fırın', placeable:true, breakTime:0.85, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: (textures.pack.furnace?.tex ?? textures.pack.stone.tex) }) },

    { id:'wood',   name:'Odun',     placeable:true, breakTime:0.55, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.wood.tex }) },

    { id:'leaves', name:'Yaprak',   placeable:true, breakTime:0.25, opaque:false,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.leaves.tex, transparent:true, alphaTest:0.15 }) },

    { id:'brick',  name:'Tuğla',    placeable:true, breakTime:0.70, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.brick.tex }) },

    { id:'obs',    name:'Obsidyen', placeable:true, breakTime:1.25, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.obs.tex }) },

    { id:'glass',  name:'Cam',      placeable:true, breakTime:0.55, opaque:false,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.glass.tex, transparent:true, opacity:0.55 }) },
  ];

  const byId = new Map(blocks.map(b => [b.id, b]));
  return {
    blocks,
    get(id){ return byId.get(id); },
    has(id){ return byId.has(id); }
  };
}
