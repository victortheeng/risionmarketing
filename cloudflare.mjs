import app from './app.mjs'
import {integrations} from './integrations.mjs'
import {runMarketing} from './netlify/functions/marketing.mjs'
export default {
 async fetch(request,env){
  const req=new Request(request)
  req.headers.delete('authorization')
  req.headers.set('oai-authenticated-user-id','supabase-only')
  if(new URL(req.url).pathname.startsWith('/api/integrations/'))return integrations(req,app,key=>env[key])
  return app.fetch(req,{})
 },
 async scheduled(event,env){await runMarketing(env)}
}
