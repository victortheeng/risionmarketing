import {canvaImport} from './canva-import.mjs'
import {metaLogin} from './meta.mjs'
const api='https://api.canva.com/rest/v1/'
const base=bytes=>btoa(String.fromCharCode(...bytes))
const safe=bytes=>base(bytes).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const encode=s=>new TextEncoder().encode(s)
export async function integrations(req,app,env){
 const url=new URL(req.url),path=url.pathname.slice('/api/integrations/'.length)
 const headers=new Headers({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'})
 const json=(body,status=200)=>Response.json(body,{headers,status})
 const redirect=location=>{headers.set('Location',location);return new Response(null,{status:303,headers})}
 const cookie=(name,value,age)=>headers.append('Set-Cookie','__Host-rision-'+name+'='+value+'; Max-Age='+age+'; Secure; HttpOnly; SameSite=Lax; Path=/')
 const cookies=Object.fromEntries((req.headers.get('cookie')||'').split(/; */).map(c=>c.split('=')))
 const get=p=>app.fetch(new Request(new URL(p,url),{headers:{cookie:req.headers.get('cookie')||'','oai-authenticated-user-id':'supabase-only','X-Rision':'1'}}),{})
 const check=await get('/api/state')
 if(!check.ok)return check
 const {user,data}=await check.json()
 if(!user)return json({},401)
 const id=String(env('CANVA_CLIENT_ID')||'').trim(),secret=String(env('CANVA_CLIENT_SECRET')||'').trim(),canva=!!(id&&secret)
 const token=(cookies['__Host-rision-canva']||'').split('~')
 const ready=canva&&token[0]===user&&!!token[1]
 const server=user===env('RISION_OWNER_ID')&&!!(env('META_PAGE_ID')&&env('META_PAGE_TOKEN')&&env('SUPABASE_SECRET_KEY'))
 if(path==='status')return json({unified:!!env('META_APP_SECRET'),metaSession:cookies['__Host-rision-meta']?.startsWith(user+'~')||false,googleId:env('GOOGLE_CLIENT_ID'),metaAppId:env('META_APP_ID'),server,pageId:server?env('META_PAGE_ID'):null,canva,canvaClientId:id||null,canvaReady:ready})
 const post=req.method==='POST'&&req.headers.get('X-Rision')==='1'
 if(path.startsWith('meta/'))return metaLogin({url,path,user,env,cookies,cookie,redirect,json,post})
 if(post&&path==='canva/logout'){cookie('canva','',0);return json({})}
 if(!canva)return json({error:'Configure o Canva na Cloudflare.'},503)
 const redirect_uri=url.origin+'/api/integrations/canva/callback'
 try{
 if(path==='canva/start'){
  const verifier=safe(crypto.getRandomValues(new Uint8Array(64))),state=crypto.randomUUID()
  cookie('pkce',[user,state,verifier].join('~'),600)
  const code_challenge=safe(new Uint8Array(await crypto.subtle.digest('SHA-256',encode(verifier))))
  const query=new URLSearchParams({client_id:id,redirect_uri,code_challenge,code_challenge_method:'s256',scope:'asset:read asset:write folder:read folder:write design:content:read design:meta:read',state,response_type:'code'})
  return redirect('https://www.canva.com/api/oauth/authorize?'+query.toString().replaceAll('+','%20'))
 }
 if(path==='canva/callback'){
  const [owner,state,code_verifier]=(cookies['__Host-rision-pkce']||'').split('~'),code=url.searchParams.get('code')
  cookie('pkce','',0)
  if(owner!==user||!code||!code_verifier||state!==url.searchParams.get('state'))return redirect('/?canva=error')
  const r=await fetch(api+'oauth/token',{method:'POST',headers:{Authorization:'Basic '+base(encode(id+':'+secret))},body:new URLSearchParams({code_verifier,code,redirect_uri,grant_type:'authorization_code'})})
  const t=await r.json()
  if(!r.ok||!t.access_token)return redirect('/?canva=error')
  cookie('canva',user+'~'+encodeURIComponent(t.access_token),Math.min(t.expires_in||3600,86400))
  return redirect('/?canva=ok')
 }
 if(!ready)return json({error:'Reconecte o Canva.'},401)
 const auth={Authorization:'Bearer '+decodeURIComponent(token[1])}
 if(post&&/^canva[\/](folder|create-folder|asset|export|progress|image)[\/][a-zA-Z0-9_-]+$/.test(path))return await canvaImport(path,url,auth,json,req)
 let r
 if(path==='canva/upload'&&post){
  const {id}=await req.json(),a=data.assets.find(a=>a.id===id)
  if(!a?.kind.startsWith('image/')||!/^\/api\/file\/[0-9a-f-]{36}$/i.test(a.url))return json({error:'Imagem indisponível.'},400)
  const f=await get(a.url)
  if(!f.ok)return f
  r=await fetch(api+'asset-uploads',{method:'POST',headers:{...auth,'Content-Type':'application/octet-stream','Asset-Upload-Metadata':JSON.stringify({name_base64:base(encode(a.name))})},body:f.body,duplex:'half'})
 }else if(/^canva\/job\/[\w-]+$/.test(path))r=await fetch(api+'asset-uploads/'+path.split('/')[2],{headers:auth})
 else return json({},404)
 if(r.status===401)cookie('canva','',0)
 const {job}=await r.json()
 if(r.ok&&job)return json({id:job.id,status:job.status})
 }catch{if(path==='canva/callback')return redirect('/?canva=error')}
 return json({error:'Confira sua autorização e o formato da imagem no Canva.'},502)
}
