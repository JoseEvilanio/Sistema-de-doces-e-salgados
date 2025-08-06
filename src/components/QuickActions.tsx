import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, BookOpen, Package, Calculator, Tag } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const QuickActions = () => {
  const navigate = useNavigate();

  const actions = [
    {
      title: "Nova Receita",
      description: "Criar receita",
      icon: Plus,
      variant: "default" as const,
      onClick: () => navigate("/nova-receita"),
    },
    {
      title: "Ver Receitas",
      description: "Consultar receitas",
      icon: BookOpen,
      variant: "pastry" as const,
      onClick: () => navigate("/receitas"),
    },
    {
      title: "Categorias",
      description: "Organizar",
      icon: Tag,
      variant: "elegant" as const,
      onClick: () => navigate("/categorias"),
    },
    {
      title: "Stock",
      description: "Ingredientes",
      icon: Package,
      variant: "elegant" as const,
      onClick: () => navigate("/stock"),
    },
    {
      title: "Custos",
      description: "Analisar",
      icon: Calculator,
      variant: "pastry" as const,
      onClick: () => navigate("/custos"),
    },
  ];

  return (
    <Card className="bg-gradient-card shadow-card h-fit">
      <CardHeader className="pb-3">
        <CardTitle className="text-brown-warm text-lg">Ações Rápidas</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex flex-col gap-2">
          {actions.map((action) => (
            <Button
              key={action.title}
              variant={action.variant}
              className="h-auto p-3 flex items-center justify-start gap-3 w-full"
              onClick={action.onClick}
            >
              <action.icon className="h-4 w-4 flex-shrink-0" />
              <div className="text-left flex-1 min-w-0">
                <div className="font-medium text-sm truncate">{action.title}</div>
                <div className="text-xs opacity-80 truncate">{action.description}</div>
              </div>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};