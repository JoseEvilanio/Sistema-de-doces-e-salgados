// Bug detection and automatic fixing utilities
import { Recipe, RecipeFormIngredient } from '@/types/recipe';

// Bug detection categories
export enum BugSeverity {
  CRITICAL = 'critical',
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
  INFO = 'info'
}

export interface BugReport {
  id: string;
  severity: BugSeverity;
  category: string;
  message: string;
  location: string;
  data?: any;
  autoFixable: boolean;
  timestamp: string;
}

// Main bug detector class
export class BugDetector {
  private static bugs: BugReport[] = [];
  private static enabled = process.env.NODE_ENV === 'development';

  static detectDataIntegrityIssues(recipes: Recipe[]): BugReport[] {
    const bugs: BugReport[] = [];

    recipes.forEach((recipe, index) => {
      // Check for missing required fields
      if (!recipe.name || recipe.name.trim() === '') {
        bugs.push({
          id: `data-integrity-${recipe.id}-name`,
          severity: BugSeverity.CRITICAL,
          category: 'Data Integrity',
          message: `Recipe at index ${index} has empty or missing name`,
          location: `Recipe[${index}].name`,
          data: { recipe, field: 'name' },
          autoFixable: true,
          timestamp: new Date().toISOString(),
        });
      }

      // Check for invalid servings
      if (!recipe.servings || recipe.servings <= 0) {
        bugs.push({
          id: `data-integrity-${recipe.id}-servings`,
          severity: BugSeverity.HIGH,
          category: 'Data Integrity',
          message: `Recipe "${recipe.name}" has invalid servings: ${recipe.servings}`,
          location: `Recipe[${index}].servings`,
          data: { recipe, field: 'servings', value: recipe.servings },
          autoFixable: true,
          timestamp: new Date().toISOString(),
        });
      }

      // Check for negative costs
      if (recipe.total_cost < 0) {
        bugs.push({
          id: `data-integrity-${recipe.id}-cost`,
          severity: BugSeverity.HIGH,
          category: 'Data Integrity',
          message: `Recipe "${recipe.name}" has negative total cost: ${recipe.total_cost}`,
          location: `Recipe[${index}].total_cost`,
          data: { recipe, field: 'total_cost', value: recipe.total_cost },
          autoFixable: true,
          timestamp: new Date().toISOString(),
        });
      }
    });

    return bugs;
  }

  static detectPerformanceIssues(componentName: string, renderTime: number): BugReport[] {
    const bugs: BugReport[] = [];

    // Slow render detection
    if (renderTime > 16) {
      bugs.push({
        id: `performance-${componentName}-slow-render`,
        severity: renderTime > 100 ? BugSeverity.HIGH : BugSeverity.MEDIUM,
        category: 'Performance',
        message: `Component "${componentName}" took ${renderTime.toFixed(2)}ms to render (>16ms target)`,
        location: componentName,
        data: { renderTime, target: 16 },
        autoFixable: false,
        timestamp: new Date().toISOString(),
      });
    }

    return bugs;
  }

  static detectMemoryLeaks(): BugReport[] {
    const bugs: BugReport[] = [];

    if ('memory' in performance) {
      const memory = (performance as any).memory;
      const usedMB = memory.usedJSHeapSize / 1024 / 1024;
      const totalMB = memory.totalJSHeapSize / 1024 / 1024;
      const usage = (usedMB / totalMB) * 100;

      if (usedMB > 100) {
        bugs.push({
          id: 'memory-high-usage',
          severity: usedMB > 200 ? BugSeverity.HIGH : BugSeverity.MEDIUM,
          category: 'Memory',
          message: `High memory usage detected: ${usedMB.toFixed(2)}MB (${usage.toFixed(1)}%)`,
          location: 'Global',
          data: { usedMB, totalMB, usage },
          autoFixable: false,
          timestamp: new Date().toISOString(),
        });
      }
    }

    return bugs;
  }

  static addBug(bug: BugReport): void {
    if (!this.enabled) return;
    
    this.bugs.push(bug);
    
    // Log critical and high severity bugs immediately
    if (bug.severity === BugSeverity.CRITICAL || bug.severity === BugSeverity.HIGH) {
      console.error(`[Bug Detected] ${bug.severity.toUpperCase()}: ${bug.message}`, bug);
    }
  }

  static getAllBugs(): BugReport[] {
    return [...this.bugs];
  }

  static getBugsByCategory(category: string): BugReport[] {
    return this.bugs.filter(bug => bug.category === category);
  }

  static getBugsBySeverity(severity: BugSeverity): BugReport[] {
    return this.bugs.filter(bug => bug.severity === severity);
  }

  static clearBugs(): void {
    this.bugs = [];
  }
}

// Automatic bug fixing utilities
export class BugFixer {
  static fixDataIntegrityIssues(recipes: Recipe[]): Recipe[] {
    return recipes.map(recipe => {
      const fixedRecipe = { ...recipe };

      // Fix empty names
      if (!fixedRecipe.name || fixedRecipe.name.trim() === '') {
        fixedRecipe.name = 'Receita sem nome';
      }

      // Fix invalid servings
      if (!fixedRecipe.servings || fixedRecipe.servings <= 0) {
        fixedRecipe.servings = 1;
      }

      // Fix negative costs
      if (fixedRecipe.total_cost < 0) {
        fixedRecipe.total_cost = 0;
      }

      return fixedRecipe;
    });
  }
}

// Bug monitoring service
export class BugMonitor {
  private static interval: NodeJS.Timeout | null = null;
  private static enabled = process.env.NODE_ENV === 'development';

  static start(): void {
    if (!this.enabled || this.interval) return;

    this.interval = setInterval(() => {
      // Check for memory leaks
      const memoryBugs = BugDetector.detectMemoryLeaks();
      memoryBugs.forEach(bug => BugDetector.addBug(bug));

      // Log summary if bugs found
      const allBugs = BugDetector.getAllBugs();
      const criticalBugs = BugDetector.getBugsBySeverity(BugSeverity.CRITICAL);
      const highBugs = BugDetector.getBugsBySeverity(BugSeverity.HIGH);

      if (criticalBugs.length > 0 || highBugs.length > 0) {
        console.warn(
          `[Bug Monitor] Found ${criticalBugs.length} critical and ${highBugs.length} high severity bugs. ` +
          `Total: ${allBugs.length} bugs.`
        );
      }
    }, 30000); // Check every 30 seconds
  }

  static stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  static generateHealthReport(): {
    status: 'healthy' | 'warning' | 'critical';
    summary: string;
    bugs: BugReport[];
    recommendations: string[];
  } {
    const allBugs = BugDetector.getAllBugs();
    const criticalBugs = BugDetector.getBugsBySeverity(BugSeverity.CRITICAL);
    const highBugs = BugDetector.getBugsBySeverity(BugSeverity.HIGH);
    const mediumBugs = BugDetector.getBugsBySeverity(BugSeverity.MEDIUM);

    let status: 'healthy' | 'warning' | 'critical' = 'healthy';
    let summary = 'Sistema funcionando normalmente';
    const recommendations: string[] = [];

    if (criticalBugs.length > 0) {
      status = 'critical';
      summary = `${criticalBugs.length} bugs críticos encontrados`;
      recommendations.push('Corrija imediatamente os bugs críticos');
    } else if (highBugs.length > 0) {
      status = 'warning';
      summary = `${highBugs.length} bugs de alta prioridade encontrados`;
      recommendations.push('Corrija os bugs de alta prioridade');
    } else if (mediumBugs.length > 5) {
      status = 'warning';
      summary = `${mediumBugs.length} bugs de média prioridade acumulados`;
      recommendations.push('Considere corrigir os bugs de média prioridade');
    }

    return {
      status,
      summary,
      bugs: allBugs,
      recommendations,
    };
  }
}

// Initialize bug monitoring
export const initializeBugDetection = (): void => {
  if (process.env.NODE_ENV === 'development') {
    BugMonitor.start();
    
    // Add global error handler
    window.addEventListener('error', (event) => {
      BugDetector.addBug({
        id: `runtime-error-${Date.now()}`,
        severity: BugSeverity.HIGH,
        category: 'Runtime Error',
        message: event.message,
        location: `${event.filename}:${event.lineno}:${event.colno}`,
        data: { error: event.error },
        autoFixable: false,
        timestamp: new Date().toISOString(),
      });
    });

    // Add unhandled promise rejection handler
    window.addEventListener('unhandledrejection', (event) => {
      BugDetector.addBug({
        id: `unhandled-rejection-${Date.now()}`,
        severity: BugSeverity.HIGH,
        category: 'Promise Rejection',
        message: event.reason?.message || 'Unhandled promise rejection',
        location: 'Promise',
        data: { reason: event.reason },
        autoFixable: false,
        timestamp: new Date().toISOString(),
      });
    });

    console.log('🐛 Bug detection system initialized');
  }
};