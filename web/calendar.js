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
  items.push({id:q.id,t:+t,text:q.caption||byId(q.asset)?.name||types[q.type],n:q.n,type:types[q.type],state,thumb:byId(q.asset),note:q.note})
 }
 if(connected)for(const p of posts){
  if(!Number.isFinite(p.at)||seen.has(p.n+'-'+p.postId))continue
  items.push({t:p.at,n:p.n,text:p.title,type:p.type,state:'published',thumb:p.img?{kind:'image/jpeg',url:p.img,name:p.title}:null})
 }
 return items.sort((a,b)=>a.t-b.t).map((e,i)=>({...e,idx:i,key:local(e.t).slice(0,10),clock:local(e.t).slice(11)}))
}
const stateNames={failed:'Requer atenção',draft:'Rascunho',planned:'Planejado',scheduled:'Agendado',authorized:'Autorizado',published:'Publicado',overdue:'Reprogramar'}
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
 main.innerHTML=calHeading()+(items.length?feed(items):'<article class="emptyFeed">'+icon(history?'files':'calendar-clock')+'<h2>'+(history?'Nenhum post publicado':'Nenhum post previsto')+'</h2><p>'+(history?'Os posts sincronizados aparecem aqui.':'Escolha um dia livre no calendário ou agende pelo editor.')+'</p>'+(history?'':btn('Ver dias livres','scheduleView(2)','calendar-days'))+'</article>')+(missed.length?'<details class="missed"><summary>Datas passadas sem publicação ('+missed.length+')</summary>'+feed(missed)+'</details>':'')
}
function eventDetails(i){
 const e=agendaItems[i];if(!e)return
 show(net[e.n]+' · '+esc(e.type),'<p>'+br(e.t)+' · '+stateNames[e.state]+'</p><div class="previewBox">'+media(e.thumb,true)+'<p>'+esc(e.text)+'</p></div>'+(e.id&&[0,2,5].includes(job(e.id)?.stage)&&!job(e.id)?.remote?btn('Editar publicação','openEvent('+i+')','pencil','primary'):''))
}

const editorialDays=['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo']
const defaultEditorial=[
 [0,'08:30',3,'Enquete: qual sua maior dúvida sobre energia solar?'],[0,'12:00',0,'Economia na conta de luz · conteúdo comercial'],
 [1,'08:30',3,'Bastidores ou dica rápida'],[1,'19:00',1,'Reel: mito ou verdade sobre energia solar'],
 [2,'08:30',3,'Caixa de perguntas e respostas'],[2,'12:00',0,'Dica educativa sobre consumo e geração'],
 [3,'08:30',3,'Obra, equipe ou acompanhamento de instalação'],[3,'19:00',1,'Reel: bastidores de uma instalação ou antes/depois'],
 [4,'08:30',3,'Dúvida frequente ou depoimento autorizado'],[4,'18:30',0,'Benefício da energia solar para famílias e empresas'],
 [5,'09:00',3,'Bastidor leve ou interação'],[5,'11:00',1,'Reel curto: curiosidade, transformação ou identificação'],
 [6,'10:00',3,'Story leve: enquete ou novidade da próxima semana']
].map(([day,time,type,topic],i)=>({id:'base-'+i,day,time,type,topic}))
function editorialPlan(){return Array.isArray(data.editorialPlan)?data.editorialPlan:defaultEditorial}
function editorialPage(){
 const plan=editorialPlan()
 main.innerHTML=calHeading()+'<article class="editorialIntro"><div><span class="editorialKicker">PLANEJAMENTO EDITORIAL</span><h2>Uma semana de conteúdo com propósito</h2><p>Modelo recorrente editável, em horário de Brasília. Escolha uma ideia para preparar a publicação. O planejamento não envia conteúdo automaticamente.</p></div><div class="actions">'+btn('Novo horário','editEditorial()','plus','primary')+btn('Restaurar padrão','resetEditorial()','refresh-cw')+'</div></article>'+
 '<div class="publicationStats editorialStats">'+[[3,'Stories'],[1,'Reels'],[0,'Feed'],[4,'Carrosséis']].map(([t,name])=>'<article><span class="queueStatIcon">'+icon(typeIcon[t])+'</span><div><small>'+name+' por semana</small><strong>'+plan.filter(x=>x.type===t).length+'</strong></div></article>').join('')+'</div>'+
 '<div class="editorialWeek">'+editorialDays.map((day,d)=>'<article class="editorialDay"><div class="row between"><h2>'+day+'</h2><button aria-label="Adicionar horário" onclick="editEditorial(null,'+d+')">'+icon('plus')+'</button></div>'+plan.filter(x=>x.day===d).sort((a,b)=>a.time.localeCompare(b.time)).map(x=>'<div class="editorialSlot"><div class="row between"><span class="tag">'+icon(typeIcon[x.type])+types[x.type]+'</span><time>'+esc(x.time)+'</time></div><p>'+esc(x.topic)+'</p><div class="actions">'+btn('Preparar',"prepareEditorial('"+esc(x.id)+"')",'send','link')+btn('Editar',"editEditorial('"+esc(x.id)+"')",'pencil','link')+'</div></div>').join('')+'</article>').join('')+'</div><p class="muted">Horários iniciais para teste. Ajuste conforme alcance, retenção, compartilhamentos e atividade dos seguidores.</p>'
}
function editEditorial(id=null,day=0){
 const item=editorialPlan().find(x=>x.id===id)||{day,time:'12:00',type:0,topic:''}
 show(id?'Editar horário':'Novo horário','<form id="editorialForm"><label for="edDay">Dia da semana</label>'+select('edDay',editorialDays,item.day)+'<label for="edTime">Horário</label><input id="edTime" type="time" required value="'+esc(item.time)+'"><label for="edType">Formato</label><select id="edType">'+[0,1,4,3].map(t=>'<option value="'+t+'" '+(t===item.type?'selected':'')+'>'+types[t]+'</option>').join('')+'</select><label for="edTopic">Tema / ideia de conteúdo</label><textarea id="edTopic" required maxlength="300">'+esc(item.topic)+'</textarea><div class="actions"><button type="submit" class="primary">Salvar horário</button>'+(id?'<button type="button" id="edDelete">Excluir horário</button>':'')+'</div></form>')
 $('#editorialForm').onsubmit=async e=>{e.preventDefault();const topic=$('#edTopic').value.trim(),time=$('#edTime').value;if(!topic||!time)return toast('Preencha tema e horário.');data.editorialPlan=[...editorialPlan().filter(x=>x.id!==id),{id:id||uid(),day:+$('#edDay').value,time,type:+$('#edType').value,topic}];if(await persist()){close();editorialPage()}}
 if(id)$('#edDelete').onclick=async()=>{if(!confirm('Excluir este horário do planejamento?'))return;data.editorialPlan=editorialPlan().filter(x=>x.id!==id);if(await persist()){close();editorialPage()}}
}
async function resetEditorial(){if(!confirm('Restaurar o cronograma editorial padrão? Isso não altera posts agendados.'))return;data.editorialPlan=defaultEditorial.map(x=>({...x}));if(await persist())editorialPage()}
function prepareEditorial(id){
 const item=editorialPlan().find(x=>x.id===id);if(!item)return
 if((draft.caption||chosen||editing)&&!confirm('Iniciar uma publicação a partir deste horário? As alterações não salvas serão descartadas.'))return
 const today=datesBR.today(),week=datesBR.week(today)
 let date=datesBR.add(week,item.day)
 if(when(date+'T'+item.time)<=Date.now())date=datesBR.add(date,7)
 reset();draft={n:0,type:item.type,time:date+'T'+item.time,captionContext:item.topic,useAI:true,tone:'comercial'};go(1)
}
