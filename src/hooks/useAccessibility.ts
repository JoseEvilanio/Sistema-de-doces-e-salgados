// Accessibility hooks for enhanced user experience
import { useEffect, useRef, useCallback, useState } from 'react';
import { 
  AriaLiveRegion, 
  FocusManager, 
  KeyboardNavigation,
  ScreenReaderUtils 
} from '@/utils/accessibilityUtils';

// Hook for managing ARIA live announcements
export const useAriaLive = () => {
  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    AriaLiveRegion.announce(message, priority);
  }, []);

  const announceRecipeAction = useCallback((action: string, recipeName: string) => {
    AriaLiveRegion.announceRecipeAction(action, recipeName);
  }, []);

  const announceFormValidation = useCallback((errors: Record<string, string>) => {
    AriaLiveRegion.announceFormValidation(errors);
  }, []);

  const announceLoadingState = useCallback((isLoading: boolean, context?: string) => {
    AriaLiveRegion.announceLoadingState(isLoading, context);
  }, []);

  return {
    announce,
    announceRecipeAction,
    announceFormValidation,
    announceLoadingState,
  };
};

// Hook for managing focus
export const useFocusManagement = () => {
  const saveFocus = useCallback(() => {
    FocusManager.saveFocus();
  }, []);

  const restoreFocus = useCallback(() => {
    FocusManager.restoreFocus();
  }, []);

  const focusFirstError = useCallback((formElement: HTMLElement) => {
    FocusManager.focusFirstError(formElement);
  }, []);

  const trapFocus = useCallback((element: HTMLElement) => {
    FocusManager.trapFocus(element);
  }, []);

  const releaseFocusTrap = useCallback(() => {
    FocusManager.releaseFocusTrap();
  }, []);

  return {
    saveFocus,
    restoreFocus,
    focusFirstError,
    trapFocus,
    releaseFocusTrap,
  };
};

// Hook for keyboard navigation
export const useKeyboardNavigation = (
  items: HTMLElement[],
  orientation: 'horizontal' | 'vertical' | 'both' = 'both'
) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    KeyboardNavigation.handleArrowNavigation(
      event,
      items,
      currentIndex,
      setCurrentIndex,
      orientation
    );
  }, [items, currentIndex, orientation]);

  useEffect(() => {
    const currentItem = items[currentIndex];
    if (currentItem) {
      currentItem.addEventListener('keydown', handleKeyDown);
      return () => currentItem.removeEventListener('keydown', handleKeyDown);
    }
  }, [items, currentIndex, handleKeyDown]);

  return {
    currentIndex,
    setCurrentIndex,
    handleKeyDown,
  };
};

// Hook for grid navigation
export const useGridNavigation = (
  items: HTMLElement[],
  columnsPerRow: number
) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    KeyboardNavigation.handleGridNavigation(
      event,
      items,
      currentIndex,
      columnsPerRow,
      setCurrentIndex
    );
  }, [items, currentIndex, columnsPerRow]);

  useEffect(() => {
    const currentItem = items[currentIndex];
    if (currentItem) {
      currentItem.addEventListener('keydown', handleKeyDown);
      return () => currentItem.removeEventListener('keydown', handleKeyDown);
    }
  }, [items, currentIndex, handleKeyDown]);

  return {
    currentIndex,
    setCurrentIndex,
    handleKeyDown,
  };
};

// Hook for managing modal accessibility
export const useModalAccessibility = (isOpen: boolean, modalTitle: string) => {
  const modalRef = useRef<HTMLElement>(null);
  const { trapFocus, releaseFocusTrap, saveFocus, restoreFocus } = useFocusManagement();
  const { announce } = useAriaLive();

  useEffect(() => {
    if (isOpen) {
      saveFocus();
      announce(`Modal aberto: ${modalTitle}`, 'polite');
      
      if (modalRef.current) {
        trapFocus(modalRef.current);
      }

      // Prevent body scroll
      document.body.style.overflow = 'hidden';
    } else {
      releaseFocusTrap();
      restoreFocus();
      announce('Modal fechado', 'polite');
      
      // Restore body scroll
      document.body.style.overflow = '';
    }

    return () => {
      if (isOpen) {
        document.body.style.overflow = '';
      }
    };
  }, [isOpen, modalTitle, trapFocus, releaseFocusTrap, saveFocus, restoreFocus, announce]);

  return { modalRef };
};

// Hook for form accessibility
export const useFormAccessibility = (
  errors: Record<string, string>,
  isSubmitting: boolean
) => {
  const formRef = useRef<HTMLFormElement>(null);
  const { focusFirstError } = useFocusManagement();
  const { announceFormValidation, announceLoadingState } = useAriaLive();

  // Announce validation errors
  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      announceFormValidation(errors);
      
      if (formRef.current) {
        focusFirstError(formRef.current);
      }
    }
  }, [errors, announceFormValidation, focusFirstError]);

  // Announce loading state
  useEffect(() => {
    announceLoadingState(isSubmitting, 'formulário');
  }, [isSubmitting, announceLoadingState]);

  return { formRef };
};

// Hook for skip links
export const useSkipLinks = () => {
  const skipLinksRef = useRef<HTMLElement>(null);

  const addSkipLink = useCallback((target: string, label: string) => {
    if (!skipLinksRef.current) return;

    const skipLink = document.createElement('a');
    skipLink.href = `#${target}`;
    skipLink.textContent = label;
    skipLink.className = 'sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-brown-warm text-white px-4 py-2 rounded z-50';
    
    skipLink.addEventListener('click', (e) => {
      e.preventDefault();
      const targetElement = document.getElementById(target);
      if (targetElement) {
        targetElement.focus();
        targetElement.scrollIntoView({ behavior: 'smooth' });
      }
    });

    skipLinksRef.current.appendChild(skipLink);
  }, []);

  useEffect(() => {
    // Add common skip links
    addSkipLink('main-content', 'Pular para o conteúdo principal');
    addSkipLink('navigation', 'Pular para a navegação');
    addSkipLink('search', 'Pular para a busca');
  }, [addSkipLink]);

  return { skipLinksRef };
};

// Hook for reduced motion preferences
export const useReducedMotion = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReducedMotion;
};

// Hook for high contrast preferences
export const useHighContrast = () => {
  const [prefersHighContrast, setPrefersHighContrast] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-contrast: high)');
    setPrefersHighContrast(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersHighContrast(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersHighContrast;
};

// Hook for screen reader detection
export const useScreenReader = () => {
  const [isScreenReader, setIsScreenReader] = useState(false);

  useEffect(() => {
    // Detect screen reader by checking for specific user agents or accessibility APIs
    const userAgent = navigator.userAgent.toLowerCase();
    const hasScreenReader = 
      userAgent.includes('nvda') ||
      userAgent.includes('jaws') ||
      userAgent.includes('dragon') ||
      userAgent.includes('voiceover') ||
      // Check for Windows Narrator
      userAgent.includes('narrator') ||
      // Check for accessibility APIs
      'speechSynthesis' in window;

    setIsScreenReader(hasScreenReader);
  }, []);

  return isScreenReader;
};

// Hook for managing roving tabindex
export const useRovingTabIndex = (items: HTMLElement[], currentIndex: number) => {
  useEffect(() => {
    items.forEach((item, index) => {
      if (index === currentIndex) {
        item.setAttribute('tabindex', '0');
        item.setAttribute('aria-selected', 'true');
      } else {
        item.setAttribute('tabindex', '-1');
        item.setAttribute('aria-selected', 'false');
      }
    });
  }, [items, currentIndex]);
};

// Hook for managing ARIA expanded state
export const useAriaExpanded = (isExpanded: boolean) => {
  const triggerRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (triggerRef.current) {
      triggerRef.current.setAttribute('aria-expanded', isExpanded.toString());
    }

    if (contentRef.current) {
      if (isExpanded) {
        contentRef.current.removeAttribute('hidden');
      } else {
        contentRef.current.setAttribute('hidden', '');
      }
    }
  }, [isExpanded]);

  return { triggerRef, contentRef };
};

// Hook for managing live regions
export const useLiveRegion = (message: string, priority: 'polite' | 'assertive' = 'polite') => {
  const regionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (regionRef.current && message) {
      regionRef.current.textContent = message;
    }
  }, [message]);

  const createLiveRegion = useCallback(() => {
    const region = document.createElement('div');
    region.setAttribute('aria-live', priority);
    region.setAttribute('aria-atomic', 'true');
    region.className = 'sr-only';
    return region;
  }, [priority]);

  return { regionRef, createLiveRegion };
};

// Hook for managing focus visible
export const useFocusVisible = () => {
  const [isFocusVisible, setIsFocusVisible] = useState(false);
  const elementRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    let hadKeyboardEvent = false;

    const onKeyDown = () => {
      hadKeyboardEvent = true;
    };

    const onFocus = () => {
      if (hadKeyboardEvent) {
        setIsFocusVisible(true);
      }
    };

    const onBlur = () => {
      setIsFocusVisible(false);
      hadKeyboardEvent = false;
    };

    const onMouseDown = () => {
      hadKeyboardEvent = false;
    };

    document.addEventListener('keydown', onKeyDown);
    element.addEventListener('focus', onFocus);
    element.addEventListener('blur', onBlur);
    element.addEventListener('mousedown', onMouseDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      element.removeEventListener('focus', onFocus);
      element.removeEventListener('blur', onBlur);
      element.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  return { isFocusVisible, elementRef };
};

// Hook for managing accessible descriptions
export const useAccessibleDescription = (
  type: 'recipe' | 'ingredient-list' | 'form-progress' | 'pagination' | 'sort' | 'filter',
  data: any
) => {
  const description = useMemo(() => {
    switch (type) {
      case 'recipe':
        return ScreenReaderUtils.generateRecipeDescription(data);
      case 'ingredient-list':
        return ScreenReaderUtils.generateIngredientListDescription(data);
      case 'form-progress':
        return ScreenReaderUtils.generateFormProgressDescription(
          data.completedFields,
          data.totalFields,
          data.errors
        );
      case 'pagination':
        return ScreenReaderUtils.generatePaginationDescription(
          data.currentPage,
          data.totalPages,
          data.totalItems
        );
      case 'sort':
        return ScreenReaderUtils.generateSortDescription(data.sortBy, data.sortOrder);
      case 'filter':
        return ScreenReaderUtils.generateFilterDescription(data);
      default:
        return '';
    }
  }, [type, data]);

  return description;
};

// Hook for managing color contrast
export const useColorContrast = (foreground: string, background: string) => {
  const [contrastRatio, setContrastRatio] = useState(0);
  const [meetsWCAGAA, setMeetsWCAGAA] = useState(false);
  const [meetsWCAGAAA, setMeetsWCAGAAA] = useState(false);

  useEffect(() => {
    import('@/utils/accessibilityUtils').then(({ ColorContrastUtils }) => {
      const ratio = ColorContrastUtils.getContrastRatio(foreground, background);
      setContrastRatio(ratio);
      setMeetsWCAGAA(ColorContrastUtils.meetsWCAGAA(foreground, background));
      setMeetsWCAGAAA(ColorContrastUtils.meetsWCAGAAA(foreground, background));
    });
  }, [foreground, background]);

  return {
    contrastRatio,
    meetsWCAGAA,
    meetsWCAGAAA,
  };
};