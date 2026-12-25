// TideLight breakable glass and the charts under it, written 2026-12-26. GPL-3.0-only. See NOTICE.
// One click cracks a pane, a second click breaks it. The pieces are copies of the old chart; React swaps the real one underneath.
const glassHealMs=4800, glassFallMs=1050;
function clipGlass(poly,w,hgt) {
  for(const [axis,limit,sign] of [[0,0,1],[0,w,-1],[1,0,1],[1,hgt,-1]]) {
    const out=[];
    for(let i=0;i<poly.length;i++) {
      const a=poly[i],b=poly[(i+1)%poly.length],inA=(a[axis]-limit)*sign>=0,inB=(b[axis]-limit)*sign>=0;
      if(inA) out.push(a);
      if(inA!==inB) {
        const t=(limit-a[axis])/(b[axis]-a[axis]);
        out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
      }
    }
    poly=out;
  }
  return poly;
}
// Spokes and rings around the hit. The cracks and the falling pieces share these edges.
function glassWeb(w,hgt,x,y) {
  const small=w<200, count=small?7:9, rings=small?[0,.3,1]:[0,.12,.34,1], random=Math.random;
  const far=Math.hypot(Math.max(x,w-x),Math.max(y,hgt-y))*1.5;
  const points=Array.from({length:count},(_,i)=>{
    const angle=(i+(random()-.5)*.6)/count*2*Math.PI;
    return rings.map((ring,j)=>{
      const inner=j && j<rings.length-1, d=ring*far*(inner?.7+random()*.6:1), a=angle+(j>1?(random()-.5)*.16:0);
      return [x+Math.cos(a)*d,y+Math.sin(a)*d];
    });
  });
  const pieces=[],lines=[];
  points.forEach((spoke,i)=>{
    const next=points[(i+1)%count];
    lines.push([spoke,1.1]);
    for(let j=0;j<rings.length-1;j++) {
      const piece=clipGlass(j?[spoke[j],spoke[j+1],next[j+1],next[j]]:[spoke[0],spoke[1],next[1]],w,hgt);
      if(piece.length>2) pieces.push(piece);
      if(j && random()<.75) lines.push([[spoke[j],next[j]],.7]);
    }
  });
  return {w,h:hgt,x,y,pieces,lines};
}
const glassPoints=points=>points.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ');
function GlassCracks({web}) {
  return h('svg',{className:'tide-cracks',viewBox:'0 0 '+web.w+' '+web.h,'aria-hidden':true},
    web.pieces.map((p,i)=>i%4===1 && h('polygon',{key:'p'+i,className:'tide-crack-shine',points:glassPoints(p)})),
    web.lines.map(([line,width],i)=>h(React.Fragment,{key:i},
      h('polyline',{className:'tide-crack-shade',points:glassPoints(line),pathLength:1,strokeWidth:width+1.4}),
      h('polyline',{className:'tide-crack-line',points:glassPoints(line),pathLength:1,strokeWidth:width}))),
    h('circle',{className:'tide-crack-shine',cx:web.x,cy:web.y,r:2.2}));
}
// The map has about 180 cells. Draw them as one small picture so that many pieces stay cheap.
function copyGlass(glass) {
  const copy=glass.cloneNode(true), heat=glass.querySelector('.ag-cs-home-heat');
  copy.querySelector('.tide-cracks')?.remove();
  if(heat) {
    const ns='http://www.w3.org/2000/svg', picture=document.createElementNS(ns,'svg'), levels=new Map();
    picture.setAttribute('width',heat.offsetWidth);picture.setAttribute('height',heat.offsetHeight);
    picture.style.display='block';
    for(const cell of heat.querySelectorAll('.ag-cs-home-heat-cell')) {
      let level=levels.get(cell.dataset.level);
      if(!level) levels.set(cell.dataset.level,level={fill:getComputedStyle(cell).backgroundColor,d:''});
      level.d+='M'+cell.offsetLeft+' '+cell.offsetTop+'h'+cell.offsetWidth+'v'+cell.offsetHeight+'h-'+cell.offsetWidth+'z';
    }
    for(const {fill,d} of levels.values()) {
      const path=document.createElementNS(ns,'path');
      path.setAttribute('d',d);path.style.fill=fill;picture.append(path);
    }
    copy.querySelector('.ag-cs-home-heat').replaceWith(picture);
  }
  copy.style.cssText='width:'+glass.offsetWidth+'px;height:'+glass.offsetHeight+'px;margin:0;';
  copy.classList.add('tide-glass-copy');
  return copy;
}
function dropGlass(glass,web) {
  const panel=glass.closest('.ag-cs-home-panel');
  if(!panel) return null;
  const from=panel.getBoundingClientRect(),at=glass.getBoundingClientRect();
  const left=at.left-from.left-panel.clientLeft,top=at.top-from.top-panel.clientTop+panel.scrollTop;
  const layer=document.createElement('div'),copy=copyGlass(glass);
  layer.className='tide-pieces';layer.inert=true;layer.setAttribute('aria-hidden','true');
  const moves=[];
  for(const piece of web.pieces) {
    const cx=piece.reduce((sum,p)=>sum+p[0],0)/piece.length,cy=piece.reduce((sum,p)=>sum+p[1],0)/piece.length;
    const el=document.createElement('div'),cut=document.createElement('div');
    el.className='tide-piece';cut.className='tide-piece-cut';
    el.style.cssText='left:'+left+'px;top:'+top+'px;width:'+at.width+'px;height:'+at.height+'px;transform-origin:'+cx+'px '+cy+'px';
    cut.style.clipPath='polygon('+piece.map(p=>p[0].toFixed(1)+'px '+p[1].toFixed(1)+'px').join(',')+')';
    cut.append(copy.cloneNode(true));el.append(cut);
    el.insertAdjacentHTML('beforeend','<svg class="tide-piece-edge"><polygon points="'+glassPoints(piece)+'"/></svg>');
    layer.append(el);
    const dx=cx-web.x,dy=cy-web.y,d=Math.hypot(dx,dy)+24,push=Math.min(150,2600/d),spin=()=>(Math.random()-.5)*2;
    const vx=dx/d*(40+push)+spin()*24,vy=dy/d*60-40-Math.random()*70,turn=[spin(),spin(),spin()*50];
    const frames=[];
    for(let i=0;i<=8;i++) {
      const t=i/8*glassFallMs/1000;
      frames.push({offset:i/8,opacity:i<5?1:Math.max(0,1-(i-4)/4),
        transform:'translate('+(vx*t).toFixed(1)+'px,'+(vy*t+520*t*t).toFixed(1)+'px) rotate3d('+turn[0].toFixed(2)+','+turn[1].toFixed(2)+',0,'+(110*t).toFixed(1)+'deg) rotate('+(turn[2]*t).toFixed(1)+'deg)'});
    }
    moves.push([el,frames,Math.min(130,d*.45)]);
  }
  panel.append(layer);
  for(const [el,frames,delay] of moves) el.animate(frames,{duration:glassFallMs,delay,fill:'both'});
  // A timer, not the animations, removes the pieces, so a paused window never keeps them.
  setTimeout(()=>layer.remove(),glassFallMs+200);
  return layer;
}
function startlePets(root) {
  const pets=root?.closest('[data-conversation-content]')?.querySelectorAll('[data-mascot-id],[data-mini-crab]')||[];
  [...pets].forEach((pet,i)=>{
    if(pet.matches('[data-dragging="1"],[data-prism-in-flight]')) return;
    const up=pet.dataset.miniCrab?9:14;
    // "translate" is separate from the "transform" the pets use to walk.
    pet.animate([{translate:'0 0',easing:'cubic-bezier(.2,.7,.4,1)'},{translate:'0 -'+up+'px',easing:'cubic-bezier(.6,0,.8,.3)'},{translate:'0 0',easing:'ease-out'},{translate:'0 -'+up*.25+'px',easing:'ease-in'},{translate:'0 0'}]
      .map((frame,n)=>({...frame,offset:[0,.36,.7,.85,1][n]})),{duration:460,delay:90+i*45});
  });
}
function useBreakGlass({enabled,lively,root,onBreak}) {
  const ref=React.useRef(null),state=React.useRef({}),[web,setWeb]=React.useState(null);
  React.useEffect(()=>()=>{clearTimeout(state.current.timer);state.current.layer?.remove();},[]);
  React.useEffect(()=>{if(!enabled || !lively) {clearTimeout(state.current.timer);state.current={};setWeb(null);}},[enabled,lively]);
  function shatter(web) {
    state.current={layer:dropGlass(ref.current,web)};
    setWeb(null);onBreak(ref.current.offsetHeight);startlePets(root);
  }
  function hit(event,now) {
    const glass=ref.current,live=state.current;
    if(!enabled || !glass || live.busy) return;
    if(!lively) {onBreak(glass.offsetHeight);return;}
    clearTimeout(live.timer);
    if(live.web && !now) {shatter(live.web);return;}
    const r=glass.getBoundingClientRect(),aimed=event.detail>0 && !now;
    const next=live.web||glassWeb(r.width,r.height,aimed?event.clientX-r.left:r.width*(.35+Math.random()*.3),aimed?event.clientY-r.top:r.height*(.4+Math.random()*.25));
    setWeb(next);
    state.current=now
      ? {web:next,busy:true,timer:setTimeout(()=>shatter(next),260)}
      : {web:next,timer:setTimeout(()=>{state.current={};setWeb(null);},glassHealMs)};
  }
  return {ref,hit,cracks:web && h(GlassCracks,{web})};
}
const glassControls='button,a,select,input,[role=button]';
function GlassPane({enabled,lively,root,flipped,onFlip,titles,children}) {
  const [height,setHeight]=React.useState(0);
  const glass=useBreakGlass({enabled,lively,root,onBreak:current=>{setHeight(current);onFlip();}});
  const side=flipped?1:0;
  return h('section',{className:'tide-glass tide-pane',ref:glass.ref,'data-on':enabled?'1':undefined,'aria-label':titles[side],style:height?{minHeight:height}:undefined,
    onClick:e=>{if(!e.target.closest(glassControls)) glass.hit(e);}},
    h('div',{className:'tide-pane-head'},h('h2',{'aria-live':'polite'},titles[side]),
      enabled && h('button',{type:'button',className:'tide-link','aria-label':'Break the glass to show: '+titles[1-side],title:'Show: '+titles[1-side],onClick:e=>glass.hit(e,true)},'Break')),
    h('div',{key:side,className:'tide-pane-body','data-rise':lively && height?'1':undefined},children[side]),glass.cracks);
}
function GlassStat({id,enabled,lively,root,flipped,onFlip,label,backLabel,value,summary,back}) {
  const glass=useBreakGlass({enabled,lively,root,onBreak:onFlip});
  const face=flipped && enabled
    ? h(React.Fragment,null,h('span',{className:'ag-cs-home-stat-label'},backLabel),back)
    : h(React.Fragment,null,h('span',{className:'ag-cs-home-stat-label'},label),h('span',{className:'ag-cs-home-stat-value'},h(HomeCount,{value,animate:lively})));
  if(!enabled) return h('div',{className:'ag-cs-home-stat','data-stat':id},face);
  return h('button',{type:'button',className:'ag-cs-home-stat tide-glass tide-stat','data-stat':id,ref:glass.ref,
    'aria-label':(flipped?backLabel+'. '+summary:label+': '+value)+'. Break the glass to show '+(flipped?label:backLabel),
    title:flipped?summary:'Click twice to break the glass',onClick:e=>glass.hit(e,e.detail===0)},face,glass.cracks);
}

const homeDayParts=[['Morning',5],['Afternoon',12],['Evening',17],['Night',22]];
const homeDayPart=hour=>hour<5||hour>=22?3:hour<12?0:hour<17?1:2;
const homeHour=hour=>(hour%12||12)+(hour<12?' am':' pm');
const homeWeekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const homeTally=(length,items,index)=>{const out=Array(length).fill(0);for(const item of items) out[index(item)]++;return out;};
const HomeNothing=()=>h('div',{className:'ag-cs-home-models-empty'},'No chat activity in this period');
function HomeBars({rows}) {
  const peak=Math.max(1,...rows.map(r=>r.value));
  return h('ul',{className:'tide-bars'},rows.map(r=>h('li',{key:r.id??r.label,title:(r.title||r.label)+' · '+homeChats(r.value)},
    h('span',{className:'tide-bar-name'},r.label),h('span',{className:'tide-bar-track'},r.value>0 && h('i',{style:{width:100*r.value/peak+'%'}})),h('b',null,r.value))));
}
function HomeClock({chats}) {
  if(!chats.length) return h(HomeNothing);
  const hours=homeTally(24,chats,c=>c.date.getHours()),peak=Math.max(...hours),top=hours.indexOf(peak);
  const parts=homeTally(4,chats,c=>homeDayPart(c.date.getHours()));
  const spot=(r,hour)=>{const a=hour/24*2*Math.PI;return (75+Math.sin(a)*r).toFixed(1)+' '+(75-Math.cos(a)*r).toFixed(1);};
  const wedge=(a,b,r0,r1)=>'M'+spot(r0,a)+'L'+spot(r1,a)+'A'+r1+' '+r1+' 0 0 1 '+spot(r1,b)+'L'+spot(r0,b)+'A'+r0+' '+r0+' 0 0 0 '+spot(r0,a)+'Z';
  return h('div',{className:'tide-clock'},
    h('svg',{viewBox:'0 0 150 150',role:'img','aria-label':'Chats by hour. Busiest hour: '+homeHour(top)+' with '+homeChats(peak)},
      h('circle',{className:'tide-clock-ring',cx:75,cy:75,r:58}),
      hours.map((n,i)=>h('g',{key:i,'data-top':i===top?'1':undefined},h('title',null,homeHour(i)+' to '+homeHour((i+1)%24)+' · '+homeChats(n)),
        h('path',{className:'tide-clock-hit',d:wedge(i,i+1,24,58)}),n>0 && h('path',{className:'tide-clock-hour',d:wedge(i+.09,i+.91,24,24+34*n/peak)}))),
      h('text',{className:'tide-clock-top',x:75,y:79},homeHour(top)),
      [['12 am',75,11],['6 am',149,79,'end'],['12 pm',75,146],['6 pm',1,79,'start']].map(([label,x,y,anchor])=>h('text',{key:label,x,y,textAnchor:anchor||'middle'},label))),
    h(HomeBars,{rows:homeDayParts.map(([label],i)=>({label,value:parts[i]}))}));
}
// The biggest projects keep the same shade whatever the date range.
function homeProjects(chats) {
  const totals=new Map();
  for(const c of chats) totals.set(c.cwd,(totals.get(c.cwd)||0)+1);
  const ranked=[...totals].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([cwd])=>cwd);
  const shown=ranked.length>4?ranked.slice(0,3):ranked;
  const names=shown.map(cwd=>homeFolder(cwd)||'No project');
  if(ranked.length>4) names.push('Other projects');
  return {names,index:c=>{const i=shown.indexOf(c.cwd);return i<0?3:i;}};
}
function HomeProjectBars({chats}) {
  if(!chats.length) return h(HomeNothing);
  const totals=new Map();
  for(const c of chats) totals.set(c.cwd,(totals.get(c.cwd)||0)+1);
  const rows=[...totals].map(([cwd,value])=>({id:cwd,label:homeFolder(cwd)||'No project',title:cwd||'No project',value})).sort((a,b)=>b.value-a.value||a.label.localeCompare(b.label));
  const rest=rows.splice(rows.length>6?5:6);
  if(rest.length) rows.push({id:'other',label:'Other projects',value:rest.reduce((sum,r)=>sum+r.value,0)});
  return h(HomeBars,{rows});
}
const HomeLegend=({names})=>h('ul',{className:'tide-legend'},names.map((name,i)=>h('li',{key:i,'data-shade':i},name)));
function HomeMix({chats,cells,days,projects}) {
  const size=days?1:7,shown=days?cells.slice(-days):cells,places=new Map(shown.map((c,i)=>[c.date,Math.floor(i/size)]));
  const columns=Array.from({length:Math.ceil(shown.length/size)},(_,i)=>({date:shown[i*size].date,parts:projects.names.map(()=>0),total:0}));
  for(const c of chats) {
    const column=columns[places.get(c.key)];
    if(column) {column.parts[projects.index(c)]++;column.total++;}
  }
  const peak=Math.max(...columns.map(c=>c.total));
  if(!peak) return h(HomeNothing);
  const step=Math.max(1,Math.ceil(peak/4)),top=Math.ceil(peak/step)*step,when=c=>(days?'':'Week of ')+homeDate(c.date);
  return h(React.Fragment,null,h(HomeLegend,{names:projects.names}),
    h('div',{className:'ag-cs-home-chart tide-mix',role:'group','aria-label':'Chats by project for each '+(days?'day':'week')+'. Busiest: '+homeChats(peak)},
      h('div',{className:'ag-cs-home-chart-plot'},
        Array.from({length:top/step+1},(_,i)=>h('span',{key:i,className:'ag-cs-home-chart-tick',style:{bottom:100*i*step/top+'%'}},i*step)),
        h('div',{className:'ag-cs-home-chart-bars'},columns.map(c=>h('span',{key:c.date,className:'ag-cs-home-chart-col',style:{height:100*c.total/top+'%'},
          title:when(c)+' · '+homeChats(c.total)+c.parts.map((n,i)=>n?'\n'+projects.names[i]+': '+n:'').join('')},
          c.parts.map((n,i)=>n>0 && h('i',{key:i,'data-shade':i,style:{flexGrow:n}})).reverse())))),
      h('div',{className:'ag-cs-home-chart-axis'},[0,Math.floor((columns.length-1)/2),columns.length-1].map((i,j)=>h('span',{key:j,className:'ag-cs-home-chart-label',style:{left:j*50+'%',transform:'translateX(-'+j*50+'%)'}},columns[i].date.slice(5))))));
}
function HomeFlow({chats,projects}) {
  if(!chats.length) return h(HomeNothing);
  const H=150,gap=6,least=18,grid=projects.names.map(()=>[0,0,0,0]);
  for(const c of chats) grid[projects.index(c)][homeDayPart(c.date.getHours())]++;
  const left=grid.map(row=>row.reduce((a,b)=>a+b,0)),right=homeDayParts.map((_,j)=>grid.reduce((sum,row)=>sum+row[j],0));
  const fits=(list,k)=>list.reduce((sum,n)=>sum+(n?Math.max(least,n*k)+gap:0),-gap)<=H;
  let k=H/chats.length;
  while(k>.001 && !(fits(left,k) && fits(right,k))) k*=.97;
  const place=list=>{let y=(H-list.reduce((sum,n)=>sum+(n?Math.max(least,n*k)+gap:0),-gap))/2;return list.map(n=>{const slot=n?Math.max(least,n*k):0,at={y:y+(slot-n*k)/2,mid:y+slot/2};if(n) y+=slot+gap;return at;});};
  const L=place(left),R=place(right),outL=L.map(p=>p.y),outR=R.map(p=>p.y),ribbons=[];
  grid.forEach((row,i)=>row.forEach((n,j)=>{
    if(!n) return;
    const a=outL[i],b=outR[j],t=n*k;outL[i]+=t;outR[j]+=t;
    ribbons.push(h('path',{key:i+'-'+j,'data-shade':i,d:'M0 '+a+'C50 '+a+' 50 '+b+' 100 '+b+'V'+(b+t)+'C50 '+(b+t)+' 50 '+(a+t)+' 0 '+(a+t)+'Z'},h('title',null,projects.names[i]+', '+homeDayParts[j][0].toLowerCase()+' · '+homeChats(n))));
  }));
  const names=(list,spots,label)=>h('ul',null,list.map((n,i)=>n>0 && h('li',{key:i,title:label(i)+' · '+homeChats(n),style:{top:100*spots[i].mid/H+'%'}},h('span',null,label(i)),h('b',null,n))));
  return h('div',{className:'tide-flow',role:'group','aria-label':'Which projects you use at which time of day'},names(left,L,i=>projects.names[i]),
    h('svg',{viewBox:'0 0 100 '+H,preserveAspectRatio:'none','aria-hidden':true},ribbons),names(right,R,j=>homeDayParts[j][0]));
}
function HomeMiniBars({bars}) {
  const peak=Math.max(1,...bars.map(b=>b.value));
  return h('span',{className:'tide-mini'},bars.map(b=>h('i',{key:b.label,title:b.label+' · '+homeChats(b.value),'data-on':b.on?'1':undefined,style:{height:b.value?Math.max(12,100*b.value/peak)+'%':'2px'}})));
}
function homeWeekdayStat(chats) {
  const counts=homeTally(7,chats,c=>c.date.getDay()),peak=Math.max(...counts),tops=homeWeekdays.filter((_,i)=>peak && counts[i]===peak);
  return {label:!tops.length?'Weekdays':tops.length<3?'Busiest: '+tops.join(', '):'Weekdays',summary:homeWeekdays.map((d,i)=>d+' '+counts[i]).join(', '),
    bars:homeWeekdays.map((label,i)=>({label,value:counts[i],on:peak && counts[i]===peak}))};
}
function homeFortnightStat(cells,streak) {
  const days=cells.slice(-14),end=days.length-(days[days.length-1].count?0:1);
  return {label:'Last 14 days',summary:homeChats(days.reduce((sum,c)=>sum+c.count,0))+' in 14 days',
    bars:days.map((c,i)=>({label:homeDate(c.date),value:c.count,on:i<end && i>=end-streak}))};
}
