import app from './app.mjs'
export default {
 async fetch(request,env,ctx){
  if(!env.PASSWORD){
   const internal=new Request(request)
   internal.headers.set('oai-authenticated-user-id','supabase-only')
   return app.fetch(internal,env,ctx)
  }
  if( env.PASSWORD.length<16)return new Response('Configure o segredo PASSWORD com pelo menos 16 caracteres.',{status:503})
  const header=request.headers.get('authorization')||''
  const hash=value=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
  if(!crypto.subtle.timingSafeEqual(await hash(header),await hash('Basic '+btoa('rision:'+env.PASSWORD)))){
   return new Response('Acesso privado',{status:401,headers:{'WWW-Authenticate':'Basic realm="Rision"','Cache-Control':'no-store'}})
  }
  const internal=new Request(request)
  internal.headers.delete('authorization')
  internal.headers.set('oai-authenticated-user-id','owner')
  return app.fetch(internal,env,ctx)
 }
}
