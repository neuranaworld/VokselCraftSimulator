export class MobileControls {
  constructor({ input, audio }){
    this.input = input;
    this.audio = audio;

    this.joystick = document.getElementById('joystick');
    this.knob = document.getElementById('joyKnob');

    this.btnJump = document.getElementById('btnJump');
    this.btnBreak = document.getElementById('btnBreak');
    this.btnPlace = document.getElementById('btnPlace');
    this.btnEat = document.getElementById('btnEat');

    // Joystick state
    this.joy = { active:false, id:null, cx:0, cy:0, dx:0, dy:0 };

    this._wireJoystick();
    this._wireLook();
    this._wireButtons();
    this._pump();
  }

  _setKnob(px,py){
    this.knob.style.transform = `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`;
  }

  _wireJoystick(){
    this.joystick.addEventListener('pointerdown', (e)=>{
      e.preventDefault();
      this.audio.ensure();
      this.joy.active=true; this.joy.id=e.pointerId;
      const r=this.joystick.getBoundingClientRect();
      this.joy.cx=r.left+r.width/2;
      this.joy.cy=r.top+r.height/2;
      this.joy.dx=0; this.joy.dy=0;
      this._setKnob(0,0);
      this.joystick.setPointerCapture(e.pointerId);
    }, { passive:false });

    this.joystick.addEventListener('pointermove', (e)=>{
      if(!this.joy.active || e.pointerId !== this.joy.id) return;
      e.preventDefault();
      const max=44;
      let dx=e.clientX - this.joy.cx;
      let dy=e.clientY - this.joy.cy;
      const len=Math.hypot(dx,dy);
      if (len>max){ dx=dx/len*max; dy=dy/len*max; }
      this.joy.dx=dx/max;
      this.joy.dy=dy/max;
      this._setKnob(dx,dy);
    }, { passive:false });

    const end=(e)=>{
      if(e.pointerId !== this.joy.id) return;
      this.joy.active=false; this.joy.id=null;
      this.joy.dx=0; this.joy.dy=0;
      this._setKnob(0,0);
    };
    this.joystick.addEventListener('pointerup', end, { passive:false });
    this.joystick.addEventListener('pointercancel', end, { passive:false });
  }

  _wireLook(){
    const look = { active:false, id:null, lastX:0, lastY:0 };

    const start=(e)=>{
      if (e.target.closest('#joystick') || e.target.closest('#buttons')) return;
      if (e.pointerType==='touch' && e.clientX < innerWidth*0.45) return;
      look.active=true; look.id=e.pointerId;
      look.lastX=e.clientX; look.lastY=e.clientY;
    };
    const move=(e)=>{
      if (!look.active || e.pointerId !== look.id) return;
      const dx=e.clientX - look.lastX;
      const dy=e.clientY - look.lastY;
      look.lastX=e.clientX; look.lastY=e.clientY;
      this.input.lookDX += dx;
      this.input.lookDY += dy;
    };
    const end=(e)=>{
      if (e.pointerId !== look.id) return;
      look.active=false; look.id=null;
    };

    window.addEventListener('pointerdown', start, { passive:false });
    window.addEventListener('pointermove', move, { passive:false });
    window.addEventListener('pointerup', end, { passive:false });
    window.addEventListener('pointercancel', end, { passive:false });
  }

  _wireButtons(){
    this.btnJump.addEventListener('click', ()=>{
      this.audio.ensure();
      this.input.wantJump = true;
    });

    this.btnPlace.addEventListener('click', ()=>{
      this.audio.ensure();
      this.input.wantPlace = true;
    });

    if (this.btnEat) this.btnEat.addEventListener('click', ()=>{
      this.audio.ensure();
      this.input.wantEat = true;
    });

    this.btnBreak.addEventListener('pointerdown', (e)=>{
      e.preventDefault();
      this.audio.ensure();
      this.input.breakHeld = true;
    }, { passive:false });

    window.addEventListener('pointerup', ()=>{
      this.input.breakHeld = false;
    });
  }

  _pump(){
    const tick=()=>{
      // joystick dy down positive, we want forward negative
      this.input.moveX = this.joy.dx;
      this.input.moveY = -this.joy.dy;
      requestAnimationFrame(tick);
    };
    tick();
  }
}
