# Rision Marketing · Supabase

O projeto usa Netlify ou Cloudflare Workers com autenticação, banco e arquivos privados no Supabase da Rision. A chave publicável identifica o projeto. Ela não concede acesso administrativo. Não use chaves secretas ou senhas no repositório.

## Ativar uma vez

1. No [SQL Editor da Rision](https://supabase.com/dashboard/project/qiankajzbttdkkesbeea/sql/new), execute o conteúdo de [202612140001_rision.sql](supabase/migrations/202612140001_rision.sql). A transação cria a tabela rision_workspaces, o bucket privado rision-marketing e as políticas de acesso. Se o banco já tiver esses nomes, confira a instalação antes de repetir.
2. Em [Authentication → Users](https://supabase.com/dashboard/project/qiankajzbttdkkesbeea/auth/users), crie ou selecione um usuário com e-mail confirmado e senha. Copie o UUID da conta autorizada.
3. Em [Table Editor](https://supabase.com/dashboard/project/qiankajzbttdkkesbeea/editor), abra rision_workspaces e use Insert row. Preencha apenas user_id com o UUID, mantendo os demais valores padrão. Outra opção é executar o comando abaixo no SQL Editor depois de substituir o texto entre aspas.

```sql
insert into public.rision_workspaces (user_id)
values ('UUID_DA_CONTA')
on conflict (user_id) do nothing;
```

4. Entre no painel pelo botão Supabase. Cada usuário autorizado tem seu próprio espaço. Contas cadastradas sem uma linha na tabela não têm acesso aos dados ou aos arquivos da Rision.
5. Se já usava o painel privado do ChatGPT Sites, entre nele com a conta acima, clique em Conectado e escolha Importar dados anteriores. Só faça isso com a biblioteca de destino vazia. A cópia mantém os originais e substitui a paleta do destino. Confira os arquivos e autorize novamente os agendamentos pendentes. Rascunhos que ainda estão no editor precisam ser salvos na fila antes da cópia.

## Netlify

Conecte o site ao repositório victortheeng/risionmarketing na branch main, com o diretório base na raiz. O arquivo netlify.toml define Node 22, comando `npm run build` e pasta de publicação `web`. O deploy inclui a função de borda rision para as rotas `/api/*`. Use a integração Git da Netlify para publicar código e servidor juntos.

O acesso ao painel depende do Supabase. A proteção HTTP opcional do Cloudflare não se aplica à Netlify. Verifique `/api/supabase/session` em uma janela privada. A resposta esperada antes de entrar é `{"user":null,"legacy":false}`.

## Cloudflare Workers

Conecte o repositório ao Cloudflare Workers, branch main. Na raiz do projeto use Node.js 22 ou superior, comando de build `npm run build` e comando de deploy `npx wrangler@4 deploy`. Mantenha selfhost.mjs como entrada. O projeto novo não exige R2. A proteção HTTP adicional via segredo PASSWORD é opcional e exige pelo menos 16 caracteres ASCII. Se já configurada, continua ativa. O login do Supabase é necessário para os dados da nova instalação.

Para publicar pelo terminal, confira se o Worker risionmarketing corresponde ao projeto desejado na sua conta.

```sh
npx wrangler@4 login
npm run deploy
```

Para reconstruir sem npm use `node rebuild.mjs`. O pacote inclui os arquivos estáticos e o servidor. Publicar somente a pasta web deixa a API indisponível. Para uma instalação anterior com R2, mantenha a vinculação BUCKET e a proteção PASSWORD até concluir a cópia. O backup anterior não é apagado.

## O que fica salvo

A fila, os rascunhos salvos, o cronograma, as cores, as orientações da marca e o catálogo ficam no banco. O Storage guarda os arquivos por usuário. O limite efetivo é o menor entre 90 MB e o limite do plano Supabase. O painel guarda as métricas após uma sincronização completa bem-sucedida, sem salvar tokens da Meta nem URLs temporárias. O texto ainda não salvo do editor fica apenas no dispositivo.

O Instagram exige autorização separada da Meta pelo perfil. A atualização e os envios agendados pelo navegador dependem da sessão ativa. Fotos programadas diretamente no Facebook seguem o agendamento da rede. As legendas usam o modelo local do navegador quando compatível ou sugestões da Rision.
