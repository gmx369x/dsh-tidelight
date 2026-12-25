// TideLight home additions, written 2026-12-25, updated 2026-12-26. GPL-3.0-only. See NOTICE.
// Quick-start cards, tips and chat links for the home screen. Cards only fill the message box. They never send.
const quickStartKey=storageNamespace+'/quick-starts-v1';
const quickStartLimit=9;
const quickStartDefaults=[
  {title:'Explain this project',prompt:'Explain this project in simple English. What does it do, and which files matter most?'},
  {title:'Fix an error',prompt:'Help me fix this error. Explain the cause in simple words first, then fix it.\n\nError:\n'},
  {title:'Build something',prompt:'Ask me up to three questions, suggest a simple plan, then help me build this:\n\n'},
  {title:'Research a topic',prompt:'Research this topic. Give me a clear summary with links to your sources:\n\n'},
  {title:'Improve my writing',prompt:'Rewrite this in clear, simple English. Keep my meaning:\n\n'},
  {title:'Plan a goal',prompt:'Break this goal into small steps and tell me what to do first:\n\n'}
];
const validQuickStart=c=>!!c && typeof c.title==='string' && typeof c.prompt==='string';
function readQuickStarts() {
  try {
    const saved=JSON.parse(localStorage.getItem(quickStartKey));
    if(Array.isArray(saved) && saved.every(validQuickStart)) return saved.slice(0,quickStartLimit);
  } catch {}
  return quickStartDefaults;
}
// The home screen sits outside the session scope. The toolbar hands its message box over through this map.
const homeComposers=new WeakMap();
function HomeComposerLink({root,useInput,inputActions}) {
  const draft=useInput(s=>s.draft), phase=useInput(s=>s.phase);
  React.useLayoutEffect(()=>{
    if(!root || !inputActions) return;
    const previous=homeComposers.get(root);
    const link={actions:inputActions,draft,phase,filled:previous?.actions===inputActions ? previous.filled : ''};
    homeComposers.set(root,link);
    return ()=>{if(homeComposers.get(root)===link && !root.isConnected) homeComposers.delete(root);};
  },[root,inputActions,draft,phase]);
  return null;
}
const homeFrame=()=>new Promise(done=>requestAnimationFrame(()=>done()));
function endHomeCaret(content) {
  const editor=content.querySelector('[data-composer-input][contenteditable=true]');
  if(!editor) return;
  editor.focus();
  getSelection().modify('move','forward','documentboundary');
}
async function fillHomeComposer(content,text) {
  const ready=()=>{const link=homeComposers.get(content);return link && ['plain','claimed'].includes(link.phase) ? link : null;};
  let link=ready();
  if(!link) return false;
  // An untouched card can be swapped for another. Text the user typed is always kept, and the card goes below it.
  if(!link.draft.trim() || link.draft.trim()===link.filled.trim()) {
    link.actions.setDraft(text);link.filled=text;
  } else {
    endHomeCaret(content);await homeFrame();
    link=ready();
    if(!link || !link.actions.insertText('\n\n'+text,link.actions.captureInsertion())) return false;
  }
  await homeFrame();
  endHomeCaret(content);
  return true;
}
const homeTips=[
  'Click a day in the activity map to see its chats.',
  'Click empty glass on the activity card twice. It breaks, and there is another chart underneath.',
  'Right-click inside a chat for copy, translate and side chat.',
  'Press Edit next to Quick start to write your own cards.',
  'Choose your pets on the pet stage, in Settings → General → TideLight.',
  'A quick-start card only fills the message box. Nothing is sent until you press Send.',
  'Want less movement? Pick the Focus or Battery saver preset in the settings.'
];
function homeGreeting(hour) {
  return hour>=5&&hour<12?'Good morning':hour>=12&&hour<17?'Good afternoon':hour>=17&&hour<22?'Good evening':'Hello, night owl';
}
function useHomeHour() {
  const [hour,setHour]=React.useState(()=>new Date().getHours());
  React.useEffect(()=>{const id=setInterval(()=>setHour(new Date().getHours()),60000);return ()=>clearInterval(id);},[]);
  return hour;
}
function HomeCount({value,animate}) {
  const [shown,setShown]=React.useState(value), last=React.useRef(animate?0:value);
  React.useEffect(()=>{
    const from=last.current;
    if(!animate || from===value) {last.current=value;setShown(value);return;}
    let frame,start;
    const step=now=>{
      start??=now;
      const t=Math.min(1,(now-start)/480), current=Math.round(from+(value-from)*(1-(1-t)**3));
      last.current=current;setShown(current);
      if(t<1) frame=requestAnimationFrame(step);
    };
    frame=requestAnimationFrame(step);
    // Slow or paused frames must never leave a wrong number on screen.
    const settle=setTimeout(()=>{cancelAnimationFrame(frame);last.current=value;setShown(value);},600);
    return ()=>{cancelAnimationFrame(frame);clearTimeout(settle);};
  },[value,animate]);
  return h(React.Fragment,null,shown.toLocaleString('en'));
}
function homeWhen(date,now) {
  const minutes=Math.floor((now-date)/60000);
  if(minutes<1) return 'just now';
  if(minutes<60) return minutes+' min ago';
  const days=Math.round((homeDayOffset(now,0)-homeDayOffset(date,0))/86400000);
  if(days<=0) return Math.floor(minutes/60)+' h ago';
  return days===1?'yesterday':days<7?days+' days ago':date.toLocaleDateString('en',{day:'numeric',month:'short'});
}
function HomeChatList({chats,openChat,empty,label}) {
  const now=new Date();
  if(!chats.length) return h('p',{className:'tide-empty'},empty);
  return h('ul',{className:'tide-chats','aria-label':label},chats.map(chat=>h('li',{key:chat.id},
    h('button',{type:'button',className:'tide-chat',disabled:chat.archived||!openChat,title:chat.archived?'This chat is archived':chat.title,onClick:()=>openChat(chat.id)},
      h('span',{className:'tide-chat-title'},chat.title),
      h('span',{className:'tide-chat-meta'},[chat.archived?'archived':'',chat.folder,homeWhen(chat.date,now)].filter(Boolean).join(' · '))))));
}
function tiltHomeCard(event) {
  const card=event.target.closest('.tide-card');
  if(!card || event.pointerType==='touch') return;
  const r=card.getBoundingClientRect(), x=(event.clientX-r.left)/r.width, y=(event.clientY-r.top)/r.height;
  card.style.setProperty('--tx',(100*x).toFixed(1)+'%');card.style.setProperty('--ty',(100*y).toFixed(1)+'%');
  card.style.setProperty('--rx',((.5-y)*9).toFixed(2)+'deg');card.style.setProperty('--ry',((x-.5)*9).toFixed(2)+'deg');
}
function restHomeCard(event) {
  const card=event.target.closest('.tide-card');
  if(card && !card.contains(event.relatedTarget)) for(const key of ['--rx','--ry']) card.style.removeProperty(key);
}
function QuickStarts({root,tilt}) {
  const [cards,setCards]=React.useState(readQuickStarts),[editing,setEditing]=React.useState(false),[message,setMessage]=React.useState('');
  const save=next=>{
    setCards(next);
    try {localStorage.setItem(quickStartKey,JSON.stringify(next));setMessage('');}
    catch {setMessage('Storage is full. This change is kept only in this window.');}
  };
  const change=(i,patch)=>save(cards.map((card,n)=>n===i?{...card,...patch}:card));
  const use=async card=>{
    const content=root.closest('[data-conversation-content]');
    setMessage(await fillHomeComposer(content,card.prompt)?'':'The message box is not ready. Choose a project folder first, then try again.');
  };
  const visible=cards.filter(card=>card.title.trim() && card.prompt.trim());
  return h('section',{className:'tide-quick','aria-label':'Quick start','data-tilt':tilt?'1':undefined},
    h('div',{className:'tide-quick-head'},h('h2',null,'Quick start'),
      editing && h('button',{type:'button',className:'tide-link',onClick:()=>{
        localStorage.removeItem(quickStartKey);setCards(quickStartDefaults);setMessage('Default cards restored.');
      }},'Restore defaults'),
      h('button',{type:'button',className:'tide-link','aria-pressed':editing,onClick:()=>{setEditing(!editing);setMessage('');}},editing?'Done':'Edit')),
    editing ? h('div',{className:'tide-edit'},
      cards.map((card,i)=>h('div',{className:'tide-edit-row',key:i},
        h('input',{value:card.title,maxLength:40,placeholder:'Card name','aria-label':'Name of card '+(i+1),onChange:e=>change(i,{title:e.target.value})}),
        h('textarea',{value:card.prompt,rows:2,maxLength:4000,placeholder:'Text to put in the message box','aria-label':'Text of card '+(i+1),onChange:e=>change(i,{prompt:e.target.value})}),
        h('button',{type:'button',className:'tide-link','aria-label':'Remove card '+(i+1),onClick:()=>save(cards.filter((_,n)=>n!==i))},'Remove'))),
      cards.length<quickStartLimit && h('button',{type:'button',className:'tide-add',onClick:()=>save([...cards,{title:'',prompt:''}])},'+ Add a card'))
    : visible.length ? h('div',{className:'tide-cards',onPointerMove:tilt?tiltHomeCard:undefined,onPointerOut:tilt?restHomeCard:undefined},
      visible.map((card,i)=>h('button',{type:'button',className:'tide-card',key:i,title:card.prompt.trim(),onClick:()=>use(card)},
        h('strong',null,card.title),h('span',null,card.prompt.trim().split('\n')[0]))))
    : h('p',{className:'tide-empty'},'No cards yet. Press Edit to add one.'),
    message && h('p',{className:'tide-message',role:'status'},message));
}
