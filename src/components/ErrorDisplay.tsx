// Component for displaying errors in a user-friendly way
import React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  RefreshCw, 
  ExternalLink,
  Copy,
  Bug
} from 'lucide-react';
import { AppError, ErrorSeverity, ErrorType } from '@/hooks/useErrorHandling';
import { toast } from 'sonner';

interface ErrorDisplayProps {
  error: AppError;
  onRetry?: () => void;
  onDismiss?: () => void;
  showDetails?: boolean;
  compact?: boolean;
  className?: string;
}

// Error icons mapping
const ERROR_ICONS = {
  [ErrorSeverity.LOW]: Info,
  [ErrorSeverity.MEDIUM]: AlertCircle,
  [ErrorSeverity.HIGH]: AlertTriangle,
  [ErrorSeverity.CRITICAL]: AlertTriangle
};

// Error colors mapping
const ERROR_VARIANTS = {
  [ErrorSeverity.LOW]: 'default' as const,
  [ErrorSeverity.MEDIUM]: 'default' as const,
  [ErrorSeverity.HIGH]: 'destructive' as const,
  [ErrorSeverity.CRITICAL]: 'destructive' as const
};

// Error type badges
const ERROR_TYPE_COLORS = {
  [ErrorType.NETWORK]: 'bg-blue-100 text-blue-800',
  [ErrorType.VALIDATION]: 'bg-yellow-100 text-yellow-800',
  [ErrorType.AUTHENTICATION]: 'bg-red-100 text-red-800',
  [ErrorType.AUTHORIZATION]: 'bg-red-100 text-red-800',
  [ErrorType.NOT_FOUND]: 'bg-gray-100 text-gray-800',
  [ErrorType.CONFLICT]: 'bg-orange-100 text-orange-800',
  [ErrorType.SERVER]: 'bg-red-100 text-red-800',
  [ErrorType.UNKNOWN]: 'bg-gray-100 text-gray-800'
};

export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
  error,
  onRetry,
  onDismiss,
  showDetails = false,
  compact = false,
  className
}) => {
  const Icon = ERROR_ICONS[error.severity];
  const variant = ERROR_VARIANTS[error.severity];

  const handleCopyError = () => {
    const errorDetails = {
      type: error.type,
      severity: error.severity,
      message: error.message,
      context: error.context,
      timestamp: error.timestamp.toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    navigator.clipboard.writeText(JSON.stringify(errorDetails, null, 2));
    toast.success('Detalhes do erro copiados para a área de transferência');
  };

  const handleReportError = () => {
    // In a real app, this would open a support ticket or send to error reporting
    const subject = encodeURIComponent(`Erro no Sistema: ${error.context || 'Erro Geral'}`);
    const body = encodeURIComponent(`
Descrição do Erro:
${error.userMessage}

Detalhes Técnicos:
- Tipo: ${error.type}
- Severidade: ${error.severity}
- Contexto: ${error.context || 'N/A'}
- Timestamp: ${error.timestamp.toISOString()}
- Mensagem: ${error.message}

Por favor, descreva o que você estava fazendo quando o erro ocorreu:
[Descreva aqui]
    `);

    window.open(`mailto:suporte@docegestao.com?subject=${subject}&body=${body}`, '_blank');
  };

  if (compact) {
    return (
      <Alert variant={variant} className={className}>
        <Icon className="h-4 w-4" />
        <AlertDescription className="flex items-center justify-between">
          <span>{error.userMessage}</span>
          <div className="flex items-center gap-2 ml-4">
            {error.retryable && onRetry && (
              <Button variant="outline" size="sm" onClick={onRetry}>
                <RefreshCw className="h-3 w-3 mr-1" />
                Tentar
              </Button>
            )}
            {onDismiss && (
              <Button variant="ghost" size="sm" onClick={onDismiss}>
                ×
              </Button>
            )}
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-destructive">
            <Icon className="h-5 w-5" />
            {error.context || 'Erro no Sistema'}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge 
              variant="outline" 
              className={ERROR_TYPE_COLORS[error.type]}
            >
              {error.type}
            </Badge>
            <Badge variant="outline">
              {error.severity}
            </Badge>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* User Message */}
        <Alert variant={variant}>
          <Icon className="h-4 w-4" />
          <AlertDescription>
            {error.userMessage}
            {error.actionRequired && (
              <div className="mt-2 font-medium">
                Ação recomendada: {error.actionRequired}
              </div>
            )}
          </AlertDescription>
        </Alert>

        {/* Error Details */}
        {showDetails && (
          <details className="bg-muted p-4 rounded-lg">
            <summary className="cursor-pointer font-medium mb-2">
              Detalhes Técnicos
            </summary>
            <div className="space-y-2 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <strong>Tipo:</strong> {error.type}
                </div>
                <div>
                  <strong>Severidade:</strong> {error.severity}
                </div>
                <div>
                  <strong>Timestamp:</strong> {error.timestamp.toLocaleString('pt-BR')}
                </div>
                <div>
                  <strong>Retentável:</strong> {error.retryable ? 'Sim' : 'Não'}
                </div>
              </div>
              
              {error.message && (
                <div>
                  <strong>Mensagem Técnica:</strong>
                  <pre className="mt-1 p-2 bg-background rounded text-xs overflow-auto">
                    {error.message}
                  </pre>
                </div>
              )}

              {error.originalError?.stack && process.env.NODE_ENV === 'development' && (
                <div>
                  <strong>Stack Trace:</strong>
                  <pre className="mt-1 p-2 bg-background rounded text-xs overflow-auto max-h-32">
                    {error.originalError.stack}
                  </pre>
                </div>
              )}
            </div>
          </details>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2">
          {error.retryable && onRetry && (
            <Button onClick={onRetry} size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Tentar Novamente
            </Button>
          )}
          
          <Button variant="outline" size="sm" onClick={handleCopyError}>
            <Copy className="h-4 w-4 mr-2" />
            Copiar Detalhes
          </Button>
          
          <Button variant="outline" size="sm" onClick={handleReportError}>
            <Bug className="h-4 w-4 mr-2" />
            Reportar Erro
          </Button>
          
          {onDismiss && (
            <Button variant="ghost" size="sm" onClick={onDismiss}>
              Dispensar
            </Button>
          )}
        </div>

        {/* Help Text */}
        <div className="text-xs text-muted-foreground">
          <p>
            Se o problema persistir, entre em contato com o suporte técnico em{' '}
            <a 
              href="mailto:suporte@docegestao.com" 
              className="text-brown-warm hover:underline"
            >
              suporte@docegestao.com
            </a>
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

// Simplified error alert component
interface ErrorAlertProps {
  error: AppError;
  onRetry?: () => void;
  onDismiss?: () => void;
  className?: string;
}

export const ErrorAlert: React.FC<ErrorAlertProps> = ({
  error,
  onRetry,
  onDismiss,
  className
}) => {
  const Icon = ERROR_ICONS[error.severity];
  const variant = ERROR_VARIANTS[error.severity];

  return (
    <Alert variant={variant} className={className}>
      <Icon className="h-4 w-4" />
      <AlertTitle>{error.context || 'Erro'}</AlertTitle>
      <AlertDescription>
        <div className="space-y-2">
          <p>{error.userMessage}</p>
          {error.actionRequired && (
            <p className="font-medium">
              {error.actionRequired}
            </p>
          )}
          <div className="flex gap-2">
            {error.retryable && onRetry && (
              <Button variant="outline" size="sm" onClick={onRetry}>
                <RefreshCw className="h-3 w-3 mr-1" />
                Tentar Novamente
              </Button>
            )}
            {onDismiss && (
              <Button variant="ghost" size="sm" onClick={onDismiss}>
                Dispensar
              </Button>
            )}
          </div>
        </div>
      </AlertDescription>
    </Alert>
  );
};

// Error fallback component for suspense boundaries
interface ErrorFallbackProps {
  error?: Error;
  resetError?: () => void;
  context?: string;
}

export const ErrorFallback: React.FC<ErrorFallbackProps> = ({
  error,
  resetError,
  context = 'Carregamento'
}) => {
  return (
    <div className="flex items-center justify-center p-8">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Erro no {context}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            Não foi possível carregar este conteúdo. Tente novamente.
          </p>
          
          {error && process.env.NODE_ENV === 'development' && (
            <details className="bg-muted p-2 rounded text-xs">
              <summary className="cursor-pointer">Detalhes do erro</summary>
              <pre className="mt-2 overflow-auto">{error.message}</pre>
            </details>
          )}
          
          <div className="flex gap-2">
            {resetError && (
              <Button onClick={resetError} size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Tentar Novamente
              </Button>
            )}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => window.location.reload()}
            >
              Recarregar Página
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};