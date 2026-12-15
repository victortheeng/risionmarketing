let importingCanva=false,canvaStatus='',canvaRetryAt=0
const canvaName=s=>String(s).trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')
const canvaSocial='Redes sociais'
const canvaSocialKinds=new Map([['post','Posts'],['posts','Posts'],['feed','Posts'],['publicacoes','Posts'],['reel','Reels'],['reels','Reels'],['carrossel','Carrosséis'],['carrosseis','Carrosséis'],['carousel','Carrosséis'],['carousels','Carrosséis'],['story','Stories'],['stories','Stories'],['video','Vídeos'],['videos','Vídeos']])
const canvaBrandAliases=new Map([['aplicacoes','Aplicações'],['logo','Logo'],['logos','Logo'],['logotipo','Logo'],['logotipos','Logo'],['manual da marca','Manual da marca'],['papelaria','Papelaria'],['redes sociais',canvaSocial],['instagram',canvaSocial]])
function canvaDestination(name,parent=''){
 const n=canvaName(name)
 if(canvaSocialKinds.has(n)&&(!parent||parent===canvaSocial||parent.startsWith(canvaSocial+'/')||parent==='Posts'))return canvaSocial+'/'+canvaSocialKinds.get(n)
 if(canvaBrandAliases.has(n)&&!parent)return canvaBrandAliases.get(n)
 if(n==='instagram'&&parent===canvaSocial)return parent
 if(!parent&&['biblioteca','publicacoes','posts'].includes(n))return canvaSocial
 const p=parent||''
 const found=folders.flatMap((root,i)=>sub[i].map(child=>root+'/'+child)).find(x=>canvaName(x.split('/').at(-1))===n&&(parentPath(x)===p||!p))
 return found||p
}
function canvaLegacyDestination(path){
 const parts=path.split('/'),names=parts.map((_,i)=>directory(parts.slice(0,i+1).join('/')).name)
 let target=''
 for(const name of names)target=canvaDestination(name,target)
 return target||'Posts'
}
async function cleanCanvaFolders(){
 const dirs=(data.directories||[]),legacy=dirs.filter(d=>d.canvaFolderId||d.path.split('/').some(p=>p.startsWith('canva-')))
 const isLegacy=p=>legacy.some(d=>inPath(p,d.path))||p==='Canva'||p.startsWith('Canva/')||p.split('/').some(x=>x.startsWith('canva-'))
 let changed=false
 for(const a of data.assets){
  const path=filePath(a)
  if(!isLegacy(path)&&!(a.canvaId&&path==='Posts/Feed'))continue
  const target=path==='Posts/Feed'?canvaSocial+'/Posts':canvaLegacyDestination(path)
  const [cat,...parts]=target.split('/')
  if(a.cat!==cat||a.dir!==parts.join('/')){a.cat=cat;a.dir=parts.join('/');changed=true}
 }
 if(legacy.length){data.directories=dirs.filter(d=>!isLegacy(d.path));changed=true}
 if((data.folders||[]).some(isLegacy)){data.folders=data.folders.filter(p=>!isLegacy(p));changed=true}
 if(changed&&!await persist())throw Error('Não foi possível reorganizar as pastas antigas.')
}
function feedPath(){return canvaSocial+'/Posts'}
function canvaPanel(){
 const folder=localStorage.getItem(workKey('canvaFolder'))
 show('Canva · Sincronização','<form class="folderForm" id="feedImport"><label for="designLink">Link da pasta principal da Rision ou de uma arte</label><input type="url" required id="designLink" placeholder="https://www.canva.com/folder/…" value="'+(folder?'https://www.canva.com/folder/'+esc(folder):'')+'"><label><input type="checkbox" id="autoFeed" style="width:auto" checked> Sincronizar a cada minuto</label><p>Preenche as pastas existentes no site e cria somente as pastas correspondentes que faltarem no Canva. Instagram: Posts, Reels, Carrosséis, Stories e Vídeos. Não exclui arquivos. Funciona com o painel aberto e autorizado.</p><p id="canvaStatus" role="status">'+esc(canvaStatus)+'</p><button class="primary">Sincronizar agora</button></form><div class="actions">'+(folder?btn('Pausar sincronização','pauseCanva()'):'')+btn('Reconectar','connectCanva()')+btn('Desconectar','disconnectCanva()')+'</div>')
 $('#feedImport').onsubmit=e=>{
  e.preventDefault()
  const match=$('#designLink').value.trim().match(/^https:\/\/(?:www\.)?canva\.com\/(folder|design)\/([\w-]+)(?:[/?#]|$)/i)
  if(!match)return toast('Copie a URL da pasta ou do editor do Canva.')
  const [,type,id]=match
  if(type==='folder'){
   if($('#autoFeed').checked)localStorage.setItem(workKey('canvaFolder'),id)
   else localStorage.removeItem(workKey('canvaFolder'))
  }
  importCanva(type,id)
 }
}
function connectCanva(){location.assign('/api/integrations/canva/start')}
function pauseCanva(){localStorage.removeItem(workKey('canvaFolder'));close();toast('Sincronização pausada')}
function setCanvaStatus(s){canvaStatus=s;const el=$('#canvaStatus');if(el)el.textContent=s}
async function importCanva(type,id,auto=false){
 if(importingCanva||!ready||!services.canvaReady||Date.now()<canvaRetryAt){if(!auto)setCanvaStatus('Sincronização em andamento, aguardando limite da API ou conexão indisponível.');return}
 importingCanva=true
 const user=cloudUser,source=workKey('canvaFolder')
 const check=()=>{if(user!==cloudUser||!services.canvaReady||(auto&&localStorage.getItem(source)!==id))throw Error('Importação interrompida.')}
 const api=async(route,raw=false,body)=>{
  check()
  const r=await fetch('/api/integrations/canva/'+route,{method:'POST',headers:{'X-Rision':'1',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})
  if(r.status===401)services.canvaReady=false
  if(r.status===429)canvaRetryAt=Date.now()+300000
  if(!r.ok){const e=Error((await r.json().catch(()=>({}))).error||'Confira o acesso ao Canva.');e.status=r.status;throw e}
  return raw?r.blob():r.json()
 }
 let total=0,created=0,errors=[],seenFolders=new Set()
 const list=async(folderId)=>{
  let cursor='',seen=new Set(),items=[]
  do{
   if(seen.has(cursor))throw Error('O Canva repetiu uma página.')
   seen.add(cursor)
   const result=await api('folder/'+folderId+'?cursor='+encodeURIComponent(cursor))
   items.push(...result.items)
   cursor=result.continuation
  }while(cursor)
  return items
 }
 const save=async()=>{check();if(!await persist())throw Error('Não foi possível salvar a sincronização. Atualize o painel.')}
 const upload=async(blob)=>{
  check()
  if(!blob.size||blob.size>90000000||!['image/png','image/jpeg','image/webp','video/mp4'].includes(blob.type))throw Error('Arquivo incompatível ou maior que 90 MB.')
  return (await request('upload',{method:'POST',body:blob})).url
 }
 const importItem=async(item,path)=>{
  const [cat,...parts]=path.split('/'),dir=parts.join('/')
  const old=data.assets.filter(a=>a.canvaId===item.id)
  const current=old.filter(a=>a.canvaUpdatedAt===item.updatedAt&&a.canvaKind===item.type)
  if(current.length){
   if(current.some(a=>filePath(a)!==path)){
    for(const a of current){a.cat=cat;a.dir=dir}
    await save()
   }
   return
  }
  setCanvaStatus('Importando '+item.title+'…')
  const files=[]
  if(item.type==='image'){
   const blob=await api('asset/'+item.id,true),url=await upload(blob)
   const ext=blob.type==='image/jpeg'?'jpg':blob.type==='image/webp'?'webp':'png'
   files.push({url,kind:blob.type,name:item.title+' (prévia Canva).'+ext,canvaPreview:true})
  }else{
   const video=/^(reels?|vídeos?|videos?)$/i.test(directory(path).name)
   let job
   try{job=await api('export/'+item.id+(video?'?format=mp4':''))}catch(e){if(!video||e.status!==400)throw e;job=await api('export/'+item.id)}
   let result
   for(let i=0;i<40;i++){
    await new Promise(done=>setTimeout(done,1600))
    result=await api('progress/'+job.id)
    if(result.status!=='in_progress')break
   }
   if(result.status!=='success'||!result.count)throw Error('Exportação não concluída: '+item.title)
   for(let i=0;i<result.count;i++){
    const blob=await api('image/'+job.id+'?page='+i,true),url=await upload(blob)
    files.push({url,kind:blob.type,name:item.title+(result.count>1?' - '+(i+1):'')+(blob.type==='video/mp4'?'.mp4':'.png')})
   }
  }
  check()
  // Keep any previously scheduled file immutable; reuse IDs only when not referenced.
  const reusable=old.filter(a=>!data.queue.some(q=>q.asset===a.id))
  const keep=new Set(reusable.map(a=>a.id))
  data.assets=data.assets.filter(a=>!keep.has(a.id))
  data.assets.unshift(...files.map((f,i)=>({...f,id:reusable[i]?.id||uid(),cat,dir,canvaId:item.id,canvaKind:item.type,canvaUpdatedAt:item.updatedAt})))
  await save();total+=files.length
 }
 const remotePaths=new Map(),pending=[]
 const walk=async(folderId,parent)=>{
  if(seenFolders.has(folderId))return
  seenFolders.add(folderId)
  const items=await list(folderId)
  for(const item of items.filter(x=>x.type==='folder')){
   const target=canvaDestination(item.title,parent)
   // An unknown wrapper does not create any local directory.
   if(target&&target!==parent&&!remotePaths.has(target))remotePaths.set(target,item.id)
   await walk(item.id,target)
  }
  for(const item of items.filter(x=>x.type!=='folder')){
   if(parent)pending.push({item,path:parent===canvaSocial?canvaSocial+'/Posts':parent})
   else errors.push('Sem pasta correspondente: '+item.title)
  }
 }
 const ensureRemote=async(root)=>{
  const wanted=folders.flatMap((name,i)=>[name,...sub[i].map(c=>name+'/'+c)])
  for(const path of wanted){
   if(remotePaths.has(path))continue
   const parent=parentPath(path),parentId=parent?remotePaths.get(parent):root
   if(!parentId)continue
   try{const item=await api('create-folder/'+parentId,false,{name:directory(path).name});remotePaths.set(path,item.id);created++}
   catch(e){if([401,429].includes(e.status))throw e;errors.push(directory(path).name+': '+e.message)}
  }
 }
 try{
  setCanvaStatus('Verificando pastas e arquivos…')
  await cleanCanvaFolders()
  if(type==='design')await importItem({id,title:'Canva '+id,type:'design',updatedAt:0},feedPath())
  else{
   await walk(id,'')
   await ensureRemote(id)
   for(const {item,path} of pending){
    try{await importItem(item,path)}
    catch(e){if([401,429].includes(e.status)||!services.canvaReady)throw e;errors.push(item.title+': '+e.message)}
   }
  }
  if(!modal.open)refreshDirectory()
  const message=total+' arquivo(s) importado(s)/atualizado(s), '+created+' pasta(s) criada(s) no Canva. '+(errors.length?'Pendências: '+errors.slice(0,3).join(' · '):'Sincronização concluída.')
  setCanvaStatus(message)
  if(!auto||total||created||errors.length)toast(message)
 }catch(e){setCanvaStatus(e.message);toast(e.message)}finally{importingCanva=false}
}
function checkCanvaFolder(){
 const id=localStorage.getItem(workKey('canvaFolder'))
 if(id&&!document.hidden&&services.canvaReady&&!busy&&ready&&JSON.stringify(data)===saved)importCanva('folder',id,true)
}
setInterval(checkCanvaFolder,60000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkCanvaFolder()})
