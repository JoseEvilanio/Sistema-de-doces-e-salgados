# Documento de Design

## Visão Geral

Este design detalha a integração da página de Custos com dados reais do Supabase, substituindo os dados mockados por cálculos dinâmicos baseados nas receitas e ingredientes reais do usuário. A solução aproveitará os hooks e serviços já existentes (`useRecipeCosts.ts` e `CostCalculationService.ts`) para fornecer análises precisas e em tempo real.

## Arquitetura

### Componentes Principais

1. **Página Custos.tsx** - Componente principal que será refatorado
2. **CostCalculator** - Novo componente para a calculadora de custos
3. **CostAnalysisTable** - Novo componente para a tabela de análise
4. **CostSummaryCards** - Novo componente para os cards de resumo
5. **ProfitabilityChart** - Componente para visualização de rentabilidade

### Hooks Utilizados

- `useRecipes()` - Para buscar receitas do usuário
- `useRecipeCostCalculation()` - Para cálculos em tempo real
- `useCostMonitoring()` - Para monitoramento geral de custos
- `useRecipeCostAnalysis()` - Para análise detalhada por receita

### Fluxo de Dados

```mermaid
graph TD
    A[Página Custos] --> B[useRecipes Hook]
    B --> C[Dados das Receitas]
    C --> D[useCostMonitoring]
    C --> E[useRecipeCostCalculation]
    D --> F[Estatísticas Gerais]
    E --> G[Cálculos Específicos]
    F --> H[CostSummaryCards]
    G --> I[CostCalculator]
    C --> J[CostAnalysisTable]
```

## Componentes e Interfaces

### 1. CostCalculator Component

**Props:**
```typescript
interface CostCalculatorProps {
  recipes: Recipe[];
  onCalculationComplete?: (result: CostCalculationResult) => void;
}
```

**Estado:**
- `selectedRecipe: Recipe | null`
- `quantity: number`
- `profitMargin: number`
- `calculationResult: CostCalculationResult | null`

### 2. CostAnalysisTable Component

**Props:**
```typescript
interface CostAnalysisTableProps {
  recipes: Recipe[];
  isLoading?: boolean;
  onRecipeSelect?: (recipe: Recipe) => void;
}
```

### 3. CostSummaryCards Component

**Props:**
```typescript
interface CostSummaryCardsProps {
  costMonitoring: CostMonitoringData;
  isLoading?: boolean;
}
```

### 4. ProfitabilityChart Component

**Props:**
```typescript
interface ProfitabilityChartProps {
  recipes: Recipe[];
  chartType: 'cost-distribution' | 'profit-margin' | 'trend';
}
```

## Modelos de Dados

### CostCalculationResult

```typescript
interface CostCalculationResult {
  totalCost: number;
  costPerServing: number;
  suggestedPrice: number;
  totalProfit: number;
  profitMargin: number;
  breakdown: CostBreakdown[];
}
```

### CostMonitoringData

```typescript
interface CostMonitoringData {
  totalRecipes: number;
  averageCost: number;
  averageMargin: number;
  costDistribution: Record<string, number>;
  highCostRecipes: Recipe[];
  lowCostRecipes: Recipe[];
  recommendations: string[];
}
```

## Tratamento de Erros

### Estados de Erro

1. **Erro de Autenticação** - Usuário não autenticado
2. **Erro de Rede** - Falha na comunicação com Supabase
3. **Dados Insuficientes** - Receitas sem ingredientes ou custos
4. **Erro de Cálculo** - Falha nos cálculos matemáticos

### Estratégias de Recuperação

- **Retry automático** para erros de rede temporários
- **Fallback para dados em cache** quando disponível
- **Mensagens informativas** para orientar o usuário
- **Estados de loading** durante operações assíncronas

## Estratégia de Testes

### Testes Unitários

1. **Hooks de custos** - Verificar cálculos corretos
2. **Componentes isolados** - Renderização e interações
3. **Serviços de cálculo** - Validar fórmulas matemáticas
4. **Tratamento de erros** - Cenários de falha

### Testes de Integração

1. **Fluxo completo** - Da busca de dados até exibição
2. **Interação entre componentes** - Comunicação correta
3. **Estados de loading/erro** - Comportamento adequado
4. **Responsividade** - Funcionamento em diferentes telas

### Casos de Teste Específicos

1. **Usuário sem receitas** - Exibir estado vazio
2. **Receitas sem ingredientes** - Tratar dados incompletos
3. **Cálculos com valores zero** - Evitar divisão por zero
4. **Grandes volumes de dados** - Performance adequada

## Considerações de Performance

### Otimizações

1. **Memoização** - Usar `useMemo` para cálculos pesados
2. **Debounce** - Para inputs da calculadora
3. **Lazy loading** - Carregar componentes sob demanda
4. **Cache inteligente** - Reutilizar cálculos similares

### Métricas de Performance

- Tempo de carregamento inicial < 2s
- Tempo de resposta da calculadora < 500ms
- Uso de memória otimizado para 100+ receitas
- Renderização suave em dispositivos móveis

## Acessibilidade

### Requisitos WCAG 2.1

1. **Contraste adequado** - Textos legíveis
2. **Navegação por teclado** - Todos os controles acessíveis
3. **Screen readers** - Labels e descrições apropriadas
4. **Foco visível** - Indicação clara do elemento ativo

### Implementações Específicas

- `aria-labels` para botões e inputs
- `role` apropriado para tabelas e gráficos
- Mensagens de status para screen readers
- Suporte completo à navegação por teclado

## Segurança

### Validações

1. **Input sanitization** - Prevenir XSS
2. **Validação de tipos** - TypeScript + runtime checks
3. **Limites de dados** - Evitar overflow em cálculos
4. **Autorização** - Verificar acesso aos dados

### Proteções

- Validação de receitas pertencentes ao usuário
- Sanitização de dados de entrada
- Rate limiting para cálculos intensivos
- Logs de auditoria para operações críticas