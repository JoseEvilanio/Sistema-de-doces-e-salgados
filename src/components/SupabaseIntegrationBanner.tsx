import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Database, AlertCircle } from "lucide-react";

export const SupabaseIntegrationBanner = () => {
  return (
    <div className="container mx-auto px-6 py-4">
      <Alert className="border-rose-light bg-rose-light/10">
        <Database className="h-4 w-4" />
        <AlertTitle className="text-brown-warm">
          Integração com Backend Necessária
        </AlertTitle>
        <AlertDescription className="text-brown-warm/80">
          Para utilizar funcionalidades como autenticação, base de dados de receitas e gestão de utilizadores, 
          é necessário conectar este projeto ao Supabase através da integração nativa do Lovable.
          <div className="mt-3">
            <Button variant="pastry" size="sm">
              <AlertCircle className="h-4 w-4 mr-2" />
              Conectar Supabase
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
};