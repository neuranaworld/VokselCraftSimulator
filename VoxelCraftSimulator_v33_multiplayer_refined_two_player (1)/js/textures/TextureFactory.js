import * as THREE from 'three';

function makeNoiseTex({ base, spotsA, spotsB }){
  const c=document.createElement('canvas');
  c.width=c.height=16;
  const g=c.getContext('2d');
  g.fillStyle=base; g.fillRect(0,0,16,16);
  g.fillStyle=spotsA;
  for(let i=0;i<34;i++) g.fillRect((Math.random()*16)|0,(Math.random()*16)|0,1,1);
  g.fillStyle=spotsB;
  for(let i=0;i<22;i++) g.fillRect((Math.random()*16)|0,(Math.random()*16)|0,1,1);
  const t=new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1,1);
  return { tex:t, canvas:c };
}


function makeIcon(drawFn){
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  drawFn(g);
  const url = c.toDataURL();
  return { canvas:c, url };
}

function icon_bg(g){
  g.fillStyle = 'rgba(0,0,0,0)';
  g.fillRect(0,0,16,16);
}

function icon_stick(g){
  icon_bg(g);
  g.fillStyle = '#caa46b';
  for(let i=3;i<13;i++){
    g.fillRect(i, 10 - ((i-3)/3|0), 1, 3);
  }
  g.fillStyle = '#8a6a3a';
  g.fillRect(5,8,2,1);
  g.fillRect(9,6,2,1);
}

function toolHeadColor(mat){
  if (mat==='wood') return '#b78a4b';
  if (mat==='stone') return '#8a8f98';
  if (mat==='iron') return '#c8ccd3';
  if (mat==='diamond') return '#39d2cc';
  return '#8a8f98';
}

function icon_tool(g, kind, mat='wood'){
  icon_bg(g);
  // handle
  g.fillStyle = '#7a5a2b';
  g.fillRect(7, 6, 2, 9);
  g.fillStyle = '#a3773a';
  g.fillRect(7, 8, 2, 7);

  const head = toolHeadColor(mat);
  if (kind==='pickaxe'){
    g.fillStyle = head;
    g.fillRect(4,5,8,2);
    g.fillRect(3,6,2,1);
    g.fillRect(11,6,2,1);
  } else if (kind==='axe'){
    g.fillStyle = head;
    g.fillRect(6,4,5,3);
    g.fillRect(5,5,1,2);
  } else if (kind==='shovel'){
    g.fillStyle = head;
    g.fillRect(6,4,4,3);
    g.fillRect(7,3,2,1);
  } else if (kind==='sword'){
    g.fillStyle = head;
    g.fillRect(7,2,2,8);
    g.fillRect(6,9,4,1);
    g.fillStyle = '#d6c06a';
    g.fillRect(6,10,4,2);
  }
}

function tex_ore(baseTex, dots){
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(baseTex, 0, 0);
  for (const d of dots){
    g.fillStyle = d.color;
    g.fillRect(d.x, d.y, 2, 2);
  }
  return c;
}

function oreDots(kind){
  if (kind==='coal') return [
    {x:3,y:4,color:'#2a2a2a'},{x:10,y:3,color:'#1f1f1f'},{x:7,y:9,color:'#2c2c2c'},{x:4,y:11,color:'#242424'}
  ];
  if (kind==='iron') return [
    {x:3,y:5,color:'#caa46b'},{x:10,y:4,color:'#b88755'},{x:7,y:10,color:'#c49a63'},{x:5,y:12,color:'#a87a49'}
  ];
  if (kind==='diamond') return [
    {x:3,y:5,color:'#3bd6d0'},{x:10,y:4,color:'#2bc1bc'},{x:7,y:10,color:'#44e6df'},{x:5,y:12,color:'#21b5b1'}
  ];
  return [];
}

function icon_ore(g, kind){
  icon_bg(g);
  g.fillStyle = '#7a7a7a'; g.fillRect(2,2,12,12);
  g.fillStyle = '#6a6a6a'; g.fillRect(2,2,12,2); g.fillRect(2,2,2,12);
  const dots = oreDots(kind);
  for(const d of dots){
    g.fillStyle = d.color;
    g.fillRect(d.x, d.y, 2, 2);
  }
}

function icon_coal(g){
  icon_bg(g);
  g.fillStyle='#2d2d2d'; g.fillRect(4,5,8,7);
  g.fillStyle='#1a1a1a'; g.fillRect(6,4,5,2);
  g.fillStyle='#3a3a3a'; g.fillRect(5,7,2,2); g.fillRect(10,8,2,2);
}

function icon_charcoal(g){
  icon_bg(g);
  g.fillStyle='#3b2a1a'; g.fillRect(4,5,8,7);
  g.fillStyle='#1f140c'; g.fillRect(6,4,5,2);
  g.fillStyle='#4b3724'; g.fillRect(5,7,2,2); g.fillRect(10,8,2,2);
}

function icon_ingot(g){
  icon_bg(g);
  g.fillStyle='#d9d9d9'; g.fillRect(3,7,10,4);
  g.fillStyle='#b8b8b8'; g.fillRect(4,6,8,1); g.fillRect(4,11,8,1);
  g.fillStyle='#f0f0f0'; g.fillRect(4,7,2,1);
}

function icon_diamond(g){
  icon_bg(g);
  g.fillStyle='#39d7cf';
  g.fillRect(7,3,2,2);
  g.fillRect(6,5,4,2);
  g.fillRect(5,7,6,3);
  g.fillStyle='#2bbdb6';
  g.fillRect(6,9,4,1);
  g.fillStyle='#63efe8';
  g.fillRect(7,6,2,1);
}

function icon_furnace(g){
  icon_bg(g);
  g.fillStyle='#7f7f7f'; g.fillRect(2,2,12,12);
  g.fillStyle='#6a6a6a'; g.fillRect(2,2,12,2); g.fillRect(2,2,2,12);
  // opening
  g.fillStyle='#2a2a2a'; g.fillRect(5,8,6,3);
  // top slot
  g.fillStyle='#4a4a4a'; g.fillRect(5,4,6,2);
  g.fillStyle='#9a9a9a'; g.fillRect(4,6,8,1);
}

function makeOverlayTex(baseTex, overlayFn){
  const c=document.createElement('canvas');
  c.width=c.height=16;
  const g=c.getContext('2d');
  g.imageSmoothingEnabled=false;
  g.drawImage(baseTex,0,0);
  overlayFn(g);
  const t=new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1,1);
  return { tex:t, canvas:c };
}

function makeOreTex(kind, stoneCanvas){
  const dots = {
    coal:   [{x:3,y:4,c:'#2a2a2a'},{x:10,y:3,c:'#1f1f1f'},{x:7,y:9,c:'#2c2c2c'},{x:4,y:11,c:'#242424'}],
    iron:   [{x:3,y:5,c:'#caa46b'},{x:10,y:4,c:'#b88755'},{x:7,y:10,c:'#c49a63'},{x:5,y:12,c:'#a87a49'}],
    diamond:[{x:3,y:5,c:'#3bd6d0'},{x:10,y:4,c:'#2bc1bc'},{x:7,y:10,c:'#44e6df'},{x:5,y:12,c:'#21b5b1'}],
  }[kind] ?? [];
  return makeOverlayTex(stoneCanvas, (g)=>{
    for (const d of dots){
      g.fillStyle=d.c;
      g.fillRect(d.x,d.y,2,2);
    }
  });
}

function makeFurnaceTex(stoneCanvas){
  return makeOverlayTex(stoneCanvas, (g)=>{
    // front details
    g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(3,3,10,10);
    g.fillStyle='#2a2a2a'; g.fillRect(5,9,6,3);
    g.fillStyle='#4a4a4a'; g.fillRect(5,5,6,2);
    g.fillStyle='#9a9a9a'; g.fillRect(4,7,8,1);
  });
}

function icon_table(g){
  icon_bg(g);
  g.fillStyle = '#b78a4b';
  g.fillRect(2,2,12,12);
  g.fillStyle = '#a97b40';
  g.fillRect(2,2,12,2);
  g.fillRect(2,2,2,12);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(4,4,8,8);
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(4,4,8,2);
}

export function createTexturePack(){
  const pack = {
    grassTop: makeNoiseTex({ base:'#3fa34d', spotsA:'#2d7f3a', spotsB:'#55c76a' }),
    dirt:     makeNoiseTex({ base:'#7a5a2b', spotsA:'#6b4e25', spotsB:'#8b6a34' }),
    stone:    makeNoiseTex({ base:'#8a8f98', spotsA:'#7a7f86', spotsB:'#a3a8b0' }),
    sand:     makeNoiseTex({ base:'#d8c07a', spotsA:'#c9b06b', spotsB:'#ead899' }),
    plank:    makeNoiseTex({ base:'#b78a4b', spotsA:'#a97b40', spotsB:'#c79b5d' }),
    wood:     makeNoiseTex({ base:'#7a4e2b', spotsA:'#644024', spotsB:'#8a5f33' }),
    leaves:   makeNoiseTex({ base:'#2e8b57', spotsA:'#1f6a41', spotsB:'#3fbf78' }),
    brick:    makeNoiseTex({ base:'#b5483f', spotsA:'#9d3d36', spotsB:'#cc5a50' }),
    obs:      makeNoiseTex({ base:'#2a1b3d', spotsA:'#3c2558', spotsB:'#1f132c' }),
    glass:    makeNoiseTex({ base:'rgba(183,225,255,.45)', spotsA:'rgba(255,255,255,.18)', spotsB:'rgba(255,255,255,.12)' }),
    tool:     makeNoiseTex({ base:'#7b5a2b', spotsA:'#5f4522', spotsB:'#a3773a' }),
  };

  // Derived textures (ores + furnace) based on stone
  try{
    const stoneCanvas = pack.stone.canvas;
    pack.coal_ore = makeOreTex('coal', stoneCanvas);
    pack.iron_ore = makeOreTex('iron', stoneCanvas);
    pack.diamond_ore = makeOreTex('diamond', stoneCanvas);
    pack.furnace = makeFurnaceTex(stoneCanvas);
  }catch{}


  // icons as data URLs
  const iconURL = {};
  for (const [k,v] of Object.entries(pack)){
    try { iconURL[k] = v.canvas.toDataURL(); } catch { /* ignore */ }
  }

// Extra item icons



function icon_apple(g){
  icon_bg(g);
  // stem
  g.fillStyle = '#3a2a12';
  g.fillRect(8,3,1,2);
  // leaf
  g.fillStyle = '#1f7a2a';
  g.fillRect(9,3,2,1);
  g.fillRect(10,4,1,1);

  // body
  g.fillStyle = '#c01818';
  g.fillRect(6,5,4,1);
  g.fillRect(5,6,6,4);
  g.fillRect(6,10,4,2);

  // darker bottom
  g.fillStyle = '#8f0f0f';
  g.fillRect(6,11,4,1);

  // highlight
  g.fillStyle = '#e04a4a';
  g.fillRect(6,7,1,2);
}

const extra = {
  stick:  makeIcon(icon_stick).url,
  // Wood tools
  pickaxe: makeIcon((g)=>icon_tool(g,'pickaxe','wood')).url,
  axe:     makeIcon((g)=>icon_tool(g,'axe','wood')).url,
  shovel:  makeIcon((g)=>icon_tool(g,'shovel','wood')).url,
  sword:   makeIcon((g)=>icon_tool(g,'sword','wood')).url,

  // Stone tools
  stone_pickaxe: makeIcon((g)=>icon_tool(g,'pickaxe','stone')).url,
  stone_axe:     makeIcon((g)=>icon_tool(g,'axe','stone')).url,
  stone_shovel:  makeIcon((g)=>icon_tool(g,'shovel','stone')).url,
  stone_sword:   makeIcon((g)=>icon_tool(g,'sword','stone')).url,

  // Iron tools
  iron_pickaxe: makeIcon((g)=>icon_tool(g,'pickaxe','iron')).url,
  iron_axe:     makeIcon((g)=>icon_tool(g,'axe','iron')).url,
  iron_shovel:  makeIcon((g)=>icon_tool(g,'shovel','iron')).url,
  iron_sword:   makeIcon((g)=>icon_tool(g,'sword','iron')).url,

  // Diamond tools
  diamond_pickaxe: makeIcon((g)=>icon_tool(g,'pickaxe','diamond')).url,
  diamond_axe:     makeIcon((g)=>icon_tool(g,'axe','diamond')).url,
  diamond_shovel:  makeIcon((g)=>icon_tool(g,'shovel','diamond')).url,
  diamond_sword:   makeIcon((g)=>icon_tool(g,'sword','diamond')).url,
  table:   makeIcon(icon_table).url,
  furnace: makeIcon(icon_furnace).url,
  coal:    makeIcon(icon_coal).url,
  charcoal:makeIcon(icon_charcoal).url,
  iron_ingot: makeIcon(icon_ingot).url,
  diamond: makeIcon(icon_diamond).url,
  coal_ore: makeIcon((g)=>icon_ore(g,'coal')).url,
  iron_ore: makeIcon((g)=>icon_ore(g,'iron')).url,
  diamond_ore: makeIcon((g)=>icon_ore(g,'diamond')).url,
  apple:   makeIcon(icon_apple).url
};
Object.assign(iconURL, extra);

return { pack, iconURL };

}
