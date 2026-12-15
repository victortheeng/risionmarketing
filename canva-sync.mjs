// Server-side Canva sync. No tokens are returned to the browser.
const api='https://api.canva.com/rest/v1/',db='https://qiankajzbttdkkesbeea.supabase.co'
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ')
const rootAliases=new Map(Object.entries({
 'post carrossel':'Redes sociais/Carrosséis','poste carrossel':'Redes sociais/Carrosséis','post carrosel':'Redes sociais/Carrosséis','posts carrossel':'Redes sociais/Carrosséis','carrossel':'Redes sociais/Carrosséis','carrosseis':'Redes sociais/Carrosséis',
 'post stories':'Redes sociais/Stories','posts stories':'Redes sociais/Stories','post story':'Redes sociais/Stories','stories':'Redes sociais/Stories','story':'Redes sociais/Stories',
 'post feed':'Redes sociais/Posts','posts feed':'Redes sociais/Posts','feed':'Redes sociais/Posts','post':'Redes sociais/Posts','posts':'Redes sociais/Posts',
 'logotipos':'Logo','logotipo':'Logo','logos':'Logo','logo':'Logo',
 'texturas e fundos':'Aplicações/Texturas','texturas e fundo':'Aplicações/Texturas','texturas':'Aplicações/Texturas','textura':'Aplicações/Texturas',
 'papeis de parede':'Aplicações/Papéis de parede','aplicacoes gerais':'Aplicações/Aplicações gerais',
 'camiseta':'Papelaria/Camiseta','cartao de visita':'Papelaria/Cartão de visita','cracha':'Papelaria/Crachá',
 'manual da marca':'Manual da marca','aplicacoes':'Aplicações','papelaria':'Papelaria','redes sociais':'Redes sociais','instagram':'Redes sociais',
 'reels':'Redes sociais/Reels','reel':'Redes sociais/Reels','post reels':'Redes sociais/Reels','videos':'manual','video':'manual'
}))
export function destination(name,parent=''){
 const n=norm(name)
 if(parent==='manual')return 'manual'
 const hit=rootAliases.get(n)
 if(!parent)return hit||''
 if(parent==='Redes sociais'&&hit?.startsWith('Redes sociais/'))return hit
 if(parent==='Aplicações'&&hit?.startsWith('Aplicações/'))return hit
 if(parent==='Papelaria'&&hit?.startsWith('Papelaria/'))return hit
 if(hit==='manual')return 'manual'
 return parent
}
const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(s)
const fail=(message,status=502)=>Object.assign(Error(message),{status})
const publicState=s=>({connected:!!s?.refresh,enabled:!!s?.enabled,folder:s?.folder||'',last:s?.last||0,message:s?.message||'',pending:s?.pending||0,imported:s?.imported||0})
const delay=60000
export class CanvaSync {
 constructor(ctx,env){this.ctx=ctx;this.env=env;this.tail=Promise.resolve()}
 serial(fn){const p=this.tail.then(fn,fn);this.tail=p.catch(()=>{});return p}
 async fetch(req){
  const path=new URL(req.url).pathname
  return this.serial(async()=>{
   let s=await this.ctx.storage.get('settings')||{}
   const reply=(status=200)=>Response.json(publicState(s),{status})
   if(path==='/status')return reply()
   if(req.method!=='POST')return Response.json({}, {status:405})
   if(path==='/authorize'){
    const {user,access,refresh,expires}=await req.json()
    if(!validId(user)||!access||!refresh)return Response.json({error:'Autorização sem token de renovação.'},{status:400})
    s={...s,user,access,refresh,expires:Date.now()+Number(expires||3600)*1000,message:'Conta autorizada.'}
    await this.ctx.storage.put('settings',s)
    if(s.enabled)await this.ctx.storage.setAlarm(Date.now()+1000)
    return reply()
   }
   if(path==='/disconnect'){
    await this.ctx.storage.deleteAll();await this.ctx.storage.deleteAlarm();s={};return reply()
   }
   if(path==='/pause'){
    s.enabled=false;s.message='Sincronização pausada.'
    await this.ctx.storage.put('settings',s);await this.ctx.storage.deleteAlarm();return reply()
   }
   if(path==='/enable'){
    const {folder}=await req.json()
    if(!validId(folder))return Response.json({error:'Link de pasta inválido.'},{status:400})
    if(!s.refresh)return Response.json({error:'Reconecte o Canva para autorizar a sincronização no servidor.'},{status:401})
    if(!this.env.SUPABASE_SECRET_KEY)return Response.json({error:'Configure SUPABASE_SECRET_KEY no Worker de produção.'},{status:503})
    if(s.folder!==folder){s.imported=0;s.pending=0;await this.ctx.storage.delete('jobs')}
    s={...s,folder,enabled:true,message:'Sincronização ativada no servidor.'}
    await this.ctx.storage.put('settings',s);await this.ctx.storage.setAlarm(Date.now()+1000);return reply()
   }
   if(path==='/token'){
    if(!s.refresh)return Response.json({}, {status:401})
    try{return Response.json({access:await this.token(s)})}catch{return Response.json({}, {status:401})}
   }
   return Response.json({}, {status:404})
  })
 }
 async token(s){
  if(s.access&&s.expires>Date.now()+120000)return s.access
  const id=String(this.env.CANVA_CLIENT_ID||'').trim(),secret=String(this.env.CANVA_CLIENT_SECRET||'').trim()
  const r=await fetch(api+'oauth/token',{method:'POST',headers:{Authorization:'Basic '+btoa(id+':'+secret),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:s.refresh})})
  if(!r.ok)throw fail('Canva: renovação da autorização falhou ('+r.status+').',r.status)
  const t=await r.json()
  if(!t.access_token||!t.refresh_token)throw fail('Canva não retornou os tokens de renovação.')
  Object.assign(s,{access:t.access_token,refresh:t.refresh_token,expires:Date.now()+Number(t.expires_in||3600)*1000})
  await this.ctx.storage.put('settings',s)
  return s.access
 }
 async alarm(){
  return this.serial(async()=>{
   const s=await this.ctx.storage.get('settings')
   if(!s?.enabled)return
   const start=Date.now()
   let next=delay
   try{await this.sync(s)}
   catch(e){
    s.message=e.status===429?'Limite da API do Canva. Nova tentativa automática.':e.message||'Falha na sincronização.'
    if(e.status===429)next=300000
    if([400,401,403].includes(e.status)&&/renova|autoriza/i.test(s.message)){s.enabled=false;s.message+=' Reconecte a conta.'}
   }
   s.last=Date.now()
   await this.ctx.storage.put('settings',s)
   if(s.enabled)await this.ctx.storage.setAlarm(Math.max(Date.now()+1000,start+next))
  })
 }
 async sync(s){
  const access=await this.token(s),key=this.env.SUPABASE_SECRET_KEY
  if(!key)throw fail('Credencial de armazenamento do servidor ausente.',503)
  const canva=async(path,body)=>{
   const r=await fetch(api+path,{headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})})
   if(!r.ok)throw fail('Canva '+r.status+' em '+path.split('/')[0],r.status)
   return r.json()
  }
  const sb=async(path,opts={})=>{
   const headers={apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{}),...opts.headers}
   const r=await fetch(db+path,{...opts,headers})
   if(!r.ok)throw fail('Armazenamento '+r.status, r.status)
   return r
  }
  const table='/rest/v1/rision_workspaces?user_id=eq.'+encodeURIComponent(s.user)
  const read=async()=>{const rows=await (await sb(table+'&select=data,version')).json();if(!rows[0]?.data)throw fail('Biblioteca não encontrada.');return rows[0]}
  const patch=async(mutator)=>{
   for(let attempt=0;attempt<3;attempt++){
    const row=await read(),changed=mutator(row.data)
    if(!changed)return
    const r=await sb(table+'&version=eq.'+encodeURIComponent(row.version),{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({data:row.data,version:crypto.randomUUID()})})
    if((await r.json()).length)return
   }
   throw fail('Biblioteca alterada durante a sincronização. Nova tentativa automática.',409)
  }
  const row=await read(),items=new Map(),seen=new Set(),unmapped=[]
  const walk=async(id,parent)=>{
   if(seen.has(id)||parent==='manual')return
   if(seen.size>=200)throw fail('Limite de 200 pastas por sincronização.')
   seen.add(id)
   let cursor='',cursors=new Set()
   do{
    if(cursors.has(cursor))throw fail('Paginação repetida pelo Canva.')
    cursors.add(cursor)
    const page=await canva('folders/'+id+'/items?'+new URLSearchParams({item_types:'design,folder,image',...(cursor?{continuation:cursor}:{})}))
    for(const item of page.items||[]){
     const d=item[item.type];if(!d||!validId(d.id))continue
     if(item.type==='folder'){await walk(d.id,destination(d.name,parent));continue}
     if(!['design','image'].includes(item.type))continue
     let path=parent
     if(path==='Redes sociais')path='Redes sociais/Posts'
     if(!path){unmapped.push(d.title||d.name||d.id);continue}
     if(path==='manual')continue
     items.set(d.id,{id:d.id,title:d.title||d.name||d.id,kind:item.type,path,updated:d.updated_at||0,thumbnail:d.thumbnail?.url})
    }
    cursor=page.continuation
   }while(cursor)
  }
  await walk(s.folder,'')
  const jobs=await this.ctx.storage.get('jobs')||{},errors=await this.ctx.storage.get('errors')||{}
  // Retry failures from the previous incompatible Worker redirect setting immediately.
  for(const id of Object.keys(errors))if(/Invalid redirect value/i.test(errors[id]?.message||''))delete errors[id]
  const all=Array.from(items.values())
  const fresh=(a,i)=>a.canvaId===i.id&&a.canvaUpdatedAt===i.updated&&a.canvaKind===i.kind
  const pathOf=a=>[a.cat,a.dir].filter(Boolean).join('/')
  const move=(a,path)=>{const [cat,...parts]=path.split('/');a.cat=cat;a.dir=parts.join('/')}
  // Correct locations of already imported files without changing IDs or queued files.
  if(row.data.assets.some(a=>{const i=items.get(a.canvaId);return i&&pathOf(a)!==i.path})){
   await patch(data=>{let changed=false;for(const a of data.assets){const i=items.get(a.canvaId);if(i&&pathOf(a)!==i.path){move(a,i.path);changed=true}}return changed})
  }
  const upload=async(src)=>{
   if(!src||new URL(src).protocol!=='https:')throw fail('Arquivo do Canva indisponível.')
   const r=await fetch(src,{redirect:'manual'}),kind=r.headers.get('Content-Type')?.split(';')[0]
   if(!r.ok||!['image/png','image/jpeg','image/webp','video/mp4','application/pdf'].includes(kind))throw fail('Formato de exportação não suportado.')
   const blob=await r.blob()
   if(!blob.size||blob.size>90000000)throw fail('Arquivo vazio ou acima de 90 MB.')
   const file=crypto.randomUUID()
   await sb('/storage/v1/object/rision-marketing/'+s.user+'/'+file,{method:'POST',headers:{'Content-Type':kind,'x-upsert':'false'},body:blob})
   return {url:'/api/file/'+file,kind}
  }
  let work=0,imported=0
  for(const i of all){
   if(row.data.assets.some(a=>fresh(a,i)))continue
   if(errors[i.id]?.until>Date.now())continue
   if(work>=6)break
   work++
   try{
    let urls=[],job=jobs[i.id]
    if(i.kind==='image'){
     const src=i.thumbnail||(await canva('assets/'+i.id)).asset?.thumbnail?.url
     urls=[src]
    }else{
     if(!job||job.updated!==i.updated||Date.now()-job.started>900000){
      const format=i.path==='Redes sociais/Reels'?{type:'mp4',quality:'vertical_1080p'}:i.path==='Manual da marca'?{type:'pdf'}:{type:'png',as_single_image:false}
      const {job:created}=await canva('exports',{design_id:i.id,format})
      jobs[i.id]={id:created.id,updated:i.updated,started:Date.now()}
      await this.ctx.storage.put('jobs',jobs);continue
     }
     const {job:result}=await canva('exports/'+job.id)
     if(result.status==='in_progress')continue
     if(result.status!=='success'||!result.urls?.length){delete jobs[i.id];throw fail('Exportação recusada pelo Canva.')}
     urls=result.urls
    }
    const files=[]
    for(let p=0;p<urls.length;p++){
     const file=await upload(urls[p]),ext=({'image/png':'png','image/jpeg':'jpg','image/webp':'webp','video/mp4':'mp4','application/pdf':'pdf'})[file.kind]
     files.push({...file,name:i.title+(i.kind==='image'?' (prévia Canva)':'')+(urls.length>1?' - '+(p+1):'')+'.'+ext,canvaPage:p+1})
    }
    await patch(data=>{
     if(data.assets.some(a=>fresh(a,i)))return false
     const old=data.assets.filter(a=>a.canvaId===i.id&&!data.queue.some(q=>q.asset===a.id||q.assets?.includes(a.id))),remove=new Set(old.map(a=>a.id))
     data.assets=data.assets.filter(a=>!remove.has(a.id))
     data.assets.unshift(...files.map((f,p)=>{const a={...f,id:old[p]?.id||crypto.randomUUID(),canvaId:i.id,canvaKind:i.kind,canvaUpdatedAt:i.updated,canvaPreview:i.kind==='image'};move(a,i.path);return a}))
     return true
    })
    imported+=files.length;delete jobs[i.id];delete errors[i.id]
   }catch(e){
    if([401,429].includes(e.status))throw e
    errors[i.id]={until:Date.now()+300000,message:i.title+': '+e.message}
   }
   await this.ctx.storage.put('jobs',jobs);await this.ctx.storage.put('errors',errors)
  }
  for(const id of Object.keys(jobs))if(!items.has(id))delete jobs[id]
  for(const id of Object.keys(errors))if(!items.has(id)||row.data.assets.some(a=>fresh(a,items.get(id))))delete errors[id]
  await this.ctx.storage.put('jobs',jobs);await this.ctx.storage.put('errors',errors)
  const latest=await read()
  s.pending=all.filter(i=>!latest.data.assets.some(a=>fresh(a,i))).length
  s.imported=(s.imported||0)+imported
  s.message='Verificação concluída. '+s.pending+' item(ns) pendente(s).'+(unmapped.length?' Sem categoria: '+unmapped.slice(0,3).join(', ')+'.':'')+(Object.keys(errors).length?' Erros: '+Object.values(errors).slice(0,2).map(e=>e.message).join(' · '):'')
 }
}
