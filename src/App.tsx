import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/components/AuthContext";
import { Layout } from "@/components/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { SystemStatus } from "@/components/SystemStatus";
import { initializeBugDetection } from "@/utils/bugDetection";
import "@/utils/systemTest"; // Auto-run system tests in development
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Receitas from "./pages/Receitas";
import NovaReceita from "./pages/NovaReceita";
import EditarReceita from "./pages/EditarReceita";
import RecipeDetails from "./pages/RecipeDetails";
import Categories from "./pages/Categories";
import Stock from "./pages/Stock";
import Custos from "./pages/Custos";
import Auth from "./pages/Auth";

const queryClient = new QueryClient();

// Initialize bug detection system
initializeBugDetection();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Auth route without Layout */}
            <Route path="/auth" element={<Auth />} />
            
            {/* All other routes with Layout and Protection */}
            <Route path="/*" element={
              <ProtectedRoute>
                <Layout>
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/receitas" element={<Receitas />} />
                    <Route path="/receitas/:id" element={<RecipeDetails />} />
                    <Route path="/receitas/:id/editar" element={<EditarReceita />} />
                    <Route path="/nova-receita" element={<NovaReceita />} />
                    <Route path="/categorias" element={<Categories />} />
                    <Route path="/stock" element={<Stock />} />
                    <Route path="/custos" element={<Custos />} />
                    {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Layout>
              </ProtectedRoute>
            } />
          </Routes>
          <SystemStatus />
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
