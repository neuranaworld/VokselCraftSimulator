export class AnimationManager {
  constructor(){
    this.t = 0;
  }

  update(dt){
    this.t += dt;
  }

  // simple camera bob output (optional)
  bobAmount(){
    return Math.sin(this.t * 8) * 0.015;
  }
}
