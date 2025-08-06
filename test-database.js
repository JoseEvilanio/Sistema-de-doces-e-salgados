// Script rápido para testar se o banco está funcionando
// Execute com: node test-database.js

import { createClient } from '@supabase/supabase-js'

// Substitua pelas suas credenciais do Supabase
const supabaseUrl = 'YOUR_SUPABASE_URL'
const supabaseKey = 'YOUR_SUPABASE_ANON_KEY'

const supabase = createClient(supabaseUrl, supabaseKey)

async function testDatabase() {
  console.log('🧪 TESTANDO BANCO DE DADOS...')
  
  try {
    // Testar cada tabela
    const tables = ['recipe_categories', 'ingredients', 'recipes', 'recipe_ingredients']
    
    for (const table of tables) {
      console.log(`\n📋 Testando tabela: ${table}`)
      
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(1)
      
      if (error) {
        console.log(`❌ ERRO em ${table}: ${error.message}`)
      } else {
        console.log(`✅ ${table}: OK (${data.length} registros encontrados)`)
      }
    }
    
    console.log('\n🎉 TESTE CONCLUÍDO!')
    
  } catch (error) {
    console.error('💥 ERRO GERAL:', error)
  }
}

testDatabase()