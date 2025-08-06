// Component for smooth transitions between loading and content states
import React, { useState, useEffect, ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { LoadingType, LoadingState } from '@/hooks/useLoadingStates';

interface LoadingTransitionProps {
  isLoading: boolean;
  loadingType?: LoadingType;
  loadingState?: LoadingState;
  children: ReactNode;
  className?: string;
  minLoadingTime?: number;
  onTransitionComplete?: () => void;
}

export const LoadingTransition: React.FC<LoadingTransitionProps> = ({
  isLoading,
  loadingType = LoadingType.SKELETON,
  loadingState,
  children,
  className = '',
  minLoadingTime = 300,
  onTransitionComplete
}) => {
  const [showContent, setShowContent] = useState(!isLoading);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    if (!isLoading) {
      const elapsed = Date.now() - startTime;
      const remainingTime = Math.max(0, minLoadingTime - elapsed);
      
      setTimeout(() => {
        setShowContent(true);
        onTransitionComplete?.();
      }, remainingTime);
    } else {
      setShowContent(false);
    }
  }, [isLoading, minLoadingTime, startTime, onTransitionComplete]);

  const getLoadingComponent = () => {
    switch (loadingType) {
      case LoadingType.SKELETON:
        return (
          <div className="space-y-4">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        );
      
      case LoadingType.SPINNER:
        return (
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brown-warm"></div>
            {loadingState?.message && (
              <span className="ml-3 text-muted-foreground">{loadingState.message}</span>
            )}
          </div>
        );
      
      case LoadingType.PROGRESS:
        return (
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-sm text-muted-foreground mb-2">
                {loadingState?.message || 'Carregando...'}
              </div>
              {loadingState?.progress !== undefined && (
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-brown-warm h-2 rounded-full transition-all duration-300"
                    style={{ width: `${loadingState.progress}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        );
      
      case LoadingType.SHIMMER:
        return (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-muted rounded w-full"></div>
              </div>
            ))}
          </div>
        );
      
      case LoadingType.PULSE:
        return (
          <div className="flex items-center justify-center p-8">
            <div className="w-4 h-4 bg-brown-warm rounded-full animate-pulse"></div>
          </div>
        );
      
      default:
        return (
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brown-warm"></div>
          </div>
        );
    }
  };

  return (
    <div className={className}>
      {!showContent ? (
        <div className="animate-in fade-in-0 duration-300">
          {getLoadingComponent()}
        </div>
      ) : (
        <div className="animate-in fade-in-0 duration-300">
          {children}
        </div>
      )}
    </div>
  );
};

// Simplified list transition component
interface ListTransitionProps<T> {
  items: T[];
  isLoading: boolean;
  renderItem: (item: T, index: number) => ReactNode;
  renderSkeleton: (index: number) => ReactNode;
  skeletonCount?: number;
  className?: string;
}

export const ListTransition = <T extends { id?: string | number }>({
  items,
  isLoading,
  renderItem,
  renderSkeleton,
  skeletonCount = 3,
  className = ''
}: ListTransitionProps<T>) => {
  return (
    <div className={className}>
      {isLoading ? (
        <div className="space-y-4 animate-in fade-in-0 duration-300">
          {Array.from({ length: skeletonCount }).map((_, index) => (
            <div key={`skeleton-${index}`} className="animate-pulse">
              {renderSkeleton(index)}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4 animate-in fade-in-0 duration-300">
          {items.map((item, index) => (
            <div key={item.id || index} className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300" style={{ animationDelay: `${index * 50}ms` }}>
              {renderItem(item, index)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Simplified overlay loading component
interface OverlayLoadingProps {
  isLoading: boolean;
  message?: string;
  progress?: number;
  className?: string;
}

export const OverlayLoading: React.FC<OverlayLoadingProps> = ({
  isLoading,
  message = 'Carregando...',
  progress,
  className = ''
}) => {
  if (!isLoading) return null;

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-background/80 ${className}`}>
      <div className="bg-card p-6 rounded-lg shadow-lg border animate-in fade-in-0 zoom-in-95 duration-300">
        <div className="flex items-center space-x-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brown-warm"></div>
          <div>
            <div className="font-medium">{message}</div>
            {progress !== undefined && (
              <div className="mt-2">
                <div className="text-sm text-muted-foreground mb-1">
                  {Math.round(progress)}%
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-brown-warm h-2 rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Simplified button loading component
interface LoadingButtonProps {
  isLoading: boolean;
  loadingText?: string;
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

export const LoadingButton: React.FC<LoadingButtonProps> = ({
  isLoading,
  loadingText,
  children,
  onClick,
  disabled,
  className = ''
}) => {
  return (
    <button
      className={`${className} ${isLoading ? 'opacity-75 cursor-not-allowed' : ''}`}
      disabled={disabled || isLoading}
      onClick={onClick}
    >
      {isLoading ? (
        <div className="flex items-center justify-center animate-in fade-in-0 duration-200">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
          {loadingText || 'Carregando...'}
        </div>
      ) : (
        <div className="animate-in fade-in-0 duration-200">
          {children}
        </div>
      )}
    </button>
  );
};