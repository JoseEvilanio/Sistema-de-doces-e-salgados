// Comprehensive feedback system for recipe operations
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  Info, 
  Clock,
  ChefHat,
  Calculator,
  Upload,
  Save,
  Trash2,
  Copy,
  Eye,
  Edit,
  RefreshCw,
  Wifi,
  WifiOff,
  AlertCircle,
  Loader2,
  X
} from 'lucide-react';
// Removed framer-motion dependency - using CSS transitions instead
import { useNotifications, NotificationType, NotificationCategory } from '@/hooks/useNotifications';
import { useRetryMechanism, RetryStatus } from '@/components/RetryMechanism';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Recipe operation types
export enum RecipeOperationType {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  DUPLICATE = 'DUPLICATE',
  VIEW = 'VIEW',
  SEARCH = 'SEARCH',
  FILTER = 'FILTER',
  COST_CALCULATE = 'COST_CALCULATE',
  IMAGE_UPLOAD = 'IMAGE_UPLOAD',
  EXPORT = 'EXPORT',
  IMPORT = 'IMPORT'
}

// Feedback state interface
export interface RecipeFeedbackState {
  operation: RecipeOperationType;
  status: 'idle' | 'loading' | 'success' | 'error' | 'warning';
  message: string;
  details?: string;
  progress?: number;
  timestamp: Date;
  metadata?: Record<string, any>;
  actions?: FeedbackAction[];
  dismissible?: boolean;
  autoHide?: boolean;
  duration?: number;
}

// Feedback action interface
export interface FeedbackAction {
  label: string;
  action: () => void;
  variant?: 'default' | 'outline' | 'destructive';
  icon?: React.ReactNode;
}

// Operation configurations
const OPERATION_CONFIGS = {
  [RecipeOperationType.CREATE]: {
    icon: ChefHat,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    loadingMessage: 'Criando receita...',
    successMessage: 'Receita criada com sucesso!',
    errorMessage: 'Erro ao criar receita'
  },
  [RecipeOperationType.UPDATE]: {
    icon: Edit,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    loadingMessage: 'Atualizando receita...',
    successMessage: 'Receita atualizada com sucesso!',
    errorMessage: 'Erro ao atualizar receita'
  },
  [RecipeOperationType.DELETE]: {
    icon: Trash2,
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    loadingMessage: 'Excluindo receita...',
    successMessage: 'Receita excluída com sucesso!',
    errorMessage: 'Erro ao excluir receita'
  },
  [RecipeOperationType.DUPLICATE]: {
    icon: Copy,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    loadingMessage: 'Duplicando receita...',
    successMessage: 'Receita duplicada com sucesso!',
    errorMessage: 'Erro ao duplicar receita'
  },
  [RecipeOperationType.COST_CALCULATE]: {
    icon: Calculator,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
    loadingMessage: 'Calculando custos...',
    successMessage: 'Custos calculados!',
    errorMessage: 'Erro no cálculo de custos'
  },
  [RecipeOperationType.IMAGE_UPLOAD]: {
    icon: Upload,
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
    borderColor: 'border-indigo-200',
    loadingMessage: 'Enviando imagem...',
    successMessage: 'Imagem enviada com sucesso!',
    errorMessage: 'Erro ao enviar imagem'
  }
};

// Hook for recipe feedback management
export const useRecipeFeedback = () => {
  const [feedbackStates, setFeedbackStates] = useState<Map<string, RecipeFeedbackState>>(new Map());
  const { showNotification } = useNotifications();

  // Start operation feedback
  const startOperation = useCallback((
    id: string,
    operation: RecipeOperationType,
    customMessage?: string,
    metadata?: Record<string, any>
  ) => {
    const config = OPERATION_CONFIGS[operation];
    const feedbackState: RecipeFeedbackState = {
      operation,
      status: 'loading',
      message: customMessage || config.loadingMessage,
      timestamp: new Date(),
      metadata,
      dismissible: false,
      autoHide: false
    };

    setFeedbackStates(prev => new Map(prev.set(id, feedbackState)));

    // Show notification for important operations
    if ([RecipeOperationType.CREATE, RecipeOperationType.UPDATE, RecipeOperationType.DELETE].includes(operation)) {
      showNotification(
        NotificationType.LOADING,
        'Processando',
        feedbackState.message
      );
    }
  }, [showNotification]);

  // Update operation progress
  const updateProgress = useCallback((id: string, progress: number, message?: string) => {
    setFeedbackStates(prev => {
      const current = prev.get(id);
      if (!current) return prev;

      const updated = {
        ...current,
        progress,
        message: message || current.message,
        timestamp: new Date()
      };

      return new Map(prev.set(id, updated));
    });
  }, []);

  // Complete operation successfully
  const completeOperation = useCallback((
    id: string,
    customMessage?: string,
    actions?: FeedbackAction[],
    metadata?: Record<string, any>
  ) => {
    setFeedbackStates(prev => {
      const current = prev.get(id);
      if (!current) return prev;

      const config = OPERATION_CONFIGS[current.operation];
      const updated: RecipeFeedbackState = {
        ...current,
        status: 'success',
        message: customMessage || config.successMessage,
        timestamp: new Date(),
        actions,
        metadata: { ...current.metadata, ...metadata },
        dismissible: true,
        autoHide: true,
        duration: 4000
      };

      return new Map(prev.set(id, updated));
    });

    // Show success notification
    const current = feedbackStates.get(id);
    if (current && [RecipeOperationType.CREATE, RecipeOperationType.UPDATE, RecipeOperationType.DELETE].includes(current.operation)) {
      showNotification(
        NotificationType.SUCCESS,
        'Sucesso',
        customMessage || OPERATION_CONFIGS[current.operation].successMessage
      );
    }

    // Auto-hide after duration
    setTimeout(() => {
      setFeedbackStates(prev => {
        const newMap = new Map(prev);
        newMap.delete(id);
        return newMap;
      });
    }, 4000);
  }, [feedbackStates, showNotification]);

  // Fail operation
  const failOperation = useCallback((
    id: string,
    error: Error,
    actions?: FeedbackAction[],
    metadata?: Record<string, any>
  ) => {
    setFeedbackStates(prev => {
      const current = prev.get(id);
      if (!current) return prev;

      const config = OPERATION_CONFIGS[current.operation];
      const updated: RecipeFeedbackState = {
        ...current,
        status: 'error',
        message: config.errorMessage,
        details: error.message,
        timestamp: new Date(),
        actions,
        metadata: { ...current.metadata, ...metadata },
        dismissible: true,
        autoHide: false
      };

      return new Map(prev.set(id, updated));
    });

    // Show error notification
    const current = feedbackStates.get(id);
    if (current) {
      showNotification(
        NotificationType.ERROR,
        'Erro',
        `${OPERATION_CONFIGS[current.operation].errorMessage}: ${error.message}`
      );
    }
  }, [feedbackStates, showNotification]);

  // Show warning
  const showWarning = useCallback((
    id: string,
    message: string,
    details?: string,
    actions?: FeedbackAction[]
  ) => {
    setFeedbackStates(prev => {
      const current = prev.get(id);
      if (!current) return prev;

      const updated: RecipeFeedbackState = {
        ...current,
        status: 'warning',
        message,
        details,
        timestamp: new Date(),
        actions,
        dismissible: true,
        autoHide: false
      };

      return new Map(prev.set(id, updated));
    });
  }, []);

  // Dismiss feedback
  const dismissFeedback = useCallback((id: string) => {
    setFeedbackStates(prev => {
      const newMap = new Map(prev);
      newMap.delete(id);
      return newMap;
    });
  }, []);

  // Clear all feedback
  const clearAllFeedback = useCallback(() => {
    setFeedbackStates(new Map());
  }, []);

  // Get feedback state
  const getFeedbackState = useCallback((id: string) => {
    return feedbackStates.get(id);
  }, [feedbackStates]);

  return {
    feedbackStates: Array.from(feedbackStates.values()),
    startOperation,
    updateProgress,
    completeOperation,
    failOperation,
    showWarning,
    dismissFeedback,
    clearAllFeedback,
    getFeedbackState
  };
};

// Feedback display component
interface RecipeFeedbackDisplayProps {
  feedbackState: RecipeFeedbackState;
  onDismiss?: () => void;
  className?: string;
}

export const RecipeFeedbackDisplay: React.FC<RecipeFeedbackDisplayProps> = ({
  feedbackState,
  onDismiss,
  className
}) => {
  const config = OPERATION_CONFIGS[feedbackState.operation];
  const Icon = config.icon;
  const timeAgo = formatDistanceToNow(feedbackState.timestamp, { addSuffix: true, locale: ptBR });

  const getStatusIcon = () => {
    switch (feedbackState.status) {
      case 'loading':
        return <Loader2 className="h-4 w-4 animate-spin" />;
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-orange-600" />;
      default:
        return <Info className="h-4 w-4 text-blue-600" />;
    }
  };

  const getStatusColor = () => {
    switch (feedbackState.status) {
      case 'success':
        return 'border-green-200 bg-green-50';
      case 'error':
        return 'border-red-200 bg-red-50';
      case 'warning':
        return 'border-orange-200 bg-orange-50';
      case 'loading':
        return 'border-blue-200 bg-blue-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  return (
    <div className={`${className} animate-in fade-in-0 slide-in-from-top-2 duration-300`}>
      <Card className={`${getStatusColor()} border-l-4`}>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            {/* Operation Icon */}
            <div className={`p-2 rounded-full ${config.bgColor}`}>
              <Icon className={`h-4 w-4 ${config.color}`} />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                {getStatusIcon()}
                <h4 className="font-medium text-sm">
                  {feedbackState.message}
                </h4>
                <Badge variant="outline" className="text-xs">
                  {feedbackState.operation.toLowerCase()}
                </Badge>
              </div>

              {feedbackState.details && (
                <p className="text-sm text-muted-foreground mb-2">
                  {feedbackState.details}
                </p>
              )}

              {feedbackState.progress !== undefined && (
                <div className="mb-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span>Progresso</span>
                    <span>{Math.round(feedbackState.progress)}%</span>
                  </div>
                  <Progress value={feedbackState.progress} className="h-2" />
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {timeAgo}
                </span>

                {feedbackState.actions && feedbackState.actions.length > 0 && (
                  <div className="flex gap-2">
                    {feedbackState.actions.map((action, index) => (
                      <Button
                        key={index}
                        size="sm"
                        variant={action.variant || 'outline'}
                        onClick={action.action}
                        className="text-xs"
                      >
                        {action.icon && <span className="mr-1">{action.icon}</span>}
                        {action.label}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Dismiss Button */}
            {feedbackState.dismissible && onDismiss && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onDismiss}
                className="h-6 w-6 p-0"
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Feedback panel for displaying all active feedback
interface RecipeFeedbackPanelProps {
  className?: string;
  maxItems?: number;
}

export const RecipeFeedbackPanel: React.FC<RecipeFeedbackPanelProps> = ({
  className,
  maxItems = 5
}) => {
  const { feedbackStates, dismissFeedback, clearAllFeedback } = useRecipeFeedback();

  if (feedbackStates.length === 0) return null;

  const displayedStates = feedbackStates.slice(0, maxItems);
  const hasMore = feedbackStates.length > maxItems;

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Operações Ativas</h3>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {feedbackStates.length}
          </Badge>
          {feedbackStates.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllFeedback}
              className="text-xs"
            >
              Limpar Tudo
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        {displayedStates.map((state, index) => (
          <RecipeFeedbackDisplay
            key={`${state.operation}-${state.timestamp.getTime()}`}
            feedbackState={state}
            onDismiss={() => dismissFeedback(`${state.operation}-${state.timestamp.getTime()}`)}
          />
        ))}
      </div>

      {hasMore && (
        <div className="text-center">
          <Button variant="outline" size="sm" className="text-xs">
            Ver mais {feedbackStates.length - maxItems} operações
          </Button>
        </div>
      )}
    </div>
  );
};

// Context-aware feedback for specific recipe operations
export const RecipeOperationFeedback: React.FC<{
  operation: RecipeOperationType;
  recipeName?: string;
  onRetry?: () => void;
  className?: string;
}> = ({ operation, recipeName, onRetry, className }) => {
  const { executeWithRetry, retryState } = useRetryMechanism(
    async () => {
      // This would be replaced with actual operation
      throw new Error('Operation failed');
    },
    'recipe-save'
  );

  const config = OPERATION_CONFIGS[operation];
  const Icon = config.icon;

  return (
    <div className={className}>
      <Alert className={config.bgColor}>
        <Icon className={`h-4 w-4 ${config.color}`} />
        <AlertDescription>
          <div className="space-y-2">
            <p className="font-medium">
              {config.loadingMessage}
              {recipeName && ` "${recipeName}"`}
            </p>
            
            {retryState.isRetrying && (
              <RetryStatus
                retryState={retryState}
                config={{
                  maxAttempts: 3,
                  strategy: 'EXPONENTIAL' as any,
                  baseDelay: 1000,
                  maxDelay: 10000,
                  backoffMultiplier: 2,
                  jitter: true,
                  retryableErrors: []
                }}
              />
            )}

            {onRetry && (
              <Button
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="mt-2"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Tentar Novamente
              </Button>
            )}
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
};