// Centralized loading states component for the application
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Loader2, 
  ChefHat, 
  Clock, 
  Upload, 
  Download, 
  Search,
  Filter,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  X
} from 'lucide-react';
// Removed framer-motion dependency - using CSS transitions instead
import { useLoadingStates, LoadingType, LoadingContext } from '@/hooks/useLoadingStates';

// Global loading indicator
export const GlobalLoadingIndicator: React.FC = () => {
  const { loadingStates, hasAnyLoading } = useLoadingStates();

  if (!hasAnyLoading()) return null;

  const criticalLoadingStates = loadingStates.filter(
    state => state.context === LoadingContext.PAGE_LOAD || 
             state.context === LoadingContext.NAVIGATION
  );

  if (criticalLoadingStates.length === 0) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-brown-warm text-white shadow-lg animate-in fade-in-0 slide-in-from-top-4 duration-300">
        <div className="container mx-auto px-4 py-2">
          <div className="flex items-center justify-center gap-3">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm font-medium">
              {criticalLoadingStates[0]?.message || 'Carregando...'}
            </span>
          </div>
        </div>
    </div>
  );
};

// Loading states panel for debugging/monitoring
export const LoadingStatesPanel: React.FC<{ 
  className?: string;
  showInProduction?: boolean;
}> = ({ 
  className,
  showInProduction = false 
}) => {
  const { loadingStates, clearAllLoading } = useLoadingStates();

  // Hide in production unless explicitly enabled
  if (process.env.NODE_ENV === 'production' && !showInProduction) {
    return null;
  }

  if (loadingStates.length === 0) return null;

  const getContextIcon = (context: LoadingContext) => {
    switch (context) {
      case LoadingContext.PAGE_LOAD:
      case LoadingContext.NAVIGATION:
        return <RefreshCw className="h-4 w-4" />;
      case LoadingContext.DATA_FETCH:
        return <ChefHat className="h-4 w-4" />;
      case LoadingContext.FORM_SUBMIT:
        return <CheckCircle className="h-4 w-4" />;
      case LoadingContext.FILE_UPLOAD:
        return <Upload className="h-4 w-4" />;
      case LoadingContext.SEARCH:
        return <Search className="h-4 w-4" />;
      case LoadingContext.FILTER:
        return <Filter className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getTypeColor = (type: LoadingType) => {
    switch (type) {
      case LoadingType.SKELETON:
        return 'bg-blue-100 text-blue-800';
      case LoadingType.SPINNER:
        return 'bg-green-100 text-green-800';
      case LoadingType.PROGRESS:
        return 'bg-purple-100 text-purple-800';
      case LoadingType.SHIMMER:
        return 'bg-yellow-100 text-yellow-800';
      case LoadingType.PULSE:
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  return (
    <Card className={`fixed bottom-4 right-4 w-80 max-h-96 overflow-hidden z-40 ${className}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Estados de Loading</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {loadingStates.length}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllLoading}
              className="h-6 w-6 p-0"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        <div className="max-h-64 overflow-y-auto">
          {loadingStates.map((state) => {
            const elapsed = Date.now() - state.startTime.getTime();
            
            return (
              <div key={state.id} className="p-3 border-b last:border-b-0">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {getContextIcon(state.context)}
                    <span className="text-xs font-medium truncate">
                      {state.id}
                    </span>
                  </div>
                  <Badge 
                    variant="outline" 
                    className={`text-xs ${getTypeColor(state.type)}`}
                  >
                    {state.type}
                  </Badge>
                </div>
                
                {state.message && (
                  <p className="text-xs text-muted-foreground mb-2">
                    {state.message}
                  </p>
                )}
                
                {state.progress !== undefined && (
                  <div className="mb-2">
                    <div className="flex justify-between text-xs mb-1">
                      <span>Progresso</span>
                      <span>{Math.round(state.progress)}%</span>
                    </div>
                    <Progress value={state.progress} className="h-1" />
                  </div>
                )}
                
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{Math.round(elapsed / 1000)}s</span>
                  <span>{state.context.toLowerCase()}</span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

// Inline loading state for specific components
export const InlineLoadingState: React.FC<{
  isLoading: boolean;
  type?: LoadingType;
  message?: string;
  progress?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({
  isLoading,
  type = LoadingType.SPINNER,
  message,
  progress,
  size = 'md',
  className
}) => {
  if (!isLoading) return null;

  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8'
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  return (
    <div className={`flex items-center gap-3 animate-in fade-in-0 zoom-in-95 duration-200 ${className}`}>
      {type === LoadingType.SPINNER && (
        <Loader2 className={`${sizeClasses[size]} animate-spin text-brown-warm`} />
      )}
      
      {type === LoadingType.PULSE && (
        <div className={`${sizeClasses[size]} bg-brown-warm rounded-full animate-pulse`} />
      )}
      
      {message && (
        <span className={`${textSizeClasses[size]} text-muted-foreground`}>
          {message}
        </span>
      )}
      
      {progress !== undefined && (
        <div className="flex-1 max-w-32">
          <Progress value={progress} className="h-1" />
        </div>
      )}
    </div>
  );
};

// Loading state for empty states
export const EmptyStateLoading: React.FC<{
  icon?: React.ReactNode;
  title?: string;
  description?: string;
  className?: string;
}> = ({
  icon = <ChefHat className="h-12 w-12" />,
  title = 'Carregando...',
  description = 'Aguarde enquanto buscamos seus dados',
  className
}) => {
  return (
    <div className={`flex flex-col items-center justify-center p-12 text-center ${className}`}>
      <div className="text-brown-warm mb-4 animate-spin">
        {icon}
      </div>
      
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground max-w-md">{description}</p>
      
      <div className="mt-6 flex space-x-1">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="w-2 h-2 bg-brown-warm rounded-full animate-pulse"
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>
    </div>
  );
};

// Loading state for cards
export const CardLoadingState: React.FC<{
  title?: string;
  lines?: number;
  showImage?: boolean;
  showActions?: boolean;
  className?: string;
}> = ({
  title,
  lines = 3,
  showImage = false,
  showActions = false,
  className
}) => {
  return (
    <Card className={`animate-pulse ${className}`}>
      {showImage && (
        <div className="aspect-video bg-muted rounded-t-lg" />
      )}
      
      <CardContent className="p-4 space-y-3">
        {title && (
          <div className="h-5 bg-muted rounded w-3/4" />
        )}
        
        <div className="space-y-2">
          {Array.from({ length: lines }).map((_, i) => (
            <div 
              key={i}
              className="h-3 bg-muted rounded"
              style={{ width: `${100 - (i * 10)}%` }}
            />
          ))}
        </div>
        
        {showActions && (
          <div className="flex gap-2 pt-2">
            <div className="h-8 bg-muted rounded flex-1" />
            <div className="h-8 w-8 bg-muted rounded" />
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Loading state for forms
export const FormLoadingState: React.FC<{
  fields?: number;
  showSubmit?: boolean;
  className?: string;
}> = ({
  fields = 4,
  showSubmit = true,
  className
}) => {
  return (
    <div className={`space-y-6 animate-pulse ${className}`}>
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 bg-muted rounded w-24" />
          <div className="h-10 bg-muted rounded w-full" />
        </div>
      ))}
      
      {showSubmit && (
        <div className="flex gap-4 pt-4">
          <div className="h-10 bg-muted rounded w-32" />
          <div className="h-10 bg-muted rounded w-24" />
        </div>
      )}
    </div>
  );
};