import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Plus, 
  Search, 
  Package, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  Edit2, 
  Save, 
  X,
  Trash2,
  DollarSign
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useIngredients, useUpdateIngredient, useCreateIngredient, useDeleteIngredient } from "@/hooks/useIngredients";
import { formatCurrency } from "@/utils/costUtils";
import { Ingredient, IngredientFormData, UnitType } from "@/types/recipe";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PriceEditor } from "@/components/PriceEditor";
import { DatabaseSetupBanner } from "@/components/DatabaseSetupBanner";
import { useAuth } from "@/components/AuthContext";

const Stock = () => {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [ingredientToDelete, setIngredientToDelete] = useState<Ingredient | null>(null);
  const [databaseReady, setDatabaseReady] = useState(false);
  const [newIngredient, setNewIngredient] = useState<IngredientFormData>({
    name: "",
    unit: "g" as UnitType,
    cost_per_unit: 0,
    supplier: "",
    notes: ""
  });

  // Hooks para gerenciar ingredientes - só executa se o banco estiver pronto
  const { data: ingredientsData, isLoading, error } = useIngredients(
    searchTerm ? { search: searchTerm } : undefined
  );
  const updateIngredientMutation = useUpdateIngredient();
  const createIngredientMutation = useCreateIngredient();
  const deleteIngredientMutation = useDeleteIngredient();

  const ingredients = ingredientsData?.data || [];

  // Função para iniciar edição de preço
  const startEditing = (ingredient: Ingredient) => {
    setEditingId(ingredient.id);
  };

  // Função para cancelar edição
  const cancelEditing = () => {
    setEditingId(null);
  };

  // Função para salvar preço editado
  const savePrice = async (ingredientId: string, newPrice: number) => {
    try {
      await updateIngredientMutation.mutateAsync({
        id: ingredientId,
        data: { cost_per_unit: newPrice }
      });
      setEditingId(null);
    } catch (error) {
      console.error("Erro ao atualizar preço:", error);
      throw error; // Re-throw para que o PriceEditor possa lidar com o erro
    }
  };

  // Função para adicionar novo ingrediente
  const handleAddIngredient = async () => {
    if (!newIngredient.name.trim()) {
      toast.error("Nome do ingrediente é obrigatório");
      return;
    }

    if (newIngredient.cost_per_unit < 0) {
      toast.error("Preço deve ser maior ou igual a zero");
      return;
    }

    try {
      await createIngredientMutation.mutateAsync(newIngredient);
      setIsAddDialogOpen(false);
      setNewIngredient({
        name: "",
        unit: "g" as UnitType,
        cost_per_unit: 0,
        supplier: "",
        notes: ""
      });
    } catch (error) {
      console.error("Erro ao criar ingrediente:", error);
      toast.error("Erro ao criar ingrediente. Verifique se você está logado.");
    }
  };

  // Função para iniciar processo de deletar ingrediente
  const handleDeleteClick = (ingredient: Ingredient) => {
    setIngredientToDelete(ingredient);
    setDeleteConfirmOpen(true);
  };

  // Função para confirmar deleção
  const confirmDelete = async () => {
    if (ingredientToDelete) {
      try {
        await deleteIngredientMutation.mutateAsync(ingredientToDelete.id);
        setDeleteConfirmOpen(false);
        setIngredientToDelete(null);
      } catch (error) {
        console.error("Erro ao deletar ingrediente:", error);
      }
    }
  };

  // Estatísticas calculadas
  const stats = {
    total: ingredients.length,
    lowStock: 0, // Implementar lógica de estoque baixo se necessário
    totalValue: ingredients.reduce((sum, ing) => sum + ing.cost_per_unit, 0),
    averageCost: ingredients.length > 0 ? ingredients.reduce((sum, ing) => sum + ing.cost_per_unit, 0) / ingredients.length : 0
  };

  const getStatusBadge = (ingredient: Ingredient) => {
    // Lógica simples para demonstração - pode ser expandida
    if (ingredient.cost_per_unit > 10) {
      return <Badge variant="secondary">Caro</Badge>;
    } else if (ingredient.cost_per_unit < 2) {
      return <Badge variant="outline">Econômico</Badge>;
    }
    return <Badge variant="secondary">Normal</Badge>;
  };

  const unitOptions: { value: UnitType; label: string }[] = [
    { value: "g", label: "Gramas (g)" },
    { value: "kg", label: "Quilogramas (kg)" },
    { value: "ml", label: "Mililitros (ml)" },
    { value: "l", label: "Litros (l)" },
    { value: "unidade", label: "Unidade" },
    { value: "colher_sopa", label: "Colher de Sopa" },
    { value: "colher_cha", label: "Colher de Chá" },
    { value: "xicara", label: "Xícara" }
  ];

  return (
    <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 h-full">
        {/* Database Setup Banner */}
        <DatabaseSetupBanner onDatabaseReady={() => setDatabaseReady(true)} />
        
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-brown-warm">Gestão de Stock</h1>
          <div className="flex gap-2">
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="default" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Adicionar Ingrediente
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Adicionar Novo Ingrediente</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Nome do Ingrediente</Label>
                    <Input
                      id="name"
                      value={newIngredient.name}
                      onChange={(e) => setNewIngredient(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Ex: Farinha de Trigo"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="unit">Unidade</Label>
                    <Select 
                      value={newIngredient.unit} 
                      onValueChange={(value: UnitType) => setNewIngredient(prev => ({ ...prev, unit: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a unidade" />
                      </SelectTrigger>
                      <SelectContent>
                        {unitOptions.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="cost">Custo por Unidade (R$)</Label>
                    <Input
                      id="cost"
                      type="number"
                      step="0.01"
                      min="0"
                      value={newIngredient.cost_per_unit}
                      onChange={(e) => setNewIngredient(prev => ({ ...prev, cost_per_unit: parseFloat(e.target.value) || 0 }))}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="supplier">Fornecedor (Opcional)</Label>
                    <Input
                      id="supplier"
                      value={newIngredient.supplier || ""}
                      onChange={(e) => setNewIngredient(prev => ({ ...prev, supplier: e.target.value }))}
                      placeholder="Nome do fornecedor"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="notes">Observações (Opcional)</Label>
                    <Input
                      id="notes"
                      value={newIngredient.notes || ""}
                      onChange={(e) => setNewIngredient(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Observações sobre o ingrediente"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button 
                    onClick={handleAddIngredient}
                    disabled={createIngredientMutation.isPending}
                  >
                    {createIngredientMutation.isPending ? "Salvando..." : "Salvar"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <Card className="bg-gradient-card shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <Package className="h-8 w-8 text-brown-warm" />
                <div>
                  <p className="text-sm text-muted-foreground">Total Ingredientes</p>
                  <p className="text-2xl font-bold text-brown-warm">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-card shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <DollarSign className="h-8 w-8 text-green-600" />
                <div>
                  <p className="text-sm text-muted-foreground">Valor Total</p>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalValue)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-card shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <TrendingUp className="h-8 w-8 text-blue-600" />
                <div>
                  <p className="text-sm text-muted-foreground">Custo Médio</p>
                  <p className="text-2xl font-bold text-blue-600">{formatCurrency(stats.averageCost)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-card shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-8 w-8 text-orange-600" />
                <div>
                  <p className="text-sm text-muted-foreground">Itens Caros</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {ingredients.filter(ing => ing.cost_per_unit > 10).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <Card className="mb-6 bg-gradient-card shadow-card">
          <CardContent className="p-6">
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input 
                  placeholder="Pesquisar ingredientes..." 
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline">Filtros</Button>
            </div>
          </CardContent>
        </Card>

        {/* Ingredients Table */}
        <Card className="bg-gradient-card shadow-card">
          <CardHeader>
            <CardTitle className="text-brown-warm">Ingredientes</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brown-warm"></div>
                <span className="ml-2">Carregando ingredientes...</span>
              </div>
            ) : error ? (
              <div className="text-center py-8 text-red-600">
                Erro ao carregar ingredientes. Tente novamente.
              </div>
            ) : ingredients.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {searchTerm ? "Nenhum ingrediente encontrado para a busca." : "Nenhum ingrediente cadastrado."}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ingrediente</TableHead>
                    <TableHead>Unidade</TableHead>
                    <TableHead>Custo/Unidade</TableHead>
                    <TableHead>Fornecedor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ingredients.map((ingredient) => (
                    <TableRow key={ingredient.id} className="group">
                      <TableCell className="font-medium">
                        <div>
                          <div>{ingredient.name}</div>
                          {ingredient.notes && (
                            <div className="text-sm text-muted-foreground">{ingredient.notes}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{ingredient.unit}</TableCell>
                      <TableCell>
                        {editingId === ingredient.id ? (
                          <PriceEditor
                            currentPrice={ingredient.cost_per_unit}
                            onSave={(newPrice) => savePrice(ingredient.id, newPrice)}
                            onCancel={cancelEditing}
                            isLoading={updateIngredientMutation.isPending}
                            className="min-w-[200px]"
                          />
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{formatCurrency(ingredient.cost_per_unit)}</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => startEditing(ingredient)}
                              className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Edit2 className="h-3 w-3" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {ingredient.supplier || (
                          <span className="text-muted-foreground">Não informado</span>
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(ingredient)}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteClick(ingredient)}
                            disabled={deleteIngredientMutation.isPending}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Diálogo de confirmação para deletar ingrediente */}
        <ConfirmDialog
          open={deleteConfirmOpen}
          onOpenChange={setDeleteConfirmOpen}
          title="Deletar Ingrediente"
          description={`Tem certeza que deseja deletar o ingrediente "${ingredientToDelete?.name}"? Esta ação não pode ser desfeita.`}
          confirmText="Deletar"
          cancelText="Cancelar"
          onConfirm={confirmDelete}
          variant="destructive"
        />
      </main>
  );
};

export default Stock;