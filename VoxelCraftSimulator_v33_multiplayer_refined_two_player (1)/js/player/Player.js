import * as THREE from 'three';
import { clamp } from '../utils/math.js';

export class Player {
  constructor({ camera, onLandImpact=null }){
    this.camera = camera;

    this.pos = new THREE.Vector3(0, 18, 10);
    this.vel = new THREE.Vector3(0, 0, 0);

    this.yaw = 0;
    this.pitch = 0;

    this.canJump = false;
    this.lookSens = 0.005;

    this.onLandImpact = onLandImpact;
    this._wasCanJump = false;
    this._lastVy = 0;

    this.updateCamera();
  }

  updateCamera(){
    this.camera.position.copy(this.pos);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  look(dx,dy){
    this.yaw   -= dx * this.lookSens;
    this.pitch -= dy * this.lookSens;
    this.pitch = clamp(this.pitch, -1.35, 1.35);
    this.updateCamera();
  }

  approxGroundCheck(world){
    const x = Math.floor(this.pos.x);
    const y = Math.floor(this.pos.y - 2);
    const z = Math.floor(this.pos.z);
    return !!world.getBlock(x,y,z);
  }

  move(moveX, moveY, dt, world){
    const forward = new THREE.Vector3(0,0,-1).applyAxisAngle(new THREE.Vector3(0,1,0), this.yaw);
    const right   = new THREE.Vector3(1,0,0).applyAxisAngle(new THREE.Vector3(0,1,0), this.yaw);

    const speed = 8.8;

    this.vel.x -= this.vel.x * 10.0 * dt;
    this.vel.z -= this.vel.z * 10.0 * dt;

    this.vel.x += (forward.x * moveY + right.x * moveX) * speed * dt * 10;
    this.vel.z += (forward.z * moveY + right.z * moveX) * speed * dt * 10;

    const prevX = this.pos.x;
    const prevZ = this.pos.z;

    this.pos.x += this.vel.x * dt;
    this.collideHorizontalX(prevX, world);

    this.pos.z += this.vel.z * dt;
    this.collideHorizontalZ(prevZ, world);

    // canJump updated by applyGravity() collision
    this.updateCamera();
  }

  applyGravity(dt, world){
    // store previous for fall impact detection
    this._lastVy = this.vel.y;
    this._wasCanJump = this.canJump;

    // gravity integrate
    this.vel.y -= 18.0 * dt;
    this.pos.y += this.vel.y * dt;

    const EYE = 1.62;
    const R = 0.28;
    const feetY = this.pos.y - EYE;

    const by = Math.floor(feetY - 0.02);
    let bestTop = -Infinity;
    let hit = false;

    const sx = [ -R, R ];
    const sz = [ -R, R ];
    for (let ix=0; ix<sx.length; ix++){
      for (let iz=0; iz<sz.length; iz++){
        const x = Math.floor(this.pos.x + sx[ix]);
        const z = Math.floor(this.pos.z + sz[iz]);
        if (world.getBlock(x, by, z)){
          hit = true;
          bestTop = Math.max(bestTop, by + 1);
        }
      }
    }

    if (hit && feetY < bestTop){
      this.pos.y = bestTop + EYE;
      this.vel.y = 0;
      this.canJump = true;

      if (!this._wasCanJump && this.onLandImpact && this._lastVy < -9){
        this.onLandImpact(-this._lastVy);
      }
    } else {
      this.canJump = false;
    }

    if (this.pos.y < -40){
      this.pos.set(0,18,10);
      this.vel.set(0,0,0);
      this.yaw = 0; this.pitch = 0;
    }
    this.updateCamera();
  }
    }

    if (this.pos.y < -40){
      this.pos.set(0,18,10);
      this.vel.set(0,0,0);
      this.yaw = 0; this.pitch = 0;
    }
    this.updateCamera();
  }

  jump(){
    if (!this.canJump) return;
    this.vel.y = 6.6;
    this.canJump = false;
  }
}
