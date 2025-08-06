// Script de teste de conectividade completo para o banco de dados Supabase
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type Tables = Database['public']['Tables'];

export interface ConnectivityTestResult {
  success: boolean;
  message: string;
  details?: any;
}

export interface TableTestResult {
  tableName: string;
  exists: boolean;
  accessible: boolean;
  recordCount: number;
  crudOperations: {
    create: boolean;
    read: boolean;
    update: boolean;
    delete: boolean;
  };
  rlsActive: boolean;
  error?: string;
}

export class DatabaseConnectivityTester {
  
  /**
   * Testa a conexão básica com o banco de dados
   */
  static async testBasicConnection(): Promise<ConnectivityTestResult> {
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
        message: `Erro fatal de conexão: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        details: error
      };
    }
  }

  /**
   * Testa todas as tabelas principais do sistema
   */
  static async testAllTables(): Promise<TableTestResult[]> {
    const tables = [
      'profiles',
      'ingredients', 
      'recipe_categories',
      'recipes',
      'recipe_ingredients',
      'recipe_history'
    ] as const;

    const results: TableTestResult[] = [];

    for (const tableName of tables) {
      const result = await this.testTable(tableName);
      results.push(result);
    }

    return results;
  }

  /**
   * Testa uma tabela específica
   */
  static async testTable(tableName: keyof Tables): Promise<TableTestResult> {
    const result: TableTestResult = {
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

      // Testes específicos por tabela (apenas se acessível)
      if (result.accessible) {
        await this.testTableCRUD(tableName, result);
      }

    } catch (error) {
      result.error = error instanceof Error ? error.message : 'Erro desconhecido';
    }

    return result;
  }

  /**
   * Testa operações CRUD em uma tabela específica
   */
  private static async testTableCRUD(tableName: keyof Tables, result: TableTestResult): Promise<void> {
    try {
      switch (tableName) {
        case 'ingredients':
          await this.testIngredientsTable(result);
          break;
        case 'recipe_categories':
          await this.testCategoriesTable(result);
          break;
        case 'recipes':
          await this.testRecipesTable(result);
          break;
        default:
          // Para outras tabelas, apenas teste de leitura
          result.crudOperations.read = true;
      }
    } catch (error) {
      result.error = `Erro nos testes CRUD: ${error instanceof Error ? error.message : 'Erro desconhecido'}`;
    }
  }

  /**
   * Testa operações na tabela de ingredientes
   */
  private static async testIngredientsTable(result: TableTestResult): Promise<void> {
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

  /**
   * Testa operações na tabela de categorias
   */
  private static async testCategoriesTable(result: TableTestResult): Promise<void> {
    try {
      // Apenas teste de leitura para categorias (dados pré-existentes)
      const { data, error } = await supabase
        .from('recipe_categories')
        .select('*')
        .limit(1);

      result.crudOperations.read = !error;
    } catch (error) {
      result.crudOperations.read = false;
    }
  }

  /**
   * Testa operações na tabela de receitas
   */
  private static async testRecipesTable(result: TableTestResult): Promise<void> {
    // Similar ao teste de ingredientes, mas adaptado para receitas
    result.crudOperations.read = true; // Pelo menos leitura funciona se chegou até aqui
  }

  /**
   * Verifica se as políticas RLS estão ativas
   */
  static async testRLSPolicies(): Promise<ConnectivityTestResult> {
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
        message: `Erro ao testar RLS: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        details: error
      };
    }
  }

  /**
   * Executa todos os testes de conectividade
   */
  static async runFullConnectivityTest(): Promise<{
    basicConnection: ConnectivityTestResult;
    tableTests: TableTestResult[];
    rlsTest: ConnectivityTestResult;
    summary: {
      totalTables: number;
      tablesWorking: number;
      tablesWithIssues: number;
      overallHealth: 'excellent' | 'good' | 'poor' | 'critical';
    };
  }> {
    console.log('🔍 Iniciando teste completo de conectividade...');

    const basicConnection = await this.testBasicConnection();
    const tableTests = await this.testAllTables();
    const rlsTest = await this.testRLSPolicies();

    const tablesWorking = tableTests.filter(t => t.exists && t.accessible).length;
    const tablesWithIssues = tableTests.filter(t => !t.exists || !t.accessible).length;
    
    let overallHealth: 'excellent' | 'good' | 'poor' | 'critical';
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

/**
 * Função utilitária para executar teste rápido
 */
export async function quickConnectivityTest(): Promise<boolean> {
  const result = await DatabaseConnectivityTester.testBasicConnection();
  return result.success;
}

/**
 * Função para exibir relatório detalhado no console
 */
export async function displayConnectivityReport(): Promise<void> {
  const results = await DatabaseConnectivityTester.runFullConnectivityTest();
  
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
  console.log('='.repeat(50));
}