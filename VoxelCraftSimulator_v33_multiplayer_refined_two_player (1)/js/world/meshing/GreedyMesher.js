import * as THREE from 'three';

/**
 * Greedy meshing for voxel chunks (face culling + quad merging).
 * Based on the classic greedy meshing approach (mask sweep per axis).
 *
 * Inputs:
 * - getId(x,y,z): returns block id (string) or null
 * - isOpaque(id): boolean (default true unless explicitly false)
 * - dims: { sx, sy, sz }
 * - origin: { ox, oy, oz } where block centers are integers; voxel corners are offset by -0.5
 *
 * Output: Map<blockId, { positions, normals, uvs, indices }>
 */
export function buildGreedyMeshes({ getId, isOpaque, dims, origin }){
  const sx = dims.sx, sy = dims.sy, sz = dims.sz;
  const { ox, oy, oz } = origin;

  const buffers = new Map(); // id -> {pos, nor, uv, idx, vcount}

  function bufFor(id){
    if (!buffers.has(id)){
      buffers.set(id, { pos:[], nor:[], uv:[], idx:[], vcount:0 });
    }
    return buffers.get(id);
  }

  function opaqueOf(id){
    if (!id) return false;
    return isOpaque(id);
  }

  // Face render rule:
  // - If A exists and B does not -> render A face
  // - If both exist:
  //   - if both opaque -> cull
  //   - if same id and NOT opaque (transparent) -> cull internal transparent faces
  //   - else render (opaque adjacent to transparent etc.)
  function renderFace(a,b){
    if (!a) return false;
    if (!b) return true;
    const ao = opaqueOf(a);
    const bo = opaqueOf(b);
    if (ao && bo) return false;
    if (!ao && !bo && a === b) return false;
    return true;
  }

  // dims per axis
  const dim = [sx, sy, sz];

  // Sweep axes
  for (let d=0; d<3; d++){
    const u = (d+1)%3;
    const v = (d+2)%3;

    const q = [0,0,0];
    q[d] = 1;

    const x = [0,0,0];

    const mask = new Array(dim[u]*dim[v]);

    // i is slice index along d, from -1..dim[d]-1
    for (x[d] = -1; x[d] < dim[d]; x[d]++){
      // Build mask for this slice
      let n = 0;
      for (x[v]=0; x[v] < dim[v]; x[v]++){
        for (x[u]=0; x[u] < dim[u]; x[u]++){
          const ax = x[0], ay = x[1], az = x[2];
          const bx = ax + q[0], by = ay + q[1], bz = az + q[2];

          const a = getId(ax,ay,az);
          const b = getId(bx,by,bz);

          if (renderFace(a,b)){
            mask[n] = a;           // +d face of a
          } else if (renderFace(b,a)){
            mask[n] = '-' + b;     // -d face of b
          } else {
            mask[n] = null;
          }
          n++;
        }
      }

      // Greedy merge rectangles in mask
      n = 0;
      for (let j=0; j<dim[v]; j++){
        for (let i=0; i<dim[u]; ){
          const m = mask[n];
          if (!m){
            i++; n++;
            continue;
          }

          // width
          let w = 1;
          while (i+w < dim[u] && mask[n+w] === m) w++;

          // height
          let h = 1;
          outer: for (; j+h < dim[v]; h++){
            for (let k=0; k<w; k++){
              if (mask[n + k + h*dim[u]] !== m) break outer;
            }
          }

          // emit quad
          x[u] = i;
          x[v] = j;

          const neg = (m[0] === '-');
          const id = neg ? m.slice(1) : m;

          // base corner in voxel grid coordinates
          const base = [x[0], x[1], x[2]];
          // plane coordinate
          base[d] = x[d] + 1; // FIX: plane between a(x[d]) and b(x[d]+1) for both + and - faces

          const du = [0,0,0]; du[u] = w;
          const dv = [0,0,0]; dv[v] = h;

          // Convert voxel corner coord -> world coord (block centers are integers)
          function cornerToWorld(c){
            return [
              (ox + c[0] - 0.5),
              (oy + c[1] - 0.5),
              (oz + c[2] - 0.5),
            ];
          }

          let p0, p1, p2, p3;
          let normal = [0,0,0];
          normal[d] = neg ? -1 : 1;

          if (!neg){
            // +d
            p0 = cornerToWorld([base[0], base[1], base[2]]);
            p1 = cornerToWorld([base[0]+du[0], base[1]+du[1], base[2]+du[2]]);
            p2 = cornerToWorld([base[0]+du[0]+dv[0], base[1]+du[1]+dv[1], base[2]+du[2]+dv[2]]);
            p3 = cornerToWorld([base[0]+dv[0], base[1]+dv[1], base[2]+dv[2]]);
          } else {
            // -d (flip winding)
            p0 = cornerToWorld([base[0], base[1], base[2]]);
            p1 = cornerToWorld([base[0]+dv[0], base[1]+dv[1], base[2]+dv[2]]);
            p2 = cornerToWorld([base[0]+du[0]+dv[0], base[1]+du[1]+dv[1], base[2]+du[2]+dv[2]]);
            p3 = cornerToWorld([base[0]+du[0], base[1]+du[1], base[2]+du[2]]);
          }

          // UVs tile with quad size; requires texture wrap RepeatWrapping
          const uv0 = [0,0];
          const uv1 = [w,0];
          const uv2 = [w,h];
          const uv3 = [0,h];

          const b = bufFor(id);
          const vc = b.vcount;

          b.pos.push(...p0, ...p1, ...p2, ...p3);
          b.nor.push(...normal, ...normal, ...normal, ...normal);
          b.uv.push(...uv0, ...uv1, ...uv2, ...uv3);

          b.idx.push(vc+0, vc+1, vc+2, vc+0, vc+2, vc+3);
          b.vcount += 4;

          // clear mask area
          for (let jj=0; jj<h; jj++){
            for (let ii=0; ii<w; ii++){
              mask[n + ii + jj*dim[u]] = null;
            }
          }

          i += w;
          n += w;
        }
      }
    }
  }

  // Build THREE geometries per id
  const out = new Map();
  for (const [id, b] of buffers.entries()){
    if (b.vcount === 0) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    geo.setIndex(b.idx);
    geo.computeBoundingSphere();
    out.set(id, geo);
  }

  return out;
}
