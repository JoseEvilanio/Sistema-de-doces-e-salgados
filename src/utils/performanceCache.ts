// Simple cache implementation for performance optimization
import { LRUCache } from 'lru-cache';

// Cache configuration interface
interface CacheConfig {
  maxSize: number;
  ttl: number; // Time to live in milliseconds
  staleWhileRevalidate?: number;
  onEviction?: (key: string, value: any) => void;
}

// Default cache configurations for different data types
const CACHE_CONFIGS = {
  recipes: {
    maxSize: 100,
    ttl: 5 * 60 * 1000, // 5 minutes
    staleWhileRevalidate: 2 * 60 * 1000 // 2 minutes
  },
  ingredients: {
    maxSize: 500,
    ttl: 15 * 60 * 1000, // 15 minutes
    staleWhileRevalidate: 5 * 60 * 1000
  },
  costCalculations: {
    maxSize: 200,
    ttl: 10 * 60 * 1000, // 10 minutes
    staleWhileRevalidate: 3 * 60 * 1000
  },
  searchResults: {
    maxSize: 50,
    ttl: 2 * 60 * 1000, // 2 minutes
    staleWhileRevalidate: 1 * 60 * 1000
  },
  userPreferences: {
    maxSize: 10,
    ttl: 30 * 60 * 1000, // 30 minutes
    staleWhileRevalidate: 10 * 60 * 1000
  }
};

// Enhanced cache entry with metadata
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  accessCount: number;
  lastAccessed: number;
  computationTime?: number;
  size?: number;
}

// Intelligent cache class with advanced features
class IntelligentCache<T> {
  private cache: LRUCache<string, CacheEntry<T>>;
  private config: CacheConfig;
  private hitCount = 0;
  private missCount = 0;
  private evictionCount = 0;
  private backgroundRefreshPromises = new Map<string, Promise<T>>();

  constructor(config: CacheConfig) {
    this.config = config;
    this.cache = new LRUCache({
      max: config.maxSize,
      ttl: config.ttl,
      dispose: (value, key) => {
        this.evictionCount++;
        config.onEviction?.(key, value.data);
      }
    });
  }

  // Get item from cache with intelligent refresh logic
  async get(
    key: string, 
    fetchFn?: () => Promise<T>,
    options: { forceRefresh?: boolean; computeSize?: (data: T) => number } = {}
  ): Promise<T | null> {
    const entry = this.cache.get(key);
    const now = Date.now();

    // Force refresh if requested
    if (options.forceRefresh && fetchFn) {
      return this.fetchAndCache(key, fetchFn, options.computeSize);
    }

    // Cache hit - update access metadata
    if (entry) {
      entry.accessCount++;
      entry.lastAccessed = now;
      this.hitCount++;

      // Check if data is stale but still within stale-while-revalidate window
      const age = now - entry.timestamp;
      const isStale = age > this.config.ttl;
      const canServeStale = this.config.staleWhileRevalidate && 
                           age < (this.config.ttl + this.config.staleWhileRevalidate);

      if (isStale && canServeStale && fetchFn) {
        // Serve stale data immediately, refresh in background
        this.backgroundRefresh(key, fetchFn, options.computeSize);
      }

      return entry.data;
    }

    // Cache miss
    this.missCount++;
    
    if (fetchFn) {
      return this.fetchAndCache(key, fetchFn, options.computeSize);
    }

    return null;
  }

  // Set item in cache with metadata
  set(key: string, data: T, computationTime?: number, computeSize?: (data: T) => number): void {
    const now = Date.now();
    const entry: CacheEntry<T> = {
      data,
      timestamp: now,
      accessCount: 1,
      lastAccessed: now,
      computationTime,
      size: computeSize ? computeSize(data) : undefined
    };

    this.cache.set(key, entry);
  }

  // Delete item from cache
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  // Clear entire cache
  clear(): void {
    this.cache.clear();
    this.hitCount = 0;
    this.missCount = 0;
    this.evictionCount = 0;
  }

  // Get cache statistics
  getStats() {
    const totalRequests = this.hitCount + this.missCount;
    const hitRate = totalRequests > 0 ? (this.hitCount / totalRequests) * 100 : 0;
    
    return {
      size: this.cache.size,
      maxSize: this.config.maxSize,
      hitCount: this.hitCount,
      missCount: this.missCount,
      evictionCount: this.evictionCount,
      hitRate: Math.round(hitRate * 100) / 100,
      memoryUsage: this.estimateMemoryUsage()
    };
  }

  // Get most accessed items
  getMostAccessed(limit: number = 10): Array<{ key: string; accessCount: number; data: T }> {
    const entries: Array<{ key: string; accessCount: number; data: T }> = [];
    
    for (const [key, entry] of this.cache.entries()) {
      entries.push({ key, accessCount: entry.accessCount, data: entry.data });
    }
    
    return entries
      .sort((a, b) => b.accessCount - a.accessCount)
      .slice(0, limit);
  }

  // Private methods
  private async fetchAndCache(
    key: string, 
    fetchFn: () => Promise<T>,
    computeSize?: (data: T) => number
  ): Promise<T> {
    const startTime = Date.now();
    
    try {
      const data = await fetchFn();
      const computationTime = Date.now() - startTime;
      this.set(key, data, computationTime, computeSize);
      return data;
    } catch (error) {
      // Don't cache errors, but log them
      console.warn(`Cache fetch failed for key ${key}:`, error);
      throw error;
    }
  }

  private async backgroundRefresh(
    key: string, 
    fetchFn: () => Promise<T>,
    computeSize?: (data: T) => number
  ): Promise<void> {
    // Prevent multiple background refreshes for the same key
    if (this.backgroundRefreshPromises.has(key)) {
      return;
    }

    const refreshPromise = this.fetchAndCache(key, fetchFn, computeSize)
      .catch(error => {
        console.warn(`Background refresh failed for key ${key}:`, error);
      })
      .finally(() => {
        this.backgroundRefreshPromises.delete(key);
      });

    this.backgroundRefreshPromises.set(key, refreshPromise as Promise<T>);
  }

  private estimateMemoryUsage(): number {
    let totalSize = 0;
    
    for (const [key, entry] of this.cache.entries()) {
      // Rough estimation: key size + entry metadata + data size
      totalSize += key.length * 2; // UTF-16 characters
      totalSize += 64; // Estimated metadata size
      
      if (entry.size) {
        totalSize += entry.size;
      } else {
        // Rough estimation based on JSON serialization
        try {
          totalSize += JSON.stringify(entry.data).length * 2;
        } catch {
          totalSize += 1024; // Fallback estimate
        }
      }
    }
    
    return totalSize;
  }
}

// Global cache instances
const caches = {
  recipes: new IntelligentCache(CACHE_CONFIGS.recipes),
  ingredients: new IntelligentCache(CACHE_CONFIGS.ingredients),
  costCalculations: new IntelligentCache(CACHE_CONFIGS.costCalculations),
  searchResults: new IntelligentCache(CACHE_CONFIGS.searchResults),
  userPreferences: new IntelligentCache(CACHE_CONFIGS.userPreferences)
};

// Cache manager for coordinating multiple caches
class CacheManager {
  private caches: Record<string, IntelligentCache<any>>;

  constructor(caches: Record<string, IntelligentCache<any>>) {
    this.caches = caches;
  }

  // Get cache by name
  getCache<T>(name: string): IntelligentCache<T> | null {
    return this.caches[name] || null;
  }

  // Get combined statistics for all caches
  getAllStats() {
    const stats: Record<string, any> = {};
    let totalMemory = 0;
    let totalHitRate = 0;
    let cacheCount = 0;

    for (const [name, cache] of Object.entries(this.caches)) {
      const cacheStats = cache.getStats();
      stats[name] = cacheStats;
      totalMemory += cacheStats.memoryUsage;
      totalHitRate += cacheStats.hitRate;
      cacheCount++;
    }

    return {
      individual: stats,
      summary: {
        totalMemoryUsage: totalMemory,
        averageHitRate: cacheCount > 0 ? totalHitRate / cacheCount : 0,
        totalCaches: cacheCount
      }
    };
  }

  // Clear all caches
  clearAll(): void {
    for (const cache of Object.values(this.caches)) {
      cache.clear();
    }
  }
}

// Create global cache manager
const cacheManager = new CacheManager(caches);

// Utility functions for common caching patterns
export const CacheUtils = {
  // Generate cache key from object
  generateKey(prefix: string, params: Record<string, any>): string {
    const sortedParams = Object.keys(params)
      .sort()
      .reduce((result, key) => {
        result[key] = params[key];
        return result;
      }, {} as Record<string, any>);
    
    return `${prefix}:${JSON.stringify(sortedParams)}`;
  }
};

// Export cache instances and manager
export { caches, cacheManager, IntelligentCache };
export type { CacheConfig, CacheEntry };