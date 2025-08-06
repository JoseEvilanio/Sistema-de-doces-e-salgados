// Hook for automatic retry functionality with exponential backoff
import { useState, useCallback, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

interface RetryOptions {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffFactor?: number;
  retryCondition?: (error: any) => boolean;
}

export const useRetryQuery = (
  queryKey: string[],
  options: RetryOptions = {}
) => {
  const {
    maxRetries = 3,
    initialDelay = 1000,
    maxDelay = 10000,
    backoffFactor = 2,
    retryCondition = () => true
  } = options;

  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const [lastError, setLastError] = useState<any>(null);

  const queryClient = useQueryClient();

  const calculateDelay = useCallback((attempt: number) => {
    const delay = initialDelay * Math.pow(backoffFactor, attempt);
    return Math.min(delay, maxDelay);
  }, [initialDelay, backoffFactor, maxDelay]);

  const retry = useCallback(async (error?: any) => {
    if (error) {
      setLastError(error);
    }

    if (retryCount >= maxRetries) {
      console.warn(`Max retries (${maxRetries}) reached for query:`, queryKey);
      return false;
    }

    if (lastError && !retryCondition(lastError)) {
      console.warn('Retry condition not met for error:', lastError);
      return false;
    }

    setIsRetrying(true);
    const delay = calculateDelay(retryCount);

    try {
      await new Promise(resolve => setTimeout(resolve, delay));
      
      // Invalidate and refetch the query
      await queryClient.invalidateQueries({ queryKey });
      
      setRetryCount(prev => prev + 1);
      setIsRetrying(false);
      
      return true;
    } catch (retryError) {
      setIsRetrying(false);
      setLastError(retryError);
      return false;
    }
  }, [retryCount, maxRetries, lastError, retryCondition, calculateDelay, queryClient, queryKey]);

  const reset = useCallback(() => {
    setRetryCount(0);
    setIsRetrying(false);
    setLastError(null);
  }, []);

  const canRetry = retryCount < maxRetries && !isRetrying;

  return {
    retry,
    reset,
    canRetry,
    isRetrying,
    retryCount,
    maxRetries,
    lastError,
    nextRetryDelay: canRetry ? calculateDelay(retryCount) : null
  };
};

// Hook específico para queries de receitas
export const useRecipesRetry = () => {
  return useRetryQuery(['recipes'], {
    maxRetries: 3,
    initialDelay: 2000,
    retryCondition: (error) => {
      // Retry apenas para erros de rede, não para erros de autenticação
      return !error?.message?.includes('auth') && 
             !error?.message?.includes('unauthorized');
    }
  });
};

// Hook específico para queries de custos
export const useCostRetry = () => {
  return useRetryQuery(['costs'], {
    maxRetries: 2,
    initialDelay: 1500,
    retryCondition: (error) => {
      // Retry para erros temporários
      return error?.message?.includes('network') || 
             error?.message?.includes('timeout') ||
             error?.code >= 500;
    }
  });
};