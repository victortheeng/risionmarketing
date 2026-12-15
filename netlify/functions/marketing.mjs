import {instagramSummary} from '../../web/instagram.js'
export const config={schedule:"* * * * *"}
const db='https://qiankajzbttdkkesbeea.supabase.co'
const graph='https://graph.facebook.com/v25.0/'
function igHandles(raw){return [...new Set(String(raw||'').split(/[\s,;]+/).filter(Boolean).map(x=>x.replace(/^@/,'')))]}
function igOptions(q,childIndex=null){
 const out={}
 if(q.n||q.type===3)return out
 if(childIndex!==null){const alt=q.altTexts?.[childIndex]?.trim();if(alt)out.alt_text=alt.slice(0,1000);return out}
 if(/^\d+$/.test(q.locationId||''))out.location_id=q.locationId
 const handles=igHandles(q.collaborators);if(handles.length)out.collaborators=JSON.stringify(handles)
 if(q.type===0&&q.altTexts?.[0]?.trim())out.alt_text=q.altTexts[0].trim().slice(0,1000)
 if(q.type===1&&q.thumbOffset!==''&&q.thumbOffset!=null&&Number.isFinite(+q.thumbOffset)&&+q.thumbOffset>=0)out.thumb_offset=String(Math.round(+q.thumbOffset*1000))
 return out
}
const due=q=>Date.parse(q.time+'-03:00')
export default async function run(){return runMarketing(process.env)}
export async function runMarketing(env){
 const {RISION_OWNER_ID:uid,META_PAGE_TOKEN:token,META_PAGE_ID:page,SUPABASE_SECRET_KEY:key,CONTEXT}=env
 if(CONTEXT&&CONTEXT!=='production'||!key||!token||!/^\d+$/.test(page)||!/^[-0-9a-f]{36}$/i.test(uid))return
 const table='/rest/v1/rision_workspaces?user_id=eq.'+uid
 async function store(path,body,method='PATCH'){
  const r=await fetch(db+path,{headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{}),'Content-Type':'application/json',Prefer:'return=representation'},method:body?method:'GET',body:JSON.stringify(body),signal:AbortSignal.timeout(5000)})
  if(!r.ok)throw Error('Supabase '+r.status)
  return r.json()
 }
 const read=async()=> (await store(table+'&select=data,metrics,version'))[0]
 const save=async row=>(await store(table+'&version=eq.'+row.version,{data:row.data,version:crypto.randomUUID()})).length
 async function meta(path,args={},send=false){
  const p=new URLSearchParams(args)
  const r=await fetch(graph+path+(send?'':'?'+p),{method:send?'POST':'GET',headers:{Authorization:'Bearer '+token},body:send?p:undefined,signal:AbortSignal.timeout(12000)})
  const result=await r.json();if(!r.ok||result.error){const code=result.error?.code||r.status,sub=result.error?.error_subcode;throw Error('Meta '+code+(sub?' / '+sub:'')+' · '+String(result.error?.error_user_msg||result.error?.message||'Falha na API').slice(0,240))}
  return result
 }
 let ig=env.META_IG_ID
 async function instagram(){
  ig ||= (await meta(page,{fields:'instagram_business_account'})).instagram_business_account?.id
  if(!ig)throw Error('Instagram indisponível')
  return ig
 }
 const row=await read()
 if(!row?.data)return
 const now=Date.now()
 const q=row.data.queue.filter(x=>x.stage===2&&x.server===true&&x.owner===page&&!x.remote&&!x.native&&due(x)<=now).sort((a,b)=>due(a)-due(b))[0]
 if(q){
  if(now-due(q)>(q.container?1800000:300000)){
   Object.assign(q,{stage:5,server:false,note:'Prazo de envio expirado. Confira e reagende.'})
   await save(row);return
  }
  const claim=crypto.randomUUID()
  Object.assign(q,{claim,stage:4,note:'Envio em andamento'})
  if(!await save(row))return
  let change
  try{
   const ids=Array.isArray(q.assets)?q.assets:[q.asset]
   const assets=ids.map(id=>row.data.assets.find(a=>a.id===id))
   if(!assets.length||assets.some(a=>!a)||![0,1].includes(q.n)||![0,1,2,3,4].includes(q.type))throw Error('Formato')
   if(q.type===4?(q.n||assets.length<2||assets.length>10||new Set(ids).size!==ids.length||assets.some(a=>!a.kind.startsWith('image/'))):assets.length!==1)throw Error('Quantidade de mídias')
   const a=assets[0],video=a.kind.startsWith('video/')
   if((q.type===0&&video)||([1,2].includes(q.type)&&!video)||(q.n&&[1,3,4].includes(q.type)))throw Error('Formato')
   const caption=q.caption||''
   const signed=async(i)=>{
    const path=q.publishFiles?.[i]||assets[i].url,file=path.match(/^\/api\/file\/([0-9a-f-]{36})$/i)?.[1]
    if(!file)throw Error('Arquivo')
    const {signedURL}=await store('/storage/v1/object/sign/rision-marketing/'+uid+'/'+file,{expiresIn:1800},'POST')
    if(!signedURL?.startsWith('/object/sign/'))throw Error('Arquivo')
    return db+'/storage/v1'+signedURL
   }
   let result
   if(!q.container){
    if(q.type===4){
     const children=[],id=await instagram()
     for(let i=0;i<assets.length;i++){
      const child=await meta(id+'/media',{image_url:await signed(i),is_carousel_item:'true',...igOptions(q,i)},true)
      if(!child.id)throw Error('Item do carrossel')
      children.push(child.id)
     }
     const media=await meta(id+'/media',{media_type:'CAROUSEL',children:children.join(','),caption,...igOptions(q)},true)
     if(!media.id)throw Error('Carrossel')
     q.container=media.id
    }else{
     const url=await signed(0)
     if(q.n)result=await meta(page+(video?'/videos':'/photos'),video?{file_url:url,description:caption}:{url,message:caption},true)
     else{
      const media=await meta(await instagram()+'/media',{[video?'video_url':'image_url']:url,...(q.type===3?{media_type:'STORIES'}:video?{media_type:'REELS',caption,share_to_feed:String(q.shareToFeed!==false),...igOptions(q)}:{caption,...igOptions(q)})},true)
      if(!media.id)throw Error('Mídia')
      q.container=media.id
     }
    }
   }
   if(!q.n){
    if(!/^\d+$/.test(q.container))throw Error('Mídia')
    const {status_code:s}=await meta(q.container,{fields:'status_code'})
    if(s==='IN_PROGRESS')change={container:q.container,stage:2,note:'Processando no Instagram'}
    else if(s==='FINISHED')result=await meta(await instagram()+'/media_publish',{creation_id:q.container},true)
    else throw Error('Processamento')
   }
   if(result?.id)change={stage:3,publishedAt:Date.now(),remote:result.post_id||result.id,note:'Publicado pela Meta'}
   if(!change)throw Error('Resposta')
  }catch(e){change={stage:5,server:false,note:'Envio não confirmado · '+String(e.message||'Confira a rede antes de reagendar.').replace(/https?:\/\/[^\s]+/g,'[URL]').slice(0,300)}}
  for(let i=0;i<3;i++){
   const latest=await read(),target=latest.data.queue.find(x=>x.claim===claim)
   if(!target)return
   delete target.claim
   Object.assign(target,change)
   if(await save(latest))return
  }
  throw Error('Verifique a fila antes de reenviar')
 }
 if(row.metrics?.pageId===page&&row.metrics.ig&&now-(row.metrics?.at||0)<900000)return
 const summary=instagram().then(id=>instagramSummary(id,meta)).catch(()=>null)
 const rows=[]
 let success=0
 for(const n of [0,1]){
  try{
   const path=n?page+'/published_posts':await instagram()+'/media'
   const fields=n?'message,created_time,likes.limit(0).summary(true),comments.limit(0).summary(true),attachments{media_type}':'caption,timestamp,media_product_type,media_type,like_count,comments_count'
   const items=[]
   let after
   do{
    const res=await meta(path,{fields,limit:50,...(after?{after}:{})})
    for(const p of res.data){
     const at=Date.parse(p.timestamp||p.created_time),type=(p.media_type||p.attachments?.data?.[0]?.media_type||'').toLowerCase()
     items.push({n,at,d:Math.floor((now-10800000)/86400000)-Math.floor((at-10800000)/86400000),postId:p.id,title:p.caption||p.message||'Sem legenda',likes:p.like_count??p.likes?.summary?.total_count??0,comments:p.comments_count??p.comments?.summary?.total_count??0,type:p.media_product_type==='REELS'?'Reel':type.includes('video')?'Vídeo':/album|carousel/.test(type)?'Carrossel':/photo|image/.test(type)?'Imagem':'Outro'})
    }
    after=(!n||items.at(-1)?.d<180)&&res.paging?.next&&res.paging.cursors?.after
   }while(after&&Date.now()-now<16000)
   if(after)throw Error('Tempo')
   rows.push(...items);success++
  }catch{if(row.metrics?.pageId===page)rows.push(...(row.metrics?.rows||[]).filter(x=>x.n===n))}
 }
 const stats=await summary
 rows.sort((a,b)=>b.at-a.at)
 if(success||stats?.username)await store(table,{metrics:{rows,ig:stats,pageId:page,at:now,partial:success<2}})
 else throw Error('Confira a autorização da Meta')
}
