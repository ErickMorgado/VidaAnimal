import 'dotenv/config'
import express from 'express'
import pool from './db.js'

const app = express()
app.use(express.json())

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
