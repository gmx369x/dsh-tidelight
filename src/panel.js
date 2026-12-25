// Modified for TideLight v1.2.0, 2026-12-26: English text and interface changes. See NOTICE.
// DSH adaptation of the Obsidian Prism settings center, updated 2026-12-14.
const panelThemes = {auto:'Automatic', host:'Follow app theme', warm:'Warm Charcoal', obsidian:'Deep Obsidian'};
const panelDaylight = {crystal:'Daylight Crystal', alabaster:'Warm Alabaster'};
const panelAccents = {follow:'Follow model',cobalt:'Cobalt',iris:'Iris',amber:'Amber',mono:'Mono'};
const panelRadii = {compact:'Sharp',standard:'Standard',round:'Rounded'};
const prismSubtabs = {appearance:'Look',home:'Home',interaction:'Interaction',thought:'Thinking',modules:'Tools',beta:'Beta',about:'Backup & about',all:'All'};
const scenePresets = [
  ['ultra','Full effects',{motion:true,rim:true,ambient:100,roster:defaults.roster,homeRipple:true,convRipple:defaults.convRipple}],
  ['focus','Focus',{motion:true,ambient:35,roster:'off',homeRipple:false,convRipple:'off'}],
  ['eco','Battery saver',{motion:false,ambient:0,roster:'off',homeRipple:false,convRipple:'off'}]
];
const panelRow = (key, title, desc, control) => h('div',{'data-ag-cs-row':key,key},
  h('div',{className:'py-2'},
    h('div',{className:'flex-1'},h('div',{className:'ag-cs-settings-title-line'},h('span',{'data-k':'t'},title)),h('span',{'data-k':'d'},desc)),
    control));
function PanelSegments({title,items,value,onSelect,tones=false}) {
  return h('div',{className:'ag-cs-seg-group',role:'group','aria-label':title},
    Object.entries(items).map(([key,label])=>h('button',{key,type:'button',className:'ag-cs-seg-btn',
      'aria-pressed':String(value)===key,'data-pressed':String(value)===key?'':undefined,
      onClick:e=>{
        const next=e.currentTarget, prev=next.parentElement.querySelector('[data-pressed]');
        if(prev && prev!==next && document.documentElement.dataset.prismMotion==='true') {
          const a=prev.getBoundingClientRect(), b=next.getBoundingClientRect();
          next.animate([
            {transform:'translate('+ (a.left-b.left)+'px,'+(a.top-b.top)+'px) scale('+a.width/b.width+',1)',opacity:.85},
            {transform:'translate(0,0) scale(1,1)',opacity:0}
          ],{duration:220,easing:'cubic-bezier(.22,1,.36,1)',pseudoElement:'::after'});
        }
        onSelect(key);
      }
    },tones&&h('span',{className:'ag-cs-tone-dot','data-tone':key,'aria-hidden':'true'}),label)));
}
function PrismSwitch({label,value,onChange}) {
  return h('span',{className:'ag-cs-seg-group',role:'group','data-ui-kind':'switch','data-switch-on':value?'1':'0'},
    h('span',{className:'ag-cs-switch-thumb','aria-hidden':'true'}),
    h('button',{type:'button',role:'switch','aria-label':label,'aria-checked':value,onClick:()=>onChange(!value)}));
}
function PrismRoster({value,onOpen}) {
  const r=actors.parseMascotSpec(value)||{};
  const species=[['c','Claude crab','#d97757'],['k','Gemini cat','#947fd6'],['d','GPT dragon','#d7dfef'],['w','DeepSeek whale','#4e6fff']];
  const active=species.filter(([key])=>r[key]);
  return h('div',{className:'prism-roster-box'},h('div',{className:'prism-roster-chips'},
    h('strong',null,'Pets '+active.length+'/4'),
    active.map(([key,name,color])=>h('span',{key,className:'prism-roster-chip'},h('i',{style:{background:color}}),name)),
    r.minis&&h('span',{className:'prism-roster-chip'},'+3 mini crabs')),
    h('button',{type:'button',className:'prism-stage-open',onClick:onOpen},
      h('span',{'aria-hidden':'true',dangerouslySetInnerHTML:{__html:prismCastingStage.spotlight}}),'Open the pet stage'));
}
function PrismWallpaperFile() {
  const [message,setMessage]=React.useState('');
  return h('div',{className:'prism-wall-import'},h('label',{className:'ag-cs-cfg-btn prism-input-label'},'Choose file',
    h('input',{type:'file','aria-label':'Image or video on this PC',accept:'image/png,image/jpeg,image/webp,image/avif,image/gif,video/mp4,video/webm',
      onChange:async e=>{
        const file=e.target.files?.[0];
        if(!file)return;
        try {
          if(!/^(image\/(png|jpeg|webp|gif|avif)|video\/(mp4|webm))$/.test(file.type))throw Error('Choose an image, MP4 or WebM file');
          await mediaStore('put',file);
          if(prefs.wallpaper)window.dispatchEvent(new Event(prismPackage+':wallpaper-file'));else setPref('wallpaper',true);
          setMessage(file.name);
        } catch(err){setMessage(err.message);}
      }})),message&&h('span',{role:'status'},message));
}
const panelThoughtViews={immersive:'Translation only',bilingual:'Translation with original'};
const cfgOptions = {thoughtView:panelThoughtViews,theme:{...panelThemes,...panelDaylight},accent:panelAccents,radius:panelRadii,
  darkAuraStyle:prismAuraStyles,darkAura:prismAuraLevels,convRipple:prismRippleLevels,targetFps:prismFrameRates,
  codeFont:prismCodeFonts,bottomScroll:prismScrollModes};
function PrismConfigBackup() {
  const [message,setMessage]=React.useState('Export your TideLight settings, or import saved ones.');
  const readConfig=async file=>{
    if(!file)return;
    try{
      const data=JSON.parse(await file.text());
      if(![prismPackage+'/1',storageNamespace+'/1'].includes(data.format)||!data.preferences)throw Error('Choose a JSON file exported from TideLight or LumaTide');
      if(Object.hasOwn(data.preferences,'ripple') && !Object.hasOwn(prismRippleLevels,data.preferences.ripple))throw Error('This setting is not valid · ripple');
      const saved=expandLegacyRipple(data.preferences);
      const patch={};
      for(const [key,def] of Object.entries(defaults)){
        if(!Object.hasOwn(saved,key))continue;
        const val=saved[key];
        if(typeof val!==typeof def||!validEdgeValue(key,val)||cfgOptions[key]&&!Object.hasOwn(cfgOptions[key],val)||
          key==='roster'&&!actors.isValidMascotValue(val)||key==='ambient'&&(!Number.isFinite(val)||val<0||val>100))throw Error('This setting is not valid · '+key);
        patch[key]=val;
      }
      for(const [key,val] of Object.entries(patch))setPref(key,val);
      setMessage('Imported '+Object.keys(patch).length+' settings');
    }catch(err){setMessage(err.message);}
  };
  const download=()=>{
    const file=new Blob([JSON.stringify({format:prismPackage+'/1',preferences:prefs},null,2)],{type:'application/json'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(file);a.download=prismPackage+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);setMessage('Settings exported');
  };
  return h('div',{className:'ag-cs-cfg-footer'},h('div',{className:'ag-cs-cfg-meta'},h('span',{className:'ag-cs-cfg-title'},'Settings backup'),
    h('span',{className:'ag-cs-cfg-hint',role:'status'},message)),
    h('div',{className:'ag-cs-cfg-actions'},h('button',{type:'button',className:'ag-cs-cfg-btn',onClick:download},'Export JSON'),
      h('label',{className:'ag-cs-cfg-btn prism-input-label'},'Import JSON',h('input',{type:'file',accept:'.json,application/json','aria-label':'Import JSON',
        onChange:e=>{const file=e.target.files?.[0];e.target.value='';readConfig(file);}}))));
}
function SettingsPanel({startOpen=false}={}) {
  const p=usePrefs();
  const section=React.useRef(null), stageMount=React.useRef(null), main=React.useRef(null), stageApi=React.useRef(null);
  const [foldState,setFoldState]=React.useState(()=>startOpen || localStorage.getItem('dsh-prism/settings-open')==='1'?'open':'unvisited');
  const opened=foldState==='open';
  const [group,setGroup]=React.useState(()=>{
    const saved=localStorage.getItem('dsh-prism/settings-subtab');return Object.hasOwn(prismSubtabs,saved)?saved:'appearance';
  });
  const openStage=()=>{
    if(!stageApi.current){
      stageApi.current=prismCastingStage.create({doc:document,sec:section.current,foldBody:stageMount.current,getMainBlocks:()=>[main.current],
        getLang:()=>'en',uiText:()=>prismStageLabels,getCurMascot:()=>prefs.roster,setMascotValue:v=>setPref('roster',v),
        isLightThemeNow:()=>document.documentElement.dataset.agCsTheme==='light',syncRoot:()=>{},BTN:'ag-cs-seg-btn'});
    }
    stageApi.current.open();
  };
  React.useEffect(()=>()=>{
    stageApi.current?.dispose();
  },[]);
  const fold=()=>{
    stageApi.current?.close();setFoldState(opened?'closed':'open');localStorage.setItem('dsh-prism/settings-open',opened?'0':'1');
  };
  const choose=id=>{setGroup(id);localStorage.setItem('dsh-prism/settings-subtab',id);};
  const groupKeys=Object.keys(prismSubtabs);
  const subtabKey=(e,i)=>{
    const target=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:e.key==='Home'?0:e.key==='End'?groupKeys.length-1:null;
    if(target===null)return;
    e.preventDefault();
    const k=groupKeys[(target+groupKeys.length)%groupKeys.length]; choose(k);
    e.currentTarget.parentElement.querySelector('[data-ag-cs-subtab="'+k+'"]').focus();
  };
  const segment=(key,title,desc,items,tones=false)=>panelRow(items===panelDaylight?'lightPreset':key,title,desc,h(PanelSegments,{title,items,value:p[key],
    onSelect:v=>setPref(key,key==='ambient'?Number(v):v),tones}));
  const toggle=(key,title,desc)=>panelRow(key,title,desc,h(PrismSwitch,{label:title,value:p[key],onChange:v=>setPref(key,v)}));
  const edgeRange=(key,title,desc,unit='')=>panelRow(key,title,desc,h('label',{className:'prism-edge-range'},
    h('input',{type:'range','aria-label':title,min:prismEdgeRanges[key][0],max:prismEdgeRanges[key][1],step:.05,
      value:p[key],onChange:e=>setPref(key,e.target.valueAsNumber)}),h('output',null,p[key].toFixed(2)+unit)));
  const groupBox=(id,title,rows,extra)=> (group===id||group==='all'||id==='side'&&group==='home')&&h('section',{key:id,className:'ag-cs-settings-group','data-ag-cs-group':id},
    h('div',{className:'ag-cs-settings-subhead'},title),rows&&h('div',{className:'ag-cs-settings-card divide-y'},...rows),extra);
  const fullRoster=actors.parseMascotSpec(p.roster)||{};
  const paletteName=themes[p.theme]||'Automatic';
  return h('div',{id:'ag-cs-settings-sec',className:'prism-settings-center',ref:section,'data-open':opened?'1':'0'},
    h('button',{type:'button',className:'ag-cs-settings-fold-head','aria-expanded':opened,onClick:fold},
      h('span',{className:'ag-cs-settings-fold-left'},h('span',{className:'ag-cs-settings-brand-mark prism-panel-brand','aria-hidden':'true'}),
        h('strong',{className:'prism-brand-title'},'TideLight'),h('span',{className:'ag-cs-settings-ver'},'v'+prismVersion)),
      h('span',{className:'ag-cs-settings-fold-right'},h('span',{className:'ag-cs-settings-fold-summary'},paletteName+' · '+(p.motion?'Motion on':'Motion off')),
        h('span',{className:'ag-cs-settings-fold-chevron','aria-hidden':'true'},h('svg',{width:14,height:14,viewBox:'0 0 16 16',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round'},h('path',{d:'M4 6l4 4 4-4'}))))),
    foldState!=='unvisited' && h('div',{className:'ag-cs-settings-fold-body','aria-hidden':!opened},
      h('div',{ref:main,className:'prism-settings-guts'},h('div',{className:'ag-cs-settings-topdeck'},
        h('div',{className:'ag-cs-preset-row'},h('span',{className:'ag-cs-preset-label'},'Presets'),
          h('div',{className:'ag-cs-preset-pills'},scenePresets.map(([id,name,patch])=>{
            const active=Object.entries(patch).every(([key,val])=>key==='roster'
              ?actors.encodeMascotSpec(fullRoster)===actors.encodeMascotSpec(actors.parseMascotSpec(val)):p[key]===val);
            return h('button',{className:'ag-cs-preset-btn',type:'button',key:id,'data-active':active?'1':'0','aria-pressed':active,
              onClick:()=>Object.entries(patch).forEach(([key,val])=>setPref(key,val))},name);
          }))),
        h('div',{className:'ag-cs-subtabs',role:'tablist','aria-label':'Settings groups'},groupKeys.map((key,i)=>h('button',{type:'button',role:'tab',key,
          className:'ag-cs-subtab-btn','data-ag-cs-subtab':key,'aria-selected':group===key,tabIndex:group===key?0:-1,onKeyDown:e=>subtabKey(e,i),onClick:()=>choose(key)},prismSubtabs[key])))),
      h('div',{className:'ag-cs-settings-groups'},
        groupBox('appearance','Look and layout',[
          segment('theme','Colour theme','Follow the app theme, or use the Deep Obsidian or Warm Charcoal palette.',panelThemes),
          segment('theme','Light theme','Switch to a light palette with its own contrast and background.',panelDaylight),
          segment('darkAuraStyle','Dark glow style','Choose multicolour or cool blue-violet light for Deep Obsidian. An accent colour takes priority.',prismAuraStyles),
          segment('accent','Accent colour','Colour for highlighted buttons, focus rings and charts.',panelAccents,true),
          segment('radius','Corner style','How rounded the message box, cards and pop-ups are.',panelRadii),
          segment('ambient','Background glow','Strength of the background aurora and edge light.',{0:'Off (0%)',35:'Faint (35%)',70:'Soft (70%)',100:'Full (100%)'}),
          segment('darkAura','Dark aurora strength','Brightness and size of the glow at the bottom of dark chats.',prismAuraLevels),
          edgeRange('edgeIntensity','Aurora border strength','Brightness of the light band while a task runs. Set to 0 to turn it off.'),
          edgeRange('edgeSpeed','Aurora border speed','How fast the light travels around the edge.','×'),
          toggle('homeRipple','Home ripples','Show flowing characters behind a new chat. Clicks and typing make ripples.'),
          segment('convRipple','Chat ripples','Strength of the ripples in chats. Sending a message sends out a wave.',prismRippleLevels),
          segment('targetFps','Animation frame rate','How often the glow and ripples redraw. Lower uses less power. They slow down when idle.',prismFrameRates),
          toggle('motion','Motion','Turn on light effects, pet animation and message motion.')
        ]),
        groupBox('home','Home screen',[
          toggle('quickStarts','Quick-start cards','Show cards that fill the message box for you. They never send.'),
          toggle('cardTilt','Card tilt','Cards lean towards your pointer. Needs Motion to be on.'),
          toggle('homePanel','Activity card','Show your chat numbers, activity map and recent chats.'),
          toggle('breakGlass','Breakable glass','Click empty glass on the activity card twice to break it and see another chart. With Motion off, one click swaps the chart.')
        ]),
        groupBox('side','Sidebar and opening',[
          panelRow('tideRise','Opening animation','A tide rises and a whale surfaces when the app opens. Click or press a key to skip it. Needs Motion to be on.',
            h('span',{className:'tide-opening-control'},h('button',{type:'button',className:'tide-link',onClick:()=>playTideRise()},'Play now'),h(PrismSwitch,{label:'Opening animation',value:p.tideRise,onChange:v=>setPref('tideRise',v)}))),
          toggle('sideGlow','Sidebar glow','Aurora light along the sidebar edge. It gathers beside the open chat and moves faster while a chat is running.'),
          toggle('sideStrip','Activity strip','Your last 14 days at the bottom of the sidebar. Click it to go to the home screen.'),
          toggle('sideColors','Project colours','Colour chats and folders in the sidebar to match the home charts.')
        ]),
        groupBox('interaction','Typing, sidebar and pets',[
          toggle('compactComposer','Compact message box','Use less empty space around the message box and its toolbar.'),
          toggle('smoothCaret','Smooth typing cursor','The cursor glides as you type.'),
          segment('bottomScroll','Scroll to bottom','Glide or jump when you go to the latest message. The mouse wheel stops a glide.',prismScrollModes),
          toggle('directMenu','Right-click menu in chats','Right-click a chat for side chat and quick actions. Shift + right-click opens the normal menu.'),
          segment('codeFont','Code font','Font for code. It must be installed on this PC.',prismCodeFonts),
          toggle('codeLigatures','Code ligatures','Join symbols such as => and != if the font supports it.'),
          toggle('rim','Pointer reflections','Light follows your pointer around the message box and the home card.'),
          toggle('fold','Fold long code','Show expand and collapse buttons under long code blocks.'),
          panelRow('roster','Pets','Choose which pets appear by lighting their spotlights.',null)
          ,toggle('petJumps','Jumping pets','The pets jump around every few seconds. They stop while you type or while DeepSeek is working, and sleep when nothing happens. Needs Motion to be on.')
        ],h(PrismRoster,{value:p.roster,onOpen:openStage})),
        groupBox('thought','Thinking translation',[
          toggle('autoTranslate','Translate opened thinking automatically','When you open the thinking text, the current model translates it to English. Uses tokens.'),
          segment('thoughtView','Translated thinking','Show only the translation, or the original below it.',panelThoughtViews)
        ]),
        groupBox('modules','Tools',[
          toggle('vial','Context meter','A liquid gauge that shows how full the chat context is.'),
          toggle('slider','Crystal effort slider','Show a slider for models with reasoning levels.'),
          toggle('effortMemory','Remember effort per model','Restore the last reasoning level you chose for each model.')
        ]),
        groupBox('beta','Beta',[
          toggle('sidebarStudio','Chat mode','Add a Code / Chat switch to the sidebar, with a separate Chat space.'),
          toggle('wallpaper','Show wallpaper','Use an image or video from this PC as the background.'),
          panelRow('file','Image or video on this PC','PNG, JPEG, WebP, AVIF, GIF, MP4 or WebM.',h(PrismWallpaperFile))
        ]),
        groupBox('about','Backup & about',null,h(React.Fragment,null,h('div',{className:'ag-cs-about-box'},
          h('div',{className:'ag-cs-about-repo-info'},h('a',{href:'https://github.com/Xintao-H/dsh-lumatide',target:'_blank',rel:'noreferrer'},'Based on LumaTide 0.3.6 by Xintao-H',' ↗')),
          h('a',{href:'https://github.com/RMvdesi/obsidian-prism',target:'_blank',rel:'noreferrer'},'RMvdesi / Obsidian Prism',' ↗'),
          h('details',null,h('summary',null,'Version and licence'),h('p',{className:'ag-cs-about-disclaimer'},'TideLight v'+prismVersion+' is a modified version, last changed on 2026-12-26. It is not an official release of either project. The original work is by RMvdesi and the Obsidian Prism contributors. LumaTide is the DSH port by Xintao-H, based on v1.0.8-beta.2 with the aurora and ripple core from v1.0.8-beta.3 (41cc481). Licence: GPL-3.0-only. Full credits are in NOTICE and THIRD_PARTY_NOTICES.md.'))),
          h(PrismConfigBackup)))
      )),h('div',{ref:stageMount,className:'prism-stage-mount'})));
}
function Outline({root,onClose}) {
  const [query,setQuery]=React.useState(''),[rows,setRows]=React.useState(()=>conversationRows(root));
  React.useEffect(()=>{
    if(!root)return;
    let timer;
    const ob=new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>setRows(conversationRows(root)),150);});
    ob.observe(root,{childList:true,subtree:true});return()=>{ob.disconnect();clearTimeout(timer);};
  },[root]);
  const matches=rows.filter(r=>r.title.toLowerCase().includes(query.toLowerCase()));
  return h(React.Fragment,null,h('input',{type:'search',placeholder:'Search loaded questions','aria-label':'Search questions',value:query,onChange:e=>setQuery(e.target.value)}),
    matches.length ? h('ol',{className:'prism-outline'},matches.map(({row,key,title})=>h('li',{key},h('button',{
      onClick:()=>{onClose();requestAnimationFrame(()=>navigateTo(row));}},title)))):h('p',null,rows.length?'No matching questions.':'No questions loaded yet.'));
}
function ModelPane({mode,initial,sessionId,directory,root,title,renameTitle}) {
  const storageKey='dsh-prism/chat/'+sessionId;
  const [history,setHistory]=React.useState(()=>{try{return JSON.parse(localStorage.getItem(storageKey)) || [];}catch{return [];}});
  const [input,setInput]=React.useState(initial || ''),[result,setResult]=React.useState(''),[error,setError]=React.useState('');
  const [busy,setBusy]=React.useState(false),[task,setTask]=React.useState('translate'),[written,setWritten]=React.useState(''), job=React.useRef(null);
  React.useEffect(()=>()=>job.current?.abort(),[]);
  const save=list=>{setHistory(list);try{localStorage.setItem(storageKey,JSON.stringify(list));}catch{setError('Local chat history is full');}};
  const run=async()=>{
    if(!input.trim() || busy)return;
    const text=input.trim(), controller=new AbortController(); job.current=controller;
    setBusy(true);setError('');setResult('');
    try{
      const list=[...history,{role:'user',text}];
      const answer=await modelAction(directory,mode==='chat'?'chat':task,mode==='chat'?JSON.stringify(list):text,controller.signal);
      if(mode==='chat'){save([...list,{role:'assistant',text:answer}]);setInput('');}else setResult(answer);
    }catch(e){if(!controller.signal.aborted)setError(e.message);}
    finally{if(job.current===controller){job.current=null;setBusy(false);}}
  };
  return h('section',{className:'prism-model-pane'},
    mode==='chat' ? h('div',{className:'prism-chat-log'},history.map((m,i)=>h('div',{key:i,'data-role':m.role},h('b',null,m.role==='user'?'You':'Assistant'),m.role==='assistant'?h(PrismChatMarkdown,{text:m.text}):h('p',null,m.text))))
      : h('div',{className:'prism-actions'},h('select',{'aria-label':'What to translate',disabled:busy,value:task,onChange:e=>{setTask(e.target.value);setResult('');setError('');}},
        h('option',{value:'translate'},'Text / thinking'),h('option',{value:'title'},'Chat title')),
        task==='title'?h('button',{disabled:!title,onClick:()=>{setInput(typeof title==='string'?title:'');setError('');}},'Use current title'):h('button',{onClick:()=>{
          const texts=[...(root?.querySelectorAll(reasoningSelector)||[])].filter(row=>row.checkVisibility()).map(sourceText).filter(Boolean);
          if(texts.length){setInput(texts.at(-1));setError('');}else setError('Open the thinking text in the chat, or paste text below.');
        }},'Use latest visible thinking')),
    h('textarea',{rows:4,value:input,disabled:busy,onChange:e=>setInput(e.target.value),'aria-label':mode==='chat'?'Side chat question':'Text to translate',
      placeholder:mode==='chat'?'Ask a side question. History stays on this PC.':'Right-click selected text and choose Translate to English, or paste text here'}),
    h('div',{className:'prism-actions'},h('button',{className:'prism-primary',disabled:busy||!input.trim(),onClick:run},
      busy?'Working…':mode==='chat'?'Send with current model':'Translate with current model'),
      busy&&h('button',{onClick:()=>job.current?.abort()},'Cancel')),
    error&&h('p',{role:'alert'},error),result&&h('p',{className:'prism-translation','aria-live':'polite'},result),
    result&&task==='title'&&mode==='translate'&&h('button',{disabled:busy||title===result||written===result,onClick:async()=>{
      try{const response=await renameTitle(result);if(!response?.ok)throw Error(response?.error?.message || 'Could not update the title');setWritten(result);setError('');}
      catch(e){setError(e.message);}
    }},title===result||written===result?'Title updated':'Use as chat title'));
}
function FilePreview() {
  const [file,setFile]=React.useState(null),[url,setUrl]=React.useState(''),[text,setText]=React.useState('');
  React.useEffect(()=>{
    if(!file)return;
    let valid=true;const objectUrl=URL.createObjectURL(file);setUrl(objectUrl);setText('');
    if(!/^(image|video|audio)\//.test(file.type) && file.type!=='application/pdf'){
      file.slice(0,160000).text().then(s=>{if(valid)setText(s);});
    }
    return()=>{valid=false;URL.revokeObjectURL(objectUrl);};
  },[file]);
  const props={src:url,controls:true};
  return h('div',{className:'prism-preview'},h('input',{type:'file','aria-label':'Choose a file to preview',onChange:e=>setFile(e.target.files?.[0]||null)}),
    file&&url&&(file.type.startsWith('image/')?h('img',{src:url,alt:file.name}):file.type.startsWith('video/')?h('video',props):
      file.type.startsWith('audio/')?h('audio',props):file.type==='application/pdf'?h('iframe',{src:url,title:file.name}):
      h(React.Fragment,null,h('pre',null,text),file.size>160000&&h('small',null,'Showing the first 160 KB'))));
}

const prismPanelRoutes={settings:['Appearance','Appearance'],outline:['Outline','Chat outline'],translate:['Translate','Translate to English'],chat:['Side chat','Side chat'],files:['Files','File preview']};
function Panel({initial={tab:'settings'},root,directory,sessionId,title,renameTitle,onClose}) {
  const [tab,setTab]=React.useState(initial.tab), ref=React.useRef(null);
  React.useEffect(()=>{
    const el=ref.current;
    el.showModal();
    return()=>el.close();
  },[]);
  return createPortal(h('dialog',{ref,className:'prism-dialog prism-panel-shell','aria-label':'TideLight',onCancel:onClose,
    onClick:e=>{
      if(e.target!==e.currentTarget)return;
      const r=e.currentTarget.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose();
    }},
    h('nav',{className:'prism-panel-nav','aria-label':'TideLight panel','data-ag-cs-settings-nav':'1'},
      h('strong',{className:'prism-nav-title'},'Settings'),
      Object.entries(prismPanelRoutes).map(([id,[name]])=>h('button',{key:id,type:'button','aria-pressed':tab===id,
        'data-ag-cs-nav-active':tab===id?'1':undefined,onClick:()=>setTab(id)},name)),
      h('button',{type:'button',className:'prism-nav-close','aria-label':'Close TideLight',onClick:onClose},'Close',h('kbd',null,'Esc'))),
    h('main',{className:'prism-panel-body',key:tab},h('h2',null,prismPanelRoutes[tab][1]),
      tab==='settings'?h(SettingsPanel,{startOpen:true}):
      tab==='outline'?h(Outline,{root,onClose}):tab==='files'?h(FilePreview):h(ModelPane,{key:tab,mode:tab,
        initial:tab===initial.tab?initial.text:'',directory,sessionId,root,title,renameTitle}))),document.body);
}
