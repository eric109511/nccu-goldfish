'use strict';
// All game distances are in pool coordinates. A portrait pool has the same area
// as a landscape pool, so the net and fish cover the same proportion of water.
const FestivalRules = (() => {
  const duration = 35, target = 30, netRadius = 65, intro = 1.8;
  const types = [
    {name:'小紅魚', points:1, weight:6, speed:62, scale:1.00, count:7},
    {name:'丹頂魚', points:2, weight:7, speed:86, scale:1.01, count:5},
    {name:'七彩魚', points:4, weight:9, speed:122, scale:.92, count:2},
    {name:'黃金魚', points:6, weight:11, speed:160, scale:1.05, count:1}
  ];
  const clamp = (n, a, b) => Math.max(a, Math.min(n,b));
  const angleDiff = a => Math.atan2(Math.sin(a),Math.cos(a));
  class Pond {
    constructor(width, height, notify=()=>{}, random=Math.random) {
      this.random=random;
      this.notify=notify;
      this.width=width;
      this.height=height;
      this.aim={x:width/2,y:height/2};
      this.time=-intro;
      this.left=duration;
      this.hp=100;
      this.nets=3;
      this.holding=false;
      this.ready=0;
      this.score=0;
      this.caught=0;
      this.largest=0;
      this.fish=[];
      this.ended=false;
      this.golden=false;
      this.paused=false;
      this.counts=[0,0,0,0];
      this.streak=0;
      this.casts=0;
      this.r=netRadius;
      for (const [id,n] of types.entries()) {
        if (id===3) continue;
        for(let i=0; i<n.count; i++) this.fish.push(this.spawn(id,true));
      }
    }
    spawn(id,initial) {
      let x,y,room=-1;
      // Prefer open water, so fish are visible even on a small screen.
      for(let k=0;k<24;k++) {
        const a=48+this.random()*(this.width-96), b=48+this.random()*(this.height-96);
        const dist=Math.min(...this.fish.map(f=>Math.hypot(a-f.x,b-f.y)),initial?300:Math.hypot(a-this.aim.x,b-this.aim.y)*.5);
        if (dist>room){room=dist;x=a;y=b}
        if(room>100)break;
      }
      const heading=this.random()*Math.PI*2;
      return {id,x,y,heading,phase:this.random()*Math.PI*2,swim:this.random()*Math.PI*2,
        size:types[id].scale*(.93+.14*this.random()),speed:types[id].speed,turn:0,
        age:initial?1:0,alpha:initial?1:0};
    }
    resize(w,h) {
      for (const f of [...this.fish,this.aim]){
        const margin=f===this.aim?0:35;
        f.x=clamp(f.x/this.width*w,margin,w-margin);
        f.y=clamp(f.y/this.height*h,margin,h-margin);
      }
      this.width=w;this.height=h;
    }
    moveAim(x,y) {
      this.aim.x=clamp(x,0,this.width);this.aim.y=clamp(y,0,this.height);
    }
    get active(){return !this.ended && !this.paused && this.time>=0}
    get waiting(){return Math.max(0,this.ready-this.time)}
    // Fish centres, not tails, determine the hit. Use this same method for
    // targeting highlights, overload warnings and actual scoring.
    hits(){
      return this.fish.filter(f=>f.age>=.32 && Math.hypot(f.x-this.aim.x,f.y-this.aim.y)<=this.r);
    }
    weight(hits){return hits.reduce((total,f)=>total+types[f.id].weight,0)}
    value(hits){return hits.reduce((sum,f)=>sum+types[f.id].points,Math.max(0,2*(hits.length-1)))}
    dip() {
      if(!this.active||this.holding||this.waiting>0) return false;
      this.holding=true;this.casts++;
      this.notify('dip',{...this.aim});
      this.hp=Math.max(0,this.hp-4);
      if(this.hp<=0) this.tear('water');
      return this.holding;
    }
    cancel() {
      if(!this.holding) return;
      this.holding=false;this.ready=this.time+.12;
    }
    lift() {
      if(!this.active || !this.holding)return;
      const hits=this.hits(),load=this.weight(hits);
      this.holding=false;
      this.ready=this.time+.29;
      if(this.hp<=load){this.tear('weight');return}
      this.hp-=load;
      if(!hits.length){
        this.streak=0;this.notify('miss',{...this.aim});return;
      }
      const bonus=2*(hits.length-1);
      const gain=this.value(hits);
      const unlock=this.score<target && this.score+gain>=target;
      this.score+=gain;
      this.caught+=hits.length;
      this.largest=Math.max(this.largest,hits.length);
      this.streak++;
      for(const f of hits){
        this.counts[f.id]++;
        this.fish[this.fish.indexOf(f)]=this.spawn(f.id,false);
      }
      this.notify('catch',{...this.aim,fish:hits,bonus,gain,unlock,streak:this.streak});
    }
    tear(reason) {
      this.holding=false;
      this.nets--;
      this.hp=this.nets?100:0;
      this.ready=this.time+.7;this.streak=0;
      this.notify('tear',{...this.aim,reason,nets:this.nets});
      if(this.nets===0)this.end('nets');
    }
    end(reason) {
      if(this.ended)return;
      this.ended=true;this.holding=false;
      this.reason=reason;this.notify('end',{reason});
    }
    advance(dt) {
      if(this.paused||this.ended||dt<=0)return;
      const prev=this.time;
      const step=Math.min(dt,duration-prev,this.holding?this.hp/20:Infinity);
      this.time+=step;
      this.left=clamp(duration-this.time,0,duration);
      if (prev<0 && this.time>=0) this.notify('go',{});
      if(this.holding) this.hp=Math.max(0,this.hp-20*step);
      // Limit physics work after a slow frame, while keeping the clock accurate.
      let t=Math.min(.18,step);
      while(t>0){this.swim(Math.min(t,1/45));t-=1/45}
      if(!this.golden && this.left<=10 && this.left>0){
        this.golden=true;this.fish.push(this.spawn(3,false));this.notify('gold',{});
      }
      if(this.left<1e-7){this.left=0;this.end('time');return}
      if(this.holding && this.hp<1e-7){
        this.tear('water');if(dt-step>1e-6)this.advance(dt-step);
      }
    }
    swim(dt) {
      const sprint=1+.22*Math.max(0,this.time)/duration;
      for(const f of this.fish){
        f.age+=dt;f.alpha=Math.min(1,f.age/.32);
        const phase=this.time+f.phase*11;
        const vx=Math.cos(f.heading),vy=Math.sin(f.heading);
        const sway=.56*Math.sin(phase*1.67)+.36*Math.sin(phase*2.31);
        const speed=f.speed*sprint*(.87+.18*Math.cos(phase*1.9)+.19*Math.cos(phase*3.35));
        // Project the swimmer forward and steer away from the sides in an arc.
        const pad=62+speed*.20;
        const avoid=(pos,len)=>Math.max(0,1-pos/pad)-Math.max(0,1-(len-pos)/pad);
        let ax=avoid(f.x+vx*speed*.24,this.width)*3.7;
        let ay=avoid(f.y+vy*speed*.24,this.height)*3.7;
        for(const other of this.fish){
          if(f===other)continue;
          const dx=f.x-other.x,dy=f.y-other.y;
          const d2=dx*dx+dy*dy;
          if(d2<56*56){
            const d=Math.sqrt(d2)||1, strength=(56-d)/56;
            ax+=dx/d*strength*.87; ay+=dy/d*strength*.87;
          }
        }
        const desired=Math.atan2(vy+ay,vx+ax);
        let steer=angleDiff(desired-f.heading)*4+sway;
        f.turn+=(clamp(steer,-5,5)-f.turn)*Math.min(1,dt*11);
        f.heading+=f.turn*dt;
        f.x=clamp(f.x+Math.cos(f.heading)*speed*dt,28,this.width-28);
        f.y=clamp(f.y+Math.sin(f.heading)*speed*dt,28,this.height-28);
        f.swim+=dt*(5.2+speed*.044+Math.abs(f.turn)*.6);
      }
    }
  }
  return {Pond,duration,intro,types,target,clamp};
})();
if(typeof module!=='undefined' && module.exports)module.exports=FestivalRules;
