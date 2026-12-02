# AEP-04 — Exportação e paginação
Base: 9b45fc954f5ee85bce64fb2f48d035981f0aac14. AEP-03 integrado.
- A4 retrato, margem CSS de 12 mm; Electron usa preferCSSPageSize, displayHeaderFooter false, printBackground e margem de fallback equivalente em polegadas.
- Última atividade e rodapé em grupo indivisível na impressão, sem repetir rodapé. Relatório vazio mantém mensagem e rodapé juntos. Cabeçalhos de tabela repetidos, linhas sem quebra quando cabem na área útil, nenhum dado ocultado. Linhas maiores que uma página inteira não podem ser garantidas indivisíveis sem truncamento; preservar conteúdo. Ajustes de padding exclusivamente na impressão. Preto e branco mantém estados textuais explícitos; inspeção visual complementar.
- Preservar seleção de pasta, nome padrão, cancelamento, arquivo PDF, IPC existente. Navegador comum não permite forçar configuração do diálogo: instrução para desativar cabeçalhos/rodapés.
- 3 novos testes unitários, 27 cenários comparativos (19 anteriores + 8 contagens de fronteira), 54 PDFs Chromium previstos, verificação de A4, número de páginas, ordem, dados, rodapé e cabeçalhos. Cenário 15 atividades deve ocupar uma página.
- Job Windows separado inicia Electron com perfil temporário, usa IPC real e printToPDF, simula apenas escolha/cancelamento do diálogo, verifica 5 PDFs e ausência de janela extra. Não equivale a uso manual do diálogo nativo no PC do usuário. Dados fictícios e sem empacotar/publicar.
- Não altera regras acadêmicas, dependências do app ou dados. Sem merge automático. 
