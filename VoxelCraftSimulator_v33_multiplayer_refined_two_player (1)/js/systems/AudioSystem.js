export class AudioSystem {
  constructor(){
    this.audioCtx = null;
    window.addEventListener('pointerdown', ()=>this.ensure(), { once:true });
  }

  ensure(){
    if (!this.audioCtx) this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
  }

  beep({type='sine', freq=220, dur=0.05, gain=0.05, detune=0}={}){
    if (!this.audioCtx) return;
    const o = this.audioCtx.createOscillator();
    const g = this.audioCtx.createGain();
    o.type = type; o.frequency.value = freq; o.detune.value = detune;
    g.gain.value = gain;
    o.connect(g); g.connect(this.audioCtx.destination);
    const t = this.audioCtx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  }

  noiseClick({dur=0.04, gain=0.03}={}){
    if (!this.audioCtx) return;
    const bufferSize = Math.floor(this.audioCtx.sampleRate * dur);
    const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i=0;i<bufferSize;i++){
      data[i] = (Math.random()*2-1) * (1 - i/bufferSize);
    }
    const src = this.audioCtx.createBufferSource();
    const g = this.audioCtx.createGain();
    g.gain.value = gain;
    src.buffer = buffer;
    src.connect(g); g.connect(this.audioCtx.destination);
    src.start();
  }

  place(){ this.ensure(); this.noiseClick({dur:0.03,gain:0.035}); this.beep({type:'square',freq:220,dur:0.03,gain:0.03}); }
  break(){ this.ensure(); this.noiseClick({dur:0.06,gain:0.04}); this.beep({type:'sawtooth',freq:140,dur:0.05,gain:0.03}); }
  ui(){ this.ensure(); this.beep({type:'square',freq:440,dur:0.03,gain:0.02}); }
  err(){ this.ensure(); this.beep({type:'square',freq:120,dur:0.06,gain:0.02}); }
}
