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
 const input=$('#caption'),note=$('#generation');if(!input||!note)return
 const ids=selectedIds(),assets=ids.map(byId).filter(Boolean),initial=input.value,seq=++generation
 const theme=$('#captionContext')?.value.trim()||'',tone=$('#captionTone')?.value||'profissional',useAI=$('#useAI')?.checked??true
 note.textContent=useAI?'Criando legenda com IA…':'Preparando sugestão local…'
 try{
  let answer,source
  if(useAI){
   const result=await request('integrations/caption/suggest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids,format:draft.type,tone,theme})})
   answer=result.caption;source='Gerada com IA · revise antes de publicar'
   if(!answer)throw Error('A IA não retornou uma legenda.')
  }else{
   answer=localCaption(assets[0]||{name:theme||'energia solar'},++variation)
   source='Sugestão local · sem IA'
  }
  if(seq!==generation||input!==$('#caption')||input.value!==initial||ids.join()!==selectedIds().join())return
  input.value=answer.slice(0,2200);autoText=input.value;note.textContent=source
  input.dispatchEvent(new Event('input',{bubbles:true}))
 }catch(e){if(seq===generation&&input===$('#caption'))note.textContent=e.message||'Não foi possível gerar. Tente novamente ou desative a IA.'}
}
