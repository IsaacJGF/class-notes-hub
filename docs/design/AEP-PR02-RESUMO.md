# AEP-02 — Resumo de desempenho
Base: ea61666367f2c57a5f8872f4255f96da654990f6 (AEP-01 integrado). Proposta Soft Blue Minimal aprovada.
- Faixa única, quatro métricas: No prazo, Com atraso, Pendentes, Nota das atividades.
- Remover do HTML o aproveitamento percentual e a pontuação extra (inclusive quando registrada). Preservar campos de entrada, chamadas, cálculos, dados e interface do aplicativo.
- Nota fornecida pelo sistema, sem recomputar parcelas arredondadas. Manter duas casas decimais e unidade pts.
- Fundo #F2F6FB, contorno #D4E1F0, estados #166534, #92400E, #9C303E, nota #354F78, rótulos #526782. Quatro colunas em A4; duas colunas no preview estreito. Sem sombras.
- Cabeçalho, atividades, datas, margens, rodapé, nome do arquivo e mecanismo de exportação permanecem inalterados. Tabela e paginação serão tratadas separadamente.
- Atualizar apenas asserções do resumo dos testes AEP-01; manter verificações de cabeçalho, dados, escaping, estados e nomes de arquivo.
- Acrescentar 5 testes unitários: quatro indicadores, ocultação independente de extra/percentual, nota calculada fornecida, limites de nota e estado vazio.
- Auditoria de 11 cenários fictícios, HTML antes/depois idêntico fora da faixa de resumo e seus estilos, 22 PDFs, 22 capturas completas e 11 capturas da faixa em 320px. Medir altura e verificar ausência de overflow na faixa. Evidências Chromium não substituem teste nativo Electron. Sem merge automático.
