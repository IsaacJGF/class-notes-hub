# AEP-01 — Cabeçalho e identidade visual
Base: fc1da2c5beb4ef94a5e1a3633ec4cbcf0bbedd6c. Protótipo Soft Blue Minimal aprovado pelo usuário.

- Nome do aluno como h1, 26pt, peso 600, #354F78, Inter com fallback local.
- Metadados em 11pt, #526782: Turma · trimestre · AEP. Quebra natural para nomes e turmas longos.
- Remover títulos redundantes e compactar o cabeçalho, linha 1px #D4E1F0.
- Escapar os dados dinâmicos. Manter título HTML/nome de arquivo e mecanismo de exportação.
- Não mudar resumo (incluindo aproveitamento e P.E.), cards, margens A4 existentes, cálculos, dados ou demais componentes. AEP-02 a AEP-05 continuam independentes.

Auditoria: 7 testes unitários novos; 6 casos fictícios comparados com a base em HTML; 12 renders PNG e 12 PDFs previstos no Chromium. A comparação exige identidade de todo conteúdo após o cabeçalho e CSS fora do cabeçalho. PDF de CI não valida diálogo nativo de salvamento Electron; isso fica para AEP-04/05. Lint preexistente registrado separadamente. Sem novos requisitos de dependência no aplicativo; Playwright instalado em runner isolado. Sem merge antes da aprovação.
