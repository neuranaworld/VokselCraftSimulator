export class ConsoleUI {
  constructor({ admin, audio }){
    this.admin = admin;
    this.audio = audio;

    this.overlay = document.getElementById('consoleOverlay');
    this.logEl = document.getElementById('consoleLog');
    this.inputEl = document.getElementById('consoleInput');
    this.btnClose = document.getElementById('btnCmdClose');
    this.btnSend  = document.getElementById('btnCmdSend');

    this.open=false;

    this.btnClose.addEventListener('click', ()=>this.setOpen(false));
    this.btnSend.addEventListener('click', ()=>this.send());
    this.inputEl.addEventListener('keydown', (e)=>{
      if (e.key==='Enter') this.send();
    });

    this.admin.log = (line)=>this.addLog(line, false);
    this.addLog('Hazır. /help yaz.', true);
  }

  setOpen(v){
    this.open=v;
    this.overlay.style.display = v ? 'grid' : 'none';
    this.overlay.setAttribute('aria-hidden', v ? 'false' : 'true');
    if (v){
      setTimeout(()=>this.inputEl.focus(), 50);
    }
  }

  addLog(text, sys){
    const p=document.createElement('div');
    p.className='logLine'+(sys?' logSys':'');
    p.textContent=text;
    this.logEl.appendChild(p);
    this.logEl.scrollTop=this.logEl.scrollHeight;
  }

  send(){
    const line=this.inputEl.value.trim();
    if(!line) return;
    this.audio.ui();
    this.addLog('> '+line, true);
    this.admin.run(line);
    this.inputEl.value='';
  }
}
