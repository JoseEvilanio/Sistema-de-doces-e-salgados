// Service for exporting cost analysis reports
import { Recipe } from '@/types/recipe';
import { formatCurrency, calculateSuggestedPrice } from '@/utils/costUtils';

export interface CostReportData {
  recipes: Recipe[];
  summary: {
    totalRecipes: number;
    averageCost: number;
    averageMargin: number;
    totalCost: number;
    totalPotentialRevenue: number;
    totalPotentialProfit: number;
  };
  generatedAt: string;
  generatedBy: string;
}

export class ReportExportService {
  /**
   * Generate comprehensive cost report data
   */
  static generateReportData(recipes: Recipe[]): CostReportData {
    const activeRecipes = recipes.filter(recipe => recipe.is_active !== false);
    
    // Calculate summary statistics
    const totalRecipes = activeRecipes.length;
    const totalCost = activeRecipes.reduce((sum, recipe) => sum + (recipe.total_cost || 0), 0);
    const averageCost = totalRecipes > 0 ? totalCost / totalRecipes : 0;
    
    // Calculate potential revenue and profit
    let totalPotentialRevenue = 0;
    let totalPotentialProfit = 0;
    let totalMargin = 0;
    
    activeRecipes.forEach(recipe => {
      const costPerServing = recipe.cost_per_serving || 0;
      const suggestedPrice = calculateSuggestedPrice(costPerServing, 200);
      const profit = suggestedPrice - costPerServing;
      const margin = costPerServing > 0 ? ((profit / costPerServing) * 100) : 0;
      
      totalPotentialRevenue += suggestedPrice * recipe.servings;
      totalPotentialProfit += profit * recipe.servings;
      totalMargin += margin;
    });
    
    const averageMargin = totalRecipes > 0 ? totalMargin / totalRecipes : 0;
    
    return {
      recipes: activeRecipes,
      summary: {
        totalRecipes,
        averageCost,
        averageMargin,
        totalCost,
        totalPotentialRevenue,
        totalPotentialProfit
      },
      generatedAt: new Date().toISOString(),
      generatedBy: 'Sweet Cost Planner'
    };
  }

  /**
   * Export report as CSV
   */
  static exportToCSV(reportData: CostReportData): void {
    const { recipes, summary } = reportData;
    
    if (recipes.length === 0) {
      throw new Error('Não há dados suficientes para gerar o relatório');
    }

    // Create CSV content
    let csvContent = '';
    
    // Header with summary
    csvContent += 'RELATÓRIO DE ANÁLISE DE CUSTOS\n';
    csvContent += `Gerado em: ${new Date(reportData.generatedAt).toLocaleString('pt-BR')}\n`;
    csvContent += `Por: ${reportData.generatedBy}\n\n`;
    
    // Summary section
    csvContent += 'RESUMO EXECUTIVO\n';
    csvContent += `Total de Receitas Analisadas,${summary.totalRecipes}\n`;
    csvContent += `Custo Médio por Receita,${formatCurrency(summary.averageCost)}\n`;
    csvContent += `Margem Média de Lucro,${summary.averageMargin.toFixed(1)}%\n`;
    csvContent += `Custo Total de Produção,${formatCurrency(summary.totalCost)}\n`;
    csvContent += `Receita Potencial Total,${formatCurrency(summary.totalPotentialRevenue)}\n`;
    csvContent += `Lucro Potencial Total,${formatCurrency(summary.totalPotentialProfit)}\n\n`;
    
    // Detailed analysis header
    csvContent += 'ANÁLISE DETALHADA POR RECEITA\n';
    csvContent += 'Nome da Receita,Categoria,Porções,Custo Total,Custo por Porção,Preço Sugerido,Margem de Lucro (%),Lucro por Porção,Receita Total Potencial,Lucro Total Potencial,Status\n';
    
    // Recipe details
    recipes.forEach(recipe => {
      const costPerServing = recipe.cost_per_serving || 0;
      const suggestedPrice = calculateSuggestedPrice(costPerServing, 200);
      const profitPerServing = suggestedPrice - costPerServing;
      const margin = costPerServing > 0 ? ((profitPerServing / costPerServing) * 100) : 0;
      const totalRevenue = suggestedPrice * recipe.servings;
      const totalProfit = profitPerServing * recipe.servings;
      
      csvContent += `"${recipe.name}",`;
      csvContent += `"${recipe.category?.name || 'Sem categoria'}",`;
      csvContent += `${recipe.servings},`;
      csvContent += `"${formatCurrency(recipe.total_cost || 0)}",`;
      csvContent += `"${formatCurrency(costPerServing)}",`;
      csvContent += `"${formatCurrency(suggestedPrice)}",`;
      csvContent += `${margin.toFixed(1)}%,`;
      csvContent += `"${formatCurrency(profitPerServing)}",`;
      csvContent += `"${formatCurrency(totalRevenue)}",`;
      csvContent += `"${formatCurrency(totalProfit)}",`;
      csvContent += `${recipe.is_active !== false ? 'Ativa' : 'Inativa'}\n`;
    });
    
    // Cost distribution analysis
    csvContent += '\nDISTRIBUIÇÃO POR FAIXA DE CUSTO\n';
    const costDistribution = this.calculateCostDistribution(recipes);
    csvContent += 'Faixa de Custo,Quantidade de Receitas,Percentual\n';
    Object.entries(costDistribution).forEach(([range, data]) => {
      csvContent += `"${range}",${data.count},${data.percentage.toFixed(1)}%\n`;
    });
    
    // Recommendations
    csvContent += '\nRECOMENDAÇÕES\n';
    const recommendations = this.generateRecommendations(reportData);
    recommendations.forEach((rec, index) => {
      csvContent += `${index + 1}. ${rec}\n`;
    });
    
    // Download the file
    this.downloadCSV(csvContent, `relatorio-custos-${new Date().toISOString().split('T')[0]}.csv`);
  }

  /**
   * Calculate cost distribution
   */
  private static calculateCostDistribution(recipes: Recipe[]) {
    const distribution: Record<string, { count: number; percentage: number }> = {};
    
    recipes.forEach(recipe => {
      const cost = recipe.cost_per_serving || 0;
      let range = '';
      
      if (cost < 1) range = 'Muito Baixo (< R$1)';
      else if (cost < 3) range = 'Baixo (R$1-3)';
      else if (cost < 5) range = 'Médio (R$3-5)';
      else if (cost < 10) range = 'Alto (R$5-10)';
      else range = 'Muito Alto (> R$10)';
      
      if (!distribution[range]) {
        distribution[range] = { count: 0, percentage: 0 };
      }
      distribution[range].count++;
    });
    
    // Calculate percentages
    Object.keys(distribution).forEach(range => {
      distribution[range].percentage = (distribution[range].count / recipes.length) * 100;
    });
    
    return distribution;
  }

  /**
   * Generate recommendations based on data
   */
  private static generateRecommendations(reportData: CostReportData): string[] {
    const { recipes, summary } = reportData;
    const recommendations: string[] = [];
    
    // High cost recipes
    const highCostRecipes = recipes.filter(r => (r.cost_per_serving || 0) > summary.averageCost * 1.5);
    if (highCostRecipes.length > 0) {
      recommendations.push(
        `Considere revisar ${highCostRecipes.length} receita(s) com custo acima da média: ${highCostRecipes.map(r => r.name).join(', ')}`
      );
    }
    
    // Low serving recipes
    const lowServingRecipes = recipes.filter(r => r.servings < 6);
    if (lowServingRecipes.length > recipes.length * 0.5) {
      recommendations.push(
        'Considere aumentar o rendimento das receitas para melhor economia de escala'
      );
    }
    
    // Margin analysis
    if (summary.averageMargin < 150) {
      recommendations.push(
        'A margem média está abaixo do recomendado (200%). Considere ajustar preços ou otimizar custos'
      );
    }
    
    // General recommendations
    recommendations.push('Monitore regularmente os preços dos ingredientes mais utilizados');
    recommendations.push('Considere negociar melhores preços com fornecedores para ingredientes de alto volume');
    
    if (recipes.length < 10) {
      recommendations.push('Expanda seu portfólio de receitas para diversificar riscos e oportunidades');
    }
    
    return recommendations;
  }

  /**
   * Download CSV file
   */
  private static downloadCSV(content: string, filename: string): void {
    // Add BOM for proper UTF-8 encoding in Excel
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8;' });
    
    // Create download link
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    
    // Trigger download
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up
    URL.revokeObjectURL(url);
  }

  /**
   * Export report as JSON (for API integration)
   */
  static exportToJSON(reportData: CostReportData): string {
    return JSON.stringify(reportData, null, 2);
  }

  /**
   * Validate if data is sufficient for export
   */
  static validateExportData(recipes: Recipe[]): { isValid: boolean; message?: string } {
    if (recipes.length === 0) {
      return {
        isValid: false,
        message: 'Não há receitas para exportar. Crie receitas primeiro.'
      };
    }
    
    const recipesWithCosts = recipes.filter(r => (r.total_cost || 0) > 0);
    if (recipesWithCosts.length === 0) {
      return {
        isValid: false,
        message: 'Nenhuma receita possui custos definidos. Adicione custos às receitas primeiro.'
      };
    }
    
    return { isValid: true };
  }

  /**
   * Get export preview data
   */
  static getExportPreview(recipes: Recipe[]): {
    totalRecipes: number;
    recipesWithCosts: number;
    estimatedFileSize: string;
    categories: string[];
  } {
    const recipesWithCosts = recipes.filter(r => (r.total_cost || 0) > 0);
    const categories = [...new Set(recipes.map(r => r.category?.name).filter(Boolean))];
    
    // Estimate file size (rough calculation)
    const estimatedRows = recipes.length + 20; // recipes + headers + summary
    const estimatedSize = estimatedRows * 150; // ~150 chars per row
    const sizeInKB = (estimatedSize / 1024).toFixed(1);
    
    return {
      totalRecipes: recipes.length,
      recipesWithCosts: recipesWithCosts.length,
      estimatedFileSize: `${sizeInKB} KB`,
      categories: categories as string[]
    };
  }
}