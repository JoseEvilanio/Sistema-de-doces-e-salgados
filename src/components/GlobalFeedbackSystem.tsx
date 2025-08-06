// Global feedback system that coordinates all error handling and user feedback (DISABLED)
import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';

// Global system status
interface SystemStatus {
  isOnline: boolean;
  hasErrors: boolean;
  hasWarnings: boolean;
  activeOperations: number;
  lastUpdate: Date;
}

// Hook for global system status (DISABLED)
export const useGlobalSystemStatus = () => {
  // Hook disabled to prevent infinite loops and console errors
  return {
    isOnline: true,
    hasErrors: false,
    hasWarnings: false,
    activeOperations: 0,
    lastUpdate: new Date()
  };
};

// Global status indicator component (DISABLED)
export const GlobalStatusIndicator: React.FC<{ className?: string }> = ({ className }) => {
  // Component disabled to prevent infinite loops and console errors
  return null;
};

// Global feedback coordinator component (DISABLED)
export const GlobalFeedbackCoordinator: React.FC = () => {
  // Component disabled to prevent infinite loops and console errors
  return null;
};

// Error recovery suggestions component
export const ErrorRecoverySuggestions: React.FC<{
  error: Error;
  context?: string;
  onRetry?: () => void;
  onReport?: () => void;
}> = ({ error, context, onRetry, onReport }) => {
  const getSuggestions = () => {
    const suggestions = [];

    // Network-related errors
    if (error.message.includes('fetch') || error.message.includes('network')) {
      suggestions.push({
        title: 'Problema de Conexão',
        description: 'Verifique sua conexão com a internet',
        actions: [
          { label: 'Verificar Conexão', action: () => window.open('https://www.google.com', '_blank') },
          { label: 'Tentar Novamente', action: onRetry }
        ]
      });
    }

    // Validation errors
    if (error.message.includes('validation') || error.message.includes('required')) {
      suggestions.push({
        title: 'Dados Inválidos',
        description: 'Verifique se todos os campos obrigatórios estão preenchidos',
        actions: [
          { label: 'Revisar Formulário', action: () => window.scrollTo({ top: 0, behavior: 'smooth' }) }
        ]
      });
    }

    // Server errors
    if (error.message.includes('500') || error.message.includes('server')) {
      suggestions.push({
        title: 'Erro do Servidor',
        description: 'Problema temporário no servidor. Tente novamente em alguns minutos.',
        actions: [
          { label: 'Tentar Novamente', action: onRetry },
          { label: 'Reportar Problema', action: onReport }
        ]
      });
    }

    // Generic suggestions
    if (suggestions.length === 0) {
      suggestions.push({
        title: 'Erro Inesperado',
        description: 'Ocorreu um erro inesperado. Tente as soluções abaixo.',
        actions: [
          { label: 'Recarregar Página', action: () => window.location.reload() },
          { label: 'Tentar Novamente', action: onRetry },
          { label: 'Reportar Problema', action: onReport }
        ]
      });
    }

    return suggestions;
  };

  const suggestions = getSuggestions();

  return (
    <div className="space-y-3">
      {suggestions.map((suggestion, index) => (
        <Alert key={index}>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <div>
                <p className="font-medium">{suggestion.title}</p>
                <p className="text-sm">{suggestion.description}</p>
              </div>
              
              {suggestion.actions && suggestion.actions.length > 0 && (
                <div className="flex gap-2">
                  {suggestion.actions.map((action, actionIndex) => (
                    <Button
                      key={actionIndex}
                      variant="outline"
                      size="sm"
                      onClick={action.action}
                      disabled={!action.action}
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </AlertDescription>
        </Alert>
      ))}
    </div>
  );
};