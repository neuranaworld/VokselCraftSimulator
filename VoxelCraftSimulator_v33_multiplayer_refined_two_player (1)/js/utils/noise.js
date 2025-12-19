// Deterministic 2D hashing + value-noise / fbm (fast, demo quality)

export function hash2i(x, z, seed=1){
  // 32-bit mix
  let h = (x | 0) * 374761393 ^ (z | 0) * 668265263 ^ (seed | 0) * 1442695041;
  h = (h ^ (h >>> 13)) | 0;
  h = (h * 1274126177) | 0;
  h = (h ^ (h >>> 16)) | 0;
  return (h >>> 0) / 4294967296; // 0..1
}

export function smoothstep(t){
  return t*t*(3 - 2*t);
}

export function lerp(a,b,t){ return a + (b-a)*t; }

// Value noise on integer lattice (bilinear + smoothstep)
export function valueNoise2(x, z, seed=1){
  const x0 = Math.floor(x), z0 = Math.floor(z);
  const x1 = x0 + 1, z1 = z0 + 1;
  const tx = smoothstep(x - x0);
  const tz = smoothstep(z - z0);

  const a = hash2i(x0, z0, seed);
  const b = hash2i(x1, z0, seed);
  const c = hash2i(x0, z1, seed);
  const d = hash2i(x1, z1, seed);

  const ab = lerp(a,b,tx);
  const cd = lerp(c,d,tx);
  return lerp(ab, cd, tz); // 0..1
}

export function fbm2(x, z, seed=1, octaves=4){
  let amp = 1.0, freq = 1.0;
  let sum = 0.0, norm = 0.0;
  for(let i=0;i<octaves;i++){
    sum += valueNoise2(x*freq, z*freq, seed + i*17) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.0;
  }
  return sum / norm; // 0..1
}


// 3D value noise (for caves/ores)
export function hash3i(x, y, z, seed=1){
  let h = (x|0) * 374761393 ^ (y|0) * 1103515245 ^ (z|0) * 668265263 ^ (seed|0) * 1442695041;
  h = (h ^ (h >>> 13)) | 0;
  h = (h * 1274126177) | 0;
  h = (h ^ (h >>> 16)) | 0;
  return (h >>> 0) / 4294967296;
}

export function valueNoise3(x, y, z, seed=1){
  const x0=Math.floor(x), y0=Math.floor(y), z0=Math.floor(z);
  const x1=x0+1, y1=y0+1, z1=z0+1;
  const tx=smoothstep(x-x0), ty=smoothstep(y-y0), tz=smoothstep(z-z0);

  const c000 = hash3i(x0,y0,z0,seed);
  const c100 = hash3i(x1,y0,z0,seed);
  const c010 = hash3i(x0,y1,z0,seed);
  const c110 = hash3i(x1,y1,z0,seed);
  const c001 = hash3i(x0,y0,z1,seed);
  const c101 = hash3i(x1,y0,z1,seed);
  const c011 = hash3i(x0,y1,z1,seed);
  const c111 = hash3i(x1,y1,z1,seed);

  const x00 = lerp(c000,c100,tx);
  const x10 = lerp(c010,c110,tx);
  const x01 = lerp(c001,c101,tx);
  const x11 = lerp(c011,c111,tx);

  const y0v = lerp(x00,x10,ty);
  const y1v = lerp(x01,x11,ty);

  return lerp(y0v,y1v,tz);
}

export function fbm3(x, y, z, seed=1, octaves=4){
  let amp=1.0, freq=1.0;
  let sum=0.0, norm=0.0;
  for(let i=0;i<octaves;i++){
    sum += valueNoise3(x*freq, y*freq, z*freq, seed + i*23) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.0;
  }
  return sum / norm;
}
