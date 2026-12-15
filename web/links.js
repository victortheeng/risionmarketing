let services={},driveAuth='',driveExpiry=0
function themeSwitch(toggle=true){
 const root=document.documentElement
 if(toggle){const mode=root.dataset.appearance==='rision'?'rision':'solarviewer';root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';localStorage.setItem('marketingTheme:'+mode,root.dataset.theme)}
 const dark=root.dataset.theme==='dark',b=$('#themeToggle')
 b.innerHTML=icon(dark?'sun':'moon')
 b.title='Usar modo '+(dark?'claro':'escuro')
 b.setAttribute('aria-label',b.title)
}
themeSwitch(false)
// Stable paths keep existing uploads and queue references intact after a rename.
const folderIcons=['folder','video','layers-3','clapperboard','instagram','image','images','smartphone','film','circle-play','megaphone','palette','wallpaper','monitor','shirt','swatch-book','book-open','credit-card','id-card','files']
const folderTones=['#2863C8','#E5661C','#7646C4','#C03268','#137A9F','#173764']
const parentPath=path=>path.split('/').slice(0,-1).join('/')
// Reels is the sole destination for both current and legacy video folders.
const canonicalMediaPath=path=>String(path||'').replace(/^Redes sociais\/V[ií]deos(?=\/|$)/i,'Redes sociais/Reels')
const filePath=a=>canonicalMediaPath([a.cat,a.dir].filter(Boolean).join('/'))
function unifyVideoFolders(state){
 for(const a of state.assets||[]){
  const before=[a.cat,a.dir].filter(Boolean).join('/'),after=canonicalMediaPath(before)
  if(before!==after){const [cat,...parts]=after.split('/');a.cat=cat;a.dir=parts.join('/')}
 }
 if(Array.isArray(state.folders))state.folders=[...new Set(state.folders.map(canonicalMediaPath))]
 if(Array.isArray(state.directories)){
  const dirs=new Map()
  for(const d of state.directories){
   const path=canonicalMediaPath(d.path)
   if(!dirs.has(path)||path===d.path)dirs.set(path,{...d,path,...(path!==d.path&&path==='Redes sociais/Reels'?{name:'Reels'}:{})})
  }
  state.directories=[...dirs.values()]
 }
 return state
}
const currentPath=()=>page===4?'':filePath({cat:page===3?'Posts':folder,dir:subdir})
const inPath=(path,root)=>path===root||path.startsWith(root+'/')
const validHex=s=>/^#[0-9a-f]{6}$/i.test(s)
function directoryList(){
 const paths=new Set(['Posts'])
 for(const [i,name] of folders.entries()){
  paths.add(name)
  for(const child of sub[i])paths.add(name+'/'+child)
 }
 for(const name of data.folders||[])paths.add(canonicalMediaPath(name))
 for(const path of [...(data.directories||[]).map(d=>canonicalMediaPath(d.path)),...data.assets.map(filePath)]){
  const parts=path.split('/')
  for(let i=1;i<=parts.length;i++)paths.add(parts.slice(0,i).join('/'))
 }
 return [...paths].filter(Boolean)
}
function directory(path){
 const d=data.directories?.find(x=>x.path===path)||data.directories?.find(x=>canonicalMediaPath(x.path)===path)
 const i=folders.indexOf(path),leaf=path.split('/').at(-1)
 const fallback=['monitor','layers-3','wallpaper','shirt','credit-card','id-card'][[...sub[0],...sub[3]].indexOf(leaf)]
 return {name:path==='Redes sociais/Reels'?'Reels':d?.name||(path==='Posts'?'Biblioteca':leaf),symbol:folderIcons.includes(d?.symbol)?d.symbol:symbols[i]||fallback||'folder',tone:validHex(d?.tone)?d.tone:folderTones[i<0?0:[5,0,2,1,3][i]]}
}
function displayPath(path){
 const parts=path.split('/')
 return parts.map((_,i)=>directory(parts.slice(0,i+1).join('/')).name).join('/')
}
const pathArg=path=>"'"+encodeURIComponent(path).replaceAll("'","%27")+"'"
function visitDirectory(encoded){
 const path=canonicalMediaPath(decodeURIComponent(encoded))
 const [root,...rest]=path.split('/'),idx=folders.indexOf(root)
 if(!root)return go(4)
 if(root==='Posts')return go(3,rest.join('/'))
 if(idx>=0)return go(idx+5,rest.join('/'))
 go(11,path)
}
function folderMenu(){
 return directoryList().filter(p=>!parentPath(p)&&!folders.includes(p)&&p!=='Posts').map(p=>{
  const d=directory(p)
  return btn(esc(d.name),'visitDirectory('+pathArg(p)+')',d.symbol,'nav-item '+(folder===p?'selected':''))
 }).join('')
}
function folderCards(path){
 const children=directoryList().filter(p=>parentPath(p)===path&&p!=='Posts')
 if(!children.length)return ''
 return '<div class="gallery brand directoryGrid">'+children.map(p=>{
  const d=directory(p),count=data.assets.filter(a=>inPath(filePath(a),p)).length
  return '<button class="directory" style="--tone:'+d.tone+'" onclick="visitDirectory('+pathArg(p)+')" title="'+esc(d.name)+'"><span>'+icon(d.symbol)+'</span><span>'+esc(d.name)+'<small>'+count+(count===1?' arquivo':' arquivos')+'</small></span>'+icon('chevron-right')+'</button>'
 }).join('')+'</div>'
}
function directoryPage(){
 const path=currentPath(),parts=path.split('/'),here=directory(path)
 const crumbs=parts.map((_,i)=>{
  const p=parts.slice(0,i+1).join('/')
  return btn(esc(directory(p).name),'visitDirectory('+pathArg(p)+')')
 })
 if(parts[0]!=='Posts')crumbs.unshift(btn('Identidade visual','go(4)'))
 const cards=folderCards(path),items=data.assets.filter(a=>filePath(a)===path)
 main.innerHTML='<div class="crumbs">'+crumbs.join(icon('chevron-right'))+'</div>'+
 heading(esc(here.name),'', (path==='Posts'?'':btn('Personalizar','addFolder(true)','pencil'))+btn('Nova pasta','addFolder()','folder-plus')+btn('Adicionar','upload()','plus','primary'))+
 cards+(items.length||!cards?gallery(items):'')
}
function refreshDirectory(){
 if(page===4)brand()
 else if(page===3||page===11||page>=5&&page<=9)directoryPage()
}
function addFolder(edit=false){
 const parent=edit?parentPath(currentPath()):currentPath(),path=edit?currentPath():[parent,uid()].filter(Boolean).join('/')
 const d=edit?directory(path):{name:'',symbol:'folder',tone:folderTones[0]}
 const removable=edit&&!folders.includes(path)&&!sub[folders.indexOf(parent)]?.includes(path.split('/').at(-1))&&!data.assets.some(a=>inPath(filePath(a),path))&&!directoryList().some(p=>parentPath(p)===path)
 show(edit?'Personalizar pasta':'Nova pasta','<form class="folderForm"><label for="dirName">Nome da pasta</label><input id="dirName" required maxlength="60" value="'+esc(d.name)+'" placeholder="Ex. Carrosséis"><label>Ícone</label><div class="iconChoices">'+folderIcons.map((i,j)=>'<button type="button" aria-label="'+['Pasta','Vídeo','Camadas','Reels','Instagram','Imagem','Galeria','Celular','Filme','Reproduzir','Campanha','Paleta','Textura','Tela','Camiseta','Cores','Manual','Cartão','Crachá','Arquivos'][j]+'" data-symbol="'+i+'">'+icon(i)+'</button>').join('')+'</div><label for="dirTone">Cor da pasta</label><div class="toneChoices">'+folderTones.map(t=>'<button type="button" aria-label="'+t+'" style="background:'+t+'" data-tone="'+t+'"></button>').join('')+'<input id="dirTone" type="color" value="'+d.tone+'"></div><div class="actions">'+(removable?'<button type="button" id="deleteDir">Excluir pasta vazia</button>':'')+'<button class="primary">'+(edit?'Salvar alterações':'Criar pasta')+'</button></div></form>')
 const form=$('.folderForm'),tone=$('#dirTone')
 function preview(){
  form.style.setProperty('--tone',tone.value)
  for(const b of form.querySelectorAll('[data-symbol]'))b.setAttribute('aria-pressed',b.dataset.symbol===d.symbol)
  for(const b of form.querySelectorAll('[data-tone]'))b.setAttribute('aria-pressed',b.dataset.tone.toLowerCase()===tone.value)
 }
 form.onclick=e=>{
  const b=e.target.closest('button')
  if(b?.dataset.symbol)d.symbol=b.dataset.symbol
  if(b?.dataset.tone)tone.value=b.dataset.tone
  preview()
 }
 tone.oninput=preview;preview();$('#dirName').focus()
 if(removable)$('#deleteDir').onclick=async()=>{
  if(!confirm('Excluir a pasta vazia “'+d.name+'”?'))return
  data.folders=(data.folders||[]).filter(n=>n!==path)
  data.directories=(data.directories||[]).filter(x=>x.path!==path)
  if(await persist())visitDirectory(encodeURIComponent(parent))
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const name=$('#dirName').value.trim().normalize()
  if(!name||/[\\/\x00-\x1f]/.test(name)||/^\.+$/.test(name))return toast('Use um nome sem barras.')
  if(directoryList().some(p=>p!==path&&parentPath(p)===parent&&directory(p).name.normalize().toLowerCase()===name.toLowerCase()))return toast('Já existe uma pasta com esse nome aqui.')
  data.directories=[...(data.directories||[]).filter(x=>x.path!==path),{path,name,symbol:d.symbol,tone:tone.value}]
  if(await persist()){close();refreshDirectory()}
 }
}
function moveFile(id){
 const a=byId(id),paths=directoryList().filter(p=>p!==filePath(a))
 show('Mover arquivo','<p>'+esc(a.name)+'</p><form id="moveForm"><label for="destination">Destino</label><select id="destination">'+paths.map((p,i)=>'<option value="'+i+'">'+esc(displayPath(p).replaceAll('/',' › '))+'</option>').join('')+'</select><button class="primary">Mover</button></form>')
 $('#moveForm').onsubmit=async e=>{
  e.preventDefault()
  const [cat,...parts]=paths[$('#destination').value].split('/')
  if(cat==='Posts'&&!visual(a))return toast('A biblioteca aceita imagens e vídeos.')
  a.cat=cat;a.dir=parts.join('/')
  if(await persist()){close();refreshDirectory();toast('Arquivo movido')}
 }
}
function addColor(index=data.colors.length){
 const edit=index<data.colors.length,value=edit?data.colors[index]:'#FF8027'
 show(edit?'Editar cor':'Nova cor','<form id="colorForm"><label for="hexValue">Código HEX</label><div class="hexRow"><input type="color" id="colorPreview" aria-label="Selecionar cor" value="'+esc(value)+'"><input id="hexValue" autocomplete="off" spellcheck="false" placeholder="#FF8027" value="'+esc(value.toUpperCase())+'"></div><button class="primary">'+(edit?'Salvar cor':'Adicionar cor')+'</button></form>')
 const hex=$('#hexValue'),picker=$('#colorPreview')
 function parse(){
  const v=hex.value.trim().replace(/^#/,'')
  return '#'+(v.length===3?v.replace(/./g,c=>c+c):v).toUpperCase()
 }
 hex.oninput=()=>{if(validHex(parse()))picker.value=parse()}
 picker.oninput=()=>hex.value=picker.value.toUpperCase()
 hex.focus();hex.select()
 $('#colorForm').onsubmit=async e=>{
  e.preventDefault()
  const v=parse()
  if(!validHex(v))return toast('Digite 3 ou 6 dígitos hexadecimais, como #FF8027.')
  if(data.colors.some((c,i)=>i!==index&&c.toUpperCase()===v))return toast('Essa cor já está na paleta.')
  data.colors[index]=v
  if(await persist()){close();brand()}
 }
}
async function loadConnections(){
 try{services=await request('integrations/status')}catch{services={}}
 const metaResult=new URLSearchParams(location.search).get('meta')
 if(metaResult){
  history.replaceState(null,'',location.pathname)
  const messages=new Map([
   ['permission','A autorização não incluiu instagram_basic. Confira essa permissão na configuração de login da Meta.'],
   ['other','A Meta retornou outro perfil. Reconecte pelo portfólio risiontech e escolha @rision.solar.'],
   ['empty','A Meta não retornou contas do Instagram. Confira os ativos atribuídos no portfólio risiontech.'],
   ['unreadable','A Meta retornou identificadores, mas não conseguimos ler o perfil. Confira o acesso a @rision.solar em Contas do Instagram.']
  ])
  if(metaResult==='ok')toast('Instagram autorizado')
  else show('Conexão do Instagram','<p>'+esc(messages.get(metaResult)||'Confira a configuração do login da Meta.')+'</p>'+btn('Tentar novamente','settings()','refresh-cw'))
 }
 if(services.metaAppId&&!appId)appId=services.metaAppId
 if(services.googleId||localStorage.driveClient)googleScript()
 if(location.search.includes('canva=')){
 const ok=new URLSearchParams(location.search).get('canva')==='ok'
 history.replaceState(null,'',location.pathname)
 if(ok)canvaPanel();else toast('Não foi possível conectar o Canva.')
 }
}
function integrations(){
 const row=(name,state,action,label)=>'<div class="integration"><div><strong>'+name+'</strong><span>'+esc(state)+'</span></div>'+btn(label,action)+'</div>'
 show('Integrações','<br>'+row('Instagram e Facebook',account?.name||(services.metaSession?'@rision.solar':'Sem sessão no navegador'),'settings()',account?'Gerenciar':'Conectar')+
 row('Automação da Meta',services.server?'Servidor configurado':'Aguardando configuração','automationInfo()','Ver detalhes')+
 row('Google Drive',driveExpiry>Date.now()?'Autorizado':googleId()?'Pronto para autorizar':'ID do Google pendente','googleSettings()','Configurar')+
 row('Canva',services.canvaSync?.enabled?'Sincronização automática ativa':services.canvaReady?'Conectado':services.canva?'Disponível':'Aplicativo pendente','canvaSetup()',services.canvaReady?'Gerenciar':'Conectar')+
 row('Supabase',cloudUser?'Sessão ativa':'Desconectado','cloudPanel()','Conta'))
}
function automationInfo(){
 show('Automação da Meta','<p>'+(services.server?'O servidor verifica os envios autorizados a cada minuto e atualiza os indicadores a cada 15 minutos.':'Para publicar com o navegador fechado, configure as credenciais da página e do servidor no servidor. Enquanto isso, a publicação automática pelo navegador depende de uma sessão ativa.')+'</p><p>Os posts apenas planejados precisam de confirmação no editor.</p><p><a target="_blank" rel="noopener" href="https://github.com/victortheeng/risionmarketing/blob/main/INTEGRACOES.md">Configurar integrações</a></p>')
}
function googleId(){return localStorage.driveClient||services.googleId}
function googleScript(){
 if($('#googleIdentity'))return
 const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.id='googleIdentity';script.async=true;script.onerror=()=>{script.remove();toast('Não foi possível carregar a autorização do Google.')}
 document.head.append(script)
}
function googleSettings(){
 googleScript()
 show('Google Drive','<p>Use um cliente OAuth Web com a API do Drive habilitada. Cadastre a origem <b>'+esc(location.origin)+'</b>.</p><label for="driveClient">ID público do cliente Google</label><input id="driveClient" value="'+esc(googleId()||'')+'" placeholder="…apps.googleusercontent.com"><div class="actions">'+btn('Salvar','saveDrive()','check','primary')+(driveAuth?btn('Desconectar','forgetDrive()'):'')+'</div>')
}
function saveDrive(){
 const id=$('#driveClient').value.trim()
 if(!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(id))return toast('Confira o ID público do Google.')
 localStorage.driveClient=id;driveExpiry=0;driveAuth='';exportDialog()
}
function forgetDrive(){if(driveAuth)window.google?.accounts.oauth2.revoke(driveAuth,()=>{});driveExpiry=0;driveAuth='';localStorage.removeItem('driveClient');integrations()}
function driveLogin(){
 if(driveExpiry>Date.now())return Promise.resolve()
 if(!window.google?.accounts?.oauth2){googleScript();throw Error('Aguarde o carregamento do Google e tente de novo.')}
 return new Promise((resolve,reject)=>{
 const fail=()=>reject(Error('O Google não autorizou a exportação.'))
 const client=google.accounts.oauth2.initTokenClient({client_id:googleId(),scope:'https://www.googleapis.com/auth/drive.file',error_callback:fail,callback:r=>{if(!r.access_token)return fail();driveAuth=r.access_token;driveExpiry=Date.now()+(Number(r.expires_in)-60)*1000;resolve()}})
 client.requestAccessToken()
 })
}
function exportDialog(){
 const n=data.assets.filter(a=>a.cat!=='Posts').length
 show('Exportar identidade visual','<p>'+n+' arquivo(s), pastas, paleta e orientações da marca. A biblioteca de posts fica separada.</p><div class="actions">'+btn('Exportar para o Drive','exportBrand(true)','googledrive','primary')+btn('Baixar ZIP','exportBrand(false)','download')+'</div><p id="progress" role="status"></p>')
}
const safeName=s=>String(s).replace(/[\\/\x00-\x1f]/g,'-').replace(/^\.+$/,'arquivo').trim()||'arquivo'
function brandFiles(){
 const files=[],paths=new Set(),names=new Set()
 for(const path of directoryList().filter(p=>!inPath(p,'Posts')).sort((a,b)=>a.split('/').length-b.split('/').length)){
  paths.add(displayPath(path).split('/').map(safeName).join('/'))
 }
 function add(path,blob){
 let final=path,j=1
 while(names.has(final))final=path.replace(/([^/]+)$/,(m)=>++j+'-'+m)
 names.add(final);files.push({path:final,blob})
 }
 add('Paleta.txt',async()=>new Blob([data.colors.join('\n')],{type:'text/plain'}))
 add('Orientações.txt',async()=>new Blob([data.guide||''],{type:'text/plain'}))
 for(const a of data.assets.filter(a=>a.cat!=='Posts')){
 const path=displayPath(filePath(a)).split('/').map(safeName).join('/')
 paths.add(path)
 add(path+'/'+safeName(a.name),async()=>{
 if(!/^\/api\/file\/[a-f0-9-]{36}$/.test(a.url))throw Error('Arquivo inválido.')
 const r=await fetch(a.url);if(!r.ok)throw Error('Não foi possível ler '+a.name)
 return r.blob()
 })
 }
 return {paths,files}
}
async function driveCreate(name,parent,blob){
 const meta={name,...(parent?{parents:[parent]}:{})},headers={Authorization:'Bearer '+driveAuth}
 let url='https://www.googleapis.com/drive/v3/files',body
 if(!blob){headers['Content-Type']='application/json';body=JSON.stringify({...meta,mimeType:'application/vnd.google-apps.folder'})}
 else{
 url='https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable'
 headers['Content-Type']='application/json';headers['X-Upload-Content-Type']=blob.type||'application/octet-stream'
 body=JSON.stringify(meta)
 }
 let r=await fetch(url,{method:'POST',headers,body})
 if(blob&&r.ok){const loc=r.headers.get('Location');if(!loc||new URL(loc).origin!=='https://www.googleapis.com')throw Error('Endereço de envio do Drive indisponível.');r=await fetch(loc,{method:'PUT',headers:{'Content-Type':blob.type||'application/octet-stream'},body:blob})}
 if(!r.ok)throw Error('Falha no Drive ('+r.status+'). Verifique o acesso e o espaço disponível.')
 return (await r.json()).id
}
let exporting=false
async function exportBrand(drive){
 if(exporting)return
 if(drive&&!googleId())return googleSettings()
 const progress=$('#progress'),{paths,files}=brandFiles(),name='Rision Solar - Identidade visual '+datesBR.today(),ids=new Map(),zip=Object.create(null)
 exporting=true
 try{
 progress.textContent='Preparando pastas…'
 if(drive){await driveLogin();ids.set('',await driveCreate(name))}
 for(const path of paths){const parts=path.split('/'),part=parts.pop();if(drive)ids.set(path,await driveCreate(part,ids.get(parts.join('/'))));else zip[path+'/']=new Uint8Array()}
 let n=0
 for(const f of files){
 progress.textContent='Exportando '+(++n)+' de '+files.length
 const parts=f.path.split('/'),part=parts.pop(),b=await f.blob()
 if(drive)await driveCreate(part,ids.get(parts.join('/')),b)
 else zip[f.path]=new Uint8Array(await b.arrayBuffer())
 }
 if(!drive){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([fflate.zipSync(zip,{level:0})],{type:'application/zip'}));a.download=name+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 progress.textContent='Exportação concluída.'
 }catch(e){progress.textContent=e.message+(ids.has('')?' A pasta pode estar incompleta.':'')}
 finally{exporting=false;if(ids.has('')){const a=document.createElement('a');a.href='https://drive.google.com/drive/folders/'+encodeURIComponent(ids.get(''));a.target='_blank';a.rel='noopener';a.textContent=' Abrir pasta';progress.append(a)}}
}
function canvaSetup(){
 if(services.canvaReady)return canvaPanel()
 if(!services.canva)return show('Canva','<p>Cadastre a integração Canva Connect e configure o ID e o segredo no servidor. Depois, autorize sua conta aqui.</p><p><a href="https://github.com/victortheeng/risionmarketing/blob/main/INTEGRACOES.md" target="_blank" rel="noopener">Ver instruções</a></p>')
 location.assign('/api/integrations/canva/start')
}
async function disconnectCanva(){localStorage.removeItem(workKey('canvaFolder'));await request('integrations/canva/logout',{method:'POST'});services.canvaReady=false;services.canvaSync=null;integrations()}
async function toCanva(id){
 if(!services.canvaReady)return canvaSetup()
 const a=byId(id)
 if(!confirm('Enviar '+a.name+' para os uploads da sua conta do Canva?'))return
 try{
 toast('Enviando ao Canva…')
 let r=await request('integrations/canva/upload',{method:'POST',body:JSON.stringify({id})})
 for(let i=0;i<15&&r.status==='in_progress';i++){await new Promise(done=>setTimeout(done,1500));r=await request('integrations/canva/job/'+encodeURIComponent(r.id))}
 if(r.status!=='success')throw Error('Confira os uploads do Canva. Envio ainda não confirmado.')
 show('Imagem enviada','<p><a href="https://www.canva.com/" target="_blank" rel="noopener">Abrir Canva</a></p>')
 }catch(e){toast(e.message)}
}

setInterval(async()=>{
 if(!services.server||!ready||busy||document.hidden||modal.open)return
 const previous=rev
 try{
  const s=await request('state')
  if(busy||previous!==rev||JSON.stringify(data)!==saved||modal.open)return
  if(s.version!==rev&&s.data){
   if(editing&&JSON.stringify(job(editing))!==JSON.stringify(s.data.queue.find(q=>q.id===editing)))return toast('A fila mudou. Recarregue antes de editar.')
   data=s.data;rev=s.version;saved=JSON.stringify(data);menu()
   if(page===2)board()
  }
  if(!account&&s.metrics?.at&&s.metrics.ig?.username&&(!connected||s.metrics.at>lastUnifiedMetrics)){
   igStats=s.metrics.ig||null
   posts=s.metrics.rows.map(p=>({...p,d:Math.floor((Date.now()-10800000)/86400000)-Math.floor((p.at-10800000)/86400000)}))
   connected=true;lastUnifiedMetrics=s.metrics.at;stamp=br(s.metrics.at);sourceWarning=s.metrics.partial?' · Sincronização parcial':' · Últimos dados sincronizados'
  }
  update()
 }catch{}
},60000)
function pendingSummary(){
 const pending=data.queue.filter(q=>q.stage!==3)
 show('Pendências',pending.map(q=>'<div class="integration"><div><strong>'+esc((q.caption||byId(q.asset)?.name||'Sem legenda').slice(0,60))+'</strong><span>'+esc(q.stage===0?'Rascunho':q.note)+' · '+net[q.n]+'</span></div></div>').join('')||empty('Nenhuma pendência','bell'))
}
async function logoutUnified(){
 await request('integrations/meta/logout',{method:'POST'})
 services.metaSession=false;unifiedError='';if(!services.server){connected=false;posts=[];igStats=null}close();update()
}
let unifiedBusy=false,lastUnifiedMetrics=0,unifiedError=''
async function syncUnified(manual=false){
 if(unifiedBusy||account||!(services.metaSession||services.server)||document.hidden)return
 unifiedBusy=true
 if(page===0)dashboard()
 try{
  const path='integrations/meta/metrics'
  let {profile,items,after,source}=await request(path)
  if(!Array.isArray(items)||!profile?.username)throw Error('Resposta incompleta do Instagram.')
  const seen=new Set()
  while(after){
   if(account||!(services.metaSession||services.server))return
   if(seen.has(after))throw Error('Cursor repetido')
   seen.add(after)
   const next=await request(path+'?after='+encodeURIComponent(after)+'&source='+encodeURIComponent(source||''))
   if(!Array.isArray(next.items))throw Error('Resposta incompleta do Instagram.')
   items.push(...next.items)
   after=next.after
  }
  if(account||!(services.metaSession||services.server))return
  igStats=profile
  const seenIds=new Set(),instagram=items.filter(m=>m.id&&!seenIds.has(m.id)&&seenIds.add(m.id)).map(m=>{
   const at=Date.parse(m.timestamp)
   return {n:0,at,d:Math.floor((Date.now()-10800000)/86400000)-Math.floor((at-10800000)/86400000),postId:m.id,title:m.caption||'Sem legenda',likes:m.like_count??0,comments:m.comments_count??0,type:m.media_product_type==='REELS'?'Reel':m.media_type==='IMAGE'?'Imagem':m.media_type==='CAROUSEL_ALBUM'?'Carrossel':'Vídeo',img:m.thumbnail_url||m.media_url}
  })
  posts=[...instagram,...posts.filter(p=>p.n===1)].sort((a,b)=>b.at-a.at)
  connected=true;lastUnifiedMetrics=Date.now();stamp=br(lastUnifiedMetrics);sourceWarning=' · Instagram';unifiedError=''
 }catch(e){
  unifiedError=String(e.message||'Instagram indisponível.').slice(0,250)
  sourceWarning=' · Falha de atualização; '+(connected?'últimos dados mantidos':'dados indisponíveis')
  if(manual)toast(unifiedError)
 }finally{unifiedBusy=false;update()}
}
setInterval(syncUnified,60000)
