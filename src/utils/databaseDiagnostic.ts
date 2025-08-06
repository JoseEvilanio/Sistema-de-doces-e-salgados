// Database diagnostic utility
import { TableAccessVerifier } from '@/services/TableAccessVerifier';

/**
 * Run a comprehensive database diagnostic
 */
export async function runDatabaseDiagnostic(): Promise<void> {
  console.log('🏥 STARTING DATABASE DIAGNOSTIC');
  console.log('================================');
  
  try {
    // Quick health check first
    console.log('\n🚀 Running quick health check...');
    const isHealthy = await TableAccessVerifier.quickHealthCheck();
    
    if (isHealthy) {
      console.log('✅ Quick health check PASSED - All tables are accessible!');
      console.log('🎉 Your database appears to be working correctly.');
      return;
    }
    
    console.log('❌ Quick health check FAILED - Running detailed diagnostic...');
    
    // Test specific error scenarios
    console.log('\n🔍 Testing specific error scenarios...');
    const errorScenarios = await TableAccessVerifier.testErrorScenarios();
    
    if (errorScenarios.has42P01Error) {
      console.log('🚨 CRITICAL: 42P01 Error detected - Tables do not exist in database');
      console.log('   ➡️  SOLUTION: Execute CREATE_FRESH_DATABASE.sql in Supabase SQL panel');
    }
    
    if (errorScenarios.hasPGRST106Error) {
      console.log('⚠️  WARNING: PGRST106 Error detected - Tables exist but not in API schema');
      console.log('   ➡️  SOLUTION: Regenerate Supabase TypeScript types');
    }
    
    if (errorScenarios.hasRLSError) {
      console.log('⚠️  WARNING: RLS Error detected - Row Level Security blocking access');
      console.log('   ➡️  SOLUTION: Check and update RLS policies');
    }
    
    if (errorScenarios.hasAuthError) {
      console.log('⚠️  WARNING: Authentication Error detected');
      console.log('   ➡️  SOLUTION: Check user authentication state');
    }
    
    // Generate full diagnostic report
    console.log('\n📊 Generating comprehensive diagnostic report...');
    const report = await TableAccessVerifier.generateDiagnosticReport();
    
    console.log('\n📋 DIAGNOSTIC REPORT');
    console.log('===================');
    console.log(`Timestamp: ${report.timestamp.toISOString()}`);
    console.log(`Overall Health: ${report.overallHealth.toUpperCase()}`);
    console.log(`\nTable Summary:`);
    console.log(`  Total Tables: ${report.summary.totalTables}`);
    console.log(`  Healthy: ${report.summary.healthyTables}`);
    console.log(`  Warning: ${report.summary.warningTables}`);
    console.log(`  Critical: ${report.summary.criticalTables}`);
    
    console.log('\n📝 DETAILED TABLE STATUS:');
    for (const table of report.tableStatuses) {
      const statusIcon = table.canRead && table.canWrite && table.canDelete ? '✅' : 
                        table.canRead ? '⚠️' : '❌';
      console.log(`${statusIcon} ${table.tableName}:`);
      console.log(`    Read: ${table.canRead ? '✅' : '❌'}`);
      console.log(`    Write: ${table.canWrite ? '✅' : '❌'}`);
      console.log(`    Delete: ${table.canDelete ? '✅' : '❌'}`);
      console.log(`    RLS: ${table.rlsEnabled ? 'ENABLED' : 'DISABLED'}`);
      
      if (table.errors.length > 0) {
        console.log(`    Errors:`);
        table.errors.forEach(error => console.log(`      - ${error}`));
      }
    }
    
    if (report.recommendations.length > 0) {
      console.log('\n💡 RECOMMENDATIONS:');
      report.recommendations.forEach((rec, index) => {
        console.log(`${index + 1}. ${rec}`);
      });
    }
    
    console.log('\n🎯 NEXT STEPS:');
    if (report.overallHealth === 'critical') {
      console.log('1. 🚨 URGENT: Execute database migration scripts');
      console.log('   a. Open Supabase SQL panel');
      console.log('   b. Execute DELETE_EVERYTHING_DATABASE.sql');
      console.log('   c. Execute CREATE_FRESH_DATABASE.sql');
      console.log('   d. Regenerate TypeScript types');
      console.log('2. 🔄 Run this diagnostic again to verify fixes');
      console.log('3. 🧪 Test the application');
    } else if (report.overallHealth === 'warning') {
      console.log('1. ⚠️  Review and fix RLS policies');
      console.log('2. 🔄 Regenerate TypeScript types if needed');
      console.log('3. 🧪 Test the application');
    } else {
      console.log('1. ✅ Database is healthy!');
      console.log('2. 🧪 Test the application to confirm everything works');
    }
    
  } catch (error) {
    console.error('💥 DIAGNOSTIC FAILED:', error);
    console.log('\n🆘 EMERGENCY STEPS:');
    console.log('1. Check your Supabase connection');
    console.log('2. Verify your environment variables');
    console.log('3. Execute database migration scripts manually');
  }
  
  console.log('\n================================');
  console.log('🏥 DATABASE DIAGNOSTIC COMPLETE');
}

/**
 * Simple function to test if we can connect to Supabase at all
 */
export async function testSupabaseConnection(): Promise<boolean> {
  try {
    // Try to access the auth object - this should work even without tables
    const { data: { session } } = await supabase.auth.getSession();
    console.log('✅ Supabase connection successful');
    console.log(`   Session: ${session ? 'Active' : 'No active session'}`);
    return true;
  } catch (error) {
    console.error('❌ Supabase connection failed:', error);
    return false;
  }
}

// Import supabase client
import { supabase } from '@/integrations/supabase/client';