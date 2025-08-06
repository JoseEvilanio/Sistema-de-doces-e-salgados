// Hook for database health monitoring
import { useState, useEffect, useCallback } from 'react';
import { DatabaseHealthChecker, DiagnosticReport } from '@/services/DatabaseHealthChecker';

interface UseDatabaseHealthOptions {
  autoRefresh?: boolean;
  refreshInterval?: number;
  runOnMount?: boolean;
}

interface DatabaseHealthState {
  report: DiagnosticReport | null;
  loading: boolean;
  error: string | null;
  lastChecked: Date | null;
}

export const useDatabaseHealth = (options: UseDatabaseHealthOptions = {}) => {
  const {
    autoRefresh = false,
    refreshInterval = 30000,
    runOnMount = true
  } = options;

  const [state, setState] = useState<DatabaseHealthState>({
    report: null,
    loading: false,
    error: null,
    lastChecked: null
  });

  const healthChecker = new DatabaseHealthChecker();

  const runDiagnostics = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const report = await healthChecker.generateDiagnosticReport();
      setState({
        report,
        loading: false,
        error: null,
        lastChecked: new Date()
      });
      return report;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to run diagnostics';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage
      }));
      throw error;
    }
  }, []);

  const runQuickCheck = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true }));
    
    try {
      const result = await healthChecker.quickHealthCheck();
      setState(prev => ({
        ...prev,
        loading: false,
        error: result.healthy ? null : `Issues found: ${result.issues.join(', ')}`,
        lastChecked: new Date()
      }));
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Quick check failed';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage
      }));
      throw error;
    }
  }, []);

  const checkConnection = useCallback(async () => {
    try {
      const connectionStatus = await healthChecker.verifyConnection();
      return connectionStatus;
    } catch (error) {
      console.error('Connection check failed:', error);
      throw error;
    }
  }, []);

  const checkTableAccess = useCallback(async (tableName: string) => {
    try {
      const tableStatus = await healthChecker.verifyTableAccess(tableName);
      return tableStatus;
    } catch (error) {
      console.error(`Table access check failed for ${tableName}:`, error);
      throw error;
    }
  }, []);

  // Run initial diagnostics on mount
  useEffect(() => {
    if (runOnMount) {
      runDiagnostics();
    }
  }, [runOnMount, runDiagnostics]);

  // Set up auto-refresh
  useEffect(() => {
    if (autoRefresh && refreshInterval > 0) {
      const interval = setInterval(() => {
        runQuickCheck();
      }, refreshInterval);

      return () => clearInterval(interval);
    }
  }, [autoRefresh, refreshInterval, runQuickCheck]);

  return {
    ...state,
    runDiagnostics,
    runQuickCheck,
    checkConnection,
    checkTableAccess,
    isHealthy: state.report?.overallHealth === 'healthy',
    hasWarnings: state.report?.overallHealth === 'warning',
    isCritical: state.report?.overallHealth === 'critical'
  };
};

// Simplified hook for just checking if the database is accessible
export const useQuickDatabaseCheck = () => {
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const healthChecker = new DatabaseHealthChecker();

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await healthChecker.quickHealthCheck();
      setIsHealthy(result.healthy);
      
      if (!result.healthy) {
        setError(result.issues.join(', '));
      }
      
      return result.healthy;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Health check failed';
      setError(errorMessage);
      setIsHealthy(false);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return {
    isHealthy,
    loading,
    error,
    checkHealth
  };
};