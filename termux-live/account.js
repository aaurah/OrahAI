const $=id=>document.getElementById(id);let chats=[],current=null,controller=null,attachment='',remember=true,saveTimer=null,images=[];
try{remember=localStorage.getItem('orah-remember')!=='0';if(remember){let stored=JSON.parse(localStorage.getItem('orah-chats')||'[]');if(Array.isArray(stored))chats=stored.filter(c=>c&&typeof c.title==='string'&&Array.isArray(c.messages));current=null;}}catch{}
function growthIntent(text){return /^(?:please\s+)?(?:develop\s+your\s*self|self[- ]develop|improve\s+your\s*self|growth\s+(?:status|dashboard)|develop\s+orahai)[.!?\s]*$/i.test(text.trim())}
async function showGrowthStatus(prompt){
 if(controller)return;
 if(!current){current={id:crypto.randomUUID(),title:'OrahAI development',messages:[]};chats.unshift(current)}
 $('message').value='';add('user',prompt);const entry={role:'assistant',content:'Checking Growth Engine…',model:'Growth Engine'};current.messages.push({role:'user',content:prompt},entry);const a=add('assistant',entry.content,entry.model);save();
 try{const r=await fetch('/account/growth');if(!r.ok)throw Error('Unavailable');const g=await r.json();entry.content='Growth Engine v'+g.version+' is running. Current phase: '+g.phase+'. Monitoring cycles: '+g.cycles+'. Staged proposals: '+g.proposals+'. Released improvements: '+g.releases+'. Development runs in the background; new releases require approval.'}catch{entry.content='Growth Engine status is temporarily unavailable. No development action was confirmed.'}
 a.content.textContent=entry.content;const link=document.createElement('a');link.href='/growth';link.target='_blank';link.rel='noopener';link.textContent='Open Growth Dashboard';a.row.append(link);actions(a);save();list();status('Development status checked');
}
function chatCommand(text){
 const q=text.trim().toLowerCase().replace(/[.!]+$/,'').trim();
 if(/^(?:please )?clear (?:this |current |the )?chat$/.test(q))return 'clear';
 if(/^(?:please )?delete (?:this |current |the )?chat$/.test(q))return 'delete';
 if(/^(?:please )?(?:new chat|start a new chat)$/.test(q))return 'new';
 return null;
}
function handleChatCommand(cmd){
 if(controller)return;
 if(cmd==='new'){newChat();return}
 if(!current){$('message').value='';status('No active conversation');return}
 if(!confirm(cmd==='clear'?'Clear all messages in this conversation?':'Delete this conversation permanently?'))return;
 // Only the current browser-local conversation is affected.
 if(cmd==='clear')current.messages=[];
 else{chats=chats.filter(c=>c!==current);current=null}
 $('message').value='';attachment='';images=[];$('attachment').hidden=true;
 // Persist the explicit deletion even when automatic saving is paused.
 try{localStorage.setItem('orah-chats',JSON.stringify(chats));localStorage.setItem('orah-active',current?.id||'')}catch{status('Storage unavailable; change may not survive refresh');render();return}
 render();status(cmd==='clear'?'Chat cleared':'Chat deleted');
}
function shouldContinue(prompt){
 const q=prompt.toLowerCase();
 if (/^\s*(hi|hello|hey|thanks|thank you|bye|ok|okay)[!.?\s]*$/.test(q))return false;
 return /(?:until|till|unless)\s+i\s+(?:say\s+)?stop|(?:never|don't|do not)\s+stop|keep\s+(?:writing|generating|going)|continue\s+(?:forever|indefinitely)|\b(?:[1-9]\d{2,}|[1-9][\d,]*000)\s*[- ]?\s*(?:pages?|chapters?|words?)\b/.test(q)||$('continuous').checked;
}
function status(t){$('status').textContent=t}
function save(){if(remember)try{localStorage.setItem('orah-chats',JSON.stringify(chats));localStorage.setItem('orah-active',current?.id||'')}catch{status('Browser storage full or unavailable — export chats to preserve them')}}
function scheduleSave(){if(!saveTimer)saveTimer=setTimeout(()=>{saveTimer=null;save()},300)}
window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
function chatMenu(c){
 if(controller)return status('Stop the active response first');
 const dlg=$('chatMenuDialog');$('chatMenuTitle').textContent=c.title;
 $('chatRename').onclick=()=>{const name=prompt('Conversation name',c.title);if(name&&name.trim()){c.title=name.trim().slice(0,120);save();list()}dlg.close()};
 $('chatExport').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([c.messages.map(m=>m.role+': '+m.content).join('\n\n')],{type:'text/plain'}));a.download='orahai-chat.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);dlg.close()};
 $('chatDelete').onclick=()=>{if(!confirm('Permanently delete this conversation?'))return;chats=chats.filter(x=>x!==c);if(current===c)current=chats[0]||null;try{localStorage.setItem('orah-chats',JSON.stringify(chats));localStorage.setItem('orah-active',current?.id||'')}catch{status('Unable to update browser storage')}dlg.close();render()};
 $('chatMenuCancel').onclick=()=>dlg.close();dlg.showModal();
}
function list(){let q=$('filter').value.toLowerCase();$('chats').replaceChildren();for(let c of chats.filter(c=>c.title.toLowerCase().includes(q))){let b=document.createElement('button');b.textContent=c.title;b.className=c===current?'active':'';let timer,held=false,x,y;const cancel=()=>clearTimeout(timer);b.onpointerdown=e=>{held=false;x=e.clientX;y=e.clientY;if(e.button===0)timer=setTimeout(()=>{held=true;chatMenu(c)},550)};b.onpointermove=e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>10)cancel()};b.onpointerup=cancel;b.onpointercancel=cancel;b.onpointerleave=cancel;b.oncontextmenu=e=>{e.preventDefault();cancel();held=true;if(!$('chatMenuDialog').open)chatMenu(c)};b.onclick=()=>{if(held){held=false;return}if(!controller){current=c;save();render();closeSidebar()}};let row=document.createElement('div');row.className='chatMenuRow';let more=document.createElement('button');more.type='button';more.textContent='⋯';more.setAttribute('aria-label','Conversation options');more.onclick=()=>chatMenu(c);row.append(b,more);$('chats').append(row)}}

function newChat(){if(controller)return;current=null;save();attachment='';images=[];$('attachment').hidden=true;$('message').value='';render();closeSidebar()}
function imageThumb(src){const b=document.createElement('button');b.className='imageThumb';b.type='button';const img=document.createElement('img');img.src=src;img.alt='Attached image';b.append(img);b.onclick=()=>{$('fullImage').src=src;$('imageViewer').showModal()};return b}
$('closeImage').onclick=()=>{$('imageViewer').close();$('fullImage').removeAttribute('src')};
function add(role,body,model='',pics=[]){let row=document.createElement('article');row.className='msg '+role;let label=document.createElement('small');label.textContent=role==='user'?'You':'OrahAI'+(model?' · '+brandedModel(model):'');let content=document.createElement('div');content.textContent=body;row.append(label,content);if(pics.length){const gallery=document.createElement('div');gallery.className='imageGallery';for(const src of pics)if(/^data:image\/jpeg;base64,/.test(src))gallery.append(imageThumb(src));row.append(gallery)}$('messages').append(row);$('welcome').hidden=true;return{row,label,content}}
function actions(a){let wrap=document.createElement('div');wrap.className='actions';for(let [name,fn] of [['Copy',()=>navigator.clipboard.writeText(a.content.dataset.raw??a.content.textContent).then(()=>status('Copied')).catch(()=>status('Copy unavailable'))],['Read aloud',()=>{if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(a.content.textContent))}}]]){let b=document.createElement('button');b.type='button';b.setAttribute('aria-label',name);b.title=name;b.className='responseIcon';const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');const paths=name==='Copy'?['M8 8h12v12H8z','M16 8V4H4v12h4']:['M3 9v6h4l5 4V5L7 9H3z','M16 8a6 6 0 0 1 0 8','M19 5a10 10 0 0 1 0 14'];for(const d of paths){const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',d);svg.append(path)}b.append(svg);b.onclick=fn;wrap.append(b)}a.row.append(wrap)}
function explicitGraph(text){
 if(!/\b(?:graph|chart|plot)\b/i.test(text)||!text.includes(':'))return null;
 const tail=text.slice(text.indexOf(':')+1).trim().replace(/\.$/,'');
 const parts=tail.split(/[,;\n]/);if(parts.length<2||parts.length>40)return null;
 const rows=parts.map(x=>x.trim().match(/^([\p{L}][\p{L}\p{N} _-]{0,60}?)\s*[:=]?\s+(\d+(?:\.\d+)?)$/u));
 if(rows.some(x=>!x))return null;
 return rows.map(x=>[x[1].trim(),Number(x[2])]);
}
function directGraph(text,data){
 if(!current){current={id:crypto.randomUUID(),title:text.slice(0,45),messages:[]};chats.unshift(current)}
 const body='### '+(/\bpie\b/i.test(text)?'Pie chart':'Chart')+' from your supplied values\n\n| Category | Value |\n| --- | --- |\n'+data.map(x=>'| '+x[0]+' | '+x[1]+' |').join('\n');
 current.messages.push({role:'user',content:text},{role:'assistant',content:body,model:'Graph Engine',interrupted:false});$('message').value='';save();render();status('Ready');
}
async function marketChart(text){
 if(!current){current={id:crypto.randomUUID(),title:text.slice(0,45),messages:[]};chats.unshift(current)}
 const chat=current;chat.messages.push({role:'user',content:text});$('message').value='';save();render();status('Fetching market data…');
 controller=new AbortController();const timer=setTimeout(()=>controller?.abort(),15000);
 try{
 const n=Math.min(50,Math.max(2,Number(text.match(/\btop\s+(\d+)/i)?.[1]||20)));
 const r=await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page='+n+'&page=1',{signal:controller.signal});if(!r.ok)throw Error('Market feed unavailable');
 const raw=await r.json();if(!Array.isArray(raw))throw Error('Invalid feed');
 const seen=new Set();const data=raw.filter(x=>typeof x.id==='string'&&!seen.has(x.id)&&Number.isFinite(x.current_price)&&Number.isFinite(x.market_cap)&&x.market_cap>0&&Math.abs(Date.now()-Date.parse(x.last_updated))<900000&&seen.add(x.id));
 if(data.length!==n)throw Error('Incomplete or stale market feed');
 const clean=x=>String(x).replace(/[|\r\n]/g,' ');
 const body='### '+(/\bpie\b/i.test(text)?'Pie chart':'Market chart')+' — top '+n+' cryptocurrencies by market cap\nSource: CoinGecko · USD · oldest update '+data.map(x=>x.last_updated).sort()[0]+'\nShares are relative to these '+n+' assets, not the entire market.\n\n| Asset | Market cap USD | Price USD |\n| --- | --- | --- |\n'+data.map(x=>'| '+clean(x.name)+' ('+clean(x.symbol.toUpperCase())+') | '+x.market_cap+' | $'+x.current_price+' |').join('\n');
 chat.messages.push({role:'assistant',content:body,model:'Market Data Engine'});
 }catch(e){chat.messages.push({role:'assistant',content:'Market data unavailable or stale. Please retry. No estimated prices were generated.',model:'Market Data Engine'})}finally{clearTimeout(timer);controller=null;save();render();status('Ready')}
}
function numericChart(table,pie=false){
 const rows=Array.from(table.rows).slice(1);
 const data=rows.map(r=>{const c=Array.from(r.cells);const v=(c[1]?.textContent||'').trim().replace(/,/g,'');const match=v.match(/^(-?\d+(?:\.\d+)?)(?:\s*(?:%|million|billion|thousand|people|[MBK]))?$/i);return [c[0]?.textContent,match?Number(match[1])*({billion:1e9,b:1e9,million:1e6,m:1e6,thousand:1e3,k:1e3}[(v.match(/[a-z]+$/i)||[""])[0].toLowerCase()]||1):NaN]}).filter(x=>x[0]&&Number.isFinite(x[1])&&x[1]>=0);
 if(data.length<2||data.length!==rows.length||new Set(data.map(x=>x[0])).size!==data.length)return null;
 const max=Math.max(...data.map(x=>x[1]));if(!max)return null;
 const card=document.createElement('section');card.className='orahGraph';const title=document.createElement('strong');title.textContent=table.rows[0].cells[1]?.textContent||'Data chart';card.append(title);
 const note=document.createElement('small');note.textContent='Chart from response data · not independently verified'+(data.length<rows.length?' · non-numeric rows omitted':'');card.append(note);
 if(pie){const total=data.reduce((a,x)=>a+x[1],0);let pos=0;const colors=['#22c55e','#f59e0b','#38bdf8','#a78bfa','#f472b6','#14b8a6','#ef4444','#84cc16'];const stops=[];const legend=document.createElement('div');data.forEach(([label,v],i)=>{const end=pos+v/total*100;const color=colors[i%colors.length];stops.push(color+' '+pos+'% '+end+'%');pos=end;const row=document.createElement('div');row.textContent=label+' — '+(v/total*100).toFixed(2)+'%';row.style.borderLeft='8px solid '+color;row.style.padding='4px 8px';legend.append(row)});const disk=document.createElement('div');disk.setAttribute('role','img');disk.setAttribute('aria-label','Pie chart; values in legend');disk.style.cssText='width:min(240px,90%);aspect-ratio:1;border-radius:50%;margin:16px auto;box-shadow:0 7px 0 #5555;background:conic-gradient('+stops.join(',')+')';const detail=document.createElement('div');detail.setAttribute('aria-live','polite');detail.style.cssText='padding:12px;margin:8px 0;border:1px solid #42614e;border-radius:10px';detail.textContent='Tap a slice or its legend to inspect it';function select(i){const [label,v]=data[i];const price=Array.from(table.rows).slice(1).find(r=>r.cells[0]?.textContent===label)?.cells[2]?.textContent;detail.textContent=label+' · '+(v/total*100).toFixed(2)+'% · '+v.toLocaleString()+(price?' · '+(table.rows[0].cells[2]?.textContent||'Detail')+' '+price:'');Array.from(legend.children).forEach((r,j)=>{r.style.background=i===j?'#80808030':'transparent';r.setAttribute('aria-pressed',String(i===j))})}disk.style.cursor='pointer';disk.addEventListener('click',e=>{const r=disk.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;if(Math.hypot(x,y)>r.width/2)return;const fraction=((Math.atan2(x,-y)/(2*Math.PI))+1)%1;let sum=0;const i=data.findIndex(d=>(sum+=d[1]/total)>fraction);if(i>=0)select(i)});Array.from(legend.children).forEach((r,i)=>{r.setAttribute('role','button');r.tabIndex=0;r.setAttribute('aria-pressed','false');r.style.cursor='pointer';r.onclick=()=>select(i);r.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(i)}}});card.append(disk,detail,legend);return card}
 let colorIndex=0;const palette=['#22c55e','#f59e0b','#38bdf8','#a78bfa','#f472b6','#14b8a6'];for(const [label,value] of data){const row=document.createElement('div');row.className='orahGraphRow';const caption=document.createElement('div');caption.textContent=label+' · '+value;const track=document.createElement('div');track.className='orahGraphTrack';const bar=document.createElement('div');bar.className='orahGraphBar';bar.style.width=(value/max*100)+'%';bar.title=label+': '+value;const color=palette[colorIndex++%palette.length];bar.style.background=color;bar.style.boxShadow='3px 4px 0 '+color+'66';track.append(bar);row.append(caption,track);card.append(row)}return card
}
function formatAnswer(a){
 const raw=a.content.textContent;a.content.dataset.raw=raw;if(a.label?.textContent?.includes('MCP connection diagnostic') && renderMcpStatus(a,raw))return;const out=document.createDocumentFragment();const sources=new Map();const webAnswer=/^(Public source evidence|Web search):?/i.test(raw);const display=webAnswer?raw.replace(/https?:\/\/[^\s<>]+/g,u=>{try{const url=new URL(u.replace(/[.,;)]+$/,''));if(!url.username&&!url.password)sources.set(url.href,url);return ''}catch{return u}}):raw;const lines=display.split('\n').filter(l=>!webAnswer||l.trim());
 function inline(el,v){for(const part of v.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)){const tag=part.startsWith('**')&&part.endsWith('**')?'strong':part.startsWith('`')&&part.endsWith('`')?'code':'';if(tag){const n=document.createElement(tag);n.textContent=tag==='strong'?part.slice(2,-2):part.slice(1,-1);el.append(n)}else el.append(document.createTextNode(part))}}
 const cells=l=>l.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());
 for(let i=0;i<lines.length;i++){const line=lines[i];
 if(/^\s*`{3,}/.test(line)){const pre=document.createElement('pre');pre.className='orahCode';const code=document.createElement('code');const body=[];while(i+1<lines.length&&!/^\s*`{3,}\s*$/.test(lines[i+1]))body.push(lines[++i]);if(i+1<lines.length)i++;code.textContent=body.join('\n');pre.append(code);out.append(pre);continue}

 if(line.includes('|')&&i+1<lines.length&&/^\s*\|?\s*:?-{3,}/.test(lines[i+1])&&lines[i+1].includes('|')){const wrap=document.createElement('div');wrap.className='richTable';const table=document.createElement('table');const addRow=(v,tag)=>{const tr=document.createElement('tr');for(const x of cells(v)){const td=document.createElement(tag);inline(td,x);tr.append(td)}table.append(tr)};addRow(line,'th');i++;while(i+1<lines.length&&lines[i+1].includes('|')&&lines[i+1].trim()){addRow(lines[++i],'td')}wrap.append(table);const graph=numericChart(table,/^### Pie chart/im.test(raw)||/\b(distribution|market share|percentage breakdown)\b/i.test(raw));if(graph)out.append(graph);out.append(wrap);continue}
 const check=line.match(/^\s*(?:[-*]\s*)?\[([ xX])\]\s+(.+)$/);if(check){const el=document.createElement('div');el.className='richCheck';const icon=document.createElement('span');icon.className=check[1]===' '?'richPending':'richTick';icon.textContent=check[1]===' '?'○':'✓';icon.setAttribute('aria-label',check[1]===' '?'Unchecked':'Checked');el.append(icon);const t=document.createElement('span');inline(t,check[2]);el.append(t);out.append(el);continue}
 const heading=line.match(/^(#{1,6})\s+(.+)$/);const el=document.createElement(heading?'h'+Math.min(heading[1].length+2,6):'div');inline(el,heading?heading[2]:line);out.append(el)
 }if(sources.size){const details=document.createElement('details');details.className='orahSources';const summary=document.createElement('summary');const thumb=document.createElement('span');thumb.className='sourceThumb';thumb.textContent='🌐';summary.append(thumb,document.createTextNode(' Sources · '+sources.size));details.append(summary);for(const url of sources.values()){const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';const tile=document.createElement('span');tile.className='sourceThumb';tile.textContent=url.hostname.replace(/^www\./,'').slice(0,1).toUpperCase();const label=document.createElement('span');label.textContent=url.hostname;link.append(tile,label);details.append(link)}out.append(details)}a.content.replaceChildren(out)
}
function resumeActions(a,m,prompt){const wrap=document.createElement('div');wrap.className='actions';for(const name of (m.content?['Continue','Retry']:['Retry'])){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>{if(controller)return;$('message').value=name==='Retry'?prompt:('Continue the previous answer without repeating it. Original request: '+prompt.slice(0,700)+'\nLast generated text: '+m.content.slice(-900)).slice(0,2000);$('send').requestSubmit()};wrap.append(b)}a.row.append(wrap)}
function render(){$('messages').replaceChildren();$('welcome').hidden=!!current?.messages.length;for(let m of current?.messages||[]){let a=add(m.role,m.content,m.model,m.images||[]);if(m.setup)renderSetup(a,m);if(m.role==='assistant'){formatAnswer(a);actions(a);if(m.interrupted){const i=current.messages.indexOf(m);resumeActions(a,m,current.messages.slice(0,i).reverse().find(x=>x.role==='user')?.content||'Continue')}}}list();requestAnimationFrame(()=>{const pane=$('chat');pane.scrollTop=pane.scrollHeight})}
$('newChat').onclick=newChat;function closeSidebar(){$('sidebar').classList.remove('open');$('sidebarBackdrop').hidden=true;$('menu').setAttribute('aria-expanded','false')}
$('menu').onclick=()=>{if($('sidebar').classList.contains('open'))closeSidebar();else{$('sidebar').classList.add('open');$('sidebarBackdrop').hidden=false;$('menu').setAttribute('aria-expanded','true')}};
$('sidebarBackdrop').onclick=closeSidebar;$('closeSidebar').onclick=closeSidebar;document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSidebar()});
$('filter').oninput=list;
$('settings').onclick=()=>{closeSidebar();$('settingsDialog').showModal()};$('closeSettings').onclick=()=>$('settingsDialog').close();
$('remember').checked=remember;$('remember').onchange=()=>{remember=$('remember').checked;try{localStorage.setItem('orah-remember',remember?'1':'0');if(!remember)status('Automatic saving paused; existing saved chats retained')}catch{}save()};
$('clear').onclick=()=>{if(controller)return;if(confirm('Clear all local conversations?')){chats=[];current=null;try{localStorage.removeItem('orah-chats');localStorage.removeItem('orah-active')}catch{}save();render()}};
$('theme').onchange=()=>document.body.classList.toggle('light',$('theme').value==='light');
$('export').onclick=()=>{if(!current)return status('No conversation to export');let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([current.messages.map(m=>m.role+': '+m.content).join('\n\n')],{type:'text/plain'}));a.download='orahai-chat.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
document.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>{$('message').value=b.dataset.prompt;$('message').focus()});
function showAttachments(){const out=$('attachment');out.replaceChildren();out.hidden=!images.length&&!attachment;for(let i=0;i<images.length;i++){const cell=document.createElement('div');cell.className='attachmentCell';cell.append(imageThumb(images[i]));const x=document.createElement('button');x.type='button';x.textContent='Remove';x.onclick=()=>{images.splice(i,1);showAttachments()};cell.append(x);out.append(cell)}if(attachment){let x=document.createElement('button');x.type='button';x.textContent='Text attached · remove';x.onclick=()=>{attachment='';showAttachments()};out.append(x)}}
async function compress(file){if(file.size>12000000)throw Error('Image exceeds 12 MB');const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const scale=Math.min(1,1024/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',.72)}finally{URL.revokeObjectURL(url)}}
$('attach').onclick=()=>$('file').click();$('file').onchange=async()=>{if(controller)return;for(const f of $('file').files){try{if(f.type.startsWith('image/')){if(images.length>=4)throw Error('Maximum four images');const src=await compress(f);if(src.length>1000023)throw Error('Compressed image too large');images.push(src)}else{if(f.size>6000)throw Error('Text attachment exceeds 6 KB');attachment=(await f.text()).slice(0,1000)}}catch(e){status(e.message)}}$('file').value='';showAttachments()};

let Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;if(Recognition){$('voice').hidden=false;$('voice').onclick=()=>{let r=new Recognition();r.onresult=e=>{$('message').value+=e.results[0][0].transcript};r.onerror=()=>status('Voice unavailable');r.start()}};
const orahModes={auto:'Orah Nexus',fast:'Orah Pulse',reason:'Orah Cortex',code:'Orah Forge',multi:'Orah Synapse'};
function brandedModel(m){if(/^(moondream|llava|bakllava|granite.*vision|gemma3:4b|local OCR)/i.test(m))return 'Orah Prism';if(/coder/i.test(m))return 'Orah Forge';if(/^(deepseek|llama3|qwen3)/i.test(m))return 'Orah Cortex';if(/^(qwen|gemma|smollm|tinyllama|mistral)/i.test(m))return 'Orah Pulse';return m}
$('model').replaceChildren(...Object.entries(orahModes).map(([v,n])=>new Option(n,v)));
$('model').onchange=()=>{$('mode').value=$('model').value};
$('mode').onchange=()=>{$('model').value=$('mode').value};
$('stop').onclick=()=>controller?.abort();$('message').onkeydown=null;
$('send').onsubmit=async e=>{e.preventDefault();if(controller)return;let text=$('message').value.trim();if(!text&&!attachment&&!images.length)return;if(!attachment&&!images.length&&/\binstall\b/i.test(text)&&/\btermux\b/i.test(text)&&!/\b(how to|how do|explain|tutorial)\b/i.test(text)){const allowed=['jq','tree','ripgrep','nano','file','nodejs-lts','git','python','curl','openssh','wget','termux-services','zip','unzip'];const target=text.match(/\binstall\s+([a-z0-9-]+)/i)?.[1]?.toLowerCase();if(allowed.includes(target)){await installChat('@termux install '+target);return}if(!current){current={id:crypto.randomUUID(),title:text.slice(0,45),messages:[]};chats.unshift(current)}current.messages.push({role:'user',content:text},{role:'assistant',model:'Termux action router',content:target&&target!=='it'?'Installation target is not in the approved package list: '+target+'. No command executed.':'Which package should I install? Please provide its exact name. No command executed.'});$('message').value='';save();render();status('Ready');return}if(!attachment&&!images.length){const data=explicitGraph(text);if(data){directGraph(text,data);return}}if(!attachment&&!images.length&&/^(?:please\s+)?(?:where (?:is|are)|show|make|create|draw|generate|give me|display|add|convert)\b/i.test(text)&&/\b(chart|graph|plot)\b/i.test(text)){const last=current?.messages.slice().reverse().find(m=>m.role==='assistant');const rows=(last?.content||'').split('\n').filter(l=>/^\|/.test(l)).map(l=>l.split('|').slice(1,-1).map(x=>x.trim())).filter(c=>c.length===2&&/^\d+(?:,\d{3})*(?:\.\d+)?$/.test(c[1]));if(rows.length>=2&&last.model==='Graph Engine'){directGraph(text,rows.map(c=>[c[0],Number(c[1].replace(/,/g,''))]));return}const prior=(current?.messages||[]).filter(m=>m.role==='user'&&/population|statistics|how many|compare|price|growth/i.test(m.content)).at(-1);if(prior){const clarification=(current?.messages||[]).filter(m=>m.role==='user'&&/^(?:in )?(?:india|pakistan)[.! ]*$/i.test(m.content)).at(-1);$('message').value='Search on web: '+prior.content+(clarification?' '+clarification.content:'')+'; retrieve comparable dated figures for visualization';$('send').requestSubmit();return}if(!current){current={id:crypto.randomUUID(),title:text.slice(0,45),messages:[]};chats.unshift(current)}current.messages.push({role:'user',content:text},{role:'assistant',model:'Graph Engine',content:'I need comparable numeric values for this chart. The previous answer does not contain a validated dataset. Please supply category values or a source table. I will not invent numbers.'});$('message').value='';save();render();status('Ready');return}if(!attachment&&!images.length&&/\b(?:crypto(?:currenc(?:y|ies))?|coins?)\b/i.test(text)&&/\b(?:chart|graph|top)\b/i.test(text)&&!/\b(?:historical|history|portfolio|yesterday|last year|forecast|predict)\b/i.test(text)){await marketChart(text);return}if(!attachment&&!images.length){const recent=(current?.messages||[]).slice(-6);const termuxContext=recent.some(m=>/Termux MCP|MCP connection diagnostic|Termux action router/i.test(m.model||'')||m.role==='user'&&/\btermux\b/i.test(m.content));if(termuxContext&&/^(?:please\s+)?(?:connection details|connection status|check connection|retest|deep audit|full audit|audit all|audit|system status|ping|battery|storage)[.!?]*$/i.test(text)){if(/audit|system status|battery|storage/i.test(text)&&termuxCredential()){await termuxChat('@termux '+(/battery/i.test(text)?'battery':/storage/i.test(text)?'storage':'audit all'));return}await publicTermuxCheck(text);return}}if(!attachment&&!images.length&&termuxConnectionIntent(text)){await publicTermuxCheck(text);return}if(!attachment&&!images.length&&termuxInstallIntent(text)){await installChat(text);return}if(!attachment&&!images.length&&/^(?:@termux\s+)?(?:install\b|pkg\s+install\b)/i.test(text)&&(/termux/i.test(text)||/^pkg\s+install/i.test(text))){await installChat(text);return}if(!attachment&&!images.length&&/^(?:@?(?:termux|turmux|termx)\s+(?:audit(?: all)?|status|health|ping|battery|storage)|(?:audit|check)\s+(?:my\s+)?(?:termux|turmux|termx)(?:\s+system)?)[.!?]?$/i.test(text)){const q=text.replace(/[.!?]+$/,'').match(/\b(audit(?: all)?|status|health|ping|battery|storage)\b/i);await termuxChat('@termux '+(q?q[0]:'audit'));return}if(!attachment&&!images.length&&/^@termux\b/i.test(text)){await termuxChat(text);return}if(!attachment&&!images.length&&growthIntent(text)){await showGrowthStatus(text);return}if(!attachment&&!images.length){const cmd=chatCommand(text);if(cmd){handleChatCommand(cmd);return}}let sentImages=images.slice();let prompt=((text||'Describe the attached images')+(attachment?'\n\nAttached text:\n'+attachment:'' )).slice(0,2000);if(!current){current={id:crypto.randomUUID(),title:(text||'Attachment').slice(0,45),messages:[]};chats.unshift(current)}let history=current.messages.slice(-4).map(m=>({role:m.role,content:m.content.slice(0,2000)}));let b=e.target.querySelector('[type=submit]');controller=new AbortController();b.disabled=true;$('stop').hidden=false;status('Thinking…');add('user',prompt,'',sentImages);let a=add('assistant','');let pending={role:'assistant',content:'',model:'',interrupted:true};current.messages.push({role:'user',content:prompt,images:sentImages},pending);save();list();$('message').value='';attachment='';images=[];$('attachment').hidden=true;
let failed=false,model='',segments=0,continuous=!sentImages.length&&shouldContinue(prompt),requestedMode=$('mode').value,requestedModel='auto';
try{
 while(!controller.signal.aborted){
  const follow=segments>0;
  const payload={message:follow?'Continue with NEW material from the last sentence, progressing the plot or task. Do not repeat or recap. Segment '+(segments+1)+'. Original request: '+prompt.slice(0,900):prompt,mode:requestedMode,model:requestedModel,images:follow?[]:sentImages.map(x=>x.split(',')[1]),history:follow?[{role:'user',content:prompt.slice(0,2000)},{role:'assistant',content:a.content.textContent.slice(-2000)}]:history,continuous};
  let r;
  for(let attempt=0;attempt<5;attempt++){
   r=await fetch('/account/chat-stream',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal});
   if(r.ok)break;
   let err=(await r.json()).error||'Request failed';
   if(!continuous||r.status!==429||attempt===4)throw Error(err);
   status('Waiting for available AI resources…');
   await new Promise((resolve,reject)=>{let t=setTimeout(resolve,4000*(attempt+1));controller.signal.addEventListener('abort',()=>{clearTimeout(t);reject(new DOMException('Stopped','AbortError'))},{once:true})});
  }
  let rd=r.body.getReader(),dec=new TextDecoder(),buf='',done=false;
  while(true){let x=await rd.read();if(x.done)break;buf+=dec.decode(x.value,{stream:true});let lines=buf.split('\n');buf=lines.pop();for(let l of lines){if(!l)continue;let z=JSON.parse(l);if(z.model){model=z.model;a.label.textContent='OrahAI · '+(sentImages.length?'Orah Prism':orahModes[requestedMode]||brandedModel(model))}if(z.phase)status(z.phase);if(z.delta){a.content.textContent+=z.delta;pending.content=a.content.textContent;pending.model=model;scheduleSave();$('chat').scrollTop=$('chat').scrollHeight}if(z.error)throw Error(z.error);if(z.done)done=true}}
  if(!done)throw Error('Response interrupted');
  segments++;
  if(!continuous)break;
  if(segments>=200){status('Safety pause after 200 segments; send Continue to resume');break}
  a.content.textContent+='\n\n';pending.content=a.content.textContent;save();status('Continuing automatically · segment '+(segments+1));await new Promise(r=>setTimeout(r,800));
 }
}catch(e){failed=true;status(e.name==='AbortError'?'Stopped by you':'Response interrupted — use Continue or Retry');if(!a.content.textContent){a.content.textContent=e.name==='AbortError'?'Stopped':e.message;$('message').value=text}}
finally{if(pending.content.trim()){pending.model=sentImages.length?'Orah Prism':(orahModes[requestedMode]||brandedModel(model));actions(a)}pending.interrupted=failed||controller.signal.aborted||segments===0;if(pending.interrupted)resumeActions(a,pending,prompt);if(pending.content)formatAnswer(a);save();list();if(controller.signal.aborted)status('Stopped by you');else if(!failed&&!continuous&&segments>0)status('Ready');controller=null;b.disabled=false;$('stop').hidden=true}};

render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
let mcpSession='',mcpProtocol='2025-03-26',mcpCounter=0;
async function rpc(url,method,params={},token='',session=''){
 let headers={'Content-Type':'application/json','Accept':'application/json, text/event-stream'};if(token)headers.Authorization='Bearer '+token;if(session)headers['Mcp-Session-Id']=session;if(method!=='initialize')headers['MCP-Protocol-Version']=mcpProtocol;
 let body={jsonrpc:'2.0',method,params};if(!method.startsWith('notifications/'))body.id=++mcpCounter;
 const r=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),credentials:'omit',redirect:'error',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('HTTP '+r.status);if(r.status===202||r.status===204)return {};
 const raw=await r.text();let data;if(r.headers.get('Content-Type')?.includes('text/event-stream')){for(const l of raw.split('\n'))if(l.startsWith('data:')){try{const o=JSON.parse(l.slice(5));if(o.id===body.id)data=o}catch{}}}else data=JSON.parse(raw);if(!data||data.error)throw Error(data?.error?.message||'Invalid MCP response');return {result:data.result,session:r.headers.get('Mcp-Session-Id')||session}
}
async function discover(url,token=''){const init=await rpc(url,'initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'OrahAI',version:'1.0'}},token);mcpProtocol=init.result.protocolVersion||'2025-03-26';await rpc(url,'notifications/initialized',{},token,init.session);const x=await rpc(url,'tools/list',{},token,init.session);return x.result.tools||[]}
async function defaultMcp(){try{const t=await discover('/mcp');$('defaultMcp').textContent='Built-in OrahAI MCP · Connected · '+t.length+' tool(s)'}catch{$('defaultMcp').textContent='Built-in MCP · Unavailable'}}
$('mcpSettings').onclick=()=>{closeSidebar();$('mcpDialog').showModal();defaultMcp()};$('closeMcp').onclick=()=>$('mcpDialog').close();
const termuxEndpoint='https://mcp.orahdex.site/mcp';
let verifiedTermuxToken='',termuxDisconnected=false;
function termuxCredential(){return verifiedTermuxToken||($('mcpPreset').value==='termux'?$('mcpToken').value.trim():'')}

const mcpListKey='orah-mcp-connections-v1';
let savedMcp=[];
try{const parsed=JSON.parse(localStorage.getItem(mcpListKey)||'[]');if(Array.isArray(parsed))savedMcp=parsed.filter(x=>x&&typeof x.url==='string'&&typeof x.name==='string');const old=localStorage.getItem('orah-custom-mcp');if(old&&old!==termuxEndpoint&&!savedMcp.some(x=>x.url===old)){const u=new URL(old);if(u.protocol==='https:'&&!u.username&&!u.password)savedMcp.push({url:u.href,name:u.hostname==='api.githubcopilot.com'?'GitHub':u.hostname,auth:'bearer'})}}catch{}
const mcpSessions=new Map();
function persistMcp(){try{localStorage.setItem(mcpListKey,JSON.stringify(savedMcp));localStorage.removeItem('orah-custom-mcp')}catch{}}
function renderMcpList(selected='termux'){const p=$('mcpPreset');p.replaceChildren(new Option('Termux · built-in','termux'));savedMcp.forEach((x,i)=>p.add(new Option(x.name,'saved:'+i)));p.add(new Option('+ Add custom MCP server','custom'));p.value=selected;if(!p.value)p.value='termux'}
function currentMcp(){const v=$('mcpPreset').value;return v.startsWith('saved:')?savedMcp[Number(v.slice(6))]:null}
function showMcpTools(tools){$('mcpTools').replaceChildren();for(const t of tools){const x=document.createElement('p');x.textContent=t.name+' — '+(t.description||'');$('mcpTools').append(x)}}
function loadMcp(){const v=$('mcpPreset').value,x=currentMcp(),built=v==='termux';$('mcpNameLabel').hidden=built;$('mcpName').value=x?.name||'';$('mcpUrl').value=built?termuxEndpoint:x?.url||'';$('mcpUrl').readOnly=built;$('mcpRemove').hidden=!x;const session=x&&mcpSessions.get(x.url);$('mcpToken').value=built?verifiedTermuxToken:session?.token||'';const mode=x?.auth==='none'?'none':'bearer';document.querySelector('input[name=mcpAuth][value="'+mode+'"]').checked=true;syncMcpAuth();showMcpTools(session?.tools||[]);$('mcpStatus').textContent=session?'Connected · '+session.tools.length+' tools discovered':x?'Saved · reconnect to discover tools':'Not tested'}
renderMcpList(savedMcp.length?'saved:0':'termux');persistMcp();loadMcp();
$('mcpPreset').onchange=loadMcp;
$('mcpConnect').onclick=async()=>{const b=$('mcpConnect'),p=$('mcpPreset');b.disabled=true;p.disabled=true;try{const built=p.value==='termux',old=currentMcp(),auth=document.querySelector('input[name=mcpAuth]:checked').value,token=auth==='bearer'?$('mcpToken').value.trim():'';if(auth==='oauth')throw Error('OAuth unavailable');if(auth==='bearer'&&!token)throw Error('Enter a bearer token or select No authentication');const u=new URL(built?termuxEndpoint:$('mcpUrl').value.trim());if(u.protocol!=='https:'||u.username||u.password)throw Error('Enter a valid HTTPS endpoint');$('mcpStatus').textContent='Connecting…';const tools=await discover(built?'/account/termux-mcp':u.href,token);if(built){if(token){verifiedTermuxToken=token;termuxDisconnected=false}}else{const name=$('mcpName').value.trim()||(u.hostname==='api.githubcopilot.com'?'GitHub':u.hostname);const entry={name,url:u.href,auth};let i=old?savedMcp.indexOf(old):savedMcp.findIndex(x=>x.url===u.href);if(i<0)i=savedMcp.length;if(old&&old.url!==u.href)mcpSessions.delete(old.url);savedMcp[i]=entry;mcpSessions.set(u.href,{token,tools});persistMcp();renderMcpList('saved:'+i);loadMcp()}showMcpTools(tools);$('mcpStatus').textContent='Connected · '+tools.length+' tools discovered';$('mcpAuthNote').textContent=token?'Authenticated tool discovery succeeded':'Tool discovery succeeded'}catch(e){$('mcpStatus').textContent='Connection failed: '+e.message}finally{b.disabled=false;p.disabled=false}};
$('mcpDisconnect').onclick=()=>{const x=currentMcp();if(x)mcpSessions.delete(x.url);if($('mcpPreset').value==='termux'){verifiedTermuxToken='';termuxDisconnected=true}$('mcpToken').value='';showMcpTools([]);$('mcpStatus').textContent='Disconnected · saved configuration retained'};
$('mcpRemove').onclick=()=>{const x=currentMcp();if(!x||!confirm('Remove '+x.name+'?'))return;mcpSessions.delete(x.url);savedMcp=savedMcp.filter(y=>y!==x);persistMcp();renderMcpList('custom');loadMcp()};

defaultMcp();

async function termuxChat(prompt){
 if(controller)return;
 const token=termuxCredential();
 if(!token){await publicTermuxCheck(prompt);return}
 const q=prompt.replace(/^@termux\s*/i,'').trim().toLowerCase();
 const names=/^(audit(?: all)?|status|health|check(?: connection)?)$/.test(q)?['ping','server_status','get_battery_status','get_storage_info']:q==='ping'?['ping']:q==='battery'?['get_battery_status']:q==='storage'?['get_storage_info']:[];
 if(!names.length){status('Supported Termux commands: audit all, status, ping, battery, storage');return}
 if(!current){current={id:crypto.randomUUID(),title:prompt.slice(0,45),messages:[]};chats.unshift(current)}
 controller=new AbortController();const send=$('send').querySelector('[type=submit]');send.disabled=true;
 $('message').value='';add('user',prompt);let entry={role:'assistant',content:'',model:'Termux MCP'};current.messages.push({role:'user',content:prompt},entry);const a=add('assistant','',entry.model);save();status('Running authenticated read-only audit…');
 try{const url='/account/termux-mcp';const init=await rpc(url,'initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'OrahAI',version:'1'}},token);mcpProtocol=init.result.protocolVersion;await rpc(url,'notifications/initialized',{},token,init.session);for(const name of names){status('Checking '+name+'…');try{const r=await rpc(url,'tools/call',{name,arguments:{}},token,init.session);let parts=r.result?.content||[];entry.content+=name+': '+(r.result?.isError?'Tool returned error: ':'')+parts.filter(x=>x.type==='text').map(x=>x.text).join('\n')+'\n\n'}catch(e){entry.content+=name+': '+e.message+'\n\n'}a.content.textContent=entry.content;save()}status('Audit finished; see individual results')}catch(e){entry.content+='Connection failed: '+e.message;a.content.textContent=entry.content;status('Audit failed')}finally{actions(a);save();list();controller=null;send.disabled=false;$('chat').scrollTop=$('chat').scrollHeight}
}

function termuxInstallIntent(q){if(/^(?:run on termux|termux setup|setup termux|install development tools)$/i.test(q.trim()))return true;return /^(?:@?termux\s+(?:pkg\s+)?install\b|(?:pkg\s+)?install\b.*\btermux\b)/i.test(q.trim())}
async function installChat(prompt){
 if(!/^(?:@?termux\s+)?(?:pkg\s+)?install\s+(jq|tree|ripgrep|nano|file|nodejs-lts|git|python|curl|openssh|wget|termux-services|zip|unzip)(?:\s+on\s+termux)?$/i.test(prompt))return setupChat(prompt);
 const m=prompt.match(/^(?:@?termux\s+)?(?:pkg\s+)?install\s+([a-z0-9-]+)(?:\s+on\s+termux)?$/i);
 if(!m||!['jq','tree','ripgrep','nano','file','nodejs-lts','git','python','curl','openssh','wget','termux-services','zip','unzip'].includes(m[1].toLowerCase())){
 if(!current){current={id:crypto.randomUUID(),title:'Termux package installation',messages:[]};chats.unshift(current)}
 const answer='Termux is already installed on your device. Choose a package below to preview and approve installation. Protected packages and arbitrary shell commands remain restricted.';
 current.messages.push({role:'user',content:prompt},{role:'assistant',content:answer,model:'Termux package manager'});$('message').value='';render();save();
 const tools=document.createElement('div');tools.className='actions';for(const n of ['jq','tree','ripgrep','nano','file']){const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>installChat('@termux install '+n);tools.append(b)}$('messages').append(tools);status('Choose a package');$('chat').scrollTop=$('chat').scrollHeight;return}
 const token=termuxCredential();if(!token){status('Private installation requires authenticated Termux access');$('mcpDialog').showModal();return}
 const packageName=m[1].toLowerCase();const send=$('send').querySelector('[type=submit]');send.disabled=true;controller=new AbortController();
 try{const call=async approve=>{const r=await fetch('/account/termux-install',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({package:packageName,approve}),signal:controller.signal});const d=await r.json();if(!r.ok)throw Error(d.error||d.status||'Install failed');return d};
 const preview=await call(false);if(!confirm('Approve this package installation?\n'+preview.command))return;
 status('Installing '+packageName+'…');const result=await call(true);
 if(!current){current={id:crypto.randomUUID(),title:prompt.slice(0,45),messages:[]};chats.unshift(current)}
 const answer=packageName+': '+result.status+(result.output?'\n'+result.output:'');current.messages.push({role:'user',content:prompt},{role:'assistant',content:answer,model:'Termux package manager'});$('message').value='';render();save();status(result.status)
 }catch(e){status(e.message)}finally{controller=null;send.disabled=false}
}

function renderSetup(a,m){
 const old=a.row.querySelector('.setupReport');if(old)old.remove();
 const b=document.createElement('div');b.className='setupReport';
 const d=document.createElement('details');d.open=m.setup.state==='Working';const sum=document.createElement('summary');sum.textContent=m.setup.state+' · '+m.setup.seconds+'s';d.append(sum);
 for(const line of m.setup.steps){const p=document.createElement('p');p.textContent=line;d.append(p)}b.append(d);
 const t=document.createElement('table');const head=t.insertRow();for(const x of ['Package','Version','Status']){const th=document.createElement('th');th.textContent=x;head.append(th)}
 for(const x of m.setup.rows){const tr=t.insertRow();for(const v of [x.package,x.version,x.status]){const td=tr.insertCell();td.textContent=v}tr.lastChild.dataset.state=x.status}b.append(t);a.row.insertBefore(b,a.row.querySelector('.actions'));
}
async function setupChat(prompt){
 if(controller)return;
 const token=termuxCredential();if(!token){status('Private installation requires authenticated Termux access');$('mcpDialog').showModal();return}
 if(!current){current={id:crypto.randomUUID(),title:'Termux development setup',messages:[]};chats.unshift(current)}
 const m={role:'assistant',model:'Termux setup',content:'Development tools · authenticated package manager',setup:{state:'Working',seconds:0,steps:[],rows:[]}};
 current.messages.push({role:'user',content:prompt},m);$('message').value='';render();save();
 const send=$('send').querySelector('[type=submit]');send.disabled=true;controller=new AbortController();const start=Date.now();
 const update=(step)=>{if(step)m.setup.steps.push(step);m.setup.seconds=Math.floor((Date.now()-start)/1000);render();save();status(step||m.setup.state)};
 const call=async(packageName,approve=false)=>{const r=await fetch('/account/termux-install',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({package:packageName,approve}),signal:controller.signal});const d=await r.json();if(!r.ok)throw Error(d.error||d.status||'Request failed');return d};
 const tick=setInterval(()=>{m.setup.seconds=Math.floor((Date.now()-start)/1000);const s=$('messages').querySelector('.msg:last-child .setupReport summary');if(s)s.textContent=m.setup.state+' · '+m.setup.seconds+'s'},1000);
 try{update('Checking authenticated Termux connection and package versions');const initial=await call('development-tools');m.setup.rows=initial.packages;update('Package inventory received');const missing=initial.packages.filter(x=>x.status==='Missing');
 if(missing.length&&confirm('Install missing development packages only? '+missing.map(x=>x.package).join(', ')+' — existing packages will not be upgraded or removed.')){
 for(const row of missing){update('Installing '+row.package+' with dependency safety checks');try{const r=await call(row.package,true);row.status=r.status;update(row.package+': '+r.status)}catch(e){row.status='Failed / blocked';update(row.package+': '+e.message)}}
 const verified=await call('development-tools');for(const row of m.setup.rows){const v=verified.packages.find(x=>x.package===row.package);if(v&&v.status==='Ready'){row.version=v.version;row.status='Ready'}else if(row.status!=='Missing')row.status='Failed / blocked'}update('Rechecked installed package versions');
 }else if(missing.length)update('No installation approved');
 m.setup.state=m.setup.rows.every(x=>x.status==='Ready')?'Successfully completed':'Completed with missing packages';
 }catch(e){m.setup.state='Failed';update(e.message)}finally{clearInterval(tick);controller=null;send.disabled=false;update();}}


async function publicTermuxCheck(prompt){
 if(controller)return;
 if(!current){current={id:crypto.randomUUID(),title:prompt.slice(0,45),messages:[]};chats.unshift(current)}
 const send=$('send').querySelector('[type=submit]');controller=new AbortController();send.disabled=true;
 $('message').value='';add('user',prompt);
 const entry={role:'assistant',content:'',model:'MCP connection diagnostic'};
 current.messages.push({role:'user',content:prompt},entry);
 const a=add('assistant','',entry.model);status('Checking live MCP…');
 try{
 const r=await fetch('/account/mcp-health',{cache:'no-store',signal:controller.signal});
 if(!r.ok)throw Error('HTTP '+r.status);
 const d=await r.json();
 entry.content='Public Termux MCP: '+(d.ok?'Connected':'Unavailable')+' (HTTP '+d.http+')\n'+(d.server?'Server: '+d.server+'\n':'')+'Checked at: '+new Date().toISOString()+'\nAdministrator access: not tested by this public diagnostic.';
 }catch(e){entry.content='Termux MCP check failed: '+e.message+'\nAdministrator access not verified.'}
 finally{a.content.textContent=entry.content;a.content.dataset.raw=entry.content;renderMcpStatus(a,entry.content);actions(a);save();list();controller=null;send.disabled=false;status('Diagnostic finished');$('chat').scrollTop=$('chat').scrollHeight}
}

;(()=>{const el=document.getElementById('chatFontSize');if(!el)return;const valid=['8','9','10','11','12','13','16','19','22'];let v='13';try{const saved=localStorage.getItem('orah-chat-font');if(valid.includes(saved))v=saved}catch{}function apply(){document.documentElement.style.setProperty('--orah-chat-font',el.value+'px');try{localStorage.setItem('orah-chat-font',el.value)}catch{}}el.value=v;apply();el.addEventListener('change',apply)})();

;(()=>{
const launch=document.createElement('button');launch.type='button';launch.textContent='AI Diagnostics & QA';document.getElementById('sidebar').append(launch);
const dlg=document.createElement('dialog');dlg.setAttribute('aria-label','AI software diagnostics');document.body.append(dlg);
const title=document.createElement('h2');title.textContent='AI Software Diagnostics';dlg.append(title);
const summary=document.createElement('p');summary.setAttribute('role','status');dlg.append(summary);
const run=document.createElement('button');run.textContent='Run safe tests';const close=document.createElement('button');close.textContent='Close';const exp=document.createElement('button');exp.textContent='Export JSON';dlg.append(run,exp,close);
const output=document.createElement('div');dlg.append(output);dlg.style.cssText='max-width:min(90vw,800px);max-height:85vh;overflow:auto';let results=[];
launch.onclick=()=>dlg.showModal();close.onclick=()=>dlg.close();exp.onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({timestamp:new Date().toISOString(),results},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='orahai-qa.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
run.onclick=async()=>{run.disabled=true;results=[];output.replaceChildren();summary.textContent='Testing…';
function record(feature,test,expected,actual,status,severity='Medium',fix='Inspect and correct the failing behavior'){const r={id:'QA-'+String(results.length+1).padStart(3,'0'),feature,test,expected,actual,status,severity:status==='FAIL'?severity:null,reproduction:test,evidence:actual,recommendedFix:status==='FAIL'?fix:null};results.push(r);const el=document.createElement('p');el.textContent=r.id+' · '+status+' · '+feature+' · '+test+' — '+actual;output.append(el)}
function check(feature,test,expected,fn,severity,fix){try{const actual=fn();record(feature,test,JSON.stringify(expected),JSON.stringify(actual),JSON.stringify(actual)===JSON.stringify(expected)?'PASS':'FAIL',severity,fix)}catch(e){record(feature,test,JSON.stringify(expected),String(e),'FAIL',severity,fix)}}
try{
for(const [name,url] of [['Application','/'],['Models','/account/models'],['Development status','/account/growth']]){try{const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(8000)});record('Diagnostics',name+' GET','HTTP 200','HTTP '+r.status,r.ok?'PASS':'FAIL','High')}catch(e){record('Diagnostics',name,'HTTP 200',String(e),'BLOCKED')}}
check('Data visualisation','Explicit fruit values',[['Apple',40],['Orange',25]],()=>explicitGraph('Graph: Apple 40, Orange 25'));
check('Data visualisation','Negative values',[['A',-2],['B',3]],()=>explicitGraph('Graph: A -2, B 3'),'High','Support signed data and reject negative pie values explicitly');
check('Data visualisation','Single category',[['A',1]],()=>explicitGraph('Graph: A 1'));
check('Data visualisation','Zero and decimals',[['A',0],['B',0.25]],()=>explicitGraph('Graph: A 0, B 0.25'));
const table=(rows)=>{const t=document.createElement('table');for(const row of rows){const tr=t.insertRow();for(const value of row)tr.insertCell().textContent=value}return t};
check('Data visualisation','Pie legend percentages',['A — 25.00%','B — 75.00%'],()=>Array.from(numericChart(table([['Name','Value'],['A','1'],['B','3']]),true).lastChild.children).map(x=>x.textContent));
check('Data visualisation','Currency values produce chart',true,()=>!!numericChart(table([['Name','USD'],['A','$12.50'],['B','$5.00']])),'High','Parse currency with explicit units');
check('Data visualisation','Mixed magnitude units preserve ratio',true,()=>{const c=numericChart(table([['Name','Value'],['A','1 billion'],['B','1 million']]));return c?.children[2]?.lastChild?.firstChild?.style.width!==c?.children[3]?.lastChild?.firstChild?.style.width},'High','Normalize magnitude units before plotting');
check('Forms','Prompt input maximum',2000,()=>document.getElementById('message').maxLength);
check('Accessibility','Composer has explicit accessible label',true,()=>{const e=document.getElementById('message');return !!(e.getAttribute('aria-label')||e.labels?.length)});
for(const feature of ['Core AI','Typography','UI components','Responsive design','Accessibility assistive technology','Performance and reliability','Export and sharing','Edge cases beyond fixtures','Other chart types'])record(feature,'Full behavioral suite','Observed behavior','Requires additional browser or model tests','NOT TESTED');
}finally{const p=results.filter(x=>x.status==='PASS').length,f=results.filter(x=>x.status==='FAIL').length;summary.textContent=p+' PASS · '+f+' FAIL · '+(results.length-p-f)+' NOT TESTED/BLOCKED. No overall score until coverage is sufficient.';run.disabled=false}};
})();

function termuxConnectionIntent(text){
 const t=text.trim().replace(/[.!?]+$/,'').trim();
 if (/\b(?:termux|mcp)\b/i.test(t) && /\b(?:connection|connectivity|connected|endpoint|reachable|online|status)\b/i.test(t) && !/\b(?:install|delete|remove|disable|restart|configure|change|token|password|secret|bearer|explain|tutorial|how to|connect to)\b/i.test(t)) return true;

 return /^(?:(?:please\s+)?(?:test|check|verify|retest)\s+(?:the\s+|my\s+)?termux(?:\s+mcp)?(?:\s+(?:connection|connectivity|status))?|(?:is\s+)?(?:my\s+)?termux(?:\s+mcp)?\s+(?:connected|online|working|available|connection status|connection|reachable|up)(?:\s+now)?|(?:is\s+)?(?:the\s+)?mcp\s+(?:connected|online|working|reachable)|(?:check|test|verify)\s+(?:the\s+)?mcp\s+connection)$/i.test(t);
}

function renderMcpStatus(a,raw){
 const match=raw.match(/^Public Termux MCP: (Connected|Unavailable) \(HTTP (\d+)\)/);
 if(!match&&!raw.startsWith('Termux MCP check failed:'))return false;
 const ok=!!match&&match[1]==='Connected'&&Number(match[2])>=200&&Number(match[2])<300;
 const card=document.createElement('section');card.setAttribute('aria-label','MCP diagnostic result');card.style.cssText='border:1px solid '+(ok?'#286849':'#895b36')+';border-radius:16px;padding:16px;background:#101713;display:grid;gap:12px';
 const heading=document.createElement('strong');heading.style.cssText='font-size:1.35em;color:'+(ok?'#65e69c':'#ffc078');heading.textContent=ok?'✓ Successfully connected':'⚠ Connection not verified';card.append(heading);
 const add=(label,value,good=false)=>{const row=document.createElement('div');row.style.cssText='display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;border-top:1px solid #ffffff18;padding-top:8px';const l=document.createElement('span');l.textContent=label;const v=document.createElement('strong');v.textContent=value;if(good)v.style.color='#65e69c';row.append(l,v);card.append(row)};
 add('Public Termux MCP',ok?'✓ Connected':'Unavailable',ok);
 if(match)add('HTTP response',match[2]+(ok?' OK':''),ok);
 const server=raw.match(/^Server: (.+)$/m);if(server)add('Server',server[1]);
 const time=raw.match(/^Checked at: (.+)$/m);if(time)add('Checked at',time[1]);
 add('Administrator access','Not verified');
 if(!ok){const note=document.createElement('p');note.textContent=raw;card.append(note)}
 a.content.replaceChildren(card);return true;
}

function syncMcpAuth(){
 const mode=document.querySelector('input[name=mcpAuth]:checked').value;
 $('mcpTokenLabel').hidden=mode!=='bearer';
 if(mode!=='bearer')$('mcpToken').value='';
 $('mcpAuthNote').textContent=mode==='oauth'?'OAuth provider authorization is not available yet.':mode==='none'?'For public servers only.':'No token required for public status. Private token is not displayed.';
 $('mcpConnect').disabled=mode==='oauth';
}
document.querySelectorAll('input[name=mcpAuth]').forEach(r=>r.addEventListener('change',syncMcpAuth));
syncMcpAuth();
new MutationObserver(()=>{const e=$('mcpStatus');e.style.color=/^(✓ )?Connected/.test(e.textContent)?'#65e69c':e.textContent.startsWith('Connection failed')?'#ffc078':''}).observe($('mcpStatus'),{childList:true,characterData:true,subtree:true});

async function refreshTermuxIndicator(){
 if($('mcpPreset').value!=='termux')return;
 const e=$('mcpStatus');if(termuxDisconnected){e.textContent='Disconnected';return}if(verifiedTermuxToken){e.textContent='Connected · Authenticated Termux session';return}e.textContent='Checking public Termux MCP…';
 try{const r=await fetch('/account/mcp-health',{cache:'no-store'});const d=await r.json();
 if($('mcpPreset').value!=='termux')return;
 e.textContent=r.ok&&d.ok?'Public endpoint reachable · HTTP '+d.http:'Public Termux MCP unavailable';
 e.style.color=r.ok&&d.ok?'#65e69c':'#ffc078';
 }catch{if($('mcpPreset').value==='termux')e.textContent='Connection not verified'}
}
const mcpDialogEl=$('mcpDialog');
new MutationObserver(()=>{if(mcpDialogEl.open)refreshTermuxIndicator()}).observe(mcpDialogEl,{attributes:true,attributeFilter:['open']});
$('mcpPreset').addEventListener('change',refreshTermuxIndicator);
$('mcpToken').placeholder='Enter private token if required';
$('mcpToken').addEventListener('input',()=>{$('mcpAuthNote').textContent=$('mcpToken').value?'Token entered · not yet verified':'No token entered · public status is separate'});


