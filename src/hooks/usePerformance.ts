// Performance optimization hooks
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';

/**
 * Hook for debouncing values
 */
export const useDebounce = <T>(value: T, delay: number): T => {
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

/**
 * Hook for throttling function calls
 */
export const useThrottle = <T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T => {
  const lastRun = useRef(Date.now());

  return useCallback(
    ((...args) => {
      if (Date.now() - lastRun.current >= delay) {
        callback(...args);
        lastRun.current = Date.now();
      }
    }) as T,
    [callback, delay]
  );
};

/**
 * Hook for memoizing expensive calculations
 */
export const useMemoizedCalculation = <T>(
  calculation: () => T,
  dependencies: any[]
): T => {
  return useMemo(calculation, dependencies);
};

/**
 * Hook for lazy loading components
 */
export const useLazyLoad = (threshold: number = 0.1) => {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, [threshold]);

  return { ref, isVisible };
};

/**
 * Hook for virtual scrolling (simplified version)
 */
export const useVirtualScroll = <T>(
  items: T[],
  itemHeight: number,
  containerHeight: number
) => {
  const [scrollTop, setScrollTop] = useState(0);

  const visibleItems = useMemo(() => {
    const startIndex = Math.floor(scrollTop / itemHeight);
    const endIndex = Math.min(
      startIndex + Math.ceil(containerHeight / itemHeight) + 1,
      items.length
    );

    return {
      startIndex,
      endIndex,
      items: items.slice(startIndex, endIndex),
      totalHeight: items.length * itemHeight,
      offsetY: startIndex * itemHeight
    };
  }, [items, itemHeight, containerHeight, scrollTop]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  return {
    visibleItems,
    handleScroll,
    totalHeight: visibleItems.totalHeight
  };
};

/**
 * Hook for performance monitoring
 */
export const usePerformanceMonitor = (componentName: string) => {
  const renderCount = useRef(0);
  const startTime = useRef(Date.now());

  useEffect(() => {
    renderCount.current += 1;
  });

  const logPerformance = useCallback((operation: string) => {
    const endTime = Date.now();
    const duration = endTime - startTime.current;
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Performance] ${componentName} - ${operation}: ${duration}ms (renders: ${renderCount.current})`);
    }
    
    startTime.current = endTime;
  }, [componentName]);

  return { logPerformance, renderCount: renderCount.current };
};

/**
 * Hook for caching expensive operations
 */
export const useCache = <T>(key: string, factory: () => T, dependencies: any[]): T => {
  const cache = useRef<Map<string, { value: T; deps: any[] }>>(new Map());

  return useMemo(() => {
    const cached = cache.current.get(key);
    
    // Check if cache is valid
    if (cached && JSON.stringify(cached.deps) === JSON.stringify(dependencies)) {
      return cached.value;
    }

    // Calculate new value
    const value = factory();
    cache.current.set(key, { value, deps: [...dependencies] });
    
    return value;
  }, [key, factory, ...dependencies]);
};

/**
 * Hook for batch updates
 */
export const useBatchUpdates = <T>(initialValue: T) => {
  const [value, setValue] = useState(initialValue);
  const pendingUpdates = useRef<((prev: T) => T)[]>([]);
  const timeoutRef = useRef<NodeJS.Timeout>();

  const batchUpdate = useCallback((updater: (prev: T) => T) => {
    pendingUpdates.current.push(updater);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setValue(prev => {
        let result = prev;
        pendingUpdates.current.forEach(update => {
          result = update(result);
        });
        pendingUpdates.current = [];
        return result;
      });
    }, 16); // Next frame
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return [value, batchUpdate] as const;
};

/**
 * Hook for optimized re-renders
 */
export const useOptimizedRender = <T extends Record<string, any>>(
  props: T,
  compareKeys?: (keyof T)[]
): T => {
  const prevProps = useRef<T>(props);
  const memoizedProps = useRef<T>(props);

  const hasChanged = useMemo(() => {
    const keysToCompare = compareKeys || (Object.keys(props) as (keyof T)[]);
    
    return keysToCompare.some(key => {
      const current = props[key];
      const previous = prevProps.current[key];
      
      // Deep comparison for objects and arrays
      if (typeof current === 'object' && current !== null) {
        return JSON.stringify(current) !== JSON.stringify(previous);
      }
      
      return current !== previous;
    });
  }, [props, compareKeys]);

  if (hasChanged) {
    memoizedProps.current = props;
    prevProps.current = props;
  }

  return memoizedProps.current;
};

/**
 * Hook for memory usage monitoring
 */
export const useMemoryMonitor = () => {
  const [memoryInfo, setMemoryInfo] = useState<{
    used: number;
    total: number;
    percentage: number;
  } | null>(null);

  useEffect(() => {
    const updateMemoryInfo = () => {
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        const used = memory.usedJSHeapSize;
        const total = memory.totalJSHeapSize;
        const percentage = (used / total) * 100;

        setMemoryInfo({ used, total, percentage });
      }
    };

    updateMemoryInfo();
    const interval = setInterval(updateMemoryInfo, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  return memoryInfo;
};

/**
 * Hook for optimized list rendering
 */
export const useOptimizedList = <T>(
  items: T[],
  keyExtractor: (item: T, index: number) => string,
  maxVisible: number = 50
) => {
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: maxVisible });

  const visibleItems = useMemo(() => {
    return items.slice(visibleRange.start, visibleRange.end).map((item, index) => ({
      item,
      key: keyExtractor(item, visibleRange.start + index),
      index: visibleRange.start + index
    }));
  }, [items, visibleRange, keyExtractor]);

  const loadMore = useCallback(() => {
    setVisibleRange(prev => ({
      start: prev.start,
      end: Math.min(prev.end + maxVisible, items.length)
    }));
  }, [items.length, maxVisible]);

  const hasMore = visibleRange.end < items.length;

  return {
    visibleItems,
    loadMore,
    hasMore,
    totalCount: items.length,
    visibleCount: visibleItems.length
  };
};