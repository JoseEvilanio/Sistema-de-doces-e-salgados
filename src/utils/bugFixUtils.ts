// Bug detection and fixing utilities for the recipe system
import { Recipe, RecipeFormData, RecipeFormIngredient } from '@/types/recipe';

// Bug detection utilities
export class BugDetector {
  private static issues: Array<{
    id: string;
    type: 'error' | 'warning' | 'info';
    component: string;
    message: string;
    fix?: () => void;
    timestamp: Date;
  }> = [];

  static detectRecipeDataIssues(recipe: Recipe): Array<{
    type: 'error' | 'warning';
    field: string;
    message: string;
    suggestedFix: string;
  }> {
    const issues = [];

    // Check for missing required fields
    if (!recipe.name || recipe.name.trim() === '') {
      issues.push({
        type: 'error' as const,
        field: 'name',
        message: 'Nome da receita é obrigatório',
        suggestedFix: 'Adicione um nome descritivo para a receita'
      });
    }

    if (!recipe.servings || recipe.servings <= 0) {
      issues.push({
        type: 'error' as const,
        field: 'servings',
        message: 'Número de porções deve ser maior que zero',
        suggestedFix: 'Defina um número válido de porções (ex: 8)'
      });
    }

    // Check for data consistency issues
    if (recipe.total_cost < 0) {
      issues.push({
        type: 'error' as const,
        field: 'total_cost',
        message: 'Custo total não pode ser negativo',
        suggestedFix: 'Recalcule o custo baseado nos ingredientes'
      });
    }

    if (recipe.cost_per_serving < 0) {
      issues.push({
        type: 'error' as const,
        field: 'cost_per_serving',
        message: 'Custo por porção não pode ser negativo',
        suggestedFix: 'Recalcule o custo por porção (total_cost / servings)'
      });
    }

    // Check for logical inconsistencies
    const expectedCostPerServing = recipe.servings > 0 ? recipe.total_cost / recipe.servings : 0;
    const costDifference = Math.abs(recipe.cost_per_serving - expectedCostPerServing);
    
    if (costDifference > 0.01) {
      issues.push({
        type: 'warning' as const,
        field: 'cost_per_serving',
        message: 'Custo por porção não corresponde ao cálculo (total_cost / servings)',
        suggestedFix: `Ajustar para ${expectedCostPerServing.toFixed(2)}`
      });
    }

    // Check for time inconsistencies
    if (recipe.prep_time && recipe.cook_time && recipe.total_time) {
      const expectedTotalTime = recipe.prep_time + recipe.cook_time;
      if (recipe.total_time !== expectedTotalTime) {
        issues.push({
          type: 'warning' as const,
          field: 'total_time',
          message: 'Tempo total não corresponde à soma dos tempos de preparo e cozimento',
          suggestedFix: `Ajustar para ${expectedTotalTime} minutos`
        });
      }
    }

    // Check for missing ingredients
    if (!recipe.ingredients || recipe.ingredients.length === 0) {
      issues.push({
        type: 'warning' as const,
        field: 'ingredients',
        message: 'Receita não possui ingredientes',
        suggestedFix: 'Adicione pelo menos um ingrediente à receita'
      });
    }

    // Check for ingredients with zero quantity
    if (recipe.ingredients) {
      recipe.ingredients.forEach((ingredient, index) => {
        if (ingredient.quantity <= 0) {
          issues.push({
            type: 'error' as const,
            field: `ingredients[${index}].quantity`,
            message: `Ingrediente "${ingredient.ingredient?.name || 'desconhecido'}" tem quantidade inválida`,
            suggestedFix: 'Defina uma quantidade maior que zero'
          });
        }
      });
    }

    return issues;
  }

  static detectFormDataIssues(formData: RecipeFormData): Array<{
    type: 'error' | 'warning';
    field: string;
    message: string;
    suggestedFix: string;
  }> {
    const issues = [];

    // Check required fields
    if (!formData.name || formData.name.trim() === '') {
      issues.push({
        type: 'error' as const,
        field: 'name',
        message: 'Nome da receita é obrigatório',
        suggestedFix: 'Preencha o nome da receita'
      });
    }

    if (!formData.servings || formData.servings <= 0) {
      issues.push({
        type: 'error' as const,
        field: 'servings',
        message: 'Número de porções deve ser maior que zero',
        suggestedFix: 'Defina um número válido de porções'
      });
    }

    // Check ingredients
    if (!formData.ingredients || formData.ingredients.length === 0) {
      issues.push({
        type: 'error' as const,
        field: 'ingredients',
        message: 'Receita deve ter pelo menos um ingrediente',
        suggestedFix: 'Adicione ingredientes à receita'
      });
    }

    // Validate ingredient data
    if (formData.ingredients) {
      formData.ingredients.forEach((ingredient, index) => {
        if (!ingredient.ingredient_id) {
          issues.push({
            type: 'error' as const,
            field: `ingredients[${index}].ingredient_id`,
            message: `Ingrediente ${index + 1} não foi selecionado`,
            suggestedFix: 'Selecione um ingrediente válido'
          });
        }

        if (!ingredient.quantity || ingredient.quantity <= 0) {
          issues.push({
            type: 'error' as const,
            field: `ingredients[${index}].quantity`,
            message: `Ingrediente ${index + 1} tem quantidade inválida`,
            suggestedFix: 'Defina uma quantidade maior que zero'
          });
        }

        if (!ingredient.unit || ingredient.unit.trim() === '') {
          issues.push({
            type: 'error' as const,
            field: `ingredients[${index}].unit`,
            message: `Ingrediente ${index + 1} não tem unidade definida`,
            suggestedFix: 'Selecione uma unidade de medida'
          });
        }
      });
    }

    // Check for reasonable values
    if (formData.prep_time && formData.prep_time > 1440) { // More than 24 hours
      issues.push({
        type: 'warning' as const,
        field: 'prep_time',
        message: 'Tempo de preparo parece muito longo',
        suggestedFix: 'Verifique se o tempo está em minutos'
      });
    }

    if (formData.cook_time && formData.cook_time > 1440) { // More than 24 hours
      issues.push({
        type: 'warning' as const,
        field: 'cook_time',
        message: 'Tempo de cozimento parece muito longo',
        suggestedFix: 'Verifique se o tempo está em minutos'
      });
    }

    if (formData.servings && formData.servings > 100) {
      issues.push({
        type: 'warning' as const,
        field: 'servings',
        message: 'Número de porções parece muito alto',
        suggestedFix: 'Verifique se o número de porções está correto'
      });
    }

    return issues;
  }

  static detectPerformanceIssues(componentName: string, renderTime: number): void {
    if (renderTime > 16) { // More than one frame at 60fps
      this.logIssue({
        id: `perf-${componentName}-${Date.now()}`,
        type: 'warning',
        component: componentName,
        message: `Componente ${componentName} demorou ${renderTime.toFixed(2)}ms para renderizar (>16ms)`,
        timestamp: new Date()
      });
    }

    if (renderTime > 100) { // Very slow render
      this.logIssue({
        id: `perf-critical-${componentName}-${Date.now()}`,
        type: 'error',
        component: componentName,
        message: `Componente ${componentName} teve renderização muito lenta: ${renderTime.toFixed(2)}ms`,
        timestamp: new Date()
      });
    }
  }

  static detectMemoryLeaks(componentName: string, memoryUsage: number): void {
    const threshold = 50 * 1024 * 1024; // 50MB
    
    if (memoryUsage > threshold) {
      this.logIssue({
        id: `memory-${componentName}-${Date.now()}`,
        type: 'warning',
        component: componentName,
        message: `Possível vazamento de memória em ${componentName}: ${(memoryUsage / 1024 / 1024).toFixed(2)}MB`,
        timestamp: new Date()
      });
    }
  }

  static detectAccessibilityIssues(element: HTMLElement): Array<{
    type: 'error' | 'warning';
    element: string;
    message: string;
    suggestedFix: string;
  }> {
    const issues = [];

    // Check for missing alt text on images
    const images = element.querySelectorAll('img');
    images.forEach((img, index) => {
      if (!img.alt && !img.getAttribute('aria-label')) {
        issues.push({
          type: 'error' as const,
          element: `img[${index}]`,
          message: 'Imagem sem texto alternativo',
          suggestedFix: 'Adicione atributo alt ou aria-label'
        });
      }
    });

    // Check for missing form labels
    const inputs = element.querySelectorAll('input, select, textarea');
    inputs.forEach((input, index) => {
      const hasLabel = input.id && element.querySelector(`label[for="${input.id}"]`);
      const hasAriaLabel = input.getAttribute('aria-label');
      const hasAriaLabelledBy = input.getAttribute('aria-labelledby');
      
      if (!hasLabel && !hasAriaLabel && !hasAriaLabelledBy) {
        issues.push({
          type: 'error' as const,
          element: `input[${index}]`,
          message: 'Campo de formulário sem rótulo acessível',
          suggestedFix: 'Adicione label, aria-label ou aria-labelledby'
        });
      }
    });

    // Check for missing focus indicators
    const focusableElements = element.querySelectorAll('button, input, select, textarea, a[href]');
    focusableElements.forEach((el, index) => {
      const styles = window.getComputedStyle(el, ':focus');
      if (styles.outline === 'none' && !styles.boxShadow.includes('inset')) {
        issues.push({
          type: 'warning' as const,
          element: `focusable[${index}]`,
          message: 'Elemento sem indicador de foco visível',
          suggestedFix: 'Adicione outline ou box-shadow no estado :focus'
        });
      }
    });

    return issues;
  }

  private static logIssue(issue: typeof this.issues[0]): void {
    this.issues.push(issue);
    
    if (process.env.NODE_ENV === 'development') {
      const logMethod = issue.type === 'error' ? console.error : 
                       issue.type === 'warning' ? console.warn : console.info;
      
      logMethod(`[${issue.type.toUpperCase()}] ${issue.component}: ${issue.message}`);
    }
  }

  static getIssues(): typeof this.issues {
    return [...this.issues];
  }

  static clearIssues(): void {
    this.issues = [];
  }

  static getIssuesByComponent(componentName: string): typeof this.issues {
    return this.issues.filter(issue => issue.component === componentName);
  }

  static getIssuesByType(type: 'error' | 'warning' | 'info'): typeof this.issues {
    return this.issues.filter(issue => issue.type === type);
  }
}

// Bug fixing utilities
export class BugFixer {
  static fixRecipeData(recipe: Recipe): Recipe {
    const fixedRecipe = { ...recipe };

    // Fix missing or invalid servings
    if (!fixedRecipe.servings || fixedRecipe.servings <= 0) {
      fixedRecipe.servings = 1;
    }

    // Fix negative costs
    if (fixedRecipe.total_cost < 0) {
      fixedRecipe.total_cost = 0;
    }

    if (fixedRecipe.cost_per_serving < 0) {
      fixedRecipe.cost_per_serving = 0;
    }

    // Fix cost per serving calculation
    if (fixedRecipe.servings > 0) {
      const expectedCostPerServing = fixedRecipe.total_cost / fixedRecipe.servings;
      const costDifference = Math.abs(fixedRecipe.cost_per_serving - expectedCostPerServing);
      
      if (costDifference > 0.01) {
        fixedRecipe.cost_per_serving = expectedCostPerServing;
      }
    }

    // Fix total time calculation
    if (fixedRecipe.prep_time && fixedRecipe.cook_time) {
      const expectedTotalTime = fixedRecipe.prep_time + fixedRecipe.cook_time;
      if (!fixedRecipe.total_time || fixedRecipe.total_time !== expectedTotalTime) {
        fixedRecipe.total_time = expectedTotalTime;
      }
    }

    // Fix ingredient quantities
    if (fixedRecipe.ingredients) {
      fixedRecipe.ingredients = fixedRecipe.ingredients.map(ingredient => ({
        ...ingredient,
        quantity: ingredient.quantity <= 0 ? 1 : ingredient.quantity
      }));
    }

    // Ensure required fields have default values
    if (!fixedRecipe.name || fixedRecipe.name.trim() === '') {
      fixedRecipe.name = 'Receita sem nome';
    }

    if (!fixedRecipe.is_active) {
      fixedRecipe.is_active = true;
    }

    return fixedRecipe;
  }

  static fixFormData(formData: RecipeFormData): RecipeFormData {
    const fixedData = { ...formData };

    // Fix required fields
    if (!fixedData.name || fixedData.name.trim() === '') {
      fixedData.name = 'Nova Receita';
    }

    if (!fixedData.servings || fixedData.servings <= 0) {
      fixedData.servings = 1;
    }

    // Fix ingredients
    if (!fixedData.ingredients) {
      fixedData.ingredients = [];
    }

    fixedData.ingredients = fixedData.ingredients
      .filter(ingredient => ingredient.ingredient_id && ingredient.quantity > 0)
      .map(ingredient => ({
        ...ingredient,
        unit: ingredient.unit || 'unidade',
        notes: ingredient.notes || ''
      }));

    // Fix time values
    if (fixedData.prep_time && fixedData.prep_time > 1440) {
      fixedData.prep_time = Math.floor(fixedData.prep_time / 60); // Convert to hours if seems to be in minutes
    }

    if (fixedData.cook_time && fixedData.cook_time > 1440) {
      fixedData.cook_time = Math.floor(fixedData.cook_time / 60); // Convert to hours if seems to be in minutes
    }

    // Fix servings if unreasonably high
    if (fixedData.servings > 100) {
      fixedData.servings = Math.min(fixedData.servings, 50); // Cap at 50
    }

    return fixedData;
  }

  static fixIngredientData(ingredients: RecipeFormIngredient[]): RecipeFormIngredient[] {
    return ingredients
      .filter(ingredient => ingredient.ingredient_id) // Remove ingredients without ID
      .map(ingredient => ({
        ...ingredient,
        quantity: Math.max(ingredient.quantity, 0.001), // Ensure positive quantity
        unit: ingredient.unit || 'unidade',
        notes: ingredient.notes || ''
      }));
  }

  static sanitizeUserInput(input: string): string {
    if (!input) return '';
    
    return input
      .trim()
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .replace(/\s+/g, ' ') // Normalize whitespace
      .substring(0, 1000); // Limit length
  }

  static validateAndFixCostCalculation(
    ingredients: RecipeFormIngredient[],
    availableIngredients: Array<{ id: string; cost_per_unit: number }>,
    servings: number
  ): { totalCost: number; costPerServing: number; issues: string[] } {
    const issues: string[] = [];
    let totalCost = 0;

    ingredients.forEach((ingredient, index) => {
      const availableIngredient = availableIngredients.find(ai => ai.id === ingredient.ingredient_id);
      
      if (!availableIngredient) {
        issues.push(`Ingrediente ${index + 1} não encontrado na base de dados`);
        return;
      }

      if (ingredient.quantity <= 0) {
        issues.push(`Ingrediente ${index + 1} tem quantidade inválida`);
        return;
      }

      const cost = availableIngredient.cost_per_unit * ingredient.quantity;
      if (isNaN(cost) || cost < 0) {
        issues.push(`Custo do ingrediente ${index + 1} é inválido`);
        return;
      }

      totalCost += cost;
    });

    const costPerServing = servings > 0 ? totalCost / servings : 0;

    return {
      totalCost: Math.max(0, totalCost),
      costPerServing: Math.max(0, costPerServing),
      issues
    };
  }
}

// System health checker
export class SystemHealthChecker {
  static async runHealthCheck(): Promise<{
    status: 'healthy' | 'warning' | 'critical';
    issues: Array<{
      category: string;
      severity: 'low' | 'medium' | 'high';
      message: string;
      recommendation: string;
    }>;
    performance: {
      averageRenderTime: number;
      memoryUsage: number;
      errorRate: number;
    };
  }> {
    const issues = [];
    const bugDetectorIssues = BugDetector.getIssues();
    
    // Check for critical errors
    const criticalErrors = bugDetectorIssues.filter(issue => issue.type === 'error');
    if (criticalErrors.length > 0) {
      issues.push({
        category: 'Errors',
        severity: 'high' as const,
        message: `${criticalErrors.length} erros críticos detectados`,
        recommendation: 'Corrija os erros críticos imediatamente'
      });
    }

    // Check for warnings
    const warnings = bugDetectorIssues.filter(issue => issue.type === 'warning');
    if (warnings.length > 5) {
      issues.push({
        category: 'Warnings',
        severity: 'medium' as const,
        message: `${warnings.length} avisos detectados`,
        recommendation: 'Revise e corrija os avisos quando possível'
      });
    }

    // Check performance
    const performanceIssues = bugDetectorIssues.filter(issue => 
      issue.message.includes('renderização') || issue.message.includes('memória')
    );
    
    if (performanceIssues.length > 0) {
      issues.push({
        category: 'Performance',
        severity: 'medium' as const,
        message: `${performanceIssues.length} problemas de performance detectados`,
        recommendation: 'Otimize componentes com problemas de performance'
      });
    }

    // Calculate performance metrics
    const renderTimes = bugDetectorIssues
      .filter(issue => issue.message.includes('renderização'))
      .map(issue => {
        const match = issue.message.match(/(\d+\.?\d*)ms/);
        return match ? parseFloat(match[1]) : 0;
      });

    const averageRenderTime = renderTimes.length > 0 
      ? renderTimes.reduce((sum, time) => sum + time, 0) / renderTimes.length 
      : 0;

    // Get memory usage if available
    let memoryUsage = 0;
    if ('memory' in performance) {
      memoryUsage = (performance as any).memory.usedJSHeapSize;
    }

    const errorRate = criticalErrors.length / Math.max(bugDetectorIssues.length, 1);

    // Determine overall status
    let status: 'healthy' | 'warning' | 'critical' = 'healthy';
    
    if (criticalErrors.length > 0 || errorRate > 0.1) {
      status = 'critical';
    } else if (warnings.length > 5 || performanceIssues.length > 0) {
      status = 'warning';
    }

    return {
      status,
      issues,
      performance: {
        averageRenderTime,
        memoryUsage,
        errorRate
      }
    };
  }

  static generateHealthReport(): string {
    const issues = BugDetector.getIssues();
    const errorCount = issues.filter(i => i.type === 'error').length;
    const warningCount = issues.filter(i => i.type === 'warning').length;
    const infoCount = issues.filter(i => i.type === 'info').length;

    let report = '# Relatório de Saúde do Sistema\n\n';
    report += `**Data:** ${new Date().toLocaleString('pt-BR')}\n\n`;
    report += `## Resumo\n`;
    report += `- Erros: ${errorCount}\n`;
    report += `- Avisos: ${warningCount}\n`;
    report += `- Informações: ${infoCount}\n\n`;

    if (errorCount > 0) {
      report += `## Erros Críticos\n`;
      issues.filter(i => i.type === 'error').forEach(issue => {
        report += `- **${issue.component}**: ${issue.message}\n`;
      });
      report += '\n';
    }

    if (warningCount > 0) {
      report += `## Avisos\n`;
      issues.filter(i => i.type === 'warning').forEach(issue => {
        report += `- **${issue.component}**: ${issue.message}\n`;
      });
      report += '\n';
    }

    report += `## Recomendações\n`;
    if (errorCount > 0) {
      report += `- Corrija imediatamente os ${errorCount} erros críticos\n`;
    }
    if (warningCount > 5) {
      report += `- Revise os ${warningCount} avisos para melhorar a qualidade\n`;
    }
    if (errorCount === 0 && warningCount <= 5) {
      report += `- Sistema está funcionando bem! Continue monitorando.\n`;
    }

    return report;
  }
}

// Initialize bug detection
export const initializeBugDetection = (): void => {
  if (typeof window === 'undefined' || process.env.NODE_ENV !== 'development') return;

  // Monitor for unhandled errors
  window.addEventListener('error', (event) => {
    BugDetector.detectPerformanceIssues('Global', 0);
    console.error('Unhandled error:', event.error);
  });

  // Monitor for unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
  });

  // Periodic health check
  setInterval(async () => {
    const health = await SystemHealthChecker.runHealthCheck();
    if (health.status === 'critical') {
      console.error('Sistema em estado crítico:', health.issues);
    }
  }, 60000); // Check every minute

  console.log('🔧 Bug detection initialized');
};