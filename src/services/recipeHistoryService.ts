// Service for recipe history tracking and management
import { supabase } from '@/integrations/supabase/client';
import { RecipeHistory, Recipe } from '@/types/recipe';

export class RecipeHistoryService {
  /**
   * Get history for a specific recipe
   */
  static async getRecipeHistory(
    recipeId: string,
    limit: number = 50
  ): Promise<RecipeHistory[]> {
    try {
      const { data, error } = await supabase
        .from('recipe_history')
        .select('*')
        .eq('recipe_id', recipeId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching recipe history:', error);
        throw new Error(`Erro ao buscar histórico da receita: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error in getRecipeHistory:', error);
      throw error;
    }
  }

  /**
   * Get recent history for all recipes of a user
   */
  static async getUserRecipeHistory(
    userId: string,
    limit: number = 20
  ): Promise<(RecipeHistory & { recipe_name?: string })[]> {
    try {
      const { data, error } = await supabase
        .from('recipe_history')
        .select(`
          *,
          recipe:recipes(name)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching user recipe history:', error);
        throw new Error(`Erro ao buscar histórico do usuário: ${error.message}`);
      }

      return (data || []).map(item => ({
        ...item,
        recipe_name: item.recipe?.name
      }));
    } catch (error) {
      console.error('Error in getUserRecipeHistory:', error);
      throw error;
    }
  }

  /**
   * Log a recipe action manually (for custom actions)
   */
  static async logRecipeAction(
    recipeId: string,
    userId: string,
    action: 'created' | 'updated' | 'deleted' | 'duplicated',
    changes?: Record<string, any>
  ): Promise<RecipeHistory> {
    try {
      const { data, error } = await supabase
        .from('recipe_history')
        .insert({
          recipe_id: recipeId,
          user_id: userId,
          action,
          changes: changes || {}
        })
        .select()
        .single();

      if (error) {
        console.error('Error logging recipe action:', error);
        throw new Error(`Erro ao registrar ação: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error in logRecipeAction:', error);
      throw error;
    }
  }

  /**
   * Get history statistics for a user
   */
  static async getHistoryStats(userId: string): Promise<{
    total_actions: number;
    actions_by_type: Record<string, number>;
    most_active_recipe: { recipe_id: string; recipe_name: string; action_count: number } | null;
    recent_activity_count: number; // Last 7 days
  }> {
    try {
      // Get all history for the user
      const { data: allHistory, error: historyError } = await supabase
        .from('recipe_history')
        .select(`
          *,
          recipe:recipes(name)
        `)
        .eq('user_id', userId);

      if (historyError) {
        console.error('Error fetching history stats:', historyError);
        throw new Error(`Erro ao buscar estatísticas: ${historyError.message}`);
      }

      if (!allHistory || allHistory.length === 0) {
        return {
          total_actions: 0,
          actions_by_type: {},
          most_active_recipe: null,
          recent_activity_count: 0
        };
      }

      // Calculate statistics
      const totalActions = allHistory.length;

      // Actions by type
      const actionsByType = allHistory.reduce((acc, item) => {
        acc[item.action] = (acc[item.action] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Most active recipe
      const recipeActivityCount = allHistory.reduce((acc, item) => {
        const key = item.recipe_id;
        if (!acc[key]) {
          acc[key] = {
            recipe_id: item.recipe_id,
            recipe_name: item.recipe?.name || 'Receita desconhecida',
            count: 0
          };
        }
        acc[key].count++;
        return acc;
      }, {} as Record<string, { recipe_id: string; recipe_name: string; count: number }>);

      const mostActiveRecipe = Object.values(recipeActivityCount)
        .sort((a, b) => b.count - a.count)[0] || null;

      // Recent activity (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const recentActivityCount = allHistory.filter(item => 
        new Date(item.created_at) >= sevenDaysAgo
      ).length;

      return {
        total_actions: totalActions,
        actions_by_type: actionsByType,
        most_active_recipe: mostActiveRecipe ? {
          recipe_id: mostActiveRecipe.recipe_id,
          recipe_name: mostActiveRecipe.recipe_name,
          action_count: mostActiveRecipe.count
        } : null,
        recent_activity_count: recentActivityCount
      };
    } catch (error) {
      console.error('Error in getHistoryStats:', error);
      throw error;
    }
  }

  /**
   * Compare two recipe versions from history
   */
  static compareRecipeVersions(
    oldVersion: RecipeHistory,
    newVersion: RecipeHistory
  ): {
    field_changes: Array<{
      field: string;
      old_value: any;
      new_value: any;
      change_type: 'added' | 'removed' | 'modified';
    }>;
    summary: string;
  } {
    const fieldChanges: Array<{
      field: string;
      old_value: any;
      new_value: any;
      change_type: 'added' | 'removed' | 'modified';
    }> = [];

    if (oldVersion.action === 'updated' && newVersion.action === 'updated') {
      const oldChanges = oldVersion.changes as any;
      const newChanges = newVersion.changes as any;

      if (oldChanges?.old && oldChanges?.new && newChanges?.old && newChanges?.new) {
        const oldData = oldChanges.old;
        const newData = newChanges.new;

        // Compare each field
        const allFields = new Set([
          ...Object.keys(oldData),
          ...Object.keys(newData)
        ]);

        allFields.forEach(field => {
          const oldValue = oldData[field];
          const newValue = newData[field];

          if (oldValue !== newValue) {
            let changeType: 'added' | 'removed' | 'modified' = 'modified';
            
            if (oldValue === undefined || oldValue === null) {
              changeType = 'added';
            } else if (newValue === undefined || newValue === null) {
              changeType = 'removed';
            }

            fieldChanges.push({
              field,
              old_value: oldValue,
              new_value: newValue,
              change_type: changeType
            });
          }
        });
      }
    }

    // Generate summary
    let summary = '';
    if (fieldChanges.length === 0) {
      summary = 'Nenhuma alteração detectada';
    } else if (fieldChanges.length === 1) {
      summary = `1 campo alterado: ${fieldChanges[0].field}`;
    } else {
      summary = `${fieldChanges.length} campos alterados`;
    }

    return {
      field_changes: fieldChanges,
      summary
    };
  }

  /**
   * Get recipe version at a specific point in time
   */
  static async getRecipeVersionAtTime(
    recipeId: string,
    timestamp: string
  ): Promise<RecipeHistory | null> {
    try {
      const { data, error } = await supabase
        .from('recipe_history')
        .select('*')
        .eq('recipe_id', recipeId)
        .lte('created_at', timestamp)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // No history found
        }
        console.error('Error fetching recipe version:', error);
        throw new Error(`Erro ao buscar versão da receita: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error in getRecipeVersionAtTime:', error);
      throw error;
    }
  }

  /**
   * Delete old history entries (cleanup)
   */
  static async cleanupOldHistory(
    userId: string,
    daysToKeep: number = 90
  ): Promise<{ deleted_count: number }> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const { data, error } = await supabase
        .from('recipe_history')
        .delete()
        .eq('user_id', userId)
        .lt('created_at', cutoffDate.toISOString())
        .select('id');

      if (error) {
        console.error('Error cleaning up history:', error);
        throw new Error(`Erro ao limpar histórico: ${error.message}`);
      }

      return {
        deleted_count: data?.length || 0
      };
    } catch (error) {
      console.error('Error in cleanupOldHistory:', error);
      throw error;
    }
  }

  /**
   * Export recipe history to JSON
   */
  static async exportRecipeHistory(
    recipeId: string
  ): Promise<{
    recipe_id: string;
    export_date: string;
    history: RecipeHistory[];
  }> {
    try {
      const history = await this.getRecipeHistory(recipeId);

      return {
        recipe_id: recipeId,
        export_date: new Date().toISOString(),
        history
      };
    } catch (error) {
      console.error('Error in exportRecipeHistory:', error);
      throw error;
    }
  }

  /**
   * Get activity timeline for dashboard
   */
  static async getActivityTimeline(
    userId: string,
    days: number = 30
  ): Promise<Array<{
    date: string;
    actions: Array<{
      id: string;
      action: string;
      recipe_name: string;
      time: string;
    }>;
  }>> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data, error } = await supabase
        .from('recipe_history')
        .select(`
          *,
          recipe:recipes(name)
        `)
        .eq('user_id', userId)
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching activity timeline:', error);
        throw new Error(`Erro ao buscar timeline: ${error.message}`);
      }

      // Group by date
      const groupedByDate = (data || []).reduce((acc, item) => {
        const date = new Date(item.created_at).toISOString().split('T')[0];
        
        if (!acc[date]) {
          acc[date] = [];
        }

        acc[date].push({
          id: item.id,
          action: item.action,
          recipe_name: item.recipe?.name || 'Receita desconhecida',
          time: new Date(item.created_at).toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
          })
        });

        return acc;
      }, {} as Record<string, any[]>);

      // Convert to array and sort by date
      return Object.entries(groupedByDate)
        .map(([date, actions]) => ({ date, actions }))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } catch (error) {
      console.error('Error in getActivityTimeline:', error);
      throw error;
    }
  }
}