import {instagramSummary} from './web/instagram.js'
const appId='1806810747095750',configId='1781254203339142'
const graph='https://graph.facebook.com/v25.0/'
export async function metaLogin({url,path,user,env,cookies,cookie,redirect,json,post}){
 const secret=env('META_APP_SECRET'),redirect_uri=url.origin+'/api/integrations/meta/callback'
 const fail=()=>redirect('/?meta=error')
 if(path==='meta/logout'&&post){cookie('meta','',0);return json({})}
 if(!secret&&path!=='meta/metrics')return fail()
 if(path==='meta/start'){
  const state=crypto.randomUUID()
  cookie('meta-state',user+'~'+state,600)
  return redirect('https://www.facebook.com/v25.0/dialog/oauth?'+new URLSearchParams({client_id:appId,config_id:configId,response_type:'code',redirect_uri,state}))
 }
 const callback=path==='meta/callback'
 let [owner,ig,token]=(cookies['__Host-rision-meta']||'').split('~')
 async function get(p,args={},auth=token){
  const r=await fetch(graph+p+'?'+new URLSearchParams(args),{headers:{Authorization:'Bearer '+auth},signal:AbortSignal.timeout(15000)})
  const result=await r.json().catch(()=>({}))
  if(!r.ok||result.error){const code=Number(result.error?.code||r.status),sub=Number(result.error?.error_subcode||0);throw Object.assign(Error('Meta '+code+(sub?' / '+sub:'')),{metaCode:code,metaSubcode:sub})}
  return result
 }
 try{
 if(callback){
  const state=url.searchParams.get('state'),code=url.searchParams.get('code')
  cookie('meta-state','',0)
  if(!code||!state||cookies['__Host-rision-meta-state']!==user+'~'+state)return fail()
  const r=await fetch(graph+'oauth/access_token',{method:'POST',body:new URLSearchParams({client_id:appId,client_secret:secret,redirect_uri,code})})
  token=(await r.json()).access_token
  if(!r.ok||!token||!/^[\w.\-]+$/.test(token))return fail()
  const info=await get('debug_token',{input_token:token},appId+'|'+secret)
  if(!info.data?.is_valid||String(info.data.app_id)!==appId)return fail()
  const scopes=info.data.granular_scopes||[]
  const targets=prefix=>scopes.filter(s=>s.scope?.startsWith(prefix)).flatMap(s=>s.target_ids||[])
  const ids=new Set([...targets('instagram_'),env('META_IG_ID')].filter(Boolean))
  const checked=new Set()
  let sawProfile=false
  const read=(p,fields)=>get(p,{fields,...(p.includes('/')?{limit:100}:{})}).catch(()=>null)
  async function match(id,profile){
   if(!/^\d+$/.test(id)||(!profile?.username&&checked.has(String(id))))return false
   checked.add(String(id))
   const p=profile?.username?profile:await read(id,'username')
   if(!p?.username)return false
   sawProfile=true
   if(p.username.trim().replace(/^@/,'').toLowerCase()!=='rision.solar')return false
   cookie('meta',[user,id,token].join('~'),86400)
   return true
  }
  const ok=()=>redirect('/?meta=ok')
  for(const id of [...ids].slice(0,12))if(await match(id))return ok()
  // A target can be a Page rather than the Instagram professional account.
  const pages=await read('me/accounts','instagram_business_account')
  for(const p of pages?.data||[]){
   const ig=p.instagram_business_account
   if(ig&&await match(ig.id))return ok()
   if(checked.size>=22)break
  }
  for(const id of [...new Set([...targets('pages_'),...ids])].slice(0,5)){
   if(!/^\d+$/.test(id))continue
   const p=await read(id,'instagram_business_account')
   if(p?.instagram_business_account&&await match(p.instagram_business_account.id))return ok()
  }
  // Business assets can be assigned without a linked Facebook Page.
  const businesses=await read('me/businesses','id')
  const owners=new Set([...targets('business_management'),info.data.business_id,...(businesses?.data||[]).map(b=>b.id)])
  const edges=['me/assigned_instagram_accounts']
  for(const id of [...owners].filter(x=>/^\d+$/.test(x)).slice(0,5)){
   edges.push(id+'/owned_instagram_accounts',id+'/client_instagram_accounts')
  }
  for(const edge of edges){
   const list=await read(edge,'id,username')
   for(const p of list?.data||[])if(p.username&&await match(p.id,p))return ok()
  }
  const basic=info.data.scopes?.includes('instagram_basic')||scopes.some(s=>s.scope==='instagram_basic')
  return redirect('/?meta='+(!basic?'permission':sawProfile?'other':checked.size?'unreadable':'empty'))

 }
 if(path!=='meta/metrics')return json({},404)
 const after=url.searchParams.get('after'),source=url.searchParams.get('source')
 const serverAllowed=user===env('RISION_OWNER_ID')&&!!(env('META_PAGE_TOKEN')&&env('META_PAGE_ID'))
 const sessionAllowed=owner===user&&!!token&&/^\d+$/.test(ig)
 const candidates=[...(serverAllowed?[{mode:'server',auth:env('META_PAGE_TOKEN')}]:[]),...(sessionAllowed?[{mode:'session',auth:token,id:ig}]:[])].filter(x=>!after||!source||x.mode===source)
 if(!candidates.length)return json({error:'Conecte novamente o Instagram em Integrações.',code:'META_SESSION_REQUIRED'},401)
 let errors=[]
 for(const c of candidates){
  try{
   const read=(p,args)=>get(p,args,c.auth)
   const accountId=c.id||env('META_IG_ID')||(await read(env('META_PAGE_ID'),{fields:'instagram_business_account'})).instagram_business_account?.id
   if(!/^\d+$/.test(accountId||''))throw Error('Perfil não vinculado')
   // Verify the server token belongs to the intended Instagram profile, including later pages.
   const identity=await read(accountId,{fields:'username'})
   if(identity.username?.toLowerCase()!=='rision.solar')throw Error('Perfil diferente de @rision.solar')
   const [profile,media]=await Promise.all([after?null:instagramSummary(accountId,read),read(accountId+'/media',{fields:'caption,timestamp,media_product_type,media_type,media_url,thumbnail_url,like_count,comments_count',limit:100,...(after?{after}:{})})])
   if(!Array.isArray(media.data))throw Error('Resposta de mídia inválida')
   return json({profile:profile?{...profile,username:identity.username}:null,items:media.data,after:media.paging?.next?media.paging.cursors?.after:null,source:c.mode})
  }catch(e){errors.push(c.mode+': '+(e.metaCode?'Meta '+e.metaCode+(e.metaSubcode?' / '+e.metaSubcode:''):e.name==='TimeoutError'?'tempo limite':String(e.message||'Falha').startsWith('Perfil')?e.message:'falha de leitura'))}
 }
 return json({error:'Instagram indisponível ('+errors.join(' · ')+'). Confira a autorização em Integrações.',code:'META_READ_FAILED'},502)

 }catch{return callback?fail():json({error:'Renove o acesso ao Instagram.'},502)}
}
