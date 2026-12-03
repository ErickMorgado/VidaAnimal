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

// Etapa 6 — cadastros e inventário protegidos por JWT.
function dataIsoValida(valor) {
  const data = String(valor ?? '').trim()
  return /^\d{4}-\d{2}-\d{2}$/.test(data)
    && !Number.isNaN(Date.parse(`${data}T00:00:00Z`))
    && new Date(`${data}T00:00:00Z`).toISOString().slice(0, 10) === data
}

function dadosTipo(body = {}) {
  const nome = String(body.nome ?? '').trim()
  const descricao = String(body.descricao ?? '').trim() || null
  if (!nome) return { erro: 'Informe o nome do tipo.' }
  if (nome.length > 80) return { erro: 'O nome do tipo deve ter até 80 caracteres.' }
  if (descricao && descricao.length > 255) return { erro: 'A descrição do tipo deve ter até 255 caracteres.' }
  if (body.ativo !== undefined && typeof body.ativo !== 'boolean' && body.ativo !== 0 && body.ativo !== 1) {
    return { erro: 'O campo ativo deve ser verdadeiro ou falso.' }
  }
  return { dados: { nome, descricao, ativo: body.ativo === undefined ? 1 : Number(body.ativo) } }
}

function dadosRaca(body = {}) {
  const nome = String(body.nome ?? '').trim()
  const idTipo = Number(body.id_animal_tipo)
  const descricao = String(body.descricao ?? '').trim() || null
  if (!nome) return { erro: 'Informe o nome da raça.' }
  if (nome.length > 100) return { erro: 'O nome da raça deve ter até 100 caracteres.' }
  if (!idValido(idTipo)) return { erro: 'Selecione um tipo válido para a raça.' }
  if (descricao && descricao.length > 255) return { erro: 'A descrição da raça deve ter até 255 caracteres.' }
  if (body.ativo !== undefined && typeof body.ativo !== 'boolean' && body.ativo !== 0 && body.ativo !== 1) {
    return { erro: 'O campo ativo deve ser verdadeiro ou falso.' }
  }
  return { dados: { nome, id_animal_tipo: idTipo, descricao, ativo: body.ativo === undefined ? 1 : Number(body.ativo) } }
}

function dadosAnimal(body = {}) {
  const nome = String(body.nome ?? '').trim()
  const idTipo = Number(body.id_animal_tipo)
  const idRaca = body.id_animal_raca === null || body.id_animal_raca === '' || body.id_animal_raca === undefined
    ? null : Number(body.id_animal_raca)
  const dataEntrada = String(body.data_entrada ?? '').trim()
  const dataSaida = body.data_saida === null || body.data_saida === '' || body.data_saida === undefined
    ? null : String(body.data_saida).trim()
  const imagem = String(body.imagem_url ?? '').trim() || null
  const descricao = String(body.descricao ?? '').trim() || null

  if (!nome) return { erro: 'Informe o nome do animal.' }
  if (nome.length > 100) return { erro: 'O nome do animal deve ter até 100 caracteres.' }
  if (!idValido(idTipo)) return { erro: 'Selecione um tipo de animal válido.' }
  if (idRaca !== null && !idValido(idRaca)) return { erro: 'Selecione uma raça válida.' }
  if (!dataIsoValida(dataEntrada)) return { erro: 'Informe uma data de entrada válida no formato AAAA-MM-DD.' }
  if (dataSaida !== null && !dataIsoValida(dataSaida)) return { erro: 'Informe uma data de saída válida no formato AAAA-MM-DD.' }
  if (dataSaida !== null && dataSaida < dataEntrada) return { erro: 'A data de saída não pode ser anterior à data de entrada.' }
  if (imagem) {
    let urlValida = false
    try {
      const url = new URL(imagem)
      urlValida = ['http:', 'https:'].includes(url.protocol) && Boolean(url.hostname)
    } catch { /* URL malformada */ }
    if (!urlValida || imagem.length > 255) return { erro: 'A imagem deve ser uma URL http(s) válida com até 255 caracteres.' }
  }
  if (body.ativo !== undefined && typeof body.ativo !== 'boolean' && body.ativo !== 0 && body.ativo !== 1) {
    return { erro: 'O campo ativo deve ser verdadeiro ou falso.' }
  }
  return { dados: {
    nome, id_animal_tipo: idTipo, id_animal_raca: idRaca, descricao, imagem_url: imagem,
    data_entrada: dataEntrada, data_saida: dataSaida,
    ativo: body.ativo === undefined ? 1 : Number(body.ativo),
  } }
}

app.get('/api/tipos', exigirToken, async (request, response, next) => {
  try {
    const [tipos] = await pool.query(
      'SELECT id_animal_tipo, nome, descricao, ativo FROM animal_tipo ORDER BY nome, id_animal_tipo',
    )
    response.json(tipos)
  } catch (erro) { next(erro) }
})

app.get('/api/tipos/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) return response.status(400).json({ error: 'Identificador de tipo inválido.' })
  try {
    const [linhas] = await pool.execute(
      'SELECT id_animal_tipo, nome, descricao, ativo FROM animal_tipo WHERE id_animal_tipo = ?',
      [request.params.id],
    )
    if (!linhas[0]) return response.status(404).json({ error: 'Tipo não encontrado.' })
    response.json(linhas[0])
  } catch (erro) { next(erro) }
})

app.post('/api/tipos', exigirToken, async (request, response, next) => {
  const validacao = dadosTipo(request.body)
  if (validacao.erro) return response.status(400).json({ error: validacao.erro })
  try {
    const { nome, descricao, ativo } = validacao.dados
    const [resultado] = await pool.execute(
      'INSERT INTO animal_tipo (nome, descricao, ativo) VALUES (?, ?, ?)', [nome, descricao, ativo],
    )
    const [linhas] = await pool.execute(
      'SELECT id_animal_tipo, nome, descricao, ativo FROM animal_tipo WHERE id_animal_tipo = ?', [resultado.insertId],
    )
    response.status(201).json(linhas[0])
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'Já existe um tipo com esse nome.' })
    next(erro)
  }
})

app.put('/api/tipos/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) return response.status(400).json({ error: 'Identificador de tipo inválido.' })
  const validacao = dadosTipo(request.body)
  if (validacao.erro) return response.status(400).json({ error: validacao.erro })
  try {
    const { nome, descricao, ativo } = validacao.dados
    const [resultado] = await pool.execute(
      'UPDATE animal_tipo SET nome = ?, descricao = ?, ativo = ? WHERE id_animal_tipo = ?',
      [nome, descricao, ativo, request.params.id],
    )
    if (!resultado.affectedRows) {
      const [existentes] = await pool.execute('SELECT id_animal_tipo FROM animal_tipo WHERE id_animal_tipo = ?', [request.params.id])
      if (!existentes[0]) return response.status(404).json({ error: 'Tipo não encontrado.' })
    }
    const [linhas] = await pool.execute(
      'SELECT id_animal_tipo, nome, descricao, ativo FROM animal_tipo WHERE id_animal_tipo = ?', [request.params.id],
    )
    response.json(linhas[0])
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'Já existe um tipo com esse nome.' })
    next(erro)
  }
})

app.delete('/api/tipos/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) return response.status(400).json({ error: 'Identificador de tipo inválido.' })
  try {
    const [resultado] = await pool.execute('DELETE FROM animal_tipo WHERE id_animal_tipo = ?', [request.params.id])
    if (!resultado.affectedRows) return response.status(404).json({ error: 'Tipo não encontrado.' })
    response.json({ message: 'Tipo excluído.' })
  } catch (erro) {
    if (erro.code === 'ER_ROW_IS_REFERENCED_2') return response.status(409).json({ error: 'Este tipo está associado a raças ou animais e não pode ser excluído.' })
    next(erro)
  }
})

app.get('/api/racas', exigirToken, async (request, response, next) => {
  try {
    const [racas] = await pool.query(
      `SELECT r.id_animal_raca, r.id_animal_tipo, t.nome AS tipo, r.nome, r.descricao, r.ativo
         FROM animal_raca r JOIN animal_tipo t ON t.id_animal_tipo = r.id_animal_tipo
        ORDER BY t.nome, r.nome, r.id_animal_raca`,
    )
    response.json(racas)
  } catch (erro) { next(erro) }
})

app.get('/api/racas/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) return response.status(400).json({ error: 'Identificador de raça inválido.' })
  try {
    const [linhas] = await pool.execute(
      `SELECT r.id_animal_raca, r.id_animal_tipo, t.nome AS tipo, r.nome, r.descricao, r.ativo
         FROM animal_raca r JOIN animal_tipo t ON t.id_animal_tipo = r.id_animal_tipo
        WHERE r.id_animal_raca = ?`, [request.params.id],
    )
    if (!linhas[0]) return response.status(404).json({ error: 'Raça não encontrada.' })
    response.json(linhas[0])
  } catch (erro) { next(erro) }
})

app.post('/api/racas', exigirToken, async (request, response, next) => {
  const validacao = dadosRaca(request.body)
  if (validacao.erro) return response.status(400).json({ error: validacao.erro })
  try {
    const raca = validacao.dados
    const [tipo] = await pool.execute('SELECT id_animal_tipo FROM animal_tipo WHERE id_animal_tipo = ?', [raca.id_animal_tipo])
    if (!tipo[0]) return response.status(400).json({ error: 'O tipo selecionado não existe.' })
    const [resultado] = await pool.execute(
      'INSERT INTO animal_raca (id_animal_tipo, nome, descricao, ativo) VALUES (?, ?, ?, ?)',
      [raca.id_animal_tipo, raca.nome, raca.descricao, raca.ativo],
    )
    const [linhas] = await pool.execute(
      `SELECT r.id_animal_raca, r.id_animal_tipo, t.nome AS tipo, r.nome, r.descricao, r.ativo
         FROM animal_raca r JOIN animal_tipo t ON t.id_animal_tipo = r.id_animal_tipo WHERE r.id_animal_raca = ?`,
      [resultado.insertId],
    )
    response.status(201).json(linhas[0])
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'Já existe uma raça com esse nome para o tipo selecionado.' })
    next(erro)
  }
})

app.put('/api/racas/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) return response.status(400).json({ error: 'Identificador de raça inválido.' })
  const validacao = dadosRaca(request.body)
  if (validacao.erro) return response.status(400).json({ error: validacao.erro })
  try {
    const raca = validacao.dados
    const [tipo] = await pool.execute('SELECT id_animal_tipo FROM animal_tipo WHERE id_animal_tipo = ?', [raca.id_animal_tipo])
    if (!tipo[0]) return response.status(400).json({ error: 'O tipo selecionado não existe.' })
    const [resultado] = await pool.execute(
      'UPDATE animal_raca SET id_animal_tipo = ?, nome = ?, descricao = ?, ativo = ? WHERE id_animal_raca = ?',
      [raca.id_animal_tipo, raca.nome, raca.descricao, raca.ativo, request.params.id],
    )
    if (!resultado.affectedRows) {
      const [existentes] = await pool.execute('SELECT id_animal_raca FROM animal_raca WHERE id_animal_raca = ?', [request.params.id])
      if (!existentes[0]) return response.status(404).json({ error: 'Raça não encontrada.' })
    }
    const [linhas] = await pool.execute(
      `SELECT r.id_animal_raca, r.id_animal_tipo, t.nome AS tipo, r.nome, r.descricao, r.ativo
         FROM animal_raca r JOIN animal_tipo t ON t.id_animal_tipo = r.id_animal_tipo WHERE r.id_animal_raca = ?`,
      [request.params.id],
    )
    response.json(linhas[0])
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'Já existe uma raça com esse nome para o tipo selecionado.' })
    next(erro)
  }
})

app.delete('/api/racas/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) return response.status(400).json({ error: 'Identificador de raça inválido.' })
  try {
    const [resultado] = await pool.execute('DELETE FROM animal_raca WHERE id_animal_raca = ?', [request.params.id])
    if (!resultado.affectedRows) return response.status(404).json({ error: 'Raça não encontrada.' })
    response.json({ message: 'Raça excluída.' })
  } catch (erro) {
    if (erro.code === 'ER_ROW_IS_REFERENCED_2') return response.status(409).json({ error: 'Esta raça está associada a animais e não pode ser excluída.' })
    next(erro)
  }
})

const consultaAnimaisGerenciaveis = `SELECT a.id_animal, a.nome, a.id_animal_tipo, t.nome AS tipo,
  a.id_animal_raca, r.nome AS raca, a.descricao, a.imagem_url, a.data_entrada, a.data_saida, a.ativo
  FROM animal a JOIN animal_tipo t ON t.id_animal_tipo = a.id_animal_tipo
  LEFT JOIN animal_raca r ON r.id_animal_raca = a.id_animal_raca ORDER BY a.data_entrada DESC, a.nome`

app.get('/api/animais/gerenciar', exigirToken, async (request, response, next) => {
  try {
    const [animais] = await pool.query(consultaAnimaisGerenciaveis)
    response.json(animais)
  } catch (erro) { next(erro) }
})

app.get('/api/animais/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) return response.status(400).json({ error: 'Identificador de animal inválido.' })
  try {
    const [linhas] = await pool.execute(
      `SELECT a.id_animal, a.nome, a.id_animal_tipo, t.nome AS tipo, a.id_animal_raca, r.nome AS raca,
              a.descricao, a.imagem_url, a.data_entrada, a.data_saida, a.ativo
         FROM animal a JOIN animal_tipo t ON t.id_animal_tipo = a.id_animal_tipo
         LEFT JOIN animal_raca r ON r.id_animal_raca = a.id_animal_raca WHERE a.id_animal = ?`,
      [request.params.id],
    )
    if (!linhas[0]) return response.status(404).json({ error: 'Animal não encontrado.' })
    response.json(linhas[0])
  } catch (erro) { next(erro) }
})

async function verificarTipoERaca(animal) {
  const [tipos] = await pool.execute('SELECT id_animal_tipo FROM animal_tipo WHERE id_animal_tipo = ?', [animal.id_animal_tipo])
  if (!tipos[0]) return 'O tipo selecionado não existe.'
  if (animal.id_animal_raca !== null) {
    const [racas] = await pool.execute(
      'SELECT id_animal_raca FROM animal_raca WHERE id_animal_raca = ? AND id_animal_tipo = ?',
      [animal.id_animal_raca, animal.id_animal_tipo],
    )
    if (!racas[0]) return 'A raça selecionada não existe ou não pertence ao tipo escolhido.'
  }
  return null
}

app.post('/api/animais', exigirToken, async (request, response, next) => {
  const validacao = dadosAnimal(request.body)
  if (validacao.erro) return response.status(400).json({ error: validacao.erro })
  try {
    const animal = validacao.dados
    const relacaoInvalida = await verificarTipoERaca(animal)
    if (relacaoInvalida) return response.status(400).json({ error: relacaoInvalida })
    const [resultado] = await pool.execute(
      `INSERT INTO animal (nome, id_animal_tipo, id_animal_raca, descricao, imagem_url, data_entrada, data_saida, ativo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [animal.nome, animal.id_animal_tipo, animal.id_animal_raca, animal.descricao, animal.imagem_url,
        animal.data_entrada, animal.data_saida, animal.ativo],
    )
    const [linhas] = await pool.execute(`${consultaAnimaisGerenciaveis.split(' ORDER BY')[0]} WHERE a.id_animal = ?`, [resultado.insertId])
    response.status(201).json(linhas[0])
  } catch (erro) { next(erro) }
})

app.put('/api/animais/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) return response.status(400).json({ error: 'Identificador de animal inválido.' })
  const validacao = dadosAnimal(request.body)
  if (validacao.erro) return response.status(400).json({ error: validacao.erro })
  try {
    const animal = validacao.dados
    if (request.body?.ativo === undefined) {
      const [atuais] = await pool.execute('SELECT ativo FROM animal WHERE id_animal = ?', [request.params.id])
      if (!atuais[0]) return response.status(404).json({ error: 'Animal não encontrado.' })
      animal.ativo = atuais[0].ativo
    }
    const relacaoInvalida = await verificarTipoERaca(animal)
    if (relacaoInvalida) return response.status(400).json({ error: relacaoInvalida })
    const [resultado] = await pool.execute(
      `UPDATE animal SET nome = ?, id_animal_tipo = ?, id_animal_raca = ?, descricao = ?, imagem_url = ?,
              data_entrada = ?, data_saida = ?, ativo = ? WHERE id_animal = ?`,
      [animal.nome, animal.id_animal_tipo, animal.id_animal_raca, animal.descricao, animal.imagem_url,
        animal.data_entrada, animal.data_saida, animal.ativo, request.params.id],
    )
    if (!resultado.affectedRows) {
      const [existentes] = await pool.execute('SELECT id_animal FROM animal WHERE id_animal = ?', [request.params.id])
      if (!existentes[0]) return response.status(404).json({ error: 'Animal não encontrado.' })
    }
    const [linhas] = await pool.execute(`${consultaAnimaisGerenciaveis.split(' ORDER BY')[0]} WHERE a.id_animal = ?`, [request.params.id])
    response.json(linhas[0])
  } catch (erro) { next(erro) }
})

app.delete('/api/animais/:id', exigirToken, async (request, response, next) => {
  if (!idValido(request.params.id)) return response.status(400).json({ error: 'Identificador de animal inválido.' })
  try {
    const [resultado] = await pool.execute('DELETE FROM animal WHERE id_animal = ?', [request.params.id])
    if (!resultado.affectedRows) return response.status(404).json({ error: 'Animal não encontrado.' })
    response.json({ message: 'Animal excluído.' })
  } catch (erro) { next(erro) }
})

app.get('/api/apadrinhamentos', exigirToken, async (request, response, next) => {
  try {
    const [vinculos] = await pool.query(
      `SELECT ap.id_doador, d.nome AS doador, ap.id_animal, a.nome AS animal,
              ap.data_inicio, ap.data_fim, ap.ativo
         FROM apadrinhamento ap JOIN doador d ON d.id_doador = ap.id_doador
         JOIN animal a ON a.id_animal = ap.id_animal
        ORDER BY ap.ativo DESC, ap.data_inicio DESC, d.nome, a.nome`,
    )
    response.json(vinculos)
  } catch (erro) { next(erro) }
})

app.post('/api/apadrinhamentos', exigirToken, async (request, response, next) => {
  const idDoador = Number(request.body?.id_doador)
  const idAnimal = Number(request.body?.id_animal)
  const dataInicio = String(request.body?.data_inicio ?? '').trim()
  if (!idValido(idDoador)) return response.status(400).json({ error: 'Selecione um doador válido.' })
  if (!idValido(idAnimal)) return response.status(400).json({ error: 'Selecione um animal válido.' })
  if (!dataIsoValida(dataInicio)) return response.status(400).json({ error: 'Informe uma data de início válida no formato AAAA-MM-DD.' })
  try {
    const [doadores] = await pool.execute(
      'SELECT id_doador FROM doador WHERE id_doador = ? AND ativo = 1', [idDoador],
    )
    if (!doadores[0]) return response.status(400).json({ error: 'O doador selecionado não existe ou está inativo.' })
    const [animais] = await pool.execute(
      'SELECT id_animal FROM animal WHERE id_animal = ? AND ativo = 1 AND data_saida IS NULL', [idAnimal],
    )
    if (!animais[0]) return response.status(400).json({ error: 'O animal selecionado não está disponível para apadrinhamento.' })
    const [existentes] = await pool.execute(
      'SELECT ativo FROM apadrinhamento WHERE id_doador = ? AND id_animal = ?', [idDoador, idAnimal],
    )
    if (existentes[0]) return response.status(409).json({ error: 'Este doador e este animal já possuem um vínculo de apadrinhamento. Encerre ou exclua o vínculo existente antes de cadastrar outro.' })
    await pool.execute(
      'INSERT INTO apadrinhamento (id_doador, id_animal, data_inicio) VALUES (?, ?, ?)', [idDoador, idAnimal, dataInicio],
    )
    const [linhas] = await pool.execute(
      `SELECT ap.id_doador, d.nome AS doador, ap.id_animal, a.nome AS animal,
              ap.data_inicio, ap.data_fim, ap.ativo
         FROM apadrinhamento ap JOIN doador d ON d.id_doador = ap.id_doador
         JOIN animal a ON a.id_animal = ap.id_animal WHERE ap.id_doador = ? AND ap.id_animal = ?`,
      [idDoador, idAnimal],
    )
    response.status(201).json(linhas[0])
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'Este vínculo de apadrinhamento já existe.' })
    next(erro)
  }
})

app.put('/api/apadrinhamentos/:idDoador/:idAnimal', exigirToken, async (request, response, next) => {
  const { idDoador, idAnimal } = request.params
  if (!idValido(idDoador) || !idValido(idAnimal)) return response.status(400).json({ error: 'Identificadores do vínculo inválidos.' })
  const dataFim = String(request.body?.data_fim ?? '').trim()
  if (!dataIsoValida(dataFim)) return response.status(400).json({ error: 'Informe uma data de encerramento válida no formato AAAA-MM-DD.' })
  try {
    const [linhas] = await pool.execute(
      'SELECT data_inicio FROM apadrinhamento WHERE id_doador = ? AND id_animal = ?', [idDoador, idAnimal],
    )
    if (!linhas[0]) return response.status(404).json({ error: 'Vínculo de apadrinhamento não encontrado.' })
    const inicio = linhas[0].data_inicio instanceof Date
      ? linhas[0].data_inicio.toISOString().slice(0, 10)
      : String(linhas[0].data_inicio).slice(0, 10)
    if (dataFim < inicio) return response.status(400).json({ error: 'A data de encerramento não pode ser anterior à data de início.' })
    await pool.execute(
      'UPDATE apadrinhamento SET data_fim = ?, ativo = 0 WHERE id_doador = ? AND id_animal = ?', [dataFim, idDoador, idAnimal],
    )
    response.json({ message: 'Apadrinhamento encerrado.', id_doador: Number(idDoador), id_animal: Number(idAnimal), data_inicio: inicio, data_fim: dataFim, ativo: 0 })
  } catch (erro) { next(erro) }
})

app.delete('/api/apadrinhamentos/:idDoador/:idAnimal', exigirToken, async (request, response, next) => {
  const { idDoador, idAnimal } = request.params
  if (!idValido(idDoador) || !idValido(idAnimal)) return response.status(400).json({ error: 'Identificadores do vínculo inválidos.' })
  try {
    const [resultado] = await pool.execute(
      'DELETE FROM apadrinhamento WHERE id_doador = ? AND id_animal = ?', [idDoador, idAnimal],
    )
    if (!resultado.affectedRows) return response.status(404).json({ error: 'Vínculo de apadrinhamento não encontrado.' })
    response.json({ message: 'Vínculo de apadrinhamento excluído.' })
  } catch (erro) { next(erro) }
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
