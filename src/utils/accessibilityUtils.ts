// Accessibility utilities for enhanced user experience
import { Recipe, RecipeFormIngredient } from '@/types/recipe';

// ARIA live region manager for dynamic announcements
export class AriaLiveRegion {
  private static politeRegion: HTMLElement | null = null;
  private static assertiveRegion: HTMLElement | null = null;

  static init(): void {
    if (typeof window === 'undefined') return;

    // Create polite live region
    if (!this.politeRegion) {
      this.politeRegion = document.createElement('div');
      this.politeRegion.setAttribute('aria-live', 'polite');
      this.politeRegion.setAttribute('aria-atomic', 'true');
      this.politeRegion.className = 'sr-only';
      this.politeRegion.id = 'aria-live-polite';
      document.body.appendChild(this.politeRegion);
    }

    // Create assertive live region
    if (!this.assertiveRegion) {
      this.assertiveRegion = document.createElement('div');
      this.assertiveRegion.setAttribute('aria-live', 'assertive');
      this.assertiveRegion.setAttribute('aria-atomic', 'true');
      this.assertiveRegion.className = 'sr-only';
      this.assertiveRegion.id = 'aria-live-assertive';
      document.body.appendChild(this.assertiveRegion);
    }
  }

  static announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
    if (typeof window === 'undefined') return;

    this.init();

    const region = priority === 'assertive' ? this.assertiveRegion : this.politeRegion;
    if (region) {
      // Clear previous message
      region.textContent = '';
      
      // Set new message after a brief delay to ensure screen readers pick it up
      setTimeout(() => {
        region.textContent = message;
      }, 100);

      // Clear message after announcement
      setTimeout(() => {
        region.textContent = '';
      }, 3000);
    }
  }

  static announceRecipeAction(action: string, recipeName: string): void {
    const messages = {
      view: `Abrindo receita: ${recipeName}`,
      edit: `Editando receita: ${recipeName}`,
      duplicate: `Duplicando receita: ${recipeName}`,
      delete: `Excluindo receita: ${recipeName}`,
      favorite: `Adicionando ${recipeName} aos favoritos`,
      unfavorite: `Removendo ${recipeName} dos favoritos`,
    };

    const message = messages[action as keyof typeof messages] || `Ação realizada em: ${recipeName}`;
    this.announce(message);
  }

  static announceFormValidation(errors: Record<string, string>): void {
    const errorCount = Object.keys(errors).length;
    if (errorCount === 0) {
      this.announce('Formulário válido. Pronto para enviar.', 'polite');
    } else {
      const message = errorCount === 1 
        ? 'Há 1 erro no formulário. Verifique os campos destacados.'
        : `Há ${errorCount} erros no formulário. Verifique os campos destacados.`;
      this.announce(message, 'assertive');
    }
  }

  static announceLoadingState(isLoading: boolean, context: string = ''): void {
    if (isLoading) {
      this.announce(`Carregando${context ? ` ${context}` : ''}...`, 'polite');
    } else {
      this.announce(`${context ? context : 'Conteúdo'} carregado.`, 'polite');
    }
  }

  static cleanup(): void {
    if (this.politeRegion) {
      document.body.removeChild(this.politeRegion);
      this.politeRegion = null;
    }
    if (this.assertiveRegion) {
      document.body.removeChild(this.assertiveRegion);
      this.assertiveRegion = null;
    }
  }
}

// Focus management utilities
export class FocusManager {
  private static focusStack: HTMLElement[] = [];
  private static trapStack: { element: HTMLElement; restoreFocus: HTMLElement | null }[] = [];

  static saveFocus(): void {
    const activeElement = document.activeElement as HTMLElement;
    if (activeElement && activeElement !== document.body) {
      this.focusStack.push(activeElement);
    }
  }

  static restoreFocus(): void {
    const lastFocused = this.focusStack.pop();
    if (lastFocused && document.contains(lastFocused)) {
      lastFocused.focus();
    }
  }

  static focusFirstError(formElement: HTMLElement): void {
    const firstError = formElement.querySelector('[aria-invalid="true"]') as HTMLElement;
    if (firstError) {
      firstError.focus();
      firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  static trapFocus(element: HTMLElement): void {
    const previouslyFocused = document.activeElement as HTMLElement;
    this.trapStack.push({ element, restoreFocus: previouslyFocused });

    const focusableElements = this.getFocusableElements(element);
    if (focusableElements.length === 0) return;

    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements[focusableElements.length - 1];

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstFocusable) {
          e.preventDefault();
          lastFocusable.focus();
        }
      } else {
        if (document.activeElement === lastFocusable) {
          e.preventDefault();
          firstFocusable.focus();
        }
      }
    };

    element.addEventListener('keydown', handleKeyDown);
    firstFocusable.focus();

    // Store cleanup function
    (element as any)._focusTrapCleanup = () => {
      element.removeEventListener('keydown', handleKeyDown);
    };
  }

  static releaseFocusTrap(): void {
    const trap = this.trapStack.pop();
    if (trap) {
      const cleanup = (trap.element as any)._focusTrapCleanup;
      if (cleanup) {
        cleanup();
        delete (trap.element as any)._focusTrapCleanup;
      }

      if (trap.restoreFocus && document.contains(trap.restoreFocus)) {
        trap.restoreFocus.focus();
      }
    }
  }

  private static getFocusableElements(element: HTMLElement): HTMLElement[] {
    const focusableSelectors = [
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      'a[href]',
      '[tabindex]:not([tabindex="-1"])',
      '[contenteditable="true"]'
    ].join(', ');

    return Array.from(element.querySelectorAll(focusableSelectors))
      .filter(el => {
        const element = el as HTMLElement;
        return element.offsetWidth > 0 && 
               element.offsetHeight > 0 && 
               !element.hidden &&
               window.getComputedStyle(element).visibility !== 'hidden';
      }) as HTMLElement[];
  }

  static announcePageChange(pageName: string): void {
    AriaLiveRegion.announce(`Navegando para ${pageName}`, 'polite');
  }

  static announceModalOpen(modalTitle: string): void {
    AriaLiveRegion.announce(`Modal aberto: ${modalTitle}`, 'polite');
  }

  static announceModalClose(): void {
    AriaLiveRegion.announce('Modal fechado', 'polite');
  }
}

// Keyboard navigation utilities
export class KeyboardNavigation {
  static handleArrowNavigation(
    event: KeyboardEvent,
    items: HTMLElement[],
    currentIndex: number,
    onIndexChange: (index: number) => void,
    orientation: 'horizontal' | 'vertical' | 'both' = 'both'
  ): void {
    const { key } = event;
    let newIndex = currentIndex;

    switch (key) {
      case 'ArrowUp':
        if (orientation === 'vertical' || orientation === 'both') {
          event.preventDefault();
          newIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
        }
        break;
      case 'ArrowDown':
        if (orientation === 'vertical' || orientation === 'both') {
          event.preventDefault();
          newIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
        }
        break;
      case 'ArrowLeft':
        if (orientation === 'horizontal' || orientation === 'both') {
          event.preventDefault();
          newIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
        }
        break;
      case 'ArrowRight':
        if (orientation === 'horizontal' || orientation === 'both') {
          event.preventDefault();
          newIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
        }
        break;
      case 'Home':
        event.preventDefault();
        newIndex = 0;
        break;
      case 'End':
        event.preventDefault();
        newIndex = items.length - 1;
        break;
    }

    if (newIndex !== currentIndex) {
      onIndexChange(newIndex);
      items[newIndex]?.focus();
    }
  }

  static handleGridNavigation(
    event: KeyboardEvent,
    items: HTMLElement[],
    currentIndex: number,
    columnsPerRow: number,
    onIndexChange: (index: number) => void
  ): void {
    const { key } = event;
    const totalItems = items.length;
    const currentRow = Math.floor(currentIndex / columnsPerRow);
    const currentCol = currentIndex % columnsPerRow;
    let newIndex = currentIndex;

    switch (key) {
      case 'ArrowUp':
        event.preventDefault();
        if (currentRow > 0) {
          newIndex = (currentRow - 1) * columnsPerRow + currentCol;
        } else {
          // Wrap to bottom row
          const lastRow = Math.floor((totalItems - 1) / columnsPerRow);
          newIndex = Math.min(lastRow * columnsPerRow + currentCol, totalItems - 1);
        }
        break;
      case 'ArrowDown':
        event.preventDefault();
        const nextRowIndex = (currentRow + 1) * columnsPerRow + currentCol;
        if (nextRowIndex < totalItems) {
          newIndex = nextRowIndex;
        } else {
          // Wrap to top row
          newIndex = currentCol;
        }
        break;
      case 'ArrowLeft':
        event.preventDefault();
        newIndex = currentIndex > 0 ? currentIndex - 1 : totalItems - 1;
        break;
      case 'ArrowRight':
        event.preventDefault();
        newIndex = currentIndex < totalItems - 1 ? currentIndex + 1 : 0;
        break;
      case 'Home':
        event.preventDefault();
        newIndex = 0;
        break;
      case 'End':
        event.preventDefault();
        newIndex = totalItems - 1;
        break;
    }

    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < totalItems) {
      onIndexChange(newIndex);
      items[newIndex]?.focus();
    }
  }
}

// Screen reader utilities
export class ScreenReaderUtils {
  static generateRecipeDescription(recipe: Recipe): string {
    const parts = [];
    
    parts.push(`Receita: ${recipe.name}`);
    
    if (recipe.description) {
      parts.push(recipe.description);
    }
    
    parts.push(`Serve ${recipe.servings} porções`);
    
    if (recipe.category?.name) {
      parts.push(`Categoria: ${recipe.category.name}`);
    }
    
    if (recipe.difficulty) {
      const difficultyLabels = {
        facil: 'Fácil',
        medio: 'Médio',
        dificil: 'Difícil'
      };
      parts.push(`Dificuldade: ${difficultyLabels[recipe.difficulty]}`);
    }
    
    const totalTime = (recipe.prep_time || 0) + (recipe.cook_time || 0);
    if (totalTime > 0) {
      parts.push(`Tempo total: ${totalTime} minutos`);
    }
    
    parts.push(`Custo total: R$ ${recipe.total_cost.toFixed(2)}`);
    parts.push(`Custo por porção: R$ ${recipe.cost_per_serving.toFixed(2)}`);
    
    return parts.join('. ') + '.';
  }

  static generateIngredientListDescription(ingredients: RecipeFormIngredient[]): string {
    if (ingredients.length === 0) {
      return 'Nenhum ingrediente adicionado.';
    }
    
    const count = ingredients.length;
    const countText = count === 1 ? '1 ingrediente' : `${count} ingredientes`;
    
    return `Lista com ${countText}. Use as setas para navegar entre os ingredientes.`;
  }

  static generateFormProgressDescription(
    completedFields: number,
    totalFields: number,
    errors: Record<string, string>
  ): string {
    const progress = Math.round((completedFields / totalFields) * 100);
    const errorCount = Object.keys(errors).length;
    
    let description = `Progresso do formulário: ${progress}% completo. `;
    description += `${completedFields} de ${totalFields} campos preenchidos.`;
    
    if (errorCount > 0) {
      description += ` ${errorCount === 1 ? 'Há 1 erro' : `Há ${errorCount} erros`} que precisa${errorCount === 1 ? '' : 'm'} ser corrigido${errorCount === 1 ? '' : 's'}.`;
    }
    
    return description;
  }

  static generatePaginationDescription(
    currentPage: number,
    totalPages: number,
    totalItems: number
  ): string {
    return `Página ${currentPage} de ${totalPages}. Total de ${totalItems} itens.`;
  }

  static generateSortDescription(sortBy: string, sortOrder: 'asc' | 'desc'): string {
    const orderText = sortOrder === 'asc' ? 'crescente' : 'decrescente';
    return `Ordenado por ${sortBy} em ordem ${orderText}.`;
  }

  static generateFilterDescription(filters: Record<string, any>): string {
    const activeFilters = Object.keys(filters).filter(key => filters[key]);
    
    if (activeFilters.length === 0) {
      return 'Nenhum filtro ativo.';
    }
    
    const count = activeFilters.length;
    return `${count === 1 ? '1 filtro ativo' : `${count} filtros ativos`}.`;
  }
}

// Color contrast utilities
export class ColorContrastUtils {
  static getContrastRatio(color1: string, color2: string): number {
    const rgb1 = this.hexToRgb(color1);
    const rgb2 = this.hexToRgb(color2);
    
    if (!rgb1 || !rgb2) return 0;
    
    const l1 = this.getLuminance(rgb1);
    const l2 = this.getLuminance(rgb2);
    
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    
    return (lighter + 0.05) / (darker + 0.05);
  }

  static meetsWCAGAA(foreground: string, background: string): boolean {
    return this.getContrastRatio(foreground, background) >= 4.5;
  }

  static meetsWCAGAAA(foreground: string, background: string): boolean {
    return this.getContrastRatio(foreground, background) >= 7;
  }

  private static hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  }

  private static getLuminance(rgb: { r: number; g: number; b: number }): number {
    const { r, g, b } = rgb;
    
    const [rs, gs, bs] = [r, g, b].map(c => {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  }

  static suggestBetterColor(
    originalColor: string,
    backgroundColor: string,
    targetRatio: number = 4.5
  ): string {
    const bgRgb = this.hexToRgb(backgroundColor);
    if (!bgRgb) return originalColor;
    
    const bgLuminance = this.getLuminance(bgRgb);
    
    // Determine if we need a lighter or darker color
    const needsLighter = bgLuminance < 0.5;
    
    // Binary search for the right luminance
    let low = 0;
    let high = 1;
    let bestColor = originalColor;
    
    for (let i = 0; i < 20; i++) {
      const mid = (low + high) / 2;
      const testColor = needsLighter 
        ? this.rgbToHex({ r: Math.round(mid * 255), g: Math.round(mid * 255), b: Math.round(mid * 255) })
        : this.rgbToHex({ r: Math.round((1 - mid) * 255), g: Math.round((1 - mid) * 255), b: Math.round((1 - mid) * 255) });
      
      const ratio = this.getContrastRatio(testColor, backgroundColor);
      
      if (ratio >= targetRatio) {
        bestColor = testColor;
        if (needsLighter) {
          high = mid;
        } else {
          low = mid;
        }
      } else {
        if (needsLighter) {
          low = mid;
        } else {
          high = mid;
        }
      }
    }
    
    return bestColor;
  }

  private static rgbToHex(rgb: { r: number; g: number; b: number }): string {
    return `#${((1 << 24) + (rgb.r << 16) + (rgb.g << 8) + rgb.b).toString(16).slice(1)}`;
  }
}

// Accessibility testing utilities
export class AccessibilityTester {
  static testComponent(element: HTMLElement): {
    issues: Array<{ type: string; message: string; severity: 'error' | 'warning' }>;
    score: number;
  } {
    const issues: Array<{ type: string; message: string; severity: 'error' | 'warning' }> = [];
    
    // Test for missing alt text on images
    const images = element.querySelectorAll('img');
    images.forEach((img, index) => {
      if (!img.alt && !img.getAttribute('aria-label')) {
        issues.push({
          type: 'missing-alt-text',
          message: `Imagem ${index + 1} não possui texto alternativo`,
          severity: 'error'
        });
      }
    });
    
    // Test for missing form labels
    const inputs = element.querySelectorAll('input, select, textarea');
    inputs.forEach((input, index) => {
      const hasLabel = input.id && element.querySelector(`label[for="${input.id}"]`);
      const hasAriaLabel = input.getAttribute('aria-label');
      const hasAriaLabelledBy = input.getAttribute('aria-labelledby');
      
      if (!hasLabel && !hasAriaLabel && !hasAriaLabelledBy) {
        issues.push({
          type: 'missing-label',
          message: `Campo de formulário ${index + 1} não possui rótulo acessível`,
          severity: 'error'
        });
      }
    });
    
    // Test for missing heading hierarchy
    const headings = Array.from(element.querySelectorAll('h1, h2, h3, h4, h5, h6'));
    let lastLevel = 0;
    headings.forEach((heading, index) => {
      const level = parseInt(heading.tagName.charAt(1));
      if (index === 0 && level !== 1) {
        issues.push({
          type: 'heading-hierarchy',
          message: 'Primeiro cabeçalho deve ser h1',
          severity: 'warning'
        });
      } else if (level > lastLevel + 1) {
        issues.push({
          type: 'heading-hierarchy',
          message: `Cabeçalho h${level} pula níveis na hierarquia`,
          severity: 'warning'
        });
      }
      lastLevel = level;
    });
    
    // Test for missing focus indicators
    const focusableElements = element.querySelectorAll('button, input, select, textarea, a[href]');
    focusableElements.forEach((el, index) => {
      const styles = window.getComputedStyle(el, ':focus');
      if (styles.outline === 'none' && !styles.boxShadow.includes('inset')) {
        issues.push({
          type: 'missing-focus-indicator',
          message: `Elemento focalizável ${index + 1} não possui indicador de foco visível`,
          severity: 'warning'
        });
      }
    });
    
    // Calculate score
    const errorCount = issues.filter(issue => issue.severity === 'error').length;
    const warningCount = issues.filter(issue => issue.severity === 'warning').length;
    const totalElements = element.querySelectorAll('*').length;
    
    const score = Math.max(0, 100 - (errorCount * 10) - (warningCount * 5));
    
    return { issues, score };
  }

  static generateAccessibilityReport(element: HTMLElement): string {
    const { issues, score } = this.testComponent(element);
    
    let report = `Relatório de Acessibilidade\n`;
    report += `Pontuação: ${score}/100\n\n`;
    
    if (issues.length === 0) {
      report += 'Nenhum problema de acessibilidade encontrado!\n';
    } else {
      report += `Problemas encontrados (${issues.length}):\n\n`;
      
      const errors = issues.filter(issue => issue.severity === 'error');
      const warnings = issues.filter(issue => issue.severity === 'warning');
      
      if (errors.length > 0) {
        report += `Erros (${errors.length}):\n`;
        errors.forEach((error, index) => {
          report += `${index + 1}. ${error.message}\n`;
        });
        report += '\n';
      }
      
      if (warnings.length > 0) {
        report += `Avisos (${warnings.length}):\n`;
        warnings.forEach((warning, index) => {
          report += `${index + 1}. ${warning.message}\n`;
        });
      }
    }
    
    return report;
  }
}

// Initialize accessibility utilities
export const initializeAccessibility = (): void => {
  if (typeof window === 'undefined') return;
  
  // Initialize ARIA live regions
  AriaLiveRegion.init();
  
  // Add global keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // Skip to main content (Alt + M)
    if (e.altKey && e.key === 'm') {
      e.preventDefault();
      const mainContent = document.getElementById('main-content') || document.querySelector('main');
      if (mainContent) {
        (mainContent as HTMLElement).focus();
        mainContent.scrollIntoView({ behavior: 'smooth' });
      }
    }
    
    // Focus search (Alt + /)
    if (e.altKey && e.key === '/') {
      e.preventDefault();
      const searchInput = document.querySelector('input[type="search"], input[placeholder*="buscar" i]') as HTMLElement;
      if (searchInput) {
        searchInput.focus();
      }
    }
  });
  
  // Cleanup on page unload
  window.addEventListener('beforeunload', () => {
    AriaLiveRegion.cleanup();
  });
  
  console.log('🔍 Accessibility utilities initialized');
};