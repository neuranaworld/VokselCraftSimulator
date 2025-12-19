import * as THREE from 'three';

export class CrackOverlay {
  constructor({ scene, materials }){
    this.scene = scene;
    this.materials = materials;

    this.mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 1.02, 1.02),
      this.materials[0]
    );
    this.mesh.visible = false;
    this.mesh.renderOrder = 999; // draw late
    this.scene.add(this.mesh);

    this.stage = 0;
    this.target = null;
  }

  setTarget(x,y,z){
    this.target = { x,y,z };
    this.mesh.position.set(x,y,z);
  }

  setStage(stage){
    const s = Math.max(0, Math.min(9, stage|0));
    if (s === this.stage) return;
    this.stage = s;
    this.mesh.material = this.materials[s];
  }

  show(){
    this.mesh.visible = true;
  }

  hide(){
    this.mesh.visible = false;
    this.target = null;
    this.stage = 0;
    this.mesh.material = this.materials[0];
  }
}
