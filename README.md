# SWE Challenge — Autenticação e Catálogo de Produtos

API REST com autenticação JWT, autorização por grupos, listagem paginada de produtos e rate limiting. O projeto inclui interface web, testes automatizados, documentação Swagger e infraestrutura local com Terraform.

## Tecnologias

- **Backend:** Node.js 24, TypeScript, Express 5 e AWS SDK v3.
- **Banco de dados:** DynamoDB.
- **Frontend:** React 19, TypeScript, Vite e React Router.
- **Segurança:** JWT, bcrypt e express-rate-limit.
- **Infraestrutura:** Terraform e DynamoDB Local.
- **Testes e documentação:** Jest, Swagger e OpenAPI.

## Como executar

### 1. Pré-requisitos

Git, Node.js 24, npm, Java 21, Terraform (>= 1.5 e < 2.0) e DynamoDB Local.

Ambiente validado: Node.js 24.22.3, npm 11.19.1, Terraform 1.17.2 e DynamoDB Local 3.3.2. Os comandos utilizam Bash ou Zsh.

### 2. Clonar o repositório
```bash
git clone https://github.com/aiemma/swe-challenge.git
cd swe-challenge
```

Caso utilize NVM, execute `nvm install` e `nvm use` na raiz do projeto.

### 3. Iniciar o DynamoDB Local

Baixe o DynamoDB Local pela [documentação oficial da AWS](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html) e extraia os arquivos fora do repositório.

No diretório que contém o arquivo `DynamoDBLocal.jar`, execute:
```bash
java -Djava.library.path=./DynamoDBLocal_lib \
  -jar DynamoDBLocal.jar -sharedDb -port 8000
```

Mantenha o terminal aberto. Não é necessário possuir uma conta AWS.

### 4. Provisionar a infraestrutura

Em outro terminal, na raiz do projeto:
```bash
cd infrastructure
terraform init
terraform validate
terraform plan
terraform apply
```

Revise o plano e confirme a criação das tabelas e do índice secundário.

### 5. Configurar o backend

Na raiz do projeto:
```bash
cd backend
npm ci
cp .env.example .env
```

Gere uma chave JWT aleatória de 256 bits no arquivo `.env`:
```bash
node -e '
const fs = require("node:fs");
const secret = require("node:crypto").randomBytes(32).toString("hex");
const content = fs.readFileSync(".env", "utf8");
fs.writeFileSync(".env", content.replace(/^JWT_SECRET=.*$/m, "JWT_SECRET=" + secret));
'
chmod 600 .env
```

O `.env.example` contém as demais configurações locais. Não versione o `.env`.

### 6. Popular o banco de dados

No diretório `backend`, com o DynamoDB Local em execução e as tabelas criadas:
```bash
SEED_PASSWORD='DemoChallenge@2026' npm run seed
```

O seed cria quatro usuários, quatro grupos e vinte produtos. Novas execuções sobrescrevem os registros de demonstração. Utilize-o somente no ambiente local.

### 7. Iniciar o backend

No diretório `backend`:
```bash
npm run build
npm start
```
Mantenha o terminal aberto.

### 8. Iniciar o frontend

Em outro terminal, na raiz do projeto:
```bash
cd frontend
npm ci
npm run dev
```

| Serviço | Endereço |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:3000 |
| Swagger | http://localhost:3000/api-docs/ |
| DynamoDB Local | http://localhost:8000 |

## Usuários de demonstração

| E-mail | Senha | Grupo | Produtos autorizados |
|---|---|---|---|
| none@example.com | DemoChallenge@2026 | NONE | Nenhum (HTTP 403) |
| a@example.com | DemoChallenge@2026 | A | 10 do segmento A |
| b@example.com | DemoChallenge@2026 | B | 10 do segmento B |
| ab@example.com | DemoChallenge@2026 | AB | 20 dos segmentos A e B |

Todos os usuários podem realizar login. A senha é exclusiva para demonstração local e armazenada como hash bcrypt. Para utilizar outra senha, informe-a no seed (mínimo de 12 caracteres e máximo de 72 bytes em UTF-8).

## API

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/auth/login` | Recebe e-mail e senha e retorna o JWT |
| GET | `/products` | Lista produtos autorizados mediante Bearer Token |

No [Swagger](http://localhost:3000/api-docs/), execute o login, copie o `accessToken` e informe-o em **Authorize**. Consulte `/products` utilizando `limit` (1 a 100, padrão 10) e, para avançar, o `nextCursor` da resposta anterior como parâmetro `cursor`. Um cursor nulo indica o encerramento da paginação.

## Arquitetura e modelagem
O backend utiliza arquitetura em camadas e injeção de dependências nos serviços, facilitando a separação de responsabilidades e os testes isolados.

```mermaid
flowchart LR
    A[Frontend React] --> B[Express / Routes]
    B --> C[Middlewares]
    C --> D[Controllers]
    D --> E[Services]
    E --> F[Repositories]
    F --> G[(DynamoDB)]
    H[Terraform] -.-> G
```

| Tabela | Chave primária | Demais atributos |
|---|---|---|
| users | email | passwordHash, groupId |
| groups | id | allowedSegments |
| products | id | name, description, price, segment |

O GSI `segment-index` utiliza `segment` como Partition Key, `id` como Sort Key e projeção ALL. A listagem utiliza Query em vez de Scan. Os preços são armazenados em centavos.

## Segurança e decisões técnicas

- JWT HS256 com validade padrão de uma hora e validação de assinatura, algoritmo, emissor, audiência e expiração.
- bcrypt com fator de custo 12, salts independentes e resposta genérica para credenciais inválidas.
- Permissões consultadas no banco a cada requisição protegida; cursores assinados com HMAC-SHA256 e vinculados ao usuário e às permissões.
- Validação de entradas, limite de 16 KB para JSON e tratamento centralizado de erros.
- Rate limiting: 10 tentativas malsucedidas de login por IP a cada 15 minutos e 60 consultas de produtos por usuário a cada minuto. Excesso retorna HTTP 429.
- Token mantido em memória no frontend por meio da Context API; a autorização efetiva ocorre no backend.

## Testes e qualidade

No diretório `backend`:
```bash
npm test
npm audit
npm audit --omit=dev
```

No diretório `frontend`:
```bash
npm run build
npm run lint
npm audit
```

| Validação (26/11/2026) | Resultado |
|---|---|
| Suítes e testes | 5/5 suítes e 80/80 testes aprovados |
| Cobertura reportada | 100% em statements, branches, functions e lines |
| Auditorias de dependências | 0 vulnerabilidades reportadas |
| Builds e ESLint | Aprovados |

Os testes Jest utilizam mocks do DynamoDB e dispensam o banco em execução. A cobertura mínima é de 80% por métrica; os 100% referem-se apenas aos arquivos incluídos no relatório. A API também foi validada funcionalmente com DynamoDB Local.

## Limitações e evolução

- Terraform: AWS Provider 6.12.0 fixado por compatibilidade local. O `ignore_changes` do GSI contorna uma divergência de estado, mas pode ocultar alterações reais no índice.
- Dependências: overrides de `glob` 14.0.6 e `minimatch` 11.0.9 corrigiram vulnerabilidades transitivas, preservando Jest 30.5.2 e os 80 testes. Devem ser reavaliados em futuras atualizações.
- Rate limiting em memória não compartilha cotas entre instâncias. JWT sem refresh token ou revogação imediata; atualizar a página exige novo login.
- GSI com consistência eventual e baixa cardinalidade; a paginação pode retornar uma última página vazia e não representa um snapshot do catálogo.
- O proxy do Vite é destinado ao desenvolvimento. Em produção, avaliar HTTPS, proxy reverso, IAM, gerenciamento de segredos, observabilidade, rate limiting distribuído e distribuição de carga no DynamoDB.

Não foram realizados testes de carga nem implantação real na AWS. A instalação completa a partir de um clone limpo ainda não foi validada.

## Utilização de inteligência artificial

A IA foi utilizada como apoio na análise de requisitos, discussão de alternativas e trade-offs, elaboração de código, investigação de problemas, testes e documentação. As decisões foram discutidas e as implementações submetidas à revisão humana, compilação, execução local e auditorias de dependências.
