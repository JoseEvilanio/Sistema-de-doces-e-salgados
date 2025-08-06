// Mobile menu component for header integration
import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { 
  Plus, 
  BookOpen, 
  Package, 
  Calculator, 
  Tag, 
  Menu,
  Home
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavigationItem {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  description: string;
}

const navigationItems: NavigationItem[] = [
  {
    title: 'Dashboard',
    icon: Home,
    href: '/',
    description: 'Visão geral do sistema'
  },
  {
    title: 'Nova Receita',
    icon: Plus,
    href: '/nova-receita',
    description: 'Criar receita de doce ou salgado'
  },
  {
    title: 'Receitas',
    icon: BookOpen,
    href: '/receitas',
    description: 'Consultar receitas existentes'
  },
  {
    title: 'Categorias',
    icon: Tag,
    href: '/categorias',
    description: 'Organizar receitas'
  },
  {
    title: 'Stock',
    icon: Package,
    href: '/stock',
    description: 'Controlar ingredientes'
  },
  {
    title: 'Custos',
    icon: Calculator,
    href: '/custos',
    description: 'Analisar rentabilidade'
  }
];

export const MobileMenu: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleNavigation = (href: string) => {
    navigate(href);
    setIsOpen(false);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-80">
        <div className="flex flex-col h-full bg-gradient-card">
          {/* Logo/Brand */}
          <div className="p-6 border-b border-border">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">DG</span>
              </div>
              <div>
                <h2 className="font-semibold text-brown-warm">Doce Gestão</h2>
                <p className="text-xs text-muted-foreground">Sistema de Confeitaria</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {navigationItems.map((item) => {
              const isActive = location.pathname === item.href;
              const Icon = item.icon;
              
              return (
                <Button
                  key={item.href}
                  variant={isActive ? 'default' : 'ghost'}
                  className={cn(
                    'w-full justify-start gap-3 h-auto p-3',
                    isActive && 'bg-gradient-primary text-white shadow-soft',
                    !isActive && 'hover:bg-rose-light/50 hover:text-brown-warm'
                  )}
                  onClick={() => handleNavigation(item.href)}
                >
                  <Icon className="h-5 w-5 flex-shrink-0" />
                  <div className="flex-1 text-left">
                    <div className="font-medium">{item.title}</div>
                    <div className="text-xs opacity-80 mt-0.5">{item.description}</div>
                  </div>
                </Button>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-border">
            <div className="text-xs text-muted-foreground text-center">
              <p>Sistema de Receitas v1.0</p>
              <p className="mt-1">© 2024 Doce Gestão</p>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};