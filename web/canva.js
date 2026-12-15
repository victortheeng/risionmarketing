let importingCanva=false
function feedPath(){
 const paths=directoryList().filter(p=>directory(p).name.trim().toLowerCase()==='feed')
 return paths.find(p=>p.startsWith('Posts/'))||paths[0]||'Posts/Feed'
}
function canvaPanel(){
 const folder=localStorage.getItem(workKey('canvaFolder'))
 show('Canva → Feed','<form class="folderForm" id="feedImport"><label for="designLink">Link da pasta ou da arte no Canva</label><input type="url" required id="designLink" placeholder="https://www.canva.com/folder/…" value="'+(folder?'https://www.canva.com/folder/'+esc(folder):'')+'"><label><input type="checkbox" id="autoFeed" style="width:auto" '+(folder?'checked':'')+'> Buscar novos designs da pasta a cada 10 minutos</label><p>Funciona com este navegador aberto e o Canva conectado. Cada página vira um PNG. Artes já importadas são ignoradas.</p><button class="primary">Importar para o Feed</button></form><div class="actions">'+(folder?btn('Pausar sincronização','pauseCanva()'):'')+btn('Reconectar','connectCanva()')+btn('Desconectar','disconnectCanva()')+'</div>')
 $('#feedImport').onsubmit=e=>{
  e.preventDefault()
  const match=$('#designLink').value.trim().match(/^https:\/\/(?:www\.)?canva\.com\/(folder|design)\/([\w-]+)(?:[/?#]|$)/i)
  if(!match)return toast('Copie a URL da pasta ou do editor do Canva.')
  const [,type,id]=match
  if(type==='folder'){
   if($('#autoFeed').checked)localStorage.setItem(workKey('canvaFolder'),id)
   else localStorage.removeItem(workKey('canvaFolder'))
  }
  close()
  importCanva(type,id)
 }
}
function connectCanva(){location.assign('/api/integrations/canva/start')}
function pauseCanva(){localStorage.removeItem(workKey('canvaFolder'));close();toast('Sincronização pausada')}
async function importCanva(type,id,auto=false){
 if(importingCanva||!ready||!services.canvaReady)return
 importingCanva=true
 const user=cloudUser,source=workKey('canvaFolder'),path=feedPath(),[cat,...parts]=path.split('/')
 const check=()=>{if(user!==cloudUser||!services.canvaReady||(auto&&localStorage.getItem(source)!==id))throw Error('Importação interrompida.')}
 const api=async(route,raw=false)=>{
  check()
  const r=await fetch('/api/integrations/canva/'+route,{method:'POST',headers:{'X-Rision':'1'}})
  if(r.status===401)services.canvaReady=false
  if(!r.ok)throw Error((await r.json()).error||'Confira o acesso ao Canva.')
  return raw?r.blob():r.json()
 }
 let total=0
 try{
  if(!auto)toast('Buscando artes no Canva…')
  const items=[],seen=new Set()
  if(type==='design')items.push({id,title:'Canva '+id})
  else{
   let cursor=''
   do{
    if(seen.has(cursor))throw Error('O Canva repetiu uma página. Tente novamente.')
    seen.add(cursor)
    const page=await api('folder/'+id+'?cursor='+encodeURIComponent(cursor))
    items.push(...page.items)
    cursor=page.continuation
   }while(cursor)
  }
  for(const item of items){
   if(data.assets.some(a=>a.canvaId===item.id))continue
   if(!auto)toast('Importando '+item.title+'…')
   const job=await api('export/'+item.id)
   let result
   for(let i=0;i<40;i++){
    await new Promise(done=>setTimeout(done,1600))
    result=await api('progress/'+job.id)
    if(result.status!=='in_progress')break
   }
   if(result.status!=='success'||!result.count)throw Error('O Canva não concluiu a exportação de '+item.title+'.')
   const files=[]
   for(let i=0;i<result.count;i++){
    const blob=await api('image/'+job.id+'?page='+i,true)
    check()
    if(!blob.size||blob.size>90000000||blob.type!=='image/png')throw Error('PNG inválido ou maior que 90 MB.')
    const {url}=await request('upload',{method:'POST',body:blob})
    files.push({id:uid(),url,cat,dir:parts.join('/'),canvaId:item.id,kind:'image/png',name:item.title+(result.count>1?' - '+(i+1):'')+'.png'})
   }
   check()
   data.assets.unshift(...files)
   if(!await persist())return
   total+=files.length
   if(page===3||page===11)refreshDirectory()
  }
  if(!auto&&directoryList().includes(path))visitDirectory(encodeURIComponent(path))
  if(!auto||total)toast(total?total+' arquivo(s) no Feed.':items.length?'Essas artes já estão no acervo.':'Nenhum design nesta pasta.')
 }catch(e){toast(e.message)}finally{importingCanva=false}
}
function checkCanvaFolder(){
 const id=localStorage.getItem(workKey('canvaFolder'))
 if(id&&!document.hidden&&services.canvaReady)importCanva('folder',id,true)
}
setInterval(checkCanvaFolder,600000)
