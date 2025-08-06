// Teste para verificar se as migrações foram aplicadas no banco de dados
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://dsqbeaboiagiauslwbjl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRzcWJlYWJvaWFnaWF1c2x3YmpsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQzOTY4MjksImV4cCI6MjA2OTk3MjgyOX0.fTT-HuYLMWMhgdZpAdyle18BzhC-tKVyVtl48FSUChA";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testDatabaseConnection() {
  console.log('🔍 Testando conexão e estrutura do banco de dados...');
  
  const tables = [
    'profiles',
    'ingredients', 
    'recipe_categories',
    'recipes',
    'recipe_ingredients',
    'recipe_history'
  ];

  for (const table of tables) {
    try {
      console.log(`\n📋 Testando tabela: ${table}`);
      
      // Tentar fazer uma query simples para verificar se a tabela existe
      const { data, error, count } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });
      
      if (error) {
        console.log(`❌ Erro na tabela ${table}:`, error.message);
        if (error.code === '42P01') {
          console.log(`   🚨 Tabela ${table} não existe - migração necessária`);
        } else if (error.code === 'PGRST116') {
          console.log(`   🔒 Tabela ${table} existe mas sem acesso (RLS) - OK`);
        }
      } else {
        console.log(`✅ Tabela ${table} existe e acessível - ${count || 0} registros`);
      }
    } catch (err) {
      console.log(`💥 Erro geral na tabela ${table}:`, err.message);
    }
  }

  // Testar algumas queries específicas
  console.log('\n🧪 Testando queries específicas...');
  
  try {
    // Testar categorias
    const { data: categories, error: catError } = await supabase
      .from('recipe_categories')
      .select('*')
      .limit(5);
    
    if (catError) {
      console.log('❌ Erro ao buscar categorias:', catError.message);
    } else {
      console.log(`✅ Categorias encontradas: ${categories?.length || 0}`);
    }
  } catch (err) {
    console.log('💥 Erro ao testar categorias:', err.message);
  }

  try {
    // Testar ingredientes
    const { data: ingredients, error: ingError } = await supabase
      .from('ingredients')
      .select('*')
      .limit(5);
    
    if (ingError) {
      console.log('❌ Erro ao buscar ingredientes:', ingError.message);
    } else {
      console.log(`✅ Ingredientes encontrados: ${ingredients?.length || 0}`);
    }
  } catch (err) {
    console.log('💥 Erro ao testar ingredientes:', err.message);
  }

  console.log('\n📊 Resumo do teste de conexão concluído!');
}

testDatabaseConnection()
  .then(() => {
    console.log('\n🏁 Teste concluído!');
    process.exit(0);
  })
  .catch(error => {
    console.error('💥 Erro fatal:', error);
    process.exit(1);
  });