// Only authenticated Canva API responses can supply a download URL.
export async function canvaImport(path,url,auth,json,req){
 const call=async(endpoint,body)=>{
  const r=await fetch('https://api.canva.com/rest/v1/'+endpoint,{headers:{...auth,'Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})})
  if(!r.ok)throw {status:r.status,detail:(await r.json().catch(()=>({}))).code}
  return r.json()
 }
 const download=async(src,allowed)=>{
  if(!src||new URL(src).protocol!=='https:')throw {status:502}
  const file=await fetch(src,{redirect:'manual'})
  const type=file.headers.get('Content-Type')?.split(';')[0]||''
  if(!file.ok||!allowed.includes(type))throw {status:502}
  return new Response(file.body,{headers:{'Content-Type':type,'Cache-Control':'private,no-store'}})
 }
 try{
  const [,kind,id]=path.split('/')
  if(kind==='folder'){
   const query=new URLSearchParams({item_types:'design,folder,image'})
   const cursor=url.searchParams.get('cursor')
   if(cursor)query.set('continuation',cursor)
   const {items,continuation}=await call('folders/'+id+'/items?'+query)
   return json({items:items.filter(x=>['design','folder','image'].includes(x.type)).map(x=>{
    const d=x[x.type]
    return {type:x.type,id:d.id,title:d.title||d.name||d.id,updatedAt:d.updated_at||0}
   }),continuation})
  }
  if(kind==='create-folder'){
   const {name}=await req.json()
   if(typeof name!=='string'||!name.trim()||name.length>255||/[\x00-\x1f]/.test(name))return json({error:'Nome de pasta inválido.'},400)
   const {folder}=await call('folders',{name:name.trim(),parent_folder_id:id})
   return json({id:folder.id,title:folder.name,type:'folder'})
  }
  if(kind==='asset'){
   const {asset}=await call('assets/'+id)
   return await download(asset.thumbnail?.url,['image/png','image/jpeg','image/webp'])
  }
  if(kind==='export'){
   const format=url.searchParams.get('format')==='mp4'?{type:'mp4',quality:'horizontal_1080p'}:{type:'png',as_single_image:false}
   const {job}=await call('exports',{design_id:id,format})
   return json({id:job.id})
  }
  const {job}=await call('exports/'+id)
  if(kind==='progress')return json({status:job.status,count:job.urls?.length||0})
  return await download(job.urls?.[Number(url.searchParams.get('page'))],['image/png','video/mp4'])
 }catch(e){
  const code=e?.status
  return json({error:code===429?'Limite do Canva atingido. Tente novamente em alguns minutos.':code===401?'Reconecte o Canva.':code===403||code===404?'Verifique o link, a conta e as permissões do Canva (incluindo folder:write).':'Não foi possível processar este item do Canva.',canvaCode:typeof e?.detail==='string'?e.detail:undefined},[400,401,403,404,429].includes(code)?code:502)
 }
}
