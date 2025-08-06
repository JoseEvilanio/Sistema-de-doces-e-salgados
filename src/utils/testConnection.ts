// Script de teste de conectividade com Supabase
import { supabase } from '@/integrations/supabase/client';

export interface ConnectionTestResult {
  success: boolean;
  message: string;
  details?: any;
}

/**
 * Testa a conexão básica com o Supabase
 */
export async function testBasicConnection(): Promise<ConnectionTestResult> {
  try {
    // Testa uma query simples para verificar conectividade
    const { data, error } = await supabase
      .from('recipe_categories')
      .select('id, name')
      .limit(1);

    if (error) {
      return {
        success: false,
        message: `Erro na conexão: ${error.message}`,
        details: error
      };
    }

    return {
      success: true,
      message: 'Conexão com Supabase estabelecida com sucesso',
      details: { categoriesFound: data?.length || 0 }
    };
  } catch (error) {
    return {
      success: false,
      message: `Erro inesperado: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
      details: error
    };
  }
}

/**
 * Testa operações CRUD básicas
 */
export async function testCrudOperations(): Promise<ConnectionTestResult> {
  try {
    // Primeiro, precisamos de um usuário autenticado para testar RLS
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return {
        success: false,
        message: 'Usuário não autenticado. Faça login para testar operações CRUD.',
        details: authError
      };
    }

    // Teste de CREATE - criar um ingrediente de teste
    const testIngredient = {
      user_id: user.id,
      name: `Teste_${Date.now()}`,
      unit: 'g',
      cost_per_unit: 1.50,
      notes: 'Ingrediente de teste - pode ser deletado'
    };

    const { data: createdIngredient, error: createError } = await supabase
      .from('ingredients')
      .insert(testIngredient)
      .select()
      .single();

    if (createError) {
      return {
        success: false,
        message: `Erro ao criar ingrediente de teste: ${createError.message}`,
        details: createError
      };
    }

    // Teste de READ - ler o ingrediente criado
    const { data: readIngredient, error: readError } = await supabase
      .from('ingredients')
      .select('*')
      .eq('id', createdIngredient.id)
      .single();

    if (readError) {
      return {
        success: false,
        message: `Erro ao ler ingrediente: ${readError.message}`,
        details: readError
      };
    }

    // Teste de UPDATE - atualizar o ingrediente
    const { data: updatedIngredient, error: updateError } = await supabase
      .from('ingredients')
      .update({ cost_per_unit: 2.00 })
      .eq('id', createdIngredient.id)
      .select()
      .single();

    if (updateError) {
      return {
        success: false,
        message: `Erro ao atualizar ingrediente: ${updateError.message}`,
        details: updateError
      };
    }

    // Teste de DELETE - deletar o ingrediente de teste
    const { error: deleteError } = await supabase
      .from('ingredients')
      .delete()
      .eq('id', createdIngredient.id);

    if (deleteError) {
      return {
        success: false,
        message: `Erro ao deletar ingrediente: ${deleteError.message}`,
        details: deleteError
      };
    }

    return {
      success: true,
      message: 'Operações CRUD testadas com sucesso',
      details: {
        created: createdIngredient,
        read: readIngredient,
        updated: updatedIngredient,
        deleted: true
      }
    };
  } catch (error) {
    return {
      success: false,
      message: `Erro inesperado durante teste CRUD: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
      details: error
    };
  }
}

/**
 * Testa as políticas RLS (Row Level Security)
 */
export async function testRlsPolicies(): Promise<ConnectionTestResult> {
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return {
        success: false,
        message: 'Usuário não autenticado. Faça login para testar políticas RLS.',
        details: authError
      };
    }

    // Teste 1: Verificar se o usuário só vê seus próprios ingredientes
    const { data: userIngredients, error: ingredientsError } = await supabase
      .from('ingredients')
      .select('user_id')
      .limit(10);

    if (ingredientsError) {
      return {
        success: false,
        message: `Erro ao testar RLS para ingredientes: ${ingredientsError.message}`,
        details: ingredientsError
      };
    }

    // Verificar se todos os ingredientes retornados pertencem ao usuário atual
    const allBelongToUser = userIngredients?.every(ingredient => ingredient.user_id === user.id) ?? true;

    if (!allBelongToUser) {
      return {
        success: false,
        message: 'Política RLS falhou: usuário pode ver ingredientes de outros usuários',
        details: { userIngredients, currentUserId: user.id }
      };
    }

    // Teste 2: Verificar se categorias são públicas (todos podem ler)
    const { data: categories, error: categoriesError } = await supabase
      .from('recipe_categories')
      .select('*')
      .limit(5);

    if (categoriesError) {
      return {
        success: false,
        message: `Erro ao testar acesso público às categorias: ${categoriesError.message}`,
        details: categoriesError
      };
    }

    return {
      success: true,
      message: 'Políticas RLS funcionando corretamente',
      details: {
        userIngredientsCount: userIngredients?.length || 0,
        categoriesAccessible: categories?.length || 0,
        currentUserId: user.id
      }
    };
  } catch (error) {
    return {
      success: false,
      message: `Erro inesperado durante teste RLS: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
      details: error
    };
  }
}

/**
 * Testa funções customizadas do banco
 */
export async function testCustomFunctions(): Promise<ConnectionTestResult> {
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return {
        success: false,
        message: 'Usuário não autenticado. Faça login para testar funções customizadas.',
        details: authError
      };
    }

    // Criar uma receita de teste para testar a função calculate_recipe_cost
    const testRecipe = {
      user_id: user.id,
      name: `Receita_Teste_${Date.now()}`,
      servings: 4,
      description: 'Receita de teste para validar funções'
    };

    const { data: createdRecipe, error: recipeError } = await supabase
      .from('recipes')
      .insert(testRecipe)
      .select()
      .single();

    if (recipeError) {
      return {
        success: false,
        message: `Erro ao criar receita de teste: ${recipeError.message}`,
        details: recipeError
      };
    }

    // Testar a função calculate_recipe_cost
    const { data: calculatedCost, error: functionError } = await supabase
      .rpc('calculate_recipe_cost', { recipe_id_param: createdRecipe.id });

    if (functionError) {
      // Limpar a receita de teste antes de retornar erro
      await supabase.from('recipes').delete().eq('id', createdRecipe.id);
      
      return {
        success: false,
        message: `Erro ao testar função calculate_recipe_cost: ${functionError.message}`,
        details: functionError
      };
    }

    // Limpar a receita de teste
    await supabase.from('recipes').delete().eq('id', createdRecipe.id);

    return {
      success: true,
      message: 'Funções customizadas funcionando corretamente',
      details: {
        recipeId: createdRecipe.id,
        calculatedCost: calculatedCost,
        functionTested: 'calculate_recipe_cost'
      }
    };
  } catch (error) {
    return {
      success: false,
      message: `Erro inesperado durante teste de funções: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
      details: error
    };
  }
}

/**
 * Executa todos os testes de conectividade
 */
export async function runAllTests(): Promise<{
  overall: boolean;
  results: {
    basicConnection: ConnectionTestResult;
    crudOperations: ConnectionTestResult;
    rlsPolicies: ConnectionTestResult;
    customFunctions: ConnectionTestResult;
  }
}> {
  console.log('🔍 Iniciando testes de conectividade com Supabase...');

  const results = {
    basicConnection: await testBasicConnection(),
    crudOperations: await testCrudOperations(),
    rlsPolicies: await testRlsPolicies(),
    customFunctions: await testCustomFunctions()
  };

  const overall = Object.values(results).every(result => result.success);

  console.log('📊 Resultados dos testes:');
  console.log('- Conexão básica:', results.basicConnection.success ? '✅' : '❌', results.basicConnection.message);
  console.log('- Operações CRUD:', results.crudOperations.success ? '✅' : '❌', results.crudOperations.message);
  console.log('- Políticas RLS:', results.rlsPolicies.success ? '✅' : '❌', results.rlsPolicies.message);
  console.log('- Funções customizadas:', results.customFunctions.success ? '✅' : '❌', results.customFunctions.message);
  console.log('🎯 Resultado geral:', overall ? '✅ Todos os testes passaram' : '❌ Alguns testes falharam');

  return { overall, results };
}