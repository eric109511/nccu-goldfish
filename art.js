'use strict';
const FestivalArt=(()=>{
  const {clamp,types}=FestivalRules;
  const pi=Math.PI, tau=pi*2, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const palette=[
    ['#a71c0a','#ec2e08','#ff6431','#ffb04a','#fff4b4','#ff7746'],
    ['#9c7385','#ffd3a6','#fff8eb','#ffffff','#ff5a1a','#fff3db'],
    ['#533399','#8254ef','#dd70fc','#73f9fb','#feffbe','#f5a2fc'],
    ['#b24a00','#fa9a05','#ffe33a','#fffbb4','#fff','#ffc518']
  ];
  function grad(g,colors){
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;
  }
  function ellipse(c,x,y,rx,ry,color,a=0){
    c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fillStyle=color;c.fill()
  }
  function ring(c,x,y,r,color,weight=1,start=0,end=tau){
    c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=color;c.lineWidth=weight;c.stroke();
  }
  function stroke(c,color,width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  function fill(c,color){c.fillStyle=color;c.fill()}
  function line(c,x,y,x2,y2,col,w){
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);stroke(c,col,w)
  }
  function shine(c,x,y,r,color){
    c.beginPath();c.moveTo(x-r*.8,y);
    c.quadraticCurveTo(x,y,x,y-r*1.26);c.quadraticCurveTo(x,y,x+r*.8,y);
    c.quadraticCurveTo(x,y,x,y+r*1.26);c.quadraticCurveTo(x,y,x-r*.8,y);
    fill(c,color);
  }
  function blurDisc(c,x,y,r,color){
    const radial=grad(c.createRadialGradient(x,y,0,x,y,r),[color,color.slice(0,7)+'00']);
    ellipse(c,x,y,r,r,radial);
  }
  // Local +x points toward the mouth. The fins and tail are separate curved
  // surfaces whose angles lag the body stroke. Cache a complete swim cycle.
  function fishArt(c,id,p){
    const [dark,low,mid,light,hot,fin]=palette[id], fancy=id===2;
    const swing=Math.sin(p)*.2, sweep=Math.sin(p-.92)*11;
    c.lineJoin='round';c.lineCap='round';
    c.save();c.translate(-15,0);c.rotate(swing);
    const tail=grad(c.createLinearGradient(-42,0,-1,0),
      [fancy?'#8ff6ffcd':'#fff6cce6',fin+'db',id===1?'#fc875ade':low+'ea',mid]);
    for(const s of [-1,1]){
      c.save();c.scale(1,s);
      const curl=sweep*s;
      c.beginPath();c.moveTo(4,-2);
      c.bezierCurveTo(-10,-5,-23,4+curl,-40,21+curl);
      c.bezierCurveTo(-36,11+curl,-40,11+curl,-32,6+curl);
      c.bezierCurveTo(-39,10+curl,-40,7+curl,-44,9+curl);
      c.bezierCurveTo(-35,-4+curl,-24,-2+curl*.5,-9,-2);
      c.closePath();fill(c,tail);stroke(c,'#fff5cbab',.73);
      for(let i=0;i<5;i++){
        c.beginPath();c.moveTo(-2,.3-i*.55);
        c.bezierCurveTo(-13,0,-21,-1+curl,-36,17+curl-i*3.3);
        stroke(c,i%2===0?'#fffee5a1':dark+'6b',.57);
      }
      c.restore();
    }
    c.restore();
    // Two pectoral fins and smaller pelvic fins fan in opposite directions.
    for(const s of [-1,1]){
      c.save();c.scale(1,s);
      for(let j=0;j<2;j++){
        c.save();c.translate(j?-6:11,j?8:10);c.rotate(.2+.19*Math.sin(p+s*.67+j));if(j)c.scale(.65,.65);
        c.beginPath();c.moveTo(0,-1);
        c.bezierCurveTo(2,6,-8,16,-18,16);c.bezierCurveTo(-14,10,-18,5,-9,1);
        c.closePath();fill(c,grad(c.createLinearGradient(0,0,-18,16),[low,fin+'db','#fff5cdca']));
        stroke(c,'#fffbe7ab',.52);
        for(let i=0;i<3;i++){
          c.beginPath();c.moveTo(-1-i*2,0);c.quadraticCurveTo(-2-i*3,9,-16,15-2*i);stroke(c,'#fff9d67c',.54);
        }
        c.restore();
      }
      c.restore();
    }
    // Metallic scales, a short tail stock, then the broad head.
    c.save();c.rotate(-swing*.29);
    c.beginPath();c.moveTo(27,0);
    c.bezierCurveTo(27,10,16,16,5,15.7);c.bezierCurveTo(-9,15.5,-14,5,-24,3.7);
    c.quadraticCurveTo(-27,0,-24,-3.7);c.bezierCurveTo(-14,-5,-9,-15.5,5,-15.7);
    c.bezierCurveTo(16,-16,27,-10,27,0);c.closePath();
    fill(c,grad(c.createLinearGradient(0,-16,0,16),[dark,light,mid,mid,low,dark]));
    stroke(c,id===1?'#fff3e2a1':dark,.7);
    c.save();c.clip();
    if(id===1){
      ellipse(c,17,-2,10,10,'#f53917');ellipse(c,14,-6,6,5,'#ff5623');
      ellipse(c,-16,7,4.5,6,'#fc431e');ellipse(c,-15,4,6,5,'#fc431e');
    }else if(id===0){
      ellipse(c,-12,-10,9,4.4,'#ffe9ae',.8);ellipse(c,8,14,8,4,'#fff4d1',-.14);
      ellipse(c,13,-9,8,6,'#ff421e');
    }else if(fancy){
      ellipse(c,15,1,7.6,11,'#95f9ed',-.2);ellipse(c,22,6,8,8,'#ffe5aa');
      ellipse(c,-14,1,7,10,'#7e9ef2',-.25);
    }
    for(let i=0;i<6;i++){
      const x=7-i*5.4;
      for(let j=-3;j<=3;j++){
        const y=j*4.8+(i%2)*2.4;
        c.beginPath();c.moveTo(x,y-2.4);c.quadraticCurveTo(x-5,y,x,y+2.4);
        stroke(c,dark+'50',1.01);c.translate(.43,-.32);
        c.beginPath();c.moveTo(x,y-2.4);c.quadraticCurveTo(x-5,y,x-.1,y+1.4);
        stroke(c,'#fffad392',.66);c.translate(-.43,.32);
      }
    }
    ellipse(c,4,-7,17,5,'#fffde02b',-.18);
    c.beginPath();c.moveTo(9,0);c.quadraticCurveTo(-2,-5,-19,0);c.quadraticCurveTo(-3,3,9,0);
    fill(c,id===1?'#efd9bb9e':dark+'60');stroke(c,'#ffecad91',.63);
    c.restore();
    for(const s of [-1,1]){
      c.save();c.scale(1,s);
      c.beginPath();c.moveTo(9,4);c.quadraticCurveTo(7,12,14,13);
      stroke(c,dark+'aa',1.1);
      ellipse(c,17.7,10.1,4.3,3.9,dark);ellipse(c,17.7,10.1,3.75,3.4,'#ffeaba');
      ellipse(c,18.1,10.2,2.9,2.9,'#151125');ellipse(c,18.9,9.1,1.15,.97,'white');
      c.restore();
    }
    ellipse(c,13,-4,4.2,1.67,'#ffffffae',-.22);ellipse(c,8.3,-2,1.3,.8,'#fffaf5');
    ellipse(c,23,-3.2,1.34,.84,'#ffeedb');ellipse(c,25.7,0,1.07,2.2,'#70292385');
    c.restore();
  }
  const frames=24, atlas=new Map();
  function sprite(id,phase){
    const key=id*frames+(Math.floor(phase/tau*frames)%frames+frames)%frames;
    if(!atlas.has(key)){
      const img=document.createElement('canvas');img.width=220;img.height=172;
      const c=img.getContext('2d');c.scale(2,2);c.translate(67,43);
      fishArt(c,id,key%frames*tau/frames);atlas.set(key,img);
    }
    return atlas.get(key);
  }
  function icon(canvas,id) {
    canvas.width=220;canvas.height=126;
    const c=canvas.getContext('2d');
    c.translate(85,61);c.scale(-2.37,2.37);c.rotate(.08);fishArt(c,id,.78);
  }
  function resize(canvas,w,h){
    const d=Math.min(window.devicePixelRatio||1,2);
    const width=Math.max(1,Math.round(canvas.clientWidth*d)),height=Math.max(1,Math.round(canvas.clientHeight*d));
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    const c=canvas.getContext('2d');
    c.setTransform(width/w,0,0,height/h,0,0);
    return c;
  }
  function makeGlints(count){
    return Array.from({length:count},(_,i)=>({u:Math.random(),v:Math.random(),speed:.13+Math.random()*.53,phase:Math.random()*tau,size:Math.random()*2+.3,i}));
  }
  const motes=makeGlints(62);
  function sky(canvas,t){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const c=resize(canvas,w,h);c.clearRect(0,0,w,h);
    for(const m of motes){
      const x=(m.u*w+Math.sin(m.phase+t*m.speed)*18),y=(m.v*h-t*16*m.speed%h+h)%h;
      const bright=.5+.5*Math.cos(m.phase+t*2.8*m.speed);
      c.globalAlpha=bright*.73;
      if(m.i%5===0)shine(c,x,y,m.size*2.6,'#ffecca');
      else {blurDisc(c,x,y,4*m.size,'#ff990046');ellipse(c,x,y,m.size*.66,m.size*.66,'#ffe392')}
    }
    c.globalAlpha=1;
  }
  function swimmer(c,f,t,selected=false){
    c.save();c.translate(f.x,f.y);c.globalAlpha=f.alpha;
    c.save();c.translate(4,11);c.rotate(f.heading);c.scale(f.size,f.size);
    ellipse(c,0,0,27,14,'#021a4091');ellipse(c,-28,0,15,9,'#08244861');c.restore();
    if(f.id===3)blurDisc(c,0,0,60,'#ffbf299c');
    if(selected){blurDisc(c,0,0,47,'#fff398a1');ring(c,0,0,31,'#ffefabde',1.8,.1,2.7);ring(c,0,0,31,'#ffefabde',1.8,pi+.1,pi+2.7)}
    c.rotate(f.heading);c.scale(f.size,f.size);
    c.rotate(-f.turn*.03);
    c.drawImage(sprite(f.id,f.swim),-67,-43,110,86);
    if(f.id===3||f.id===2){
      for(let i=0;i<(f.id===3?6:2);i++){
        const wave=.5+.5*Math.cos(t*5+i*2.1);
        shine(c,-14-i*6,(i%2===0?-1:1)*(14+Math.sin(t*4+i)*5),wave*(f.id===3?5.9:3.7),f.id===3?'#fff9ab':'#d8fffc');
      }
    }
    c.restore();
  }
  function net(c,p,under){
    const {x,y}=p.aim,r=p.r;
    c.save();c.translate(x,y);
    const hits=p.holding?p.hits():[];
    const danger=p.holding&&p.weight(hits)>=p.hp;
    if(under){
      // Paper, a bamboo handle, and a cord wound around the join.
      c.save();c.rotate(.89);c.lineCap='round';
      line(c,r-1,1,r+108,1,'#05163559',17);
      line(c,r-1,0,r+108,0,'#59230e',14);
      line(c,r-1,0,r+108,0,'#ec9545',11);
      line(c,r-1,-2,r+108,-2,'#ffe49b',3);
      for(const start of [r+3,r+90]){
        for(let i=0;i<6;i++)line(c,start+i*2.4,-6,start+2+i*2.4,6,i%2?'#ae2922':'#f55139',2.65);
      }
      c.restore();
      ellipse(c,0,0,r,r,p.holding?'#ffe7b87f':'#fff8d733');
      for(let i=-4;i<=4;i++){
        const a=i*13,b=Math.sqrt((r-1)*(r-1)-a*a);
        line(c,a,-b,a,b,'#fff8ed40',1);line(c,-b,a,b,a,'#fff8ed40',1);
      }
      if(p.hp<=40) {
        for(let i=0;i<3;i++) {
          c.rotate(2.2);
          c.beginPath();c.moveTo(0,r);c.lineTo(-4,r-13);c.lineTo(3,r-18);c.lineTo(i*4,r-19-(40-p.hp)*.49);
          stroke(c,'#29130d90',1.7);
        }
      }
    }else{
      ring(c,0,0,r,'#401606ad',9.3);
      ring(c,0,0,r,danger?'#f23d1f':'#ed4825',7);
      ring(c,0,0,r+2,'#ffbe70',1.45);
      ring(c,0,0,r-3,'#ffefc9ea',1.34);
      ring(c,0,0,r+1,'#fff3bb',1.65,3.35,4.91);
      if(p.holding){
        ring(c,0,0,r+9,'#0007348f',4.5);
        ring(c,0,0,r+9,danger?'#ff4124':'#fff4a4',4.2,-pi/2,-pi/2+tau*p.hp/100);
        if(hits.length) {
          const scale=clamp(p.width/c.canvas.clientWidth*.8,1,1.65);
          const ty=y>r+48*scale?-r-33*scale:r+33*scale,tx=clamp(x,70*scale,p.width-70*scale)-x;
          const points=p.value(hits);
          c.save();c.translate(tx,ty);c.scale(scale,scale);
          c.fillStyle=danger?'#a82715':'#061936ee';
          c.beginPath();c.roundRect(-56,-15,112,30,15);c.fill();
          stroke(c,danger?'#ffac81':'#ffdf8f',1.2);
          c.font='bold 17px Taiwan,sans-serif';c.fillStyle='#fff5cb';c.textAlign='center';
          c.fillText(danger?'太重了！':hits.length+' 隻  +'+points+' 分',0,6);c.restore();
        }
      }
    }
    c.restore();
  }
  const flecks=makeGlints(94);
  function water(c,w,h,t){
    for(const m of flecks){
      const x=m.u*w+Math.sin(t*m.speed+m.phase)*11,y=m.v*h+Math.cos(m.phase+t*m.speed*2)*4;
      const b=Math.sin(m.phase+2*t*m.speed);
      c.globalAlpha=(b+1)*.29;
      if(m.i%9===0)shine(c,x,y,m.size*2.3,'#faffff');
      else if(m.i%3===0){
        const r=m.size*2;
        ring(c,x,y,r,'#85e8ff',.81);ring(c,x,y,r,'#fff',1.3,3.5,4.8);
      }else{
        ellipse(c,x,y,m.size*.66,m.size*.66,'#fff9cd');
      }
    }
    // Tiny arcs refract across the surface.
    for(let k=0;k<13;k++){
      const m=flecks[k],a=(m.phase+t*.35+1)%1;
      c.save();c.translate(w*m.u,h*m.v);c.scale(1,.67);
      c.globalAlpha=Math.sin(a*pi)*.2;
      ring(c,0,0,a*65+7,'#7cf5ff',1.75,m.phase,m.phase+2.4);
      ring(c,0,0,a*65+1,'#7cf5ff',.91,m.phase-.1,m.phase+1.8);
      c.restore();
    }
    c.globalAlpha=1;
  }
  class Effects{
    constructor(){this.items=[]}
    add(kind,data,time){
      this.items.push({...data,kind,time,life:kind==='dip'?.4:kind==='miss'?.62:1.03});
    }
    draw(c,p){
      this.items=this.items.filter(e=>p.time-e.time<e.life);
      for(const e of this.items){
        const f=(p.time-e.time)/e.life, fade=1-f;
        c.save();c.translate(e.x,e.y);c.globalAlpha=fade;
        ring(c,0,0,49+f*48,'#e1fcffcf',2.8*fade);
        ring(c,0,0,61+f*52,'#a3f6ffbf',1.57*fade);
        if(e.kind==='dip'){c.restore();continue}
        if(!reduced){
          for(let i=0;i<24;i++){
            const a=tau/24*i+.16,dist=(i%3+2)*17+f*(70+i%4*8);
            const x=Math.sin(a)*dist,y=Math.cos(a)*dist-95*f+140*f*f;
            c.globalAlpha=Math.max(0,1-f*1.65);
            if(i%4===0 && e.kind==='catch')shine(c,x,y,5,'#ffe778');
            else if(e.kind==='tear'&&i%2===0)ellipse(c,x,y,4,9,'#fff4c6',i+f*8);
            else ellipse(c,x,y,2.5,5,'#c0f6ff',-a);
          }
          if(e.fish)for(const g of e.fish){
            c.save();c.translate((g.x-e.x)*(1-f),(g.y-e.y)*(1-f)-Math.sin(f*pi)*96);
            c.scale((1-f)*g.size,(1-f)*g.size);c.rotate(g.heading+f*3);
            c.drawImage(sprite(g.id,g.swim+f*6),-67,-43,110,86);c.restore();
          }
        }
        c.restore();
        const phrase=e.kind==='catch'?'+'+e.gain:e.kind==='tear'?'破網了！':'撈空了';
        c.save();
        const tx=clamp(e.x,88,p.width-88),ty=clamp(e.y-42-(reduced?0:65*f),50,p.height-35);
        c.translate(tx,ty);c.globalAlpha=Math.min(1,fade*3);
        c.textAlign='center';c.lineJoin='round';c.fillStyle=e.kind==='catch'?'#fff381':'#ffebe0';c.strokeStyle='#081d40';c.lineWidth=5;
        c.font=e.kind==='catch'?'32px Digits,sans-serif':'700 21px Taiwan,sans-serif';
        c.strokeText(phrase,0,0);c.fillText(phrase,0,0);
        if(e.bonus){
          c.font='bold 17px Taiwan,sans-serif';const multi='一網 '+e.fish.length+' 隻';
          c.fillStyle='#fff';c.strokeText(multi,0,24);c.fillText(multi,0,24);
        }
        c.restore();
      }
    }
  }
  function scene(c,p,fx,canAim){
    c.clearRect(0,0,p.width,p.height);
    water(c,p.width,p.height,reduced?0:p.time);
    const show=canAim&&p.active&&!p.waiting;
    if(show&&p.holding)net(c,p,true);
    const marked=show?p.hits():[];
    for(const f of p.fish)swimmer(c,f,p.time,marked.includes(f));
    if(show){
      if(!p.holding)net(c,p,true);
      net(c,p,false);
    }
    fx.draw(c,p);
  }
  return {sky,scene,resize,icon,Effects,reduced,sprite};
})();
