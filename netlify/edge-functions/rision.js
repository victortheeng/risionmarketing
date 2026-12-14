// Adapt the Fetch-based API to Netlify's edge runtime. Never trust inbound identity headers.
import {integrations} from '../../integrations.mjs'
import app from '../../app.mjs'

export default async function rision(request) {
  const internal = new Request(request)
  internal.headers.delete('authorization')
  internal.headers.set('oai-authenticated-user-id', 'supabase-only')
  if(new URL(request.url).pathname.startsWith('/api/integrations/'))return integrations(internal,app,k=>Netlify.env.get(k))
  return app.fetch(internal, {})
}
