const folders=['Aplicações','Logo','Manual da marca','Papelaria','Redes sociais'],sub=[['Papéis de parede','Aplicações gerais','Texturas'],[],[],['Camiseta','Cartão de visita','Crachá'],['Posts','Reels','Carrosséis','Stories']],symbols=['wallpaper','swatch-book','book-open','shirt','instagram'],types=['Feed','Reels','Vídeo','Story','Carrossel'],typeIcon=['image','clapperboard','video','circle-play','layers-3'],pages=['Dashboard','Nova publicação','Fila de publicação','Biblioteca','Identidade visual',...folders,'Cronograma'],pageIcons=['layout-dashboard','plus','list-ordered','images','grid-2x2',...symbols,'calendar-days'],art=nav.innerHTML
let data={assets:[],queue:[],colors:['#071632','#142E50','#5085AE','#FF8027','#FFB673','#FFFFFF'],guide:''},rev='',ready=false,connected=false,stamp='',folder='',subdir='',editing=null,chosen=null,busy=false
const btn=(t,f,i='',c='')=>'<button class="'+c+'" onclick="'+f+'">'+(i?icon(i):'')+t+'</button>',close=()=>modal.close(),uid=()=>crypto.randomUUID(),byId=id=>data.assets.find(a=>a.id===id),job=id=>data.queue.find(q=>q.id===id),statusLabel=()=>connected?(account?.name||'Rision Solar')+' · Atualizado às '+stamp+sourceWarning:(account?(sourceWarning?'Meta'+sourceWarning:'Sincronizando'):'Instagram e Facebook · Sem sincronização'),select=(id,values,v)=>'<select id="'+id+'">'+values.map((s,i)=>'<option value="'+i+'" '+(v===i?'selected':'')+'>'+s+'</option>').join('')+'</select>',empty=(t,i='folder-open')=>'<div class="empty">'+icon(i)+t+'</div>',br=t=>new Date(t).toLocaleString('pt-BR',{timeZone:'America/Recife',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}),local=t=>new Date(+new Date(t)-10800000).toISOString().slice(0,16),when=s=>Date.parse(s+'-03:00')
function tick(){$('#time').textContent=new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Recife'})}tick();setInterval(tick,15000)
modal.onclose=()=>document.body.append($('#toast'))
function toggleMenu(){document.body.classList.toggle(innerWidth>930?'v17-collapsed':'open')}
function navAction(event,i){
 const compact=document.body.classList.contains('v17-collapsed')
 if(!i||i===3||compact||!event.currentTarget.parentElement.open){
 event.preventDefault()
 if(compact&&i)document.body.classList.remove('v17-collapsed')
 go([0,2,4,10][i])
 }
}
document.addEventListener('click',e=>{if(!e.target.closest('#side,#menu'))document.body.classList.remove('open')})
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('open')})
window.addEventListener('resize',()=>{if(innerWidth<=930)document.body.classList.remove('v17-collapsed');else document.body.classList.remove('open')})
function menu(){
 nav.innerHTML=[0,1,3,2].map(i=>{let s=['Visão geral','Publicações','Identidade visual','Cronograma'][i],active=i===0?page===0:i===1?page>0&&page<4:i===3?page===10:(page>=4&&page<10)||page===11;return '<details class="v16-navbox" '+(active?'open':'')+'><summary title="'+s+'" onclick="navAction(event,'+i+')"><span class="sv410-group-icon">'+icon(['layout-dashboard','send','palette','calendar-days'][i])+'</span><span class="sv410-group-label">'+s+'</span>'+(i&&i!==3?'<span class="sv410-group-chevron">'+icon('chevron-right')+'</span>':'')+'</summary>'+(i&&i!==3?'<div class="v16-navlinks">'+(i===1?[2,1]:[4,5,6,7,8,9]).map(j=>btn(j===4?'Visão da marca':j>=5?esc(directory(folders[j-5]).name):pages[j],'go('+j+')',j>=5?directory(folders[j-5]).symbol:pageIcons[j],'nav-item '+(page===j?'selected':''))).join('')+(i===2?folderMenu():'')+'</div>':'')+'</details>'}).join('')+art
 $('#count').textContent=data.queue.filter(q=>q.stage!==3).length||''
}
function go(n=0,dir=''){if(n===3){n=9;dir=''}if(modal.open)close();page=n;folder=n===11?dir.split('/')[0]:folders[n-5]||'';subdir=n===11?dir.split('/').slice(1).join('/'):dir;if(folder==='Redes sociais')subdir=canonicalMediaPath(folder+'/'+subdir).split('/').slice(1).join('/');document.body.classList.remove('open');if(innerWidth<=930)document.body.classList.remove('v17-collapsed');menu();main.oninput=null;if(!n)dashboard();else if(n===1)editor();else if(n===2)board();else if(n===3)library();else if(n===10)calendarPage();else brand();window.scrollTo(0,0)}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();searchBox()}})
function searchBox(){show('Buscar','<br><input id="query" placeholder="Arquivo ou legenda"><div id="hits"></div>');let input=$('#query');input.oninput=()=>{$('#hits').innerHTML=[...data.assets.map(a=>[a.name,"view('"+a.id+"')",'files']),...data.queue.map(q=>[q.caption||types[q.type],"edit('"+q.id+"')",'calendar-days'])].filter(([s])=>s.toLowerCase().includes(input.value.toLowerCase())).slice(0,15).map(([s,f,i])=>btn(esc(s.slice(0,44)),f,i,'wide')).join('')||empty('Nenhum resultado','search')};input.oninput();input.focus()}
async function request(path,opts={}){let r=await fetch('/api/'+path,{...opts,headers:{'X-Rision':'1',...(path.startsWith('supabase/')?{}:{'X-Rision-Workspace':cloudUser||'legacy'}),...opts.headers}});if(!r.ok)throw Error((await r.json()).error||'Não foi possível concluir.');return r.json()}
let saved=''
async function persist(){try{if(!ready)throw Error('Armazenamento indisponível. Recarregue a página.');let body=JSON.stringify(unifyVideoFolders(data)),r=await request('state',{method:'PUT',body,headers:{version:rev}});rev=r.version;saved=body;menu();return true}catch(e){if(saved)data=JSON.parse(saved);toast(e.message);return false}}

function media(a,play=false){if(!a)return '';let url=esc(a.url);if(a.kind.startsWith('video/'))return '<video '+(play?'controls':'muted preload="metadata"')+' playsinline src="'+url+'#t=0.1"></video>';if(/^image\/(jpeg|png|webp|avif|gif)$/.test(a.kind))return '<img loading="lazy" alt="'+esc(a.name)+'" src="'+url+'">';return '<div class="media">'+icon('file-text')+'</div>'}
const visual=a=>/^(image\/(jpeg|png|webp|avif|gif)|video\/(mp4|webm|quicktime))$/.test(a.kind)
function gallery(items,pick=false){return items.length?'<div class="gallery">'+items.map(a=>'<div class="file"><button style="width:100%;display:block;padding:0;border:0;text-align:left" onclick="'+(pick?'choose':'view')+'(\''+a.id+'\')">'+media(a)+'<span class="caption">'+esc(a.name)+'</span></button>'+(pick?'':'<div class="actions"><a download="'+esc(a.name)+'" href="'+esc(a.url)+'">Baixar</a>'+(visual(a)?btn('Usar',"choose('"+a.id+"')",'send'):'')+'</div>')+'</div>').join('')+'</div>':empty('Nenhum arquivo nesta pasta')}
function view(id){let a=byId(id);show('Arquivo','<div class="previewBox">'+media(a,true)+'</div><p style="overflow-wrap:anywhere">'+esc(a.name)+'</p><div class="actions"><a href="'+esc(a.url)+'" download="'+esc(a.name)+'">Baixar</a>'+btn('Mover',"moveFile('"+id+"')",'folders')+btn('Copiar link',"copyLink('"+id+"')",'copy')+(a.kind.startsWith('image/')?btn('Enviar ao Canva',"toCanva('"+id+"')",'image'):'')+btn('Excluir',"erase('"+id+"')",'trash-2')+'</div><p>Link privado · Abrir o <a href="https://www.canva.com/" target="_blank" rel="noopener">Canva</a>.</p>')}
async function copyLink(id){try{await navigator.clipboard.writeText(location.origin+byId(id).url);toast('Link privado copiado')}catch{toast('Cópia indisponível no navegador.')}}
async function erase(id){if(data.queue.some(q=>mediaIds(q).includes(id)))return toast('Arquivo em uso na fila.');if(!confirm('Excluir o arquivo?'))return;let a=byId(id);data.assets=data.assets.filter(x=>x!==a);if(await persist()){if(chosen===id)chosen=null;draft.assets=mediaIds(draft).filter(x=>x!==id);go(page,page===11?currentPath():subdir);await request(a.url.slice(5),{method:'DELETE'})}}
const igFolders={0:'Posts',1:'Reels',3:'Stories',4:'Carrosséis'}
function mediaIds(q){return Array.isArray(q?.assets)?[...new Set(q.assets.filter(Boolean))]:q?.asset?[q.asset]:[]}
function selectedIds(){return mediaIds({...draft,asset:chosen})}
function formatOptions(n){return n?[[0,'Foto'],[2,'Vídeo']]:[[0,'Feed'],[1,'Reels'],[4,'Carrossel'],[3,'Story']]}
function validType(n,t){return formatOptions(n).some(([i])=>i===t)?t:n?0:t===2?1:0}
function matchesFormat(a,n,t){if(!a||!visual(a))return false;return [1,2].includes(t)?a.kind.startsWith('video/'):[0,4].includes(t)?a.kind.startsWith('image/'):true}
function libraryItems(n,t){
 const paths=['Redes sociais/'+igFolders[t]]
 return data.assets.filter(a=>matchesFormat(a,n,t)&&(n||paths.includes(filePath(a))))
}
function setSelected(ids){draft.assets=[...new Set(ids)].slice(0,draft.type===4?10:1);chosen=draft.asset=draft.assets[0]||null}
async function upload(pick=false){
 if(pick)readDraft()
 const n=draft.n||0,t=validType(n,draft.type),prior=pick&&t===4&&modal.open?[...new Set([...selectedIds(),...pickerSelection])]:selectedIds()
 let input=document.createElement('input');input.type='file';input.multiple=!pick||t===4
 if(pick||page<=3)input.accept=pick?([1,2].includes(t)?'video/mp4,video/quicktime,video/webm':[0,4].includes(t)?'image/jpeg,image/png,image/webp':'image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm'):'image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm'
 let cat=pick&&!n?'Redes sociais':page>=5?folder:'Posts',dir=pick&&!n?igFolders[t]:subdir
 input.onchange=async()=>{if(!input.files.length)return
 try{
 const files=Array.from(input.files)
 if(pick&&t===4&&prior.length+files.length>10)throw Error('O carrossel permite até 10 imagens.')
 if(pick&&files.some(f=>!matchesFormat({kind:f.type},n,t)))throw Error('Escolha arquivos compatíveis com o formato.')
 if(files.some(f=>f.size>90000000||!f.size))throw Error('Use arquivos de até 90 MB.')
 const ids=[]
 for(let f of files){toast('Enviando '+f.name);let {url}=await request('upload',{method:'POST',body:f});const id=uid();data.assets.unshift({url,id,kind:f.type,name:f.name,cat,dir});ids.push(id);if(!await persist())return}
 toast('Arquivos salvos');if(pick){setSelected(t===4?[...prior,...ids]:ids);go(1)}else refreshDirectory()
 }catch(e){toast(e.message)}};input.click()
}
function library(){directoryPage()}
function choose(id){
 const a=byId(id);if(!a)return
 if(page===1)readDraft();else{draft={n:0,type:0};editing=null;chosen=null;const match=Object.entries(igFolders).find(([k,v])=>filePath(a)==='Redes sociais/'+v);draft.type=match?+match[0]:a.kind.startsWith('video/')?1:0}
 if(!matchesFormat(a,draft.n||0,draft.type))return toast('Mídia incompatível com o formato.')
 if(draft.type!==4&&chosen!==id)draft.altTexts=[];setSelected(draft.type===4?[...selectedIds(),id]:[id]);go(1)
}
let pickerSelection=[]
function picker(){
 readDraft();const n=draft.n||0,t=validType(n,draft.type);pickerSelection=selectedIds().filter(id=>libraryItems(n,t).some(a=>a.id===id));renderPicker()
}
function renderPicker(){
 const n=draft.n||0,t=validType(n,draft.type),items=libraryItems(n,t),multi=t===4
 show('Biblioteca · '+(formatOptions(n).find(([i])=>i===t)?.[1]||'Mídia'),'<p class="muted">'+(n?'Arquivos compatíveis':esc('Redes sociais / '+igFolders[t]))+(multi?' · Selecione de 2 a 10 imagens na ordem desejada.':' · Escolha um arquivo.')+'</p><div class="actions">'+btn('Enviar do dispositivo','upload(true)','upload')+(multi?btn('Usar '+pickerSelection.length+' selecionadas','confirmPicker()','check','primary'):'')+'</div><div class="publicationPicker">'+(items.length?items.map(a=>{const order=pickerSelection.indexOf(a.id);return '<button type="button" class="pickerTile" aria-pressed="'+(order>=0)+'" onclick="pickMedia(\''+a.id+'\')">'+media(a)+'<span>'+esc(a.name)+'</span>'+(order>=0?'<b class="pickIndex">'+(order+1)+'</b>':'')+'</button>'}).join(''):empty('Nenhum arquivo compatível nesta pasta.','folder-open'))+'</div>')
}
function pickMedia(id){
 if(draft.type!==4)return choose(id)
 const pos=pickerSelection.indexOf(id)
 if(pos>=0)pickerSelection.splice(pos,1);else if(pickerSelection.length<10)pickerSelection.push(id);else return toast('Limite de 10 imagens.')
 renderPicker()
}
function confirmPicker(){if(pickerSelection.length<2)return toast('Escolha pelo menos duas imagens.');const prev=selectedIds(),alt=draft.altTexts||[];draft.altTexts=pickerSelection.map(id=>alt[prev.indexOf(id)]||'');setSelected(pickerSelection);go(1)}
function reorderMedia(i,d){readDraft();const ids=selectedIds();if(i+d<0||i+d>=ids.length)return;[ids[i],ids[i+d]]=[ids[i+d],ids[i]];const a=draft.altTexts||[];[a[i],a[i+d]]=[a[i+d],a[i]];draft.altTexts=a;setSelected(ids);editor()}
function removeMedia(i){readDraft();const ids=selectedIds();ids.splice(i,1);draft.altTexts?.splice(i,1);setSelected(ids);editor()}
function appearanceMode(){return localStorage.getItem('marketingAppearance')==='rision'?'rision':'solarviewer'}
function themeForAppearance(mode){const t=localStorage.getItem('marketingTheme:'+mode);return t==='light'||t==='dark'?t:mode==='solarviewer'?'dark':'light'}
function applyAppearance(mode=appearanceMode()){
 const root=document.documentElement,solar=mode==='solarviewer'
 root.dataset.appearance=mode
 root.dataset.theme=themeForAppearance(mode)
 root.dataset.accent=solar?'purple':'amber'
 const logo=$('.rision-lockup img'),art=$('.railBottom img')
 if(logo)logo.src=solar?'rision-solar-purple.svg':'rision-solar.svg'
 if(art)art.src=solar?'marketing-purple.svg':'marketing.svg'
 if(typeof colors!=='undefined'){colors[0]=solar?'#a86cff':'#ff7b26';colors[1]=solar?'#818cf8':'#347cf1';colors[2]=solar?'#c4b5fd':'#8ebbe9'}
 themeSwitch(false)
}
function appearancePanel(){
 const current=appearanceMode(),mode=document.documentElement.dataset.theme
 show('Configurações de aparência','<div class="appearanceChoices">'+[['solarviewer','SolarViewer CRM','Roxo e grafite','#a86cff','#101622'],['rision','Rision Marketing','Laranja e azul-marinho','#ff9546','#11233b']].map(([k,label,desc,c,bg])=>'<button class="appearanceChoice" aria-pressed="'+(current===k)+'" onclick="setAppearance(\''+k+'\')"><div class="appearanceMock" style="--mock-accent:'+c+';--mock-side:'+bg+'"><span></span><div><b></b><i></i><i></i></div></div><span class="appearanceName"><strong>'+label+'</strong>'+(current===k?icon('check-circle'):'')+'</span><small>'+desc+'</small></button>').join('')+'</div><div class="appearanceMode"><h3>Modo de exibição</h3><div class="appearanceModeOptions">'+['light','dark'].map(t=>'<button aria-pressed="'+(mode===t)+'" onclick="setAppearanceTheme(\''+t+'\')">'+icon(t==='dark'?'moon':'sun')+(t==='dark'?'Escuro':'Claro')+'</button>').join('')+'</div></div><p class="muted">Preferências por navegador. A identidade e os arquivos da marca não mudam.</p>')
}
function setAppearanceTheme(theme){
 if(!['light','dark'].includes(theme))return
 localStorage.setItem('marketingTheme:'+appearanceMode(),theme)
 applyAppearance();appearancePanel()
}
function setAppearance(mode){
 if(!['solarviewer','rision'].includes(mode))return
 localStorage.setItem('marketingAppearance',mode)
 applyAppearance(mode)
 appearancePanel()
}
applyAppearance()
function brand(){
 if(page===4){main.innerHTML=heading('Identidade visual','Rision Solar',btn('Exportar','exportDialog()','cloud-download')+btn('Nova pasta','addFolder()','folder-plus','primary'))+'<article><div class="row between"><h2>Paleta de cores</h2>'+btn('Nova cor','addColor()','plus','link')+'</div><div class="swatches">'+data.colors.map((c,i)=>'<div><button class="colorChip" aria-label="Editar cor '+esc(c)+'" style="background:'+esc(c)+'" onclick="addColor('+i+')"></button><div class="row">'+btn(c.toUpperCase(),'copyColor('+i+')','copy')+btn('','color('+i+')','x')+'</div></div>').join('')+'</div></article><br><h2>Materiais da marca</h2>'+folderCards('')+'<article><details><summary>Orientações da marca</summary><textarea id="guide" placeholder="Tipografia e tom de voz">'+esc(data.guide)+'</textarea>'+btn('Salvar',"saveGuide()",'check')+'</details></article>';return}
 directoryPage()
}
async function saveGuide(){data.guide=$('#guide').value;if(await persist())toast('Orientações salvas')}
async function color(i,v){if(v)data.colors[i]=v;else if(confirm('Excluir esta cor?'))data.colors.splice(i,1);await persist();brand()}

async function copyColor(i){try{await navigator.clipboard.writeText(data.colors[i].toUpperCase());toast('Cor copiada')}catch{toast('Não foi possível copiar.')}}
let draft={}
chosen=draft.asset;editing=draft.id
function readDraft(){if(!$('#caption'))return;draft={editorialSlot:draft.editorialSlot,editorialDate:draft.editorialDate,asset:chosen,assets:selectedIds(),id:editing,n:+$('#network').value,type:+$('#format').value,caption:$('#caption').value,time:$('#when')?.value||'',musicTrack:$('#musicTrack')?.value.trim()||'',useAI:$('#useAI')?.checked??true,tone:$('#captionTone')?.value||'profissional',captionLength:$('#captionLength')?.value||'media',captionContext:$('#captionContext')?.value||'',shareToFeed:$('#shareToFeed')?.checked??true,locationId:$('#locationId')?.value.trim()||'',collaborators:$('#collaborators')?.value.trim()||'',thumbOffset:$('#thumbOffset')?.value||'',altTexts:Array.from(document.querySelectorAll('[data-alt-index]')).map(el=>el.value)};localStorage.setItem(workKey('composer'),JSON.stringify(draft))}
function reset(){draft={};editing=chosen=null;localStorage.removeItem(workKey('composer'))}
function edit(id){let q=job(id);if(!q)return;if([3,4].includes(q.stage)||q.remote||q.container&&q.stage===2)return show(q.stage===2?'Agendado na rede':'Publicação','<p>'+esc(q.caption)+'</p><p>'+esc(q.note||'')+'</p>'+btn('Duplicar',"duplicate('"+id+"')",'copy'));draft={...q};editing=id;chosen=q.asset;go(1)}
function duplicate(id){draft={...job(id),time:''};editing=null;chosen=draft.asset;go(1)}
function igHandles(raw){return [...new Set(String(raw||'').split(/[\s,;]+/).filter(Boolean).map(x=>x.replace(/^@/,'')))]}
function igOptions(q,childIndex=null){
 const out={}
 if(q.n||q.type===3)return out
 if(childIndex!==null){const alt=q.altTexts?.[childIndex]?.trim();if(alt)out.alt_text=alt.slice(0,1000);return out}
 if(/^\d+$/.test(q.locationId||''))out.location_id=q.locationId
 const handles=igHandles(q.collaborators);if(handles.length)out.collaborators=JSON.stringify(handles)
 if(q.type===0&&q.altTexts?.[0]?.trim())out.alt_text=q.altTexts[0].trim().slice(0,1000)
 if(q.type===1&&q.thumbOffset!==''&&q.thumbOffset!=null&&Number.isFinite(+q.thumbOffset)&&+q.thumbOffset>=0)out.thumb_offset=String(Math.round(+q.thumbOffset*1000))
 return out
}
function publicationOptions(){
 if(draft.n||draft.type===3)return ''
 const ids=selectedIds()
 return '<details class="advancedPublish"><summary>'+icon('settings')+' Personalização do Instagram <small>Opcional</small></summary><div class="advancedGrid"><div><label for="locationId">Localização (ID Meta)</label><input id="locationId" inputmode="numeric" maxlength="30" placeholder="Opcional · ID do local" value="'+esc(draft.locationId)+'"><small>Use o ID de uma página/local válido da Meta.</small></div><div><label for="collaborators">Colaboradores</label><input id="collaborators" maxlength="180" placeholder="@perfil, @parceiro" value="'+esc(draft.collaborators)+'"><small>Convites dependem da aceitação e elegibilidade na rede.</small></div>'+(draft.type===1?'<div><label for="thumbOffset">Capa do Reel · segundo do vídeo</label><input id="thumbOffset" type="number" min="0" step="0.1" placeholder="Automática" value="'+esc(draft.thumbOffset)+'"><small>Escolha o quadro do vídeo usado como miniatura.</small></div>':'')+'</div>'+([0,4].includes(draft.type)?ids.map((id,i)=>'<label for="alt'+i+'">Texto alternativo'+(draft.type===4?' · imagem '+(i+1):'')+'</label><input id="alt'+i+'" data-alt-index="'+i+'" maxlength="1000" placeholder="Descreva a imagem para acessibilidade" value="'+esc(draft.altTexts?.[i])+'">').join(''):'')+'<p class="muted">Todos os campos são opcionais. Deixe em branco para publicar sem ajustes.</p></details>'
}
function musicOptions(){
 if(draft.n||![0,3,4].includes(draft.type))return ''
 return '<details class="advancedPublish musicOptions" '+(draft.musicTrack?'open':'')+'><summary>'+icon('music')+' Música <small>Opcional · finalizar no Instagram</small></summary><label for="musicTrack">Música desejada</label><input id="musicTrack" maxlength="150" placeholder="Nome da música e artista" value="'+esc(draft.musicTrack)+'"><p class="muted">A API não anexa músicas do catálogo a este formato. Prepare o conteúdo aqui e adicione a faixa no aplicativo do Instagram.</p><div class="actions">'+btn('Preparar com música','prepareMusic()','music','link')+'</div></details>'
}
async function prepareMusic(){
 readDraft()
 const ids=selectedIds(),assets=ids.map(byId).filter(Boolean)
 if(!draft.musicTrack)return toast('Informe a música desejada.')
 if(!assets.length||draft.type===4&&assets.length<2)return toast('Selecione as mídias da publicação.')
 if(busy)return
 const q={...draft,id:editing||uid(),stage:0,server:false,native:false,note:'Música · finalizar no Instagram'}
 if(editing&&[2,4].includes(job(editing)?.stage))return toast('Use um rascunho para preparar a música, sem alterar envios em andamento.')
 data.queue=data.queue.filter(x=>x.id!==q.id);data.queue.push(q)
 busy=true
 try{if(!await persist())return;editing=q.id;draft.id=q.id;localStorage.setItem(workKey('composer'),JSON.stringify(draft));show('Finalizar com música','<p><b>'+esc(q.musicTrack)+'</b></p><p>Baixe as mídias na ordem abaixo, copie a legenda e adicione a música no Instagram. O conteúdo foi salvo como rascunho e não será enviado automaticamente.</p><div class="musicDownloads">'+assets.map((a,i)=>'<a class="musicDownload" href="'+esc(a.url)+'" download="'+esc(a.name)+'">'+icon('download')+'<span>'+(i+1)+'. '+esc(a.name)+'</span></a>').join('')+'</div><div class="actions">'+btn('Copiar legenda','copyMusicCaption()','copy')+'<a class="musicOpen" href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">Abrir Instagram</a></div>')}finally{busy=false}
}
async function copyMusicCaption(){try{await navigator.clipboard.writeText(draft.caption||'');toast('Legenda copiada.')}catch{toast('Copie a legenda diretamente no editor.')}}
function editor(){
 draft.n=draft.n||0;draft.type=validType(draft.n,draft.type)
 setSelected(selectedIds().filter(id=>matchesFormat(byId(id),draft.n,draft.type)))
 const ids=selectedIds(),a=byId(ids[0]),scheduled=!!draft.time,multi=draft.type===4
 const formats=formatOptions(draft.n)
 main.innerHTML=heading(editing?'Editar publicação':'Nova publicação','Planeje e publique seus conteúdos em um só lugar.',btn('Limpar','reset();editor()','x'))+
 '<div class="grid composer publicationComposer"><article><div class="composerStep"><span>01</span><div><h2>Conteúdo</h2><p>Escolha a rede e o formato</p></div></div><div class="row"><div class="field"><label for="network">Rede social</label>'+select('network',net,draft.n)+'</div></div><label for="format">Formato</label><select id="format" class="formatSelect">'+formats.map(([k,label])=>'<option value="'+k+'" '+(k===draft.type?'selected':'')+'>'+label+'</option>').join('')+'</select><div class="formatCards">'+formats.map(([k,label])=>'<button type="button" class="formatCard" aria-pressed="'+(k===draft.type)+'" onclick="changeFormat('+k+')">'+icon(typeIcon[k])+'<b>'+label+'</b><small>'+({0:'1 imagem',1:'1 vídeo',2:'1 vídeo',3:'1 mídia',4:'2–10 imagens'})[k]+'</small></button>').join('')+'</div>'+
 '<div class="mediaActions">'+btn(ids.length?'Escolher outras mídias':'Escolher da biblioteca','picker()','images','drop')+btn('Enviar arquivo','upload(true)','upload','drop')+'</div>'+
 (ids.length?'<div class="selectedMedia">'+ids.map((id,k)=>'<div class="selectedItem">'+media(byId(id))+'<span><b>'+(k+1)+'.</b> '+esc(byId(id)?.name)+'</span>'+(multi?btn('↑','reorderMedia('+k+',-1)')+btn('↓','reorderMedia('+k+',1)'):'')+btn('','removeMedia('+k+')','x')+'</div>').join('')+'</div>':'')+
 '<div class="composerStep"><span>02</span><div><h2>Legenda e ajustes</h2><p>Personalize a comunicação</p></div></div><div id="captionArea"><div class="row between"><label for="caption">Legenda</label>'+'<button type="button" id="suggestCaption" class="link ai" onclick="suggest(true)">'+icon('sparkles')+'<span>Sugerir legenda</span></button>'+'</div><div class="captionOptions"><label class="aiToggle aiSwitch"><input type="checkbox" role="switch" id="useAI" '+(draft.useAI!==false?'checked':'')+'><span class="switchTrack" aria-hidden="true"></span><span>Usar IA</span></label><select id="captionTone" aria-label="Tom da legenda">'+['profissional','educativo','comercial','descontraído'].map(t=>'<option '+(draft.tone===t?'selected':'')+'>'+t+'</option>').join('')+'</select><select id="captionLength" aria-label="Tamanho da legenda">'+[['curta','Curta'],['media','Média'],['longa','Longa']].map(([v,label])=>'<option value="'+v+'" '+((draft.captionLength||'media')===v?'selected':'')+'>'+label+'</option>').join('')+'</select></div><input id="captionContext" maxlength="300" placeholder="Contexto extra (opcional para fotos; descreva o vídeo)" value="'+esc(draft.captionContext)+'"><textarea id="caption" maxlength="2200" placeholder="Escreva sua legenda ou gere uma sugestão…">'+esc(draft.caption)+'</textarea><div class="row between muted"><span id="generation" role="status"></span><span id="captionCount"></span></div><button type="button" id="captionCheck" class="link" onclick="checkCaptionAI()">Testar IA</button></div>'+
 (draft.type===1?'<label class="aiToggle"><input type="checkbox" id="shareToFeed" '+(draft.shareToFeed!==false?'checked':'')+'> Exibir Reel também no feed</label>':'')+
 publicationOptions()+musicOptions()+ '<div class="composerStep"><span>03</span><div><h2>Publicação</h2><p>Envie agora ou escolha um horário</p></div></div><div class="mode">'+btn('Publicar agora','setMode(false)','send')+btn('Agendar','setMode(true)','calendar-clock')+'</div><div id="timeArea"></div><div class="actions between">'+btn('Salvar rascunho','commit(0)','notebook-pen')+'<button class="primary" id="submitPost"></button></div><p id="note"></p>'+(editing?btn('Excluir da fila','removeJob()','trash-2','link'):'')+'</article>'+
 '<article class="publicationPreview"><h2>Prévia da publicação</h2><div class="previewBox"><div class="row" id="author"></div><div class="previewMedia">'+(a?media(a,true):empty('Escolha uma imagem ou vídeo','image'))+(multi&&ids.length?'<div class="previewNav">'+ids.map((id,k)=>'<button type="button" aria-label="Página '+(k+1)+'" onclick="previewSlide('+k+')" '+(k===0?'aria-pressed="true"':'')+'>'+(k+1)+'</button>').join('')+'</div>':'')+'</div><p id="copy"></p></div></article></div>'
 main.oninput=e=>{if(e.target.id!=='format'&&e.target.id!=='network')preview()}
 setMode(scheduled)
 $('#format').onchange=()=>changeFormat(+$('select#format').value)
 $('#network').onchange=()=>{readDraft();draft.type=validType(draft.n,draft.type);setSelected([]);draft.altTexts=[];draft.locationId='';draft.collaborators='';draft.thumbOffset='';draft.musicTrack='';editor()}
}
function changeFormat(t){const prev=draft.type;readDraft();draft.type=validType(draft.n,t);if(prev!==draft.type){setSelected([]);draft.altTexts=[];draft.thumbOffset='';draft.musicTrack=''}editor()}
function previewSlide(k){const a=byId(selectedIds()[k]);if(!a)return;const parent=$('.previewMedia');parent.querySelector('img,video')?.remove();parent.insertAdjacentHTML('afterbegin',media(a,true));parent.querySelectorAll('.previewNav button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)))}
function preview(){
 readDraft()
 $('#author').innerHTML=icon(net[draft.n].toLowerCase())+'<b>'+(draft.n?'Rision Solar':'rision.solar')+'</b> · '+types[draft.type]
 $('#captionArea').hidden=draft.type===3
 $('#copy').textContent=draft.type===3?'':draft.caption
 $('#captionCount').textContent=draft.caption.length+' / 2200'
 $('#note').textContent=($('#when')?services.server?'Envio programado pelo servidor.':!account?'Sem autorização da Meta, o post fica apenas no planejamento.':draft.n&&draft.type===0?'O Facebook recebe o agendamento.':'Mantenha esta aba ativa e a sessão conectada para o envio.':'')
}
function setMode(scheduled){
 const value=$('#when')?.value||draft.time||''
 $('#timeArea').innerHTML=scheduled?'<label for="when">Data e hora · Brasília</label><input id="when" type="datetime-local" min="'+local(Date.now())+'" value="'+esc(value)+'">':''
 main.querySelectorAll('.mode button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(scheduled))))
 $('#submitPost').innerHTML=scheduled?icon('calendar-check')+'Confirmar agendamento':icon('send')+'Publicar agora'
 $('#submitPost').onclick=()=>commit(scheduled?2:3)
 preview()
}
async function removeJob(){if(!confirm('Remover da fila?'))return;data.queue=data.queue.filter(q=>q.id!==editing);if(await persist()){reset();go(2)}}
function tag(q){return '<span class="tag">'+icon(typeIcon[q.type])+types[q.type]+'</span>'}
function board(){
 const lanes=[{name:'Rascunhos',symbol:'notebook-pen',match:q=>q.stage===0||q.stage===5},{name:'Agendados e em envio',symbol:'calendar-clock',match:q=>[2,4].includes(q.stage)},{name:'Publicados',symbol:'circle-check',match:q=>q.stage===3}]
 const groups=lanes.map(l=>({...l,items:data.queue.filter(l.match)}))
 main.innerHTML=heading('Fila de publicação','Acompanhe cada conteúdo, do planejamento à confirmação na rede.',btn('Verificar conexão','verifyPublishing()','check-circle')+btn('Atualizar','refreshPublicationQueue(true)','refresh-cw')+btn('Nova publicação','go(1)','plus','primary'))+
 '<div class="publicationStats queueStats">'+groups.map(g=>'<article><span class="queueStatIcon">'+icon(g.symbol)+'</span><div><small>'+g.name+'</small><strong>'+g.items.length+'</strong></div></article>').join('')+'</div><div class="board queueBoard">'+groups.map((g,i)=>{
 const items=g.items.sort((a,b)=>i===1?when(a.time)-when(b.time):(b.publishedAt||when(b.time)||0)-(a.publishedAt||when(a.time)||0))
 return '<div class="lane"><h2 class="row">'+icon(g.symbol)+g.name+'<span>'+items.length+'</span></h2>'+(items.map(q=>'<button class="block queueCard" onclick="edit(\''+q.id+'\')"><div class="queueThumb">'+media(byId(q.asset))+(mediaIds(q).length>1?'<span class="mediaCount">'+mediaIds(q).length+' imagens</span>':'')+'</div><span class="caption"><span class="row between">'+tag(q)+icon(net[q.n].toLowerCase())+'</span><strong>'+esc((q.caption||byId(q.asset)?.name||'Sem legenda').slice(0,100))+'</strong><small>'+(q.publishedAt?br(q.publishedAt):q.time?br(when(q.time)):'')+'</small><small>'+esc(q.note||'')+'</small></span></button>').join('')||empty('Nenhum conteúdo',g.symbol))+'</div>'
 }).join('')+'</div>'
}
async function verifyPublishing(){
 try{
  let result
  if(services.server)result=await request('integrations/meta/publishing-check')
  else if(account?.instagram_business_account?.id){const id=account.instagram_business_account.id,profile=await api(id,{fields:'username'},false,account.access_token);const quota=await api(id+'/content_publishing_limit',{fields:'quota_usage,config'},false,account.access_token);result={username:profile.username,quota:quota.data?.[0]?.quota_usage,mode:'Sessão do navegador'}}
  else return toast('Conecte uma conta profissional do Instagram para verificar.')
  show('Conexão de publicação','<p><b>'+esc(result.username?'@'+result.username:'Instagram profissional')+'</b></p><p>'+esc(result.mode||'Servidor')+' · Consulta à Meta concluída.</p>'+(Number.isFinite(result.quota)?'<p>Publicações contabilizadas pela API: '+result.quota+'</p>':'')+'<p class="muted">Esta verificação é somente leitura. A publicação de uma mídia e a confirmação do ID retornado pela Meta ainda dependem de um envio autorizado.</p>')
 }catch(e){toast(e.message)}
}
let queueRefreshing=false
async function refreshPublicationQueue(manual=false){
 if(!ready||busy||queueRefreshing||(!manual&&document.hidden))return
 if(JSON.stringify(data)!==saved)return
 queueRefreshing=true
 try{
 const prev=rev,s=await request('state')
 if(prev!==rev||busy||JSON.stringify(data)!==saved||!s.data)return
 if(s.version!==rev){data=s.data;rev=s.version;saved=JSON.stringify(data);menu();if(page===2)board();if(page===10&&!modal.open)calendarPage()}
 else if(manual)toast('Fila atualizada.')
 }catch(e){if(manual)toast(e.message)}finally{queueRefreshing=false}
}
setInterval(()=>{if(page===2||page===10)refreshPublicationQueue()},15000)
async function commit(stage){
 if(busy)return;readDraft();let a=byId(chosen),q={...draft,id:editing||uid(),stage}
 if(stage===3)q.time=''
 if(stage>1){
 if(!q.n&&[0,3,4].includes(q.type)&&q.musicTrack)return toast('Para publicar com essa música, use Preparar com música. Remova a faixa para permitir o envio automático sem música.');
 if(editing&&job(editing)?.stage===5&&!confirm('O envio anterior não foi confirmado. Verifique o Instagram antes de reenviar para evitar uma publicação duplicada. Continuar?'))return
 const assets=mediaIds(q).map(byId)
 if(!assets.length)return toast('Escolha uma mídia da biblioteca.')
 if(q.type===4?(q.n||assets.length<2||assets.length>10||assets.some(a=>!matchesFormat(a,q.n,q.type))):assets.length!==1||!matchesFormat(assets[0],q.n,q.type))return toast('Confira o formato e a quantidade de mídias.')
 if(stage===2&&!(when(q.time)>Date.now()))return toast('Escolha uma data futura.')
 if(!q.n){if(q.locationId&&!/^\d+$/.test(q.locationId))return toast('Informe um ID de localização válido.');if(igHandles(q.collaborators).length>3||igHandles(q.collaborators).some(x=>! /^[A-Za-z0-9._]{1,30}$/.test(x)))return toast('Informe até três colaboradores com nomes válidos.');if(q.thumbOffset!==''&&q.thumbOffset!=null&&(!Number.isFinite(+q.thumbOffset)||+q.thumbOffset<0))return toast('Informe um instante válido para a capa.')}
 if(services.server&&(!q.n||stage===2||!account)){
 if(q.n&&[1,3,4].includes(q.type))return toast('Reel e Story estão disponíveis para Instagram.')
 if(!q.n){
  busy=true
  try{const preflight=await request('integrations/meta/publishing-check',{cache:'no-store'});if(!preflight.username)throw Error('Conta de publicação não identificada.');q.targetUsername=preflight.username;if(Number.isFinite(preflight.quota)&&Number.isFinite(preflight.quotaTotal)&&preflight.quota>=preflight.quotaTotal&&stage===3)throw Error('Limite de publicação da Meta atingido.')}
  catch(e){toast('Não foi possível validar o Instagram: '+e.message);return}finally{busy=false}
 }
 
 if(!confirm('Autorizar envio pelo servidor para '+net[q.n]+' · '+(q.targetUsername?'@'+q.targetUsername:'Página '+services.pageId)+(stage===2?' em '+br(when(q.time)):' na próxima execução, em cerca de um minuto')+'?'))return
 if(stage===3){stage=2;q.stage=2;q.time=local(Date.now())}
 q.server=true;q.owner=services.pageId;q.note='Na fila · aguardando envio pelo servidor'
 }else{
 if(!account&&stage===3)return toast('Autorize a conta pelo perfil no topo. Você pode salvar o post na fila.')
 if(account){
 if(!q.n&&!account.instagram_business_account)return toast('Instagram profissional não vinculado.')
 if(!q.n){
  busy=true
  try{const ig=account.instagram_business_account.id,profile=await api(ig,{fields:'username'},false,account.access_token);if(!profile.username)throw Error('Conta não identificada.');q.targetUsername=profile.username;const limit=await api(ig+'/content_publishing_limit',{fields:'quota_usage,config'},false,account.access_token),quota=limit.data?.[0];if(stage===3&&Number.isFinite(quota?.quota_usage)&&Number.isFinite(quota?.config?.quota_total)&&quota.quota_usage>=quota.config.quota_total)throw Error('Limite de publicação atingido.')}
  catch(e){toast('Não foi possível validar o Instagram: '+e.message);return}finally{busy=false}
 }
 if(q.n&&[1,3].includes(q.type))return toast('Reel e Story estão disponíveis para Instagram. Para Facebook, escolha Imagem ou Vídeo.')
 let native=stage===2&&q.n===1&&q.type===0
 if(native&&(when(q.time)-Date.now()<610000||when(q.time)-Date.now()>29*86400000))return toast('Para fotos no Facebook, escolha entre 11 minutos e 29 dias.')
 if(!confirm((stage===2?'Autorizar envio em '+br(when(q.time)):'Publicar agora')+' em '+net[q.n]+' · '+(q.targetUsername?'@'+q.targetUsername:account.name)+'?'+(native?' A programação será enviada ao Facebook.':stage===2?' Mantenha esta aba ativa e conectada.':'')))return
 q.owner=account.id;q.note='Autorizado · requer aba ativa'
 if(native)q.native=true
 }else return toast('Autorize a conta da Meta antes de agendar. Você pode salvar como rascunho.')
 }
 }
 if(q.stage>1&&q.server&&!q.n){
 busy=true
 try{q.publishFiles=[];for(const id of mediaIds(q)){const a=byId(id);q.publishFiles.push(a.kind.startsWith('image/')&&a.kind!=='image/jpeg'?await jpegForPublication(a):a.url)}}catch(e){toast(e.message);return}finally{busy=false}
 }
 data.queue=data.queue.filter(x=>x.id!==q.id);data.queue.push(q)
 if(stage===3){q.stage=4;q.note='Enviando…'}
 if(await persist()){reset();go(2);if(stage===3||q.native)await deliver(q);else if(q.server)toast('Publicação enviada à fila do servidor. Aguarde a confirmação da Meta.');}
}
let config=localStorage.config==='1781254203339142'?'':localStorage.config||'',loaded='',appId=localStorage.appId||'1806810747095750'
async function settings(legacy=false){
if(!legacy&&!account){
 try{services=await request('integrations/status',{cache:'no-store'})}catch{return toast('Não consegui consultar a conexão. Atualize o painel e entre novamente.')}
 const fallback=btn('Facebook e publicação','settings(true)')
 if(!services.unified)return show('Conexão do Instagram','<p>'+ (services.unified===false?'A versão ativa em '+esc(location.hostname)+' ainda não recebeu META_APP_SECRET. Confira o deploy de produção e o nome da variável em Settings → Variables and Secrets.':'Não consegui consultar a configuração. Atualize o painel e entre novamente.')+'</p><div class="actions">'+fallback+'</div>')
 const action=services.metaSession?btn('Reconectar com a Meta',"location.assign('/api/integrations/meta/start')",'instagram','primary')+btn('Desconectar','logoutUnified()'):btn('Continuar com a Meta',"location.assign('/api/integrations/meta/start')",'instagram','primary')
 return show('Instagram da Rision','<p>Login unificado · Autorize @rision.solar para consultar as métricas.</p><div class="actions">'+action+fallback+'</div>')
}
if(account){show('Conta da Meta','<p>'+esc(account.name)+'</p><div class="actions"><button onclick="modal.close();sync()">Atualizar dados</button><button onclick="localStorage.removeItem(workKey(&quot;pageId&quot;));sourceWarning=&quot;&quot;;lastFull=0;account=null;igStats=null;connected=false;posts=[];modal.close();update()">Desconectar</button></div>');return}
show('Integração da conta','<p>Crie um <a href="https://developers.facebook.com/apps/" target="_blank" rel="noopener">app da Meta</a> com Login do Facebook para Empresas e vincule a página ao Instagram profissional.</p><p>Cadastre o domínio <b>'+location.hostname+'</b> e a URL de redirecionamento HTTPS deste site. Habilite leitura de páginas e publicação no Facebook e Instagram.</p><label for="appid">App ID público</label><input id="appid" inputmode="numeric" placeholder="ID numérico" value="'+esc(appId)+'"><label for="config">ID da configuração do Login para Empresas</label><input id="config" inputmode="numeric" placeholder="Opcional para o login padrão" value="'+esc(config)+'"><details><summary>Permissões necessárias</summary><p style="overflow-wrap:anywhere">pages_show_list, pages_read_engagement, pages_manage_posts, instagram_basic, instagram_manage_insights e instagram_content_publish. Use uma conta autorizada no app e com permissão de publicar na página.</p></details><p id="info">O site tenta recuperar uma sessão já autorizada ao abrir. Nunca insira chaves secretas aqui.</p><button class="primary" id="login">Preparar conexão</button>')
$('#login').onclick=()=>{let id=$('#appid').value.trim(),info=$('#info');if(!/^\d{5,30}$/.test(id)){info.textContent='Digite o App ID numérico da Meta.';return}localStorage.appId=appId=id;config=$('#config').value.trim();if(config&&!/^\d+$/.test(config)){info.textContent='Confira o ID da configuração.';return}localStorage.config=config
function ready(){FB.init({appId:id,version:'v25.0',cookie:false,xfbml:false});loaded=id;$('#login').textContent='Entrar com Facebook';info.textContent='Conexão preparada. Entre para autorizar a página.'}
if(loaded!==id){if(window.FB)return ready();let s=document.createElement('script');s.src='https://connect.facebook.net/pt_BR/sdk.js';s.onload=ready;s.onerror=()=>info.textContent='Não foi possível carregar o SDK da Meta neste navegador.';document.head.append(s);return}
FB.login(r=>{if(!r.authResponse){info.textContent='Autorização cancelada ou indisponível.';return}api('me/accounts',{fields:'name,id,access_token,instagram_business_account',limit:100},false,r.authResponse.accessToken).then(({data})=>{show('Escolher página',data.length?data.map((a,i)=>'<br><button data-index="'+i+'">'+esc(a.name)+'</button>').join(''):'<p>Nenhuma página autorizada.</p>');modal.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>{account=data[b.dataset.index];posts=[];connected=false;igStats=null;sourceWarning='';lastFull=0;localStorage.setItem(workKey('pageId'),account.id);modal.close();update();sync()})}).catch(e=>info.textContent=e.message)}, config?{config_id:config}:{scope:'pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_manage_insights,instagram_content_publish'})}}
async function api(path,params,post=false,token=account?.access_token){
let body=new URLSearchParams(params),res=await fetch('https://graph.facebook.com/v25.0/'+path+(post?'':'?'+body),{...(!post?{signal:AbortSignal.timeout(15000)}:{}),method:post?'POST':'GET',headers:{Authorization:'Bearer '+token},body:post?body:undefined}),obj=await res.json();if(obj.error)throw Error(obj.error.message);return obj}
function windowJobs(){return data.queue}
function update(){if(page===0)dashboard();if(page===10&&!modal.open)calendarPage()}
let updating=false,lastUpdate=0,lastFull=0,sourceWarning=''
async function sync(recent=false){
 const owner=account
 if(!owner||updating===owner)return
 updating=owner
 update()
 const ig=owner.instagram_business_account?.id
 const summary=ig?import('./instagram.js').then(m=>m.instagramSummary(ig,(path,params)=>api(path,params,false,owner.access_token))).then(stats=>{
  if(account===owner){igStats=stats;update()}
 }).catch(()=>{}):Promise.resolve()
 if(!ig)igStats=null
 let rows=[],errors=[],success=0,partial=recent&&Date.now()-lastFull<600000
 try{
 for(let n of [0,1]){
 if(!n&&!owner.instagram_business_account)continue
 let after,chunk=[]
 try{
 do{
 const res=await api(n?owner.id+'/published_posts':owner.instagram_business_account.id+'/media',{fields:n?'message,created_time,full_picture,likes.limit(0).summary(true),comments.limit(0).summary(true),attachments{media_type}':'caption,timestamp,media_product_type,media_type,media_url,thumbnail_url,like_count,comments_count',limit:partial?25:50,...(after?{after}:{})},false,owner.access_token)
 if(owner!==account)return
 let d=0
 for(const item of res.data){
 const at=Date.parse(item.timestamp||item.created_time),type=(item.media_type||item.attachments?.data[0]?.media_type||'').toLowerCase()
 d=Math.floor((Date.now()-10800000)/86400000)-Math.floor((at-10800000)/86400000)
 chunk.push({d,n,postId:item.id,at,title:item.message||item.caption||'Sem legenda',likes:item.like_count??item.likes?.summary.total_count??0,comments:item.comments_count??item.comments?.summary.total_count??0,type:item.media_product_type==='REELS'?'Reel':type.includes('video')?'Vídeo':/album|carousel/.test(type)?'Carrossel':/photo|image/.test(type)?'Imagem':'Outro',img:item.full_picture||item.thumbnail_url||item.media_url})
 }
 after=!partial&&(!n||d<180)&&res.paging?.next&&res.paging.cursors?.after
 }while(after)
 if(partial)chunk.push(...posts.filter(p=>p.n===n&&!chunk.some(x=>x.postId===p.postId)))
 rows.push(...chunk);success++
 if(!n&&account===owner){
  posts=[...chunk,...posts.filter(p=>p.n===1)].sort((a,b)=>b.at-a.at)
  connected=true;stamp=br(Date.now());update()
 }
 }catch{errors.push(net[n]);rows.push(...posts.filter(p=>p.n===n))}
 }
 await summary
 if(owner!==account)return
 sourceWarning=errors.length?' · Sem atualização de '+errors.join(' e '):!owner.instagram_business_account?' · Instagram não vinculado':''
 if(!success){sourceWarning=' · Falha ao consultar a Meta. Confira as permissões.';if(!connected)toast('Confira as permissões da Meta no perfil.');update();return}
 for(let q of data.queue)if(q.native&&q.remote&&q.stage===2&&q.owner===owner.id&&rows.some(p=>p.postId===q.remote)){q.stage=3;q.publishedAt=when(q.time);q.note='Publicado pelo Facebook';await persist();if(page===2)board()}
 connected=true;lastUpdate=Date.now();if(!partial&&!errors.length)lastFull=lastUpdate
 stamp=new Date().toLocaleTimeString('pt-BR',{timeZone:'America/Recife'});posts=rows.sort((a,b)=>b.at-a.at);update()
 if(cloudUser&&!partial)await request('metrics',{method:'PUT',body:JSON.stringify({at:Date.now(),ig:igStats,pageId:owner.id,partial:!!errors.length,rows:posts.map(({img,...row})=>row)})}).catch(e=>toast(e.message))
 }finally{if(updating===owner){updating=false;update()}}
}
function refreshVisible(){if(account&&!document.hidden&&Date.now()-lastUpdate>55000)sync(true)}
document.addEventListener('visibilitychange',refreshVisible)
setInterval(refreshVisible,60000)
async function jpegForPublication(a){
 const r=await fetch(a.url);if(!r.ok)throw Error('Não foi possível abrir '+a.name)
 const image=await createImageBitmap(await r.blob()),canvas=document.createElement('canvas')
 const scale=Math.min(1,1080/image.width);canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale)
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close()
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.93));if(!blob)throw Error('Falha na conversão JPEG.')
 return (await request('upload',{method:'POST',body:blob})).url
}
async function deliver(q){
 if(busy||!account||q.owner!==account.id)return
 busy=true
 q.stage=4;q.note='Envio iniciado · confira a rede antes de repetir'
 if(!await persist()){busy=false;return}
 const token=account.access_token,fb=account.id,ig=account.instagram_business_account?.id
 try{
 let a=byId(q.asset),res=await fetch(a.url);if(!res.ok)throw Error('Mídia não encontrada')
 let file=await res.blob(),video=a.kind.startsWith('video'),form=new FormData()
 if(!video&&file.type!=='image/jpeg'){let image=await createImageBitmap(file),canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;canvas.getContext('2d').drawImage(image,0,0);file=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.96))}
 async function send(path,body){let resp=await fetch('https://graph.facebook.com/v25.0/'+path,{method:'POST',headers:{Authorization:'Bearer '+token},body}),out=await resp.json();if(out.error)throw Error(out.error.message);return out}
 form.append('source',file,video?a.name:'rision.jpg')
 let out
 if(q.type===4&&!q.n){
 const children=[]
 for(const id of mediaIds(q)){
  const item=byId(id),response=await fetch(item.url);if(!response.ok)throw Error('Mídia não encontrada')
  let blob=await response.blob()
  if(blob.type!=='image/jpeg'){const image=await createImageBitmap(blob),canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0);image.close();blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.93))}
  const form=new FormData();form.append('source',blob,'rision.jpg');form.append('published','false')
  const temp=await send(fb+'/photos',form),photo=await api(temp.id,{fields:'images'},false,token)
  const child=await api(ig+'/media',{image_url:photo.images[0].source,is_carousel_item:'true',...igOptions(q,children.length)},true,token)
  if(!child.id)throw Error('Não foi possível criar item do carrossel.')
  children.push(child.id)
 }
 const c=await api(ig+'/media',{media_type:'CAROUSEL',children:children.join(','),caption:q.caption||'',...igOptions(q)},true,token)
 for(let i=0;i<30;i++){const state=await api(c.id,{fields:'status_code'},false,token);if(state.status_code==='FINISHED')break;if(['ERROR','EXPIRED'].includes(state.status_code)||i===29)throw Error('Carrossel não processado pelo Instagram');await new Promise(r=>setTimeout(r,5000))}
 out=await api(ig+'/media_publish',{creation_id:c.id},true,token)
 }else if(q.n){if(q.native){form.append('published','false');form.append('scheduled_publish_time',String(Math.floor(when(q.time)/1000)))}
 form.append(video?'description':'message',q.caption);out=await send(fb+(video?'/videos':'/photos'),form)}
 else{
 let fields=q.type===3?{media_type:'STORIES'}:{caption:q.caption,...igOptions(q)}
 if(video){if(q.type!==3){fields.media_type='REELS';fields.share_to_feed=String(q.shareToFeed!==false)}fields.upload_type='resumable'}
 else{form.append('published','false');let temp=await send(fb+'/photos',form),photo=await api(temp.id,{fields:'images'},false,token);fields.image_url=photo.images[0].source}
 let c=await api(ig+'/media',fields,true,token)
 if(video){let r=await fetch('https://rupload.facebook.com/ig-api-upload/v25.0/'+c.id,{method:'POST',headers:{Authorization:'OAuth '+token,offset:'0',file_size:String(file.size)},body:file});if(!r.ok)throw Error('Falha no envio do vídeo')}
 for(let i=0;i<30;i++){let check=await api(c.id,{fields:'status_code'},false,token);if(check.status_code==='FINISHED')break;if(['ERROR','EXPIRED'].includes(check.status_code)||i===29)throw Error('Mídia não processada pelo Instagram');await new Promise(r=>setTimeout(r,5000))}
 out=await api(ig+'/media_publish',{creation_id:c.id},true,token)}
 if(!out.id)throw Error('Sem confirmação da rede');q.note=q.native?'Agendado no Facebook · gerencie pela rede':'Publicado · '+br(Date.now());q.stage=q.native?2:3;if(!q.native)q.publishedAt=Date.now();q.remote=out.post_id||out.id;sync()
 }catch(e){q.stage=5;q.note='Envio não confirmado · '+e.message;toast(q.note)}
 busy=false;await persist();if(page===2)board();if(page===10)calendarPage()
}
setInterval(()=>{if(ready&&account&&!busy){let q=data.queue.filter(q=>q.stage===2&&!q.server&&!q.remote&&!q.native&&q.owner===account.id&&when(q.time)<=Date.now()&&when(q.time)>Date.now()-300000).sort((a,b)=>when(a.time)-when(b.time))[0];if(q)deliver(q)}},15000)

async function start(){
 if(!await initCloud())return
 draft=JSON.parse(localStorage.getItem(workKey('composer'))||'{}')
 chosen=draft.asset;editing=draft.id
 if(!cloudUser)data.guide=localStorage.guide||''
 go()
 await loadConnections()
 try{let s=await request('state');rev=s.version;ready=true;
 if(s.metrics?.at&&s.metrics.ig?.username&&(!s.metrics.pageId||!localStorage.getItem(workKey('pageId'))||s.metrics.pageId===localStorage.getItem(workKey('pageId')))){
  igStats=s.metrics.ig||null
  posts=s.metrics.rows.map(p=>({...p,d:Math.floor((Date.now()-10800000)/86400000)-Math.floor((p.at-10800000)/86400000)}))
  connected=true;lastUnifiedMetrics=s.metrics.at;stamp=br(s.metrics.at);sourceWarning=s.metrics.partial?' · Sincronização parcial':' · Última sincronização';update()
 }
 if(s.data)data=s.data;if(editing&&!job(editing))editing=null;saved=JSON.stringify(data);menu();if(page===0)dashboard();if(page>1)go(page,page===11?currentPath():subdir)
 if(!cloudUser&&!s.data&&localStorage.assets){for(let a of JSON.parse(localStorage.assets)){if(!a.url.startsWith('data:'))continue;let f=await (await fetch(a.url)).blob(),{url}=await request('upload',{method:'POST',body:f});data.assets.push({id:uid(),name:a.name,kind:f.type,cat:'Aplicações',dir:'Aplicações gerais',url})}await persist()}
 }catch(e){toast(e.message);return}
 checkCanvaFolder()
 if(services.metaSession||services.server)syncUnified();else restoreMeta()
}
start()
function restoreMeta(){
if(localStorage.getItem(workKey('pageId'))&&/^\d+$/.test(appId)){
 let script=document.createElement('script');script.src='https://connect.facebook.net/pt_BR/sdk.js'
 script.onload=()=>{FB.init({appId,version:'v25.0',cookie:false,xfbml:false});loaded=appId
 FB.getLoginStatus(async r=>{if(!r.authResponse||account)return
 try{let pages=await api('me/accounts',{fields:'name,id,access_token,instagram_business_account',limit:100},false,r.authResponse.accessToken),match=pages.data.find(p=>p.id===localStorage.getItem(workKey('pageId')))
 if(match&&!account){account=match;await sync()}}catch{toast('Renove a autorização pelo perfil.')}})}
 document.head.append(script)
}

}
