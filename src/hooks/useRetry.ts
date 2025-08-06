// Hook for managing retry operations with exponential backoff
import { useState, useCallback, useRef } from 'react';
import { useErrorHandling } from './useErrorHandling';

interface RetryConfig {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffFactor?: number;
  retryCondition?: (error: any, attempt: number) => boolean;
  onRetry?: (attempt: number, error: any) => void;
  onMaxRetriesReached?: (error: any) => void;
}

interface RetryState {
  isRetrying: boolean;
  attempt: number;
  lastError: any;
  canRetry: boolean;
}

const DEFAULT_CONFIG: Required<RetryConfig> = {
  maxRetries: 3,
  initialDelay: 1000,
  maxDelay: 10000,
  backoffFactor: 2,
  retryCondition: (error: any, attempt: number) => {
    // Default: retry on network errors and server errors
    const isNetworkError = error?.code === 'NETWORK_ERROR' || 
                          error?.message?.includes('fetch') ||
                          error?.message?.includes('network');
    const isServerError = error?.status >= 500 && error?.status < 600;
    const isTimeoutError = error?.message?.includes('timeout');
    
    return (isNetworkError || isServerError || isTimeoutError) && attempt <= 3;
  },
  onRetry: () => {},
  onMaxRetriesReached: () => {}
};

export const useRetry = (config: RetryConfig = {}) => {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  const { handleError } = useErrorHandling();
  
  const [retryState, setRetryState] = useState<RetryState>({
    isRetrying: false,
    attempt: 0,
    lastError: null,
    canRetry: false
  });

  const timeoutRef = useRef<NodeJS.Timeout>();

  const calculateDelay = useCallback((attempt: number): number => {
    const delay = finalConfig.initialDelay * Math.pow(finalConfig.backoffFactor, attempt - 1);
    return Math.min(delay, finalConfig.maxDelay);
  }, [finalConfig.initialDelay, finalConfig.backoffFactor, finalConfig.maxDelay]);

  const executeWithRetry = useCallback(async <T>(
    operation: () => Promise<T>,
    context?: string
  ): Promise<T | undefined> => {
    let lastError: any;
    
    setRetryState({
      isRetrying: true,
      attempt: 0,
      lastError: null,
      canRetry: false
    });

    for (let attempt = 1; attempt <= finalConfig.maxRetries + 1; attempt++) {
      try {
        setRetryState(prev => ({ ...prev, attempt }));
        
        const result = await operation();
        
        // Success - reset state
        setRetryState({
          isRetrying: false,
          attempt: 0,
          lastError: null,
          canRetry: false
        });
        
        return result;
      } catch (error) {
        lastError = error;
        
        setRetryState(prev => ({ 
          ...prev, 
          lastError: error,
          canRetry: finalConfig.retryCondition(error, attempt)
        }));

        // Check if we should retry
        const shouldRetry = attempt <= finalConfig.maxRetries && 
                           finalConfig.retryCondition(error, attempt);

        if (!shouldRetry) {
          // Max retries reached or error not retryable
          setRetryState(prev => ({ ...prev, isRetrying: false }));
          
          if (attempt > finalConfig.maxRetries) {
            finalConfig.onMaxRetriesReached(error);
            handleError(error, `${context} (máximo de tentativas atingido)`);
          } else {
            handleError(error, context);
          }
          
          return undefined;
        }

        // Notify about retry
        finalConfig.onRetry(attempt, error);

        // Wait before retrying (except for the last attempt)
        if (attempt <= finalConfig.maxRetries) {
          const delay = calculateDelay(attempt);
          await new Promise(resolve => {
            timeoutRef.current = setTimeout(resolve, delay);
          });
        }
      }
    }

    setRetryState(prev => ({ ...prev, isRetrying: false }));
    return undefined;
  }, [finalConfig, handleError, calculateDelay]);

  const manualRetry = useCallback(async <T>(
    operation: () => Promise<T>,
    context?: string
  ): Promise<T | undefined> => {
    if (retryState.isRetrying) {
      return undefined;
    }

    return executeWithRetry(operation, context);
  }, [executeWithRetry, retryState.isRetrying]);

  const cancelRetry = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    setRetryState({
      isRetrying: false,
      attempt: 0,
      lastError: null,
      canRetry: false
    });
  }, []);

  const reset = useCallback(() => {
    cancelRetry();
  }, [cancelRetry]);

  return {
    executeWithRetry,
    manualRetry,
    cancelRetry,
    reset,
    retryState,
    config: finalConfig
  };
};

// Specialized hook for recipe operations
export const useRecipeRetry = () => {
  const recipeRetryConfig: RetryConfig = {
    maxRetries: 2,
    initialDelay: 1500,
    retryCondition: (error: any, attempt: number) => {
      // Retry on network errors and server errors, but not on validation errors
      const isNetworkError = error?.code === 'NETWORK_ERROR' || 
                            error?.message?.includes('fetch');
      const isServerError = error?.status >= 500;
      const isValidationError = error?.status === 400 || 
                               error?.message?.includes('validation');
      
      return !isValidationError && (isNetworkError || isServerError) && attempt <= 2;
    },
    onRetry: (attempt: number, error: any) => {
      console.log(`Tentando novamente operação de receita (tentativa ${attempt}):`, error);
    }
  };

  return useRetry(recipeRetryConfig);
};

// Hook for handling offline/online retry
export const useOfflineRetry = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingOperations, setPendingOperations] = useState<Array<{
    id: string;
    operation: () => Promise<any>;
    context: string;
  }>>([]);

  const { executeWithRetry } = useRetry({
    maxRetries: 1,
    retryCondition: () => navigator.onLine
  });

  // Listen for online/offline events
  useState(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Retry pending operations when back online
      retryPendingOperations();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  });

  const addPendingOperation = useCallback((
    operation: () => Promise<any>,
    context: string
  ) => {
    const id = Date.now().toString();
    setPendingOperations(prev => [...prev, { id, operation, context }]);
    return id;
  }, []);

  const removePendingOperation = useCallback((id: string) => {
    setPendingOperations(prev => prev.filter(op => op.id !== id));
  }, []);

  const retryPendingOperations = useCallback(async () => {
    if (!isOnline || pendingOperations.length === 0) {
      return;
    }

    const operations = [...pendingOperations];
    setPendingOperations([]);

    for (const { id, operation, context } of operations) {
      try {
        await executeWithRetry(operation, `${context} (operação pendente)`);
      } catch (error) {
        console.error(`Failed to retry pending operation ${id}:`, error);
        // Re-add to pending if still failing
        setPendingOperations(prev => [...prev, { id, operation, context }]);
      }
    }
  }, [isOnline, pendingOperations, executeWithRetry]);

  const executeWithOfflineSupport = useCallback(async <T>(
    operation: () => Promise<T>,
    context: string
  ): Promise<T | undefined> => {
    if (!isOnline) {
      addPendingOperation(operation, context);
      throw new Error('Operação adicionada à fila. Será executada quando a conexão for restaurada.');
    }

    try {
      return await executeWithRetry(operation, context);
    } catch (error) {
      // If operation fails and we're still online, add to pending for later retry
      if (navigator.onLine) {
        addPendingOperation(operation, context);
      }
      throw error;
    }
  }, [isOnline, addPendingOperation, executeWithRetry]);

  return {
    isOnline,
    pendingOperations: pendingOperations.length,
    executeWithOfflineSupport,
    retryPendingOperations,
    addPendingOperation,
    removePendingOperation
  };
};