let autoText=""
const topics=[
 ['instala|montagem|obra|equipe|projeto','Como começa um projeto solar? ☀️','Antes de instalar os painéis, a gente avalia o telhado, as sombras e o consumo de energia. É isso que ajuda a escolher o tamanho do sistema.','Quer entender as etapas? Fale com a Rision Solar.','#InstalaçãoSolar'],
 ['conta|econom|tarifa|fatura|custo','Quanto a energia solar pode mudar a sua conta de luz? 💡','Olhe o histórico de consumo em kWh dos últimos 12 meses. Ele ajuda a estimar a geração necessária para o seu imóvel.','Salve esta dica e peça uma simulação à Rision Solar.','#ContaDeLuz'],
 ['comerc|loja|empresa|industr|negocio','Sua empresa usa mais energia durante o dia? ☀️','O horário de funcionamento e os equipamentos em uso ajudam a definir um projeto solar para o seu negócio.','Conte pra gente qual é o seu ramo de atividade.','#EnergiaParaEmpresas'],
 ['limp|manut|cuidado|revis','Como anda a geração dos seus painéis?','Compare os dados do aplicativo com os meses anteriores. Se a queda persistir, vale conversar com uma equipe especializada.','Salve para lembrar na próxima conferência.','#ManutençãoSolar'],
 ['casa|telhado|resid|lar','Seu telhado recebe sol o dia inteiro? 🏠','A posição das placas e a sombra de árvores ou construções vizinhas influenciam a geração de energia em casa.','Quer avaliar seu telhado? Mande uma mensagem para a Rision Solar.','#EnergiaEmCasa'],
 ['.*','Sol em Pernambuco é coisa que a gente conhece bem. ☀️','Já pensou em usar essa energia na sua casa ou empresa? O primeiro passo é conhecer o consumo do imóvel e o espaço disponível para os painéis.','Que dúvida você tem sobre energia solar? Conta pra gente nos comentários.','#EnergiaRenovável']
]
function localCaption(asset,index){
 const name=asset.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const [,hook,body,cta,tag]=topics.find(t=>new RegExp(t[0]).test(name))
 return [[hook,'Uma dica da Rision Solar para você ☀️','Pensando em investir em energia solar?'][index%3],body,[cta,'Mande sua dúvida no direct da Rision Solar.','Salve este post para consultar depois.'][(index+Math.floor(index/3))%3],'#RisionSolar #EnergiaSolar '+tag+' #Pernambuco #EnergiaFotovoltaica'].join('\n\n')
}
let generation=0,variation=0
async function suggest(manual=false){
 const input=$('#caption'),note=$('#generation'),button=$('#suggestCaption');if(!input||!note||button?.disabled)return
 if(button){button.disabled=true;button.setAttribute('aria-busy','true');button.querySelector('span').textContent='Gerando…'}
 const ids=selectedIds(),assets=ids.map(byId).filter(Boolean),initial=input.value,seq=++generation
 const theme=$('#captionContext')?.value.trim()||'',tone=$('#captionTone')?.value||'profissional',useAI=$('#useAI')?.checked??true,length=$('#captionLength')?.value||'media'
 note.textContent=useAI?(assets.some(a=>a.kind.startsWith('image/'))?'Analisando imagem e textos da arte…':'Criando legenda a partir do contexto…'):'Preparando sugestão local…'
 try{
  let answer,source
  if(useAI){
   const result=await captionRequest('suggest',{ids,format:draft.type,tone,theme,length})
   answer=result.caption;source=result.analyzedImages?'IA · '+result.analyzedImages+' imagem(ns) analisada(s) · revise antes de publicar':'IA · baseada no contexto informado'
   if(!answer)throw Error('A IA não retornou uma legenda.')
  }else{
   answer=localCaption({name:theme||assets[0]?.name||'energia solar'},++variation);if(length==='curta'){const p=answer.split('\n\n');answer=[p[0],p[2],p[3]].filter(Boolean).join('\n\n')}else if(length==='longa'){const p=answer.split('\n\n');p.splice(2,0,'Cada imóvel tem necessidades diferentes. Por isso, avaliar o consumo e as condições de instalação é essencial para definir os próximos passos.');answer=p.join('\n\n')}
   source='Sugestão local · sem análise da imagem'
  }
  if(seq!==generation||input!==$('#caption')||input.value!==initial||ids.join()!==selectedIds().join())return
  input.value=answer.slice(0,2200);autoText=input.value;note.textContent=source
  input.dispatchEvent(new Event('input',{bubbles:true}))
 }catch(e){if(seq===generation&&input===$('#caption'))note.textContent=e.message||'Não foi possível gerar. Tente novamente.'}finally{if(button){button.disabled=false;button.removeAttribute('aria-busy');button.querySelector('span').textContent='Sugerir legenda'}}
}

async function captionRequest(action,body={}){
 const r=await fetch('/api/integrations/caption/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Rision':'1'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(110000)})
 const raw=await r.text();let data
 try{data=JSON.parse(raw)}catch{throw Error('Servidor retornou resposta inválida (HTTP '+r.status+').')}
 if(!r.ok)throw Error(data.error||'Falha HTTP '+r.status+' · '+(data.stage||'IA'))
 return data
}
async function checkCaptionAI(){
 const note=$('#generation'),b=$('#captionCheck')
 if(!note||!b||b.disabled)return
 b.disabled=true;note.textContent='Testando leitura de imagem pela IA…'
 try{
  const r=await captionRequest('check')
  note.textContent='Diagnóstico v'+r.version+': '+(r.ok?'leitura visual OK. ':'falha na leitura visual. ')+(r.results||[]).map(x=>x.model.split('/').at(-1)+': '+x.code+(x.kind?' ('+x.kind+')':'')+(x.finish?' · '+x.finish:'')).join(' | ')
 }catch(e){note.textContent='Diagnóstico: '+e.message}finally{b.disabled=false}
}
