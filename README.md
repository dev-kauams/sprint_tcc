# 🎓 Guru's Learn

Portal educacional para gestão de turmas, aulas, atividades e presença escolar, com controle de acesso por perfil (Aluno, Professor e Gestão).

Desenvolvido com **Node.js + Express** no back-end e **MySQL** como banco de dados, com autenticação baseada em sessão e senhas protegidas com `bcrypt`.

---

## ✨ Funcionalidades

- **Autenticação por sessão**, com 3 perfis de acesso: `Aluno`, `Professor` e `Gestão`.
- **Cadastro e login de usuários**, com senha criptografada (`bcrypt`).
- **Gestão de turmas**: criação, edição, exclusão (Gestão) e matrícula/desmatrícula de alunos.
- **Gestão de aulas**: cada aula pertence a uma turma, com conteúdo e data.
- **Controle de presença (chamada)**: professores e gestão registram presença dos alunos por aula.
- **Gestão de atividades**: criação de atividades vinculadas a turma e matéria, com prazo de entrega.
- **Confirmação de entrega de atividades** pelos alunos.
- **Gurupos** — grupos de estudo com código de acesso único (estilo "sala com convite"), onde qualquer usuário pode criar ou entrar usando um código.
- **Dashboard com estatísticas** (total de alunos, professores, turmas, aulas e atividades).
- **Controle de acesso por rota**, com middlewares dedicados (`autenticado`, `apenasGestao`, `professorOuGestao`), garantindo que cada perfil só veja e edite o que tem permissão.
- **Interface web responsiva** para login/cadastro, portal do aluno/professor e dashboard administrativo.

---

## 🛠️ Tecnologias utilizadas

| Camada         | Tecnologia                                              |
|----------------|-----------------------------------------------------------|
| Back-end       | Node.js, Express 5, express-session, bcrypt, multer, dotenv |
| Banco de dados | MySQL (via `mysql2/promise`, com pool de conexões e queries parametrizadas) |
| Front-end      | HTML5, CSS3 e JavaScript puro                           |

---

## 📁 Estrutura do projeto

```
GuruLearn/
├── backend/
│   ├── config/
│   │   └── db.js                  # Pool de conexões MySQL
│   ├── controllers/
│   │   ├── AtividadeController.js
│   │   ├── AulaController.js
│   │   ├── AuthController.js
│   │   ├── TurmaController.js
│   │   └── UsuarioController.js
│   ├── middleware/
│   │   └── auth.js                # Controle de acesso por perfil
│   ├── models/
│   │   ├── Atividade.js
│   │   ├── Aula.js
│   │   ├── Turma.js
│   │   └── Usuario.js
│   ├── routes/
│   │   └── api.js                 # Definição de todas as rotas da API
│   ├── seed.js                    # Popula o banco com dados de exemplo
│   ├── server.js                  # Ponto de entrada da aplicação
│   └── package.json
├── frontend/
│   ├── assets/
│   │   ├── css/                   # style.css, components.css, responsive.css
│   │   └── js/
│   │       └── indexPage.js
│   └── views/
│       ├── index.html             # Portal (aluno/professor)
│       ├── dashboard.html         # Painel de gestão
│       └── login.html             # Login e cadastro
└── banco_de_dados.sql             # Script de criação do banco
```

> O front-end é servido diretamente pelo Express a partir da pasta `frontend`. A pasta `frontend-1` presente no repositório é uma versão alternativa/anterior da interface e não é utilizada pelo servidor atualmente.

---

## 🔐 Perfis de acesso

| Nível (`id_nivel`) | Perfil       | Permissões                                                                 |
|---------------------|--------------|------------------------------------------------------------------------------|
| `1`                  | **Aluno**     | Vê turmas em que está matriculado, aulas, atividades e confirma entregas.   |
| `2`                  | **Professor** | Gerencia aulas, atividades e chamadas das turmas em que é o professor responsável. |
| `3`                  | **Gestão**    | Acesso total: turmas, usuários, aulas, atividades e estatísticas do sistema. |

---

## 🚀 Como executar localmente

### Pré-requisitos
- Node.js 18+
- MySQL/MariaDB

### Passo a passo

1. **Clone o repositório**
   ```bash
   git clone https://github.com/MatheusDev09/GuruLearn.git
   cd GuruLearn/backend
   ```

2. **Instale as dependências**
   ```bash
   npm install
   ```

3. **Crie o banco de dados**
   ```bash
   mysql -u root -p < ../banco_de_dados.sql
   ```

4. **Configure as variáveis de ambiente**

   Crie um arquivo `.env` dentro de `backend/` com:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=gurus_learn_db
   PORT=3001
   SESSION_SECRET=uma_chave_secreta_qualquer
   ```

5. **(Opcional) Popule o banco com dados de exemplo**
   ```bash
   npm run seed
   ```
   Isso cria usuários, turmas e aulas de demonstração para teste local — as credenciais são exibidas no terminal ao final do processo.

6. **Inicie o servidor**
   ```bash
   npm run dev
   ```

7. Acesse no navegador:
   - Login: `http://localhost:3001/login`
   - Portal (aluno/professor): `http://localhost:3001/portal`
   - Dashboard (gestão): `http://localhost:3001/dashboard`

---

## 🗄️ Modelo de dados

Principais tabelas do banco `gurus_learn_db`:

- **`usuario`** — dados dos usuários e nível de acesso (vinculado a `nivel`).
- **`turma`** — turmas, cada uma associada a um professor responsável.
- **`matricula`** — vínculo entre alunos e turmas.
- **`aula`** — aulas de uma turma, com conteúdo e data.
- **`presenca`** — registro de chamada por aula/aluno.
- **`atividade`** — atividades vinculadas a turma e matéria, com prazo.
- **`entrega_atividade`** — confirmação de entrega de atividade por aluno.
- **`gurupo`** / **`gurupo_membro`** — grupos com código de acesso e seus membros.

---

## 📡 Principais rotas da API

| Método | Rota                          | Acesso                | Descrição                          |
|--------|-------------------------------|------------------------|--------------------------------------|
| POST   | `/api/login`                  | Público                | Autenticação de usuário              |
| POST   | `/api/register`               | Público                | Cadastro de novo usuário             |
| GET    | `/api/turmas`                 | Autenticado             | Lista turmas conforme o perfil       |
| POST   | `/api/turmas`                 | Gestão                 | Cria uma turma                       |
| GET    | `/api/aulas`                  | Autenticado             | Lista aulas conforme o perfil        |
| POST   | `/api/aulas`                  | Professor/Gestão       | Cria uma aula                        |
| POST   | `/api/aulas/:id/presenca`     | Professor/Gestão       | Registra presença de um aluno        |
| GET    | `/api/atividades`             | Autenticado             | Lista atividades conforme o perfil   |
| POST   | `/api/atividades/:id/entregar`| Autenticado             | Aluno confirma entrega da atividade  |
| POST   | `/api/gurupos/criar`          | Autenticado             | Cria um Gurupo com código de acesso  |
| POST   | `/api/gurupos/entrar`         | Autenticado             | Entra em um Gurupo via código        |
| GET    | `/api/usuarios`               | Gestão                 | Lista todos os usuários              |
| GET    | `/api/estatisticas`           | Autenticado             | Estatísticas gerais para o dashboard |

---

## 🧭 Roadmap / melhorias futuras

- Upload real de arquivos nas entregas de atividade (já há suporte a `multer` no projeto).
- Testes automatizados para os controllers e middlewares.
- Unificar/remover a versão duplicada do front-end (`frontend-1`).

---

## 👥 Autor

Projeto desenvolvido por **Matheus Souza** e equipe.

---
