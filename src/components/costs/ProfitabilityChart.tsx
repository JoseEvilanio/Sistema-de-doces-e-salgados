import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { TrendingUp, AlertCircle, DollarSign, Percent } from 'lucide-react';
import { useRecipes } from '@/hooks/useRecipes';
import { Recipe } from '@/types/recipe';
import { formatCurrency, calculateSuggestedPrice } from '@/utils/costUtils';

interface ProfitabilityChartProps {
  selectedRecipe?: Recipe | null;
  className?: string;
}

// Cores para os gráficos
const COLORS = ['#8B4513', '#D2691E', '#CD853F', '#DEB887', '#F4A460', '#DAA520', '#B8860B', '#A0522D'];

export const ProfitabilityChart: React.FC<ProfitabilityChartProps> = ({
  selectedRecipe,
  className
}) => {
  // Buscar receitas do usuário
  const { data: recipesData, isLoading, error } = useRecipes({}, 1, 100);
  const recipes = recipesData?.data || [];
  const activeRecipes = recipes.filter(recipe => recipe.is_active !== false);

  // Processar dados para os gráficos
  const chartData = useMemo(() => {
    if (activeRecipes.length === 0) return null;

    // Dados para gráfico de barras (custo vs receita)
    const costVsRevenueData = activeRecipes.map(recipe => {
      const costPerServing = recipe.cost_per_serving || 0;
      const suggestedPrice = calculateSuggestedPrice(costPerServing, 200);
      const profit = suggestedPrice - costPerServing;
      
      return {
        name: recipe.name.length > 15 ? recipe.name.substring(0, 15) + '...' : recipe.name,
        fullName: recipe.name,
        custo: costPerServing,
        receita: suggestedPrice,
        lucro: profit,
        margem: costPerServing > 0 ? ((profit / costPerServing) * 100) : 0
      };
    });

    // Dados para gráfico de pizza (distribuição de custos)
    const costDistribution = activeRecipes.reduce((acc, recipe) => {
      const cost = recipe.cost_per_serving || 0;
      let range = '';
      
      if (cost < 1) range = 'Muito Baixo (< R$1)';
      else if (cost < 3) range = 'Baixo (R$1-3)';
      else if (cost < 5) range = 'Médio (R$3-5)';
      else if (cost < 10) range = 'Alto (R$5-10)';
      else range = 'Muito Alto (> R$10)';

      acc[range] = (acc[range] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const pieData = Object.entries(costDistribution).map(([range, count]) => ({
      name: range,
      value: count,
      percentage: ((count / activeRecipes.length) * 100).toFixed(1)
    }));

    // Dados para gráfico de linha (tendência de margem)
    const marginTrendData = activeRecipes
      .sort((a, b) => (a.cost_per_serving || 0) - (b.cost_per_serving || 0))
      .map((recipe, index) => {
        const costPerServing = recipe.cost_per_serving || 0;
        const suggestedPrice = calculateSuggestedPrice(costPerServing, 200);
        const margin = costPerServing > 0 ? ((suggestedPrice - costPerServing) / costPerServing) * 100 : 0;
        
        return {
          index: index + 1,
          name: recipe.name.length > 10 ? recipe.name.substring(0, 10) + '...' : recipe.name,
          margem: margin,
          custo: costPerServing
        };
      });

    return {
      costVsRevenue: costVsRevenueData,
      costDistribution: pieData,
      marginTrend: marginTrendData
    };
  }, [activeRecipes]);

  // Tooltip customizado
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border rounded-lg shadow-lg">
          <p className="font-medium">{payload[0]?.payload?.fullName || label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }}>
              {entry.dataKey === 'custo' && `Custo: ${formatCurrency(entry.value)}`}
              {entry.dataKey === 'receita' && `Receita: ${formatCurrency(entry.value)}`}
              {entry.dataKey === 'lucro' && `Lucro: ${formatCurrency(entry.value)}`}
              {entry.dataKey === 'margem' && `Margem: ${entry.value.toFixed(1)}%`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Estados de erro e loading
  if (error) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-brown-warm flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Análise de Rentabilidade
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Erro ao carregar dados para análise. Tente novamente.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className={`${className} bg-gradient-card shadow-card`}>
        <CardHeader>
          <CardTitle className="text-brown-warm flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Análise de Rentabilidade
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!chartData || activeRecipes.length === 0) {
    return (
      <Card className={`${className} bg-gradient-card shadow-card`}>
        <CardHeader>
          <CardTitle className="text-brown-warm flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Análise de Rentabilidade
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Não há dados suficientes para gerar gráficos. Crie receitas com custos definidos primeiro.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`${className} bg-gradient-card shadow-card`}>
      <CardHeader>
        <CardTitle className="text-brown-warm flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Análise de Rentabilidade
        </CardTitle>
        {selectedRecipe && (
          <Badge variant="outline" className="w-fit">
            Foco: {selectedRecipe.name}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="cost-revenue" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="cost-revenue" className="flex items-center gap-1">
              <DollarSign className="h-3 w-3" />
              Custo vs Receita
            </TabsTrigger>
            <TabsTrigger value="distribution" className="flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              Distribuição
            </TabsTrigger>
            <TabsTrigger value="margin-trend" className="flex items-center gap-1">
              <Percent className="h-3 w-3" />
              Tendência
            </TabsTrigger>
          </TabsList>

          {/* Gráfico de Custo vs Receita */}
          <TabsContent value="cost-revenue" className="mt-4">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData.costVsRevenue} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
                    tick={{ fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => `R$ ${value.toFixed(2)}`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="custo" fill="#ef4444" name="Custo" />
                  <Bar dataKey="receita" fill="#22c55e" name="Receita Sugerida" />
                  <Bar dataKey="lucro" fill="#3b82f6" name="Lucro" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 text-sm text-muted-foreground">
              <p>Compare custos, receitas sugeridas e lucros potenciais por receita.</p>
            </div>
          </TabsContent>

          {/* Gráfico de Distribuição de Custos */}
          <TabsContent value="distribution" className="mt-4">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData.costDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percentage }) => `${name}: ${percentage}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {chartData.costDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 text-sm text-muted-foreground">
              <p>Distribuição das receitas por faixa de custo por porção.</p>
            </div>
          </TabsContent>

          {/* Gráfico de Tendência de Margem */}
          <TabsContent value="margin-trend" className="mt-4">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData.marginTrend} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
                    tick={{ fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => `${value.toFixed(0)}%`}
                  />
                  <Tooltip 
                    formatter={(value: any, name: string) => [
                      name === 'margem' ? `${value.toFixed(1)}%` : formatCurrency(value),
                      name === 'margem' ? 'Margem' : 'Custo'
                    ]}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="margem" 
                    stroke="#8B4513" 
                    strokeWidth={2}
                    dot={{ fill: '#8B4513', strokeWidth: 2, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 text-sm text-muted-foreground">
              <p>Tendência de margem de lucro ordenada por custo crescente.</p>
            </div>
          </TabsContent>
        </Tabs>

        {/* Resumo estatístico */}
        <div className="mt-6 pt-4 border-t">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Maior Margem</p>
              <p className="font-semibold text-green-600">
                {Math.max(...chartData.costVsRevenue.map(d => d.margem)).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Menor Margem</p>
              <p className="font-semibold text-red-600">
                {Math.min(...chartData.costVsRevenue.map(d => d.margem)).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Lucro Total</p>
              <p className="font-semibold text-blue-600">
                {formatCurrency(chartData.costVsRevenue.reduce((sum, d) => sum + d.lucro, 0))}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Receitas Analisadas</p>
              <p className="font-semibold">
                {activeRecipes.length}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};