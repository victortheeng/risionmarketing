// Adapt the Fetch-based API to Netlify's edge runtime. Never trust inbound identity headers.
import app from '../../app.mjs'

export default async function rision(request) {
  const internal = new Request(request)
  internal.headers.delete('authorization')
  internal.headers.set('oai-authenticated-user-id', 'supabase-only')
  return app.fetch(internal, {})
}
