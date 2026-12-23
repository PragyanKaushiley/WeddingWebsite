// @ts-nocheck: rendering engine ported verbatim from the original design; the React layer around it is typed.
// Two hand-drawn silk panels. The hanging edge is a chain of coupled
// masses. Its top travels on a rail, the free hem follows through inertia.
export function openDrapes(el, reveal) {
  if(el.hidden || scrollY>5){el.hidden=true;reveal();return}
  const canvas=el.querySelector('canvas'),seal=el.querySelector('.crest');
  const skip=el.querySelector('button');
  const width=innerWidth,height=innerHeight;
  const density=Math.min(2,devicePixelRatio,Math.sqrt(2450000/(width*height)));
  canvas.width=Math.round(width*density);canvas.height=Math.round(height*density);
  const clamp=t=>Math.min(1,Math.max(0,t));
  const ease=t=>{t=clamp(t);return t*t*t*(10+t*(6*t-15))};
  const fabric=document.createElement('canvas');
  const W=fabric.width=Math.ceil(canvas.width*.54),H=fabric.height=canvas.height;
  const g=fabric.getContext('2d');
  const scale=density*Math.min(1.35,Math.max(.75,width/1050));
  const border=Math.round(41*scale);
  // Jacquard field, alternating floral butis and a woven climbing vine.
  g.fillStyle='#a50d30';g.fillRect(0,0,W,H);
  function flower(x,y,r){
    g.save();g.translate(x,y);g.scale(r/14,r/14);
    for(let i=0;i<8;i++){
      g.rotate(Math.PI/4);
      g.beginPath();g.moveTo(0,-3);g.quadraticCurveTo(-6,-9,0,-14);g.quadraticCurveTo(6,-9,0,-3);g.fill();
    }
    g.beginPath();g.arc(0,0,2.1,0,2*Math.PI);g.fill();g.restore();
  }
  g.fillStyle='#ffc774';
  for(let j=0;j<H/(57*scale)+1;j++){
    for(let x=W-border-41*scale-(j%2)*45*scale;x>-10;x-=90*scale){
      const y=scale*(j*57+15);
      g.globalAlpha=.57;flower(x,y,6.8*scale);
      g.globalAlpha=.33;
      for(const sign of [-1,1]){
        g.beginPath();g.arc(x,y+sign*10*scale,1.2*scale,0,Math.PI*2);g.fill();
      }
    }
  }
  g.globalAlpha=1;
  const gold=g.createLinearGradient(W-border,0,W,0);
  ['#d6a04e','#fff0a9','#c18339','#ffe19a','#b8772f','#ffe6a5'].forEach((c,i)=>gold.addColorStop(i/5,c));
  g.fillStyle='#6f1022';g.fillRect(W-border,0,border,H);
  g.fillStyle=gold;g.strokeStyle=gold;
  for(const [offset,w] of [[0,2],[4,1],[7,1],[33,1],[36,3],[40,1],[45,1],[48,2]]){
    g.fillRect(W-(offset+w)*scale,0,w*scale,H);
  }
  g.save();g.translate(W-20*scale,0);g.scale(scale,scale);
  g.fillStyle='#ffe293';g.strokeStyle='#f3c071';g.lineWidth=1.15;
  for(let y=-40;y<H/scale+50;y+=42){
    flower(0,y,10);g.beginPath();g.moveTo(0,y+10);
    g.bezierCurveTo(13,y+15,-13,y+27,0,y+32);g.stroke();
    for(const sign of [-1,1]){
      g.save();g.translate(0,y+21);g.scale(sign,sign);
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(10,-5,10,6);g.quadraticCurveTo(6,5,0,0);g.fill();g.restore();
    }
  }
  g.restore();
  // Modulate both the zari and ground under the same light. Folds have
  // unequal periods and a narrow self-shadow on the returning side.
  const shade=g.createLinearGradient(0,0,W,0);
  const folds=Math.max(4,Math.round(W/(99*scale)));
  for(let k=0;k<=W;k++){
    const u=k/W,phase=u*folds*6.283+.7*Math.sin(11*u)+.39*Math.sin(16*u);
    const f=Math.cos(phase+.33*Math.sin(phase))+.22*Math.sin(2*phase+.8)+.09*Math.cos(3*phase);
    const v=Math.min(.78,Math.max(-.31,.24-.47*f+.05*Math.sin(35*u)));
    shade.addColorStop(u,v<0?'rgba(255,126,109,'+(-v)+')':'rgba(30,0,15,'+v+')');
  }
  g.fillStyle=shade;g.fillRect(0,0,W,H);
  const light=g.createLinearGradient(0,0,0,H);
  light.addColorStop(0,'#24000e68');light.addColorStop(.37,'#ffad7109');light.addColorStop(.75,'#49011b20');light.addColorStop(1,'#1f001269');
  g.fillStyle=light;g.fillRect(0,0,W,H);
  // The wave runs at a fixed 240 Hz, independent of monitor refresh.
  const N=16,dt=1/240;
  function chain(right){
    const frames=[], x=new Float64Array(N+1),v=new Float64Array(N+1);
    for(let i=0;i<=840;i++){
      const time=i*dt-.52-(right?.054:0);
      const rail=ease(time/(right?1.76:1.8));
      x[0]=rail;
      for(let j=1;j<=N;j++){
        const below=j<N?x[j+1]-x[j]:0;
        const tension=(x[j-1]-x[j])*(1.4-.4*j/N)+below*.83;
        v[j]+=dt*(3200*tension-10*v[j]+18*(rail-x[j]));
      }
      for(let j=1;j<=N;j++)x[j]+=dt*v[j];
      frames.push(x.slice());
    }
    return frames;
  }
  const panels=[chain(false),chain(true)];
  const strips=96,cols=28;
  // Warp the woven texture on a triangulated grid. The outer fabric
  // gathers into pleats before it clears the edges of the opening.
  const points=new Float32Array(2*(strips+1)*(cols+1)*4);
  function row(side,y,t){
    const f=Math.min(839,t*240),i=Math.floor(f),a=panels[side][i],b=panels[side][i+1];
    const q=y*N,j=Math.min(N-1,Math.floor(q)),u=q-j;
    const mix=(x,z,w)=>x+(z-x)*w;
    const d=mix(mix(a[j],a[j+1],u),mix(b[j],b[j+1],u),f-i);
    return d + .165*Math.pow(Math.sin(Math.PI*y),2)*Math.sin(Math.PI*clamp(d));
  }
  function grid(t){
    let k=0;
    for(let side=0;side<2;side++)for(let j=0;j<=strips;j++){
      const y=j/strips, d=row(side,y,t), w=Math.sin(Math.PI*clamp(d));
      for(let i=0;i<=cols;i++){
        const u=i/cols, wave=Math.sin(8*u+3*y-5*d+side);
        const x=1.08*u-.08+.004-d*(.52+.62*u)+w*.025*wave*u*(1-u);
        points[k++]=(side?-1:1)*(x-1);
        points[k++]=1-2*y-.039*w*Math.sin(6*u+3*y+side)*y*(1-y);
        points[k++]=u;points[k++]=y;
      }
    }
  }
  function device(){
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:false});
    if(!gl){
      const c=canvas.getContext('2d'),hw=canvas.width/2;
      return t=>{
        c.clearRect(0,0,canvas.width,H);
        for(let side=0;side<2;side++){
          c.save();if(side){c.translate(canvas.width,0);c.scale(-1,1)}
          for(let j=0;j<strips;j++){
            const y=Math.floor(j*H/strips),h=Math.ceil((j+1)*H/strips)-y;
            const d=row(side,j/strips,t);
            c.drawImage(fabric,0,y,W,h,hw*(-.076-.52*d),y,hw*(1.08-.62*d),h);
          }
          c.restore();
        }
      };
    }
    const program=gl.createProgram();
    function shader(type,src){
      const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);gl.deleteShader(sh);
    }
    shader(gl.VERTEX_SHADER,'attribute vec4 pt; varying vec2 uv; void main(){uv=pt.zw;gl_Position=vec4(pt.xy,0.,1.);}');
    shader(gl.FRAGMENT_SHADER,`precision highp float;
      varying vec2 uv; uniform sampler2D silk; uniform float motion;
      void main(){
        vec2 v=uv;
        v.x+=sin(uv.y*4.+uv.x*11.+motion*4.)*(.006+.014*motion)*sin(uv.x*3.14159);
        vec3 c=texture2D(silk,v).rgb;
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
        gl_FragColor=vec4(c+(grain-.5)*.04,1.);
      }`);
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Silk shader');
    gl.useProgram(program);const motion=gl.getUniformLocation(program,'motion');
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fabric);
    const indices=[];
    for(let s=0;s<2;s++)for(let j=0;j<strips;j++)for(let i=0;i<cols;i++){
      const n=(s*(strips+1)+j)*(cols+1)+i,m=n+cols+1;
      indices.push(n,n+1,m,m,n+1,m+1);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    const loc=gl.getAttribLocation(program,'pt');gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0);
    return t=>{
      grid(t);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(motion,ease((t-.48)/2.1));
      gl.bufferData(gl.ARRAY_BUFFER,points,gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    };
  }
  const paint=device();
  let previous,job,age=0,entered=false;
  function enter(){if(!entered){entered=true;reveal()}}
  function interrupt(e){
    if(e.type==='keydown'&&!['Escape','Tab','Enter',' '].includes(e.key))return;
    if(e.type==='scroll'&&scrollY<5)return;
    stop();
  }
  function stop(){
    el.hidden=true;cancelAnimationFrame(job);
    for(const name of ['keydown','scroll','visibilitychange'])document.removeEventListener(name,interrupt);
    canvas.width=canvas.height=1;
    canvas.style.display='none';
    el.onclick=null;enter();
  }
  function unveil(now){
    age+=Math.min(34,now-(previous??now));previous=now;
    const t=age/1000;
    if(el.hidden||t>=2.24){stop();return}
    if(t>=.48)paint(t);
    const fade=ease((t-.33)/.49);
    seal.style.opacity=1-fade;seal.style.transform='translate(-50%,-50%) scale('+(1-.16*fade)+')';
    skip.style.opacity=1-ease((t-1.2)/.45);
    if(t>=1.02)enter(); // they are already walking when the silk parts
    job=requestAnimationFrame(unveil);
  }
  el.onclick=stop;
  for(const name of ['keydown','scroll','visibilitychange'])document.addEventListener(name,interrupt);
  paint(0);
  el.classList.add('woven');
  // Present the closed cloth once before advancing the clock. This keeps
  // texture upload and the first composited frame out of the opening pull.
  job=requestAnimationFrame(()=>{job=requestAnimationFrame(unveil)});
}
