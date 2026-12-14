const result=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export default {async fetch(req,env){
 const u=new URL(req.url),p=u.pathname,id=req.headers.get('oai-authenticated-user-id')
 if(!p.startsWith('/api/')){
 let f=files[p==='/'?'/index.html':p]
 if(!f)return new Response('404',{status:404})
 return new Response(Uint8Array.from(atob(f[1]),x=>x.charCodeAt(0)),{headers:{'Content-Type':f[0],'Cache-Control':'no-cache'}})}
 if(!id)return result({error:'Entre na sua conta para acessar os arquivos.'},401)
 if(req.method!=='GET'&&req.headers.get('X-Rision')!=='1')return result({},403)
 const session=readSession(req)
 const legacy=Boolean(env.BUCKET&&id!=='supabase-only')
 const action=p.split('/').pop()
 try{
  if(p==='/api/supabase/session'){
   if(!session.access&&session.refresh)return await authenticate(req,'refresh',session)
   return result({user:session.access?session.uid:null,legacy})
  }
  if(['/api/supabase/login','/api/supabase/logout','/api/supabase/refresh'].includes(p))return await authenticate(req,action,session)
  if(req.headers.has('X-Rision-Workspace')&&req.headers.get('X-Rision-Workspace')!==(session.uid||'legacy'))return result({error:'A conta mudou. Atualize esta página.'},409)
  if(p==='/api/import'&&req.method==='POST'&&legacy&&session.access){
   const prev=await env.BUCKET.get(encodeURIComponent(id)+'/library.json')
   if(!prev)return result({error:'Não há dados anteriores para importar.'},404)
   const current=await supabaseStore(new Request(u.origin+'/api/state'),'/api/state',session)
   if(!current.ok)return current
   const {data,version}=await current.json()
   if(data.assets.length||data.queue.length||data.guide)return result({error:'Importação disponível apenas para uma biblioteca vazia.'},409)
   const original=await prev.json()
   for(const item of original.assets){
    const key=item.url.split('/').pop()
    if(!uuidPattern.test(key))return result({error:'Arquivo antigo inválido.'},400)
    const file=await env.BUCKET.get(encodeURIComponent(id)+'/'+key)
    if(!file)return result({error:'Arquivo anterior indisponível.'},404)
    const upload=await sbCall(storagePath+session.uid+'/'+key,session.access,{method:'POST',headers:{'Content-Type':file.httpMetadata.contentType||'application/octet-stream'},body:file.body,duplex:'half'})
    if(!upload.ok&&upload.status!==409)return dbError(upload)
   }
   for(const q of original.queue)if(q.stage===2&&!q.remote){delete q.owner;q.note='Importado · autorize novamente'}
   return supabaseStore(new Request(u.origin+'/api/state',{method:'PUT',headers:{version},body:JSON.stringify(original)}),'/api/state',session)
  }
  if(session.uid||!legacy)return await supabaseStore(req,p,session)
 }catch{return result({error:'Não foi possível conectar ao Supabase.'},503)}
 const b=env.BUCKET,base=encodeURIComponent(id)+'/',key=base+'library.json'
 try{
 if(p==='/api/state'){
 if(req.method==='GET'){let o=await b.get(key);return result({data:o?await o.json():null,version:o?.etag||''})}
 let data=await req.json(),rev=req.headers.get('version')
 let o=await b.put(key,JSON.stringify(data),{onlyIf:rev?{etagMatches:rev}:{etagDoesNotMatch:'*'}})
 return o?result({version:o.etag}):result({error:'Outra aba alterou os dados. Atualize a página.'},409)
 }
 if(p==='/api/upload'&&req.method==='POST'){
 let name=crypto.randomUUID(),type=req.headers.get('content-type')||''
 if(Number(req.headers.get('content-length'))>90000000)return result({error:'Limite de 90 MB por arquivo.'},413)
 await b.put(base+name,req.body,{httpMetadata:{contentType:type}})
 return result({url:'/api/file/'+name})
 }
 if(/^\/api\/file\/[a-f0-9-]{36}$/.test(p)){
 let k=base+p.split('/').pop()
 if(req.method==='DELETE'){await b.delete(k);return result({})}
 let o=await b.get(k,{range:req.headers}),type=o?.httpMetadata.contentType
 if(!o)return new Response('',{status:404})
 let headers={'Content-Type':/^(image\/(jpeg|png|webp|gif|avif)|video\/(mp4|webm|quicktime)|application\/pdf)$/.test(type)?type:'application/octet-stream','Content-Security-Policy':"default-src 'none'; sandbox",'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Accept-Ranges':'bytes'}
 if(o.range&&req.headers.has('range')){let {offset,length}=o.range;headers['Content-Range']='bytes '+offset+'-'+(offset+length-1)+'/'+o.size;return new Response(o.body,{headers,status:206})}
 return new Response(o.body,{headers})
 }
 return result({},404)
 }catch(e){return result({error:'Não foi possível salvar ou ler os dados da nuvem.'},500)}
}}
