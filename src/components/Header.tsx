import { Button } from "@/components/ui/button";
import { User, LogOut, LogIn, Bell } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { NotificationCenter } from "@/components/NotificationCenter";
import { MobileMenu } from "@/components/MobileMenu";
import { useMobileMenu } from "@/components/Sidebar";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export const Header = () => {
  const { user, session } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isMobile } = useMobileMenu();

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        title: "Erro",
        description: "Erro ao fazer logout",
        variant: "destructive"
      });
    } else {
      toast({
        title: "Logout realizado",
        description: "Até logo!"
      });
      navigate("/");
    }
  };

  const getUserInitials = (email?: string) => {
    if (!email) return 'U';
    return email.charAt(0).toUpperCase();
  };

  return (
    <header className="bg-gradient-card border-b border-border shadow-card sticky top-0 z-40">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-3 lg:py-4">
        <div className="flex items-center justify-between">
          {/* Left side - Menu button (mobile) + Logo and title */}
          <div className="flex items-center space-x-3 lg:space-x-4 min-w-0">
            {/* Mobile menu button - only visible on mobile */}
            {isMobile && (
              <div className="lg:hidden">
                <MobileMenu />
              </div>
            )}
            
            {/* Logo - always visible */}
            <div className="flex items-center space-x-2 lg:space-x-3">
              <div className="w-8 h-8 lg:w-10 lg:h-10 bg-gradient-primary rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-white font-bold text-sm lg:text-base">DG</span>
              </div>
              
              {/* Title - responsive */}
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl lg:text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent truncate">
                  Doce Gestão
                </h1>
                {/* Subtitle - hidden on mobile */}
                <span className="hidden sm:block text-xs lg:text-sm text-muted-foreground truncate">
                  Sistema de Gestão para Confeitaria
                </span>
              </div>
            </div>
          </div>
          
          {/* Right side - User actions */}
          <div className="flex items-center space-x-2 lg:space-x-3 flex-shrink-0">
            {session ? (
              <>
                {/* Notifications - hidden on small mobile */}
                <div className="hidden sm:block">
                  <NotificationCenter />
                </div>
                
                {/* User menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="relative h-8 w-8 lg:h-10 lg:w-10 rounded-full">
                      <Avatar className="h-8 w-8 lg:h-10 lg:w-10">
                        <AvatarFallback className="bg-gradient-primary text-white">
                          {getUserInitials(user?.email)}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56" align="end" forceMount>
                    <div className="flex flex-col space-y-1 p-2">
                      <p className="text-sm font-medium leading-none">
                        {user?.user_metadata?.full_name || 'Usuário'}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground truncate">
                        {user?.email}
                      </p>
                    </div>
                    <DropdownMenuSeparator />
                    
                    {/* Mobile-only notifications */}
                    <div className="sm:hidden">
                      <DropdownMenuItem>
                        <Bell className="mr-2 h-4 w-4" />
                        <span>Notificações</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </div>
                    
                    <DropdownMenuItem>
                      <User className="mr-2 h-4 w-4" />
                      <span>Perfil</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut}>
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Sair</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <Button 
                variant="default" 
                size={isMobile ? "sm" : "default"}
                className="gap-2"
                onClick={() => navigate("/auth")}
              >
                <LogIn className="h-4 w-4" />
                <span className="hidden sm:inline">Entrar</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};