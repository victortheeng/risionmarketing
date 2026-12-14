# Rision Solar · Marketing

Pacote para Cloudflare Workers e R2. A instalação começa com a biblioteca vazia. O repositório contém o site e o código-fonte, sem credenciais, arquivos enviados ou dados da conta original.

## Publicar

Use Node.js 22 ou superior, uma conta Cloudflare com R2 habilitado e um terminal na raiz do repositório. Confira se o nome do Worker em wrangler.toml está livre na sua conta. Troque o nome antes de publicar se ele já estiver em uso.

```sh
npx wrangler@4 login
npx wrangler@4 r2 bucket create rision-marketing-arquivos
npm run deploy
npx wrangler@4 secret put PASSWORD
```

No último comando informe uma senha aleatória exclusiva de pelo menos 20 caracteres ASCII. Enquanto a senha não estiver configurada, o Worker recusa o acesso. Use a URL HTTPS do deploy, o usuário rision e a senha que você escolheu. O acesso é de proprietário único. Mantenha o bucket privado e não publique a pasta web separadamente. Se mudar o nome do bucket, ajuste também wrangler.toml.

## Integrações

Em Meta for Developers, cadastre o domínio e a URL HTTPS da instalação no Login do Facebook para Empresas. Vincule o Instagram profissional da Rision à página da Rision Solar. Abra o perfil no topo do painel para informar o App ID, selecionar a página e conceder as permissões listadas. O painel usa dados de exemplo até a conexão. A aba visível verifica publicações e interações recentes a cada minuto. A atualização completa ocorre a cada dez minutos.

O agendamento sem conta fica no planejamento. Reabra o item para confirmar após conectar. Fotos no Facebook podem ser agendadas na rede. Para as demais modalidades disponíveis, mantenha o navegador ativo, a aba aberta e a sessão autorizada. Verifique o histórico após o horário. Stories usam só a mídia. Para fotos do Instagram o fluxo usa uma foto não publicada da página vinculada como origem da imagem.

A legenda usa a API LanguageModel quando o navegador tem suporte ao português e o modelo local está disponível. Sem esse suporte, o editor usa o nome do arquivo para sugerir textos e hashtags. Revise a legenda antes de publicar.

## Personalização

O arquivo app.mjs contém o aplicativo compilado. Para aplicar mudanças feitas em web ou worker.mjs, execute `npm run deploy`. Preserve selfhost.mjs como entrada para manter o controle de acesso.

## Implantação pelo GitHub

No Cloudflare Workers, conecte este repositório e selecione a branch `main`. Use a raiz como diretório, `npm run build` para compilar e `npx wrangler@4 deploy` para publicar. Crie o bucket R2 conforme indicado acima e defina `PASSWORD` como segredo do Worker. Nunca coloque a senha no GitHub. O aplicativo exige um Worker para autenticação e armazenamento.
