// Script completo de teste de conectividade
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://dsqbeaboiagiauslwbjl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRzcWJlYWJvaWFnaWF1c2x3YmpsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQzOTY4MjksImV4cCI6MjA2OTk3MjgyOX0.fTT-HuYLMWMhgdZpAdyle18BzhC-tKVyVtl48FSUChA";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

class DatabaseConnectivityTester {
  
  static async testBasicConnection() {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('count', { count: 'exact', head: true });

      if (error) {
        return {
          success: false,
          message: `Erro de conexão: ${error.message}`,
          details: error
        };
      }

      return {
        success: true,
        message: 'Conexão com banco de dados estabelecida com sucesso',
        details: { recordCount: data }
      };
    } catch (error) {
      return {
        success: false,
        message: `Erro fatal de conexão: ${error.message}`,
        details: error
      };
    }
  }

  static async testTable(tableName) {
    const result = {
      tableName,
      exists: false,
      accessible: false,
      recordCount: 0,
      crudOperations: {
        create: false,
        read: false,
        update: false,
        delete: false
      },
      rlsActive: false
    };

    try {
      // Teste de existência e leitura
      const { data, error, count } = await supabase
        .from(tableName)
        .select('*', { count: 'exact', head: true });

      if (error) {
        result.error = error.message;
        
        if (error.code === '42P01') {
          result.exists = false;
          return result;
        } else if (error.code === 'PGRST116' || error.message.includes('RLS')) {
          result.exists = true;
          result.rlsActive = true;
          result.accessible = false;
          return result;
        }
      } else {
        result.exists = true;
        result.accessible = true;
        result.recordCount = count || 0;
        result.crudOperations.read = true;
      }

      // Teste CRUD simples para ingredientes
      if (tableName === 'ingredients' && result.accessible) {
        await this.testIngredientsCRUD(result);
      }

    } catch (error) {
      result.error = error.message;
    }

    return result;
  }

  static async testIngredientsCRUD(result) {
    const testIngredient = {
      name: 'Teste Conectividade',
      unit: 'kg',
      cost_per_unit: 10.50,
      category: 'Teste',
      supplier: 'Teste Supplier'
    };

    try {
      // Teste CREATE
      const { data: created, error: createError } = await supabase
        .from('ingredients')
        .insert(testIngredient)
        .select()
        .single();

      if (createError) {
        result.crudOperations.create = false;
        if (createError.message.includes('RLS') || createError.message.includes('policy')) {
          result.rlsActive = true;
        }
      } else {
        result.crudOperations.create = true;

        // Teste UPDATE
        const { error: updateError } = await supabase
          .from('ingredients')
          .update({ cost_per_unit: 15.00 })
          .eq('id', created.id);

        result.crudOperations.update = !updateError;

        // Teste DELETE
        const { error: deleteError } = await supabase
          .from('ingredients')
          .delete()
          .eq('id', created.id);

        result.crudOperations.delete = !deleteError;
      }
    } catch (error) {
      // Erro geral nos testes CRUD
    }
  }

  static async testRLSPolicies() {
    try {
      // Tenta acessar dados sem autenticação
      const { data, error } = await supabase
        .from('ingredients')
        .select('*')
        .limit(1);

      if (error && (error.message.includes('RLS') || error.message.includes('policy'))) {
        return {
          success: true,
          message: 'Políticas RLS estão ativas e funcionando corretamente',
          details: { rlsActive: true }
        };
      }

      return {
        success: true,
        message: 'Acesso permitido - RLS pode estar desabilitado ou políticas permissivas',
        details: { rlsActive: false, recordsFound: data?.length || 0 }
      };
    } catch (error) {
      return {
        success: false,
        message: `Erro ao testar RLS: ${error.message}`,
        details: error
      };
    }
  }

  static async runFullTest() {
    console.log('🔍 Iniciando teste completo de conectividade...');

    const basicConnection = await this.testBasicConnection();
    
    const tables = [
      'profiles',
      'ingredients', 
      'recipe_categories',
      'recipes',
      'recipe_ingredients',
      'recipe_history'
    ];

    const tableTests = [];
    for (const tableName of tables) {
      const result = await this.testTable(tableName);
      tableTests.push(result);
    }

    const rlsTest = await this.testRLSPolicies();

    const tablesWorking = tableTests.filter(t => t.exists && t.accessible).length;
    const tablesWithIssues = tableTests.filter(t => !t.exists || !t.accessible).length;
    
    let overallHealth;
    if (tablesWorking === tableTests.length) {
      overallHealth = 'excellent';
    } else if (tablesWorking >= tableTests.length * 0.8) {
      overallHealth = 'good';
    } else if (tablesWorking >= tableTests.length * 0.5) {
      overallHealth = 'poor';
    } else {
      overallHealth = 'critical';
    }

    return {
      basicConnection,
      tableTests,
      rlsTest,
      summary: {
        totalTables: tableTests.length,
        tablesWorking,
        tablesWithIssues,
        overallHealth
      }
    };
  }
}

async function displayConnectivityReport() {
  const results = await DatabaseConnectivityTester.runFullTest();
  
  console.log('\n📊 RELATÓRIO DE CONECTIVIDADE DO BANCO DE DADOS');
  console.log('='.repeat(50));
  
  console.log('\n🔌 Conexão Básica:');
  console.log(`   ${results.basicConnection.success ? '✅' : '❌'} ${results.basicConnection.message}`);
  
  console.log('\n📋 Status das Tabelas:');
  results.tableTests.forEach(table => {
    const status = table.exists && table.accessible ? '✅' : '❌';
    console.log(`   ${status} ${table.tableName}: ${table.recordCount} registros`);
    if (table.error) {
      console.log(`      ⚠️  ${table.error}`);
    }
    if (table.rlsActive) {
      console.log(`      🔒 RLS ativo`);
    }
    
    // Mostrar status CRUD se testado
    if (table.tableName === 'ingredients') {
      const crud = table.crudOperations;
      console.log(`      📝 CRUD: C:${crud.create ? '✅' : '❌'} R:${crud.read ? '✅' : '❌'} U:${crud.update ? '✅' : '❌'} D:${crud.delete ? '✅' : '❌'}`);
    }
  });
  
  console.log('\n🛡️  Segurança RLS:');
  console.log(`   ${results.rlsTest.success ? '✅' : '❌'} ${results.rlsTest.message}`);
  
  console.log('\n📈 Resumo Geral:');
  console.log(`   📊 Tabelas funcionando: ${results.summary.tablesWorking}/${results.summary.totalTables}`);
  console.log(`   ⚠️  Tabelas com problemas: ${results.summary.tablesWithIssues}`);
  console.log(`   🎯 Saúde geral: ${results.summary.overallHealth.toUpperCase()}`);
  
  const healthEmoji = {
    excellent: '🟢',
    good: '🟡', 
    poor: '🟠',
    critical: '🔴'
  };
  
  console.log(`\n${healthEmoji[results.summary.overallHealth]} Status: ${results.summary.overallHealth.toUpperCase()}`);
  
  if (results.summary.overallHealth === 'excellent') {
    console.log('\n🎉 BANCO DE DADOS TOTALMENTE FUNCIONAL!');
    console.log('✅ Todas as tabelas estão acessíveis');
    console.log('✅ Conexão estável estabelecida');
    console.log('✅ Sistema pronto para uso');
  }
  
  console.log('='.repeat(50));
}

// Executar o teste
displayConnectivityReport()
  .then(() => {
    console.log('\n🏁 Teste de conectividade concluído!');
    process.exit(0);
  })
  .catch(error => {
    console.error('💥 Erro fatal:', error);
    process.exit(1);
  });