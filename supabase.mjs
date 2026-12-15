const sbOrigin='https://qiankajzbttdkkesbeea.supabase.co'
const sbKey='sb_publishable_uZB2cJM_97lEzxxNo0kQzg_lrxKrE1H'
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const sessionPrefix='__Host-rision-'
function readSession(req){
 const cookies=Object.fromEntries((req.headers.get('cookie')||'').split(/; */).map(pair=>pair.split('=')))
 return {access:cookies[sessionPrefix+'access'],refresh:cookies[sessionPrefix+'refresh'],uid:cookies[sessionPrefix+'user']}
}
function cookieResponse(session,extra={}){
 const res=result({...extra,user:session?.user.id||null})
 for(const [key,value] of Object.entries({access:session?.access_token,refresh:session?.refresh_token,user:session?.user.id})){
  const seconds=!session?0:key==='access'?Math.max(1,session.expires_in-60):604800
  res.headers.append('Set-Cookie',sessionPrefix+key+'='+(value||'')+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+seconds)
 }
 return res
}
async function sbCall(path,token,options={}){
 const headers=new Headers(options.headers)
 headers.set('apikey',sbKey)
 if(token)headers.set('Authorization','Bearer '+token)
 return fetch(sbOrigin+path,{...options,headers,redirect:'manual'})
}
const dbPath='/rest/v1/rision_workspaces'
const storagePath='/storage/v1/object/rision-marketing/'
async function authenticate(req,action,session){
 if(req.method!=='POST')return result({},405)
 if(action==='logout'){
  if(session.access)await sbCall('/auth/v1/logout?scope=local',session.access,{method:'POST'}).catch(()=>{})
  return cookieResponse(null)
 }
 const login=action==='login'
 if(!login&&!session.refresh)return result({error:'Entre novamente no Supabase.'},401)
 let body
 if(login){
  const {email,password}=await req.json()
  if(!email||!password)return result({error:'Preencha e-mail e senha.'},400)
  body={email,password}
 }else body={refresh_token:session.refresh}
 const response=await sbCall('/auth/v1/token?grant_type='+(login?'password':'refresh_token'),null,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!response.ok)return result({error:response.status===429?'Aguarde antes de tentar novamente.':login?'Confira o e-mail, a senha e a confirmação da conta.':'Sessão expirada. Entre novamente.'},401)
 const next=await response.json()
 if(!uuidPattern.test(next.user?.id)||!next.access_token||!next.refresh_token)return result({error:'Resposta de autenticação inválida.'},502)
 if(login){
  let probe=await sbCall(dbPath+'?select=version&limit=1',next.access_token)
  if(!probe.ok)return dbError(probe)
  if(!(await probe.json()).length)return result({error:'A conta ainda não tem acesso. Adicione o ID do usuário em rision_workspaces no Supabase.'},403)
 }
 return cookieResponse(next,{legacy:false})
}
function dbError(response){
 const status=response.status
 if(status===409)return result({error:'Há uma versão mais recente. Atualize a página.'},409)
 if(status===404)return result({error:'Execute a migração do banco da Rision no SQL Editor do Supabase.'},503)
 if(status===401||status===403)return result({error:'Confirme a sessão e as permissões do Supabase.'},status)
 return result({error:'Falha no Supabase. Confira a configuração e o limite de arquivos.'},502)
}
async function supabaseStore(req,p,session){
 const {access,uid}=session
 if(!access||!uuidPattern.test(uid))return result({error:'Entre novamente no Supabase.'},401)
 const path=dbPath+'?user_id=eq.'+uid
 if(p==='/api/metrics'&&req.method==='PUT'){
  const metrics=await req.json()
  const r=await sbCall(path,access,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({metrics})})
  return r.ok?result({}):dbError(r)
 }
 if(p==='/api/state'){
  if(req.method==='GET'){
   const response=await sbCall(path+'&select=version,data,metrics',access)
   if(!response.ok)return dbError(response)
   const [row]=await response.json()
   return row?result({data:row.data,metrics:row.metrics,version:row.version,user:uid}):dbError({status:403})
  }
  if(req.method!=='PUT')return result({},405)
  const old=req.headers.get('version'),version=crypto.randomUUID()
  if(!uuidPattern.test(old))return result({error:'Atualize a página antes de salvar.'},409)
  const data=await req.json()
  const response=await sbCall(path+'&version=eq.'+old,access,{
   method:'PATCH',headers:{'Content-Type':'application/json','Prefer':'return=representation'},
   body:JSON.stringify({user_id:uid,version,data})})
  if(!response.ok)return dbError(response)
  const [written]=await response.json()
  return written?result({version:written.version}):dbError({status:409})
 }
 if(p==='/api/upload'&&req.method==='POST'){
  const name=crypto.randomUUID()
  if(Number(req.headers.get('content-length'))>90000000)return result({error:'Limite de 90 MB por arquivo.'},413)
  const response=await sbCall(storagePath+uid+'/'+name,access,{method:'POST',body:req.body,duplex:'half',headers:{'Content-Type':req.headers.get('content-type')||'application/octet-stream','x-upsert':'false'}})
  if(!response.ok)return dbError(response)
  return result({url:'/api/file/'+name})
 }
 const file=p.slice('/api/file/'.length)
 if(!p.startsWith('/api/file/')||!uuidPattern.test(file))return result({},404)
 if(req.method==='DELETE'){
  const response=await sbCall('/storage/v1/object/rision-marketing',access,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:[uid+'/'+file]})})
  return response.ok?result({}):dbError(response)
 }
 if(req.method!=='GET')return result({},405)
 const range=req.headers.get('range')
 const download=await sbCall('/storage/v1/object/authenticated/rision-marketing/'+uid+'/'+file,access,{headers:range?{Range:range}:{}})
 if(!download.ok)return result({},download.status)
 const headers=new Headers({'Cache-Control':'private, no-store','Content-Security-Policy':"default-src 'none'; sandbox",'X-Content-Type-Options':'nosniff'})
 for(const key of ['Content-Range','Content-Length','Accept-Ranges'])if(download.headers.has(key))headers.set(key,download.headers.get(key))
 const type=(download.headers.get('Content-Type')||'').split(';')[0]
 headers.set('Content-Type',/^(image\/(jpeg|png|webp|gif|avif)|video\/(mp4|webm|quicktime)|application\/pdf)$/.test(type)?type:'application/octet-stream')
 return new Response(download.body,{status:download.status,headers})
}
