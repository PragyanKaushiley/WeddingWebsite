(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = document.querySelector('.motion-toggle');
  const stage = document.querySelector('.portrait-stage');
  const canvas = document.querySelector('#couple-canvas');
  const controls = [...document.querySelectorAll('.scene-controls button')];
  const status = document.querySelector('[data-scene-status]');
  const replay = document.querySelector('.replay');
  const garden = document.querySelector('.painting-window');
  const flowers = document.querySelector('.action-petals');
  const roses = garden.querySelector('.pavilion-petals');
  const hero = document.querySelector('.hero');
  let paused = reduced.matches, draw, current, queued, raf, last, visible = false;
  const duration = {walk: 3020, bless: 3350, flowers: 4150};
  const messages = {
    bless:'With folded hands, we thank you for your blessings.',
    flowers:'A shower of roses for us both. Thank you!'
  };

  function petals(container, count, cycle=false) {
    container.replaceChildren();
    for (let i=0;i<count;i++) {
      const petal=document.createElement('i');
      petal.className='petal';
      const x=(i+Math.random())/count;
      const edge=x<.5 ? x*.56 : 1-(1-x)*.56;
      const vars={
        left: (cycle ? edge : x)*100+'%',
        delay: (cycle ? -Math.random()*14 : Math.random()*1.45)+'s',
        duration: (cycle ? 9+Math.random()*6 : 2.2+Math.random()*.55)+'s',
        breeze: (10+Math.random()*34)*(i%2 ? -1 : 1)+'px',
        spin: (Math.random()*350+180)+'deg'
      };
      for (const [key,value] of Object.entries(vars)) petal.style.setProperty('--'+key,value);
      container.append(petal);
    }
  }
  function lightGarden() {
    garden.classList.toggle('pavilion-bloom',visible && !paused);
    if (visible && !paused) petals(roses,19);
    else roses.replaceChildren();
  }
  const glow=document.querySelector('.fireflies');
  for (let i=0;i<16;i++) {
    const light=document.createElement('i');
    light.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;animation-delay:-'+Math.random()*9+'s';
    glow.append(light);
  }
  petals(document.querySelector('.petal-field'),16,true);

  // One clock for all joints. Breathing continues through gestures without
  // resetting phase. Stop scheduling frames off screen or in a background tab.
  let inView=true, elapsed=0, tickTime, opening=false;
  function requestFrame(){
    if(!raf && draw && !opening && !paused && inView && !document.hidden)
      raf=requestAnimationFrame(animate);
  }
  function finish() {
    current=null;
    queued=null;
    flowers.replaceChildren();
    stage.dataset.action='rest';
    controls.forEach(btn=>btn.setAttribute('aria-pressed','false'));
  }
  function animate(now) {
    raf=0;
    if(!inView||paused||document.hidden||opening){tickTime=undefined;return}
    // Bound a dropped frame to avoid jumping across a foot contact.
    const dt=tickTime==null?0:Math.min(42,now-tickTime);
    tickTime=now;elapsed+=dt;
    if(!current)draw('rest',1,elapsed/1000);
    else {
      current.time+=dt;
      const {action,time}=current;
      const t=Math.min(1,time/duration[action]);
      draw(action,t,elapsed/1000);
      if(t===1) {
        const next=queued;
        finish();
        if(next) play(next);
      }
    }
    requestFrame();
  }
  function play(action) {
    if (!draw) return;
    if (current) {
      if (current.action!==action) queued=action;
      return;
    }
    if (action!=='walk') {
      last=action;
      replay.hidden=false;
      status.textContent=messages[action];
    }
    stage.dataset.action=action;
    controls.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.action===action)));
    if (paused) { replay.hidden=true; draw(action,.5); return; }
    if (action==='flowers') petals(flowers,48);
    current={action,time:0};
    requestFrame();
  }
  function request(action) {
    const box=stage.getBoundingClientRect();
    if (box.top+box.height*.19<0 || box.bottom>innerHeight) {
      stage.scrollIntoView({block:'center',behavior:paused?'instant':'smooth'});
    }
    if(paused && stage.dataset.action===action) {finish();draw('rest',1)}
    else play(action);
  }
  controls.forEach(btn=>{
    btn.disabled=true;
    btn.onclick=()=>request(btn.dataset.action);
  });
  replay.onclick=()=>request(last);

  const sections=[...document.querySelectorAll('.painted-section')];
  const bar=document.querySelector('.reading-progress');
  let scrollJob;
  for(const section of sections) {
    const layer=document.createElement('div');
    layer.className='section-atmosphere';
    layer.setAttribute('aria-hidden','true');
    section.prepend(layer);
  }
  const clamp=t=>Math.max(0,Math.min(1,t));
  function update() {
    scrollJob=0;
    const h=innerHeight;
    const range=root.scrollHeight-h;
    const positions=sections.map(section=>section.getBoundingClientRect());
    bar.style.transform='scaleX('+clamp(scrollY/Math.max(1,range))+')';
    if(paused) return;
    positions.forEach(({top,bottom,height},i)=>{
      if(bottom<0 || top>h) return;
      const section=sections[i];
      const progress=clamp((h-top)/(h+height));
      section.style.setProperty('--section-progress',progress.toFixed(4));
      if(!i) return;
      const entry=clamp(1-top/h);
      const sweep=entry*entry*(3-2*entry);
      section.style.setProperty('--brush-offset',(i%2?1:-1)*(45-85*sweep)+'%');
      section.style.setProperty('--brush-strength',Math.pow(Math.sin(Math.PI*sweep),2).toFixed(3));
    });
  }
  function schedule() {
    if(!scrollJob) scrollJob=requestAnimationFrame(update);
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  if(window.ResizeObserver) new ResizeObserver(schedule).observe(document.body);
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries) {
      const el=entry.target;
      if (el===garden) {
        visible=entry.isIntersecting;
        lightGarden();
      } else if (el.matches('.reveal')) {
        if(entry.isIntersecting) {
          el.classList.add('visible');
          observer.unobserve(el);
        }
      } else {
        el.classList.toggle('offstage',!entry.isIntersecting);
        if(el===hero){
          inView=entry.isIntersecting;
          if(inView)requestFrame();
          else tickTime=undefined;
        }
      }
    }
  });
  [...sections,...document.querySelectorAll('.reveal'),garden].forEach(el=>observer.observe(el));

  function setMotion(off) {
    paused=off;
    root.classList.toggle('still',off);
    motion.setAttribute('aria-pressed',String(off));
    motion.setAttribute('aria-label',off?'Resume motion':'Pause motion');
    motion.title=motion.getAttribute('aria-label');
    if(off)document.querySelector('#drapes:not([hidden])')?.click();
    finish();
    tickTime=undefined;
    draw?.('rest',1);
    requestFrame();
    replay.hidden=off || !last;
    lightGarden();
    schedule();
  }
  motion.onclick=()=>setMotion(!paused);
  reduced.addEventListener('change',event=>setMotion(event.matches));
  document.addEventListener('visibilitychange',()=>{
    tickTime=undefined;
    if(!document.hidden)requestFrame();
  });
  root.classList.add('js');
  setMotion(paused);
  const image=document.querySelector('.standing-portrait');
  function ready() {
    if(!image.naturalWidth || draw) return;
    draw=createPortrait(canvas,image);
    const enter=!paused && !document.hidden && hero.getBoundingClientRect().bottom>0;
    draw('walk',enter ? 0 : 1);
    stage.classList.add('ready');
    controls.forEach(btn=>btn.disabled=false);
    if(!enter){document.getElementById('drapes').hidden=true;requestFrame();return}
    opening=true;
    const reveal=()=>{
      if(!opening)return;
      opening=false;
      if(!paused && !document.hidden && scrollY<innerHeight*.7)play('walk');
      else {draw('rest',1);requestFrame()}
    };
    try{openDrapes(reveal)}
    catch(e){document.getElementById('drapes').hidden=true;reveal()}
  }
  image.addEventListener('error',()=>document.getElementById('drapes').hidden=true);
  image.addEventListener('load',ready,{once:true});
  if(image.complete) ready();
})();
