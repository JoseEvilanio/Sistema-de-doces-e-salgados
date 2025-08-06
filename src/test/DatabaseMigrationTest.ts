// Comprehensive test for database migration and diagnostic systems
import { DatabaseHealthChecker } from '@/services/DatabaseHealthChecker';
import { TableAccessVerifier } from '@/services/TableAccessVerifier';
import { RLSPolicyValidator } from '@/services/RLSPolicyValidator';
import { MigrationExecutor } from '@/services/MigrationExecutor';
import { supabase } from '@/integrations/supabase/client';

export class DatabaseMigrationTest {
  private healthChecker = new DatabaseHealthChecker();
  private tableVerifier = new TableAccessVerifier();
  private rlsValidator = new RLSPolicyValidator();
  private migrationExecutor = new MigrationExecutor();

  /**
   * Run comprehensive database migration test
   */
  async runComprehensiveTest(): Promise<{
    success: boolean;
    results: any[];
    errors: string[];
    recommendations: string[];
  }> {
    const results: any[] = [];
    const errors: string[] = [];
    const recommendations: string[] = [];

    console.log('🚀 Starting comprehensive database migration test...');

    try {
      // Test 1: Basic connectivity
      console.log('📡 Testing database connectivity...');
      const connectionTest = await this.testDatabaseConnectivity();
      results.push({ test: 'Database Connectivity', ...connectionTest });
      
      if (!connectionTest.success) {
        errors.push('Database connectivity failed');
        return { success: false, results, errors, recommendations };
      }

      // Test 2: Authentication status
      console.log('🔐 Testing authentication status...');
      const authTest = await this.testAuthenticationStatus();
      results.push({ test: 'Authentication Status', ...authTest });

      // Test 3: Table existence and accessibility
      console.log('📋 Testing table accessibility...');
      const tableTest = await this.testTableAccessibility();
      results.push({ test: 'Table Accessibility', ...tableTest });

      // Test 4: RLS policy validation
      console.log('🛡️ Testing RLS policies...');
      const rlsTest = await this.testRLSPolicies();
      results.push({ test: 'RLS Policies', ...rlsTest });

      // Test 5: CRUD operations
      console.log('⚡ Testing CRUD operations...');
      const crudTest = await this.testCRUDOperations();
      results.push({ test: 'CRUD Operations', ...crudTest });

      // Test 6: Diagnostic system functionality
      console.log('🔍 Testing diagnostic systems...');
      const diagnosticTest = await this.testDiagnosticSystems();
      results.push({ test: 'Diagnostic Systems', ...diagnosticTest });

      // Analyze results and generate recommendations
      const overallSuccess = results.every(r => r.success);
      
      if (!overallSuccess) {
        const failedTests = results.filter(r => !r.success);
        errors.push(`${failedTests.length} tests failed: ${failedTests.map(t => t.test).join(', ')}`);
      }

      // Generate recommendations based on results
      recommendations.push(...this.generateRecommendations(results));

      console.log(`✅ Test completed. Overall success: ${overallSuccess}`);

      return {
        success: overallSuccess,
        results,
        errors,
        recommendations
      };

    } catch (error) {
      errors.push(`Test execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { success: false, results, errors, recommendations };
    }
  }

  /**
   * Test database connectivity
   */
  private async testDatabaseConnectivity(): Promise<{
    success: boolean;
    details: any;
    issues: string[];
  }> {
    const issues: string[] = [];

    try {
      const connectionStatus = await this.healthChecker.verifyConnection();
      
      if (!connectionStatus.isConnected) {
        issues.push('Database connection failed');
        issues.push(...connectionStatus.errors);
      }

      return {
        success: connectionStatus.isConnected,
        details: {
          latency: connectionStatus.latency,
          supabaseUrl: connectionStatus.supabaseUrl,
          projectRef: connectionStatus.projectRef
        },
        issues
      };

    } catch (error) {
      issues.push(`Connectivity test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { success: false, details: {}, issues };
    }
  }

  /**
   * Test authentication status
   */
  private async testAuthenticationStatus(): Promise<{
    success: boolean;
    details: any;
    issues: string[];
  }> {
    const issues: string[] = [];

    try {
      const authStatus = await this.healthChecker.checkAuthenticationStatus();
      
      if (!authStatus.isAuthenticated) {
        issues.push('User not authenticated');
        issues.push(...authStatus.errors);
      }

      return {
        success: authStatus.isAuthenticated,
        details: {
          userId: authStatus.userId,
          email: authStatus.email
        },
        issues
      };

    } catch (error) {
      issues.push(`Authentication test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { success: false, details: {}, issues };
    }
  }

  /**
   * Test table accessibility
   */
  private async testTableAccessibility(): Promise<{
    success: boolean;
    details: any;
    issues: string[];
  }> {
    const issues: string[] = [];
    const tableResults: any = {};

    try {
      const requiredTables = ['recipe_categories', 'ingredients', 'recipes', 'recipe_ingredients'];
      
      for (const tableName of requiredTables) {
        const tableStatus = await this.healthChecker.verifyTableAccess(tableName);
        
        tableResults[tableName] = {
          canRead: tableStatus.canRead,
          canWrite: tableStatus.canWrite,
          canDelete: tableStatus.canDelete,
          recordCount: tableStatus.recordCount,
          errors: tableStatus.errors
        };

        if (!tableStatus.canRead) {
          issues.push(`Cannot read from table '${tableName}'`);
          issues.push(...tableStatus.errors);
        }
      }

      const allTablesAccessible = Object.values(tableResults).every((t: any) => t.canRead);

      return {
        success: allTablesAccessible,
        details: tableResults,
        issues
      };

    } catch (error) {
      issues.push(`Table accessibility test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { success: false, details: {}, issues };
    }
  }

  /**
   * Test RLS policies
   */
  private async testRLSPolicies(): Promise<{
    success: boolean;
    details: any;
    issues: string[];
  }> {
    const issues: string[] = [];
    const policyResults: any = {};

    try {
      const tables = ['recipe_categories', 'ingredients', 'recipes', 'recipe_ingredients'];
      
      for (const tableName of tables) {
        const policyCheck = await this.rlsValidator.quickPolicyCheck(tableName);
        
        policyResults[tableName] = {
          rlsEnabled: policyCheck.rlsEnabled,
          hasBasicPolicies: policyCheck.hasBasicPolicies,
          issues: policyCheck.issues
        };

        if (policyCheck.issues.length > 0) {
          issues.push(`RLS issues for '${tableName}': ${policyCheck.issues.join(', ')}`);
        }
      }

      const allPoliciesValid = Object.values(policyResults).every((p: any) => p.issues.length === 0);

      return {
        success: allPoliciesValid,
        details: policyResults,
        issues
      };

    } catch (error) {
      issues.push(`RLS policy test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { success: false, details: {}, issues };
    }
  }

  /**
   * Test CRUD operations
   */
  private async testCRUDOperations(): Promise<{
    success: boolean;
    details: any;
    issues: string[];
  }> {
    const issues: string[] = [];
    const crudResults: any = {};

    try {
      // Get current user for testing
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        issues.push('Cannot test CRUD operations without authenticated user');
        return { success: false, details: {}, issues };
      }

      // Test ingredients table (most critical)
      const ingredientsTest = await this.tableVerifier.quickAccessTest('ingredients', user.id);
      crudResults.ingredients = ingredientsTest;

      if (!ingredientsTest.canRead || !ingredientsTest.canWrite) {
        issues.push('Ingredients table CRUD operations failed');
        issues.push(...ingredientsTest.errors);
      }

      // Test recipe_categories table
      const categoriesTest = await this.tableVerifier.quickAccessTest('recipe_categories');
      crudResults.recipe_categories = categoriesTest;

      if (!categoriesTest.canRead) {
        issues.push('Recipe categories table read access failed');
        issues.push(...categoriesTest.errors);
      }

      const overallSuccess = ingredientsTest.canRead && ingredientsTest.canWrite && categoriesTest.canRead;

      return {
        success: overallSuccess,
        details: crudResults,
        issues
      };

    } catch (error) {
      issues.push(`CRUD operations test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { success: false, details: {}, issues };
    }
  }

  /**
   * Test diagnostic systems
   */
  private async testDiagnosticSystems(): Promise<{
    success: boolean;
    details: any;
    issues: string[];
  }> {
    const issues: string[] = [];
    const diagnosticResults: any = {};

    try {
      // Test health checker
      const healthReport = await this.healthChecker.generateDiagnosticReport();
      diagnosticResults.healthCheck = {
        overallHealth: healthReport.overallHealth,
        connectionStatus: healthReport.connectionStatus.isConnected,
        authStatus: healthReport.authStatus.isAuthenticated,
        tableCount: healthReport.tableStatuses.length,
        recommendations: healthReport.recommendations.length
      };

      if (healthReport.overallHealth === 'critical') {
        issues.push('Health checker reports critical issues');
        issues.push(...healthReport.recommendations);
      }

      // Test schema validation
      const schemaValidation = await this.migrationExecutor.validateSchema();
      diagnosticResults.schemaValidation = {
        valid: schemaValidation.valid,
        issueCount: schemaValidation.issues.length,
        recommendationCount: schemaValidation.recommendations.length
      };

      if (!schemaValidation.valid) {
        issues.push('Schema validation failed');
        issues.push(...schemaValidation.issues);
      }

      const overallSuccess = healthReport.overallHealth !== 'critical' && schemaValidation.valid;

      return {
        success: overallSuccess,
        details: diagnosticResults,
        issues
      };

    } catch (error) {
      issues.push(`Diagnostic systems test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { success: false, details: {}, issues };
    }
  }

  /**
   * Generate recommendations based on test results
   */
  private generateRecommendations(results: any[]): string[] {
    const recommendations: string[] = [];

    // Check for connectivity issues
    const connectivityResult = results.find(r => r.test === 'Database Connectivity');
    if (connectivityResult && !connectivityResult.success) {
      recommendations.push('Run the UNIFIED_DATABASE_MIGRATION.sql script in Supabase SQL panel');
      recommendations.push('Verify Supabase project configuration and API keys');
    }

    // Check for authentication issues
    const authResult = results.find(r => r.test === 'Authentication Status');
    if (authResult && !authResult.success) {
      recommendations.push('Ensure user is properly authenticated before testing database operations');
      recommendations.push('Check authentication flow and session management');
    }

    // Check for table access issues
    const tableResult = results.find(r => r.test === 'Table Accessibility');
    if (tableResult && !tableResult.success) {
      recommendations.push('Execute the unified migration script to create missing tables');
      recommendations.push('Verify RLS policies are not blocking legitimate access');
    }

    // Check for RLS issues
    const rlsResult = results.find(r => r.test === 'RLS Policies');
    if (rlsResult && !rlsResult.success) {
      recommendations.push('Review and update RLS policies using the migration script');
      recommendations.push('Ensure policies allow authenticated users to access their own data');
    }

    // Check for CRUD issues
    const crudResult = results.find(r => r.test === 'CRUD Operations');
    if (crudResult && !crudResult.success) {
      recommendations.push('Verify table permissions and RLS policy configuration');
      recommendations.push('Test with a properly authenticated user account');
    }

    // General recommendations
    if (recommendations.length === 0) {
      recommendations.push('All tests passed! Database is properly configured and accessible.');
    } else {
      recommendations.push('After implementing fixes, re-run this test to verify resolution');
    }

    return recommendations;
  }

  /**
   * Quick test to check if the original 42P01 error is resolved
   */
  async testOriginalIssueResolution(): Promise<{
    resolved: boolean;
    details: string;
  }> {
    try {
      // Test the specific operation that was failing
      const { data, error } = await supabase
        .from('ingredients')
        .select('*')
        .limit(1);

      if (error) {
        if (error.code === '42P01') {
          return {
            resolved: false,
            details: 'Original 42P01 error still present - table does not exist'
          };
        } else if (error.code === 'PGRST301') {
          return {
            resolved: true,
            details: 'Table exists but RLS is blocking access (expected for unauthenticated users)'
          };
        } else {
          return {
            resolved: false,
            details: `Different error encountered: ${error.message} (${error.code})`
          };
        }
      }

      return {
        resolved: true,
        details: 'Table accessible and returning data successfully'
      };

    } catch (error) {
      return {
        resolved: false,
        details: `Test failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Generate a summary report
   */
  generateSummaryReport(testResults: any): string {
    const { success, results, errors, recommendations } = testResults;
    
    let report = '# Database Migration Test Report\n\n';
    report += `**Overall Status:** ${success ? '✅ PASSED' : '❌ FAILED'}\n`;
    report += `**Test Date:** ${new Date().toISOString()}\n\n`;

    report += '## Test Results\n\n';
    results.forEach((result: any) => {
      const status = result.success ? '✅' : '❌';
      report += `${status} **${result.test}**\n`;
      
      if (result.issues && result.issues.length > 0) {
        report += '   - Issues:\n';
        result.issues.forEach((issue: string) => {
          report += `     - ${issue}\n`;
        });
      }
      report += '\n';
    });

    if (errors.length > 0) {
      report += '## Errors\n\n';
      errors.forEach(error => {
        report += `- ${error}\n`;
      });
      report += '\n';
    }

    if (recommendations.length > 0) {
      report += '## Recommendations\n\n';
      recommendations.forEach(rec => {
        report += `- ${rec}\n`;
      });
      report += '\n';
    }

    return report;
  }
}