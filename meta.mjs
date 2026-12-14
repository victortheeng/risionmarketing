import {instagramSummary} from './web/instagram.js'
const appId='1806810747095750',configId='1781254203339142'
const graph='https://graph.facebook.com/v25.0/'
export async function metaLogin({url,path,user,env,cookies,cookie,redirect,json,post}){
 const secret=env('META_APP_SECRET'),redirect_uri=url.origin+'/api/integrations/meta/callback'
 const fail=()=>redirect('/?meta=error')
 if(path==='meta/logout'&&post){cookie('meta','',0);return json({})}
 if(!secret)return fail()
 if(path==='meta/start'){
  const state=crypto.randomUUID()
  cookie('meta-state',user+'~'+state,600)
  return redirect('https://www.facebook.com/v25.0/dialog/oauth?'+new URLSearchParams({client_id:appId,config_id:configId,response_type:'code',redirect_uri,state}))
 }
 const callback=path==='meta/callback'
 let [owner,ig,token]=(cookies['__Host-rision-meta']||'').split('~')
 async function get(p,args={},auth=token){
  const r=await fetch(graph+p+'?'+new URLSearchParams(args),{headers:{Authorization:'Bearer '+auth}})
  if(!r.ok)throw Error('Meta')
  return r.json()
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
  const ids=new Set((info.data.granular_scopes||[]).filter(s=>s.scope==='instagram_basic').flatMap(s=>s.target_ids||[]))
  if(!ids.size){
   const pages=await get('me/accounts',{fields:'instagram_business_account',limit:100})
   for(const p of pages.data)if(p.instagram_business_account)ids.add(p.instagram_business_account.id)
  }
  for(const id of ids){
   if(!/^\d+$/.test(id))continue
   const profile=await get(id,{fields:'username'}).catch(()=>null)
   if(profile?.username?.toLowerCase()==='rision.solar'){
    cookie('meta',[user,id,token].join('~'),86400)
    return redirect('/?meta=ok')
   }
  }
  return redirect('/?meta=profile')
 }
 if(path!=='meta/metrics'||owner!==user||!token||!/^\d+$/.test(ig))return json({},401)
 const [profile,media]=await Promise.all([instagramSummary(ig,get),get(ig+'/media',{fields:'caption,timestamp,media_product_type,media_type,media_url,thumbnail_url,like_count,comments_count',limit:100})])
 return json({profile,items:media.data})
 }catch{return callback?fail():json({error:'Renove o acesso ao Instagram.'},502)}
}
