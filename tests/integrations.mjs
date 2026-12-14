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
