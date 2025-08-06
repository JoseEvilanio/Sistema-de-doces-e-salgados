// Performance utilities for monitoring and optimization
import { Recipe, RecipeFormIngredient } from '@/types/recipe';

// Performance measurement utilities
export class PerformanceProfiler {
  private static measurements: Map<string, number[]> = new Map();
  private static enabled = process.env.NODE_ENV === 'development';

  static start(label: string): void {
    if (!this.enabled) return;
    performance.mark(`${label}-start`);
  }

  static end(label: string): number {
    if (!this.enabled) return 0;
    
    performance.mark(`${label}-end`);
    performance.measure(label, `${label}-start`, `${label}-end`);
    
    const measure = performance.getEntriesByName(label, 'measure')[0];
    const duration = measure?.duration || 0;
    
    // Store measurement
    if (!this.measurements.has(label)) {
      this.measurements.set(label, []);
    }
    this.measurements.get(label)!.push(duration);
    
    // Clean up marks
    performance.clearMarks(`${label}-start`);
    performance.clearMarks(`${label}-end`);
    performance.clearMeasures(label);
    
    return duration;
  }

  static getStats(label: string): {
    count: number;
    average: number;
    min: number;
    max: number;
    total: number;
  } | null {
    if (!this.enabled) return null;
    
    const measurements = this.measurements.get(label);
    if (!measurements || measurements.length === 0) return null;
    
    const total = measurements.reduce((sum, duration) => sum + duration, 0);
    const average = total / measurements.length;
    const min = Math.min(...measurements);
    const max = Math.max(...measurements);
    
    return {
      count: measurements.length,
      average,
      min,
      max,
      total,
    };
  }

  static getAllStats(): Record<string, ReturnType<typeof PerformanceProfiler.getStats>> {
    if (!this.enabled) return {};
    
    const stats: Record<string, ReturnType<typeof PerformanceProfiler.getStats>> = {};
    
    for (const [label] of this.measurements) {
      stats[label] = this.getStats(label);
    }
    
    return stats;
  }

  static clear(label?: string): void {
    if (!this.enabled) return;
    
    if (label) {
      this.measurements.delete(label);
    } else {
      this.measurements.clear();
    }
  }

  static logStats(label?: string): void {
    if (!this.enabled) return;
    
    if (label) {
      const stats = this.getStats(label);
      if (stats) {
        console.log(`[Performance Stats] ${label}:`, stats);
      }
    } else {
      const allStats = this.getAllStats();
      console.table(allStats);
    }
  }
}

// Function wrapper for automatic performance measurement
export function measurePerformance<T extends (...args: any[]) => any>(
  fn: T,
  label: string
): T {
  return ((...args: Parameters<T>) => {
    PerformanceProfiler.start(label);
    const result = fn(...args);
    const duration = PerformanceProfiler.end(label);
    
    if (duration > 10) {
      console.warn(`[Performance] ${label} took ${duration.toFixed(2)}ms`);
    }
    
    return result;
  }) as T;
}

// Async function wrapper for performance measurement
export function measureAsyncPerformance<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  label: string
): T {
  return (async (...args: Parameters<T>) => {
    PerformanceProfiler.start(label);
    try {
      const result = await fn(...args);
      const duration = PerformanceProfiler.end(label);
      
      if (duration > 100) {
        console.warn(`[Performance] ${label} took ${duration.toFixed(2)}ms`);
      }
      
      return result;
    } catch (error) {
      PerformanceProfiler.end(label);
      throw error;
    }
  }) as T;
}

// Memory usage utilities
export class MemoryMonitor {
  private static enabled = process.env.NODE_ENV === 'development';

  static getCurrentUsage(): {
    usedJSHeapSize: number;
    totalJSHeapSize: number;
    jsHeapSizeLimit: number;
  } | null {
    if (!this.enabled || !('memory' in performance)) return null;
    
    const memory = (performance as any).memory;
    return {
      usedJSHeapSize: memory.usedJSHeapSize,
      totalJSHeapSize: memory.totalJSHeapSize,
      jsHeapSizeLimit: memory.jsHeapSizeLimit,
    };
  }

  static formatBytes(bytes: number): string {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${Math.round(bytes / Math.pow(1024, i) * 100) / 100} ${sizes[i]}`;
  }

  static logCurrentUsage(label?: string): void {
    if (!this.enabled) return;
    
    const usage = this.getCurrentUsage();
    if (!usage) return;
    
    const prefix = label ? `[Memory] ${label}:` : '[Memory]:';
    console.log(prefix, {
      used: this.formatBytes(usage.usedJSHeapSize),
      total: this.formatBytes(usage.totalJSHeapSize),
      limit: this.formatBytes(usage.jsHeapSizeLimit),
      usage: `${((usage.usedJSHeapSize / usage.totalJSHeapSize) * 100).toFixed(1)}%`,
    });
  }

  static checkMemoryLeak(threshold: number = 50 * 1024 * 1024): boolean {
    const usage = this.getCurrentUsage();
    if (!usage) return false;
    
    const isLeaking = usage.usedJSHeapSize > threshold;
    if (isLeaking) {
      console.warn(
        `[Memory Leak Warning] Used heap size (${this.formatBytes(usage.usedJSHeapSize)}) ` +
        `exceeds threshold (${this.formatBytes(threshold)})`
      );
    }
    
    return isLeaking;
  }
}

// Component render optimization utilities
export class RenderOptimizer {
  private static renderCounts: Map<string, number> = new Map();
  private static lastProps: Map<string, any> = new Map();

  static trackRender(componentName: string, props?: any): void {
    if (process.env.NODE_ENV !== 'development') return;
    
    const count = this.renderCounts.get(componentName) || 0;
    this.renderCounts.set(componentName, count + 1);
    
    if (props) {
      const lastPropsForComponent = this.lastProps.get(componentName);
      if (lastPropsForComponent) {
        const hasRealChange = this.hasPropsChanged(lastPropsForComponent, props);
        if (!hasRealChange) {
          console.warn(
            `[Render Optimization] ${componentName} re-rendered without prop changes. ` +
            `Total renders: ${count + 1}`
          );
        }
      }
      this.lastProps.set(componentName, { ...props });
    }
  }

  private static hasPropsChanged(oldProps: any, newProps: any): boolean {
    const oldKeys = Object.keys(oldProps);
    const newKeys = Object.keys(newProps);
    
    if (oldKeys.length !== newKeys.length) return true;
    
    return oldKeys.some(key => {
      const oldValue = oldProps[key];
      const newValue = newProps[key];
      
      // Handle functions
      if (typeof oldValue === 'function' && typeof newValue === 'function') {
        return oldValue !== newValue;
      }
      
      // Handle objects (shallow comparison)
      if (typeof oldValue === 'object' && typeof newValue === 'object') {
        if (oldValue === null || newValue === null) {
          return oldValue !== newValue;
        }
        
        const oldObjKeys = Object.keys(oldValue);
        const newObjKeys = Object.keys(newValue);
        
        if (oldObjKeys.length !== newObjKeys.length) return true;
        
        return oldObjKeys.some(objKey => oldValue[objKey] !== newValue[objKey]);
      }
      
      return oldValue !== newValue;
    });
  }

  static getRenderCount(componentName: string): number {
    return this.renderCounts.get(componentName) || 0;
  }

  static getAllRenderCounts(): Record<string, number> {
    return Object.fromEntries(this.renderCounts);
  }

  static clearRenderCounts(componentName?: string): void {
    if (componentName) {
      this.renderCounts.delete(componentName);
      this.lastProps.delete(componentName);
    } else {
      this.renderCounts.clear();
      this.lastProps.clear();
    }
  }
}

// Bundle size analysis utilities
export class BundleAnalyzer {
  static analyzeComponentSize(component: React.ComponentType): void {
    if (process.env.NODE_ENV !== 'development') return;
    
    const componentString = component.toString();
    const sizeInBytes = new Blob([componentString]).size;
    const sizeInKB = (sizeInBytes / 1024).toFixed(2);
    
    console.log(`[Bundle Size] ${component.name || 'Anonymous Component'}: ${sizeInKB}KB`);
    
    if (sizeInBytes > 10 * 1024) { // 10KB threshold
      console.warn(
        `[Bundle Size Warning] ${component.name || 'Anonymous Component'} ` +
        `is large (${sizeInKB}KB). Consider code splitting.`
      );
    }
  }

  static estimateRecipeListSize(recipes: Recipe[]): {
    totalSize: number;
    averageSize: number;
    formattedTotal: string;
    formattedAverage: string;
  } {
    if (recipes.length === 0) {
      return {
        totalSize: 0,
        averageSize: 0,
        formattedTotal: '0 Bytes',
        formattedAverage: '0 Bytes',
      };
    }
    
    const totalSize = recipes.reduce((total, recipe) => {
      const recipeString = JSON.stringify(recipe);
      return total + new Blob([recipeString]).size;
    }, 0);
    
    const averageSize = totalSize / recipes.length;
    
    return {
      totalSize,
      averageSize,
      formattedTotal: MemoryMonitor.formatBytes(totalSize),
      formattedAverage: MemoryMonitor.formatBytes(averageSize),
    };
  }
}

// Performance testing utilities
export class PerformanceTester {
  static async testRecipeListRendering(
    recipeCount: number,
    iterations: number = 10
  ): Promise<{
    averageTime: number;
    minTime: number;
    maxTime: number;
    totalTime: number;
  }> {
    if (process.env.NODE_ENV !== 'development') {
      throw new Error('Performance testing is only available in development mode');
    }
    
    const times: number[] = [];
    
    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();
      
      // Simulate recipe list rendering
      const mockRecipes = Array.from({ length: recipeCount }, (_, index) => ({
        id: `recipe-${index}`,
        name: `Recipe ${index}`,
        total_cost: Math.random() * 50,
        cost_per_serving: Math.random() * 5,
        servings: Math.floor(Math.random() * 12) + 1,
      }));
      
      // Simulate DOM operations
      await new Promise(resolve => setTimeout(resolve, 1));
      
      const endTime = performance.now();
      times.push(endTime - startTime);
    }
    
    const totalTime = times.reduce((sum, time) => sum + time, 0);
    const averageTime = totalTime / iterations;
    const minTime = Math.min(...times);
    const maxTime = Math.max(...times);
    
    return {
      averageTime,
      minTime,
      maxTime,
      totalTime,
    };
  }

  static async testCostCalculation(
    ingredientCount: number,
    iterations: number = 100
  ): Promise<{
    averageTime: number;
    minTime: number;
    maxTime: number;
    operationsPerSecond: number;
  }> {
    const times: number[] = [];
    
    const mockIngredients: RecipeFormIngredient[] = Array.from(
      { length: ingredientCount },
      (_, index) => ({
        ingredient_id: `ingredient-${index}`,
        quantity: Math.random() * 2,
        unit: 'kg',
        notes: '',
      })
    );
    
    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();
      
      // Simulate cost calculation
      let totalCost = 0;
      mockIngredients.forEach(ingredient => {
        const cost = ingredient.quantity * (Math.random() * 10 + 1);
        totalCost += cost;
      });
      
      const endTime = performance.now();
      times.push(endTime - startTime);
    }
    
    const totalTime = times.reduce((sum, time) => sum + time, 0);
    const averageTime = totalTime / iterations;
    const minTime = Math.min(...times);
    const maxTime = Math.max(...times);
    const operationsPerSecond = 1000 / averageTime;
    
    return {
      averageTime,
      minTime,
      maxTime,
      operationsPerSecond,
    };
  }
}

// Performance report generator
export class PerformanceReporter {
  static generateReport(): {
    performance: Record<string, ReturnType<typeof PerformanceProfiler.getStats>>;
    memory: ReturnType<typeof MemoryMonitor.getCurrentUsage>;
    renders: Record<string, number>;
    timestamp: string;
  } {
    return {
      performance: PerformanceProfiler.getAllStats(),
      memory: MemoryMonitor.getCurrentUsage(),
      renders: RenderOptimizer.getAllRenderCounts(),
      timestamp: new Date().toISOString(),
    };
  }

  static logReport(): void {
    if (process.env.NODE_ENV !== 'development') return;
    
    const report = this.generateReport();
    
    console.group('🚀 Performance Report');
    console.log('📊 Performance Measurements:', report.performance);
    console.log('💾 Memory Usage:', report.memory);
    console.log('🔄 Render Counts:', report.renders);
    console.log('⏰ Generated at:', report.timestamp);
    console.groupEnd();
  }

  static exportReport(): string {
    const report = this.generateReport();
    return JSON.stringify(report, null, 2);
  }
}

// Global performance monitoring setup
export const setupPerformanceMonitoring = (): void => {
  if (process.env.NODE_ENV !== 'development') return;
  
  // Monitor memory usage every 30 seconds
  setInterval(() => {
    MemoryMonitor.checkMemoryLeak();
  }, 30000);
  
  // Log performance report every 5 minutes
  setInterval(() => {
    PerformanceReporter.logReport();
  }, 300000);
  
  // Clear old measurements every 10 minutes
  setInterval(() => {
    PerformanceProfiler.clear();
    RenderOptimizer.clearRenderCounts();
  }, 600000);
  
  console.log('🚀 Performance monitoring enabled');
};