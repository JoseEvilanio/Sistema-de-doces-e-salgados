import { RecipeForm } from "@/components/recipes/RecipeForm";
import { useCreateRecipe } from "@/hooks/useRecipes";
import { RecipeFormData } from "@/types/recipe";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const NovaReceita = () => {
  const navigate = useNavigate();
  const createRecipeMutation = useCreateRecipe();

  const handleSubmit = async (data: RecipeFormData) => {
    try {
      await createRecipeMutation.mutateAsync(data);
      toast.success('Receita criada com sucesso!');
      navigate('/receitas');
    } catch (error) {
      console.error('Error creating recipe:', error);
      // Error is handled by the mutation hook
    }
  };

  const handleCancel = () => {
    navigate('/receitas');
  };

  return (
    <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 h-full">
      <RecipeForm
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isLoading={createRecipeMutation.isPending}
      />
    </main>
  );
};

export default NovaReceita;