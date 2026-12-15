const datesBR={
 today:()=>local(Date.now()).slice(0,10),
 parse:key=>new Date(key+'T12:00:00Z'),
 key:d=>d.toISOString().slice(0,10),
 add(key,n){const d=this.parse(key);d.setUTCDate(d.getUTCDate()+n);return this.key(d)},
 format(key,opts){return this.parse(key).toLocaleDateString('pt-BR',{...opts,timeZone:'UTC'}).replace(/\./g,'')},
 week(key){return this.add(key,-((this.parse(key).getUTCDay()+6)%7))},
 start(key){return key.slice(0,7)+'-01'},
 month(key,n){const d=this.parse(this.start(key));d.setUTCMonth(d.getUTCMonth()+n);return this.key(d)}
}
let daySnapshot=[]
let calMode=localStorage.calMode==='week'?'week':'month',calAnchor='',agendaItems=[]
const calDays=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom']
function calendarItems(){
 const items=[],seen=new Set()
 for(const q of data.queue){
  const remote=q.remote&&posts.find(p=>p.postId===q.remote&&p.n===q.n)
  const scheduled=q.time&&when(q.time)
  const t=q.stage===3?(q.publishedAt||remote?.at||scheduled):scheduled
  if(!t||!Number.isFinite(+t))continue
  const state=q.stage===5?'failed':q.stage===3?'published':[2,4].includes(q.stage)?(q.remote?'scheduled':t<Date.now()-300000?'overdue':q.owner?'authorized':'planned'):'draft'
  if(q.remote)seen.add(q.n+'-'+q.remote)
  items.push({id:q.id,slotId:q.editorialSlot,slotDate:q.editorialDate,format:q.type,t:+t,text:q.caption||byId(q.asset)?.name||types[q.type],n:q.n,type:types[q.type],state,thumb:byId(q.asset),note:q.note})
 }
 if(connected)for(const p of posts){
  if(!Number.isFinite(p.at)||seen.has(p.n+'-'+p.postId))continue
  items.push({format:editorialFormat(p.type),t:p.at,n:p.n,text:p.title,type:p.type,state:'published',thumb:p.img?{kind:'image/jpeg',url:p.img,name:p.title}:null})
 }
 return items.sort((a,b)=>a.t-b.t).map((e,i)=>({...e,idx:i,key:local(e.t).slice(0,10),clock:local(e.t).slice(11)}))
}
const stateNames={failed:'Não publicado',draft:'Rascunho',planned:'Planejado',scheduled:'Agendado',authorized:'Autorizado',published:'Publicado',overdue:'Reprogramar'}
function moveCalendar(n){
 calAnchor=!n?datesBR.today():calMode==='week'?datesBR.add(calAnchor,n*7):datesBR.month(calAnchor,n)
 calendarPage()
}
function switchPeriod(mode){
 calMode=localStorage.calMode=mode
 if(!calAnchor)calAnchor=datesBR.today()
 calendarPage()
}
function gridPage(){
 const d=datesBR,today=d.today(),week=calMode==='week'
 if(!calAnchor)calAnchor=today
 const first=week?d.week(calAnchor):d.start(calAnchor),last=week?d.add(first,6):d.add(d.month(first,1),-1)
 const firstCell=d.week(first),lastCell=d.add(d.week(last),6)
 const monthLabel=d.format(first,{month:'long',year:'numeric'})
 const period=week?d.format(first,{day:'2-digit',month:'short',...(first.slice(0,4)!==last.slice(0,4)?{year:'numeric'}:{})})+' – '+d.format(last,{day:'2-digit',month:'short',year:'numeric'}):monthLabel[0].toUpperCase()+monthLabel.slice(1)
 agendaItems=calendarItems()
 const items=agendaItems.filter(e=>e.key>=first&&e.key<=last)
 let grid='',list='',free=0
 for(let k=firstCell;k<=lastCell;k=d.add(k,1)){
  let day=Number(k.slice(-2)),events=items.filter(e=>e.key===k)
  if(k<first||k>last){grid+='<span class="otherDay">'+day+'</span>';continue}
  const past=k<today,isToday=k===today,label=d.format(k,{weekday:'long',day:'numeric',month:'long'})
  if(!past&&!events.length)free++
  const detail=events.length?events.slice(0,week?4:2).map(e=>'<span class="chip '+e.state+'"><b>'+e.clock+'</b> '+esc(e.type)+'</span>').join('')+(events.length>(week?4:2)?'<span class="extra">+'+(events.length-(week?4:2))+'</span>':''):'<span class="free">'+(past?'—':'Livre')+'</span>'
  grid+='<button aria-label="'+esc(label)+', '+(events.length?events.length+' na agenda':past?'sem registros':'livre')+'" class="calDay '+(isToday?'today ':'')+(past?'past ':'')+(events.length?'taken':'')+'" onclick="openDate(\''+k+'\')"><span class="dayLine"><strong>'+day+'</strong>'+(isToday?'<em>Hoje</em>':'')+'</span>'+detail+(events.length?'<span class="tinyCount">'+events.length+'</span>':'')+'</button>'
  if(events.length||week)list+='<div class="agendaDay"><button class="dayButton" onclick="openDate(\''+k+'\')"><b>'+d.format(k,{day:'2-digit',month:'short'})+'</b><span>'+(isToday?'Hoje':d.format(k,{weekday:'long'}))+'</span></button><div>'+(events.length?events.map(eventRow).join(''):past?'<span class="blankDay">Sem registros</span>':btn('Livre · criar publicação',"newAt('"+k+"')",'plus','link'))+'</div></div>'
 }
 main.innerHTML=calHeading()+
 '<article class="calendar"><div class="calTools"><div class="row"><button aria-label="Período anterior" onclick="moveCalendar(-1)">'+icon('chevron-left')+'</button><h2 aria-live="polite">'+period+'</h2><button aria-label="Próximo período" onclick="moveCalendar(1)">'+icon('chevron-right')+'</button></div><div class="row">'+btn('Hoje','moveCalendar(0)')+'<div class="mode"><button aria-pressed="'+week+'" onclick="switchPeriod(\'week\')">Semana</button><button aria-pressed="'+(!week)+'" onclick="switchPeriod(\'month\')">Mês</button></div></div></div>'+
 '<div class="calLegend"><span class="draft">Rascunho</span><span class="planned">Planejado</span><span class="scheduled">Agendado</span><span class="published">Publicado</span><span class="overdue">Reprogramar</span></div>'+
 '<div class="calGrid '+(week?'week':'')+'">'+calDays.map(s=>'<span class="weekday">'+s+'</span>').join('')+grid+'</div></article>'+
 '<article class="periodList"><div class="row between wrap"><h2>Agenda '+(week?'da semana':'do mês')+'</h2><span class="muted">'+items.length+' '+(items.length===1?'item':'itens')+' · '+free+' '+(free===1?'dia livre':'dias livres')+'</span></div>'+(list||empty('Nenhuma publicação neste mês. Escolha um dia no calendário.','calendar-days'))+'</article>'
}
function eventRow(e){
 return '<button class="eventRow" onclick="openEvent('+e.idx+')"><time>'+e.clock+'</time>'+(e.thumb?media(e.thumb):'<span class="eventIcon">'+icon('files')+'</span>')+'<span class="eventText"><strong>'+esc(e.text)+'</strong><small>'+icon(net[e.n].toLowerCase())+net[e.n]+' · '+esc(e.type)+'</small></span><span class="stateBadge '+e.state+'">'+stateNames[e.state]+'</span>'+icon('chevron-right')+'</button>'
}
function openDate(k){
 calAnchor=k
 daySnapshot=agendaItems
 const events=agendaItems.filter(x=>x.key===k),past=k<datesBR.today()
 show(datesBR.format(k,{weekday:'long',day:'numeric',month:'long'}),'<div class="dateEvents">'+(events.length?events.map(eventRow).join(''):empty(past?'Sem registros':'Dia livre','calendar-days'))+'</div>'+(past?'':btn('Nova publicação neste dia',"newAt('"+k+"')",'plus','primary')))
}
function openEvent(i){
 const e=(modal.open&&modal.querySelector('.dateEvents')?daySnapshot:agendaItems)[i]
 if(!e)return
 if(e.id)return edit(e.id)
 show(net[e.n]+' · '+esc(e.type),'<div class="previewBox">'+media(e.thumb)+'<p>'+esc(e.text)+'</p></div><p>Publicado em '+br(e.t)+'</p>')
}
function newAt(k){
 if(k<datesBR.today())return
 if(!editing&&(draft.caption||chosen)&&!confirm('Iniciar uma nova publicação e descartar as alterações ainda não salvas?'))return
 const now=local(Date.now()+120000)
 if(k<now.slice(0,10))return toast('Escolha um dia com pelo menos dois minutos disponíveis.')
 const time=k===now.slice(0,10)&&now.slice(11)>'12:00'?now.slice(11):'12:00'
 reset();draft={time:k+'T'+time};calAnchor=k;go(1)
}

let scheduleMode='editorial'
function calHeading(){
 return heading('Cronograma','Horário de Brasília','<div class="segmented">'+['Planejamento semanal','Próximos','Publicados','Calendário'].map((v,i)=>btn(v,'scheduleView('+i+')',['calendar-days','list-video','circle-check','calendar-days'][i],scheduleMode===['editorial','next','past','grid'][i]?'current':'')).join('')+'</div>')
}
function scheduleView(i){scheduleMode=['editorial','next','past','grid'][i];calendarPage()}
function calendarPage(){
 if(scheduleMode==='editorial')return editorialPage()
 if(scheduleMode==='grid')return gridPage()
 agendaItems=calendarItems()
 const history=scheduleMode==='past',items=agendaItems.filter(e=>history?e.state==='published':e.state!=='published'&&e.t>=Date.now()-300000)
 if(history)items.reverse()
 const missed=history?[]:agendaItems.filter(e=>e.state!=='published'&&e.t<Date.now()-300000).reverse()
 function feed(rows){
 return [...new Set(rows.map(x=>x.key))].map(k=>{
 let day=datesBR.format(k,{weekday:'long'}),label=k===datesBR.today()?'Hoje':k===datesBR.add(datesBR.today(),1)?'Amanhã':day[0].toUpperCase()+day.slice(1)
 return '<div class="feed-day"><div class="day-label"><strong>'+label+'</strong><span>'+datesBR.format(k,{day:'2-digit',month:'long',year:'numeric'})+'</span></div><div class="sequence">'+rows.filter(x=>x.key===k).map(e=>{
 let a=e.thumb
 return '<article class="scheduled"><div class="moment"><time>'+e.clock+'</time><span class="stateBadge '+e.state+'">'+stateNames[e.state]+'</span></div><div class="post-visual">'+(a?media(a,true):empty('Sem mídia','image'))+'</div><div class="post-description"><div class="row">'+icon(net[e.n].toLowerCase())+net[e.n]+' · '+esc(e.type)+'</div><p>'+esc(e.text)+'</p><div class="row between wrap"><span class="muted">'+esc(e.note||'')+'</span>'+btn('Detalhes','eventDetails('+e.idx+')','eye','link')+'</div></div></article>'
 }).join('')+'</div></div>'
 }).join('')
 }
 main.innerHTML=calHeading()+(items.length?feed(items):'<article class="emptyFeed">'+icon(history?'files':'calendar-clock')+'<h2>'+(history?'Nenhum post publicado':'Nenhum post previsto')+'</h2><p>'+(history?'Os posts sincronizados aparecem aqui.':'Escolha um dia livre no calendário ou agende pelo editor.')+'</p>'+(history?'':btn('Ver dias livres','scheduleView(3)','calendar-days'))+'</article>')+(missed.length?'<details class="missed"><summary>Datas passadas sem publicação ('+missed.length+')</summary>'+feed(missed)+'</details>':'')
}
function eventDetails(i){
 const e=agendaItems[i];if(!e)return
 show(net[e.n]+' · '+esc(e.type),'<p>'+br(e.t)+' · '+stateNames[e.state]+'</p><div class="previewBox">'+media(e.thumb,true)+'<p>'+esc(e.text)+'</p></div>'+(e.id&&[0,2,5].includes(job(e.id)?.stage)&&!job(e.id)?.remote?btn('Editar publicação','openEvent('+i+')','pencil','primary'):''))
}


const editorialDays=['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo']
const editorialTypes={0:'Post',1:'Reels',3:'Story',4:'Carrossel'}
const defaultEditorial=[
 [0,'12:00',3],[0,'19:00',0],
 [1,'19:00',1],
 [2,'12:00',3],[2,'18:00',4],
 [1,'12:30',3],[3,'18:00',1],
 [4,'12:00',3],[4,'20:00',0],
 [5,'12:30',3]
].map(([day,time,type],i)=>({id:'weekly-v2-'+i,day,time,type}))
const previousEditorialTimes=[
 [0,'08:30',3],[0,'12:00',0],[1,'19:00',1],[2,'08:30',3],[2,'12:00',4],[1,'08:30',3],[3,'19:00',1],[4,'08:30',3],[4,'18:30',0],[5,'10:00',3]
]
function isPreviousEditorial(p){
 return p.length===previousEditorialTimes.length&&previousEditorialTimes.every(([day,time,type],i)=>p.some(x=>x.id==='weekly-v2-'+i&&x.day===day&&x.time===time&&x.type===type&&!x.topic))
}
let editorialAnchor=''
function editorialFormat(type){
 const t=String(type||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 return /carross|carousel|album/.test(t)?4:/reel/.test(t)?1:/stor/.test(t)?3:/feed|imagem|image|foto|photo|post/.test(t)?0:null
}
function editorialPlan(){
 const p=data.editorialPlan
 // Replace the original shipped template only; preserve individually customized schedules.
 if(!Array.isArray(p)||p.length===13&&p.every((x,i)=>x.id==='base-'+i)||isPreviousEditorial(p))return defaultEditorial
 return p.filter(x=>Object.hasOwn(editorialTypes,x.type)&&x.day>=0&&x.day<7&&/^\d{2}:\d{2}$/.test(x.time))
}
function editorialMatches(plan,week,events){
 const slots=plan.map(x=>({...x,date:datesBR.add(week,x.day)})).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time))
 const used=new Set(),result=new Map()
 const rank=e=>e.state==='published'?0:['scheduled','authorized','planned'].includes(e.state)?1:2
 const eligible=events.filter(e=>e.n===0&&rank(e)<2)
 for(const linked of [true,false]){
  for(const x of slots){
   if(result.has(x.id))continue
   const candidates=eligible.filter(e=>!used.has(e)&&e.format===x.type&&e.key===x.date&&(linked?e.slotId===x.id&&e.slotDate===x.date:!e.slotId))
   candidates.sort((a,b)=>rank(a)-rank(b)||Math.abs(when(x.date+'T'+x.time)-a.t)-Math.abs(when(x.date+'T'+x.time)-b.t))
   if(candidates.length){used.add(candidates[0]);result.set(x.id,candidates[0])}
  }
 }
 return result
}
function dayReviewSignature(slots){return slots.map(x=>[x.id,x.type,x.time].join(':')).sort().join('|')}
function dayReview(date,slots){
 const r=data.editorialReviews?.[date]
 return r&&r.signature===dayReviewSignature(slots)&&['approved','incomplete'].includes(r.status)?r.status:null
}
let dayReviewSaving=false
function reviewEditorialDay(date){
 const day=editorialDays[(datesBR.parse(date).getUTCDay()+6)%7],slots=editorialPlan().filter(x=>x.day===editorialDays.indexOf(day))
 if(!slots.length||date>datesBR.today())return
 const state=dayReview(date,slots)
 show('Conferência do dia','<div class="dayReviewDialog"><p><b>'+esc(day)+' · '+esc(datesBR.format(date,{day:'2-digit',month:'long'}))+'</b></p><p>Confirme se todos os '+slots.length+' conteúdos previstos foram publicados. A conferência manual não altera o status da Meta.</p><div class="dayReviewChoices"><button class="reviewChoice approved" onclick="saveDayReview(\''+date+'\',\'approved\')">'+icon('circle-check')+'<span><b>Tudo publicado</b><small>Dia aprovado</small></span></button><button class="reviewChoice incomplete" onclick="saveDayReview(\''+date+'\',\'incomplete\')">'+icon('x')+'<span><b>Não foi tudo publicado</b><small>Dia não aprovado</small></span></button></div>'+(state?btn('Remover conferência',"saveDayReview('"+date+"',null)",'refresh-cw','link'):'')+'</div>')
}
async function saveDayReview(date,status){
 if(dayReviewSaving||busy||!['approved','incomplete',null].includes(status)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>datesBR.today())return
 const slots=editorialPlan().filter(x=>x.day===(datesBR.parse(date).getUTCDay()+6)%7)
 if(!slots.length)return
 dayReviewSaving=true
 const reviews={...(data.editorialReviews||{})}
 if(status)reviews[date]={status,signature:dayReviewSignature(slots),reviewedAt:Date.now()}
 else delete reviews[date]
 data.editorialReviews=reviews
 try{if(await persist()){close();editorialPage();toast(status==='approved'?'Dia aprovado.':status==='incomplete'?'Dia não aprovado.':'Conferência removida.')}}finally{dayReviewSaving=false}
}
function shiftEditorial(n){editorialAnchor=n?datesBR.add(editorialAnchor||datesBR.week(datesBR.today()),n*7):datesBR.week(datesBR.today());editorialPage()}
function editorialPage(){
 const plan=editorialPlan(),today=datesBR.today(),week=editorialAnchor||datesBR.week(today)
 editorialAnchor=week;agendaItems=calendarItems()
 const matched=editorialMatches(plan,week,agendaItems),done=plan.filter(x=>matched.get(x.id)?.state==='published').length,pending=plan.length-done
 const workDays=editorialDays.map((_,d)=>({date:datesBR.add(week,d),slots:plan.filter(x=>x.day===d)})).filter(x=>x.slots.length),approved=workDays.filter(x=>dayReview(x.date,x.slots)==='approved').length,reviewed=workDays.filter(x=>dayReview(x.date,x.slots)).length
 const range=datesBR.format(week,{day:'2-digit',month:'short'})+' – '+datesBR.format(datesBR.add(week,6),{day:'2-digit',month:'short',year:'numeric'})
 main.innerHTML=calHeading()+
 '<div class="weekSummary"><article class="weekProgress"><div class="row between"><div><small>Publicações confirmadas</small><strong>'+done+' <em>/ '+plan.length+'</em></strong></div><span class="weekPercent">'+(plan.length?Math.round(done/plan.length*100):0)+'%</span></div><div class="weekTrack"><span style="width:'+(plan.length?done/plan.length*100:0)+'%"></span></div></article><article class="weekCount"><span class="weekStatusIcon complete">'+icon('circle-check')+'</span><div><small>Confirmados pela Meta</small><strong>'+done+'</strong></div></article><article class="weekCount"><span class="weekStatusIcon waiting">'+icon('calendar-clock')+'</span><div><small>Pendentes</small><strong>'+pending+'</strong></div></article><article class="weekCount weekReviewed"><span class="weekStatusIcon reviewed">'+icon('check-circle')+'</span><div><small>Dias aprovados</small><strong>'+approved+' <em>/ '+workDays.length+'</em></strong><small>'+reviewed+' conferidos</small></div></article></div>'+
 '<article class="weekPanel"><div class="weekToolbar"><div class="weekRange"><button aria-label="Semana anterior" onclick="shiftEditorial(-1)">'+icon('chevron-left')+'</button><div><h2>'+esc(range)+'</h2><small>Semana editorial</small></div><button aria-label="Próxima semana" onclick="shiftEditorial(1)">'+icon('chevron-right')+'</button>'+btn('Hoje','shiftEditorial(0)')+'</div><div class="actions">'+btn('Restaurar padrão','resetEditorial()','refresh-cw')+btn('Novo horário','editEditorial()','plus','primary')+'</div></div>'+
 '<div class="weekLegend">'+[0,1,4,3].map(t=>'<span class="formatLegend fmt-'+t+'"><i></i>'+editorialTypes[t]+' <b>'+plan.filter(x=>x.type===t).length+'</b></span>').join('')+'</div>'+
 '<div class="weekGrid">'+editorialDays.map((day,d)=>{
 const date=datesBR.add(week,d),slots=plan.filter(x=>x.day===d).sort((a,b)=>a.time.localeCompare(b.time)),review=dayReview(date,slots),reviewLabel=review==='approved'?'Dia aprovado':review==='incomplete'?'Não aprovado':'Conferir dia'
 return '<div class="weekDay '+(date===today?'isToday':'')+' '+(review?'review-'+review:'')+'"><div class="weekDayHead"><span>'+day+'</span><strong>'+date.slice(-2)+'</strong><button aria-label="Adicionar horário em '+day+'" onclick="editEditorial(null,'+d+')">'+icon('plus')+'</button></div><div class="weekSlots">'+(slots.length?slots.map(x=>{
 const e=matched.get(x.id),status=e?.state==='published'?'done':e?'scheduled':date<today?'missed':'pending',label=({done:'Concluído',scheduled:'Agendado',missed:'Não concluído',pending:'Pendente'})[status]
 const action=e?'eventDetails('+e.idx+')':date<today?'editEditorial(\''+esc(x.id)+'\')':'prepareEditorial(\''+esc(x.id)+'\')'
 return '<div class="weekSlot fmt-'+x.type+' '+status+'"><button class="weekSlotMain" onclick="'+action+'"><time>'+esc(x.time)+'</time><strong>'+icon(typeIcon[x.type])+editorialTypes[x.type]+'</strong><span class="slotState">'+icon(status==='done'?'circle-check':status==='scheduled'?'calendar-clock':'clock-3')+label+'</span></button><button class="weekSlotEdit" aria-label="Editar horário" onclick="editEditorial(\''+esc(x.id)+'\')">'+icon('pencil')+'</button></div>'
 }).join(''):'<div class="weekFree">Livre</div>')+'</div>'+(slots.length?'<div class="dayReviewFoot">'+(date<=today?'<button class="dayReviewButton '+(review||'unreviewed')+'" onclick="reviewEditorialDay(\''+date+'\')" title="Conferência manual do dia">'+icon(review==='approved'?'circle-check':review==='incomplete'?'x':'check')+'<span>'+reviewLabel+'</span></button>':'<span class="reviewFuture">Aguardando dia</span>')+'</div>':'')+'</div>'
 }).join('')+'</div></article>'
}
function editEditorial(id=null,day=0){
 const item=editorialPlan().find(x=>x.id===id)||{day,time:'12:00',type:0}
 show(id?'Editar horário':'Novo horário','<form id="editorialForm"><label for="edDay">Dia da semana</label>'+select('edDay',editorialDays,item.day)+'<label for="edTime">Horário</label><input id="edTime" type="time" required value="'+esc(item.time)+'"><label for="edType">Formato</label><select id="edType">'+[0,1,4,3].map(t=>'<option value="'+t+'" '+(t===item.type?'selected':'')+'>'+editorialTypes[t]+'</option>').join('')+'</select><div class="actions"><button type="submit" class="primary">Salvar horário</button>'+(id?'<button type="button" id="edDelete">Excluir horário</button>':'')+'</div></form>')
 $('#editorialForm').onsubmit=async e=>{e.preventDefault();const time=$('#edTime').value;if(!time)return toast('Preencha o horário.');data.editorialPlan=[...editorialPlan().filter(x=>x.id!==id),{id:id||uid(),day:+$('#edDay').value,time,type:+$('#edType').value}];if(await persist()){close();editorialPage()}}
 if(id)$('#edDelete').onclick=async()=>{if(!confirm('Excluir este horário do planejamento?'))return;data.editorialPlan=editorialPlan().filter(x=>x.id!==id);if(await persist()){close();editorialPage()}}
}
async function resetEditorial(){if(!confirm('Restaurar o cronograma padrão? Isso não altera posts agendados.'))return;data.editorialPlan=defaultEditorial.map(x=>({...x}));if(await persist())editorialPage()}
function prepareEditorial(id){
 const item=editorialPlan().find(x=>x.id===id);if(!item)return
 if((draft.caption||chosen||editing)&&!confirm('Iniciar uma publicação a partir deste horário? As alterações não salvas serão descartadas.'))return
 const date=datesBR.add(editorialAnchor||datesBR.week(datesBR.today()),item.day),time=date+'T'+item.time
 if(date<datesBR.today())return toast('Selecione um horário desta semana ou de uma semana futura.')
 reset();draft={n:0,type:item.type,time:when(time)>Date.now()?time:'',editorialSlot:id,editorialDate:date,useAI:true,tone:'comercial'};go(1)
}
