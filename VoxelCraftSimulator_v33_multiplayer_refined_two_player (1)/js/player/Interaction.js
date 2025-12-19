import * as THREE from 'three';
import { CrackOverlay } from '../ui/CrackOverlay.js';
import { isPlaceable, getItemDef } from '../systems/ItemDefinitions.js';

export class PlayerInteraction {
  constructor({ camera, world, registry, inventory, equipment, loot, audio, crackMaterials }){
    this.camera = camera;
    this.world = world;
    this.registry = registry;
    this.inventory = inventory;
    this.equipment = equipment;
    this.loot = loot;
    this.audio = audio;

    this.raycaster = new THREE.Raycaster();
    this.center = new THREE.Vector2(0,0);

    this.ghostOK = new THREE.MeshBasicMaterial({ color: 0x7cff7c, transparent:true, opacity:.25, depthTest:false });
    this.ghostBad = new THREE.MeshBasicMaterial({ color: 0xff6f6f, transparent:true, opacity:.25, depthTest:false });

    this.ghost = new THREE.Mesh(new THREE.BoxGeometry(1.01,1.01,1.01), this.ghostOK);
    this.ghost.visible = false;
    this.world.scene.add(this.ghost);

    this.crack = new CrackOverlay({ scene: this.world.scene, materials: crackMaterials });

    this.breakState = { held:false, target:null, t:0, stage:0, timeNeed:0.45 };
  }

  /**
   * Voxel-accurate raycast (3D DDA) so interaction never depends on mesh/greedy-winding.
   * This fixes the "break/place random block" issue which can look like x-ray/holes.
   * Returns: { x,y,z, id, normal:{x,y,z} } or null.
   */
  voxelHit(maxDist=7){
    const origin = new THREE.Vector3();
    const dir = new THREE.Vector3();
    this.camera.getWorldPosition(origin);
    this.camera.getWorldDirection(dir);
    dir.normalize();

    // Blocks are centered at integers and span [i-0.5, i+0.5).
    // So voxel index = floor(pos + 0.5).
    let x = Math.floor(origin.x + 0.5);
    let y = Math.floor(origin.y + 0.5);
    let z = Math.floor(origin.z + 0.5);

    const stepX = dir.x > 0 ? 1 : -1;
    const stepY = dir.y > 0 ? 1 : -1;
    const stepZ = dir.z > 0 ? 1 : -1;

    const invX = (dir.x === 0) ? Infinity : Math.abs(1 / dir.x);
    const invY = (dir.y === 0) ? Infinity : Math.abs(1 / dir.y);
    const invZ = (dir.z === 0) ? Infinity : Math.abs(1 / dir.z);

    const nextBoundaryX = x + (stepX > 0 ? 0.5 : -0.5);
    const nextBoundaryY = y + (stepY > 0 ? 0.5 : -0.5);
    const nextBoundaryZ = z + (stepZ > 0 ? 0.5 : -0.5);

    let tMaxX = (dir.x === 0) ? Infinity : (nextBoundaryX - origin.x) / dir.x;
    let tMaxY = (dir.y === 0) ? Infinity : (nextBoundaryY - origin.y) / dir.y;
    let tMaxZ = (dir.z === 0) ? Infinity : (nextBoundaryZ - origin.z) / dir.z;

    const normal = new THREE.Vector3(0,0,0);
    let t = 0;

    // hard cap to prevent infinite loops
    const MAX_STEPS = 512;
    for (let i=0; i<MAX_STEPS; i++){
      const id = this.world.getBlock(x,y,z);
      if (id){
        return { x, y, z, id, normal: { x: normal.x, y: normal.y, z: normal.z }, t };
      }

      // advance to next voxel boundary
      if (tMaxX < tMaxY && tMaxX < tMaxZ){
        x += stepX;
        t = tMaxX;
        tMaxX += invX;
        normal.set(-stepX, 0, 0);
      } else if (tMaxY < tMaxZ){
        y += stepY;
        t = tMaxY;
        tMaxY += invY;
        normal.set(0, -stepY, 0);
      } else {
        z += stepZ;
        t = tMaxZ;
        tMaxZ += invZ;
        normal.set(0, 0, -stepZ);
      }

      if (t > maxDist) break;
    }
    return null;
  }

  update({ player, input, dt }){
    const hit = this.voxelHit(7);

    if (hit){
      const bp = { x: hit.x, y: hit.y, z: hit.z };
      const blockId = hit.id;

      // placing: adjacent on the hit normal side
      const pp = {
        x: bp.x + (hit.normal?.x ?? 0),
        y: bp.y + (hit.normal?.y ?? 0),
        z: bp.z + (hit.normal?.z ?? 0),
      };

        const ok = this.world.canPlaceAt(player, pp.x, pp.y, pp.z);
        this.ghost.visible = true;
        this.ghost.material = ok ? this.ghostOK : this.ghostBad;
        this.ghost.position.set(pp.x, pp.y, pp.z);

        // place
        if (input.wantPlace){
          input.wantPlace = false;
          const held = this.inventory.getSelectedItem();
          if (!held || !held.placeable){
            this.audio.err(); return;
          }
          const def = getItemDef(held.id);
          const placeId = def?.placeAs ?? held.id;
          if (!isPlaceable(held.id) || !this.registry.has(placeId)){
            this.audio.err(); return;
          }

          if (ok){
            this.world.setBlock(pp.x, pp.y, pp.z, placeId);
            this.inventory.consumeSelected(1);
            this.audio.place();
          } else {
            this.audio.err();
          }
        }

        // break
        this.breakState.held = input.breakHeld;
        if (this.breakState.held){
          const same = this.breakState.target
            && this.breakState.target.x===bp.x && this.breakState.target.y===bp.y && this.breakState.target.z===bp.z;

          if (!same){
            const block = this.registry.get(blockId);
            const toolMult = this.equipment.getBreakMultiplier(blockId);
            const timeNeed = (block?.breakTime ?? 0.45) / toolMult;

            this.breakState.target = { x:bp.x, y:bp.y, z:bp.z, id:blockId };
            this.breakState.t = 0;
            this.breakState.timeNeed = timeNeed;
            this.breakState.stage = 0;

            this.crack.setTarget(bp.x, bp.y, bp.z);
            this.crack.setStage(0);
            this.crack.show();
          } else {
            this.breakState.t += dt;

            const prog = Math.max(0, Math.min(0.999, this.breakState.t / this.breakState.timeNeed));
            const stage = Math.max(0, Math.min(9, Math.floor(prog * 10)));

            if (stage !== this.breakState.stage){
              this.breakState.stage = stage;
              this.crack.setStage(stage);
            }

            if (this.breakState.t >= this.breakState.timeNeed){
              this.world.setBlock(bp.x, bp.y, bp.z, null);

              const drops = this.loot?.getDrops(blockId) ?? [{id:blockId,count:1}];
              for (const d of drops){
                this.inventory.tryAdd(d.id, d.count);
              }

              this.equipment.damageTool({ blockId, amount: 1 });
              this.audio.break();

              this.crack.hide();
              this.breakState.target = null;
              this.breakState.t = 0;
              this.breakState.stage = 0;
            }
          }
        } else {
          this.breakState.target = null;
          this.breakState.t = 0;
          this.breakState.stage = 0;
          this.crack.hide();
        }

      return; // done with valid hit
    }

    // no valid block hit
    this.ghost.visible = false;
    input.wantPlace = false;
    this.breakState.target = null;
    this.breakState.t = 0;
    this.breakState.stage = 0;
    this.crack.hide();
  }
}
