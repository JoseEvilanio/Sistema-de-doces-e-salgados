// Componente especializado para edição de preços com validação
import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Save, X, DollarSign } from 'lucide-react';
import { formatCurrency } from '@/utils/costUtils';
import { cn } from '@/lib/utils';

interface PriceEditorProps {
  currentPrice: number;
  onSave: (newPrice: number) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
  className?: string;
}

export const PriceEditor: React.FC<PriceEditorProps> = ({
  currentPrice,
  onSave,
  onCancel,
  isLoading = false,
  className
}) => {
  const [value, setValue] = useState(currentPrice.toString());
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, []);

  const validatePrice = (priceString: string): { isValid: boolean; error?: string; value?: number } => {
    if (!priceString.trim()) {
      return { isValid: false, error: 'Preço é obrigatório' };
    }

    const numericValue = parseFloat(priceString);
    
    if (isNaN(numericValue)) {
      return { isValid: false, error: 'Preço deve ser um número válido' };
    }

    if (numericValue < 0) {
      return { isValid: false, error: 'Preço não pode ser negativo' };
    }

    if (numericValue > 999999) {
      return { isValid: false, error: 'Preço muito alto' };
    }

    return { isValid: true, value: numericValue };
  };

  const handleValueChange = (newValue: string) => {
    setValue(newValue);
    
    const validation = validatePrice(newValue);
    if (!validation.isValid) {
      setError(validation.error || null);
    } else {
      setError(null);
    }
  };

  const handleSave = async () => {
    const validation = validatePrice(value);
    
    if (!validation.isValid) {
      setError(validation.error || 'Valor inválido');
      return;
    }

    try {
      await onSave(validation.value!);
    } catch (error) {
      setError('Erro ao salvar preço');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
    }
  };

  const previewPrice = (() => {
    const validation = validatePrice(value);
    return validation.isValid ? formatCurrency(validation.value!) : 'Valor inválido';
  })();

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-muted-foreground" />
          <Input
            ref={inputRef}
            type="number"
            step="0.01"
            min="0"
            max="999999"
            value={value}
            onChange={(e) => handleValueChange(e.target.value)}
            onKeyDown={handleKeyDown}
            className={cn(
              'pl-7 text-sm',
              error ? 'border-red-500 focus:border-red-500' : ''
            )}
            placeholder="0,00"
            disabled={isLoading}
          />
        </div>
        
        <Button
          size="sm"
          variant="ghost"
          onClick={handleSave}
          disabled={isLoading || !!error}
          className="h-8 w-8 p-0"
        >
          <Save className="h-3 w-3" />
        </Button>
        
        <Button
          size="sm"
          variant="ghost"
          onClick={onCancel}
          disabled={isLoading}
          className="h-8 w-8 p-0"
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
      
      {/* Preview do preço formatado */}
      <div className="text-xs text-muted-foreground">
        Preview: {previewPrice}
      </div>
      
      {/* Mensagem de erro */}
      {error && (
        <div className="text-xs text-red-600">
          {error}
        </div>
      )}
      
      {/* Dicas de uso */}
      <div className="text-xs text-muted-foreground">
        Enter para salvar • Esc para cancelar
      </div>
    </div>
  );
};