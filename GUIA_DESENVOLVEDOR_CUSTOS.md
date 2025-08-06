# Guia do Desenvolvedor - Sistema de Custos

## 🎯 Visão Geral

Este guia fornece instruções detalhadas para desenvolvedores que precisam trabalhar com o sistema de custos do Sweet Cost Planner.

## 📁 Estrutura do Projeto

```
src/
├── components/costs/           # Componentes de custos
│   ├── CostCalculator.tsx     # Calculadora principal
│   ├── CostSummaryCards.tsx   # Cards de resumo
│   ├── CostAnalysisTable.tsx  # Tabela de análise
│   ├── ProfitabilityChart.tsx # Gráficos
│   ├── ExportReportDialog.tsx # Exportação
│   ├── ErrorStates.tsx        # Estados de erro
│   └── index.ts               # Exportações
├── hooks/                     # Hooks personalizados
│   ├── useRecipeCosts.ts      # Cálculos de custos
│   ├── useReportExport.ts     # Exportação
│   ├── useRetryQuery.ts       # Retry automático
│   └── usePerformance.ts      # Performance
├── services/                  # Serviços
│   └── reportExportService.ts # Geração de relatórios
└── pages/
    └── Custos.tsx             # Página principal
```

## 🔧 Como Usar os Componentes

### CostCalculator

Calculadora de custos com integração real ao Supabase.

```tsx
import { CostCalculator } from '@/components/costs';

function MyPage() {
  const handleCalculationComplete = (result) => {
    console.log('Cálculo concluído:', result);
    // result contém: totalCost, costPerServing, suggestedPrice, etc.
  };

  return (
    <CostCalculator 
      onCalculationComplete={handleCalculationComplete}
      className="sticky top-6"
    />
  );
}
```

**Props:**
- `onCalculationComplete?`: Callback chamado quando cálculo é concluído
- `className?`: Classes CSS adicionais

**Características:**
- Debounce automático nos inputs (300ms quantidade, 500ms margem)
- Memoização de cálculos pesados
- Estados de loading, erro e vazio
- Integração com `useRecipes` e `useRecipeCostCalculation`

### CostSummaryCards

Cards de resumo com estatísticas de custos.

```tsx
import { CostSummaryCards } from '@/components/costs';

function Dashboard() {
  return (
    <CostSummaryCards className="mb-6" />
  );
}
```

**Métricas exibidas:**
- Custo médio por porção
- Margem média de lucro
- Número de receitas analisadas

### CostAnalysisTable

Tabela detalhada com análise de custos por receita.

```tsx
import { CostAnalysisTable } from '@/components/costs';

function AnalysisPage() {
  const handleRecipeSelect = (recipe) => {
    console.log('Receita selecionada:', recipe);
    // Navegar para detalhes ou atualizar estado
  };

  return (
    <CostAnalysisTable 
      onRecipeSelect={handleRecipeSelect}
      className="mt-6"
    />
  );
}
```

**Funcionalidades:**
- Ordenação por qualquer coluna
- Virtualização para listas grandes
- Carregamento progressivo (20 itens por vez)
- Badges coloridos para margens

### ProfitabilityChart

Gráficos interativos de rentabilidade.

```tsx
import { ProfitabilityChart } from '@/components/costs';

function ChartsPage() {
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  return (
    <ProfitabilityChart 
      selectedRecipe={selectedRecipe}
      className="mt-6"
    />
  );
}
```

**Tipos de gráficos:**
- Custo vs Receita (barras)
- Distribuição por faixa (pizza)
- Tendência de margem (linha)

### ExportReportDialog

Diálogo para exportação de relatórios.

```tsx
import { ExportReportDialog } from '@/components/costs';

function ExportPage() {
  const [showDialog, setShowDialog] = useState(false);
  const { data: recipesData } = useRecipes({}, 1, 100);
  const recipes = recipesData?.data || [];

  return (
    <>
      <Button onClick={() => setShowDialog(true)}>
        Exportar Relatório
      </Button>
      
      <ExportReportDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        recipes={recipes}
      />
    </>
  );
}
```

## 🎣 Hooks Personalizados

### useRecipeCostCalculation

Calcula custos em tempo real baseado em ingredientes.

```tsx
import { useRecipeCostCalculation } from '@/hooks/useRecipeCosts';

function CostComponent() {
  const recipe = /* receita selecionada */;
  const quantity = 2; // lotes
  const profitMargin = 200; // 200%

  const costCalculation = useRecipeCostCalculation(
    recipe?.ingredients || [],
    recipe ? recipe.servings * quantity : 0,
    profitMargin
  );

  if (!costCalculation) return <div>Selecione uma receita</div>;

  return (
    <div>
      <p>Custo Total: {formatCurrency(costCalculation.totalCost)}</p>
      <p>Custo por Porção: {formatCurrency(costCalculation.costPerServing)}</p>
      <p>Preço Sugerido: {formatCurrency(costCalculation.suggestedPrice)}</p>
      <p>Lucro Total: {formatCurrency(costCalculation.totalProfit)}</p>
    </div>
  );
}
```

### useCostMonitoring

Monitora estatísticas gerais de custos.

```tsx
import { useCostMonitoring } from '@/hooks/useRecipeCosts';

function MonitoringComponent() {
  const { data: recipesData } = useRecipes({}, 1, 100);
  const recipes = recipesData?.data || [];
  
  const { data: monitoring, isLoading } = useCostMonitoring(recipes);

  if (isLoading) return <div>Carregando...</div>;

  return (
    <div>
      <p>Total de Receitas: {monitoring.totalRecipes}</p>
      <p>Custo Médio: {formatCurrency(monitoring.averageCost)}</p>
      <p>Score de Eficiência: {monitoring.costEfficiencyScore.toFixed(1)}</p>
    </div>
  );
}
```

### useReportExport

Gerencia exportação de relatórios.

```tsx
import { useReportExport } from '@/hooks/useReportExport';

function ExportComponent() {
  const { data: recipesData } = useRecipes({}, 1, 100);
  const recipes = recipesData?.data || [];
  
  const { 
    exportReport, 
    isExporting, 
    validateExportData,
    getExportPreview 
  } = useReportExport();

  const validation = validateExportData(recipes);
  const preview = validation.isValid ? getExportPreview(recipes) : null;

  const handleExport = () => {
    if (validation.isValid) {
      exportReport(recipes);
    }
  };

  return (
    <div>
      {preview && (
        <div>
          <p>Receitas: {preview.totalRecipes}</p>
          <p>Tamanho: {preview.estimatedFileSize}</p>
        </div>
      )}
      
      <Button 
        onClick={handleExport}
        disabled={!validation.isValid || isExporting}
      >
        {isExporting ? 'Exportando...' : 'Exportar'}
      </Button>
    </div>
  );
}
```

### useRetryQuery

Retry automático para queries com falha.

```tsx
import { useRetryQuery } from '@/hooks/useRetryQuery';

function RetryComponent() {
  const { data, error } = useRecipes({}, 1, 100);
  const { retry, canRetry, isRetrying } = useRetryQuery(['recipes']);

  if (error) {
    return (
      <div>
        <p>Erro: {error.message}</p>
        {canRetry && (
          <Button 
            onClick={() => retry(error)}
            disabled={isRetrying}
          >
            {isRetrying ? 'Tentando...' : 'Tentar Novamente'}
          </Button>
        )}
      </div>
    );
  }

  return <div>Dados carregados com sucesso!</div>;
}
```

## 🎨 Padrões de Código

### Estrutura de Componente

```tsx
import React, { useState, useCallback, useMemo } from 'react';
import { usePerformanceMonitor } from '@/hooks/usePerformance';

interface MyComponentProps {
  data: SomeType[];
  onAction?: (item: SomeType) => void;
  className?: string;
}

export const MyComponent: React.FC<MyComponentProps> = React.memo(({
  data,
  onAction,
  className
}) => {
  // Performance monitoring
  const { logPerformance } = usePerformanceMonitor('MyComponent');

  // Local state
  const [localState, setLocalState] = useState(initialValue);

  // Memoized calculations
  const processedData = useMemo(() => {
    logPerformance('Data Processing');
    return data.map(item => ({
      ...item,
      computed: expensiveCalculation(item)
    }));
  }, [data, logPerformance]);

  // Memoized handlers
  const handleAction = useCallback((item: SomeType) => {
    onAction?.(item);
    logPerformance('Action Handler');
  }, [onAction, logPerformance]);

  // Render
  return (
    <div className={className}>
      {processedData.map(item => (
        <ItemComponent 
          key={item.id}
          item={item}
          onAction={handleAction}
        />
      ))}
    </div>
  );
});
```

### Hook Personalizado

```tsx
import { useState, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

export const useMyCustomHook = (params: Params) => {
  const [localState, setLocalState] = useState(initialValue);

  // Query with proper key and options
  const { data, isLoading, error } = useQuery({
    queryKey: ['my-data', params],
    queryFn: () => fetchData(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000,   // 10 minutes
  });

  // Memoized calculations
  const processedData = useMemo(() => {
    if (!data) return null;
    return processData(data);
  }, [data]);

  // Memoized handlers
  const updateData = useCallback((newData: DataType) => {
    setLocalState(newData);
  }, []);

  return {
    data: processedData,
    isLoading,
    error,
    updateData,
    localState
  };
};
```

## 🛡️ Tratamento de Erros

### Usando ErrorStates

```tsx
import { ErrorState, InlineError } from '@/components/costs';

function MyComponent() {
  const { data, isLoading, error } = useMyQuery();

  // Para erros que ocupam o componente inteiro
  if (error && !data) {
    return (
      <ErrorState
        title="Erro ao Carregar Dados"
        message={error.message}
        type="network"
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div>
      {/* Para erros inline */}
      {error && (
        <InlineError 
          error={error}
          onRetry={() => refetch()}
          className="mb-4"
        />
      )}
      
      {/* Conteúdo normal */}
      {data && <DataDisplay data={data} />}
    </div>
  );
}
```

### Estados Consistentes

```tsx
function MyComponent() {
  const { data, isLoading, error } = useMyQuery();

  // Loading state
  if (isLoading) {
    return <LoadingSkeleton />;
  }

  // Error state
  if (error) {
    return <ErrorState error={error} onRetry={refetch} />;
  }

  // Empty state
  if (!data || data.length === 0) {
    return <EmptyState message="Nenhum dado encontrado" />;
  }

  // Success state
  return <SuccessComponent data={data} />;
}
```

## ⚡ Otimizações de Performance

### Debouncing

```tsx
import { useDebounce } from '@/hooks/usePerformance';

function SearchComponent() {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // Query só executa quando o valor debounced muda
  const { data } = useQuery({
    queryKey: ['search', debouncedSearchTerm],
    queryFn: () => searchData(debouncedSearchTerm),
    enabled: debouncedSearchTerm.length > 2
  });

  return (
    <input
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
      placeholder="Buscar..."
    />
  );
}
```

### Memoização

```tsx
import { useMemoizedCalculation } from '@/hooks/usePerformance';

function ExpensiveComponent({ data }) {
  // Memoiza cálculos pesados
  const expensiveResult = useMemoizedCalculation(() => {
    return data.reduce((acc, item) => {
      return acc + complexCalculation(item);
    }, 0);
  }, [data]);

  return <div>Resultado: {expensiveResult}</div>;
}
```

### Lista Otimizada

```tsx
import { useOptimizedList } from '@/hooks/usePerformance';

function LargeList({ items }) {
  const {
    visibleItems,
    loadMore,
    hasMore,
    totalCount
  } = useOptimizedList(
    items,
    (item) => item.id,
    20 // Itens por página
  );

  return (
    <div>
      {visibleItems.map(({ item, key }) => (
        <ItemComponent key={key} item={item} />
      ))}
      
      {hasMore && (
        <Button onClick={loadMore}>
          Carregar mais ({totalCount - visibleItems.length} restantes)
        </Button>
      )}
    </div>
  );
}
```

## 🧪 Testes

### Teste de Componente

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CostCalculator } from '@/components/costs';

const createTestQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
};

describe('CostCalculator', () => {
  it('deve calcular custos corretamente', async () => {
    const queryClient = createTestQueryClient();
    const onCalculationComplete = jest.fn();

    render(
      <QueryClientProvider client={queryClient}>
        <CostCalculator onCalculationComplete={onCalculationComplete} />
      </QueryClientProvider>
    );

    // Selecionar receita
    const select = screen.getByRole('combobox');
    fireEvent.click(select);
    
    const option = await screen.findByText('Cupcake de Chocolate');
    fireEvent.click(option);

    // Verificar se callback foi chamado
    expect(onCalculationComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        totalCost: expect.any(Number),
        costPerServing: expect.any(Number),
        suggestedPrice: expect.any(Number)
      })
    );
  });
});
```

### Teste de Hook

```tsx
import { renderHook } from '@testing-library/react';
import { useRecipeCostCalculation } from '@/hooks/useRecipeCosts';

describe('useRecipeCostCalculation', () => {
  it('deve calcular custos corretamente', () => {
    const ingredients = [
      { ingredient_id: '1', quantity: 200, unit: 'g', cost: 1.20 }
    ];
    const servings = 12;
    const profitMargin = 200;

    const { result } = renderHook(() =>
      useRecipeCostCalculation(ingredients, servings, profitMargin)
    );

    expect(result.current.totalCost).toBe(1.20);
    expect(result.current.costPerServing).toBe(0.10);
    expect(result.current.suggestedPrice).toBe(0.30);
  });
});
```

## 🚀 Deploy e Produção

### Variáveis de Ambiente

```env
# Supabase
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key

# Performance
VITE_ENABLE_PERFORMANCE_MONITORING=true
VITE_MAX_RECIPES_PER_PAGE=20
```

### Build Otimizado

```bash
# Build para produção
npm run build

# Análise do bundle
npm run build:analyze

# Preview local
npm run preview
```

### Monitoramento

```tsx
// Em produção, monitore performance
if (process.env.NODE_ENV === 'production') {
  // Configurar monitoring
  setupPerformanceMonitoring();
}
```

## 📚 Recursos Adicionais

### Links Úteis
- [Documentação do Supabase](https://supabase.com/docs)
- [React Query Docs](https://tanstack.com/query/latest)
- [Recharts Documentation](https://recharts.org/)
- [Tailwind CSS](https://tailwindcss.com/)

### Troubleshooting

**Problema**: Cálculos não atualizando
**Solução**: Verificar se os hooks estão recebendo as dependências corretas

**Problema**: Performance lenta com muitas receitas
**Solução**: Usar `useOptimizedList` para virtualização

**Problema**: Erros de rede frequentes
**Solução**: Implementar `useRetryQuery` com backoff apropriado

---

**Desenvolvido por**: Kiro AI Assistant  
**Última atualização**: Janeiro 2025