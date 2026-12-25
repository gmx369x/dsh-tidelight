// TideLight sidebar, written 2026-12-26. GPL-3.0-only. See NOTICE.
// Aurora light along the sidebar edge, a two-week activity strip, and project colours that match the home charts.
const sideGlowWidth=132;
function useChatRows(sessionList) {return React.useSyncExternalStore(sessionList.subscribe,sessionList.getSnapshot).byId;}
const sideRandom=Float32Array.from({length:4096},(_,i)=>{const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n);});
function sideNoise(x,y) {
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),at=(p,q)=>sideRandom[p+q*57&4095];
  const top=at(i,j)+(at(i+1,j)-at(i,j))*a,low=at(i,j+1)+(at(i+1,j+1)-at(i,j+1))*a;
  return top+(low-top)*b;
}
// Paints a small light map and lets the browser scale it up. That keeps the glow soft and very cheap.
function mountSideGlow(column,getState) {
  const layer=document.createElement('div'),canvas=document.createElement('canvas'),lamp=document.createElement('i');
  layer.className='tide-side-glow';layer.setAttribute('aria-hidden','true');layer.append(canvas,lamp);column.append(layer);
  const ctx=canvas.getContext('2d'),frameDue=createPrismFrameGate(),reach=24;
  let image,frame,timer,seconds=0,last,drawnAt=0,height=0,pool=0,target=0,poolY=0,busy=0,looked=-1e9,signature='';
  const locate=now=>{
    if(now-looked<110) return;
    looked=now;
    const row=column.querySelector('[data-row-key^="session:"][aria-selected="true"]'),box=row?.getBoundingClientRect(),frameBox=column.getBoundingClientRect();
    const port=row?.closest('[data-sidebar-scrollport]')?.getBoundingClientRect();
    height=frameBox.height;
    const y=box?box.top+box.height/2-frameBox.top:0;
    target=box && box.height && (!port || box.top+box.height/2>port.top && box.top+box.height/2<port.bottom)?1:0;
    if(target) {
      if(!pool) poolY=y;
      lamp.style.transform='translateY('+Math.round(y)+'px)';
      lamp.dataset.y=y;
    }
    lamp.dataset.on=target?'1':'0';
  };
  const paint=()=>{
    const rows=Math.max(8,Math.round(height/6)),{light,colours,ambient}=getState();
    if(!image || image.height!==rows) {canvas.width=reach;canvas.height=rows;image=ctx.createImageData(reach,rows);}
    const data=image.data,flow=seconds*.16,centre=poolY/6;
    for(let y=0;y<rows;y++) {
      const v=y/rows,near=Math.exp(-(((y-centre)/9)**2))*pool,wide=Math.exp(-(((y-centre)/26)**2))*pool;
      // Slow folds set how far the light reaches; fine rays give it the grain of a real curtain.
      const fold=sideNoise(v*4.2-flow,flow*.9+3),slowFold=sideNoise(v*1.7+flow*.4,9+flow*.3),ray=sideNoise(v*46+fold*7,flow*3.2);
      const surge=busy*(.5+.5*Math.sin(v*9+seconds*3.1))*.6;
      const length=.1+.34*fold*slowFold*2+.32*near+.12*wide+surge*.16,power=(.2+.62*fold*(.55+.45*ray)+.7*near+.24*wide+surge*.5)*(.35+.65*Math.min(1,Math.min(v,1-v)*7));
      // The same three colours as the opening: green low in the curtain, the theme colour, then violet.
      const drift=Math.max(0,Math.min(1,(.5*slowFold+.5*sideNoise(v*2.6-flow*.5,flow*.4+20)-.22)*1.8)),half=drift<.5?0:1,part=drift*2-half;
      const rgb=colours[half].map((c,i)=>c+(colours[half+1][i]-c)*part);
      for(let x=0;x<reach;x++) {
        const d=(reach-1-x)/reach,body=Math.exp(-d/length*1.5)*(1-d)**1.4,rim=Math.exp(-d*30)*.55;
        const strength=Math.min(1,power*(body+rim))*ambient*(light?.42:.62),k=(y*reach+x)*4,whiten=rim*.5+near*body*.2;
        data[k]=rgb[0]+(255-rgb[0])*(light?0:whiten);data[k+1]=rgb[1]+(255-rgb[1])*(light?0:whiten);data[k+2]=rgb[2]+(255-rgb[2])*(light?0:whiten);
        data[k+3]=255*strength;
      }
    }
    ctx.putImageData(image,0,0);
  };
  const tick=now=>{
    frame=requestAnimationFrame(tick);
    if(!frameDue(now) || now-drawnAt<30) return;
    drawnAt=now;
    const dt=last===undefined?0:Math.min(100,now-last)/1000,state=getState();last=now;
    locate(now);
    const settle=1-Math.exp(-dt*7);
    pool+=(target-pool)*settle;
    if(target) poolY+=(Number(lamp.dataset.y)-poolY)*settle;
    busy+=((state.busy?1:0)-busy)*(1-Math.exp(-dt*2.4));
    seconds+=dt*(1+busy*1.8);
    if(height) paint();
  };
  // With Motion off the light keeps still and only follows the selected chat.
  const rest=()=>{
    looked=-1e9;locate(performance.now());pool=target;poolY=Number(lamp.dataset.y)||0;
    const next=[height,pool,poolY,JSON.stringify(getState())].join();
    if(height && next!==signature) {signature=next;paint();}
  };
  if(getState().lively) frame=requestAnimationFrame(tick);
  else {rest();timer=setInterval(rest,500);}
  return ()=>{cancelAnimationFrame(frame);clearInterval(timer);layer.remove();};
}
function useProjectColours(rows,workspaces,enabled) {
  const projects=React.useMemo(()=>homeProjects(studioHomeData(rows,'',homeRanges[0],new Date(),new Set()).chats),[rows]);
  const text=React.useMemo(()=>{
    if(!enabled) return '';
    const groups=[[],[],[],[]],add=(kind,id,cwd)=>cwd && groups[projects.index({cwd})].push('[data-row-key='+JSON.stringify(kind+':'+id)+']'+(kind==='session'?'>span:first-child:empty':'>span:first-child'));
    for(const [id,row] of Object.entries(rows)) if(row && !row.blank) add('session',id,row.cwd);
    for(const item of workspaces) add('workspace',item.workspaceId,item.path);
    return groups.map((list,i)=>list.length?'[data-tide-side] :is('+list.join()+'){--tide-dot:var(--tide-s'+i+');color:var(--tide-dot)}':'').join('\n');
  },[rows,workspaces,enabled,projects]);
  React.useLayoutEffect(()=>{
    if(!text) return;
    const style=document.createElement('style');style.textContent=text;document.head.append(style);
    return ()=>style.remove();
  },[text]);
}
const noWorkspaces=[];
function SideTide({wide,sessionList,navigation}) {
  const rows=useChatRows(sessionList),options=usePrefs(),reduced=useReduced(),marker=React.useRef(null);
  const lively=options.motion && !reduced,today=homeLocalDay(new Date()),busy=Object.values(rows).some(row=>row?.running);
  const spaces=navigation.workspaces()||noWorkspaces;
  const data=React.useMemo(()=>studioHomeData(rows,'',homeRanges[0],new Date(),new Set()),[rows,today]);
  useProjectColours(rows,spaces,options.sideColors);
  const live=React.useRef({});
  live.current={busy,lively,ambient:options.ambient/100};
  React.useLayoutEffect(()=>{
    const column=marker.current?.closest('[data-slot="sidebar"]')?.parentElement;
    if(!column) return;
    column.dataset.tideSide='1';
    return ()=>{delete column.dataset.tideSide;};
  },[]);
  React.useEffect(()=>{
    const column=marker.current?.closest('[data-tide-side]');
    if(column && options.sideGlow && options.ambient>0)
      {
      let key,colours;
      return mountSideGlow(column,()=>{
        const next=document.documentElement.dataset.agCsTheme+prefs.accent;
        if(next!==key) {key=next;const look=tideLook();colours=[look.low,look.hue,look.high].map(c=>c.map(v=>255*v**(1/2.2)));}
        return {...live.current,colours,light:document.documentElement.dataset.agCsTheme==='light'};
      });
    }
  },[options.sideGlow,options.ambient>0,lively]);
  const days=data.cells.slice(-14),peak=Math.max(1,...days.map(d=>d.count)),total=days.reduce((sum,d)=>sum+d.count,0);
  const streak=data.streak+'-day streak',summary=homeChats(total)+' in the last 14 days, '+streak+'. Go to the home screen';
  return h(React.Fragment,null,h('span',{hidden:true,ref:marker}),
    options.sideStrip && h('button',{type:'button',className:'tide-strip','data-wide':wide?'1':'0','data-lively':lively?'1':undefined,'aria-label':summary,title:wide?undefined:summary,onClick:()=>navigation.home()},
      wide && h('span',{className:'tide-strip-head'},h('b',null,'Last 14 days'),h('span',null,data.streak?streak:homeChats(total))),
      h('span',{className:'tide-tubes'},(wide?days:days.slice(-3)).map((d,i,list)=>h('i',{key:d.date,title:wide?homeDate(d.date)+' · '+homeChats(d.count):undefined,'data-full':d.count?'1':undefined,'data-today':i===list.length-1?'1':undefined},
        h('em',{style:{height:d.count?18+82*d.count/peak+'%':'7%','--wait':i*-.37+'s'}}))))));
}
