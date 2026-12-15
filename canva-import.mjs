// Only Canva's authenticated export response can supply a download URL.
export async function canvaImport(path,url,auth,json){
 const call=async(endpoint,body)=>{
  const r=await fetch('https://api.canva.com/rest/v1/'+endpoint,{headers:{...auth,'Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})})
  if(!r.ok)throw r.status
  return r.json()
 }
 try{
  const [,kind,id]=path.split('/')
  if(kind==='folder'){
   const query=new URLSearchParams({item_types:'design'})
   const cursor=url.searchParams.get('cursor')
   if(cursor)query.set('continuation',cursor)
   const {items,continuation}=await call('folders/'+id+'/items?'+query)
   return json({items:items.filter(x=>x.type==='design').map(({design:d})=>({id:d.id,title:d.title||d.id})),continuation})
  }
  if(kind==='export'){
   const {job}=await call('exports',{design_id:id,format:{type:'png',as_single_image:false}})
   return json({id:job.id})
  }
  const {job}=await call('exports/'+id)
  if(kind==='progress')return json({status:job.status,count:job.urls?.length||0})
  const src=job.urls?.[Number(url.searchParams.get('page'))]
  if(!src||new URL(src).protocol!=='https:')throw 502
  const file=await fetch(src,{redirect:'error'})
  if(!file.ok||!file.headers.get('Content-Type')?.startsWith('image/png'))throw 502
  return new Response(file.body,{headers:{'Content-Type':'image/png','Cache-Control':'private,no-store'}})
 }catch(code){
  return json({error:code===429?'Limite do Canva atingido. Tente novamente em alguns minutos.':code===401?'Reconecte o Canva.':code===403||code===404?'Verifique o link, a conta e as permissões do Canva.':'Não foi possível exportar a arte em PNG.'},[401,403,404,429].includes(code)?code:502)
 }
}
