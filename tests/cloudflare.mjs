import worker from '../cloudflare.mjs'
import assert from 'node:assert/strict'
for(const [path,status] of [['/',200],['/studio.js',200],['/api/state',401],['/api/integrations/status',401],['/api/integrations/meta/callback',401]]){
 const res=await worker.fetch(new Request('https://example.org'+path,{headers:{'oai-authenticated-user-id':'owner'}}),{})
 assert.equal(res.status,status)
}
await worker.scheduled({},{})
