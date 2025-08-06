// Advanced retry mechanism with exponential backoff and user feedback
import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  RefreshCw, 
  AlertTriangle, 
  Clock, 
  Wifi, 
  WifiOff,
  CheckCircle,
  XCircle,
  Pause,
  Play,
  Settings
} from 'lucide-react';
import { useNotifications, NotificationType } from '@/hooks/useNotifications';
// Removed framer-motion dependency - using CSS transitions instead

// Retry strategy types
export enum RetryStrategy {
  IMMEDIATE = 'IMMEDIATE',
  LINEAR = 'LINEAR',
  EXPONENTIAL = 'EXPONENTIAL',
  FIBONACCI = 'FIBONACCI',
  CUSTOM = 'CUSTOM'
}

// Error types that can be retried
export enum RetryableErrorType {
  NETWORK = 'NETWORK',
  TIMEOUT = 'TIMEOUT',
  SERVER_ERROR = 'SERVER_ERROR',
  RATE_LIMIT = 'RATE_LIMIT',
  TEMPORARY = 'TEMPORARY',
  UNKNOWN = 'UNKNOWN'
}

// Retry configuration
export interface RetryConfig {
  maxAttempts: number;
  strategy: RetryStrategy;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  jitter: boolean;
  retryableErrors: RetryableErrorType[];
  onRetry?: (attempt: number, error: Error) => void;
  onMaxAttemptsReached?: (error: Error) => void;
  onSuccess?: () => void;
}

// Default retry configurations for different operations
const DEFAULT_RETRY_CONFIGS: Record<string, RetryConfig> = {
  'recipe-fetch': {
    maxAttempts: 3,
    strategy: RetryStrategy.EXPONENTIAL,
    baseDelay: 1000,
    maxDelay: 10000,
    backoffMultiplier: 2,
    jitter: true,
    retryableErrors: [RetryableErrorType.NETWORK, RetryableErrorType.TIMEOUT, RetryableErrorType.SERVER_ERROR]
  },
  'recipe-save': {
    maxAttempts: 5,
    strategy: RetryStrategy.EXPONENTIAL,
    baseDelay: 2000,
    maxDelay: 30000,
    backoffMultiplier: 1.5,
    jitter: true,
    retryableErrors: [RetryableErrorType.NETWORK, RetryableErrorType.TIMEOUT, RetryableErrorType.SERVER_ERROR, RetryableErrorType.TEMPORARY]
  },
  'image-upload': {
    maxAttempts: 3,
    strategy: RetryStrategy.LINEAR,
    baseDelay: 3000,
    maxDelay: 15000,
    backoffMultiplier: 1,
    jitter: false,
    retryableErrors: [RetryableErrorType.NETWORK, RetryableErrorType.TIMEOUT]
  },
  'cost-calculation': {
    maxAttempts: 2,
    strategy: RetryStrategy.IMMEDIATE,
    baseDelay: 500,
    maxDelay: 2000,
    backoffMultiplier: 1,
    jitter: false,
    retryableErrors: [RetryableErrorType.TEMPORARY, RetryableErrorType.UNKNOWN]
  }
};

// Retry state interface
interface RetryState {
  isRetrying: boolean;
  currentAttempt: number;
  nextRetryIn: number;
  lastError: Error | null;
  isPaused: boolean;
  totalElapsed: number;
}

// Hook for retry mechanism
export const useRetryMechanism = (
  operation: () => Promise<any>,
  configKey: string = 'default',
  customConfig?: Partial<RetryConfig>
) => {
  const { showNotification } = useNotifications();
  const [retryState, setRetryState] = useState<RetryState>({
    isRetrying: false,
    currentAttempt: 0,
    nextRetryIn: 0,
    lastError: null,
    isPaused: false,
    totalElapsed: 0
  });

  const config: RetryConfig = {
    ...DEFAULT_RETRY_CONFIGS[configKey] || DEFAULT_RETRY_CONFIGS['recipe-fetch'],
    ...customConfig
  };

  const calculateDelay = useCallback((attempt: number): number => {
    let delay: number;

    switch (config.strategy) {
      case RetryStrategy.IMMEDIATE:
        delay = 0;
        break;
      case RetryStrategy.LINEAR:
        delay = config.baseDelay * attempt;
        break;
      case RetryStrategy.EXPONENTIAL:
        delay = config.baseDelay * Math.pow(config.backoffMultiplier, attempt - 1);
        break;
      case RetryStrategy.FIBONACCI:
        const fib = (n: number): number => n <= 1 ? n : fib(n - 1) + fib(n - 2);
        delay = config.baseDelay * fib(attempt);
        break;
      default:
        delay = config.baseDelay;
    }

    // Apply jitter if enabled
    if (config.jitter) {
      delay = delay * (0.5 + Math.random() * 0.5);
    }

    return Math.min(delay, config.maxDelay);
  }, [config]);

  const isRetryableError = useCallback((error: Error): RetryableErrorType | null => {
    // Network errors
    if (error.message.includes('fetch') || error.message.includes('network')) {
      return RetryableErrorType.NETWORK;
    }

    // Timeout errors
    if (error.message.includes('timeout') || error.name === 'TimeoutError') {
      return RetryableErrorType.TIMEOUT;
    }

    // Server errors (5xx)
    if (error.message.includes('500') || error.message.includes('502') || error.message.includes('503')) {
      return RetryableErrorType.SERVER_ERROR;
    }

    // Rate limit errors
    if (error.message.includes('429') || error.message.includes('rate limit')) {
      return RetryableErrorType.RATE_LIMIT;
    }

    // Temporary errors
    if (error.message.includes('temporary') || error.message.includes('unavailable')) {
      return RetryableErrorType.TEMPORARY;
    }

    return RetryableErrorType.UNKNOWN;
  }, []);

  const executeWithRetry = useCallback(async (): Promise<any> => {
    const startTime = Date.now();
    let lastError: Error;

    setRetryState(prev => ({
      ...prev,
      isRetrying: true,
      currentAttempt: 0,
      totalElapsed: 0
    }));

    for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
      try {
        setRetryState(prev => ({
          ...prev,
          currentAttempt: attempt,
          totalElapsed: Date.now() - startTime
        }));

        const result = await operation();
        
        // Success
        setRetryState(prev => ({
          ...prev,
          isRetrying: false,
          lastError: null
        }));

        config.onSuccess?.();
        
        if (attempt > 1) {
          showNotification(
            NotificationType.SUCCESS,
            'Operação Bem-sucedida',
            `Operação concluída após ${attempt} tentativa(s)`
          );
        }

        return result;
      } catch (error) {
        lastError = error as Error;
        const errorType = isRetryableError(lastError);

        setRetryState(prev => ({
          ...prev,
          lastError,
          totalElapsed: Date.now() - startTime
        }));

        // Check if error is retryable
        if (!errorType || !config.retryableErrors.includes(errorType)) {
          setRetryState(prev => ({ ...prev, isRetrying: false }));
          throw lastError;
        }

        // Check if we've reached max attempts
        if (attempt >= config.maxAttempts) {
          setRetryState(prev => ({ ...prev, isRetrying: false }));
          config.onMaxAttemptsReached?.(lastError);
          
          showNotification(
            NotificationType.ERROR,
            'Operação Falhou',
            `Falha após ${config.maxAttempts} tentativas. ${lastError.message}`
          );
          
          throw lastError;
        }

        // Calculate delay for next attempt
        const delay = calculateDelay(attempt);
        config.onRetry?.(attempt, lastError);

        // Show retry notification
        showNotification(
          NotificationType.WARNING,
          'Tentando Novamente',
          `Tentativa ${attempt} falhou. Tentando novamente em ${Math.round(delay / 1000)}s...`
        );

        // Wait before next attempt with countdown
        if (delay > 0) {
          setRetryState(prev => ({ ...prev, nextRetryIn: delay }));
          
          const countdownInterval = setInterval(() => {
            setRetryState(prev => {
              const newCountdown = Math.max(0, prev.nextRetryIn - 100);
              if (newCountdown === 0) {
                clearInterval(countdownInterval);
              }
              return { ...prev, nextRetryIn: newCountdown };
            });
          }, 100);

          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError!;
  }, [operation, config, calculateDelay, isRetryableError, showNotification]);

  const pauseRetry = useCallback(() => {
    setRetryState(prev => ({ ...prev, isPaused: true }));
  }, []);

  const resumeRetry = useCallback(() => {
    setRetryState(prev => ({ ...prev, isPaused: false }));
  }, []);

  const cancelRetry = useCallback(() => {
    setRetryState({
      isRetrying: false,
      currentAttempt: 0,
      nextRetryIn: 0,
      lastError: null,
      isPaused: false,
      totalElapsed: 0
    });
  }, []);

  return {
    executeWithRetry,
    retryState,
    pauseRetry,
    resumeRetry,
    cancelRetry,
    config
  };
};

// Retry status component
interface RetryStatusProps {
  retryState: RetryState;
  config: RetryConfig;
  onPause?: () => void;
  onResume?: () => void;
  onCancel?: () => void;
  className?: string;
}

export const RetryStatus: React.FC<RetryStatusProps> = ({
  retryState,
  config,
  onPause,
  onResume,
  onCancel,
  className
}) => {
  const { isRetrying, currentAttempt, nextRetryIn, lastError, isPaused, totalElapsed } = retryState;

  if (!isRetrying && !lastError) return null;

  const progress = (currentAttempt / config.maxAttempts) * 100;
  const nextRetryInSeconds = Math.ceil(nextRetryIn / 1000);
  const totalElapsedSeconds = Math.round(totalElapsed / 1000);

  return (
    <div className={`${className} animate-in fade-in-0 slide-in-from-top-2 duration-300`}>
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                {isRetrying ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin text-orange-600" />
                    Tentando Novamente
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-red-600" />
                    Operação Falhou
                  </>
                )}
              </CardTitle>
              
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  {currentAttempt}/{config.maxAttempts}
                </Badge>
                
                {isRetrying && (
                  <div className="flex gap-1">
                    {isPaused ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={onResume}
                        className="h-6 w-6 p-0"
                      >
                        <Play className="h-3 w-3" />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={onPause}
                        className="h-6 w-6 p-0"
                      >
                        <Pause className="h-3 w-3" />
                      </Button>
                    )}
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={onCancel}
                      className="h-6 w-6 p-0"
                    >
                      <XCircle className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="pt-0 space-y-3">
            {lastError && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  {lastError.message}
                </AlertDescription>
              </Alert>
            )}

            {isRetrying && (
              <>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Progresso das Tentativas</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>

                {nextRetryIn > 0 && (
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>
                      Próxima tentativa em {nextRetryInSeconds}s
                      {isPaused && ' (pausado)'}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Estratégia: {config.strategy.toLowerCase()}</span>
                  <span>Tempo decorrido: {totalElapsedSeconds}s</span>
                </div>
              </>
            )}

            {!isRetrying && lastError && (
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-3">
                  A operação falhou após {config.maxAttempts} tentativas
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.location.reload()}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Recarregar Página
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
    </div>
  );
};

// Network status indicator
export const NetworkStatusIndicator: React.FC<{ className?: string }> = ({ className }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [wasOffline, setWasOffline] = useState(false);
  const { showNotification } = useNotifications();

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (wasOffline) {
        showNotification(
          NotificationType.SUCCESS,
          'Conexão Restaurada',
          'Você está online novamente. As funcionalidades foram restauradas.'
        );
        setWasOffline(false);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      setWasOffline(true);
      showNotification(
        NotificationType.WARNING,
        'Sem Conexão',
        'Você está offline. Algumas funcionalidades podem não estar disponíveis.'
      );
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [wasOffline, showNotification]);

  if (isOnline) return null;

  return (
    <div className={`fixed top-16 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in-0 slide-in-from-top-2 duration-300 ${className}`}>
      <Alert className="bg-orange-50 border-orange-200">
        <WifiOff className="h-4 w-4 text-orange-600" />
        <AlertDescription className="flex items-center gap-2">
          <span className="text-orange-800">Sem conexão com a internet</span>
          <Badge variant="outline" className="text-xs">
            Modo Offline
          </Badge>
        </AlertDescription>
      </Alert>
    </div>
  );
};