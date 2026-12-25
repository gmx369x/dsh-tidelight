// TideLight pet play timer, written 2026-12-26. GPL-3.0-only. See NOTICE.
function startPetPlay(perch) {
  let timer,moved=0,typed=-1e9;
  // The pets sleep when nobody is there. Moving the mouse or typing keeps them awake.
  const stir=()=>{
    const now=performance.now();
    if(now-moved<4000 || !prefs.petJumps || !prefs.motion) return;
    moved=now;perch.rig?.stayAwake();
  };
  // DSH's editor keeps its own input events to itself, so watch the keys before they reach it.
  const type=e=>{
    if(!e.target.closest?.('[data-composer-input]')) return;
    typed=performance.now();stir();
  };
  window.addEventListener('pointermove',stir,{passive:true});
  window.addEventListener('keydown',type,true);
  window.addEventListener('beforeinput',type,true);
  const next=wait=>{timer=setTimeout(()=>{
    // Leave the pets alone while someone is typing below them.
    if(prefs.petJumps && prefs.motion && !document.hidden && performance.now()-typed>2500) perch.rig?.jumpAbout();
    next(2400+Math.random()*3200);
  },wait);};
  next(1800);
  return ()=>{clearTimeout(timer);window.removeEventListener('pointermove',stir);
    window.removeEventListener('keydown',type,true);window.removeEventListener('beforeinput',type,true);};
}
