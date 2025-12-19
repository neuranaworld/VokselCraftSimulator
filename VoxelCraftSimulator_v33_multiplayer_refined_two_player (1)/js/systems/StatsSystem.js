import { clamp } from '../utils/math.js';

export class StatsSystem{
  constructor(){
    this.maxHp = 20;
    this.maxFood = 20;
    this.hp = this.maxHp;
    this.food = this.maxFood;

    this._foodTick = 0;
    this._regenTick = 0;
    this._starveTick = 0;

    this.dead = false;
  }

  reset(){
    this.hp = this.maxHp;
    this.food = this.maxFood;
    this.dead = false;
    this._foodTick = this._regenTick = this._starveTick = 0;
  }

  damage(amount){
    if (this.dead) return;
    amount = Math.max(0, amount|0);
    if (amount<=0) return;
    this.hp = clamp(this.hp - amount, 0, this.maxHp);
    if (this.hp <= 0) this.dead = true;
  }

  heal(amount){
    if (this.dead) return;
    amount = Math.max(0, amount|0);
    if (amount<=0) return;
    this.hp = clamp(this.hp + amount, 0, this.maxHp);
  }

  addFood(amount){
    if (this.dead) return;
    amount = Math.max(0, amount|0);
    if (amount<=0) return;
    this.food = clamp(this.food + amount, 0, this.maxFood);
  }

  // called each frame
  update(dt, { active=false } = {}){
    if (this.dead) return;

    // Hunger drains slowly; faster while active (moving/mining)
    this._foodTick += dt;
    const base = 40.0;           // seconds per 1 food when idle
    const activeMul = active ? 0.55 : 1.0; // ~ faster drain when active
    const step = base * activeMul;

    while(this._foodTick >= step){
      this._foodTick -= step;
      if (this.food > 0) this.food -= 1;
    }

    // Regen: if food high, heal over time (spends food)
    if (this.food >= 16 && this.hp < this.maxHp){
      this._regenTick += dt;
      if (this._regenTick >= 5.0){
        this._regenTick = 0;
        this.heal(1);
        // spend a bit of food
        if (this.food > 0) this.food -= 1;
      }
    } else {
      this._regenTick = 0;
    }

    // Starvation damage
    if (this.food <= 0){
      this._starveTick += dt;
      if (this._starveTick >= 3.0){
        this._starveTick = 0;
        this.damage(1);
      }
    } else {
      this._starveTick = 0;
    }
  }
}
