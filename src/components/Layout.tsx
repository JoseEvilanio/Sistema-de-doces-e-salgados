// Main layout component with responsive sidebar and header
import React from 'react';
import { Header } from '@/components/Header';
import { Sidebar } from '@/components/Sidebar';
import { GlobalFeedbackCoordinator } from '@/components/GlobalFeedbackSystem';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { PerformanceMonitor } from '@/components/optimized/PerformanceMonitor';
import { cn } from '@/lib/utils';

interface LayoutProps {
  children: React.ReactNode;
  className?: string;
}

export const Layout: React.FC<LayoutProps> = ({ children, className }) => {
  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background flex flex-col">
        {/* Header */}
        <Header />
        
        <div className="flex flex-1">
          {/* Desktop Sidebar - only visible on desktop */}
          <div className="hidden lg:block">
            <Sidebar />
          </div>
          
          {/* Main content */}
          <main className={cn(
            'flex-1 min-w-0 min-h-0', // min-w-0 prevents flex item from overflowing, min-h-0 allows flex shrinking
            'lg:ml-0', // No margin on desktop (sidebar is positioned)
            className
          )}>
            <ErrorBoundary
              fallback={
                <div className="flex items-center justify-center h-full p-8">
                  <div className="text-center">
                    <h2 className="text-xl font-semibold mb-2">Ops! Algo deu errado</h2>
                    <p className="text-muted-foreground mb-4">
                      Ocorreu um erro inesperado nesta página.
                    </p>
                    <button 
                      onClick={() => window.location.reload()}
                      className="px-4 py-2 bg-brown-warm text-white rounded-md hover:bg-brown-warm/90"
                    >
                      Recarregar Página
                    </button>
                  </div>
                </div>
              }
            >
              <div className="w-full h-full">
                {children}
              </div>
            </ErrorBoundary>
          </main>
        </div>
        
        {/* Global Feedback System */}
        <GlobalFeedbackCoordinator />
        
        {/* Performance Monitor (development only) */}
        <PerformanceMonitor />
      </div>
    </ErrorBoundary>
  );
};

export default Layout;