-- Dados de demonstração da Vida Animal.
-- Rode depois do schema.sql, que recria o banco vida_animal.
-- Pode rodar de novo: as tabelas são limpas antes de inserir.

SET NAMES utf8mb4;
USE vida_animal;

DELETE FROM apadrinhamento;
DELETE FROM doacao;
DELETE FROM animal;
DELETE FROM animal_raca;
DELETE FROM animal_tipo;
DELETE FROM doador;
DELETE FROM usuario;

-- Usuário de demonstração: voluntario@vidaanimal.org / vidaanimal123
INSERT INTO usuario (id_usuario, nome, email, senha_hash) VALUES
(1, 'Voluntário Vida Animal', 'voluntario@vidaanimal.org',
 '$2b$10$S08zsVSEa2VpQQP.6eb1BOqZLV6QQYULWdR.MUUbNwhjOyz0iT.Oq');

INSERT INTO doador (id_doador, nome, email, telefone) VALUES
(1, 'Maria Oliveira', 'maria.oliveira@example.com', '(11) 91234-5678'),
(2, 'João Santos', 'joao.santos@example.com', '(11) 92345-6789'),
(3, 'Ana Paula Lima', 'ana.lima@example.com', '(21) 93456-7890'),
(4, 'Carlos Pereira', 'carlos.pereira@example.com', '(31) 94567-8901');

INSERT INTO animal_tipo (id_animal_tipo, nome, descricao) VALUES
(1, 'Cachorro', 'Cães resgatados ou entregues por tutores.'),
(2, 'Gato', 'Gatos resgatados ou entregues por tutores.');

INSERT INTO animal_raca (id_animal_raca, id_animal_tipo, nome, descricao) VALUES
(1, 1, 'Sem raça definida', 'Vira-lata, com tamanho e temperamento variados.'),
(2, 1, 'Labrador', 'Porte grande, dócil e brincalhão.'),
(3, 2, 'Sem raça definida', 'Gato comum, também chamado de SRD.'),
(4, 2, 'Siamês', 'Pelo curto, olhos azuis e bastante falante.');

INSERT INTO animal
    (id_animal, nome, id_animal_tipo, id_animal_raca, descricao, imagem_url, data_entrada, data_saida, ativo)
VALUES
(1, 'Thor', 1, 2,
 'Chegou magro e assustado. Já está vacinado, castrado e adora brincar de bola.',
 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=800&q=80',
 '2024-03-12', NULL, TRUE),
(2, 'Nina', 2, 4,
 'Gata tranquila, acostumada com crianças. Passa o dia perto da janela tomando sol.',
 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=800&q=80',
 '2024-05-02', NULL, TRUE),
(3, 'Bidu', 1, 1,
 'Resgatado na rua, hoje é o mais animado do abrigo. Convive bem com outros cães.',
 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=800&q=80',
 '2024-01-20', NULL, TRUE),
(4, 'Mel', 2, 3,
 'Adotada em fevereiro. O registro continua aqui para o histórico do abrigo.',
 'https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=800&q=80',
 '2023-11-05', '2024-02-10', TRUE),
(5, 'Pipoca', 1, 1,
 'Filhote encontrado com os irmãos. Ainda não tem foto; o link entra no cadastro depois.',
 NULL,
 '2024-06-18', NULL, TRUE),
(6, 'Bolinha', 1, 1,
 'Cadastro antigo, já não está no abrigo. Fica inativo no sistema.',
 NULL,
 '2023-08-01', NULL, FALSE);

INSERT INTO doacao (id_doacao, id_doador, data_doacao, valor, descricao) VALUES
(1, 1, '2024-02-15', 150.00, 'Ração para o mês de fevereiro.'),
(2, 1, '2024-04-10', 80.00, 'Medicamento para o Bidu.'),
(3, 2, '2024-05-20', 200.00, 'Doação via Pix.'),
(4, 3, '2024-06-05', 50.00, 'Ajuda com a castração da Nina.');

INSERT INTO apadrinhamento (id_doador, id_animal, data_inicio, data_fim, ativo) VALUES
(1, 2, '2024-05-10', NULL, TRUE),
(2, 1, '2024-03-20', NULL, TRUE),
(3, 3, '2024-01-05', '2024-06-30', FALSE);
