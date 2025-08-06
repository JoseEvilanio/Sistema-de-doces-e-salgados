// TableAccessVerifier - Component to verify database table accessibility
import { supabase } from '@/integrations/supabase/client';

export interface TableAccessStatus {
  tableName: string;
  canRead: boolean;
  canWrite: boolean;
  canDelete: boolean;
  rlsEnabled: boolean;
  errors: string[];
  lastChecked: Date;
}

export interface CRUDTestResult {
  operation: 'CREATE' | 'READ' | 'UPDATE' | 'DELETE';
  success: boolean;
  error?: string;
  details?: any;
}

export interface TableVerificationResult {
  tableName: string;
  exists: boolean;
  accessible: boolean;
  crudResults: CRUDTestResult[];
  overallStatus: 'healthy' | 'warning' | 'critical';
  recommendations: string[];
}

export class TableAccessVerifier {
  private static readonly REQUIRED_TABLES = [
    'recipe_categories',
    'ingredients', 
    'recipes',
    'recipe_ingredients'
  ];

  private static readonly TEST_USER_ID = '12345678-1234-1234-1234-123456789012';

  /**
   * Verify access to a specific table with comprehensive CRUD testing
   */
  static async verifyTableAccess(tableName: string): Promise<TableAccessStatus> {
    const status: TableAccessStatus = {
      tableName,
      canRead: false,
      canWrite: false,
      canDelete: false,
      rlsEnabled: false,
      errors: [],
      lastChecked: new Date()
    };

    try {
      // Test READ access
      await this.testReadAccess(tableName, status);
      
      // Test WRITE access (only if read works)
      if (status.canRead) {
        await this.testWriteAccess(tableName, status);
      }
      
      // Test DELETE access (only if write works)
      if (status.canWrite) {
        await this.testDeleteAccess(tableName, status);
      }

      // Check RLS status
      await this.checkRLSStatus(tableName, status);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      status.errors.push(`General error: ${errorMessage}`);
      console.error(`Error verifying table ${tableName}:`, error);
    }

    return status;
  }

  /**
   * Test READ access to a table
   */
  private static async testReadAccess(tableName: string, status: TableAccessStatus): Promise<void> {
    try {
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .limit(1);

      if (error) {
        if (error.code === '42P01') {
          status.errors.push(`Table ${tableName} does not exist (42P01)`);
        } else if (error.code === 'PGRST106') {
          status.errors.push(`Table ${tableName} not found in API schema (PGRST106)`);
        } else {
          status.errors.push(`Read error: ${error.message} (${error.code})`);
        }
        status.canRead = false;
      } else {
        status.canRead = true;
        console.log(`✅ READ access verified for ${tableName}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      status.errors.push(`Read test failed: ${errorMessage}`);
      status.canRead = false;
    }
  }

  /**
   * Test WRITE access to a table
   */
  private static async testWriteAccess(tableName: string, status: TableAccessStatus): Promise<void> {
    try {
      const testData = this.generateTestData(tableName);
      
      const { data, error } = await supabase
        .from(tableName)
        .insert(testData)
        .select()
        .single();

      if (error) {
        if (error.code === '42501') {
          status.errors.push(`Write access denied - check RLS policies (42501)`);
        } else if (error.code === '23505') {
          // Unique constraint violation - this actually means write access works
          status.canWrite = true;
          console.log(`✅ WRITE access verified for ${tableName} (unique constraint test)`);
          return;
        } else {
          status.errors.push(`Write error: ${error.message} (${error.code})`);
        }
        status.canWrite = false;
      } else {
        status.canWrite = true;
        console.log(`✅ WRITE access verified for ${tableName}`);
        
        // Clean up test data
        if (data?.id) {
          await supabase.from(tableName).delete().eq('id', data.id);
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      status.errors.push(`Write test failed: ${errorMessage}`);
      status.canWrite = false;
    }
  }

  /**
   * Test DELETE access to a table
   */
  private static async testDeleteAccess(tableName: string, status: TableAccessStatus): Promise<void> {
    try {
      // First insert a test record
      const testData = this.generateTestData(tableName);
      const { data: insertedData, error: insertError } = await supabase
        .from(tableName)
        .insert(testData)
        .select()
        .single();

      if (insertError || !insertedData) {
        status.errors.push(`Cannot test delete - insert failed: ${insertError?.message}`);
        status.canDelete = false;
        return;
      }

      // Try to delete the test record
      const { error: deleteError } = await supabase
        .from(tableName)
        .delete()
        .eq('id', insertedData.id);

      if (deleteError) {
        if (deleteError.code === '42501') {
          status.errors.push(`Delete access denied - check RLS policies (42501)`);
        } else {
          status.errors.push(`Delete error: ${deleteError.message} (${deleteError.code})`);
        }
        status.canDelete = false;
        
        // Try to clean up the test record anyway
        try {
          await supabase.from(tableName).delete().eq('id', insertedData.id);
        } catch (cleanupError) {
          console.warn(`Failed to cleanup test record in ${tableName}:`, cleanupError);
        }
      } else {
        status.canDelete = true;
        console.log(`✅ DELETE access verified for ${tableName}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      status.errors.push(`Delete test failed: ${errorMessage}`);
      status.canDelete = false;
    }
  }

  /**
   * Check if RLS is enabled on a table
   */
  private static async checkRLSStatus(tableName: string, status: TableAccessStatus): Promise<void> {
    try {
      // Query pg_class to check if RLS is enabled
      const { data, error } = await supabase.rpc('check_rls_enabled', { 
        table_name: tableName 
      });

      if (error) {
        // If the function doesn't exist, we can't check RLS status
        status.errors.push(`Cannot check RLS status: ${error.message}`);
      } else {
        status.rlsEnabled = data === true;
        console.log(`RLS status for ${tableName}: ${status.rlsEnabled ? 'ENABLED' : 'DISABLED'}`);
      }
    } catch (error) {
      // RLS check is not critical, so we just log it
      console.warn(`Could not check RLS status for ${tableName}:`, error);
    }
  }

  /**
   * Generate test data for different table types
   */
  private static generateTestData(tableName: string): any {
    const baseId = `test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    switch (tableName) {
      case 'recipe_categories':
        return {
          name: `Test Category ${baseId}`,
          description: 'Test category for verification',
          color: '#FF0000'
        };
        
      case 'ingredients':
        return {
          user_id: this.TEST_USER_ID,
          name: `Test Ingredient ${baseId}`,
          unit: 'kg',
          cost_per_unit: 1.00,
          supplier: 'Test Supplier',
          notes: 'Test ingredient for verification'
        };
        
      case 'recipes':
        return {
          user_id: this.TEST_USER_ID,
          name: `Test Recipe ${baseId}`,
          description: 'Test recipe for verification',
          servings: 1,
          difficulty: 'facil',
          instructions: 'Test instructions'
        };
        
      case 'recipe_ingredients':
        // This requires existing recipe and ingredient IDs, so we'll handle it specially
        return {
          recipe_id: '00000000-0000-0000-0000-000000000000', // Will likely fail, but that's expected
          ingredient_id: '00000000-0000-0000-0000-000000000000',
          quantity: 1.0,
          unit: 'kg',
          cost: 1.00
        };
        
      default:
        return {
          name: `Test ${tableName} ${baseId}`,
          description: 'Test data for verification'
        };
    }
  }

  /**
   * Verify all required tables
   */
  static async verifyAllTables(): Promise<TableAccessStatus[]> {
    const results: TableAccessStatus[] = [];
    
    console.log('🔍 Starting comprehensive table verification...');
    
    for (const tableName of this.REQUIRED_TABLES) {
      console.log(`\n📋 Verifying table: ${tableName}`);
      const status = await this.verifyTableAccess(tableName);
      results.push(status);
      
      // Log summary for each table
      const statusIcon = status.canRead && status.canWrite && status.canDelete ? '✅' : 
                        status.canRead ? '⚠️' : '❌';
      console.log(`${statusIcon} ${tableName}: Read=${status.canRead}, Write=${status.canWrite}, Delete=${status.canDelete}`);
      
      if (status.errors.length > 0) {
        console.log(`   Errors: ${status.errors.join(', ')}`);
      }
    }
    
    return results;
  }

  /**
   * Generate a comprehensive diagnostic report
   */
  static async generateDiagnosticReport(): Promise<{
    timestamp: Date;
    overallHealth: 'healthy' | 'warning' | 'critical';
    tableStatuses: TableAccessStatus[];
    summary: {
      totalTables: number;
      healthyTables: number;
      warningTables: number;
      criticalTables: number;
    };
    recommendations: string[];
  }> {
    const tableStatuses = await this.verifyAllTables();
    
    let healthyTables = 0;
    let warningTables = 0;
    let criticalTables = 0;
    const recommendations: string[] = [];
    
    for (const status of tableStatuses) {
      if (status.canRead && status.canWrite && status.canDelete) {
        healthyTables++;
      } else if (status.canRead) {
        warningTables++;
        recommendations.push(`Table ${status.tableName} has limited access - check RLS policies`);
      } else {
        criticalTables++;
        recommendations.push(`Table ${status.tableName} is not accessible - may not exist or have severe permission issues`);
      }
      
      if (status.errors.some(error => error.includes('42P01'))) {
        recommendations.push(`Execute CREATE_FRESH_DATABASE.sql to create missing table ${status.tableName}`);
      }
      
      if (status.errors.some(error => error.includes('PGRST106'))) {
        recommendations.push(`Table ${status.tableName} exists in database but not in API schema - regenerate Supabase types`);
      }
    }
    
    const overallHealth: 'healthy' | 'warning' | 'critical' = 
      criticalTables > 0 ? 'critical' :
      warningTables > 0 ? 'warning' : 'healthy';
    
    if (criticalTables > 0) {
      recommendations.unshift('URGENT: Execute database migration scripts in correct order');
      recommendations.push('1. Run DELETE_EVERYTHING_DATABASE.sql first');
      recommendations.push('2. Run CREATE_FRESH_DATABASE.sql second');
      recommendations.push('3. Regenerate Supabase TypeScript types');
    }
    
    return {
      timestamp: new Date(),
      overallHealth,
      tableStatuses,
      summary: {
        totalTables: tableStatuses.length,
        healthyTables,
        warningTables,
        criticalTables
      },
      recommendations
    };
  }

  /**
   * Quick health check - returns true if all tables are accessible
   */
  static async quickHealthCheck(): Promise<boolean> {
    try {
      for (const tableName of this.REQUIRED_TABLES) {
        const { error } = await supabase
          .from(tableName)
          .select('id')
          .limit(1);
          
        if (error) {
          console.log(`❌ Quick check failed for ${tableName}: ${error.message}`);
          return false;
        }
      }
      
      console.log('✅ Quick health check passed - all tables accessible');
      return true;
    } catch (error) {
      console.log('❌ Quick health check failed:', error);
      return false;
    }
  }

  /**
   * Test specific error scenarios
   */
  static async testErrorScenarios(): Promise<{
    has42P01Error: boolean; // Table doesn't exist
    hasPGRST106Error: boolean; // Table not in API schema
    hasRLSError: boolean; // RLS blocking access
    hasAuthError: boolean; // Authentication issues
  }> {
    const results = {
      has42P01Error: false,
      hasPGRST106Error: false,
      hasRLSError: false,
      hasAuthError: false
    };

    for (const tableName of this.REQUIRED_TABLES) {
      try {
        const { error } = await supabase.from(tableName).select('*').limit(1);
        
        if (error) {
          if (error.code === '42P01') {
            results.has42P01Error = true;
          } else if (error.code === 'PGRST106') {
            results.hasPGRST106Error = true;
          } else if (error.code === '42501') {
            results.hasRLSError = true;
          } else if (error.message.includes('auth')) {
            results.hasAuthError = true;
          }
        }
      } catch (error) {
        console.warn(`Error testing ${tableName}:`, error);
      }
    }

    return results;
  }
}