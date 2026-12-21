// @ts-nocheck: rendering engine ported verbatim from the original design; the React layer around it is typed.
// Project the painted costume pieces onto articulated joints. World units are
// portrait pixels at the final mark. +Z is towards the guest, Y is down.
// The gestures are drawn by gestures.ts. The painted poses at the end of this
// file stand in for them where WebGL is not available.
// Heads that were redrawn are kept in more detail below the poses on the same
// sheet. couple-heads.json says where: x, y, width, height, then the sheet.
import detail from './couple-heads.json'

export function createPortrait(canvas, atlas, gestures) {
  let ctx = canvas.getContext('2d');
  const size = 459;
  // Eye-level lens. The terrace carries the change in depth.
  const focal = 1680, horizon = 136, ground = 449;
  const mix = (a,b,t) => a+(b-a)*t;
  const limit = n => Math.min(1,Math.max(0,n));
  const ease = n => { const t=limit(n); return t*t*t*(10+t*(6*t-15)); };
  const {sin,PI,hypot} = Math;
  const project = (x,y,z) => {
    const s = focal/(focal-z);
    return {x:229+(x-229)*s,y:horizon+(y-horizon)*s,s};
  };
  const paths = new Map();
  // One pose, with its detailed heads in place of the small ones.
  const heads = frame => detail.heads[frame]??[];
  function paintPose(to,frame) {
    to.drawImage(atlas,frame%4*size,Math.floor(frame/4)*size,size,size,0,0,size,size);
    for(const [x,y,w,h,u,v] of heads(frame)){
      to.clearRect(x,y,w,h);
      to.drawImage(atlas,u,v,w*detail.scale,h*detail.scale,x,y,w,h);
    }
  }
  // Paint each masked texture once in its own tightly cropped layer. The
  // browser composites its joint matrix and opacity on subsequent frames.
  // Detached and review canvases use the same matrices for direct drawing.
  const live=canvas.id==='couple-canvas' && window.ResizeObserver;
  const layers=new Map();
  let pixelScale=1,frameNumber=0,shadeIndex=0,depth=0,group='ground';
  // Shadows, the articulated rig and the photographed poses each live in
  // their own container, so the rig can dissolve as one flat picture.
  const groups={};
  if(live)for(const [name,z] of [['ground',0],['rig',1],['pose',2]]){
    const node=document.createElement('div');
    node.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:'+z;
    node.setAttribute('aria-hidden','true');
    canvas.before(node);groups[name]=node;
  }
  if(live){
    const resize=width=>{
      pixelScale=width/size;
      for(const layer of layers.values())if(layer.frame===frameNumber)place(layer);
    };
    resize(canvas.getBoundingClientRect().width);
    new ResizeObserver(([entry])=>resize(entry.contentRect.width)).observe(canvas);
  }
  function place(layer){
    const {matrix:m,node,x,y}=layer, k=pixelScale;
    node.style.transform='matrix('+[m.a*k,m.b*k,m.c*k,m.d*k,
      (m.a*x+m.c*y+m.e)*k,(m.b*x+m.d*y+m.f)*k].join(',')+') translateZ(0)';
  }
  function sprite(key,path,frame,alpha){
    let layer=layers.get(key);
    if(!layer){
      let x=0,y=0,X=0,Y=0;
      const node=document.createElement('canvas');
      if(path){
        // Bounds of the absolute path's endpoints and control polygon.
        x=y=size;
        for(const [,cmd,arg] of path.matchAll(/([MLHVQ])([0-9 ]+)/g)){
          arg.trim().split(/ +/).map(Number).forEach((v,j)=>{
            if(cmd==='H'||(cmd!=='V' && !(j%2))){x=Math.min(x,v);X=Math.max(X,v)}
            else {y=Math.min(y,v);Y=Math.max(Y,v)}
          });
        }
        x-=2;y-=2;X+=2;Y+=2;
      }else{x=-1;y=-1;X=Y=1}
      const detailed=path && heads(frame).some(([u,v,w,h])=>x<u+w&&X>u&&y<v+h&&Y>v);
      const ratio=path?detailed?detail.scale:2:64;
      node.width=Math.ceil((X-x)*ratio);node.height=Math.ceil((Y-y)*ratio);
      const paint=node.getContext('2d');
      paint.scale(ratio,ratio);paint.translate(-x,-y);
      if(path){
        paint.clip(paths.get(path));
        paintPose(paint,frame);
      }else{
        const shade=paint.createRadialGradient(0,0,0,0,0,1);
        shade.addColorStop(0,'#441a0c');shade.addColorStop(1,'#501d0b00');
        paint.fillStyle=shade;paint.fillRect(-1,-1,2,2);
      }
      node.style.cssText='position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform,opacity;width:'+node.width/ratio+'px;height:'+node.height/ratio+'px;z-index:'+depth;
      node.setAttribute('aria-hidden','true');
      groups[group].append(node);
      layer={node,x,y,z:depth};layers.set(key,layer);
    }
    if(layer.z!==depth){layer.node.style.zIndex=depth;layer.z=depth}
    layer.matrix=ctx.getTransform();layer.frame=frameNumber;
    layer.node.style.opacity=alpha;place(layer);
  }

  // All cuts are masks on the pose sheet.
  function piece(path, frame=0, alpha=1) {
    if (alpha<=0) return;
    if (!paths.has(path)) paths.set(path,new Path2D(path));
    if(live)return sprite(frame+path,path,frame,alpha);
    ctx.save();
    ctx.globalAlpha*=alpha;
    ctx.clip(paths.get(path));
    paintPose(ctx,frame);
    ctx.restore();
  }
  function at(x,y,u,v,s,draw,angle=0) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(s,s);
    ctx.translate(-u,-v);
    draw();
    ctx.restore();
  }
  // Align the long axis of a textured limb to two projected bone ends.
  function bone(path,frame,u,v,a,b,p,q,width,alpha=1) {
    const dx=q.x-p.x,dy=q.y-p.y;
    ctx.save();
    ctx.translate(p.x,p.y);
    ctx.rotate(Math.atan2(dy,dx));
    ctx.scale(hypot(dx,dy)/hypot(a-u,b-v),width);
    ctx.rotate(-Math.atan2(b-v,a-u));
    ctx.translate(-u,-v);
    piece(path,frame,alpha);
    ctx.restore();
  }
  function shadow(x,y,w,h,opacity) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(w,h);
    if(live){
      sprite('shadow'+shadeIndex++,null,0,opacity);
      ctx.restore();return;
    }
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba(68,26,12,'+opacity+')');
    g.addColorStop(1,'rgba(80,33,11,0)');
    ctx.fillStyle=g;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  // Cubic Hermite curves with zero velocity at a reversal and a continuous
  // tangent at passing poses. Times are measured against the action duration.
  function curve(t,keys) {
    if (t<=keys[0]) return keys[1];
    const n=keys.length;
    if (t>=keys[n-2]) return keys[n-1];
    let i=0;
    while(t>keys[i+2]) i+=2;
    function slope(j) {
      if(j===0 || j===n-2) return 0;
      const a=(keys[j+1]-keys[j-1])/(keys[j]-keys[j-2]);
      const b=(keys[j+3]-keys[j+1])/(keys[j+2]-keys[j]);
      return a*b>0 ? 2*a*b/(a+b) : 0;
    }
    const span=keys[i+2]-keys[i], u=(t-keys[i])/span;
    return mix(keys[i+1],keys[i+3],u*u*(3-2*u))+
      span*u*(1-u)*((1-u)*slope(i)-u*slope(i+2));
  }

  // Retargeted from CMU Graphics Lab 07_01 and 07_02, mocap.cs.cmu.edu
  // (NSF EIA-0196217). See review/stride.py for the offline extraction.
  // Begin captured paths
  const hisPath=[
    [-148.0,0.087,-148.0,0.0,0.0,-147.96,0.037,0.026,-0.468,-0.227,-0.519,0.485,0.529,0.494],
    [-145.065,-0.279,-148.0,0.0,0.0,-147.471,0.412,0.201,-0.474,-0.284,-0.508,0.489,0.451,0.477],
    [-142.218,-0.713,-148.0,0.0,0.0,-145.917,1.594,0.58,-0.45,-0.343,-0.46,0.465,0.312,0.433],
    [-139.467,-1.159,-148.0,0.0,0.0,-143.531,3.043,0.874,-0.391,-0.394,-0.373,0.413,0.124,0.364],
    [-136.81,-1.563,-148.0,0.0,0.0,-140.45,3.922,0.933,-0.296,-0.426,-0.25,0.333,-0.09,0.276],
    [-134.235,-1.887,-148.0,0.0,0.0,-136.857,4.174,0.875,-0.17,-0.427,-0.099,0.229,-0.301,0.173],
    [-131.724,-2.117,-148.0,0.0,0.0,-132.914,3.881,0.762,-0.022,-0.385,0.067,0.104,-0.482,0.056],
    [-129.257,-2.249,-148.0,0.0,0.0,-128.578,3.141,0.613,0.136,-0.293,0.236,-0.038,-0.613,-0.074],
    [-126.809,-2.286,-148.0,0.0,0.0,-123.733,2.116,0.451,0.294,-0.152,0.395,-0.192,-0.683,-0.216],
    [-124.357,-2.234,-148.0,0.0,0.0,-118.561,1.034,0.265,0.441,0.031,0.537,-0.35,-0.693,-0.366],
    [-121.879,-2.104,-148.0,0.0,0.0,-113.317,0.26,0.052,0.572,0.241,0.657,-0.506,-0.648,-0.516],
    [-119.354,-1.91,-148.0,0.0,0.0,-108.257,0.02,-0.131,0.681,0.457,0.754,-0.65,-0.563,-0.658],
    [-116.771,-1.667,-148.0,0.0,0.0,-103.569,0.0,-0.169,0.764,0.655,0.829,-0.777,-0.455,-0.783],
    [-114.127,-1.388,-148.0,0.0,0.0,-100.128,0.001,-0.075,0.82,0.809,0.881,-0.879,-0.345,-0.883],
    [-111.431,-1.081,-148.0,0.0,0.0,-99.079,0.001,-0.011,0.847,0.9,0.905,-0.953,-0.254,-0.955],
    [-108.706,-0.742,-147.979,0.012,0.008,-99.001,0.0,-0.0,0.843,0.915,0.9,-0.995,-0.198,-0.995],
    [-105.981,-0.362,-147.531,0.207,0.094,-99.0,0.0,0.0,0.81,0.856,0.865,-1.001,-0.186,-1.001],
    [-103.285,0.068,-145.503,1.148,0.387,-99.0,0.0,0.0,0.75,0.735,0.802,-0.969,-0.218,-0.971],
    [-100.644,0.545,-142.066,2.945,0.765,-99.0,0.0,0.0,0.668,0.571,0.72,-0.897,-0.286,-0.901],
    [-98.069,1.045,-137.59,4.695,0.96,-99.0,0.0,0.0,0.572,0.391,0.622,-0.785,-0.374,-0.791],
    [-95.56,1.533,-131.743,5.861,0.996,-99.0,0.0,0.0,0.465,0.214,0.511,-0.637,-0.458,-0.645],
    [-93.108,1.975,-124.696,6.328,0.975,-99.0,0.0,0.0,0.351,0.056,0.388,-0.461,-0.516,-0.469],
    [-90.694,2.342,-116.764,6.072,0.898,-99.0,0.0,0.0,0.232,-0.073,0.25,-0.266,-0.527,-0.272],
    [-88.299,2.621,-108.117,5.16,0.769,-99.0,0.0,0.0,0.112,-0.172,0.1,-0.065,-0.477,-0.067],
    [-85.9,2.805,-98.884,3.765,0.599,-99.0,0.0,0.0,-0.009,-0.24,-0.061,0.133,-0.364,0.137],
    [-83.474,2.896,-89.16,2.178,0.396,-99.0,0.0,0.0,-0.131,-0.281,-0.227,0.316,-0.194,0.327],
    [-81.0,2.895,-79.054,0.809,0.172,-99.0,0.0,0.0,-0.255,-0.304,-0.392,0.477,0.018,0.496],
    [-78.459,2.803,-68.781,0.123,-0.027,-99.0,0.0,0.0,-0.381,-0.315,-0.548,0.61,0.25,0.638],
    [-75.838,2.612,-58.186,0.004,-0.098,-99.0,0.0,0.0,-0.508,-0.321,-0.69,0.714,0.477,0.748],
    [-73.136,2.311,-50.281,0.0,-0.047,-99.0,0.0,0.0,-0.63,-0.328,-0.81,0.787,0.676,0.824],
    [-70.36,1.894,-48.133,0.0,-0.006,-99.0,0.0,0.0,-0.742,-0.338,-0.901,0.831,0.825,0.865],
    [-67.53,1.364,-48.001,0.0,-0.0,-98.997,0.003,0.002,-0.835,-0.354,-0.96,0.847,0.908,0.873],
    [-64.674,0.74,-48.0,0.0,0.0,-98.868,0.093,0.039,-0.9,-0.375,-0.984,0.837,0.917,0.849],
    [-61.828,0.057,-48.0,0.0,0.0,-97.811,0.758,0.238,-0.928,-0.402,-0.971,0.803,0.852,0.8],
    [-59.022,-0.637,-48.0,0.0,0.0,-95.159,2.437,0.605,-0.912,-0.436,-0.918,0.748,0.722,0.727],
    [-56.282,-1.288,-48.0,0.0,0.0,-91.094,4.266,0.861,-0.851,-0.472,-0.824,0.671,0.542,0.636],
    [-53.618,-1.852,-48.0,0.0,0.0,-85.445,5.451,0.924,-0.743,-0.504,-0.689,0.573,0.334,0.529],
    [-51.029,-2.3,-48.0,0.0,0.0,-78.464,5.928,0.893,-0.595,-0.519,-0.515,0.458,0.119,0.407],
    [-48.503,-2.618,-48.0,0.0,0.0,-70.546,5.683,0.816,-0.417,-0.505,-0.315,0.327,-0.079,0.272],
    [-46.021,-2.805,-48.0,0.0,0.0,-61.898,4.815,0.703,-0.218,-0.45,-0.104,0.182,-0.246,0.125],
    [-43.559,-2.864,-48.0,0.0,0.0,-52.598,3.525,0.552,-0.013,-0.346,0.105,0.026,-0.369,-0.032],
    [-41.092,-2.806,-48.0,0.0,0.0,-42.661,2.079,0.362,0.188,-0.19,0.299,-0.137,-0.444,-0.193],
    [-38.592,-2.645,-48.0,0.0,0.0,-32.218,0.811,0.145,0.374,0.009,0.473,-0.303,-0.471,-0.352],
    [-36.038,-2.4,-48.0,0.0,0.0,-21.488,0.134,-0.047,0.539,0.238,0.623,-0.464,-0.454,-0.503],
    [-33.411,-2.091,-48.0,0.0,0.0,-10.249,0.005,-0.105,0.677,0.475,0.747,-0.613,-0.403,-0.638],
    [-30.703,-1.738,-48.0,0.0,0.0,-2.124,0.0,-0.045,0.784,0.694,0.842,-0.741,-0.335,-0.752],
    [-27.922,-1.357,-48.0,0.0,0.0,-0.107,0.0,-0.005,0.858,0.869,0.906,-0.843,-0.268,-0.842],
    [-25.089,-0.952,-48.0,0.0,0.0,-0.0,0.0,-0.0,0.897,0.978,0.935,-0.915,-0.22,-0.903],
    [-22.25,-0.519,-47.998,0.002,0.002,0.0,0.0,0.0,0.9,1.005,0.928,-0.951,-0.203,-0.932],
    [-19.466,-0.051,-47.864,0.062,0.05,0.0,0.0,0.0,0.866,0.946,0.887,-0.945,-0.224,-0.923],
    [-16.796,0.445,-46.78,0.531,0.307,0.0,0.0,0.0,0.798,0.81,0.815,-0.892,-0.277,-0.871],
    [-14.292,0.933,-44.402,1.711,0.734,0.0,0.0,0.0,0.698,0.618,0.715,-0.79,-0.35,-0.771],
    [-11.985,1.363,-41.493,2.87,0.963,0.0,0.0,0.0,0.575,0.401,0.591,-0.646,-0.419,-0.628],
    [-9.892,1.684,-38.025,3.424,0.983,0.0,0.0,0.0,0.437,0.191,0.449,-0.473,-0.462,-0.453],
    [-8.017,1.864,-34.086,3.439,0.924,0.0,0.0,0.0,0.295,0.015,0.293,-0.287,-0.458,-0.265],
    [-6.36,1.896,-29.8,3.012,0.81,0.0,0.0,0.0,0.158,-0.112,0.135,-0.108,-0.402,-0.082],
    [-4.917,1.797,-25.215,2.251,0.652,0.0,0.0,0.0,0.034,-0.189,-0.015,0.047,-0.299,0.076],
    [-3.685,1.599,-20.373,1.327,0.451,0.0,0.0,0.0,-0.071,-0.223,-0.141,0.165,-0.167,0.197],
    [-2.656,1.339,-15.354,0.498,0.218,0.0,0.0,0.0,-0.153,-0.226,-0.234,0.242,-0.03,0.274],
    [-1.823,1.056,-10.33,0.076,-0.004,0.0,0.0,0.0,-0.208,-0.208,-0.286,0.277,0.088,0.308],
    [-1.174,0.779,-5.33,0.002,-0.105,0.0,0.0,0.0,-0.235,-0.178,-0.298,0.276,0.171,0.304],
    [-0.695,0.529,-1.337,0.0,-0.057,0.0,0.0,0.0,-0.234,-0.145,-0.277,0.249,0.209,0.271],
    [-0.366,0.318,-0.089,0.0,-0.008,0.0,0.0,0.0,-0.21,-0.114,-0.233,0.206,0.206,0.22],
    [-0.164,0.156,-0.001,0.0,-0.0,0.0,0.0,0.0,-0.17,-0.085,-0.179,0.156,0.173,0.164],
    [-0.057,0.046,0.0,0.0,0.0,0.0,0.0,0.0,-0.123,-0.061,-0.124,0.107,0.125,0.11],
    [-0.013,-0.012,0.0,0.0,0.0,0.0,0.0,0.0,-0.078,-0.041,-0.076,0.066,0.076,0.066],
    [-0.001,-0.03,0.0,0.0,0.0,0.0,0.0,0.0,-0.042,-0.025,-0.04,0.035,0.038,0.033],
    [-0.0,-0.023,0.0,0.0,0.0,0.0,0.0,0.0,-0.018,-0.012,-0.016,0.015,0.014,0.014],
    [0.0,-0.01,0.0,0.0,0.0,0.0,0.0,0.0,-0.005,-0.004,-0.004,0.004,0.003,0.004],
    [0.0,-0.002,0.0,0.0,0.0,0.0,0.0,0.0,-0.001,-0.001,-0.0,0.0,0.0,0.0],
    [0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0]
  ];
  const herPath=[
    [-148.0,0.331,0.035,0.0],
    [-146.281,0.207,0.035,0.0],
    [-144.505,0.016,0.035,0.0],
    [-142.611,-0.239,0.013,0.002],
    [-140.55,-0.544,-0.068,0.026],
    [-138.313,-0.877,-0.024,0.11],
    [-135.93,-1.211,0.115,0.242],
    [-133.468,-1.521,0.194,0.358],
    [-131.001,-1.787,0.16,0.434],
    [-128.587,-1.996,0.002,0.46],
    [-126.238,-2.144,-0.275,0.435],
    [-123.936,-2.229,-0.639,0.365],
    [-121.658,-2.254,-1.042,0.266],
    [-119.378,-2.22,-1.426,0.158],
    [-117.069,-2.125,-1.722,0.064],
    [-114.71,-1.968,-1.859,0.012],
    [-112.285,-1.748,-1.838,0.001],
    [-109.789,-1.464,-1.733,0.0],
    [-107.23,-1.121,-1.574,0.0],
    [-104.628,-0.728,-1.364,0.0],
    [-102.013,-0.299,-1.115,0.002],
    [-99.417,0.146,-0.911,0.037],
    [-96.868,0.582,-0.973,0.187],
    [-94.382,0.983,-1.27,0.435],
    [-91.963,1.327,-1.403,0.62],
    [-89.604,1.603,-1.248,0.689],
    [-87.289,1.813,-0.847,0.655],
    [-85.0,1.967,-0.259,0.535],
    [-82.716,2.079,0.428,0.362],
    [-80.417,2.159,1.096,0.18],
    [-78.082,2.205,1.591,0.048],
    [-75.692,2.21,1.814,0.004],
    [-73.232,2.158,1.885,0.0],
    [-70.693,2.035,1.892,0.0],
    [-68.076,1.826,1.845,0.0],
    [-65.396,1.529,1.743,0.0],
    [-62.68,1.15,1.591,0.002],
    [-59.965,0.709,1.455,0.032],
    [-57.29,0.236,1.508,0.154],
    [-54.684,-0.232,1.723,0.355],
    [-52.167,-0.664,1.833,0.525],
    [-49.741,-1.038,1.755,0.625],
    [-47.397,-1.337,1.496,0.653],
    [-45.118,-1.556,1.074,0.61],
    [-42.88,-1.693,0.534,0.507],
    [-40.659,-1.751,-0.058,0.366],
    [-38.427,-1.735,-0.62,0.216],
    [-36.158,-1.651,-1.067,0.088],
    [-33.828,-1.51,-1.311,0.017],
    [-31.424,-1.324,-1.36,0.001],
    [-28.942,-1.108,-1.315,0.0],
    [-26.392,-0.877,-1.221,0.0],
    [-23.804,-0.636,-1.085,0.0],
    [-21.227,-0.384,-0.916,0.0],
    [-18.716,-0.117,-0.739,0.008],
    [-16.322,0.162,-0.658,0.062],
    [-14.081,0.437,-0.749,0.192],
    [-12.014,0.687,-0.812,0.316],
    [-10.127,0.887,-0.712,0.376],
    [-8.42,1.021,-0.49,0.379],
    [-6.887,1.081,-0.199,0.335],
    [-5.523,1.069,0.109,0.254],
    [-4.323,0.996,0.376,0.155],
    [-3.285,0.877,0.548,0.062],
    [-2.404,0.73,0.586,0.011],
    [-1.679,0.572,0.523,0.0],
    [-1.105,0.418,0.427,0.0],
    [-0.674,0.278,0.325,0.0],
    [-0.371,0.163,0.228,0.0],
    [-0.178,0.077,0.144,0.0],
    [-0.07,0.021,0.081,0.0],
    [-0.02,-0.006,0.038,0.0],
    [-0.003,-0.014,0.013,0.0],
    [-0.0,-0.011,0.003,0.0],
    [0.0,-0.004,-0.0,0.0],
    [0.0,-0.001,-0.0,0.0],
    [0.0,0.0,0.0,0.0]
  ];
  // End captured paths

  // Cubic B-spline interpolation keeps position, velocity and acceleration
  // continuous, including the transition between support and free swing.
  function sample(track,t) {
    const last=track.length-1;
    if (t>=1) return track[last];
    const q=t*last, i=Math.floor(q), u=q-i, v=1-u;
    const a=track[Math.max(i-1,0)], b=track[i];
    const c=track[i+1], d=track[Math.min(i+2,last)];
    const w0=v*v*v/6, w1=(4-6*u*u+3*u*u*u)/6;
    const w2=(4-6*v*v+3*v*v*v)/6, w3=u*u*u/6;
    return b.map((_,j)=>a[j]*w0+b[j]*w1+c[j]*w2+d[j]*w3);
  }

  // Integrate a smooth acceleration into the recorded walk. The capture
  // already decelerates into the final double support. Derivative at start = 0.
  function strideTime(t){
    const a=.105, u=Math.min(1,t/a);
    return (t<a?a*u*u*u*(1-.5*u):t-a*.5)/(1-a*.5);
  }
  function gait(t,bride) {
    const row=sample(bride?herPath:hisPath,t);
    const [z,hip]=row;
    const pose={x:bride?257:165,hip,z};
    const lag=sample(bride?herPath:hisPath,Math.max(0,t-.023*(1-ease((t-.8)/.2))));
    pose.ribs=.25*lag[1];
    if (bride) {
      pose.hem=row[2];
      pose.clearance=row[3];
    } else {
      pose.legs=[0,1].map(i=>{
        const k=2+i*3;
        return {x:i?174:144,z:row[k],lift:row[k+1],pitch:row[k+2]};
      });
      pose.arms=[row.slice(8,11),row.slice(11,14)];
    }
    return pose;
  }

  function leg(g,i) {
    const {x,z,lift,pitch}=g.legs[i];
    const hipX=(i?179:146)+g.hip;
    const hipY=286;
    const ankleY=431-lift;
    const hip=project(hipX,hipY,g.z);
    const foot=project(x,ankleY,z);
    // Two-link sagittal IK. Bend forward in depth, not out sideways.
    const dy=ankleY-hipY, dz=z-g.z;
    const d=hypot(dy,dz);
    // Keep a little knee flexion at extension. A hard clamp on the square
    // root gives the knee a sharp snap while the trailing heel rises.
    const extension=75*75-d*d/4;
    const soft=extension<120 ? 60*Math.exp((extension-120)/60)+60 : extension;
    const bend=Math.sqrt(soft);
    const knee=project((hipX+x)/2,hipY+dy/2-dz*bend/d,g.z+dz/2+dy*bend/d);
    const thigh=i?'M165 292H197L188 368H163L161 335Z':'M126 292H168L162 330L159 368H126Z';
    const calf=i?'M161 355H191L181 433H159Z':'M125 355H160L158 433H126Z';
    bone(thigh,2,i?179:146,286,i?174:144,361,hip,knee,hip.s);
    bone(calf,0,i?174:144,361,i?174:144,431,knee,foot,foot.s);
    // The toe trails the heel at push-off. Project pitch along the
    // direction of travel, without rotating the shoe from side to side.
    if (!pitch) {
      at(foot.x,foot.y,x,431,foot.s,()=>piece(i?'M159 429H182V454H159Z':'M123 429H158V454H123Z'));
      return;
    }
    const toe=project(x,ground-lift+pitch*3.2,z+pitch*5);
    bone(i?'M159 429H182V454H159Z':'M123 429H158V454H123Z',0,
      x,431,x,ground,foot,toe,foot.s);
  }
  function skirt(g,move) {
    const top=project(g.x+g.hip*.48,246,g.z);
    // The weighted hem lags the waist and stays near the ground.
    const hem=project(257+g.hem,450-g.clearance,g.z);
    bone('M224 243H286L296 258L321 300L360 456H182L185 422L196 354L207 305L216 270Z',2,
      257,246,257,450,top,hem,top.s);
    bone('M222 243H288L292 267L299 303L206 310Z',0,257,246,257,450,top,hem,top.s,1-ease(move/.15));
  }
  // The neck and the shoulders are part of the same unbroken paint as
  // the face. Only the sleeves, forearms and lower garments articulate.
  const groomPortrait='M137 90H196V152L215 166L199 206L197 285L196 294L172 297L141 294L135 282L135 200L117 160L137 151Z';
  const bridePortrait='M219 106H300V174L316 224L292 223L286 245H228L229 222L210 225L213 189L219 171Z';
  const leftSleeve='M115 161L128 167Q140 189 131 230L112 243L103 216Z';
  const rightSleeve='M201 163L212 165L215 187L209 222L209 237H198L199 196Z';
  const forearms=['M109 222L131 221L136 284L117 289Z','M201 224L209 220L214 252L214 287L198 284Z'];
  const armsUp=['M40 177L77 181L87 192L81 207L37 201Z','M370 199L411 201L458 182V207L410 219L382 218L375 215Z'];
  // Interpolate the projected length and angle of a rotating limb. The
  // projected length shortens as the joint turns towards the camera.
  function pivot(p,dx,dy,tx,ty,u,depth=0){
    const start=Math.atan2(dy,dx),end=Math.atan2(ty,tx);
    const turn=Math.atan2(Math.sin(end-start),Math.cos(end-start));
    const r=mix(hypot(dx,dy),hypot(tx,ty),u)-depth*sin(PI*u);
    return {x:p.x+r*Math.cos(start+turn*u),y:p.y+r*sin(start+turn*u)};
  }
  function groomArm(i,g,join,open) {
    const sign=i?1:-1;
    const sx=i?204:126,ex=i?205:120,wx=i?206:126;
    const [swing,rise,upper]=g.arms[i];
    if(i) open=0;
    // A forward arm bends at the elbow and the wrist traces an arc.
    const bend=Math.max(0,upper);
    const greeting=join>0;
    const amount=greeting?join:open;
    const upperPhase=(!greeting&&i)?0:g.lead;
    const shoulder={x:sx,y:175+g.shoulder};
    const elbow=pivot(shoulder,ex-sx,53,
      ex-sx+sign*(greeting?3:18),greeting?47:40,upperPhase);
    elbow.x+=sign*(upper*1.05+sin(PI*upperPhase)*2);
    elbow.y-=1.2*bend+.45*rise;
    const wrist=pivot(elbow,wx-ex,57,greeting?165+sign*9-ex-sign*3:60-ex-sign*18,
      greeting?-21:-27,amount,greeting?11:2);
    // The closing hands share a midline. Shorten the projected forearm
    // as it turns forward so the thumbs never pass through each other.
    if(greeting){
      const glide=sin(join*PI*.5);
      wrist.x=mix(wx,i?175:158,glide)+sign*(sin(PI*join)*4.8);
    }
    wrist.x-=sign*swing*2.8;
    wrist.y+=-3.75*rise-bend*bend+g.sleeve;
    const palmPhase=(!greeting&&i)?0:g.palm;
    bone(i?rightSleeve:leftSleeve,0,sx,175,ex,228,shoulder,elbow,1);
    // Keep the two painted palms registered at the cuff while the wrist turns.
    const palm=i?0:ease((open-.17)/.12);
    const palmAngle=curve(palmPhase,[0,-1.82,.22,-1.32,.58,-.42,.91,.02,1,.04]);
    if(palm) {
      bone(armsUp[0],7,75,195,41,186,elbow,wrist,1,palm);
      at(wrist.x,wrist.y,41,186,.83,()=>piece('M1 158H31L43 178L41 193L1 192Z',7,palm),palmAngle);
    }
    bone(forearms[i],0,ex,228,wx,285,elbow,wrist,1,1-palm);
    const turn=greeting?ease((palmPhase-.29)/.25):0;

    at(wrist.x,wrist.y,wx,285,1,()=>{
      piece(i?'M199 283L215 286L207 312H194Z':'M116 286L135 282L143 308L120 314Z',0,(1-turn)*(1-palm));
    },(greeting?sign*.6:2.25)*palmPhase+sign*swing*.046);
    if (turn) {
      at(wrist.x,wrist.y,i?175:158,201,1,()=>{
        piece(i?'M168 161Q177 169 179 200L174 207L167 199Z':'M167 161L167 199L159 206L155 198Q160 174 167 161Z',2,turn);
      },-sign*Math.atan2(Math.max(0,sign*(wrist.x-167)-(i?8:9)),40));
    }

  }
  function groom(g,join,open,settle) {
    const p=project(g.x+g.ribs,286+g.breath,g.z);
    at(p.x,p.y,165,286,p.s,()=>{
      piece(groomPortrait);
      piece('M133 242L140 250L141 294L122 289Z M193 243L198 243L205 289L191 294Z',2,ease(Math.max(join,open)/.44));
      depth=5;groomArm(0,g,join,open);
      depth=7;groomArm(1,g,join,open);
      depth=9;
      ctx.translate(0,settle);
      piece('M103 168L127 165L151 176L167 160L186 175L207 165L211 238L196 237L165 221L132 237H107Z',2,ease((join-.80)/.20));
    });
  }
  function bride(g,join,open,settle) {
    const p=project(g.x+g.ribs,247+g.breath,g.z);
    at(p.x,p.y,257,247,p.s,()=>{
      const move=Math.max(join,open);
      piece(bridePortrait);
      // Unobstructed embroidered fabric underneath the raised hands.
      if(move) at(257,240,317,240,1,()=>{
        piece('M289 221L348 220L350 241L356 264L308 260L281 267L286 242Z',7,ease(move/.2));
      });
      depth=12;
      const reach=ease(move/.16);
      ctx.save();ctx.translate(0,g.sleeve);
      piece('M211 220L229 220L229 242L258 269L288 241V220H307L304 244L272 291L249 300L211 248Z',0,1-reach);
      ctx.restore();
      if(move) {
        for (const i of [0,1]) {
          const sign=i?1:-1;
          const upper={x:257+sign*39,y:218+g.shoulder};
          const elbow=pivot(upper,0,23,i&&open?20:0,i&&open?1:23,g.lead);
          // Her hands start clasped. Unfold outwards, then turn the palm.
          const wrist=pivot(elbow,-sign*32,30,open&&i?40:-sign*32,
            join?-25:i?-7:24,move,join?6:0);
          if(join)wrist.x=257+sign*(7+4*sin(PI*join));
          wrist.y+=g.sleeve;
          bone(i?'M289 222H306L303 243L287 246Z':'M211 221H228L230 241L216 245Z',0,i?297:219,218,i?295:220,241,upper,elbow,1,reach);
          if(i && open) {
            bone(armsUp[1],7,382,210,419,207,elbow,{x:mix(elbow.x,wrist.x,.83),y:mix(elbow.y,wrist.y,.83)},1,reach);
            continue;
          }
          bone(i?'M288 234L304 241L299 249L270 276L259 265Z':'M211 241L225 234L253 264L243 274L217 254Z',0,i?295:220,241,i?265:249,271,elbow,wrist,1,reach);
          if(join) at(wrist.x,wrist.y,i?264:250,215,1,()=>{
            piece(i?'M257 185L269 215L264 222L257 216Z':'M257 184L257 216L248 221L247 215Z',2,reach);
          },-sign*Math.atan2(Math.max(0,sign*(wrist.x-257)-7),31));
          // The inner hand stays resting on her lehenga. Keep the heel
          // of the hand at the bangle and the fingers along the fabric.
          if(open) at(wrist.x,wrist.y,217,220,.82,()=>{
            piece('M185 218L201 217L194 211L220 214V227L197 228L185 223Z',7,reach);
          },PI+.78-.15*g.palm);
        }
      }
      depth=15;ctx.translate(0,settle);
      piece('M212 204L238 203L254 184L274 201L300 207L312 223L309 247L290 253L268 242L243 242L218 252L209 241Z',2,ease((join-.8)/.2));
    });
  }

  // Gestures use the painted poses themselves, so every elbow, wrist and
  // finger is exactly as it was painted. Each pose is cut into the groom and
  // the bride along the gap between them, and both people dissolve from
  // pose to pose with their bodies registered on top of each other.
  const poses={
    1:['M184 457L190 400L195 360L204 300L206 292L206 93L105 93L105 457Z',
      'M205 292L203 300L194 360L189 400L183 456L355 456L355 93L205 93Z'],
    2:['M185 457L188 420L198 340L206 300L207 292L207 95L104 95L104 457Z',
      'M206 292L205 300L197 340L187 420L184 456L351 456L351 95L206 95Z'],
    3:['M187 457L190 420L195 380L201 340L209 300L211 292L211 103L103 103L103 457Z',
      'M210 292L208 300L200 340L194 380L189 420L186 456L353 456L353 103L210 103Z'],
    7:['M206 457L206 231L182 229L182 208L215 208L219 191L241 189L241 93L0 93L0 457Z',
      'M459 93L240 93L240 188L218 190L214 207L181 207L181 230L205 232L205 456L459 456Z'],
  };
  // Horizontal position of each person in a pose, relative to the rest pose.
  const native=[{1:2,2:-2,3:-1,7:-17},{1:2,2:-1,3:0,7:60}];
  const RIG=-1;
  // [start, end, from, to] in action time. Between steps the last pose holds.
  const timeline={
    bless:[[.05,.13,RIG,1],[.13,.22,1,2],[.34,.44,2,3],[.62,.72,3,2],[.78,.86,2,1],[.86,.95,1,RIG]],
    flowers:[[.11,.23,RIG,7],[.68,.80,7,RIG]]
  };
  function step(steps,t){
    let hold=RIG;
    for(const [start,end,from,to] of steps){
      if(t<start)break;
      if(t<end)return {from,to,u:(t-start)/(end-start)};
      hold=to;
    }
    return {from:hold,to:hold,u:0};
  }
  function person(frame,who,x,y,alpha){
    if(frame===RIG||alpha<=0)return;
    ctx.save();
    ctx.translate(x-native[who][frame],y);
    piece(poses[frame][who],frame,alpha);
    ctx.restore();
  }

  // Continuously sampled in seconds. Rib cage and cuffs have different
  // phases. Keep the painted head and neck together, without a head pivot.
  function balance(g,isBride,seconds,reach){
    const live=seconds!==undefined;
    seconds??=0;
    const phase=isBride?1.83:0;
    const cycle=seconds*(isBride?1.55:1.29)+phase+.11*sin(.61*seconds+phase);
    const sway=(s)=>.72*sin(s*(isBride?.65:.56)+phase)+.23*sin(s*.93);
    g.breath=live?-.36*sin(cycle)-.06*sin(2*cycle):0;
    g.shoulder=(live?-.34*sin(cycle-.13):0)-.95*g.lead;
    g.sleeve=live?.32*sin(cycle-.42):0;
    const offset=(isBride?1:-1)*reach;
    g.hip+=(live?sway(seconds):0)-offset*1.45;
    g.ribs+=(live?.39*sway(seconds-.094):0)+offset*.59;
  }

  function drawRig(a,b){
    group='rig';
    depth=1;skirt(b,0);
    depth=2;leg(a,0);leg(a,1);
    depth=3;groom(a,0,0,0);
    depth=10;bride(b,0,0,0);
  }
  // Clear whatever was drawn last frame and not in this one.
  function sweep(){
    if(live)for(const layer of layers.values()){
      if(layer.frame===frameNumber-1)layer.node.style.opacity='0';
    }
  }

  let fluid=false,lastTime=1;
  return function render(action,t,seconds) {
    ctx.setTransform(1,0,0,1,0,0);
    if(live){frameNumber++;shadeIndex=depth=0}
    else {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.scale(canvas.width/size,canvas.height/size);
    }
    const walking=action==='walk';
    const phase=walking?strideTime(t):1;
    const a=gait(phase,false),b=gait(phase,true);
    // A single approach for both portraits. Keep their different step
    // timings below the waist and at the cuffs, without two competing zooms.
    a.z=b.z=(a.z+b.z)*.5;
    a.lead=b.lead=a.palm=b.palm=a.weight=b.weight=0;
    balance(a,false,seconds,0);
    balance(b,true,seconds,0);
    const steps=timeline[action];
    // Choose at the start of a gesture and keep to it until the end.
    if(!steps||t<lastTime||t===.5)fluid=!!(live&&steps&&gestures?.ready);
    else if(fluid&&!gestures.ready)fluid=false;
    lastTime=steps?t:1;
    if(fluid){
      const covered=gestures.draw(action,t,seconds??0,a,b);
      if(covered<1){
        drawRig(a,b);
        groups.rig.style.zIndex=1;groups.rig.style.opacity=1;
      }else groups.rig.style.opacity=0;
      const [his,hers,feet]=gestures.steps(action,t);
      group='ground';depth=0;
      shadow(a.x+his,ground,105,12,.3);shadow(b.x+hers,ground,105,12,.3);
      a.legs.forEach((l,i)=>shadow(l.x+feet[i].x,ground,21,5,.62-feet[i].lift*.042));
      sweep();
      return;
    }
    gestures?.hide();
    const {from,to,u}=steps?step(steps,t):{from:RIG,to:RIG,u:0};
    // The incoming picture is opaque before the outgoing one fades, so the
    // registered bodies never turn translucent in the middle of a change.
    const incoming=from===to?1:ease(u/.55), outgoing=from===to?1:1-ease((u-.35)/.55);
    // Both people step apart for the open arms, and back to the rest marks.
    const apart=action==='flowers'?ease((t-.11)/.16)*ease((.8-t)/.16):0;
    const slide=[native[0][7]*apart,native[1][7]*apart];
    group='ground';
    shadeIndex=0;
    for (const [i,g] of [[0,a],[1,b]]) {
      const foot=project(g.x,ground,g.z);
      shadow(foot.x+slide[i],foot.y,105*foot.s,12*foot.s,.3);
    }
    for(const l of a.legs) {
      const foot=project(l.x,ground,l.z);
      shadow(foot.x+slide[0],foot.y,21*foot.s,5*foot.s,.62-l.lift*.042);
    }
    const rig=from===RIG?outgoing:to===RIG?incoming:0;
    const photos=()=>{
      group='pose';
      for(const who of [0,1]){
        const g=who?b:a;
        // Outgoing pose first, the incoming pose over it.
        [[from,outgoing],[to,incoming]].forEach(([frame,alpha],k)=>{
          if(k||from!==to){depth=who*2+k+1;person(frame,who,slide[who]+g.ribs,g.breath,alpha)}
        });
      }
    };
    if(rig>=1)drawRig(a,b);
    else if(rig<=0)photos();
    else if(live){
      // The rig rises above the poses when it is the incoming picture.
      groups.rig.style.zIndex=to===RIG?3:1;
      drawRig(a,b);photos();
    }else{
      // Flatten the rig first, so its overlapping pieces fade as one.
      const main=ctx,flat=document.createElement('canvas');
      flat.width=canvas.width;flat.height=canvas.height;
      ctx=flat.getContext('2d');ctx.setTransform(main.getTransform());
      drawRig(a,b);ctx=main;
      const paste=()=>{ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=rig;ctx.drawImage(flat,0,0);ctx.restore()};
      if(to===RIG){photos();paste()}else{paste();photos()}
    }
    if(live)groups.rig.style.opacity=rig>=1?1:rig;
    sweep();
  };
}
