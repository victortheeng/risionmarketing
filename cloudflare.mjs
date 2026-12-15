import app from './app.mjs'
export {CanvaSync} from './canva-sync.mjs'
import {integrations} from './integrations.mjs'
import {runMarketing} from './netlify/functions/marketing.mjs'
export default {
 async fetch(request,env){
  const req=new Request(request)
  req.headers.delete('authorization')
  req.headers.set('oai-authenticated-user-id','supabase-only')
  const path=new URL(req.url).pathname
  if(path.startsWith('/api/integrations/')){
   const keyName=Object.keys(env).find(k=>k.trim().toUpperCase()==='META_APP_SECRET')
   const secret=(env.META_APP_SECRET||env[keyName]||'').trim()
   if(path==='/api/integrations/canva/ready')return Response.json({ready:Boolean(env.CANVA_CLIENT_ID&&env.CANVA_CLIENT_SECRET),background:Boolean(env.CANVA_SYNC),storageConfigured:Boolean(env.SUPABASE_SECRET_KEY)},{headers:{'Cache-Control':'no-store'}})
   if(path==='/api/integrations/caption/ready')return Response.json({ready:Boolean(env.AI),visionVersion:1},{headers:{'Cache-Control':'no-store'}})
   if(path==='/api/integrations/meta/ready')return Response.json({ready:Boolean(secret)},{headers:{'Cache-Control':'no-store'}})
   return integrations(req,app,key=>key==='META_APP_SECRET'?secret:env[key])
  }
  return app.fetch(req,{})
 },
 async scheduled(event,env){await runMarketing(env)}
}
