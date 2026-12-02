# AEP-03 — Tabela de atividades
Base: 47d0eaa4da78c5b880bc813b1ebb00f95005d0e4; AEP-02 aprovado e integrado.
- Substituir cards por tabela semântica de seis colunas: Atividade (índice e nome), Data, Prazo, Entrega, Situação, Pontuação obtida / máxima.
- Preservar ordem, datas completas, ausência de prazo, entrega pendente, estados e observação de ajuste pelo professor. Não inferir ou recalcular dados.
- Soft Blue: cabeçalho #E7EFFA, texto #263D59, divisórias #D4E1F0, linhas alternadas #F8FAFD, estados #166534 / #92400E / #9C303E com texto explícito. Fonte 9,5pt; quebra de palavras longas. Preview estreito com rolagem horizontal confinada à tabela e foco visível. Em impressão, remover overflow e repetir cabeçalho; auditoria de paginação definitiva no AEP-04.
- Preservar cabeçalho, resumo, margens A4, rodapé, nome de arquivo, mecanismo de exportação, dados e interface do app. Não alterar dependências.
- Atualizar seletores de testes anteriores para nova tabela, preservar assert de contagem, estados e datas. Acrescentar 6 testes unitários.
- 19 cenários fictícios: 11 anteriores + 1/15/30/50 atividades, nomes longos com/sem espaços, ajuste de prazo e caracteres especiais. Comparar todos os campos de cada card e linha, inclusive nota de ajuste; HTML e CSS fora da seção de atividades devem ser idênticos. 38 PDFs, 38 capturas completas e 19 capturas estreitas previstas. Validar redução de altura nos casos 6/15/30/50 e acesso à última coluna em 320px. PDFs Chromium não validam diálogo nativo Electron nem substituem inspeção de paginação. Sem merge automático.
