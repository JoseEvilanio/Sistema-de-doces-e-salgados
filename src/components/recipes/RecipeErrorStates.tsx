// Error state components specific to recipe operations
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  AlertTriangle, 
  RefreshCw, 
  Plus, 
  Search, 
  Wifi, 
  WifiOff,
  ChefHat,
  Database,
  Lock,
  Clock
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface RecipeErrorStateProps {
  type: 'network' | 'empty' | 'search' | 'loading' | 'unauthorized' | 'server' | 'unknown';
  onRetry?: () => void;
  searchTerm?: string;
  className?: string;
}

export const RecipeErrorState: React.FC<RecipeErrorStateProps> = ({
  type,
  onRetry,
  searchTerm,
  className
}) => {
  const navigate = useNavigate();

  const errorStates = {
    network: {
      icon: WifiOff,
      title: 'Sem Conexão',
      description: 'Não foi possível carregar as receitas. Verifique sua conexão com a internet.',
      action: 'Tentar Novamente',
      showRetry: true,
      color: 'text-orange-600'
    },
    empty: {
      icon: ChefHat,
      title: 'Nenhuma Receita Encontrada',
      description: 'Você ainda não criou nenhuma receita. Que tal começar criando sua primeira receita?',
      action: 'Criar Primeira Receita',
      showRetry: false,
      color: 'text-blue-600'
    },
    search: {
      icon: Search,
      title: 'Nenhum Resultado',
      description: searchTerm 
        ? `Não encontramos receitas para "${searchTerm}". Tente outros termos de busca.`
        : 'Nenhuma receita corresponde aos filtros aplicados.',
      action: 'Limpar Filtros',
      showRetry: false,
      color: 'text-gray-600'
    },
    loading: {
      icon: Clock,
      title: 'Carregando...',
      description: 'Buscando suas receitas. Isso pode levar alguns segundos.',
      action: '',
      showRetry: false,
      color: 'text-blue-600'
    },
    unauthorized: {
      icon: Lock,
      title: 'Acesso Negado',
      description: 'Você não tem permissão para acessar estas receitas. Faça login novamente.',
      action: 'Fazer Login',
      showRetry: false,
      color: 'text-red-600'
    },
    server: {
      icon: Database,
      title: 'Erro no Servidor',
      description: 'Ocorreu um problema no servidor. Nossa equipe foi notificada e está trabalhando na solução.',
      action: 'Tentar Novamente',
      showRetry: true,
      color: 'text-red-600'
    },
    unknown: {
      icon: AlertTriangle,
      title: 'Erro Inesperado',
      description: 'Algo deu errado ao carregar as receitas. Tente novamente ou entre em contato com o suporte.',
      action: 'Tentar Novamente',
      showRetry: true,
      color: 'text-red-600'
    }
  };

  const state = errorStates[type];
  const Icon = state.icon;

  const handleAction = () => {
    switch (type) {
      case 'empty':
        navigate('/nova-receita');
        break;
      case 'unauthorized':
        navigate('/auth');
        break;
      case 'search':
        // This would typically clear filters - handled by parent component
        onRetry?.();
        break;
      default:
        onRetry?.();
    }
  };

  return (
    <Card className={className}>
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <Icon className={`h-16 w-16 mb-4 ${state.color}`} />
        
        <CardTitle className="mb-2 text-xl">
          {state.title}
        </CardTitle>
        
        <p className="text-muted-foreground mb-6 max-w-md">
          {state.description}
        </p>

        {state.action && (
          <div className="flex gap-2">
            <Button 
              onClick={handleAction}
              variant={state.showRetry ? "default" : "outline"}
            >
              {state.showRetry && <RefreshCw className="h-4 w-4 mr-2" />}
              {type === 'empty' && <Plus className="h-4 w-4 mr-2" />}
              {state.action}
            </Button>
            
            {type === 'empty' && (
              <Button 
                variant="outline" 
                onClick={() => navigate('/receitas')}
              >
                Ver Exemplos
              </Button>
            )}
          </div>
        )}

        {/* Additional help for specific error types */}
        {type === 'network' && (
          <Alert className="mt-6 max-w-md">
            <Wifi className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-1">
                <p className="font-medium">Dicas para resolver:</p>
                <ul className="text-sm list-disc list-inside space-y-1">
                  <li>Verifique sua conexão Wi-Fi</li>
                  <li>Tente recarregar a página</li>
                  <li>Aguarde alguns minutos e tente novamente</li>
                </ul>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {type === 'server' && (
          <Alert className="mt-6 max-w-md">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-1">
                <p className="font-medium">Status do Sistema:</p>
                <p className="text-sm">
                  Você pode verificar o status em tempo real em{' '}
                  <a 
                    href="https://status.docegestao.com" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-brown-warm hover:underline"
                  >
                    status.docegestao.com
                  </a>
                </p>
              </div>
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
};

// Loading skeleton for recipe lists
export const RecipeListSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="animate-pulse">
          <div className="aspect-video bg-muted rounded-t-lg" />
          <CardContent className="p-4 space-y-3">
            <div className="h-4 bg-muted rounded w-3/4" />
            <div className="h-3 bg-muted rounded w-1/2" />
            <div className="flex justify-between items-center">
              <div className="h-3 bg-muted rounded w-1/4" />
              <div className="h-3 bg-muted rounded w-1/4" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

// Error boundary specifically for recipe components
interface RecipeErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  onError?: (error: Error) => void;
}

export class RecipeErrorBoundary extends React.Component<
  RecipeErrorBoundaryProps,
  { hasError: boolean; error: Error | null }
> {
  constructor(props: RecipeErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('RecipeErrorBoundary caught an error:', error, errorInfo);
    this.props.onError?.(error);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <RecipeErrorState
          type="unknown"
          onRetry={() => {
            this.setState({ hasError: false, error: null });
            window.location.reload();
          }}
        />
      );
    }

    return this.props.children;
  }
}

// Hook to determine error state type from error object
export const useRecipeErrorState = (error: any): RecipeErrorStateProps['type'] => {
  if (!error) return 'unknown';

  // Network errors
  if (error?.code === 'NETWORK_ERROR' || error?.message?.includes('fetch')) {
    return 'network';
  }

  // Authentication/Authorization errors
  if (error?.status === 401 || error?.message?.includes('UNAUTHORIZED')) {
    return 'unauthorized';
  }

  // Server errors
  if (error?.status >= 500 || error?.message?.includes('SERVER_ERROR')) {
    return 'server';
  }

  // Default to unknown
  return 'unknown';
};