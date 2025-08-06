// Performance optimization hooks for debouncing, throttling, and memoization
import { useCallback, useEffect, useRef, useMemo, useState } from 'react';

// Debounce hook for delaying function execution
export const useDebounce = <T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T => {
  const timeoutRef = useRef<NodeJS.Timeout>();
  const callbackRef = useRef(callback);

  // Update callback ref when callback changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return useCallback(
    ((...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, delay);
    }) as T,
    [delay]
  );
};

// Debounced value hook
export const useDebouncedValue = <T>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

// Throttle hook for limiting function execution frequency
export const useThrottle = <T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T => {
  const lastCallRef = useRef<number>(0);
  const timeoutRef = useRef<NodeJS.Timeout>();
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return useCallback(
    ((...args: Parameters<T>) => {
      const now = Date.now();
      const timeSinceLastCall = now - lastCallRef.current;

      if (timeSinceLastCall >= delay) {
        lastCallRef.current = now;
        callbackRef.current(...args);
      } else {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = setTimeout(() => {
          lastCallRef.current = Date.now();
          callbackRef.current(...args);
        }, delay - timeSinceLastCall);
      }
    }) as T,
    [delay]
  );
};

// Memoized callback with stable reference
export const useStableCallback = <T extends (...args: any[]) => any>(
  callback: T
): T => {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  return useCallback(
    ((...args: Parameters<T>) => callbackRef.current(...args)) as T,
    []
  );
};

// Previous value hook for comparison
export const usePrevious = <T>(value: T): T | undefined => {
  const ref = useRef<T>();

  useEffect(() => {
    ref.current = value;
  }, [value]);

  return ref.current;
};

// Deep comparison memoization
export const useDeepMemo = <T>(factory: () => T, deps: React.DependencyList): T => {
  const ref = useRef<{ deps: React.DependencyList; value: T }>();

  const hasChanged = !ref.current || !deepEqual(ref.current.deps, deps);

  if (hasChanged) {
    ref.current = {
      deps: [...deps],
      value: factory(),
    };
  }

  return ref.current.value;
};

// Deep equality check
const deepEqual = (a: any, b: any): boolean => {
  if (a === b) return true;
  if (a == null || b == null) return false;
  if (typeof a !== typeof b) return false;

  if (typeof a === 'object') {
    if (Array.isArray(a) !== Array.isArray(b)) return false;

    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      return a.every((item, index) => deepEqual(item, b[index]));
    }

    const keysA = Object.keys(a);
    const keysB = Object.keys(b);

    if (keysA.length !== keysB.length) return false;

    return keysA.every(key => deepEqual(a[key], b[key]));
  }

  return false;
};

// Intersection Observer hook for lazy loading
export const useIntersectionObserver = (
  options: IntersectionObserverInit = {}
): [React.RefCallback<Element>, boolean] => {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [element, setElement] = useState<Element | null>(null);

  const ref = useCallback((node: Element | null) => {
    setElement(node);
  }, []);

  useEffect(() => {
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsIntersecting(entry.isIntersecting);
      },
      {
        threshold: 0.1,
        rootMargin: '50px',
        ...options,
      }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [element, options]);

  return [ref, isIntersecting];
};

// Virtual scrolling hook
export const useVirtualScrolling = <T>(
  items: T[],
  itemHeight: number,
  containerHeight: number,
  overscan: number = 5
) => {
  const [scrollTop, setScrollTop] = useState(0);

  const visibleRange = useMemo(() => {
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIndex = Math.min(
      items.length - 1,
      Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
    );

    return { startIndex, endIndex };
  }, [scrollTop, itemHeight, containerHeight, items.length, overscan]);

  const visibleItems = useMemo(() => {
    return items.slice(visibleRange.startIndex, visibleRange.endIndex + 1).map((item, index) => ({
      item,
      index: visibleRange.startIndex + index,
      offsetTop: (visibleRange.startIndex + index) * itemHeight,
    }));
  }, [items, visibleRange, itemHeight]);

  const totalHeight = items.length * itemHeight;

  const handleScroll = useCallback((event: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(event.currentTarget.scrollTop);
  }, []);

  return {
    visibleItems,
    totalHeight,
    handleScroll,
    visibleRange,
  };
};

// Performance monitoring hook
export const usePerformanceMonitor = (componentName: string, enabled: boolean = false) => {
  const renderStartTime = useRef<number>();
  const renderCount = useRef(0);
  const totalRenderTime = useRef(0);

  if (enabled && process.env.NODE_ENV === 'development') {
    renderStartTime.current = performance.now();
    renderCount.current += 1;
  }

  useEffect(() => {
    if (enabled && process.env.NODE_ENV === 'development' && renderStartTime.current) {
      const renderTime = performance.now() - renderStartTime.current;
      totalRenderTime.current += renderTime;
      
      const avgRenderTime = totalRenderTime.current / renderCount.current;
      
      console.log(`[Performance] ${componentName}:`, {
        renderTime: `${renderTime.toFixed(2)}ms`,
        avgRenderTime: `${avgRenderTime.toFixed(2)}ms`,
        renderCount: renderCount.current,
      });

      // Warn about slow renders
      if (renderTime > 16) {
        console.warn(`[Performance Warning] ${componentName} took ${renderTime.toFixed(2)}ms to render (>16ms)`);
      }
    }
  });

  return {
    renderCount: renderCount.current,
    avgRenderTime: renderCount.current > 0 ? totalRenderTime.current / renderCount.current : 0,
  };
};

// Batch updates hook
export const useBatchedUpdates = <T>(
  initialValue: T,
  batchDelay: number = 100
): [T, (updater: (prev: T) => T) => void, () => void] => {
  const [value, setValue] = useState<T>(initialValue);
  const pendingUpdatesRef = useRef<Array<(prev: T) => T>>([]);
  const timeoutRef = useRef<NodeJS.Timeout>();

  const flushUpdates = useCallback(() => {
    if (pendingUpdatesRef.current.length > 0) {
      setValue(currentValue => {
        return pendingUpdatesRef.current.reduce(
          (acc, updater) => updater(acc),
          currentValue
        );
      });
      pendingUpdatesRef.current = [];
    }
  }, []);

  const batchUpdate = useCallback((updater: (prev: T) => T) => {
    pendingUpdatesRef.current.push(updater);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(flushUpdates, batchDelay);
  }, [flushUpdates, batchDelay]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return [value, batchUpdate, flushUpdates];
};

// Memory usage monitoring hook
export const useMemoryMonitor = (componentName: string, enabled: boolean = false) => {
  const [memoryInfo, setMemoryInfo] = useState<{
    usedJSHeapSize: number;
    totalJSHeapSize: number;
    jsHeapSizeLimit: number;
  } | null>(null);

  useEffect(() => {
    if (!enabled || process.env.NODE_ENV !== 'development') return;

    const checkMemory = () => {
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        setMemoryInfo({
          usedJSHeapSize: memory.usedJSHeapSize,
          totalJSHeapSize: memory.totalJSHeapSize,
          jsHeapSizeLimit: memory.jsHeapSizeLimit,
        });

        const usedMB = memory.usedJSHeapSize / 1024 / 1024;
        const totalMB = memory.totalJSHeapSize / 1024 / 1024;
        
        console.log(`[Memory] ${componentName}:`, {
          used: `${usedMB.toFixed(2)}MB`,
          total: `${totalMB.toFixed(2)}MB`,
          usage: `${((usedMB / totalMB) * 100).toFixed(1)}%`,
        });

        // Warn about high memory usage
        if (usedMB > 100) {
          console.warn(`[Memory Warning] ${componentName} is using ${usedMB.toFixed(2)}MB of memory`);
        }
      }
    };

    checkMemory();
    const interval = setInterval(checkMemory, 5000); // Check every 5 seconds

    return () => clearInterval(interval);
  }, [componentName, enabled]);

  return memoryInfo;
};

// Render optimization hook
export const useRenderOptimization = (
  dependencies: React.DependencyList,
  componentName: string = 'Component'
) => {
  const renderCount = useRef(0);
  const lastDependencies = useRef<React.DependencyList>();
  const unnecessaryRenders = useRef(0);

  renderCount.current += 1;

  useEffect(() => {
    if (lastDependencies.current) {
      const hasRealChange = dependencies.some((dep, index) => 
        dep !== lastDependencies.current![index]
      );

      if (!hasRealChange) {
        unnecessaryRenders.current += 1;
        console.warn(
          `[Render Optimization] ${componentName} re-rendered without dependency changes. ` +
          `Unnecessary renders: ${unnecessaryRenders.current}/${renderCount.current}`
        );
      }
    }

    lastDependencies.current = [...dependencies];
  });

  return {
    renderCount: renderCount.current,
    unnecessaryRenders: unnecessaryRenders.current,
    renderEfficiency: renderCount.current > 0 
      ? ((renderCount.current - unnecessaryRenders.current) / renderCount.current) * 100 
      : 100,
  };
};