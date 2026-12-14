let services={},driveAuth='',driveExpiry=0
function themeSwitch(toggle=true){
 const root=document.documentElement
 if(toggle)root.dataset.theme=localStorage.theme=root.dataset.theme==='dark'?'light':'dark'
 const dark=root.dataset.theme==='dark',b=$('#themeToggle')
 b.innerHTML=icon(dark?'sun':'moon')
 b.title='Usar modo '+(dark?'claro':'escuro')
 b.setAttribute('aria-label',b.title)
}
themeSwitch(false)
function customFolders(){return data.folders||[]}
function folderMenu(){return customFolders().map((s,i)=>btn(esc(s),'openFolder('+i+')','folder','nav-item '+(folder===s?'selected':''))).join('')}
function openFolder(i){go(11,customFolders()[i])}
function extraTiles(){return customFolders().map((s,i)=>tile(esc(s),'folder','openFolder('+i+')',data.assets.filter(a=>a.cat===s))).join('')}
function addFolder(){
 show('Nova pasta','<form class="folderForm"><input required maxlength="60" placeholder="Nome da pasta" aria-label="Nome da pasta"><button class="primary">Criar pasta</button></form>')
 $('.folderForm').onsubmit=async e=>{
 e.preventDefault()
 const name=$('.folderForm input').value.trim()
 if(!name||/[\\/]/.test(name)||['.','..'].includes(name))return toast('Escolha um nome válido.')
 if([...folders,...customFolders(),'Posts'].some(x=>x.toLowerCase()===name.toLowerCase()))return toast('Já existe uma pasta com esse nome.')
 data.folders=[...customFolders(),name]
 if(await persist())go(4)
 }
}
async function loadConnections(){
 try{services=await request('integrations/status')}catch{services={}}
 if(services.metaAppId&&!appId)appId=services.metaAppId
 if(services.googleId||localStorage.driveClient)googleScript()
 if(location.search.includes('canva=')){
 const ok=new URLSearchParams(location.search).get('canva')==='ok'
 history.replaceState(null,'',location.pathname)
 toast(ok?'Canva conectado. Escolha a imagem para enviar.':'Não foi possível conectar o Canva.')
 }
}
function integrations(){
 const row=(name,state,action,label)=>'<div class="integration"><div><strong>'+name+'</strong><span>'+esc(state)+'</span></div>'+btn(label,action)+'</div>'
 show('Integrações','<br>'+row('Instagram e Facebook',account?.name||'Sem sessão no navegador','settings()',account?'Gerenciar':'Conectar')+
 row('Automação da Meta',services.server?'Servidor configurado':'Aguardando configuração','automationInfo()','Ver detalhes')+
 row('Google Drive',driveExpiry>Date.now()?'Autorizado':googleId()?'Pronto para autorizar':'ID do Google pendente','googleSettings()','Configurar')+
 row('Canva',services.canvaReady?'Conectado':services.canva?'Disponível':'Aplicativo pendente','canvaSetup()',services.canvaReady?'Gerenciar':'Conectar')+
 row('Supabase',cloudUser?'Sessão ativa':'Desconectado','cloudPanel()','Conta'))
}
function automationInfo(){
 show('Automação da Meta','<p>'+(services.server?'O servidor verifica os envios autorizados a cada minuto e atualiza os indicadores a cada 15 minutos.':'Para publicar com o navegador fechado, configure as credenciais da página e do servidor na Netlify. Enquanto isso, a publicação automática pelo navegador depende de uma sessão ativa.')+'</p><p>Os posts apenas planejados precisam de confirmação no editor.</p><p><a target="_blank" rel="noopener" href="https://github.com/victortheeng/risionmarketing/blob/main/INTEGRACOES.md">Configurar integrações</a></p>')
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
 for(const [i,name] of [...folders,...customFolders()].entries()){
 paths.add(safeName(name))
 for(const child of sub[i]||[])paths.add(safeName(name)+'/'+safeName(child))
 }
 function add(path,blob){
 let final=path,j=1
 while(names.has(final))final=path.replace(/([^/]+)$/,(m)=>++j+'-'+m)
 names.add(final);files.push({path:final,blob})
 }
 add('Paleta.txt',async()=>new Blob([data.colors.join('\n')],{type:'text/plain'}))
 add('Orientações.txt',async()=>new Blob([data.guide||''],{type:'text/plain'}))
 for(const a of data.assets.filter(a=>a.cat!=='Posts')){
 const path=safeName(a.cat)+(a.dir?'/'+safeName(a.dir):'')
 paths.add(safeName(a.cat));paths.add(path)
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
 if(services.canvaReady)return show('Canva','<p>Envie imagens pela prévia de um arquivo.</p>'+btn('Desconectar','disconnectCanva()'))
 if(!services.canva)return show('Canva','<p>Cadastre a integração Canva Connect e configure o ID e o segredo na Netlify. Depois, autorize sua conta aqui.</p><p><a href="https://github.com/victortheeng/risionmarketing/blob/main/INTEGRACOES.md" target="_blank" rel="noopener">Ver instruções</a></p>')
 location.assign('/api/integrations/canva/start')
}
async function disconnectCanva(){await request('integrations/canva/logout',{method:'POST'});services.canvaReady=false;integrations()}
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
  if(!account&&s.metrics?.at){
   igStats=s.metrics.ig||null
   posts=s.metrics.rows.map(p=>({...p,d:Math.floor((Date.now()-10800000)/86400000)-Math.floor((p.at-10800000)/86400000)}))
   connected=true;stamp=br(s.metrics.at);sourceWarning=s.metrics.partial?' · Sincronização parcial':''
  }
  update()
 }catch{}
},60000)
function pendingSummary(){
 const pending=data.queue.filter(q=>q.stage!==3)
 show('Pendências',pending.map(q=>'<div class="integration"><div><strong>'+esc((q.caption||byId(q.asset)?.name||'Sem legenda').slice(0,60))+'</strong><span>'+esc(q.stage===0?'Rascunho':q.note)+' · '+net[q.n]+'</span></div></div>').join('')||empty('Nenhuma pendência','bell'))
}
