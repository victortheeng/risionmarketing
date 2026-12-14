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
  const state=q.stage===3?'published':[2,4].includes(q.stage)?(q.remote?'scheduled':t<Date.now()-300000?'overdue':q.owner?'authorized':'planned'):'draft'
  if(q.remote)seen.add(q.n+'-'+q.remote)
  items.push({id:q.id,t:+t,text:q.caption||byId(q.asset)?.name||types[q.type],n:q.n,type:types[q.type],state,thumb:byId(q.asset),note:q.note})
 }
 if(connected)for(const p of posts){
  if(!Number.isFinite(p.at)||seen.has(p.n+'-'+p.postId))continue
  items.push({t:p.at,n:p.n,text:p.title,type:p.type,state:'published',thumb:p.img?{kind:'image/jpeg',url:p.img,name:p.title}:null})
 }
 return items.sort((a,b)=>a.t-b.t).map((e,i)=>({...e,idx:i,key:local(e.t).slice(0,10),clock:local(e.t).slice(11)}))
}
const stateNames={draft:'Rascunho',planned:'Planejado',scheduled:'Agendado',authorized:'Autorizado',published:'Publicado',overdue:'Reprogramar'}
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

let scheduleMode='next'
function calHeading(){
 return heading('Cronograma','Horário de Brasília','<div class="segmented">'+['Próximos','Publicados','Calendário'].map((v,i)=>btn(v,'scheduleView('+i+')',['list-video','circle-check','calendar-days'][i],scheduleMode===['next','past','grid'][i]?'current':'')).join('')+'</div>')
}
function scheduleView(i){scheduleMode=['next','past','grid'][i];calendarPage()}
function calendarPage(){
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
 main.innerHTML=calHeading()+(items.length?feed(items):'<article class="emptyFeed">'+icon(history?'files':'calendar-clock')+'<h2>'+(history?'Nenhum post publicado':'Nenhum post previsto')+'</h2><p>'+(history?'Os posts sincronizados aparecem aqui.':'Escolha um dia livre no calendário ou agende pelo editor.')+'</p>'+(history?'':btn('Ver dias livres','scheduleView(2)','calendar-days'))+'</article>')+(missed.length?'<details class="missed"><summary>Datas passadas sem publicação ('+missed.length+')</summary>'+feed(missed)+'</details>':'')
}
function eventDetails(i){
 const e=agendaItems[i];if(!e)return
 show(net[e.n]+' · '+esc(e.type),'<p>'+br(e.t)+' · '+stateNames[e.state]+'</p><div class="previewBox">'+media(e.thumb,true)+'<p>'+esc(e.text)+'</p></div>'+(e.id&&job(e.id)?.stage<3&&!job(e.id)?.remote?btn('Editar publicação','openEvent('+i+')','pencil','primary'):''))
}
