import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  AlertCircle, 
  RefreshCw, 
  Wifi, 
  Database, 
  ChefHat, 
  Calculator,
  FileX,
  TrendingUp
} from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message: string;
  type?: 'network' | 'database' | 'validation' | 'general';
  onRetry?: () => void;
  showRetry?: boolean;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  message,
  type = 'general',
  onRetry,
  showRetry = true,
  className
}) => {
  const getIcon = () => {
    switch (type) {
      case 'network':
        return <Wifi className="h-8 w-8 text-red-500" />;
      case 'database':
        return <Database className="h-8 w-8 text-red-500" />;
      case 'validation':
        return <AlertCircle className="h-8 w-8 text-orange-500" />;
      default:
        return <AlertCircle className="h-8 w-8 text-red-500" />;
    }
  };

  const getDefaultTitle = () => {
    switch (type) {
      case 'network':
        return 'Erro de Conexão';
      case 'database':
        return 'Erro no Banco de Dados';
      case 'validation':
        return 'Dados Inválidos';
      default:
        return 'Erro Inesperado';
    }
  };

  return (
    <Card className={className}>
      <CardContent className="flex flex-col items-center justify-center py-8">
        {getIcon()}
        <h3 className="mt-4 text-lg font-semibold text-gray-900">
          {title || getDefaultTitle()}
        </h3>
        <p className="mt-2 text-sm text-gray-600 text-center max-w-sm">
          {message}
        </p>
        {showRetry && onRetry && (
          <Button
            onClick={onRetry}
            variant="outline"
            className="mt-4 gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Tentar Novamente
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

interface EmptyStateProps {
  title: string;
  message: string;
  icon?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  message,
  icon,
  action,
  className
}) => {
  return (
    <Card className={className}>
      <CardContent className="flex flex-col items-center justify-center py-8">
        {icon || <FileX className="h-8 w-8 text-gray-400" />}
        <h3 className="mt-4 text-lg font-semibold text-gray-900">
          {title}
        </h3>
        <p className="mt-2 text-sm text-gray-600 text-center max-w-sm">
          {message}
        </p>
        {action && (
          <Button
            onClick={action.onClick}
            className="mt-4"
          >
            {action.label}
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

// Componentes específicos para diferentes contextos

export const NoRecipesState: React.FC<{ onCreateRecipe?: () => void }> = ({ 
  onCreateRecipe 
}) => (
  <EmptyState
    title="Nenhuma receita encontrada"
    message="Você ainda não criou nenhuma receita. Crie sua primeira receita para começar a analisar custos."
    icon={<ChefHat className="h-8 w-8 text-gray-400" />}
    action={onCreateRecipe ? {
      label: "Criar Primeira Receita",
      onClick: onCreateRecipe
    } : undefined}
  />
);

export const NoRecipesWithCostsState: React.FC<{ onEditRecipes?: () => void }> = ({ 
  onEditRecipes 
}) => (
  <EmptyState
    title="Receitas sem custos definidos"
    message="Suas receitas não possuem custos calculados. Adicione ingredientes e custos para ver as análises."
    icon={<Calculator className="h-8 w-8 text-gray-400" />}
    action={onEditRecipes ? {
      label: "Editar Receitas",
      onClick: onEditRecipes
    } : undefined}
  />
);

export const InsufficientDataState: React.FC<{}> = () => (
  <EmptyState
    title="Dados insuficientes"
    message="Não há dados suficientes para gerar análises. Crie mais receitas com custos definidos."
    icon={<TrendingUp className="h-8 w-8 text-gray-400" />}
  />
);

// Hook para tratamento centralizado de erros
export const useErrorHandler = () => {
  const handleError = (error: any): { type: ErrorStateProps['type']; message: string } => {
    // Erro de rede
    if (error?.message?.includes('fetch') || error?.message?.includes('network')) {
      return {
        type: 'network',
        message: 'Não foi possível conectar ao servidor. Verifique sua conexão com a internet.'
      };
    }

    // Erro do Supabase
    if (error?.message?.includes('supabase') || error?.code) {
      return {
        type: 'database',
        message: 'Erro ao acessar o banco de dados. Tente novamente em alguns instantes.'
      };
    }

    // Erro de autenticação
    if (error?.message?.includes('auth') || error?.message?.includes('unauthorized')) {
      return {
        type: 'validation',
        message: 'Sessão expirada. Faça login novamente para continuar.'
      };
    }

    // Erro de validação
    if (error?.message?.includes('validation') || error?.message?.includes('invalid')) {
      return {
        type: 'validation',
        message: error.message || 'Dados inválidos. Verifique as informações e tente novamente.'
      };
    }

    // Erro genérico
    return {
      type: 'general',
      message: error?.message || 'Ocorreu um erro inesperado. Tente novamente.'
    };
  };

  return { handleError };
};

// Componente wrapper para tratamento automático de erros
interface ErrorBoundaryWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  onError?: (error: Error) => void;
}

export const ErrorBoundaryWrapper: React.FC<ErrorBoundaryWrapperProps> = ({
  children,
  fallback,
  onError
}) => {
  const [hasError, setHasError] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      setHasError(true);
      setError(new Error(event.message));
      onError?.(new Error(event.message));
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      setHasError(true);
      setError(new Error(event.reason));
      onError?.(new Error(event.reason));
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [onError]);

  const retry = () => {
    setHasError(false);
    setError(null);
  };

  if (hasError) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <ErrorState
        title="Erro na Aplicação"
        message={error?.message || 'Ocorreu um erro inesperado na aplicação.'}
        onRetry={retry}
      />
    );
  }

  return <>{children}</>;
};

// Alert customizado para erros inline
interface InlineErrorProps {
  error: any;
  onRetry?: () => void;
  className?: string;
}

export const InlineError: React.FC<InlineErrorProps> = ({
  error,
  onRetry,
  className
}) => {
  const { handleError } = useErrorHandler();
  const { type, message } = handleError(error);

  const getVariant = () => {
    switch (type) {
      case 'validation':
        return 'default' as const;
      default:
        return 'destructive' as const;
    }
  };

  return (
    <Alert variant={getVariant()} className={className}>
      <AlertCircle className="h-4 w-4" />
      <AlertDescription className="flex items-center justify-between">
        <span>{message}</span>
        {onRetry && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRetry}
            className="ml-2 h-auto p-1"
          >
            <RefreshCw className="h-3 w-3" />
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
};