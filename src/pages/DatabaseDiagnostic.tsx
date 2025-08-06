import React, { useState } from 'react';
import { runDatabaseDiagnostic, testSupabaseConnection } from '@/utils/databaseDiagnostic';
import { TableAccessVerifier } from '@/services/TableAccessVerifier';

const DatabaseDiagnostic: React.FC = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [lastReport, setLastReport] = useState<any>(null);

  // Override console.log to capture logs
  const captureConsole = () => {
    const originalLog = console.log;
    const originalError = console.error;
    const originalWarn = console.warn;
    
    const logCapture = (level: string, ...args: any[]) => {
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
      ).join(' ');
      
      setLogs(prev => [...prev, `[${level}] ${message}`]);
      
      // Still call original console methods
      if (level === 'ERROR') originalError(...args);
      else if (level === 'WARN') originalWarn(...args);
      else originalLog(...args);
    };

    console.log = (...args) => logCapture('LOG', ...args);
    console.error = (...args) => logCapture('ERROR', ...args);
    console.warn = (...args) => logCapture('WARN', ...args);

    return () => {
      console.log = originalLog;
      console.error = originalError;
      console.warn = originalWarn;
    };
  };

  const runFullDiagnostic = async () => {
    setIsRunning(true);
    setLogs([]);
    
    const restoreConsole = captureConsole();
    
    try {
      await runDatabaseDiagnostic();
      
      // Also generate a report for the UI
      const report = await TableAccessVerifier.generateDiagnosticReport();
      setLastReport(report);
      
    } catch (error) {
      console.error('Diagnostic failed:', error);
    } finally {
      restoreConsole();
      setIsRunning(false);
    }
  };

  const runQuickCheck = async () => {
    setIsRunning(true);
    setLogs([]);
    
    const restoreConsole = captureConsole();
    
    try {
      console.log('🚀 Running quick health check...');
      const isHealthy = await TableAccessVerifier.quickHealthCheck();
      
      if (isHealthy) {
        console.log('✅ All tables are accessible!');
      } else {
        console.log('❌ Some tables are not accessible');
      }
      
    } catch (error) {
      console.error('Quick check failed:', error);
    } finally {
      restoreConsole();
      setIsRunning(false);
    }
  };

  const testConnection = async () => {
    setIsRunning(true);
    setLogs([]);
    
    const restoreConsole = captureConsole();
    
    try {
      console.log('🔌 Testing Supabase connection...');
      const connected = await testSupabaseConnection();
      
      if (connected) {
        console.log('✅ Connection successful!');
      } else {
        console.log('❌ Connection failed!');
      }
      
    } catch (error) {
      console.error('Connection test failed:', error);
    } finally {
      restoreConsole();
      setIsRunning(false);
    }
  };

  const clearLogs = () => {
    setLogs([]);
    setLastReport(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">
            🏥 Database Diagnostic Tool
          </h1>
          
          <div className="mb-6">
            <p className="text-gray-600 mb-4">
              This tool helps diagnose database connectivity issues with your Supabase setup.
              Use it to verify that all tables are accessible and working correctly.
            </p>
            
            <div className="flex flex-wrap gap-4">
              <button
                onClick={testConnection}
                disabled={isRunning}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
              >
                🔌 Test Connection
              </button>
              
              <button
                onClick={runQuickCheck}
                disabled={isRunning}
                className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
              >
                🚀 Quick Check
              </button>
              
              <button
                onClick={runFullDiagnostic}
                disabled={isRunning}
                className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50"
              >
                🏥 Full Diagnostic
              </button>
              
              <button
                onClick={clearLogs}
                disabled={isRunning}
                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 disabled:opacity-50"
              >
                🧹 Clear Logs
              </button>
            </div>
          </div>

          {isRunning && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded">
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500 mr-2"></div>
                <span className="text-blue-700">Running diagnostic...</span>
              </div>
            </div>
          )}

          {lastReport && (
            <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded">
              <h3 className="text-lg font-semibold mb-2">📊 Last Report Summary</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="font-medium">Overall Health:</span>
                  <span className={`ml-2 px-2 py-1 rounded text-xs ${
                    lastReport.overallHealth === 'healthy' ? 'bg-green-100 text-green-800' :
                    lastReport.overallHealth === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {lastReport.overallHealth.toUpperCase()}
                  </span>
                </div>
                <div>
                  <span className="font-medium">Total Tables:</span>
                  <span className="ml-2">{lastReport.summary.totalTables}</span>
                </div>
                <div>
                  <span className="font-medium">Healthy:</span>
                  <span className="ml-2 text-green-600">{lastReport.summary.healthyTables}</span>
                </div>
                <div>
                  <span className="font-medium">Critical:</span>
                  <span className="ml-2 text-red-600">{lastReport.summary.criticalTables}</span>
                </div>
              </div>
              
              {lastReport.recommendations.length > 0 && (
                <div className="mt-4">
                  <h4 className="font-medium mb-2">💡 Recommendations:</h4>
                  <ul className="list-disc list-inside text-sm space-y-1">
                    {lastReport.recommendations.slice(0, 3).map((rec: string, index: number) => (
                      <li key={index} className="text-gray-700">{rec}</li>
                    ))}
                    {lastReport.recommendations.length > 3 && (
                      <li className="text-gray-500">... and {lastReport.recommendations.length - 3} more</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="bg-black text-green-400 p-4 rounded font-mono text-sm h-96 overflow-y-auto">
            <div className="mb-2 text-gray-400">Console Output:</div>
            {logs.length === 0 ? (
              <div className="text-gray-500">No logs yet. Click a button above to start testing.</div>
            ) : (
              logs.map((log, index) => (
                <div key={index} className="mb-1 whitespace-pre-wrap">
                  {log}
                </div>
              ))
            )}
          </div>

          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded">
            <h3 className="text-lg font-semibold text-yellow-800 mb-2">🚨 If You See Critical Errors:</h3>
            <ol className="list-decimal list-inside text-sm text-yellow-700 space-y-1">
              <li>Open your Supabase project dashboard</li>
              <li>Go to the SQL Editor</li>
              <li>Execute <code className="bg-yellow-100 px-1 rounded">DELETE_EVERYTHING_DATABASE.sql</code> first</li>
              <li>Then execute <code className="bg-yellow-100 px-1 rounded">CREATE_FRESH_DATABASE.sql</code></li>
              <li>Regenerate your TypeScript types</li>
              <li>Run the diagnostic again to verify the fix</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DatabaseDiagnostic;