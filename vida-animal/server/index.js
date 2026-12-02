import 'dotenv/config'
import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import pool from './db.js'

const app = express()
app.use(express.json())

const JWT_SECRET = process.env.JWT_SECRET
if (!JWT_SECRET) {
  console.warn('JWT_SECRET não está definido no .env; usando um segredo de demonstração.')
}

const segredo = JWT_SECRET || 'vida-animal-demonstracao'
const validadeDoToken = '2h'

// Códigos de erro do MySQL/driver que significam "o banco não respondeu".
const errosDeBanco = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'ETIMEDOUT',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'ER_NO_SUCH_TABLE',
])

app.get('/api/health', (request, response) => {
  response.json({ status: 'ok' })
})

// Lista pública: só animais ativos que ainda estão no abrigo (sem data de saída).
app.get('/api/animais', async (request, response, next) => {
  try {
    const [animais] = await pool.query(
      `SELECT a.id_animal,
              a.nome,
              a.descricao,
              a.imagem_url,
              a.data_entrada,
              t.nome AS tipo,
              r.nome AS raca
         FROM animal a
         JOIN animal_tipo t ON t.id_animal_tipo = a.id_animal_tipo
         LEFT JOIN animal_raca r ON r.id_animal_raca = a.id_animal_raca
        WHERE a.ativo = 1
          AND a.data_saida IS NULL
        ORDER BY a.data_entrada DESC, a.nome`,
    )
    response.json(animais)
  } catch (erro) {
    next(erro)
  }
})

// Confere e-mail e senha e devolve o token que o site guarda no localStorage.
app.post('/api/login', async (request, response, next) => {
  const email = String(request.body?.email ?? '').trim().toLowerCase()
  const senha = String(request.body?.senha ?? '')

  if (!email || !senha) {
    response.status(400).json({ error: 'Informe e-mail e senha.' })
    return
  }

  try {
    const [linhas] = await pool.query(
      `SELECT id_usuario, nome, email, senha_hash
         FROM usuario
        WHERE email = ? AND ativo = 1
        LIMIT 1`,
      [email],
    )
    const usuario = linhas[0]
    const senhaConfere = usuario ? await bcrypt.compare(senha, usuario.senha_hash) : false

    if (!senhaConfere) {
      response.status(401).json({ error: 'E-mail ou senha inválidos.' })
      return
    }

    const dados = { id_usuario: usuario.id_usuario, nome: usuario.nome, email: usuario.email }
    const token = jwt.sign(dados, segredo, { expiresIn: validadeDoToken })
    response.json({ token, usuario: dados })
  } catch (erro) {
    next(erro)
  }
})

// Middleware das rotas internas: sem token válido, 401 e o site volta ao login.
function exigirToken(request, response, next) {
  const cabecalho = request.headers.authorization || ''
  const [tipo, token] = cabecalho.split(' ')

  if (tipo !== 'Bearer' || !token) {
    response.status(401).json({ error: 'Faça login para continuar.' })
    return
  }

  try {
    request.usuario = jwt.verify(token, segredo)
    next()
  } catch {
    response.status(401).json({ error: 'Sessão expirada. Entre de novo.' })
  }
}

// Rota de prova de que o token funciona.
app.get('/api/eu', exigirToken, (request, response) => {
  const { id_usuario, nome, email } = request.usuario
  response.json({ usuario: { id_usuario, nome, email } })
})

app.use((request, response) => {
  response.status(404).json({ error: 'Rota não encontrada.' })
})

app.use((erro, request, response, next) => {
  if (erro.type === 'entity.parse.failed') {
    response.status(400).json({ error: 'JSON inválido no corpo da requisição.' })
    return
  }
  if (errosDeBanco.has(erro.code)) {
    console.error('Banco de dados indisponível:', erro.message)
    response.status(503).json({
      error: 'Banco de dados indisponível. Confira se o MySQL está no ar e se o .env está certo.',
    })
    return
  }
  console.error(erro)
  response.status(500).json({ error: 'Erro interno no servidor.' })
})

const port = Number(process.env.API_PORT) || 3001
app.listen(port, () => {
  console.log(`API disponível em http://localhost:${port}`)
})
