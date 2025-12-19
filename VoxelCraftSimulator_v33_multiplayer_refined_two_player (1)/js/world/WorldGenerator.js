import { fbm2, fbm3, hash2i } from '../utils/noise.js';

// Biome selection by low-frequency noise
function biomeAt(wx, wz, seed){
  const b = fbm2(wx*0.01, wz*0.01, seed+101, 3); // 0..1
  if (b < 0.33) return 'desert';
  if (b > 0.70) return 'forest';
  return 'plains';
}

function heightAt(wx, wz, seed, biome){
  const n = fbm2(wx*0.05, wz*0.05, seed, 4); // 0..1
  let base = 8, amp = 10;
  if (biome==='desert'){ base = 7; amp = 8; }
  if (biome==='forest'){ base = 9; amp = 10; }
  return Math.max(2, Math.floor(base + n*amp));
}

function placeOres(chunk, lx, y, lz, wx, wz, seed){
  const cur = chunk.getLocal(lx,y,lz);
  if (cur !== 'stone') return;

  // Coal: common
  if (y >= 6 && y <= 34){
    const n = fbm3(wx*0.12, y*0.12, wz*0.12, seed+301, 2);
    if (n > 0.80){ chunk.setLocal(lx,y,lz,'coal_ore'); return; }
  }
  // Iron: less common
  if (y >= 5 && y <= 24){
    const n = fbm3(wx*0.14, y*0.14, wz*0.14, seed+401, 2);
    if (n > 0.84){ chunk.setLocal(lx,y,lz,'iron_ore'); return; }
  }
  // Diamond: rare, deep
  if (y >= 3 && y <= 12){
    const n = fbm3(wx*0.18, y*0.18, wz*0.18, seed+501, 2);
    if (n > 0.90){ chunk.setLocal(lx,y,lz,'diamond_ore'); return; }
  }
}

export function generateChunkTerrain({ chunk, seed=1 }){
  const S = chunk.size;
  const ox = chunk.cx * S;
  const oz = chunk.cz * S;

  // 1) Surface + underground
  for(let lx=0; lx<S; lx++){
    for(let lz=0; lz<S; lz++){
      const wx = ox + lx;
      const wz = oz + lz;

      const biome = biomeAt(wx, wz, seed);
      const h = Math.min(chunk.height-2, heightAt(wx, wz, seed, biome));

      let top='grass', under='dirt';
      if (biome==='desert'){ top='sand'; under='sand'; }

      chunk.setLocal(lx, h, lz, top);

      for(let y=h-1; y>=0; y--){
        if (y > h-4) chunk.setLocal(lx, y, lz, under);
        else chunk.setLocal(lx, y, lz, 'stone');
      }

      // Trees (forest>plains>desert)
      const treeChance = (biome==='forest') ? 0.020 : (biome==='plains' ? 0.007 : 0.0);
      const r = hash2i(wx, wz, seed+777);
      if (treeChance>0 && r < treeChance && h < chunk.height-8){
        const th = h+1;
        const trunk = 3 + (((wx*13 + wz*17 + seed*101)>>3) & 1);
        for(let i=0;i<trunk;i++) chunk.setLocal(lx, th+i, lz, 'wood');

        const leafY = th + trunk;
        for(let ay=-2; ay<=2; ay++){
          for(let ax=-2; ax<=2; ax++){
            for(let az=-2; az<=2; az++){
              const dist = Math.abs(ax)+Math.abs(az)+Math.abs(ay);
              if (dist > 5) continue;
              const tx=lx+ax, ty=leafY+ay, tz=lz+az;
              if (tx<0||tx>=S||tz<0||tz>=S||ty<0||ty>=chunk.height) continue;
              if (!chunk.getLocal(tx,ty,tz)) chunk.setLocal(tx,ty,tz,'leaves');
            }
          }
        }
      }
    }
  }

  // 2) Caves carving
  for(let lx=0; lx<S; lx++){
    for(let lz=0; lz<S; lz++){
      const wx = ox + lx;
      const wz = oz + lz;
      for(let y=2; y<chunk.height-2; y++){
        const id = chunk.getLocal(lx,y,lz);
        if (!id) continue;

        // preserve top area
        if (y >= 22 && (id==='dirt' || id==='grass' || id==='sand' || id==='leaves' || id==='wood')) continue;

        const n = fbm3(wx*0.08, y*0.08, wz*0.08, seed+900, 3);
        const depth = 1 - Math.min(1, y / 38);
        const thr = 0.78 - depth*0.10;
        if (n > thr){
          chunk.setLocal(lx,y,lz,null);
        }
      }
    }
  }

  // 3) Ores
  for(let lx=0; lx<S; lx++){
    for(let lz=0; lz<S; lz++){
      const wx = ox + lx;
      const wz = oz + lz;
      for(let y=3; y<chunk.height-3; y++){
        placeOres(chunk, lx, y, lz, wx, wz, seed);
      }
    }
  }
}
