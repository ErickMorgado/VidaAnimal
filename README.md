# Vida Animal

Aplicação acadêmica para apoiar a rotina de uma ONG de proteção animal. O site público apresenta os animais disponíveis para adoção; a área interna permite manter os cadastros da ONG, com dados armazenados em MySQL.

## Requisitos

- Node.js 20.19+ (ou 22.12+) e npm.
- MySQL 8 instalado e em execução, com o cliente de terminal `mysql` disponível.
- Git para clonar o repositório.

## Como executar localmente

Os comandos abaixo usam PowerShell no Windows. Ajuste o caminho do clone se necessário. Os comandos `SOURCE` são executados **dentro do cliente MySQL** e partem da pasta `vida-animal`.

1. Abra o PowerShell na raiz do repositório e entre na pasta da aplicação. Instale as dependências:

   ```powershell
   cd .\vida-animal
   npm install
   ```

2. Abra o cliente MySQL a partir dessa pasta:

   ```powershell
   mysql -u root -p
   ```

   No prompt `mysql>`, crie o banco e as tabelas e, em seguida, carregue os dados de demonstração:

   ```sql
   SOURCE database/schema.sql;
   SOURCE database/seed.sql;
   ```

   **Atenção:** `schema.sql` recria o banco `vida_animal` e apaga os dados que já existirem nele. `seed.sql` também limpa e repovoa os registros de exemplo; não use esses comandos sobre dados que queira preservar. Para sair do MySQL, digite `exit`.

3. Crie o arquivo de configuração e ajuste os dados da sua instalação do MySQL:

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

   Configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` e `DB_NAME`. Troque também `JWT_SECRET` por uma frase secreta própria. `API_PORT` pode permanecer em `3001`. O `.env` é local e não deve ser enviado ao Git.

4. Deixe a API rodando em um primeiro terminal PowerShell, ainda dentro de `vida-animal`:

   ```powershell
   npm run api
   ```

   A API fica em `http://localhost:3001`. O endpoint `GET /api/health` deve responder `{"status":"ok"}`.

5. Abra um **segundo** terminal PowerShell na pasta `vida-animal` e inicie o Vite:

   ```powershell
   npm run dev
   ```

6. Abra no navegador o endereço mostrado pelo Vite — normalmente `http://localhost:5173`.

O Vite encaminha as chamadas `/api` para a API local na porta `3001`. Para conferir a versão de produção sem publicá-la, use `npm run build` e, depois, `npm run preview`.

## Acesso de demonstração

Na tela **Entrar**, use:

- **E-mail:** `voluntario@vidaanimal.org`
- **Senha:** `vidaanimal123`

Essa conta e os registros de exemplo são inseridos pelo `database/seed.sql`. Altere ou remova a senha de demonstração antes de qualquer implantação pública.

## O que funciona

- Páginas públicas da ONG e catálogo de animais disponíveis no abrigo, com descrição e foto carregada por URL.
- Login com JWT, acesso ao painel e encerramento da sessão.
- CRUD de doadores e doações, com os vínculos e validações correspondentes.
- CRUD de tipos e raças; cada raça fica vinculada a um tipo.
- Inventário de animais: cadastro, edição, consulta e exclusão, incluindo raça filtrada pelo tipo, descrição, URL da imagem, datas de entrada e saída e status ativo. Animais com data de saída permanecem no inventário interno e deixam de aparecer no catálogo público.
- Apadrinhamentos: registrar, consultar, encerrar com data de fim e excluir vínculos entre doadores e animais.
- Proteção das operações internas por token e validação dos dados e dos relacionamentos na API.

## Pendências e limites conhecidos

- O projeto usa uma conta de demonstração; ainda não há gestão de usuários, perfis/permissões ou recuperação de senha.
- Quando o token expira, a sessão volta para o login; renovação de token e um fluxo mais completo de aviso ainda não estão implementados.
- O formulário de animal aceita um link de imagem; upload e armazenamento de arquivos não fazem parte do escopo atual.
- O layout é funcional, mas ainda pode receber ajustes de responsividade e apresentação em telas pequenas.
- A configuração e a publicação em um servidor de produção não estão incluídas nestas etapas.
