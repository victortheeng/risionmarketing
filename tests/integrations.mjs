import assert from 'node:assert/strict'
import run from '../netlify/functions/marketing.mjs'
import {integrations} from '../integrations.mjs'
const uid=crypto.randomUUID(),file=crypto.randomUUID()
Object.assign(process.env,{CONTEXT:'production',RISION_OWNER_ID:uid,META_PAGE_ID:'345',META_PAGE_TOKEN:'FAKE',META_IG_ID:'654',SUPABASE_SECRET_KEY:'FAKE',CANVA_CLIENT_ID:'XX',CANVA_CLIENT_SECRET:'XX'})
let row={version:crypto.randomUUID(),data:{assets:[{id:'x',url:'/api/file/'+file,kind:'image/jpeg',name:'Foto.jpg'}],queue:[{owner:'345',asset:'x',stage:2,time:new Date(Date.now()-10800000).toISOString().slice(0,16),n:0,type:0,server:true}]}},publishes=0
let status='IN_PROGRESS'
global.fetch=async (url,opt)=>{
 const path=new URL(url).pathname
 if(path.includes('workspaces')){
 if(opt.method==='PATCH'){if(url.includes('version=')&&!url.includes(row.version))return Response.json([]);Object.assign(row,JSON.parse(opt.body))}
 return Response.json([row])
 }
 if(path.endsWith(file))return Response.json({signedURL:'/object/sign/test'})
 if(path.endsWith('media_publish')){publishes++;return Response.json({id:'789'})}
 if(path.endsWith('media')&&opt.method==='POST')return Response.json({id:'888'})
 if(path.endsWith('888'))return Response.json({status_code:status})
 if(path.endsWith('token'))return Response.json({access_token:'FAKE'})
 if(path.endsWith('asset-uploads'))return Response.json({job:{id:'testing',status:'in_progress'}})
 return Response.json({data:[{id:'x',timestamp:new Date().toISOString(),comments_count:10,like_count:9}]})
}
await Promise.all([run(),run()]);assert.equal(row.data.queue[0].container,'888')
status='FINISHED';await Promise.all([run(),run()]);assert.equal(publishes,1);assert.equal(row.data.queue[0].stage,3)
await run();assert.equal(row.metrics.rows[0].likes,9)
const app={fetch:r=>r.url.includes('/file/')?new Response('test'):Response.json({user:uid,data:row.data})}
const endpoint=(path,cookie='',opts={})=>integrations(new Request('https://example.test/api/integrations/'+path,{headers:{cookie,'X-Rision':'1'},...opts}),app,k=>process.env[k])
let r=await endpoint('status');assert(!(await r.text()).includes('FAKE'))
r=await endpoint('canva/start')
let state=new URL(r.headers.get('location')).searchParams.get('state')
r=await endpoint('canva/callback?code=abc&state='+state,r.headers.get('set-cookie').split(';')[0])
assert.equal(r.headers.get('location'),'/?canva=ok')
r=await endpoint('canva/upload',r.headers.getSetCookie().at(-1).split(';')[0],{method:'POST',body:JSON.stringify({id:'x'})})
assert.equal((await r.json()).id,'testing')
console.log('Meta concurrent claims, metrics and Canva PKCE + upload simulation OK')
const {instagramSummary}=await import('../web/instagram.js')
const full=await instagramSummary('44',async(path,params)=>{
 if(path==='44')return {username:'teste',followers_count:100}
 assert.equal(path,'44/insights')
 assert.equal(params.until-params.since,7*86400)
 return {data:[{name:'reach',total_value:{value:0}},{name:'views',total_value:{value:81}}]}
})
assert.equal(full.reach,0)
assert.equal(full.views,81)
assert.equal(full.followers,100)
const limited=await instagramSummary('44',async path=>{
 if(path.endsWith('/insights'))throw Error('Permission')
 return {followers_count:16}
})
assert.equal(limited.followers,16)
assert.equal(limited.denied,true)
assert.equal(limited.reach,undefined)
console.log('Instagram summary and missing Insights permission OK')
process.env.META_APP_SECRET='test-secret'
const start=await endpoint('meta/start')
const login=new URL(start.headers.get('location'))
assert.equal(login.searchParams.get('config_id'),'1781254203339142')
assert.equal(login.searchParams.get('client_id'),'1806810747095750')
assert.equal((await endpoint('meta/callback?code=no&state=bad')).headers.get('location'),'/?meta=error')
global.fetch=async url=>Response.json(url.includes('oauth/access_token')?{access_token:'mock'}:url.includes('debug_token')?{data:{app_id:'1806810747095750',is_valid:true,granular_scopes:[{scope:'instagram_basic',target_ids:['123']}]}}:{username:'rision.solar'})
const callback=await endpoint('meta/callback?code=test&state='+login.searchParams.get('state'),start.headers.get('set-cookie').split(';')[0])
assert.equal(callback.headers.get('location'),'/?meta=ok')
const originalMeta=global.fetch
for(const outcome of ['page','business','other','empty']){
 global.fetch=async url=>{
  if(url.includes('oauth/access_token')||url.includes('debug_token'))return originalMeta(url)
  const u=new URL(url)
  if(outcome==='page'&&u.pathname.endsWith('/me/accounts'))return Response.json({data:[{instagram_business_account:{id:'456'}}]})
  if(u.pathname.endsWith('/456'))return Response.json({username:'rision.solar'})
  if(outcome==='business'&&u.pathname.endsWith('/me/businesses'))return Response.json({data:[{id:'777'}]})
  if(u.pathname.endsWith('/777/owned_instagram_accounts'))return Response.json({data:[{id:'789',username:'rision.solar'}]})
  if(outcome==='other'&&u.pathname.endsWith('/123'))return Response.json({username:'other'})
  return Response.json({data:[]})
 }
 const res=await endpoint('meta/callback?code=test&state='+login.searchParams.get('state'),start.headers.get('set-cookie').split(';')[0])
 assert.equal(res.headers.get('location'),'/?meta='+({other:'other',empty:'unreadable'}[outcome]||'ok'))
}
