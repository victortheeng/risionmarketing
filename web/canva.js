let canvaStatus='',canvaLoading=false
function connectCanva(){location.assign('/api/integrations/canva/start')}
function canvaPanel(){
 const cfg=services.canvaSync||{},folder=cfg.folder||localStorage.getItem(workKey('canvaFolder'))||'FAHdoyGfZyk'
 const status=cfg.last?'Última verificação: '+new Date(cfg.last).toLocaleString('pt-BR')+'. ':''
 show('Canva · Sincronização automática','<form class="folderForm" id="canvaSyncForm"><label for="canvaFolderUrl">Pasta principal da Rision no Canva</label><input type="url" id="canvaFolderUrl" required value="https://www.canva.com/folder/'+esc(folder)+'"><p>Sincronização centralizada a cada minuto no servidor, mesmo com o site fechado. Os arquivos são enviados apenas para as categorias existentes. Vídeos avulsos são enviados manualmente.</p><p id="canvaStatus" role="status">'+esc((cfg.enabled?'Ativa. ':'Inativa. ')+status+(cfg.message||canvaStatus))+'</p><button class="primary">'+(cfg.enabled?'Atualizar sincronização':'Ativar sincronização')+'</button></form><div class="actions">'+(cfg.enabled?btn('Pausar','pauseCanva()'):'')+btn('Reconectar','connectCanva()')+btn('Desconectar','disconnectCanva()')+'</div>')
 $('#canvaSyncForm').onsubmit=async e=>{
  e.preventDefault()
  if(canvaLoading)return
  const m=$('#canvaFolderUrl').value.trim().match(/^https:\/\/(?:www\.)?canva\.com\/folder\/([\w-]+)(?:[/?#]|$)/i)
  if(!m)return toast('Informe o link da pasta principal do Canva.')
  if(!services.canvaSync?.connected)return connectCanva()
  canvaLoading=true
  try{
   services.canvaSync=await request('integrations/canva/sync/enable',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({folder:m[1]})})
   localStorage.removeItem(workKey('canvaFolder'));canvaPanel();toast('Sincronização ativada no servidor.')
  }catch(e){toast(e.message);const p=$('#canvaStatus');if(p)p.textContent=e.message}finally{canvaLoading=false}
 }
}
async function pauseCanva(){
 try{services.canvaSync=await request('integrations/canva/sync/pause',{method:'POST'});canvaPanel();toast('Sincronização pausada.')}catch(e){toast(e.message)}
}
async function cleanCanvaFolders(){}
let canvaChecking=false
async function checkCanvaFolder(){
 if(!ready||!services.canvaReady||document.hidden||canvaChecking)return
 canvaChecking=true
 try{
  const cfg=await request('integrations/canva/sync/status')
  services.canvaSync=cfg
  const p=$('#canvaStatus')
  if(p)p.textContent=(cfg.enabled?'Ativa. ':'Inativa. ')+(cfg.last?'Última verificação: '+new Date(cfg.last).toLocaleString('pt-BR')+'. ':'')+(cfg.message||'')
  if(!cfg.enabled||busy||JSON.stringify(data)!==saved||modal.open)return
  const previous=rev,s=await request('state')
  if(busy||previous!==rev||JSON.stringify(data)!==saved||modal.open)return
  if(s.version!==rev&&s.data){
   if(editing&&JSON.stringify(job(editing))!==JSON.stringify(s.data.queue.find(q=>q.id===editing)))return
   data=s.data;rev=s.version;saved=JSON.stringify(data);menu()
   if(page===4||page===3||page>=5&&page<=9||page===11)refreshDirectory()
   if(page===2)board()
  }
 }catch{}finally{canvaChecking=false}
}
setInterval(checkCanvaFolder,60000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkCanvaFolder()})
