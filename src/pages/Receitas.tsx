import { RecipeList } from "@/components/recipes/RecipeList";
import { Recipe } from "@/types/recipe";
import { useNavigate } from "react-router-dom";
import { 
  useDeleteRecipe,
  useDuplicateRecipe
} from "@/hooks/useRecipes";

const Receitas = () => {
  const navigate = useNavigate();
  const deleteRecipeMutation = useDeleteRecipe();
  const duplicateRecipeMutation = useDuplicateRecipe();

  const handleRecipeView = (recipe: Recipe) => {
    navigate(`/receitas/${recipe.id}`);
  };

  const handleRecipeEdit = (recipe: Recipe) => {
    // TODO: Navigate to recipe edit page
    console.log('Edit recipe:', recipe);
    navigate(`/receitas/${recipe.id}/editar`);
  };

  const handleRecipeCreate = () => {
    navigate('/nova-receita');
  };

  const handleRecipeDuplicate = async (recipe: Recipe) => {
    try {
      const duplicated = await duplicateRecipeMutation.mutateAsync(recipe.id);
      navigate(`/receitas/${duplicated.id}`);
    } catch (error) {
      console.error('Error duplicating recipe:', error);
    }
  };

  const handleRecipeDelete = async (recipe: Recipe) => {
    if (window.confirm(`Tem certeza que deseja deletar a receita "${recipe.name}"?`)) {
      try {
        await deleteRecipeMutation.mutateAsync(recipe.id);
      } catch (error) {
        console.error('Error deleting recipe:', error);
      }
    }
  };

  return (
    <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 h-full">
      <RecipeList
        onRecipeView={handleRecipeView}
        onRecipeEdit={handleRecipeEdit}
        onRecipeCreate={handleRecipeCreate}
        onRecipeDuplicate={handleRecipeDuplicate}
        onRecipeDelete={handleRecipeDelete}
      />
    </main>
  );
};

export default Receitas;