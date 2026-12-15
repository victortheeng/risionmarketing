# Cloudflare Workers

Importe victortheeng/risionmarketing na Cloudflare em Workers & Pages. Use main, nome risionmarketing, build `npm run build` e deploy `npx wrangler deploy`. O Worker usa o Supabase existente. Em Settings → Variables and Secrets, crie META_APP_SECRET como Secret. Adicione a origem publicada ao SDK da Meta e a URL dessa origem com `/api/integrations/meta/callback` ao login unificado e aos redirecionamentos OAuth. Para automação, use as variáveis de servidor descritas abaixo em um único provedor. Mantenha os segredos fora do Git. Substitua a origem antiga nas configurações do Google e Canva se usados.

# Integrações da Rision

Abra **Integrações** na barra lateral. O painel usa a sessão do Supabase. A conta do site, o acesso à página da Meta e as autorizações do Google e do Canva são independentes.

Na Netlify, use **Project configuration → Environment variables**, contexto de produção, com acesso pelas Functions e Edge Functions. Faça um novo deploy depois das mudanças. Guarde tokens e segredos somente nas variáveis protegidas da Netlify. Nunca os envie pelo chat nem os adicione ao GitHub.

## Instagram e Facebook

1. Vincule o Instagram profissional à Página da Rision no Facebook. Crie o app em [Meta for Developers](https://developers.facebook.com/apps/) e configure o Login do Facebook para Empresas, o domínio risionmarketing.netlify.app e a origem HTTPS do site para o SDK JavaScript.
2. Configure pages_show_list, pages_read_engagement, pages_manage_posts, instagram_basic, instagram_manage_insights e instagram_content_publish. A Meta pode exigir revisão e acesso avançado para usuários externos. Em desenvolvimento, use uma conta com função no app e acesso à Página.
3. Informe o App ID público em **Integrações → Instagram e Facebook** ou defina META_APP_ID na Netlify. Se usar Login para Empresas, informe também o ID da configuração no painel. Autorize e selecione a página correta. Ao selecionar a Página, o painel consulta imediatamente o perfil profissional, o alcance e as visualizações dos últimos sete dias e as publicações existentes. A contagem de seguidores é atual. O seletor de período filtra as publicações e suas interações. Se já tiver conectado antes, inclua instagram_manage_insights na configuração do Login para Empresas e renove a autorização. Campos indisponíveis aparecem como traço. Com a aba ativa, o painel consulta os dados recentes aproximadamente a cada minuto. Os totais correspondem às curtidas e aos comentários recebidos pelos posts publicados no período selecionado.

### Envio com o navegador fechado

Configure na Netlify as variáveis abaixo para **um único proprietário**.

| Variável | Valor |
| --- | --- |
| RISION_OWNER_ID | UUID do usuário da Rision no Supabase em Authentication → Users |
| SUPABASE_SECRET_KEY | Chave secreta sb_secret_ do projeto Rision, com acesso administrativo. Crie uma chave dedicada, restrita à produção, e revogue se necessário |
| META_PAGE_ID | ID numérico da Página do Facebook |
| META_PAGE_TOKEN | Token de acesso da Página com as permissões acima. Renove se expirar ou for revogado |
| META_IG_ID | Opcional. ID numérico do Instagram profissional vinculado. Se vazio, o sistema consulta a Página |

Confira os logs de **Functions → marketing** no deploy de produção. O status de configuração indica a presença das variáveis. Confirme a autorização pelo primeiro sincronismo. A rotina verifica a fila a cada minuto, processa um envio por execução e busca métricas a cada 15 minutos quando a fila está livre. Há consumo de execuções da Netlify mesmo sem posts.

- Abra o editor e confirme o envio pelo servidor. Postagens apenas planejadas ficam sem autorização até serem reagendadas. Horários seguem Brasília. Use JPEG para imagens no Instagram e vídeos compatíveis com a Meta. Vídeos no feed do Instagram são enviados como Reels. Stories usam a mídia sem a legenda. Facebook aceita foto ou vídeo no feed.
- O arquivo privado recebe um link temporário de 30 minutos para a Meta. O processamento pode atrasar a publicação. Distribua os horários. O prazo para iniciar o envio é de 5 minutos e o de processamento do Instagram é de 30 minutos. Em caso de falha ou interrupção, confira a rede antes de duplicar ou reagendar.
- Sem as variáveis do servidor, o envio depende de uma sessão ativa no navegador, exceto fotos já aceitas pelo agendador nativo do Facebook. Desconectar a sessão no navegador mantém a automação do servidor. Para interrompê-la, revogue o token da Página e remova a variável na Netlify.

## Google Drive

Ative a Drive API no [Google Cloud](https://console.cloud.google.com/), configure o consentimento e crie um cliente OAuth do tipo aplicativo da Web. Cadastre a origem JavaScript https://risionmarketing.netlify.app e inclua sua conta nos usuários de teste se necessário. Use o escopo drive.file.

Salve o ID público em **Integrações → Google Drive** ou em GOOGLE_CLIENT_ID na Netlify. Em **Identidade visual → Exportar**, autorize o Google. Cada exportação cria uma nova pasta datada no Meu Drive com subpastas, arquivos, paleta e orientações. A biblioteca de posts fica separada. O ZIP funciona sem conta Google e usa a memória do navegador.

## Canva

Crie uma integração no [Canva Developers](https://www.canva.com/developers/integrations/) com os escopos asset:read, asset:write, folder:read, design:content:read e design:meta:read. Cadastre o retorno exato `https://risionmarketing.victorg250928.workers.dev/api/integrations/canva/callback`. Defina CANVA_CLIENT_ID e CANVA_CLIENT_SECRET no Worker de produção em Settings → Variables and Secrets. Salve o segredo como Secret e clique em Deploy.

Em **Integrações → Canva**, autorize sua conta. Abra a prévia de uma imagem e escolha **Enviar ao Canva**. O arquivo vai para os uploads da conta. Reconecte quando a sessão expirar. A disponibilidade para outros usuários depende das regras de distribuição do Canva.

Em **Integrações → Canva**, reconecte para armazenar os tokens de renovação no Durable Object privado e ative a sincronização da pasta principal. A rotina usa alarmes persistentes do Worker, verifica a cada minuto mesmo com o navegador fechado e renova a autorização automaticamente. Requer SUPABASE_SECRET_KEY no Worker de produção; nenhuma migração do Supabase é necessária. O deploy deve criar a classe SQLite CanvaSync configurada no wrangler.toml. Mapeamento fixo: Post Carrossel → Redes sociais/Carrosséis; Post Stories → Redes sociais/Stories; Posts Feed → Redes sociais/Posts; Logotipos → Logo; Texturas e fundos → Aplicações/Texturas. As demais pastas conhecidas usam os destinos existentes; Vídeos é manual e nenhuma pasta é criada automaticamente. Imagens avulsas são prévias da API; designs em Reels podem ser exportados em MP4. Não há exclusão automática. Limites da API podem adiar verificações.

## Publicações e legendas

Instagram: Feed (1 imagem), Reels (1 vídeo), Story (1 mídia), Carrossel (2–10 imagens na ordem selecionada). A biblioteca filtra pelas pastas Redes sociais correspondentes. Imagens não JPEG são convertidas para cópias de publicação antes do agendamento no servidor; os originais ficam intactos. A IA de legenda utiliza Workers AI via binding AI do wrangler.toml, autenticada pelo site, sem chave no navegador. Usa contexto opcional, nomes das mídias e orientações da marca, não analisa o conteúdo visual. Pode incorrer em consumo conforme o plano Cloudflare. A opção sem IA utiliza sugestões locais. A integração Canva e sua rotina persistente são mantidas.

## Fila e planejamento editorial

A fila distingue rascunhos, agendados/em envio, publicados (somente após ID confirmado pela Meta) e falhas. Quando configurado, o envio imediato do Instagram usa a fila do servidor, processada pelo cron de um minuto; sem configuração de servidor, depende da sessão autorizada no navegador. A verificação de conexão consulta conta e limite de publicação sem criar conteúdo. As opções de localização (ID Meta), colaboradores, texto alternativo por imagem e quadro de capa do Reel dependem de suporte e elegibilidade da conta. Música licenciada e recursos interativos exclusivos do aplicativo não estão disponíveis no editor. O planejamento semanal padrão tem sete Stories, três Reels e três posts Feed; é editável, independente da fila e não gera publicações automáticas sem confirmação. Horários são referências iniciais, não garantias de alcance.

## Cronograma semanal e aparência

O novo modelo semanal tem 2 posts, 2 reels, 1 carrossel e 5 stories (quinta e domingo sem stories). Os slots exibem apenas formato, horário e status. A conclusão corresponde a publicações confirmadas na rede, vinculadas ao slot ou conciliadas uma a uma pelo dia e formato. Stories publicados fora do sistema só serão reconhecidos quando estiverem presentes nos dados sincronizados da Meta. Planos personalizados anteriores são preservados; o modelo antigo de 13 slots é substituído. Na fila, falhas permanecem acessíveis em Rascunhos, com motivo, sem coluna adicional. Identidade visual → Aparência alterna entre SolarViewer (roxo, padrão inicial) e Rision (laranja), por navegador; os materiais e a paleta da marca não mudam. O CSS de identidade e sidebar do CRM foi adaptado ao DOM de marketing, não foram copiadas funcionalidades do CRM.

Horários padrão revisados segundo os estudos de 2026 da Metricool, Buffer e Sprout Social: segunda Story 12h e Post 19h; terça Story 12h30 e Reel 19h; quarta Story 12h e Carrossel 18h; quinta Reel 18h; sexta Story 12h e Post 20h; sábado Story 12h30; domingo livre. São hipóteses iniciais de engajamento, não dados específicos da Rision. Planos personalizados e agendamentos existentes permanecem preservados.

## Aparência e conferência diária

Identidade visual → Aparência: SolarViewer CRM (roxo/grafite, escuro inicial) ou Rision Marketing (laranja/azul-marinho, claro inicial). Cada perfil guarda sua escolha de claro/escuro por navegador. Variantes das ilustrações da interface são separadas dos arquivos da marca. O cronograma permite conferir dias atuais ou passados: Tudo publicado (dia aprovado), Não foi tudo publicado (dia não aprovado) ou remover conferência. A avaliação é salva por data e assinatura dos horários previstos; alterações no planejamento invalidam a conferência anterior daquele dia. Não publica mídia, não altera agendamentos nem simula confirmação da Meta. O indicador de dias aprovados é separado das publicações confirmadas.
