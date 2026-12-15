const $=q=>document.querySelector(q),main=$('section'),modal=$('dialog'),nav=$('nav'),names=['Dashboard','Publicar','Identidade visual'],icons=['layout-dashboard','send','palette'],icon=n=>'<i style="--icon:url('+n+'.svg)"></i>',esc=s=>String(s??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';'),fmt=n=>n.toLocaleString('pt-BR'),colors=['#ff7b26','#347cf1','#8ebbe9'],net=['Instagram','Facebook'],date=d=>d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short'}).replace(' de ',' ').replace('.','')
let page=0,days=30,all=false,account=null,posts=[],timer
function toast(t){(modal.open?modal:document.body).append($("#toast"));$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',5500)}
function show(title,body){document.body.append($('#toast'));modal.innerHTML='<div class="row between"><h2>'+title+'</h2><button aria-label="Fechar" onclick="modal.close()">'+icon('x')+'</button></div>'+body;if(!modal.open)modal.showModal()}
function day(n){let t=new Date();t.setHours(12,0,0,0);t.setDate(t.getDate()-n);return t}
function heading(h,p,actions=''){return '<div class="title"><div><h1>'+h+'</h1><p>'+esc(p)+'</p></div><div class="actions">'+actions+'</div></div>'}
function line(a,color,id,spark=false){let max=spark?Math.max(...a,1):1,pts=a.map((y,i)=>[100*i/(a.length-1),100-y/max*94]),path='M'+pts[0];pts.slice(1).forEach(([x,y],i)=>{let [u,v]=pts[i],m=(x+u)/2;path+=' C'+m+','+v+' '+m+','+y+' '+x+','+y});return '<defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+color+'" stop-opacity=".22"/><stop offset="1" stop-color="'+color+'" stop-opacity=".015"/></linearGradient></defs><path d="'+path+' L100 100H0Z" fill="url(#'+id+')"/><path vector-effect="non-scaling-stroke" d="'+path+'" stroke="'+color+'" stroke-width="'+(spark?1.8:2.8)+'" fill="none"/>'}
const val=[p=>p.likes+p.comments,p=>p.likes,p=>p.comments,p=>1],total=(a,j)=>a.reduce((s,p)=>s+val[j](p),0),arr=(n,f)=>Array.from({length:n},(_,i)=>f(i))
let igStats=null
function accountStrip(){
 const ig=igStats,active=ig||account?.instagram_business_account
 const number=v=>Number.isFinite(v)?fmt(v):'—'
 const title=ig?.username?'@'+esc(ig.username):'Instagram'
 const info=unifiedError?(ig?'Últimos dados disponíveis · falha na atualização':unifiedError):ig?.denied?'Insights indisponíveis · Confira o acesso na Meta':active?'Desempenho do perfil':account?'Vincule uma conta profissional à página':'Conecte seu perfil para acompanhar os resultados'
 const control=account?'<button onclick="sync()" '+(updating?'disabled':'')+'>'+icon('refresh-cw')+(updating?'Atualizando…':'Atualizar')+'</button>':(services.metaSession||services.server)?'<button onclick="syncUnified(true)" '+(unifiedBusy?'disabled':'')+'>'+icon('refresh-cw')+(unifiedBusy?'Atualizando…':'Atualizar')+'</button>'+(unifiedError?btn('Reconectar','settings()','arrow-up-right'):''):btn(active?'Reconectar':'Conectar Instagram','settings()','arrow-up-right')
 return '<div class="accountStrip"><div class="igIdentity"><span>'+icon('instagram')+'</span><div><strong>'+title+'</strong><small>'+info+'</small></div></div>'+
 (active?'<div class="profileStats">'+[['Seguidores',ig?.followers],['Alcance · 7 dias',ig?.reach],['Visualizações · 7 dias',ig?.views]].map(([label,v])=>'<div><small>'+label+'</small><b>'+number(v)+'</b></div>').join('')+'</div>':'')+control+'</div>'
}
function headingIcon(name,title){
 return '<h2 class="chartTitle"><span>'+icon(name)+'</span>'+title+'</h2>'
}
function publishingSnapshot(){
 const next=data.queue.filter(q=>q.stage===2&&when(q.time)>Date.now()).sort((a,b)=>when(a.time)-when(b.time))
 const first=next[0],a=first&&byId(first.asset)
 return '<article class="plan">'+headingIcon('calendar-clock','Próximas publicações')+'<div class="planBody">'+
 (first?'<div class="planPreview">'+media(a)+'<div><b>'+esc(br(when(first.time)))+' · '+net[first.n]+'</b><p>'+esc((first.caption||a?.name||'Sem legenda').slice(0,85))+'</p><small>'+esc(first.note)+'</small></div></div>':'<div class="planPreview">'+icon('calendar-days')+'<div><b>Agenda livre</b><p>Nenhuma publicação prevista.</p></div></div>')+
 '<div class="counts">'+[['notebook-pen','Rascunhos',data.queue.filter(q=>q.stage===0).length],['clock-3','Planejados',next.filter(q=>!q.owner&&!q.remote).length],['send','Agendados',next.filter(q=>q.owner||q.remote).length]].map(([i,name,n])=>'<div>'+icon(i)+'<strong>'+fmt(n)+'</strong>'+name+'</div>').join('')+'</div></div></article>'
}
function changeDays(n){days=n;dashboard()}
// Fixed opening day in Brasilia. Keep publication timestamps intact for the calendar.
function reportingPosts(rows,time=Date.now()){
 const dayIndex=t=>Math.floor((t-10800000)/86400000)
 const start=dayIndex(Date.parse('2026-12-14T00:00:00-03:00')),today=dayIndex(time)
 const seen=new Set(),result=[]
 for(const p of rows){
  const key=p.n+':'+p.postId
  if(p.postId&&seen.has(key))continue
  seen.add(key)
  const actual=p.at?dayIndex(p.at):today-p.d
  const opening=p.n===0&&actual<start&&today>=start
  result.push({...p,opening,d:today-(opening?start:actual)})
 }
 return result
}
let barMode=localStorage.plotMode==='bars'
function setPlot(bars){
 barMode=bars
 localStorage.plotMode=bars?'bars':'lines'
 dashboard()
}
function plotSeries(values,index){
 if(!barMode)return line(values,colors[index],'g'+index)
 const width=42/values.length
 return values.map((v,i)=>{
  const x=Math.max(0,Math.min(100-2*width,100*i/(values.length-1)-width))+index*width
  return v?'<rect x="'+x+'" y="'+(100-v*94)+'" width="'+width+'" height="'+v*94+'" rx="'+Math.min(.6,width/3)+'" fill="'+colors[index]+'"/>':''
 }).join('')
}
function dashboard(){
let records=connected?reportingPosts(posts):[],now=records.filter(p=>p.d<days),prev=records.filter(p=>p.d>=days&&p.d<2*days),buckets=arr(days,j=>now.filter(p=>p.d===days-1-j)),labels=['Interações','Curtidas','Comentários','Publicações']
main.innerHTML=heading('Visão geral',updating?'Buscando dados da Meta…':statusLabel(), '<div class="period">'+icon('calendar-days')+'<select aria-label="Período" onchange="changeDays(+this.value)">'+[7,30,90].map(d=>'<option value="'+d+'" '+(days===d?'selected':'')+'>Últimos '+d+' dias</option>').join('')+'</select></div>')+
accountStrip()+(now.some(p=>p.opening)?'<p class="openingNote">Saldo inicial em 14/12/2026 · Inclui o histórico do Instagram até essa data.</p>':'')+'<div class="kpis">'+labels.map((l,i)=>{
 let v=total(now,i),u=total(prev,i),r=u?(v/u-1)*100:0
 const symbol=['chart-column','heart','message-circle','files'][i]
 const spark=v?'<svg class="mini" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+line(buckets.map(b=>total(b,i)),'currentColor','trend'+i,true)+'</svg>':''
 return '<div class="kpi"><div class="row"><span>'+icon(symbol)+'</span>'+l+'</div><div class="measure">'+(connected?fmt(v):'—')+(u?'<span class="delta '+(r<0?'down':'')+'">'+(r>0?'+':'')+fmt(+r.toFixed(1))+'%</span>':'')+'</div>'+spark+'</div>'
}).join('')+'</div><div class="charts"><article><div class="plotHead">'+headingIcon('chart-no-axes-combined','Interações por rede')+'<div class="plotMode"><button title="Linhas" aria-label="Linhas" aria-pressed="'+!barMode+'" onclick="setPlot(false)">'+icon('chart-no-axes-combined')+'</button><button title="Barras" aria-label="Barras" aria-pressed="'+barMode+'" onclick="setPlot(true)">'+icon('chart-column')+'</button></div></div><div class="legend">'+net.map((x,i)=>'<span>'+dot(i)+x+'</span>').join('')+'</div><div id="graph"></div></article><article>'+headingIcon('panels-top-left','Formatos publicados')+'<div id="formats"></div></article></div>'+publishingSnapshot()+'<article><div class="row between">'+headingIcon('files','Publicações recentes')+'<button class="link" id="more"></button></div><div id="list"></div></article>'
if(!now.length){
 $('#graph').innerHTML='<div class="noGraph">'+'<div class="networkArt"><span>'+icon('instagram')+'</span><span>'+icon('facebook')+'</span></div>'+(connected?'Sem interações no período':'Aguardando dados das redes')+'</div>'
 $('#formats').innerHTML='<div class="donut ring"><div class="hole"><strong>0</strong>Publicações</div></div>'
 $('#list').innerHTML='<p>'+(connected?'Nenhuma publicação neste período.':'Conecte a Meta em Integrações para sincronizar as publicações.')+'</p>'
 $('#more').hidden=true;return
}
let series=net.map((_,i)=>buckets.map(b=>total(b.filter(p=>p.n===i),0))),max=Math.ceil(Math.max(1,...series.flat())/4)*4,g=$('#graph')
g.innerHTML='<div style="position:absolute;inset:0 9px 28px 39px">'+arr(5,i=>'<div style="position:absolute;top:'+25*i+'%;width:100%;border-top:1px dashed var(--line)"><span class="axis" style="right:102%;top:-9px">'+fmt(max*(4-i)/4)+'</span></div>').join('')+'<svg viewBox="0 0 100 100" preserveAspectRatio="none">'+series.map((a,j)=>plotSeries(a.map(x=>x/max),j)).join('')+'</svg>'+arr(6,i=>'<span class="axis" style="top:106%;left:'+20*i+'%;transform:translateX(-'+i*20+'%)">'+date(day(Math.round((days-1)*(1-i/5))))+'</span>').join('')+'</div><div class="hint"></div>'
g.onpointermove=e=>{let x=e.clientX-g.getBoundingClientRect().left,k=Math.max(0,Math.min(days-1,Math.round((x-39)/(g.clientWidth-48)*(days-1)))),h=$('.hint');h.style.left=Math.max(0,Math.min(x,g.clientWidth-144))+'px';h.innerHTML=date(day(days-1-k))+net.map((n,j)=>'<br>'+n+' · '+series[j][k]).join('')};g.onpointerleave=()=>$('.hint').innerHTML=''
let types=[...new Set(now.map(p=>p.type))],sum=0,counts=types.map(t=>now.filter(p=>p.type===t).length),stops=counts.map((n,i)=>{let a=sum;sum+=100*n/now.length;return formatChartColor(i)+' '+a+'% '+sum+'%'});$('#formats').innerHTML='<div class="donut" style="background:'+(stops.length>1?'conic-gradient('+stops.join(',')+')':stops.length?colors[0]:'#eee')+'"><div class="hole"><strong>'+now.length+'</strong>Publicações</div></div>'+types.map((t,i)=>'<div class="key">'+dot(i)+esc(t)+'<b>'+counts[i]+'</b><span>'+Math.round(100*counts[i]/now.length)+'%</span></div>').join('')
function list(){$('#more').innerHTML=now.length>4?(all?'Mostrar menos':'Ver todas')+icon('chevron-right'):'';$('#list').innerHTML=now.length?'<div class="scroll"><table><tr><th>Publicação</th><th>Rede</th><th>Formato</th><th>Data</th><th>Curtidas</th><th>Comentários</th></tr>'+now.slice(0,all?undefined:4).map(p=>'<tr><td><div class="row">'+(p.img?'<img src="'+esc(p.img)+'" alt="">':'')+'<span>'+esc(p.title)+'</span></div></td><td><div class="row" style="--c:'+(p.n?'#2875ec':'#df417e')+'"><span style="color:var(--c);display:flex">'+icon(net[p.n].toLowerCase())+'</span>'+net[p.n]+'</div></td><td>'+esc(p.type)+'</td><td>'+(p.at?new Date(p.at).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'}):date(day(p.d)))+'</td><td>'+fmt(p.likes)+'</td><td>'+fmt(p.comments)+'</td></tr>').join('')+'</table></div>':'<p>Sem publicações nesse período.</p>'}
$('#more').onclick=()=>{all=!all;list()};list()}
function formatChartColor(i){return (document.documentElement.dataset.appearance==='solarviewer'?['#a86cff','#818cf8','#c4b5fd','#dc79b1','#7065ce']:['#ff7b26','#347cf1','#9664e9','#f55581','#ffbb49'])[i%5]}
function dot(i){return '<div class="dot" style="--c:'+formatChartColor(i)+'"></div>'}
