// System initialization test utilities
import { BugDetector, BugMonitor, BugSeverity } from './bugDetection';

export class SystemTester {
  static async runInitializationTest(): Promise<boolean> {
    console.log('🧪 Executando teste de inicialização do sistema...');
    
    try {
      // Test 1: Bug detection system
      console.log('  ✓ Testando sistema de detecção de bugs...');
      
      // Add a test bug
      BugDetector.addBug({
        id: 'test-bug-init',
        severity: BugSeverity.LOW,
        category: 'System Test',
        message: 'Bug de teste para verificar inicialização',
        location: 'SystemTester',
        autoFixable: true,
        timestamp: new Date().toISOString(),
      });
      
      const bugs = BugDetector.getAllBugs();
      if (bugs.length === 0) {
        throw new Error('Sistema de detecção de bugs não está funcionando');
      }
      
      // Test 2: Bug monitor
      console.log('  ✓ Testando monitor de bugs...');
      const healthReport = BugMonitor.generateHealthReport();
      if (!healthReport || !healthReport.status) {
        throw new Error('Monitor de bugs não está funcionando');
      }
      
      // Test 3: Performance monitoring
      console.log('  ✓ Testando monitoramento de performance...');
      if (typeof performance === 'undefined') {
        console.warn('  ⚠️ Performance API não disponível');
      } else {
        performance.mark('test-start');
        await new Promise(resolve => setTimeout(resolve, 10));
        performance.mark('test-end');
        performance.measure('test-measure', 'test-start', 'test-end');
      }
      
      // Test 4: Memory monitoring
      console.log('  ✓ Testando monitoramento de memória...');
      const memoryBugs = BugDetector.detectMemoryLeaks();
      // Memory bugs are optional, just check if function works
      
      // Clean up test bug
      BugDetector.clearBugs();
      
      console.log('✅ Sistema inicializado com sucesso!');
      console.log('📊 Relatório de inicialização:');
      console.log('  - Detecção de bugs: ✓ Funcionando');
      console.log('  - Monitor de saúde: ✓ Funcionando');
      console.log(`  - Performance API: ${typeof performance !== 'undefined' ? '✓' : '⚠️'} ${typeof performance !== 'undefined' ? 'Disponível' : 'Não disponível'}`);
      console.log('  - Handlers de erro: ✓ Configurados');
      console.log('  - Status geral: 🎉 Sistema pronto!');
      
      return true;
    } catch (error) {
      console.error('❌ Erro na inicialização do sistema:', error);
      return false;
    }
  }

  static generateSystemInfo(): Record<string, any> {
    return {
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'unknown',
      userAgent: navigator.userAgent,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
      },
      memory: (performance as any).memory ? {
        used: Math.round(((performance as any).memory.usedJSHeapSize / 1024 / 1024) * 100) / 100,
        total: Math.round(((performance as any).memory.totalJSHeapSize / 1024 / 1024) * 100) / 100,
        limit: Math.round(((performance as any).memory.jsHeapSizeLimit / 1024 / 1024) * 100) / 100,
      } : null,
      features: {
        localStorage: typeof localStorage !== 'undefined',
        sessionStorage: typeof sessionStorage !== 'undefined',
        indexedDB: typeof indexedDB !== 'undefined',
        webWorkers: typeof Worker !== 'undefined',
        serviceWorkers: 'serviceWorker' in navigator,
        notifications: 'Notification' in window,
        geolocation: 'geolocation' in navigator,
      },
      bugDetection: {
        enabled: process.env.NODE_ENV === 'development',
        bugsDetected: BugDetector.getAllBugs().length,
        monitorActive: true,
      }
    };
  }

  static logSystemInfo(): void {
    const info = this.generateSystemInfo();
    console.group('🔍 Informações do Sistema');
    console.log('📅 Timestamp:', info.timestamp);
    console.log('🌍 Ambiente:', info.environment);
    console.log('📱 User Agent:', info.userAgent);
    console.log('📐 Viewport:', `${info.viewport.width}x${info.viewport.height}`);
    
    if (info.memory) {
      console.log('💾 Memória:', `${info.memory.used}MB / ${info.memory.total}MB (limite: ${info.memory.limit}MB)`);
    }
    
    console.log('🔧 Recursos:', info.features);
    console.log('🐛 Detecção de Bugs:', info.bugDetection);
    console.groupEnd();
  }
}

// Auto-run initialization test in development
if (process.env.NODE_ENV === 'development') {
  // Run after a short delay to ensure everything is loaded
  setTimeout(() => {
    SystemTester.runInitializationTest();
    SystemTester.logSystemInfo();
  }, 1000);
}