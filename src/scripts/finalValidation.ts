// Final validation script for the recipe system
import { execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

interface ValidationResult {
  category: string;
  status: 'pass' | 'fail' | 'warning';
  message: string;
  details?: string[];
}

class FinalValidator {
  private results: ValidationResult[] = [];
  private projectRoot: string;

  constructor(projectRoot: string) {
    this.projectRoot = projectRoot;
  }

  async runAllValidations(): Promise<{
    passed: number;
    failed: number;
    warnings: number;
    results: ValidationResult[];
  }> {
    console.log('🔍 Iniciando validação final do sistema de receitas...\n');

    // Run all validation categories
    await this.validateTypeScript();
    await this.validateTests();
    await this.validateLinting();
    await this.validateBuild();
    await this.validateAccessibility();
    await this.validatePerformance();
    await this.validateSecurity();
    await this.validateDocumentation();

    // Generate summary
    const passed = this.results.filter(r => r.status === 'pass').length;
    const failed = this.results.filter(r => r.status === 'fail').length;
    const warnings = this.results.filter(r => r.status === 'warning').length;

    this.generateReport();

    return { passed, failed, warnings, results: this.results };
  }

  private async validateTypeScript(): Promise<void> {
    console.log('📝 Validando TypeScript...');

    try {
      // Check TypeScript compilation
      execSync('npx tsc --noEmit', { 
        cwd: this.projectRoot,
        stdio: 'pipe'
      });

      this.addResult({
        category: 'TypeScript',
        status: 'pass',
        message: 'Compilação TypeScript bem-sucedida'
      });
    } catch (error) {
      this.addResult({
        category: 'TypeScript',
        status: 'fail',
        message: 'Erros de compilação TypeScript encontrados',
        details: [error.toString()]
      });
    }

    // Check for any/unknown types
    try {
      const output = execSync('grep -r "any\\|unknown" src/components/recipes src/hooks src/services --include="*.ts" --include="*.tsx"', {
        cwd: this.projectRoot,
        encoding: 'utf8'
      });

      if (output.trim()) {
        this.addResult({
          category: 'TypeScript',
          status: 'warning',
          message: 'Tipos any/unknown encontrados',
          details: output.split('\n').filter(line => line.trim())
        });
      }
    } catch {
      // No any/unknown types found - this is good
      this.addResult({
        category: 'TypeScript',
        status: 'pass',
        message: 'Nenhum tipo any/unknown encontrado'
      });
    }
  }

  private async validateTests(): Promise<void> {
    console.log('🧪 Validando testes...');

    try {
      // Run all tests
      const output = execSync('npm run test -- --reporter=json', {
        cwd: this.projectRoot,
        encoding: 'utf8'
      });

      const testResults = JSON.parse(output);
      const totalTests = testResults.numTotalTests;
      const passedTests = testResults.numPassedTests;
      const failedTests = testResults.numFailedTests;

      if (failedTests === 0) {
        this.addResult({
          category: 'Tests',
          status: 'pass',
          message: `Todos os ${totalTests} testes passaram`
        });
      } else {
        this.addResult({
          category: 'Tests',
          status: 'fail',
          message: `${failedTests} de ${totalTests} testes falharam`
        });
      }

      // Check test coverage
      const coverageOutput = execSync('npm run test:coverage -- --reporter=json-summary', {
        cwd: this.projectRoot,
        encoding: 'utf8'
      });

      const coverage = JSON.parse(coverageOutput);
      const linesCoverage = coverage.total.lines.pct;
      const branchesCoverage = coverage.total.branches.pct;

      if (linesCoverage >= 80 && branchesCoverage >= 70) {
        this.addResult({
          category: 'Coverage',
          status: 'pass',
          message: `Cobertura adequada: ${linesCoverage}% linhas, ${branchesCoverage}% branches`
        });
      } else {
        this.addResult({
          category: 'Coverage',
          status: 'warning',
          message: `Cobertura baixa: ${linesCoverage}% linhas, ${branchesCoverage}% branches`
        });
      }
    } catch (error) {
      this.addResult({
        category: 'Tests',
        status: 'fail',
        message: 'Erro ao executar testes',
        details: [error.toString()]
      });
    }
  }

  private async validateLinting(): Promise<void> {
    console.log('🔍 Validando linting...');

    try {
      // Run ESLint
      execSync('npx eslint src/components/recipes src/hooks src/services --ext .ts,.tsx', {
        cwd: this.projectRoot,
        stdio: 'pipe'
      });

      this.addResult({
        category: 'Linting',
        status: 'pass',
        message: 'Nenhum erro de linting encontrado'
      });
    } catch (error) {
      const output = error.stdout?.toString() || error.message;
      const errorCount = (output.match(/error/gi) || []).length;
      const warningCount = (output.match(/warning/gi) || []).length;

      if (errorCount > 0) {
        this.addResult({
          category: 'Linting',
          status: 'fail',
          message: `${errorCount} erros de linting encontrados`,
          details: [output]
        });
      } else if (warningCount > 0) {
        this.addResult({
          category: 'Linting',
          status: 'warning',
          message: `${warningCount} avisos de linting encontrados`,
          details: [output]
        });
      }
    }

    // Check for console.log statements
    try {
      const output = execSync('grep -r "console\\." src/components/recipes src/hooks src/services --include="*.ts" --include="*.tsx"', {
        cwd: this.projectRoot,
        encoding: 'utf8'
      });

      if (output.trim()) {
        this.addResult({
          category: 'Code Quality',
          status: 'warning',
          message: 'Statements console.log encontrados',
          details: output.split('\n').filter(line => line.trim())
        });
      }
    } catch {
      // No console.log found - this is good
    }
  }

  private async validateBuild(): Promise<void> {
    console.log('🏗️ Validando build...');

    try {
      // Run build
      execSync('npm run build', {
        cwd: this.projectRoot,
        stdio: 'pipe'
      });

      this.addResult({
        category: 'Build',
        status: 'pass',
        message: 'Build executado com sucesso'
      });

      // Check bundle size
      const distPath = join(this.projectRoot, 'dist');
      if (existsSync(distPath)) {
        const bundleSize = this.getFolderSize(distPath);
        const bundleSizeMB = bundleSize / (1024 * 1024);

        if (bundleSizeMB < 5) {
          this.addResult({
            category: 'Bundle Size',
            status: 'pass',
            message: `Tamanho do bundle: ${bundleSizeMB.toFixed(2)}MB`
          });
        } else if (bundleSizeMB < 10) {
          this.addResult({
            category: 'Bundle Size',
            status: 'warning',
            message: `Bundle grande: ${bundleSizeMB.toFixed(2)}MB`
          });
        } else {
          this.addResult({
            category: 'Bundle Size',
            status: 'fail',
            message: `Bundle muito grande: ${bundleSizeMB.toFixed(2)}MB`
          });
        }
      }
    } catch (error) {
      this.addResult({
        category: 'Build',
        status: 'fail',
        message: 'Erro no build',
        details: [error.toString()]
      });
    }
  }

  private async validateAccessibility(): Promise<void> {
    console.log('♿ Validando acessibilidade...');

    // Check for accessibility attributes
    const accessibilityChecks = [
      {
        pattern: 'aria-label',
        description: 'ARIA labels'
      },
      {
        pattern: 'aria-describedby',
        description: 'ARIA descriptions'
      },
      {
        pattern: 'role=',
        description: 'ARIA roles'
      },
      {
        pattern: 'alt=',
        description: 'Alt text para imagens'
      }
    ];

    let accessibilityScore = 0;

    for (const check of accessibilityChecks) {
      try {
        const output = execSync(`grep -r "${check.pattern}" src/components/recipes --include="*.tsx"`, {
          cwd: this.projectRoot,
          encoding: 'utf8'
        });

        if (output.trim()) {
          accessibilityScore++;
        }
      } catch {
        // Pattern not found
      }
    }

    if (accessibilityScore >= 3) {
      this.addResult({
        category: 'Accessibility',
        status: 'pass',
        message: `Boas práticas de acessibilidade implementadas (${accessibilityScore}/4)`
      });
    } else {
      this.addResult({
        category: 'Accessibility',
        status: 'warning',
        message: `Acessibilidade pode ser melhorada (${accessibilityScore}/4)`
      });
    }

    // Check for semantic HTML
    try {
      const output = execSync('grep -r "<main\\|<nav\\|<header\\|<section\\|<article" src/components/recipes --include="*.tsx"', {
        cwd: this.projectRoot,
        encoding: 'utf8'
      });

      if (output.trim()) {
        this.addResult({
          category: 'Semantic HTML',
          status: 'pass',
          message: 'HTML semântico utilizado'
        });
      } else {
        this.addResult({
          category: 'Semantic HTML',
          status: 'warning',
          message: 'Pouco uso de HTML semântico'
        });
      }
    } catch {
      this.addResult({
        category: 'Semantic HTML',
        status: 'warning',
        message: 'HTML semântico não encontrado'
      });
    }
  }

  private async validatePerformance(): Promise<void> {
    console.log('⚡ Validando performance...');

    // Check for React.memo usage
    try {
      const output = execSync('grep -r "React\\.memo\\|memo(" src/components/recipes --include="*.tsx"', {
        cwd: this.projectRoot,
        encoding: 'utf8'
      });

      const memoCount = output.split('\n').filter(line => line.trim()).length;
      
      if (memoCount >= 5) {
        this.addResult({
          category: 'Performance',
          status: 'pass',
          message: `Otimizações React.memo implementadas (${memoCount} componentes)`
        });
      } else {
        this.addResult({
          category: 'Performance',
          status: 'warning',
          message: `Poucas otimizações React.memo (${memoCount} componentes)`
        });
      }
    } catch {
      this.addResult({
        category: 'Performance',
        status: 'warning',
        message: 'Nenhuma otimização React.memo encontrada'
      });
    }

    // Check for useCallback/useMemo usage
    try {
      const output = execSync('grep -r "useCallback\\|useMemo" src/components/recipes src/hooks --include="*.ts" --include="*.tsx"', {
        cwd: this.projectRoot,
        encoding: 'utf8'
      });

      const hookCount = output.split('\n').filter(line => line.trim()).length;
      
      if (hookCount >= 10) {
        this.addResult({
          category: 'Performance Hooks',
          status: 'pass',
          message: `Hooks de performance utilizados (${hookCount} ocorrências)`
        });
      } else {
        this.addResult({
          category: 'Performance Hooks',
          status: 'warning',
          message: `Poucos hooks de performance (${hookCount} ocorrências)`
        });
      }
    } catch {
      this.addResult({
        category: 'Performance Hooks',
        status: 'warning',
        message: 'Hooks de performance não encontrados'
      });
    }
  }

  private async validateSecurity(): Promise<void> {
    console.log('🔒 Validando segurança...');

    // Check for potential security issues
    const securityPatterns = [
      {
        pattern: 'dangerouslySetInnerHTML',
        message: 'Uso de dangerouslySetInnerHTML encontrado',
        severity: 'fail'
      },
      {
        pattern: 'eval\\(',
        message: 'Uso de eval() encontrado',
        severity: 'fail'
      },
      {
        pattern: 'innerHTML',
        message: 'Uso de innerHTML encontrado',
        severity: 'warning'
      }
    ];

    let securityIssues = 0;

    for (const pattern of securityPatterns) {
      try {
        const output = execSync(`grep -r "${pattern.pattern}" src/components/recipes src/hooks src/services --include="*.ts" --include="*.tsx"`, {
          cwd: this.projectRoot,
          encoding: 'utf8'
        });

        if (output.trim()) {
          securityIssues++;
          this.addResult({
            category: 'Security',
            status: pattern.severity as 'pass' | 'fail' | 'warning',
            message: pattern.message,
            details: output.split('\n').filter(line => line.trim())
          });
        }
      } catch {
        // Pattern not found - this is good for security
      }
    }

    if (securityIssues === 0) {
      this.addResult({
        category: 'Security',
        status: 'pass',
        message: 'Nenhum problema de segurança óbvio encontrado'
      });
    }

    // Check for input sanitization
    try {
      const output = execSync('grep -r "sanitize\\|escape\\|validate" src/utils --include="*.ts"', {
        cwd: this.projectRoot,
        encoding: 'utf8'
      });

      if (output.trim()) {
        this.addResult({
          category: 'Input Validation',
          status: 'pass',
          message: 'Funções de sanitização/validação encontradas'
        });
      } else {
        this.addResult({
          category: 'Input Validation',
          status: 'warning',
          message: 'Poucas funções de sanitização/validação'
        });
      }
    } catch {
      this.addResult({
        category: 'Input Validation',
        status: 'warning',
        message: 'Sanitização de input não encontrada'
      });
    }
  }

  private async validateDocumentation(): Promise<void> {
    console.log('📚 Validando documentação...');

    // Check for README files
    const readmeExists = existsSync(join(this.projectRoot, 'README.md'));
    if (readmeExists) {
      this.addResult({
        category: 'Documentation',
        status: 'pass',
        message: 'README.md encontrado'
      });
    } else {
      this.addResult({
        category: 'Documentation',
        status: 'warning',
        message: 'README.md não encontrado'
      });
    }

    // Check for JSDoc comments
    try {
      const output = execSync('grep -r "/\\*\\*" src/components/recipes src/hooks src/services --include="*.ts" --include="*.tsx"', {
        cwd: this.projectRoot,
        encoding: 'utf8'
      });

      const docCount = output.split('\n').filter(line => line.trim()).length;
      
      if (docCount >= 10) {
        this.addResult({
          category: 'Code Documentation',
          status: 'pass',
          message: `Documentação JSDoc encontrada (${docCount} comentários)`
        });
      } else {
        this.addResult({
          category: 'Code Documentation',
          status: 'warning',
          message: `Pouca documentação JSDoc (${docCount} comentários)`
        });
      }
    } catch {
      this.addResult({
        category: 'Code Documentation',
        status: 'warning',
        message: 'Documentação JSDoc não encontrada'
      });
    }

    // Check for type definitions
    try {
      const output = execSync('find src/types -name "*.ts" | wc -l', {
        cwd: this.projectRoot,
        encoding: 'utf8'
      });

      const typeFileCount = parseInt(output.trim());
      
      if (typeFileCount >= 1) {
        this.addResult({
          category: 'Type Definitions',
          status: 'pass',
          message: `Definições de tipos encontradas (${typeFileCount} arquivos)`
        });
      } else {
        this.addResult({
          category: 'Type Definitions',
          status: 'warning',
          message: 'Poucas definições de tipos'
        });
      }
    } catch {
      this.addResult({
        category: 'Type Definitions',
        status: 'warning',
        message: 'Definições de tipos não encontradas'
      });
    }
  }

  private addResult(result: ValidationResult): void {
    this.results.push(result);
    
    const icon = result.status === 'pass' ? '✅' : 
                 result.status === 'fail' ? '❌' : '⚠️';
    
    console.log(`  ${icon} ${result.message}`);
    
    if (result.details && result.details.length > 0) {
      result.details.forEach(detail => {
        console.log(`    ${detail}`);
      });
    }
  }

  private getFolderSize(folderPath: string): number {
    try {
      const output = execSync(`du -sb "${folderPath}"`, { encoding: 'utf8' });
      return parseInt(output.split('\t')[0]);
    } catch {
      return 0;
    }
  }

  private generateReport(): void {
    const reportPath = join(this.projectRoot, 'validation-report.md');
    
    let report = '# Relatório de Validação Final\n\n';
    report += `**Data:** ${new Date().toLocaleString('pt-BR')}\n\n`;
    
    const passed = this.results.filter(r => r.status === 'pass').length;
    const failed = this.results.filter(r => r.status === 'fail').length;
    const warnings = this.results.filter(r => r.status === 'warning').length;
    
    report += '## Resumo\n\n';
    report += `- ✅ Passou: ${passed}\n`;
    report += `- ❌ Falhou: ${failed}\n`;
    report += `- ⚠️ Avisos: ${warnings}\n\n`;
    
    // Overall status
    let overallStatus = 'APROVADO';
    if (failed > 0) {
      overallStatus = 'REPROVADO';
    } else if (warnings > 5) {
      overallStatus = 'APROVADO COM RESSALVAS';
    }
    
    report += `**Status Geral:** ${overallStatus}\n\n`;
    
    // Detailed results by category
    const categories = [...new Set(this.results.map(r => r.category))];
    
    categories.forEach(category => {
      report += `## ${category}\n\n`;
      
      const categoryResults = this.results.filter(r => r.category === category);
      categoryResults.forEach(result => {
        const icon = result.status === 'pass' ? '✅' : 
                     result.status === 'fail' ? '❌' : '⚠️';
        
        report += `${icon} ${result.message}\n`;
        
        if (result.details && result.details.length > 0) {
          result.details.forEach(detail => {
            report += `   - ${detail}\n`;
          });
        }
        
        report += '\n';
      });
    });
    
    // Recommendations
    report += '## Recomendações\n\n';
    
    if (failed > 0) {
      report += '### Crítico\n';
      this.results.filter(r => r.status === 'fail').forEach(result => {
        report += `- Corrigir: ${result.message}\n`;
      });
      report += '\n';
    }
    
    if (warnings > 0) {
      report += '### Melhorias Sugeridas\n';
      this.results.filter(r => r.status === 'warning').forEach(result => {
        report += `- Considerar: ${result.message}\n`;
      });
      report += '\n';
    }
    
    if (failed === 0 && warnings <= 5) {
      report += 'Sistema está em excelente estado! Continue mantendo a qualidade.\n\n';
    }
    
    writeFileSync(reportPath, report, 'utf8');
    console.log(`\n📄 Relatório salvo em: ${reportPath}`);
  }
}

// Main execution
async function main() {
  const projectRoot = process.cwd();
  const validator = new FinalValidator(projectRoot);
  
  try {
    const summary = await validator.runAllValidations();
    
    console.log('\n' + '='.repeat(50));
    console.log('📊 RESUMO FINAL');
    console.log('='.repeat(50));
    console.log(`✅ Passou: ${summary.passed}`);
    console.log(`❌ Falhou: ${summary.failed}`);
    console.log(`⚠️ Avisos: ${summary.warnings}`);
    
    let overallStatus = 'APROVADO ✅';
    if (summary.failed > 0) {
      overallStatus = 'REPROVADO ❌';
    } else if (summary.warnings > 5) {
      overallStatus = 'APROVADO COM RESSALVAS ⚠️';
    }
    
    console.log(`\n🎯 Status Geral: ${overallStatus}`);
    console.log('='.repeat(50));
    
    // Exit with appropriate code
    process.exit(summary.failed > 0 ? 1 : 0);
    
  } catch (error) {
    console.error('❌ Erro durante a validação:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

export { FinalValidator };