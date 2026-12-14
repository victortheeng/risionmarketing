let cloudUser=null,legacyEnabled=false,checking=false
const workKey=k=>cloudUser?'rision:'+cloudUser+':'+k:k
function cloudPanel(message=''){
 const status=cloudUser?'Dados e arquivos privados no Supabase.':legacyEnabled?'O armazenamento atual continua disponível ao sair do Supabase.':'Use a conta autorizada no projeto da Rision.'
 const form='<form id="cloudForm"><label for="mail">E-mail</label><input id="mail" name="email" type="email" autocomplete="username" required><label for="pass">Senha</label><input name="password" id="pass" type="password" autocomplete="current-password" required><div class="actions"><button class="primary" type="submit">Entrar no Supabase</button></div></form>'
 show('Supabase','<p>'+status+'</p>'+(cloudUser?(legacyEnabled?btn('Importar dados anteriores','importRision()','upload','wide'):'')+btn('Sair','cloudLogout()','circle-user-round'):form)+'<p role="alert" id="cloudError">'+esc(message)+'</p>')
 if(!cloudUser){
 $('#cloudForm').onsubmit=async event=>{
  event.preventDefault()
  const form=event.currentTarget,b=form.querySelector('button')
  b.disabled=true
  try{
   const login=await request('supabase/login',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(form)))})
   form.reset()
   const state=await request('supabase/session')
   if(!state.user||state.user!==login.user)throw Error('Permita os cookies deste site para entrar.')
   location.reload()
  }catch(e){$('#cloudError').textContent=e.message;b.disabled=false}
 }
 }
}
async function importRision(){
 if(!confirm('Copiar os arquivos, a paleta e a fila anteriores para esta conta? A paleta atual será substituída. Reconfirme os envios pendentes após importar.'))return
 try{await request('import',{method:'POST'});location.reload()}catch(e){toast(e.message)}
}
async function cloudLogout(){
 try{await request('supabase/logout',{method:'POST'});location.reload()}catch(e){toast(e.message)}
}
async function initCloud(){
 if(!$('#database'))return true
 try{
  const state=await request('supabase/session')
  cloudUser=state.user
  legacyEnabled=!!state.legacy
  if(cloudUser){$('#database').classList.add('linked');$('#database span').textContent='Conectado'}
  if(!cloudUser&&!legacyEnabled){lockCloud();return false}
  setInterval(checkSession,60000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkSession()})
  return true
 }catch(e){lockCloud(e.message);return false}
}
function lockCloud(message){
 ready=false
 document.body.classList.add('cloud-lock')
 main.innerHTML='<article><img src="rision-solar.svg" alt="Rision Solar"><h1>Marketing</h1><p>Entre para acessar o painel.</p>'+btn('Entrar','cloudPanel()','circle-user-round','primary')+'</article>'
 cloudPanel(message)
}
async function checkSession(){
 if(checking)return
 checking=true
 try{const s=await request('supabase/session');if((s.user||null)!==cloudUser)location.reload()}
 catch(e){if(cloudUser){lockCloud(e.message)}}
 finally{checking=false}
}
