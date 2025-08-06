// Performance monitoring component for development and debugging (DISABLED)
import React, { useState, useEffect, memo } from 'react';

interface PerformanceMetrics {
  renderTime: number;
  memoryUsage: number;
  cacheHitRate: number;
  apiResponseTime: number;
  componentCount: number;
  reRenderCount: number;
}

interface PerformanceMonitorProps {
  enabled?: boolean;
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  className?: string;
}

export const PerformanceMonitor = memo<PerformanceMonitorProps>(({
  enabled = process.env.NODE_ENV === 'development',
  position = 'bottom-right',
  className
}) => {
  // Component disabled - return null to hide completely
  return null;
});

PerformanceMonitor.displayName = 'PerformanceMonitor';

// Hook for component-level performance monitoring
export const useComponentPerformance = (componentName: string) => {
  const renderCountRef = React.useRef(0);
  const lastRenderTimeRef = React.useRef(Date.now());
  const [performanceData, setPerformanceData] = useState({
    renderCount: 0,
    averageRenderTime: 0,
    lastRenderTime: 0
  });

  React.useEffect(() => {
    renderCountRef.current += 1;
    const now = Date.now();
    const timeSinceLastRender = now - lastRenderTimeRef.current;
    lastRenderTimeRef.current = now;

    setPerformanceData(prev => ({
      renderCount: renderCountRef.current,
      averageRenderTime: prev.averageRenderTime === 0 
        ? timeSinceLastRender 
        : (prev.averageRenderTime + timeSinceLastRender) / 2,
      lastRenderTime: timeSinceLastRender
    }));

    // Log performance in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Performance] ${componentName} - Render #${renderCountRef.current}, Time: ${timeSinceLastRender}ms`);
      
      // Warn about frequent re-renders
      if (timeSinceLastRender < 16 && renderCountRef.current > 5) {
        console.warn(`[Performance Warning] ${componentName} is re-rendering frequently (${timeSinceLastRender}ms intervals)`);
      }
    }
  });

  const resetCounter = React.useCallback(() => {
    renderCountRef.current = 0;
    setPerformanceData({
      renderCount: 0,
      averageRenderTime: 0,
      lastRenderTime: 0
    });
  }, []);

  return {
    ...performanceData,
    resetCounter
  };
};