// Comprehensive error handling hook for recipe operations
import { useCallback } from 'react';
import { toast } from 'sonner';

// Error types for better categorization
export enum ErrorType {
  NETWORK = 'NETWORK',
  VALIDATION = 'VALIDATION',
  AUTHENTICATION = 'AUTHENTICATION',
  AUTHORIZATION = 'AUTHORIZATION',
  NOT_FOUND = 'NOT_FOUND',
  CONFLICT = 'CONFLICT',
  SERVER = 'SERVER',
  UNKNOWN = 'UNKNOWN'
}

// Error severity levels
export enum ErrorSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

// Structured error interface
export interface AppError {
  type: ErrorType;
  severity: ErrorSeverity;
  message: string;
  originalError?: Error;
  context?: string;
  timestamp: Date;
  userMessage: string;
  retryable: boolean;
  actionRequired?: string;
}

// Error messages in Portuguese
const ERROR_MESSAGES = {
  [ErrorType.NETWORK]: {
    user: 'Problema de conexão. Verifique sua internet e tente novamente.',
    action: 'Tentar novamente'
  },
  [ErrorType.VALIDATION]: {
    user: 'Dados inválidos. Verifique os campos obrigatórios.',
    action: 'Corrigir dados'
  },
  [ErrorType.AUTHENTICATION]: {
    user: 'Sessão expirada. Faça login novamente.',
    action: 'Fazer login'
  },
  [ErrorType.AUTHORIZATION]: {
    user: 'Você não tem permissão para esta ação.',
    action: 'Verificar permissões'
  },
  [ErrorType.NOT_FOUND]: {
    user: 'Item não encontrado. Pode ter sido removido.',
    action: 'Atualizar lista'
  },
  [ErrorType.CONFLICT]: {
    user: 'Conflito de dados. Outro usuário pode ter modificado este item.',
    action: 'Recarregar dados'
  },
  [ErrorType.SERVER]: {
    user: 'Erro interno do servidor. Tente novamente em alguns minutos.',
    action: 'Tentar mais tarde'
  },
  [ErrorType.UNKNOWN]: {
    user: 'Erro inesperado. Nossa equipe foi notificada.',
    action: 'Reportar problema'
  }
};

// Recipe-specific error contexts
export const RECIPE_CONTEXTS = {
  CREATE: 'Criação de receita',
  UPDATE: 'Atualização de receita',
  DELETE: 'Exclusão de receita',
  FETCH: 'Carregamento de receita',
  DUPLICATE: 'Duplicação de receita',
  COST_CALCULATION: 'Cálculo de custos',
  INGREDIENT_MANAGEMENT: 'Gerenciamento de ingredientes',
  CATEGORY_MANAGEMENT: 'Gerenciamento de categorias',
  IMAGE_UPLOAD: 'Upload de imagem',
  PDF_EXPORT: 'Exportação de PDF'
};

// Function to categorize errors
const categorizeError = (error: any): { type: ErrorType; severity: ErrorSeverity } => {
  // Network errors
  if (error?.code === 'NETWORK_ERROR' || error?.message?.includes('fetch')) {
    return { type: ErrorType.NETWORK, severity: ErrorSeverity.MEDIUM };
  }

  // Supabase specific errors
  if (error?.code) {
    switch (error.code) {
      case 'PGRST116': // Not found
        return { type: ErrorType.NOT_FOUND, severity: ErrorSeverity.LOW };
      case 'PGRST301': // Unauthorized
        return { type: ErrorType.AUTHORIZATION, severity: ErrorSeverity.HIGH };
      case '23505': // Unique violation
        return { type: ErrorType.CONFLICT, severity: ErrorSeverity.MEDIUM };
      case '23503': // Foreign key violation
        return { type: ErrorType.VALIDATION, severity: ErrorSeverity.MEDIUM };
      case '42501': // Insufficient privilege
        return { type: ErrorType.AUTHORIZATION, severity: ErrorSeverity.HIGH };
    }
  }

  // HTTP status codes
  if (error?.status) {
    switch (error.status) {
      case 400:
        return { type: ErrorType.VALIDATION, severity: ErrorSeverity.MEDIUM };
      case 401:
        return { type: ErrorType.AUTHENTICATION, severity: ErrorSeverity.HIGH };
      case 403:
        return { type: ErrorType.AUTHORIZATION, severity: ErrorSeverity.HIGH };
      case 404:
        return { type: ErrorType.NOT_FOUND, severity: ErrorSeverity.LOW };
      case 409:
        return { type: ErrorType.CONFLICT, severity: ErrorSeverity.MEDIUM };
      case 500:
      case 502:
      case 503:
        return { type: ErrorType.SERVER, severity: ErrorSeverity.HIGH };
    }
  }

  // Validation errors
  if (error?.name === 'ValidationError' || error?.message?.includes('validation')) {
    return { type: ErrorType.VALIDATION, severity: ErrorSeverity.MEDIUM };
  }

  // Authentication errors
  if (error?.message?.includes('auth') || error?.message?.includes('token')) {
    return { type: ErrorType.AUTHENTICATION, severity: ErrorSeverity.HIGH };
  }

  // Default to unknown
  return { type: ErrorType.UNKNOWN, severity: ErrorSeverity.MEDIUM };
};

// Main error handling hook
export const useErrorHandling = () => {
  const createAppError = useCallback((
    error: any,
    context?: string,
    customMessage?: string
  ): AppError => {
    const { type, severity } = categorizeError(error);
    const errorInfo = ERROR_MESSAGES[type];

    return {
      type,
      severity,
      message: error?.message || 'Unknown error',
      originalError: error instanceof Error ? error : new Error(String(error)),
      context,
      timestamp: new Date(),
      userMessage: customMessage || errorInfo.user,
      retryable: [ErrorType.NETWORK, ErrorType.SERVER].includes(type),
      actionRequired: errorInfo.action
    };
  }, []);

  const handleError = useCallback((
    error: any,
    context?: string,
    customMessage?: string,
    showToast = true
  ): AppError => {
    const appError = createAppError(error, context, customMessage);

    // Log error for debugging
    console.error(`[${appError.severity}] ${appError.context || 'Unknown context'}:`, {
      type: appError.type,
      message: appError.message,
      originalError: appError.originalError,
      timestamp: appError.timestamp
    });

    // Show user-friendly toast notification
    if (showToast) {
      const toastOptions = {
        description: appError.actionRequired ? `${appError.userMessage} ${appError.actionRequired}.` : appError.userMessage,
        duration: appError.severity === ErrorSeverity.CRITICAL ? 10000 : 5000
      };

      switch (appError.severity) {
        case ErrorSeverity.LOW:
          toast.info(appError.context || 'Informação', toastOptions);
          break;
        case ErrorSeverity.MEDIUM:
          toast.warning(appError.context || 'Atenção', toastOptions);
          break;
        case ErrorSeverity.HIGH:
        case ErrorSeverity.CRITICAL:
          toast.error(appError.context || 'Erro', toastOptions);
          break;
      }
    }

    // In production, send to error reporting service
    if (process.env.NODE_ENV === 'production' && appError.severity === ErrorSeverity.CRITICAL) {
      // sendToErrorReportingService(appError);
    }

    return appError;
  }, [createAppError]);

  const handleAsyncError = useCallback(async <T>(
    asyncOperation: () => Promise<T>,
    context?: string,
    customMessage?: string,
    fallbackValue?: T
  ): Promise<T | undefined> => {
    try {
      return await asyncOperation();
    } catch (error) {
      const appError = handleError(error, context, customMessage);
      
      // Return fallback value for non-critical errors
      if (appError.severity !== ErrorSeverity.CRITICAL && fallbackValue !== undefined) {
        return fallbackValue;
      }
      
      return undefined;
    }
  }, [handleError]);

  const handleRecipeError = useCallback((
    error: any,
    operation: keyof typeof RECIPE_CONTEXTS,
    recipeName?: string
  ): AppError => {
    const context = RECIPE_CONTEXTS[operation];
    const contextWithName = recipeName ? `${context}: ${recipeName}` : context;
    
    // Custom messages for recipe operations
    let customMessage: string | undefined;
    
    switch (operation) {
      case 'CREATE':
        customMessage = 'Não foi possível criar a receita. Verifique os dados e tente novamente.';
        break;
      case 'UPDATE':
        customMessage = 'Não foi possível atualizar a receita. Verifique os dados e tente novamente.';
        break;
      case 'DELETE':
        customMessage = 'Não foi possível excluir a receita. Ela pode estar sendo usada em outros locais.';
        break;
      case 'FETCH':
        customMessage = 'Não foi possível carregar a receita. Verifique sua conexão.';
        break;
      case 'DUPLICATE':
        customMessage = 'Não foi possível duplicar a receita. Tente novamente.';
        break;
      case 'COST_CALCULATION':
        customMessage = 'Erro no cálculo de custos. Verifique os preços dos ingredientes.';
        break;
      case 'INGREDIENT_MANAGEMENT':
        customMessage = 'Erro no gerenciamento de ingredientes. Verifique os dados.';
        break;
      case 'CATEGORY_MANAGEMENT':
        customMessage = 'Erro no gerenciamento de categorias. Tente novamente.';
        break;
      case 'IMAGE_UPLOAD':
        customMessage = 'Erro no upload da imagem. Verifique o formato e tamanho do arquivo.';
        break;
      case 'PDF_EXPORT':
        customMessage = 'Erro na exportação do PDF. Tente novamente.';
        break;
    }

    return handleError(error, contextWithName, customMessage);
  }, [handleError]);

  const retry = useCallback(async <T>(
    operation: () => Promise<T>,
    maxRetries = 3,
    delay = 1000,
    context?: string
  ): Promise<T | undefined> => {
    let lastError: any;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        
        if (attempt === maxRetries) {
          handleError(error, context ? `${context} (tentativa ${attempt}/${maxRetries})` : undefined);
          break;
        }
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, delay * attempt));
      }
    }
    
    return undefined;
  }, [handleError]);

  return {
    handleError,
    handleAsyncError,
    handleRecipeError,
    createAppError,
    retry,
    ErrorType,
    ErrorSeverity,
    RECIPE_CONTEXTS
  };
};