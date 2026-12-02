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

const errosDeBanco = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'ETIMEDOUT',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'ER_NO_SUCH_TABLE',
])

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

function idValido(valor) {
  return /^\d+$/.test(String(valor)) && Number(valor) > 0
}

function dadosDoador(body = {}) {
  return {
    nome: String(body.nome ?? '').trim(),
    email: String(body.email ?? '').trim() || null,
    telefone: String(body.telefone ?? '').trim() || null,
  }
}

function emailValido(email) {
  return !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function dadosDoacao(body = {}) {
  const valor = String(body.valor ?? '').trim().replace(',', '.')
  const idDoador = Number(body.id_doador)
  const data = String(body.data_doacao ?? '').trim()
  const dataValida = /^\d{4}-\d{2}-\d{2}$/.test(data)
    && !Number.isNaN(Date.parse(`${data}T00:00:00Z`))
    && new Date(`${data}T00:00:00Z`).toISOString().slice(0, 10) === data
  const valorNumerico = Number(valor)

  if (!Number.isInteger(idDoador) || idDoador <= 0) {
    return { erro: 'Selecione um doador válido.' }
  }
  if (!dataValida) {
    return { erro: 'Informe uma data de doação válida.' }
  }
  if (valor === '' || !Number.isFinite(valorNumerico) || valorNumerico < 0) {
    return { erro: 'O valor da doação precisa ser um número igual ou maior que zero.' }
  }
  if (valorNumerico > 99999999.99 || !/^\d+(\.\d{1,2})?$/.test(valor)) {
    return { erro: 'Informe um valor válido com até duas casas decimais.' }
  }

  return {
    dados: {
      id_doador: idDoador,
      data_doacao: data,
      valor: valorNumerico,
      descricao: String(body.descricao ?? '').trim() || null,
    },
  }
}

app.get('/api/health', (request, response) => {
  response.json({ status: 'ok' })
})

// Lista pública: só animais ativos que ainda estão no abrigo (sem data de saída).
app.get('/api/animais', async (request, response, next) => {
  try {
    const [animais] = await pool.query(
      `SELECT a.id_animal, a.nome, a.descricao, a.imagem_url, a.data_entrada,
              t.nome AS tipo, r.nome AS raca
         FROM animal a
         JOIN animal_tipo t ON t.id_animal_tipo = a.id_animal_tipo
         LEFT JOIN animal_raca r ON r.id_animal_raca = a.id_animal_raca
        WHERE a.ativo = 1 AND a.data_saida IS NULL
        ORDER BY a.data_entrada DESC, a.nome`,
    )
    response.json(animais)
  } catch (erro) {
    next(erro)
  }
})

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
         FROM usuario WHERE email = ? AND ativo = 1 LIMIT 1`,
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

app.get('/api/eu', exigirToken, (request, response) => {
  const { id_usuario, nome, email } = request.usuario
  response.json({ usuario: { id_usuario, nome, email } })
})

// Etapa 4 — CRUD de doadores. Todas as rotas exigem JWT.
app.get('/api/doadores', exigirToken, async (request, response, next) => {
  try {
    const [doadores] = await pool.query(
      `SELECT id_doador, nome, email, telefone
         FROM doador WHERE ativo = 1 ORDER BY nome, id_doador`,
    )
    response.json(doadores)
  } catch (erro) {
    next(erro)
  }
})

app.get('/api/doadores/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) {
    response.status(400).json({ error: 'Identificador de doador inválido.' })
    return
  }
  try {
    const [linhas] = await pool.execute(
      `SELECT id_doador, nome, email, telefone
         FROM doador WHERE id_doador = ? AND ativo = 1`,
      [request.params.id],
    )
    if (!linhas[0]) {
      response.status(404).json({ error: 'Doador não encontrado.' })
      return
    }
    response.json(linhas[0])
  } catch (erro) {
    next(erro)
  }
})

app.post('/api/doadores', exigirToken, async (request, response, next) => {
  const doador = dadosDoador(request.body)
  if (!doador.nome) {
    response.status(400).json({ error: 'Informe o nome do doador.' })
    return
  }
  if (!emailValido(doador.email)) {
    response.status(400).json({ error: 'Informe um e-mail válido.' })
    return
  }
  try {
    const [resultado] = await pool.execute(
      'INSERT INTO doador (nome, email, telefone) VALUES (?, ?, ?)',
      [doador.nome, doador.email, doador.telefone],
    )
    const [linhas] = await pool.execute(
      'SELECT id_doador, nome, email, telefone FROM doador WHERE id_doador = ?',
      [resultado.insertId],
    )
    response.status(201).json(linhas[0])
  } catch (erro) {
    next(erro)
  }
})

app.put('/api/doadores/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) {
    response.status(400).json({ error: 'Identificador de doador inválido.' })
    return
  }
  const doador = dadosDoador(request.body)
  if (!doador.nome) {
    response.status(400).json({ error: 'Informe o nome do doador.' })
    return
  }
  if (!emailValido(doador.email)) {
    response.status(400).json({ error: 'Informe um e-mail válido.' })
    return
  }
  try {
    await pool.execute(
      `UPDATE doador SET nome = ?, email = ?, telefone = ?
        WHERE id_doador = ? AND ativo = 1`,
      [doador.nome, doador.email, doador.telefone, request.params.id],
    )
    const [linhas] = await pool.execute(
      'SELECT id_doador, nome, email, telefone FROM doador WHERE id_doador = ? AND ativo = 1',
      [request.params.id],
    )
    if (!linhas[0]) {
      response.status(404).json({ error: 'Doador não encontrado.' })
      return
    }
    response.json(linhas[0])
  } catch (erro) {
    next(erro)
  }
})

app.delete('/api/doadores/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) {
    response.status(400).json({ error: 'Identificador de doador inválido.' })
    return
  }
  try {
    const [resultado] = await pool.execute(
      'DELETE FROM doador WHERE id_doador = ? AND ativo = 1',
      [request.params.id],
    )
    if (!resultado.affectedRows) {
      response.status(404).json({ error: 'Doador não encontrado.' })
      return
    }
    response.json({ message: 'Doador excluído.' })
  } catch (erro) {
    next(erro)
  }
})

// Etapa 5 — CRUD de doações, mantendo o relacionamento com o doador.
app.get('/api/doacoes', exigirToken, async (request, response, next) => {
  try {
    const [doacoes] = await pool.query(
      `SELECT d.id_doacao, d.id_doador, do.nome AS doador,
              d.data_doacao, d.valor, d.descricao
         FROM doacao d
         JOIN doador do ON do.id_doador = d.id_doador
        ORDER BY d.data_doacao DESC, d.id_doacao DESC`,
    )
    response.json(doacoes)
  } catch (erro) {
    next(erro)
  }
})

app.get('/api/doacoes/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) {
    response.status(400).json({ error: 'Identificador de doação inválido.' })
    return
  }
  try {
    const [linhas] = await pool.execute(
      `SELECT d.id_doacao, d.id_doador, do.nome AS doador,
              d.data_doacao, d.valor, d.descricao
         FROM doacao d
         JOIN doador do ON do.id_doador = d.id_doador
        WHERE d.id_doacao = ?`,
      [request.params.id],
    )
    if (!linhas[0]) {
      response.status(404).json({ error: 'Doação não encontrada.' })
      return
    }
    response.json(linhas[0])
  } catch (erro) {
    next(erro)
  }
})

app.post('/api/doacoes', exigirToken, async (request, response, next) => {
  const validacao = dadosDoacao(request.body)
  if (validacao.erro) {
    response.status(400).json({ error: validacao.erro })
    return
  }
  const doacao = validacao.dados
  try {
    const [resultado] = await pool.execute(
      `INSERT INTO doacao (id_doador, data_doacao, valor, descricao)
       VALUES (?, ?, ?, ?)`,
      [doacao.id_doador, doacao.data_doacao, doacao.valor, doacao.descricao],
    )
    response.status(201).json({ id_doacao: resultado.insertId, ...doacao })
  } catch (erro) {
    next(erro)
  }
})

app.put('/api/doacoes/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) {
    response.status(400).json({ error: 'Identificador de doação inválido.' })
    return
  }
  const validacao = dadosDoacao(request.body)
  if (validacao.erro) {
    response.status(400).json({ error: validacao.erro })
    return
  }
  const doacao = validacao.dados
  try {
    const [resultado] = await pool.execute(
      `UPDATE doacao
          SET id_doador = ?, data_doacao = ?, valor = ?, descricao = ?
        WHERE id_doacao = ?`,
      [doacao.id_doador, doacao.data_doacao, doacao.valor, doacao.descricao, request.params.id],
    )
    if (!resultado.affectedRows) {
      const [existentes] = await pool.execute(
        'SELECT id_doacao FROM doacao WHERE id_doacao = ?',
        [request.params.id],
      )
      if (!existentes[0]) {
        response.status(404).json({ error: 'Doação não encontrada.' })
        return
      }
    }
    response.json({ id_doacao: Number(request.params.id), ...doacao })
  } catch (erro) {
    next(erro)
  }
})

app.delete('/api/doacoes/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) {
    response.status(400).json({ error: 'Identificador de doação inválido.' })
    return
  }
  try {
    const [resultado] = await pool.execute(
      'DELETE FROM doacao WHERE id_doacao = ?',
      [request.params.id],
    )
    if (!resultado.affectedRows) {
      response.status(404).json({ error: 'Doação não encontrada.' })
      return
    }
    response.json({ message: 'Doação excluída.' })
  } catch (erro) {
    next(erro)
  }
})

app.use((request, response) => {
  response.status(404).json({ error: 'Rota não encontrada.' })
})

app.use((erro, request, response, next) => {
  if (erro.type === 'entity.parse.failed') {
    response.status(400).json({ error: 'JSON inválido no corpo da requisição.' })
    return
  }
  if (erro.code === 'ER_DUP_ENTRY') {
    // Mantém a mensagem original da restrição UNIQUE para o e-mail do doador.
    response.status(409).json({ error: erro.sqlMessage || 'Valor duplicado em campo único.' })
    return
  }
  if (erro.code === 'ER_ROW_IS_REFERENCED_2') {
    response.status(409).json({
      error: 'Este doador tem doações e não pode ser excluído.',
    })
    return
  }
  if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
    response.status(400).json({ error: 'O doador selecionado não existe ou não está disponível.' })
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
