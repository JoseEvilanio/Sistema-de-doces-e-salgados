import { CategoryManager } from "@/components/recipes/CategoryManager";
import { CategoryInitializer } from "@/components/recipes/CategoryInitializer";

const Categories = () => {
  return (
    <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 h-full">
      <div className="space-y-6">
        <CategoryInitializer />
        <CategoryManager />
      </div>
    </main>
  );
};

export default Categories;