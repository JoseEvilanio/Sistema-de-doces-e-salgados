// Quick add ingredient modal component
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { IngredientForm } from './IngredientForm';
import { Ingredient } from '@/types/recipe';

interface IngredientQuickAddProps {
  onIngredientAdded?: (ingredient: Ingredient) => void;
  trigger?: React.ReactNode;
  className?: string;
}

export const IngredientQuickAdd: React.FC<IngredientQuickAddProps> = ({
  onIngredientAdded,
  trigger,
  className
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleSuccess = (ingredient: Ingredient) => {
    setIsOpen(false);
    onIngredientAdded?.(ingredient);
  };

  const handleCancel = () => {
    setIsOpen(false);
  };

  const defaultTrigger = (
    <Button variant="outline" size="sm" className={className}>
      <Plus className="h-4 w-4 mr-2" />
      Novo Ingrediente
    </Button>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Adicionar Novo Ingrediente</DialogTitle>
        </DialogHeader>
        <IngredientForm
          onSuccess={handleSuccess}
          onCancel={handleCancel}
          className="border-0 shadow-none"
        />
      </DialogContent>
    </Dialog>
  );
};