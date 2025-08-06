// Hook for managing intelligent loading states with skeleton screens
import { useState, useEffect, useCallback, useRef } from 'react';

// Loading state types
export enum LoadingType {
  SKELETON = 'SKELETON',
  SPINNER = 'SPINNER',
  PROGRESS = 'PROGRESS',
  SHIMMER = 'SHIMMER',
  PULSE = 'PULSE'
}

// Loading context for different operations
export enum LoadingContext {
  PAGE_LOAD = 'PAGE_LOAD',
  DATA_FETCH = 'DATA_FETCH',
  FORM_SUBMIT = 'FORM_SUBMIT',
  FILE_UPLOAD = 'FILE_UPLOAD',
  SEARCH = 'SEARCH',
  FILTER = 'FILTER',
  NAVIGATION = 'NAVIGATION',
  REFRESH = 'REFRESH'
}

// Loading state interface
export interface LoadingState {
  id: string;
  isLoading: boolean;
  type: LoadingType;
  context: LoadingContext;
  message?: string;
  progress?: number;
  startTime: Date;
  minDuration?: number;
  timeout?: number;
  metadata?: Record<string, any>;
}

// Loading configuration
interface LoadingConfig {
  type?: LoadingType;
  context?: LoadingContext;
  message?: string;
  minDuration?: number;
  timeout?: number;
  showSkeletonAfter?: number;
  metadata?: Record<string, any>;
}

// Default configurations for different contexts
const DEFAULT_CONFIGS: Record<LoadingContext, Partial<LoadingConfig>> = {
  [LoadingContext.PAGE_LOAD]: {
    type: LoadingType.SKELETON,
    minDuration: 300,
    showSkeletonAfter: 100,
    timeout: 30000
  },
  [LoadingContext.DATA_FETCH]: {
    type: LoadingType.SKELETON,
    minDuration: 200,
    showSkeletonAfter: 150,
    timeout: 15000
  },
  [LoadingContext.FORM_SUBMIT]: {
    type: LoadingType.SPINNER,
    minDuration: 500,
    timeout: 30000
  },
  [LoadingContext.FILE_UPLOAD]: {
    type: LoadingType.PROGRESS,
    minDuration: 1000,
    timeout: 300000 // 5 minutes
  },
  [LoadingContext.SEARCH]: {
    type: LoadingType.SHIMMER,
    minDuration: 100,
    showSkeletonAfter: 300,
    timeout: 10000
  },
  [LoadingContext.FILTER]: {
    type: LoadingType.SHIMMER,
    minDuration: 100,
    showSkeletonAfter: 200,
    timeout: 5000
  },
  [LoadingContext.NAVIGATION]: {
    type: LoadingType.PULSE,
    minDuration: 150,
    timeout: 10000
  },
  [LoadingContext.REFRESH]: {
    type: LoadingType.SPINNER,
    minDuration: 300,
    timeout: 15000
  }
};

// Main loading states hook
export const useLoadingStates = () => {
  const [loadingStates, setLoadingStates] = useState<Map<string, LoadingState>>(new Map());
  const timeoutsRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const minDurationTimeoutsRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  // Start loading state
  const startLoading = useCallback((
    id: string,
    config: LoadingConfig = {}
  ): LoadingState => {
    const context = config.context || LoadingContext.DATA_FETCH;
    const defaultConfig = DEFAULT_CONFIGS[context];
    const finalConfig = { ...defaultConfig, ...config };

    const loadingState: LoadingState = {
      id,
      isLoading: true,
      type: finalConfig.type || LoadingType.SKELETON,
      context,
      message: finalConfig.message,
      progress: 0,
      startTime: new Date(),
      minDuration: finalConfig.minDuration,
      timeout: finalConfig.timeout,
      metadata: finalConfig.metadata
    };

    setLoadingStates(prev => new Map(prev.set(id, loadingState)));

    // Set timeout if specified
    if (finalConfig.timeout) {
      const timeoutId = setTimeout(() => {
        stopLoading(id, 'timeout');
      }, finalConfig.timeout);
      
      timeoutsRef.current.set(id, timeoutId);
    }

    return loadingState;
  }, []);

  // Stop loading state
  const stopLoading = useCallback((
    id: string,
    reason: 'success' | 'error' | 'timeout' | 'cancelled' = 'success'
  ) => {
    const currentState = loadingStates.get(id);
    if (!currentState) return;

    const elapsed = Date.now() - currentState.startTime.getTime();
    const minDuration = currentState.minDuration || 0;

    const finishLoading = () => {
      setLoadingStates(prev => {
        const newMap = new Map(prev);
        newMap.delete(id);
        return newMap;
      });

      // Clear timeouts
      const timeoutId = timeoutsRef.current.get(id);
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutsRef.current.delete(id);
      }

      const minDurationTimeoutId = minDurationTimeoutsRef.current.get(id);
      if (minDurationTimeoutId) {
        clearTimeout(minDurationTimeoutId);
        minDurationTimeoutsRef.current.delete(id);
      }
    };

    // Ensure minimum duration is respected
    if (elapsed < minDuration) {
      const remainingTime = minDuration - elapsed;
      const minDurationTimeoutId = setTimeout(finishLoading, remainingTime);
      minDurationTimeoutsRef.current.set(id, minDurationTimeoutId);
    } else {
      finishLoading();
    }
  }, [loadingStates]);

  // Update loading progress
  const updateProgress = useCallback((id: string, progress: number, message?: string) => {
    setLoadingStates(prev => {
      const current = prev.get(id);
      if (!current) return prev;

      const updated = {
        ...current,
        progress: Math.max(0, Math.min(100, progress)),
        message: message || current.message
      };

      return new Map(prev.set(id, updated));
    });
  }, []);

  // Update loading message
  const updateMessage = useCallback((id: string, message: string) => {
    setLoadingStates(prev => {
      const current = prev.get(id);
      if (!current) return prev;

      const updated = { ...current, message };
      return new Map(prev.set(id, updated));
    });
  }, []);

  // Check if specific loading state exists
  const isLoading = useCallback((id: string): boolean => {
    return loadingStates.has(id);
  }, [loadingStates]);

  // Get loading state
  const getLoadingState = useCallback((id: string): LoadingState | undefined => {
    return loadingStates.get(id);
  }, [loadingStates]);

  // Get all loading states by context
  const getLoadingStatesByContext = useCallback((context: LoadingContext): LoadingState[] => {
    return Array.from(loadingStates.values()).filter(state => state.context === context);
  }, [loadingStates]);

  // Check if any loading state exists
  const hasAnyLoading = useCallback((): boolean => {
    return loadingStates.size > 0;
  }, [loadingStates]);

  // Clear all loading states
  const clearAllLoading = useCallback(() => {
    // Clear all timeouts
    timeoutsRef.current.forEach(timeout => clearTimeout(timeout));
    minDurationTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
    
    timeoutsRef.current.clear();
    minDurationTimeoutsRef.current.clear();
    setLoadingStates(new Map());
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearAllLoading();
    };
  }, [clearAllLoading]);

  return {
    // State
    loadingStates: Array.from(loadingStates.values()),
    
    // Actions
    startLoading,
    stopLoading,
    updateProgress,
    updateMessage,
    
    // Queries
    isLoading,
    getLoadingState,
    getLoadingStatesByContext,
    hasAnyLoading,
    
    // Utilities
    clearAllLoading,
    
    // Constants
    LoadingType,
    LoadingContext
  };
};

// Specialized hook for recipe operations
export const useRecipeLoadingStates = () => {
  const {
    startLoading,
    stopLoading,
    updateProgress,
    updateMessage,
    isLoading,
    getLoadingState
  } = useLoadingStates();

  // Recipe list loading
  const startRecipeListLoading = useCallback(() => {
    return startLoading('recipe-list', {
      context: LoadingContext.DATA_FETCH,
      type: LoadingType.SKELETON,
      message: 'Carregando receitas...',
      minDuration: 300
    });
  }, [startLoading]);

  const stopRecipeListLoading = useCallback((reason?: 'success' | 'error') => {
    stopLoading('recipe-list', reason);
  }, [stopLoading]);

  // Recipe details loading
  const startRecipeDetailsLoading = useCallback((recipeId: string) => {
    return startLoading(`recipe-details-${recipeId}`, {
      context: LoadingContext.DATA_FETCH,
      type: LoadingType.SKELETON,
      message: 'Carregando detalhes da receita...',
      minDuration: 200
    });
  }, [startLoading]);

  const stopRecipeDetailsLoading = useCallback((recipeId: string, reason?: 'success' | 'error') => {
    stopLoading(`recipe-details-${recipeId}`, reason);
  }, [stopLoading]);

  // Recipe form loading
  const startRecipeFormLoading = useCallback((operation: 'create' | 'update') => {
    return startLoading(`recipe-form-${operation}`, {
      context: LoadingContext.FORM_SUBMIT,
      type: LoadingType.SPINNER,
      message: operation === 'create' ? 'Criando receita...' : 'Atualizando receita...',
      minDuration: 500
    });
  }, [startLoading]);

  const stopRecipeFormLoading = useCallback((operation: 'create' | 'update', reason?: 'success' | 'error') => {
    stopLoading(`recipe-form-${operation}`, reason);
  }, [stopLoading]);

  // Recipe search loading
  const startRecipeSearchLoading = useCallback(() => {
    return startLoading('recipe-search', {
      context: LoadingContext.SEARCH,
      type: LoadingType.SHIMMER,
      message: 'Buscando receitas...',
      minDuration: 150
    });
  }, [startLoading]);

  const stopRecipeSearchLoading = useCallback((reason?: 'success' | 'error') => {
    stopLoading('recipe-search', reason);
  }, [stopLoading]);

  // Recipe deletion loading
  const startRecipeDeletionLoading = useCallback((recipeId: string) => {
    return startLoading(`recipe-delete-${recipeId}`, {
      context: LoadingContext.FORM_SUBMIT,
      type: LoadingType.SPINNER,
      message: 'Excluindo receita...',
      minDuration: 300
    });
  }, [startLoading]);

  const stopRecipeDeletionLoading = useCallback((recipeId: string, reason?: 'success' | 'error') => {
    stopLoading(`recipe-delete-${recipeId}`, reason);
  }, [stopLoading]);

  // Recipe duplication loading
  const startRecipeDuplicationLoading = useCallback((recipeId: string) => {
    return startLoading(`recipe-duplicate-${recipeId}`, {
      context: LoadingContext.FORM_SUBMIT,
      type: LoadingType.SPINNER,
      message: 'Duplicando receita...',
      minDuration: 400
    });
  }, [startLoading]);

  const stopRecipeDuplicationLoading = useCallback((recipeId: string, reason?: 'success' | 'error') => {
    stopLoading(`recipe-duplicate-${recipeId}`, reason);
  }, [stopLoading]);

  // Image upload loading
  const startImageUploadLoading = useCallback((fileName: string) => {
    return startLoading(`image-upload-${fileName}`, {
      context: LoadingContext.FILE_UPLOAD,
      type: LoadingType.PROGRESS,
      message: `Enviando ${fileName}...`,
      minDuration: 500
    });
  }, [startLoading]);

  const updateImageUploadProgress = useCallback((fileName: string, progress: number) => {
    updateProgress(`image-upload-${fileName}`, progress, `Enviando ${fileName}... ${Math.round(progress)}%`);
  }, [updateProgress]);

  const stopImageUploadLoading = useCallback((fileName: string, reason?: 'success' | 'error') => {
    stopLoading(`image-upload-${fileName}`, reason);
  }, [stopLoading]);

  // Cost calculation loading
  const startCostCalculationLoading = useCallback(() => {
    return startLoading('cost-calculation', {
      context: LoadingContext.DATA_FETCH,
      type: LoadingType.PULSE,
      message: 'Calculando custos...',
      minDuration: 200
    });
  }, [startLoading]);

  const stopCostCalculationLoading = useCallback((reason?: 'success' | 'error') => {
    stopLoading('cost-calculation', reason);
  }, [stopLoading]);

  return {
    // Recipe list
    startRecipeListLoading,
    stopRecipeListLoading,
    isRecipeListLoading: () => isLoading('recipe-list'),

    // Recipe details
    startRecipeDetailsLoading,
    stopRecipeDetailsLoading,
    isRecipeDetailsLoading: (recipeId: string) => isLoading(`recipe-details-${recipeId}`),

    // Recipe form
    startRecipeFormLoading,
    stopRecipeFormLoading,
    isRecipeFormLoading: (operation: 'create' | 'update') => isLoading(`recipe-form-${operation}`),

    // Recipe search
    startRecipeSearchLoading,
    stopRecipeSearchLoading,
    isRecipeSearchLoading: () => isLoading('recipe-search'),

    // Recipe deletion
    startRecipeDeletionLoading,
    stopRecipeDeletionLoading,
    isRecipeDeletionLoading: (recipeId: string) => isLoading(`recipe-delete-${recipeId}`),

    // Recipe duplication
    startRecipeDuplicationLoading,
    stopRecipeDuplicationLoading,
    isRecipeDuplicationLoading: (recipeId: string) => isLoading(`recipe-duplicate-${recipeId}`),

    // Image upload
    startImageUploadLoading,
    updateImageUploadProgress,
    stopImageUploadLoading,
    isImageUploadLoading: (fileName: string) => isLoading(`image-upload-${fileName}`),

    // Cost calculation
    startCostCalculationLoading,
    stopCostCalculationLoading,
    isCostCalculationLoading: () => isLoading('cost-calculation'),

    // General utilities
    getLoadingState,
    updateMessage
  };
};