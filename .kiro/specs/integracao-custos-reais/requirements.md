# Documento de Requisitos

## Introdução

A página de Custos do Sweet Cost Planner atualmente exibe dados mockados (hardcoded) em vez de utilizar dados reais do Supabase. Esta funcionalidade precisa ser integrada com os hooks e serviços já existentes para fornecer cálculos de custos precisos e em tempo real baseados nas receitas e ingredientes reais armazenados no banco de dados.

## Requisitos

### Requisito 1

**História do Usuário:** Como um confeiteiro, eu quero ver análises de custos baseadas nas minhas receitas reais, para que eu possa tomar decisões informadas sobre preços e rentabilidade.

#### Critérios de Aceitação

1. QUANDO o usuário acessar a página de Custos ENTÃO o sistema DEVE exibir dados reais das receitas do usuário autenticado
2. QUANDO não houver receitas cadastradas ENTÃO o sistema DEVE exibir uma mensagem informativa apropriada
3. QUANDO houver erro na busca de dados ENTÃO o sistema DEVE exibir uma mensagem de erro clara

### Requisito 2

**História do Usuário:** Como um confeiteiro, eu quero usar a calculadora de custos com minhas receitas reais, para que eu possa calcular custos e margens de lucro precisos.

#### Critérios de Aceitação

1. QUANDO o usuário selecionar uma receita na calculadora ENTÃO o sistema DEVE carregar os dados reais da receita selecionada
2. QUANDO o usuário alterar a quantidade ou margem ENTÃO o sistema DEVE recalcular automaticamente os custos
3. QUANDO o cálculo for concluído ENTÃO o sistema DEVE exibir custo total, custo por unidade, preço sugerido e lucro total

### Requisito 3

**História do Usuário:** Como um confeiteiro, eu quero ver estatísticas reais de custos das minhas receitas, para que eu possa identificar oportunidades de otimização.

#### Critérios de Aceitação

1. QUANDO a página carregar ENTÃO o sistema DEVE calcular e exibir o custo médio real das receitas
2. QUANDO houver receitas suficientes ENTÃO o sistema DEVE calcular e exibir a margem média real
3. QUANDO houver dados disponíveis ENTÃO o sistema DEVE exibir o número correto de receitas analisadas

### Requisito 4

**História do Usuário:** Como um confeiteiro, eu quero ver uma tabela de análise de custos com minhas receitas reais, para que eu possa comparar a rentabilidade entre diferentes produtos.

#### Critérios de Aceitação

1. QUANDO a página carregar ENTÃO o sistema DEVE exibir uma tabela com todas as receitas ativas do usuário
2. QUANDO uma receita for exibida na tabela ENTÃO o sistema DEVE mostrar custo total, unidades, custo por unidade, preço sugerido e margem
3. QUANDO não houver receitas ENTÃO o sistema DEVE exibir uma mensagem de estado vazio apropriada

### Requisito 5

**História do Usuário:** Como um confeiteiro, eu quero ver análises de rentabilidade baseadas em dados reais, para que eu possa entender melhor o desempenho financeiro dos meus produtos.

#### Critérios de Aceitação

1. QUANDO houver dados suficientes ENTÃO o sistema DEVE exibir gráficos ou visualizações de rentabilidade
2. QUANDO os dados forem atualizados ENTÃO as análises DEVEM refletir as mudanças em tempo real
3. QUANDO não houver dados suficientes ENTÃO o sistema DEVE exibir uma mensagem explicativa

### Requisito 6

**História do Usuário:** Como um confeiteiro, eu quero exportar relatórios de custos baseados em dados reais, para que eu possa usar essas informações em outras ferramentas ou para documentação.

#### Critérios de Aceitação

1. QUANDO o usuário clicar em "Exportar Relatório" ENTÃO o sistema DEVE gerar um relatório com dados reais
2. QUANDO o relatório for gerado ENTÃO o sistema DEVE incluir todas as análises de custos disponíveis
3. QUANDO não houver dados para exportar ENTÃO o sistema DEVE informar o usuário apropriadamente