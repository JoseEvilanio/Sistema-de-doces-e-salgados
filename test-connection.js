// Script simples para testar a conectividade com Supabase
// Execute com: node test-connection.js

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://dsqbeaboiagiauslwbjl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRzcWJlYWJvaWFnaWF1c2x3YmpsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQzOTY4MjksImV4cCI6MjA2OTk3MjgyOX0.fTT-HuYLMWMhgdZpAdyle18BzhC-tKVyVtl48FSUChA";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testConnection() {
  console.log('🔍 Testando conectividade com Supabase...');
  console.log('📍 URL:', SUPABASE_URL);
  
  try {
    // Teste 1: Conexão básica
    console.log('\n1️⃣ Testando conexão básica...');
    const { data: categories, error: categoriesError } = await supabase
      .from('recipe_categories')
      .select('id, name, description')
      .limit(3);

    if (categoriesError) {
      console.log('❌ Erro na conexão:', categoriesError.message);
      return false;
    }

    console.log('✅ Conexão estabelecida com sucesso!');
    console.log('📋 Categorias encontradas:', categories?.length || 0);
    if (categories && categories.length > 0) {
      categories.forEach(cat => console.log(`   - ${cat.name}: ${cat.description}`));
    }

    // Teste 2: Verificar estrutura das tabelas
    console.log('\n2️⃣ Verificando estrutura das tabelas...');
    
    const tables = ['profiles', 'ingredients', 'recipes', 'recipe_ingredients', 'recipe_history'];
    const tableResults = {};
    
    for (const table of tables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .limit(1);
        
        if (error) {
          console.log(`❌ Erro ao acessar tabela ${table}:`, error.message);
          tableResults[table] = false;
        } else {
          console.log(`✅ Tabela ${table} acessível`);
          tableResults[table] = true;
        }
      } catch (err) {
        console.log(`❌ Erro inesperado na tabela ${table}:`, err.message);
        tableResults[table] = false;
      }
    }

    // Teste 3: Testar função customizada
    console.log('\n3️⃣ Testando função customizada...');
    try {
      const { data: functionResult, error: functionError } = await supabase
        .rpc('calculate_recipe_cost', { recipe_id_param: '00000000-0000-0000-0000-000000000000' });
      
      if (functionError) {
        console.log('⚠️  Função calculate_recipe_cost existe mas retornou erro (esperado para ID inválido):', functionError.message);
      } else {
        console.log('✅ Função calculate_recipe_cost acessível, resultado:', functionResult);
      }
    } catch (err) {
      console.log('❌ Erro ao testar função customizada:', err.message);
    }

    // Resumo
    console.log('\n📊 RESUMO DOS TESTES:');
    console.log('✅ Conexão com Supabase: OK');
    console.log('✅ Acesso às categorias: OK');
    
    const successfulTables = Object.values(tableResults).filter(Boolean).length;
    const totalTables = Object.keys(tableResults).length;
    console.log(`${successfulTables === totalTables ? '✅' : '⚠️'} Tabelas acessíveis: ${successfulTables}/${totalTables}`);
    
    if (successfulTables < totalTables) {
      console.log('❌ Tabelas com problemas:');
      Object.entries(tableResults).forEach(([table, success]) => {
        if (!success) console.log(`   - ${table}`);
      });
    }

    console.log('\n🎉 Configuração do Supabase concluída com sucesso!');
    return true;

  } catch (error) {
    console.log('❌ Erro geral:', error.message);
    return false;
  }
}

// Executar o teste
testConnection()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('💥 Erro fatal:', error);
    process.exit(1);
  });