const folders=['Aplicações','Logo','Manual da marca','Papelaria','Redes sociais'],sub=[['Papéis de parede','Aplicações gerais','Texturas'],[],[],['Camiseta','Cartão de visita','Crachá'],['Posts','Reels','Carrosséis','Stories','Vídeos']],symbols=['wallpaper','swatch-book','book-open','shirt','instagram'],types=['Imagem','Reel','Vídeo','Story'],typeIcon=['image','clapperboard','video','circle-play'],pages=['Dashboard','Nova publicação','Fila de publicação','Biblioteca','Identidade visual',...folders,'Cronograma'],pageIcons=['layout-dashboard','plus','list-ordered','images','grid-2x2',...symbols,'calendar-days'],art=nav.innerHTML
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
 nav.innerHTML=[0,1,3,2].map(i=>{let s=['Visão geral','Publicações','Identidade visual','Cronograma'][i],active=i===0?page===0:i===1?page>0&&page<4:i===3?page===10:(page>=4&&page<10)||page===11;return '<details class="v16-navbox" '+(active?'open':'')+'><summary title="'+s+'" onclick="navAction(event,'+i+')"><span class="sv410-group-icon">'+icon(['layout-dashboard','send','palette','calendar-days'][i])+'</span><span class="sv410-group-label">'+s+'</span>'+(i&&i!==3?'<span class="sv410-group-chevron">'+icon('chevron-right')+'</span>':'')+'</summary>'+(i&&i!==3?'<div class="v16-navlinks">'+(i===1?[2,1,3]:[4,5,6,7,8,9]).map(j=>btn(j===4?'Visão da marca':j>=5?esc(directory(folders[j-5]).name):pages[j],'go('+j+')',j>=5?directory(folders[j-5]).symbol:pageIcons[j],'nav-item '+(page===j?'selected':''))).join('')+(i===2?folderMenu():'')+'</div>':'')+'</details>'}).join('')+art
 $('#count').textContent=data.queue.filter(q=>q.stage!==3).length||''
}
function go(n=0,dir=''){if(modal.open)close();page=n;folder=n===11?dir.split('/')[0]:folders[n-5]||'';subdir=n===11?dir.split('/').slice(1).join('/'):dir;document.body.classList.remove('open');if(innerWidth<=930)document.body.classList.remove('v17-collapsed');menu();main.oninput=null;if(!n)dashboard();else if(n===1)editor();else if(n===2)board();else if(n===3)library();else if(n===10)calendarPage();else brand();window.scrollTo(0,0)}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();searchBox()}})
function searchBox(){show('Buscar','<br><input id="query" placeholder="Arquivo ou legenda"><div id="hits"></div>');let input=$('#query');input.oninput=()=>{$('#hits').innerHTML=[...data.assets.map(a=>[a.name,"view('"+a.id+"')",'files']),...data.queue.map(q=>[q.caption||types[q.type],"edit('"+q.id+"')",'calendar-days'])].filter(([s])=>s.toLowerCase().includes(input.value.toLowerCase())).slice(0,15).map(([s,f,i])=>btn(esc(s.slice(0,44)),f,i,'wide')).join('')||empty('Nenhum resultado','search')};input.oninput();input.focus()}
async function request(path,opts={}){let r=await fetch('/api/'+path,{...opts,headers:{'X-Rision':'1',...(path.startsWith('supabase/')?{}:{'X-Rision-Workspace':cloudUser||'legacy'}),...opts.headers}});if(!r.ok)throw Error((await r.json()).error||'Não foi possível concluir.');return r.json()}
let saved=''
async function persist(){try{if(!ready)throw Error('Armazenamento indisponível. Recarregue a página.');let body=JSON.stringify(data),r=await request('state',{method:'PUT',body,headers:{version:rev}});rev=r.version;saved=body;menu();return true}catch(e){if(saved)data=JSON.parse(saved);toast(e.message);return false}}

function media(a,play=false){if(!a)return '';let url=esc(a.url);if(a.kind.startsWith('video/'))return '<video '+(play?'controls':'muted preload="metadata"')+' playsinline src="'+url+'#t=0.1"></video>';if(/^image\/(jpeg|png|webp|avif|gif)$/.test(a.kind))return '<img loading="lazy" alt="'+esc(a.name)+'" src="'+url+'">';return '<div class="media">'+icon('file-text')+'</div>'}
const visual=a=>/^(image\/(jpeg|png|webp|avif|gif)|video\/(mp4|webm|quicktime))$/.test(a.kind)
function gallery(items,pick=false){return items.length?'<div class="gallery">'+items.map(a=>'<div class="file"><button style="width:100%;display:block;padding:0;border:0;text-align:left" onclick="'+(pick?'choose':'view')+'(\''+a.id+'\')">'+media(a)+'<span class="caption">'+esc(a.name)+'</span></button>'+(pick?'':'<div class="actions"><a download="'+esc(a.name)+'" href="'+esc(a.url)+'">Baixar</a>'+(visual(a)?btn('Usar',"choose('"+a.id+"')",'send'):'')+'</div>')+'</div>').join('')+'</div>':empty('Nenhum arquivo nesta pasta')}
function view(id){let a=byId(id);show('Arquivo','<div class="previewBox">'+media(a,true)+'</div><p style="overflow-wrap:anywhere">'+esc(a.name)+'</p><div class="actions"><a href="'+esc(a.url)+'" download="'+esc(a.name)+'">Baixar</a>'+btn('Mover',"moveFile('"+id+"')",'folders')+btn('Copiar link',"copyLink('"+id+"')",'copy')+(a.kind.startsWith('image/')?btn('Enviar ao Canva',"toCanva('"+id+"')",'image'):'')+btn('Excluir',"erase('"+id+"')",'trash-2')+'</div><p>Link privado · Abrir o <a href="https://www.canva.com/" target="_blank" rel="noopener">Canva</a>.</p>')}
async function copyLink(id){try{await navigator.clipboard.writeText(location.origin+byId(id).url);toast('Link privado copiado')}catch{toast('Cópia indisponível no navegador.')}}
async function erase(id){if(data.queue.some(q=>q.asset===id))return toast('Arquivo em uso na fila.');if(!confirm('Excluir o arquivo?'))return;let a=byId(id);data.assets=data.assets.filter(x=>x!==a);if(await persist()){if(chosen===id)chosen=null;go(page,page===11?currentPath():subdir);await request(a.url.slice(5),{method:'DELETE'})}}
async function upload(pick=false){
 let input=document.createElement('input');input.type='file';input.multiple=!pick;if(pick||page<=3)input.accept='image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm'
 let cat=page>=5?folder:'Posts',dir=subdir
 input.onchange=async()=>{if(!input.files.length)return
 try{let last;for(let f of input.files){if(f.size>90000000||!f.size)throw Error('Use um arquivo de até 90 MB.');toast('Enviando '+f.name);let {url}=await request('upload',{method:'POST',body:f});last=uid();data.assets.unshift({url,id:last,kind:f.type,name:f.name,cat,dir});if(!await persist())return}toast('Arquivos salvos');if(pick)choose(last);else refreshDirectory()}catch(e){toast(e.message)}};input.click()}
function library(){directoryPage()}
function choose(id){if(page===1)readDraft();if(chosen!==id&&draft.caption&&draft.caption===autoText)draft.caption='';chosen=id;if(page!==1){draft={};editing=null}if(draft.type!==3)draft.type=byId(id).kind.startsWith('video')?(draft.type===2?2:1):0;go(1)}
function picker(){show('Escolher mídia','<br>'+btn('Enviar do dispositivo','upload(true)','upload','primary')+gallery(data.assets.filter(visual),true))}
function brand(){
 if(page===4){main.innerHTML=heading('Identidade visual','Rision Solar',btn('Exportar','exportDialog()','cloud-download')+btn('Nova pasta','addFolder()','folder-plus','primary'))+'<article><div class="row between"><h2>Paleta de cores</h2>'+btn('Nova cor','addColor()','plus','link')+'</div><div class="swatches">'+data.colors.map((c,i)=>'<div><button class="colorChip" aria-label="Editar cor '+esc(c)+'" style="background:'+esc(c)+'" onclick="addColor('+i+')"></button><div class="row">'+btn(c.toUpperCase(),'copyColor('+i+')','copy')+btn('','color('+i+')','x')+'</div></div>').join('')+'</div></article><br><h2>Materiais da marca</h2>'+folderCards('')+'<article><details><summary>Orientações da marca</summary><textarea id="guide" placeholder="Tipografia e tom de voz">'+esc(data.guide)+'</textarea>'+btn('Salvar',"saveGuide()",'check')+'</details></article>';return}
 directoryPage()
}
async function saveGuide(){data.guide=$('#guide').value;if(await persist())toast('Orientações salvas')}
async function color(i,v){if(v)data.colors[i]=v;else if(confirm('Excluir esta cor?'))data.colors.splice(i,1);await persist();brand()}

async function copyColor(i){try{await navigator.clipboard.writeText(data.colors[i].toUpperCase());toast('Cor copiada')}catch{toast('Não foi possível copiar.')}}
let draft={}
chosen=draft.asset;editing=draft.id
function readDraft(){if(!$('#caption'))return;draft={asset:chosen,id:editing,n:+$('#network').value,type:+$('#format').value,caption:$('#caption').value,time:$('#when')?.value||''};localStorage.setItem(workKey('composer'),JSON.stringify(draft))}
function reset(){draft={};editing=chosen=null;localStorage.removeItem(workKey('composer'))}
function edit(id){let q=job(id);if(!q)return;if(q.stage>=3||q.remote||q.container&&q.stage===2)return show(q.stage===2?'Agendado na rede':'Publicação','<p>'+esc(q.caption)+'</p><p>'+esc(q.note||'')+'</p>'+btn('Duplicar',"duplicate('"+id+"')",'copy'));draft={...q};editing=id;chosen=q.asset;go(1)}
function duplicate(id){draft={...job(id),time:''};editing=null;chosen=draft.asset;go(1)}
function editor(){
 let a=byId(chosen),scheduled=!!draft.time
 main.innerHTML=heading(editing?'Editar publicação':'Nova publicação','Rision Solar',btn('Limpar','reset();editor()','x'))+
 '<div class="grid composer"><article><h2>Conteúdo</h2><div class="row"><div class="field"><label for="network">Rede</label>'+select('network',net,draft.n)+'</div><div class="field"><label for="format">Formato</label>'+select('format',types,draft.type)+'</div></div>'+
 '<div class="mediaActions">'+btn(a?'Trocar mídia':'Escolher da biblioteca','picker()','images','drop')+btn('Enviar arquivo','upload(true)','upload','drop')+'</div>'+
 '<div id="captionArea"><div class="row between"><label for="caption">Legenda</label>'+btn('Sugerir legenda','suggest(true)','sparkles','link ai')+'</div><textarea id="caption" maxlength="2200" placeholder="Escolha a mídia para receber uma sugestão ou escreva aqui…">'+esc(draft.caption)+'</textarea><div class="muted" id="generation"></div></div>'+
 '<div class="mode">'+btn('Publicar agora','setMode(false)','send')+btn('Agendar','setMode(true)','calendar-clock')+'</div><div id="timeArea"></div><div class="actions between">'+btn('Salvar rascunho','commit(0)','notebook-pen')+'<button class="primary" id="submitPost"></button></div><p id="note"></p>'+(editing?btn('Excluir da fila','removeJob()','trash-2','link'):'')+'</article>'+
 '<article><h2>Prévia</h2><div class="previewBox"><div class="row" id="author"></div>'+(a?media(a,true):empty('Escolha uma imagem ou vídeo','image'))+'<p id="copy"></p></div></article></div>'
 main.oninput=preview
 setMode(scheduled)
 if(a&&draft.type!==3&&!draft.caption)suggest()
 $('#format').onchange=()=>{preview();if(draft.type!==3&&!draft.caption&&a)suggest()}
}
function preview(){
 readDraft()
 $('#author').innerHTML=icon(net[draft.n].toLowerCase())+'<b>'+(draft.n?'Rision Solar':'rision.solar')+'</b> · '+types[draft.type]
 $('#captionArea').hidden=draft.type===3
 $('#copy').textContent=draft.type===3?'':draft.caption
 $('#note').textContent=($('#when')?(!account?'Sem autorização da Meta, o post fica apenas no planejamento.':draft.n&&draft.type===0?'O Facebook recebe o agendamento.':'Mantenha esta aba ativa e a sessão conectada para o envio.'):'')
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
 const lanes=['Rascunhos','Agendados','Publicados'],symbols=['notebook-pen','calendar-clock','circle-check']
 main.innerHTML=heading('Publicações','Rision Solar','')+'<div class="board">'+lanes.map((s,i)=>{
 let items=data.queue.filter(q=>(q.stage===3?2:[2,4].includes(q.stage)?1:0)===i)
 if(i===1)items.sort((a,b)=>when(a.time)-when(b.time))
 if(i===2)items.sort((a,b)=>(b.publishedAt||when(b.time)||0)-(a.publishedAt||when(a.time)||0))
 return '<div class="lane"><h2 class="row">'+icon(symbols[i])+s+'<span>'+items.length+'</span></h2>'+(items.map(q=>'<button class="block" onclick="edit(\''+q.id+'\')">'+media(byId(q.asset))+'<span class="caption"><span class="row between">'+tag(q)+icon(net[q.n].toLowerCase())+'</span><br>'+esc((q.caption||byId(q.asset)?.name||'Sem legenda').slice(0,95))+'<small>'+(i===2&&q.publishedAt?br(q.publishedAt):i===1&&q.time?br(when(q.time)):'')+'</small><small>'+esc(i===1&&!q.remote&&when(q.time)<Date.now()-300000?'Horário passado · reprograme':q.note)+'</small></span></button>').join('')||empty(['Nenhum rascunho','Nenhuma publicação agendada','Nenhuma publicação enviada'][i],symbols[i]))+'</div>'
 }).join('')+'</div>'
}
async function commit(stage){
 if(busy)return;readDraft();let a=byId(chosen),q={...draft,id:editing||uid(),stage}
 if(stage===3)q.time=''
 if(stage>1){
 if(!a)return toast('Escolha uma mídia da biblioteca.')
 if((q.type===0&&!a.kind.startsWith('image'))||([1,2].includes(q.type)&&!a.kind.startsWith('video')))return toast('Confira o formato e a mídia.')
 if(stage===2&&!(when(q.time)>Date.now()))return toast('Escolha uma data futura.')
 if(services.server&&(stage===2||!account)){
 if(q.n&&[1,3].includes(q.type))return toast('Reel e Story estão disponíveis para Instagram.')
 if(!q.n&&a.kind.startsWith('image')&&a.kind!=='image/jpeg')return toast('Use uma imagem JPEG para o envio automático pelo Instagram.')
 if(!confirm('Autorizar envio pelo servidor para '+net[q.n]+' · Página '+services.pageId+(stage===2?' em '+br(when(q.time)):' na próxima execução, em cerca de um minuto')+'?'))return
 if(stage===3){stage=2;q.stage=2;q.time=local(Date.now())}
 q.server=true;q.owner=services.pageId;q.note='Autorizado · envio pelo servidor'
 }else{
 if(!account&&stage===3)return toast('Autorize a conta pelo perfil no topo. Você pode salvar o post na fila.')
 if(account){
 if(!q.n&&!account.instagram_business_account)return toast('Instagram profissional não vinculado.')
 if(q.n&&[1,3].includes(q.type))return toast('Reel e Story estão disponíveis para Instagram. Para Facebook, escolha Imagem ou Vídeo.')
 let native=stage===2&&q.n===1&&q.type===0
 if(native&&(when(q.time)-Date.now()<610000||when(q.time)-Date.now()>29*86400000))return toast('Para fotos no Facebook, escolha entre 11 minutos e 29 dias.')
 if(!confirm((stage===2?'Autorizar envio em '+br(when(q.time)):'Publicar agora')+' em '+net[q.n]+' · '+account.name+'?'+(native?' A programação será enviada ao Facebook.':stage===2?' Mantenha esta aba ativa e conectada.':'')))return
 q.owner=account.id;q.note='Autorizado · requer aba ativa'
 if(native)q.native=true
 }else q.note='Planejado · falta autorizar o envio'
 }
 }
 data.queue=data.queue.filter(x=>x.id!==q.id);data.queue.push(q)
 if(stage===3){q.stage=0;q.note='Enviando…'}
 if(await persist()){reset();go(2);if(stage===3||q.native)await deliver(q)}
}
let config=localStorage.config==='1781254203339142'?'':localStorage.config||'',loaded='',appId=localStorage.appId||'1806810747095750'
async function settings(legacy=false){
if(!legacy&&!account){
 try{services=await request('integrations/status',{cache:'no-store'})}catch{return toast('Não consegui consultar a conexão. Atualize o painel e entre novamente.')}
 const fallback=btn('Facebook e publicação','settings(true)')
 if(!services.unified)return show('Conexão do Instagram','<p>'+ (services.unified===false?'A versão ativa em '+esc(location.hostname)+' ainda não recebeu META_APP_SECRET. Confira o deploy de produção e o nome da variável em Settings → Variables and Secrets.':'Não consegui consultar a configuração. Atualize o painel e entre novamente.')+'</p><div class="actions">'+fallback+'</div>')
 const action=services.metaSession?btn('Desconectar','logoutUnified()'):btn('Continuar com a Meta',"location.assign('/api/integrations/meta/start')",'instagram','primary')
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
 if(q.n){if(q.native){form.append('published','false');form.append('scheduled_publish_time',String(Math.floor(when(q.time)/1000)))}
 form.append(video?'description':'message',q.caption);out=await send(fb+(video?'/videos':'/photos'),form)}
 else{
 let fields=q.type===3?{media_type:'STORIES'}:{caption:q.caption}
 if(video){if(q.type!==3)fields.media_type='REELS';fields.upload_type='resumable'}
 else{form.append('published','false');let temp=await send(fb+'/photos',form),photo=await api(temp.id,{fields:'images'},false,token);fields.image_url=photo.images[0].source}
 let c=await api(ig+'/media',fields,true,token)
 if(video){let r=await fetch('https://rupload.facebook.com/ig-api-upload/v25.0/'+c.id,{method:'POST',headers:{Authorization:'OAuth '+token,offset:'0',file_size:String(file.size)},body:file});if(!r.ok)throw Error('Falha no envio do vídeo')}
 for(let i=0;i<30;i++){let check=await api(c.id,{fields:'status_code'},false,token);if(check.status_code==='FINISHED')break;if(['ERROR','EXPIRED'].includes(check.status_code)||i===29)throw Error('Mídia não processada pelo Instagram');await new Promise(r=>setTimeout(r,5000))}
 out=await api(ig+'/media_publish',{creation_id:c.id},true,token)}
 if(!out.id)throw Error('Sem confirmação da rede');q.note=q.native?'Agendado no Facebook · gerencie pela rede':'Publicado · '+br(Date.now());q.stage=q.native?2:3;if(!q.native)q.publishedAt=Date.now();q.remote=out.post_id||out.id;sync()
 }catch(e){q.stage=0;q.note='Confira antes de reenviar · '+e.message;toast(q.note)}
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
 if(s.metrics?.at&&(!s.metrics.pageId||!localStorage.getItem(workKey('pageId'))||s.metrics.pageId===localStorage.getItem(workKey('pageId')))){
  igStats=s.metrics.ig||null
  posts=s.metrics.rows.map(p=>({...p,d:Math.floor((Date.now()-10800000)/86400000)-Math.floor((p.at-10800000)/86400000)}))
  connected=true;stamp=br(s.metrics.at);sourceWarning=s.metrics.partial?' · Sincronização parcial':' · Última sincronização';update()
 }
 if(s.data)data=s.data;if(editing&&!job(editing))editing=null;saved=JSON.stringify(data);menu();if(page===0)dashboard();if(page>1)go(page,page===11?currentPath():subdir)
 if(!cloudUser&&!s.data&&localStorage.assets){for(let a of JSON.parse(localStorage.assets)){if(!a.url.startsWith('data:'))continue;let f=await (await fetch(a.url)).blob(),{url}=await request('upload',{method:'POST',body:f});data.assets.push({id:uid(),name:a.name,kind:f.type,cat:'Aplicações',dir:'Aplicações gerais',url})}await persist()}
 }catch(e){toast(e.message);return}
 try{await cleanCanvaFolders();if(page===4||page===3||page>=5&&page<=9||page===11)refreshDirectory()}catch(e){toast(e.message)}
 checkCanvaFolder()
 if(services.metaSession)syncUnified();else restoreMeta()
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
