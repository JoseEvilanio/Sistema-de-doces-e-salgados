import { DashboardCard } from "@/components/DashboardCard";
import { QuickActions } from "@/components/QuickActions";
import { RecentRecipes } from "@/components/RecentRecipes";
import { CategoryStats } from "@/components/recipes/CategoryStats";
import { SupabaseIntegrationBanner } from "@/components/SupabaseIntegrationBanner";
import { ChefHat, Package, DollarSign, TrendingUp, Users, Clock } from "lucide-react";
import { useRecipes } from "@/hooks/useRecipes";
import { useCostMonitoring } from "@/hooks/useRecipeCosts";
import { formatCurrency } from "@/utils/costUtils";
import heroImage from "@/assets/confeitaria-hero.jpg";

const Index = () => {
  // Fetch real recipe data
  const { data: recipesData } = useRecipes({}, 1, 100); // Get all recipes for dashboard
  const recipes = recipesData?.data || [];
  
  // Get cost monitoring data
  const { data: costData } = useCostMonitoring(recipes);

  // Calculate dashboard metrics
  const totalRecipes = recipes.length;
  const activeRecipes = recipes.filter(r => r.is_active).length;
  const averageCost = costData?.averageCost || 0;
  const totalCost = costData?.totalCost || 0;
  const recentRecipes = recipes.slice(0, 5);

  return (
    <div className="h-full bg-background flex flex-col">
      {/* Hero Section */}
      <section 
        className="relative h-48 sm:h-56 lg:h-64 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroImage})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-brown-warm/80 to-rose-medium/60" />
        <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center">
          <div className="text-white">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-2">
              Bem-vindo ao Doce Gestão
            </h1>
            <p className="text-base sm:text-lg lg:text-xl opacity-90">
              Sistema completo para gestão da sua confeitaria
            </p>
          </div>
        </div>
      </section>

      {/* Supabase Integration Banner */}
      <SupabaseIntegrationBanner />

      {/* Main Dashboard */}
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex-1">
        {/* Dashboard Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <DashboardCard
            title="Receitas Ativas"
            value={activeRecipes.toString()}
            icon={ChefHat}
            description="Total de receitas no sistema"
            trend={`${totalRecipes} total`}
          />
          <DashboardCard
            title="Ingredientes em Stock"
            value="8"
            icon={Package}
            description="Ingredientes disponíveis"
            trend="Todos com stock"
          />
          <DashboardCard
            title="Custo Médio por Receita"
            value={formatCurrency(averageCost)}
            icon={DollarSign}
            description="Baseado nas receitas atuais"
            trend={costData?.costEfficiencyScore ? `${Math.round(costData.costEfficiencyScore)}% eficiência` : 'Calculando...'}
          />
          <DashboardCard
            title="Valor Total em Receitas"
            value={formatCurrency(totalCost)}
            icon={TrendingUp}
            description="Investimento total em receitas"
            trend={`${formatCurrency(totalCost / totalRecipes || 0)} por receita`}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Quick Actions - smaller on desktop, hidden on mobile since we have sidebar */}
          <div className="hidden sm:block lg:col-span-1">
            <QuickActions />
          </div>
          
          {/* Recent Activity */}
          <div className="lg:col-span-1">
            <RecentRecipes />
          </div>
          
          {/* Category Stats */}
          <div className="lg:col-span-1">
            <CategoryStats />
          </div>
        </div>

        {/* Bottom Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <DashboardCard
            title="Receitas Mais Caras"
            value={costData?.highCostRecipes?.length?.toString() || "0"}
            icon={Clock}
            description="Receitas com custo elevado"
            trend={costData?.highCostRecipes?.[0] ? `${costData.highCostRecipes[0].name} lidera` : 'Nenhuma identificada'}
            className="bg-gradient-cream"
          />
          <DashboardCard
            title="Receitas Econômicas"
            value={costData?.lowCostRecipes?.length?.toString() || "0"}
            icon={Users}
            description="Receitas com baixo custo"
            trend={costData?.lowCostRecipes?.[0] ? `${costData.lowCostRecipes[0].name} mais econômica` : 'Nenhuma identificada'}
            className="bg-gradient-cream"
          />
          <DashboardCard
            title="Potencial de Economia"
            value="R$ 45,80"
            icon={DollarSign}
            description="Economia possível com otimizações"
            trend="Baseado em análise de custos"
            className="bg-gradient-cream"
          />
        </div>
      </main>
    </div>
  );
};

export default Index;
