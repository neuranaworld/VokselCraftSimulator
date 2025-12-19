import * as THREE from 'three';

// Generates Minecraft-like crack overlay textures (10 stages).
// We keep it lightweight and deterministic enough for the demo.
export function createCrackTextures(){
  const textures = [];

  for (let stage = 0; stage < 10; stage++){
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');

    // transparent background
    g.clearRect(0,0,c.width,c.height);

    // Draw cracks: more dense with higher stage
    const lines = 12 + stage * 7;
    g.lineWidth = 2.0;
    g.strokeStyle = `rgba(255,255,255,${0.18 + stage*0.04})`;

    // Slight pixelated feel: draw with sharp joins
    g.lineJoin = 'miter';
    g.lineCap  = 'butt';

    // Grid based random-ish seeds for repeatable but varied look per stage
    function rnd(i){
      // cheap deterministic pseudo-random based on stage + i
      const x = Math.sin((stage+1)*999 + i*17.73) * 43758.5453;
      return x - Math.floor(x);
    }

    for (let i=0;i<lines;i++){
      const x0 = Math.floor(rnd(i*3+0) * 64);
      const y0 = Math.floor(rnd(i*3+1) * 64);
      const x1 = Math.floor(rnd(i*3+2) * 64);
      const y1 = Math.floor(rnd(i*3+3) * 64);

      // break into jagged segments
      const segs = 3 + (stage>=6 ? 2 : 0);
      let px=x0, py=y0;
      g.beginPath();
      g.moveTo(px,py);
      for (let s=1;s<=segs;s++){
        const t=s/segs;
        const nx = x0 + (x1-x0)*t + (rnd(i*11+s*7)-0.5) * (6 + stage*0.6);
        const ny = y0 + (y1-y0)*t + (rnd(i*13+s*9)-0.5) * (6 + stage*0.6);
        g.lineTo(Math.floor(nx), Math.floor(ny));
      }
      g.stroke();
    }

    // add few darker lines for depth at later stages
    if (stage >= 4){
      g.lineWidth = 1.0;
      g.strokeStyle = `rgba(0,0,0,${0.12 + (stage-4)*0.03})`;
      const dl = 6 + (stage-4)*4;
      for (let i=0;i<dl;i++){
        const x0 = Math.floor(rnd(200+i*5) * 64);
        const y0 = Math.floor(rnd(210+i*5) * 64);
        const x1 = Math.floor(rnd(220+i*5) * 64);
        const y1 = Math.floor(rnd(230+i*5) * 64);
        g.beginPath();
        g.moveTo(x0,y0);
        g.lineTo(x1,y1);
        g.stroke();
      }
    }

    // Make a THREE texture
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;

    textures.push(tex);
  }

  // One material per stage (cheap, easy switching)
  const materials = textures.map((t)=>new THREE.MeshBasicMaterial({
    map: t,
    transparent: true,
    opacity: 0.95,
    depthTest: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  }));

  return { textures, materials };
}
