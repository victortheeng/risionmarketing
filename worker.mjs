const result=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export default {async fetch(req,env){
 const u=new URL(req.url),p=u.pathname,id=req.headers.get('oai-authenticated-user-id')
 if(!p.startsWith('/api/')){
 let f=files[p==='/'?'/index.html':p]
 if(!f)return new Response('404',{status:404})
 return new Response(Uint8Array.from(atob(f[1]),x=>x.charCodeAt(0)),{headers:{'Content-Type':f[0],'Cache-Control':'no-cache'}})}
 if(!id)return result({error:'Entre na sua conta para acessar os arquivos.'},401)
 if(req.method!=='GET'&&req.headers.get('X-Rision')!=='1')return result({},403)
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
