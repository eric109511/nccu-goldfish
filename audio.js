'use strict';
// Original synthesised score. No network, no samples. A user gesture wakes audio.
const FestivalSound=(()=>{
  let audio,bus,noise,enabled=true,lastBeat=-1,backing;
  function wake(){
    if(!enabled)return;
    try {
      if(!audio){
        const Context=window.AudioContext || window.webkitAudioContext;
        if(!Context)return;
        audio=new Context();
        bus=audio.createGain();bus.gain.value=.61;bus.connect(audio.destination);
        backing=audio.createGain();backing.connect(bus);
        noise=audio.createBuffer(1,audio.sampleRate*.6,audio.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      }
      if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{});
    }catch(e){audio=null}
  }
  function set(value){
    enabled=value;
    if(value)wake();
    if(audio)bus.gain.setTargetAtTime(enabled?.61:0,audio.currentTime,.01);
  }
  function note(hz,len,volume,delay=0,to=hz,form='sine',music=false) {
    if(!enabled||!audio)return;
    const start=audio.currentTime+delay,osc=audio.createOscillator(),g=audio.createGain();
    osc.type=form;
    osc.frequency.setValueAtTime(hz,start);
    osc.frequency.exponentialRampToValueAtTime(to,start+len*.82);
    g.gain.setValueAtTime(.00001,start);
    g.gain.exponentialRampToValueAtTime(volume,start+.008);
    g.gain.exponentialRampToValueAtTime(.00001,start+len);
    osc.connect(g).connect(music?backing:bus);
    osc.onended=()=>{osc.disconnect();g.disconnect()};
    osc.start(start);osc.stop(start+len+.01);
  }
  function wash(level,frequency,duration,delay=0){
    if(!enabled||!audio)return;
    const start=audio.currentTime+delay,b=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain();
    b.buffer=noise;filter.type='bandpass';
    filter.frequency.setValueAtTime(frequency,start);filter.frequency.exponentialRampToValueAtTime(frequency*.24,start+duration);
    g.gain.setValueAtTime(.00001,start);g.gain.linearRampToValueAtTime(level,start+.019);g.gain.exponentialRampToValueAtTime(.00001,start+duration);
    b.connect(filter).connect(g).connect(bus);b.start(start);b.stop(start+duration+.02);
    b.onended=()=>{b.disconnect();filter.disconnect();g.disconnect()};
  }
  function bell(freq,delay=0,vol=.2){
    note(freq,.55,vol,delay);
    note(freq*2.012,.33,vol*.34,delay);
    note(freq*3.003,.14,vol*.05,delay);
  }
  function cue(tag,details=0){
    if(!audio||!enabled)return;
    switch(tag){
      case 'tap':note(710,.14,.14,0,1040);break;
      case 'count': note(188,.285,.32,0,65);note(720,.15,.08);break;
      case 'go':[523,659,784].forEach((f,i)=>bell(f,i*.066,.17));break;
      case 'dip':wash(.23,1300,.26);note(345,.19,.17,0,154);note(235,.1,.14,.02,580);break;
      case 'catch':
        wash(.23,3000,.26);
        bell([587,659,784,880,988,1175][Math.min(5,Math.max(0,details.streak-1))],.02);
        if(details.bonus) {bell(1175,.095);bell(1568,.17,.1)}
        if(details.unlock)[880,1175,1319,1760].forEach((n,i)=>bell(n,.27+.096*i,.16));
        break;
      case 'miss':note(250,.21,.2,0,122);wash(.12,1100,.26);break;
      case 'tear':
        wash(.58,6400,.15);wash(.35,3200,.38,.07);note(280,.22,.15,0,68,'triangle');break;
      case 'gold':[784,988,1175,1568].forEach((n,i)=>bell(n,.073*i,.14));break;
      case 'tick':note(958,.16,.1,0,800);break;
      case 'end':
        (details?[392,523,659,784,1046]:[659,587,523,392]).forEach((n,i)=>bell(n,.12+i*.13));break;
    }
  }
  function muteMusic(hold){
    if(!audio)return;
    backing.gain.setTargetAtTime(hold?0:1,audio.currentTime,.027);
    if(hold)lastBeat=-1;
  }
  // A quiet pentatonic ostinato. Game clock drives it, so it pauses with the fish.
  const tune=[294,0,440,0,494,440,370,0,330,0,294,0,220,0,0,0,
              294,0,370,440,587,0,494,440,370,0,330,0,294,0,0,0];
  function rhythm(t){
    if(!audio||!enabled||t<0)return;
    const beat=Math.floor(t/.264);
    if(beat===lastBeat)return;
    lastBeat=beat;
    const n=tune[beat%tune.length];
    if(n) {
      note(n,.67,.068,0,n,'triangle',true);
      note(n*2,.29,.019,0,n*2,'sine',true);
    }
    if(beat%4===0)note(137,.36,.15,0,66,'sine',true);
    if(beat%8===6)note(690,.086,.038,0,390,'triangle',true);
  }
  return {wake,set,cue,rhythm,muteMusic};
})();
