// Progress notification component for long-running operations
import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  X, 
  Pause, 
  Play, 
  Square, 
  CheckCircle, 
  AlertCircle,
  Clock,
  Loader2
} from 'lucide-react';

export interface ProgressStep {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  progress?: number;
  message?: string;
  startTime?: Date;
  endTime?: Date;
  error?: string;
}

export interface ProgressNotificationProps {
  id: string;
  title: string;
  description?: string;
  steps: ProgressStep[];
  overallProgress: number;
  status: 'running' | 'completed' | 'failed' | 'paused' | 'cancelled';
  canPause?: boolean;
  canCancel?: boolean;
  estimatedTimeRemaining?: number;
  onPause?: () => void;
  onResume?: () => void;
  onCancel?: () => void;
  onDismiss?: () => void;
  className?: string;
}

const formatTime = (seconds: number): string => {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  return `${Math.round(seconds / 3600)}h`;
};

const getStatusIcon = (status: ProgressStep['status']) => {
  switch (status) {
    case 'running':
      return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
    case 'completed':
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case 'failed':
      return <AlertCircle className="h-4 w-4 text-red-500" />;
    case 'pending':
      return <Clock className="h-4 w-4 text-gray-400" />;
    case 'skipped':
      return <div className="h-4 w-4 rounded-full bg-gray-300" />;
    default:
      return null;
  }
};

const getStatusColor = (status: ProgressStep['status']) => {
  switch (status) {
    case 'running':
      return 'bg-blue-100 text-blue-800';
    case 'completed':
      return 'bg-green-100 text-green-800';
    case 'failed':
      return 'bg-red-100 text-red-800';
    case 'pending':
      return 'bg-gray-100 text-gray-600';
    case 'skipped':
      return 'bg-yellow-100 text-yellow-800';
    default:
      return 'bg-gray-100 text-gray-600';
  }
};

export const ProgressNotification: React.FC<ProgressNotificationProps> = ({
  id,
  title,
  description,
  steps,
  overallProgress,
  status,
  canPause = false,
  canCancel = true,
  estimatedTimeRemaining,
  onPause,
  onResume,
  onCancel,
  onDismiss,
  className
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [startTime] = useState(new Date());
  const [elapsedTime, setElapsedTime] = useState(0);

  // Update elapsed time
  useEffect(() => {
    if (status === 'running') {
      const interval = setInterval(() => {
        setElapsedTime((Date.now() - startTime.getTime()) / 1000);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [status, startTime]);

  const completedSteps = steps.filter(step => step.status === 'completed').length;
  const failedSteps = steps.filter(step => step.status === 'failed').length;
  const currentStep = steps.find(step => step.status === 'running');

  const canDismiss = status === 'completed' || status === 'failed' || status === 'cancelled';

  return (
    <Card className={`${className} border-l-4 ${
      status === 'completed' ? 'border-l-green-500' :
      status === 'failed' ? 'border-l-red-500' :
      status === 'paused' ? 'border-l-yellow-500' :
      'border-l-blue-500'
    }`}>
      <CardContent className="p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex-1">
            <h4 className="font-medium text-sm">{title}</h4>
            {description && (
              <p className="text-xs text-muted-foreground mt-1">{description}</p>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={getStatusColor(status as any)}>
              {status === 'running' ? 'Em andamento' :
               status === 'completed' ? 'Concluído' :
               status === 'failed' ? 'Falhou' :
               status === 'paused' ? 'Pausado' :
               'Cancelado'}
            </Badge>
            
            {canDismiss && onDismiss && (
              <Button variant="ghost" size="sm" onClick={onDismiss}>
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2 mb-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {completedSteps}/{steps.length} etapas concluídas
            </span>
            <span className="font-medium">
              {Math.round(overallProgress)}%
            </span>
          </div>
          <Progress value={overallProgress} className="h-2" />
        </div>

        {/* Current Step */}
        {currentStep && (
          <div className="bg-muted/50 rounded-lg p-3 mb-3">
            <div className="flex items-center gap-2 mb-1">
              {getStatusIcon(currentStep.status)}
              <span className="text-sm font-medium">{currentStep.name}</span>
            </div>
            {currentStep.message && (
              <p className="text-xs text-muted-foreground ml-6">
                {currentStep.message}
              </p>
            )}
            {currentStep.progress !== undefined && (
              <Progress value={currentStep.progress} className="h-1 mt-2 ml-6" />
            )}
          </div>
        )}

        {/* Time Information */}
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
          <div className="flex items-center gap-4">
            <span>Tempo decorrido: {formatTime(elapsedTime)}</span>
            {estimatedTimeRemaining && status === 'running' && (
              <span>Restante: ~{formatTime(estimatedTimeRemaining)}</span>
            )}
          </div>
          
          {failedSteps > 0 && (
            <span className="text-red-600">
              {failedSteps} erro{failedSteps > 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* Step Details (Expandable) */}
        {steps.length > 1 && (
          <div className="space-y-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-xs p-0 h-auto"
            >
              {isExpanded ? 'Ocultar' : 'Ver'} detalhes das etapas
            </Button>
            
            {isExpanded && (
              <div className="space-y-2 pl-4 border-l-2 border-muted">
                {steps.map((step) => (
                  <div key={step.id} className="flex items-center gap-2">
                    {getStatusIcon(step.status)}
                    <span className="text-sm flex-1">{step.name}</span>
                    {step.status === 'running' && step.progress !== undefined && (
                      <span className="text-xs text-muted-foreground">
                        {Math.round(step.progress)}%
                      </span>
                    )}
                    {step.error && (
                      <span className="text-xs text-red-600" title={step.error}>
                        Erro
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        {status === 'running' && (
          <div className="flex gap-2 mt-4">
            {canPause && onPause && (
              <Button variant="outline" size="sm" onClick={onPause}>
                <Pause className="h-3 w-3 mr-1" />
                Pausar
              </Button>
            )}
            {canCancel && onCancel && (
              <Button variant="outline" size="sm" onClick={onCancel}>
                <Square className="h-3 w-3 mr-1" />
                Cancelar
              </Button>
            )}
          </div>
        )}

        {status === 'paused' && (
          <div className="flex gap-2 mt-4">
            {onResume && (
              <Button variant="outline" size="sm" onClick={onResume}>
                <Play className="h-3 w-3 mr-1" />
                Continuar
              </Button>
            )}
            {canCancel && onCancel && (
              <Button variant="outline" size="sm" onClick={onCancel}>
                <Square className="h-3 w-3 mr-1" />
                Cancelar
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Hook for managing progress notifications
export const useProgressNotification = () => {
  const [progressNotifications, setProgressNotifications] = useState<
    Map<string, ProgressNotificationProps>
  >(new Map());

  const createProgressNotification = (
    id: string,
    title: string,
    steps: Omit<ProgressStep, 'status'>[]
  ): ProgressNotificationProps => {
    const initialSteps: ProgressStep[] = steps.map(step => ({
      ...step,
      status: 'pending'
    }));

    const notification: ProgressNotificationProps = {
      id,
      title,
      steps: initialSteps,
      overallProgress: 0,
      status: 'running',
      canPause: true,
      canCancel: true
    };

    setProgressNotifications(prev => new Map(prev.set(id, notification)));
    return notification;
  };

  const updateProgressNotification = (
    id: string,
    updates: Partial<ProgressNotificationProps>
  ) => {
    setProgressNotifications(prev => {
      const current = prev.get(id);
      if (!current) return prev;
      
      const updated = { ...current, ...updates };
      return new Map(prev.set(id, updated));
    });
  };

  const updateStep = (
    notificationId: string,
    stepId: string,
    updates: Partial<ProgressStep>
  ) => {
    setProgressNotifications(prev => {
      const current = prev.get(notificationId);
      if (!current) return prev;

      const updatedSteps = current.steps.map(step =>
        step.id === stepId ? { ...step, ...updates } : step
      );

      const completedSteps = updatedSteps.filter(s => s.status === 'completed').length;
      const overallProgress = (completedSteps / updatedSteps.length) * 100;

      const updated = {
        ...current,
        steps: updatedSteps,
        overallProgress
      };

      return new Map(prev.set(notificationId, updated));
    });
  };

  const removeProgressNotification = (id: string) => {
    setProgressNotifications(prev => {
      const newMap = new Map(prev);
      newMap.delete(id);
      return newMap;
    });
  };

  return {
    progressNotifications: Array.from(progressNotifications.values()),
    createProgressNotification,
    updateProgressNotification,
    updateStep,
    removeProgressNotification
  };
};