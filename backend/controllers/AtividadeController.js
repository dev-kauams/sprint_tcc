// controllers/AtividadeController.js
const Atividade = require('../models/Atividade');
const db = require('../config/db');

class AtividadeController {

    static async listar(req, res) {
        try {
            const { id_usuario, id_nivel } = req.session.usuario;
            let atividades;
            
            if (id_nivel === 1) {
                // ALUNO: Vê apenas atividades das turmas nas quais está matriculado
                const [rows] = await db.execute(`
                    SELECT at.*, t.nome_turma, m.nome_materia, COALESCE(ea.entregue, 0) AS entregue
                    FROM atividade at
                    JOIN turma t ON at.id_turma = t.id_turma
                    JOIN matricula mt ON mt.id_turma = t.id_turma
                    LEFT JOIN materia m ON at.id_materia = m.id_materia
                    LEFT JOIN entrega_atividade ea ON at.id_atividade = ea.id_atividade AND ea.id_aluno = ?
                    WHERE mt.id_aluno = ?
                    ORDER BY at.prazo ASC
                `, [id_usuario, id_usuario]);
                atividades = rows;
            } else if (id_nivel === 2) {
                // PROFESSOR: Vê apenas as atividades das turmas em que ELE é o professor designado
                const [rows] = await db.execute(`
                    SELECT at.*, t.nome_turma, m.nome_materia
                    FROM atividade at
                    JOIN turma t ON at.id_turma = t.id_turma
                    LEFT JOIN materia m ON at.id_materia = m.id_materia
                    WHERE t.id_professor = ?
                    ORDER BY at.prazo ASC
                `, [id_usuario]);
                atividades = rows;
            } else {
                // GESTÃO / ADMIN: Vê tudo do sistema
                const [rows] = await db.execute(`
                    SELECT at.*, t.nome_turma, m.nome_materia
                    FROM atividade at
                    JOIN turma t ON at.id_turma = t.id_turma
                    LEFT JOIN materia m ON at.id_materia = m.id_materia
                    ORDER BY at.prazo ASC
                `);
                atividades = rows;
            }
            res.json(atividades);
        } catch (e) { 
            res.status(500).json({ erro: 'Erro ao listar atividades.' }); 
        }
    }

    static async buscarUm(req, res) {
        const { id_usuario, id_nivel } = req.session.usuario;
        try {
            const a = await Atividade.buscarPorId(req.params.id);
            if (!a) return res.status(404).json({ erro: 'Atividade não encontrada.' });
            if (id_nivel !== 3) {
                const [acesso] = await db.execute(
                    `SELECT t.id_turma FROM turma t
                     LEFT JOIN matricula m ON m.id_turma = t.id_turma AND m.id_aluno = ?
                     WHERE t.id_turma = ? AND (t.id_professor = ? OR m.id_aluno IS NOT NULL)`,
                    [id_usuario, a.id_turma, id_usuario]
                );
                if (acesso.length === 0) return res.status(403).json({ erro: 'Você não tem acesso a esta atividade.' });
            }
            res.json(a);
        } catch (e) { res.status(500).json({ erro: 'Erro ao buscar atividade.' }); }
    }

    // Seu método original intacto e preservado
    static async criar(req, res) {
        const { titulo, descricao, id_materia, id_turma, prazo } = req.body;
        const { id_usuario, id_nivel } = req.session.usuario;
        if (!titulo || !id_materia || !id_turma || !prazo) return res.status(400).json({ erro: 'Preencha todos os campos obrigatórios.' });
        try {
            if (id_nivel === 2) {
                const [turma] = await db.execute('SELECT id_turma FROM turma WHERE id_turma = ? AND id_professor = ?', [id_turma, id_usuario]);
                if (turma.length === 0) return res.status(403).json({ erro: 'Acesso negado. Você não gerencia esta turma.' });
            }
            const id = await Atividade.criar(titulo, descricao, id_materia, id_turma, prazo);
            res.status(201).json({ success: true, mensagem: 'Atividade criada!', id });
        } catch (e) { res.status(500).json({ erro: 'Erro ao criar atividade.' }); }
    }

    static async editar(req, res) {
        const { titulo, descricao, id_materia, id_turma, prazo } = req.body;
        const { id_usuario, id_nivel } = req.session.usuario;
        if (!titulo || !id_materia || !id_turma || !prazo) return res.status(400).json({ erro: 'Preencha todos os campos obrigatórios.' });
        try {
            if (id_nivel === 2) {
                const [atividade] = await db.execute(
                    `SELECT at.id_atividade FROM atividade at
                     JOIN turma t ON t.id_turma = at.id_turma
                     WHERE at.id_atividade = ? AND t.id_professor = ? AND ? = at.id_turma`,
                    [req.params.id, id_usuario, id_turma]
                );
                if (atividade.length === 0) return res.status(403).json({ erro: 'Acesso negado. Você não gerencia esta atividade.' });
            }
            await Atividade.editar(req.params.id, titulo, descricao, id_materia, id_turma, prazo);
            res.json({ mensagem: 'Atividade atualizada!' });
        } catch (e) { res.status(500).json({ erro: 'Erro ao editar atividade.' }); }
    }

    static async deletar(req, res) {
        const { id_usuario, id_nivel } = req.session.usuario;
        try {
            if (id_nivel === 2) {
                const [atividade] = await db.execute(
                    `SELECT at.id_atividade FROM atividade at
                     JOIN turma t ON t.id_turma = at.id_turma
                     WHERE at.id_atividade = ? AND t.id_professor = ?`,
                    [req.params.id, id_usuario]
                );
                if (atividade.length === 0) return res.status(403).json({ erro: 'Acesso negado. Você não gerencia esta atividade.' });
            }
            await Atividade.deletar(req.params.id);
            res.json({ mensagem: 'Atividade removida.' });
        } catch (e) { res.status(500).json({ erro: 'Erro ao remover atividade.' }); }
    }

    static async proximasPorAluno(req, res) {
        try {
            const atividades = await Atividade.proximasPorAluno(req.session.usuario.id_usuario);
            res.json(atividades);
        } catch (e) { res.status(500).json({ erro: 'Erro ao buscar atividades.' }); }
    }

    // Corrigido e adaptado para a rota: POST /api/atividades/:id/entregar
    static async confirmarEntrega(req, res) {
        const id_atividade = req.params.id; // Captura o ID vindo da URL da rota
        const { id_usuario: id_aluno, id_nivel } = req.session.usuario;
        if (id_nivel !== 1) return res.status(403).json({ erro: 'Apenas alunos podem confirmar entregas.' });

        try {
            const [atividade] = await db.execute(
                `SELECT at.id_atividade FROM atividade at
                 JOIN matricula m ON m.id_turma = at.id_turma AND m.id_aluno = ?
                 WHERE at.id_atividade = ? AND at.prazo >= NOW()`,
                [id_aluno, id_atividade]
            );
            if (atividade.length === 0) return res.status(403).json({ erro: 'Atividade indisponível para este aluno ou prazo encerrado.' });
            // Insere o registro de entrega como feito (1) ou atualiza se já existir
            await db.execute(`
                INSERT INTO entrega_atividade (id_atividade, id_aluno, entregue, arquivo_url, entregue_em) 
                VALUES (?, ?, 1, 'Confirmado via Portal', NOW())
                ON DUPLICATE KEY UPDATE entregue = 1, entregue_em = NOW()
            `, [id_atividade, id_aluno]);

            res.json({ success: true, mensagem: 'Status da entrega salvo!' });
        } catch (e) { 
            console.error(e);
            res.status(500).json({ erro: 'Erro ao processar confirmação de entrega.' }); 
        }
    }

    static async listarEntregas(req, res) {
        const { id_usuario, id_nivel } = req.session.usuario;
        if (id_nivel === 1) return res.status(403).json({ erro: 'Apenas professores e Gestão podem consultar entregas.' });
        try {
            const id_atividade = req.params.id;
            const [rows] = await db.execute(`
                SELECT 
                    u.nome AS nome_aluno,
                    u.email AS email_aluno,
                    COALESCE(ea.entregue, 0) AS entregue,
                    ea.arquivo_url,
                    ea.entregue_em
                FROM atividade at
                INNER JOIN matricula m ON m.id_turma = at.id_turma
                INNER JOIN usuario u ON m.id_aluno = u.id_usuario
                LEFT JOIN entrega_atividade ea ON ea.id_atividade = at.id_atividade AND ea.id_aluno = u.id_usuario
                WHERE at.id_atividade = ? AND (t.id_professor = ? OR ? = 3)
                ORDER BY u.nome ASC
            `, [id_atividade, id_usuario, id_nivel]);
            res.json(rows);
        } catch (e) {
            res.status(500).json({ erro: 'Erro ao processar relatório de entregas.' });
        }
    }
}

module.exports = AtividadeController;