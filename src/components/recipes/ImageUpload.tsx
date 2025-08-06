// Image upload component for recipes
import React, { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  Upload, 
  X, 
  Image as ImageIcon, 
  Crop, 
  RotateCw, 
  Download,
  AlertTriangle,
  CheckCircle,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface ImageUploadProps {
  currentImage?: string;
  onImageChange: (imageUrl: string | null) => void;
  onImageUpload?: (file: File) => Promise<string>;
  className?: string;
  maxSize?: number; // in MB
  acceptedTypes?: string[];
}

interface ImageCropperProps {
  imageUrl: string;
  isOpen: boolean;
  onClose: () => void;
  onCrop: (croppedImageUrl: string) => void;
}

const ImageCropper: React.FC<ImageCropperProps> = ({ imageUrl, isOpen, onClose, onCrop }) => {
  const [isProcessing, setIsProcessing] = useState(false);

  const handleCrop = async () => {
    setIsProcessing(true);
    
    // Mock cropping functionality
    // In a real implementation, you would use a library like react-image-crop
    setTimeout(() => {
      onCrop(imageUrl); // For now, return the same image
      setIsProcessing(false);
      onClose();
      toast.success('Imagem recortada com sucesso!');
    }, 1500);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crop className="h-5 w-5" />
            Recortar Imagem
          </DialogTitle>
          <DialogDescription>
            Ajuste o recorte da imagem da receita
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative bg-muted rounded-lg overflow-hidden">
            <img
              src={imageUrl}
              alt="Preview"
              className="w-full h-64 object-cover"
            />
            {/* Mock crop overlay */}
            <div className="absolute inset-4 border-2 border-white border-dashed rounded-lg pointer-events-none">
              <div className="absolute -top-1 -left-1 w-3 h-3 bg-white border border-gray-400"></div>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-white border border-gray-400"></div>
              <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-white border border-gray-400"></div>
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-white border border-gray-400"></div>
            </div>
          </div>

          <Alert>
            <ImageIcon className="h-4 w-4" />
            <AlertDescription>
              Arraste os cantos para ajustar a área de recorte. A imagem será redimensionada para 800x600px.
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isProcessing}>
            Cancelar
          </Button>
          <Button onClick={handleCrop} disabled={isProcessing}>
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processando...
              </>
            ) : (
              <>
                <Crop className="h-4 w-4 mr-2" />
                Aplicar Recorte
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const ImageUpload: React.FC<ImageUploadProps> = ({
  currentImage,
  onImageChange,
  onImageUpload,
  className,
  maxSize = 5, // 5MB default
  acceptedTypes = ['image/jpeg', 'image/png', 'image/webp']
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImage || null);
  const [showCropper, setShowCropper] = useState(false);
  const [tempImageUrl, setTempImageUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    if (!acceptedTypes.includes(file.type)) {
      return `Tipo de arquivo não suportado. Use: ${acceptedTypes.join(', ')}`;
    }

    if (file.size > maxSize * 1024 * 1024) {
      return `Arquivo muito grande. Tamanho máximo: ${maxSize}MB`;
    }

    return null;
  };

  const handleFileSelect = useCallback(async (file: File) => {
    const error = validateFile(file);
    if (error) {
      toast.error(error);
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Create preview URL
      const url = URL.createObjectURL(file);
      setTempImageUrl(url);

      if (onImageUpload) {
        // Simulate upload progress
        const progressInterval = setInterval(() => {
          setUploadProgress(prev => {
            if (prev >= 90) {
              clearInterval(progressInterval);
              return 90;
            }
            return prev + 10;
          });
        }, 200);

        // Upload file
        const uploadedUrl = await onImageUpload(file);
        clearInterval(progressInterval);
        setUploadProgress(100);

        setPreviewUrl(uploadedUrl);
        onImageChange(uploadedUrl);
        toast.success('Imagem enviada com sucesso!');
      } else {
        // Mock upload for demonstration
        setTimeout(() => {
          setUploadProgress(100);
          setPreviewUrl(url);
          onImageChange(url);
          toast.success('Imagem carregada com sucesso!');
        }, 2000);
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error('Erro ao enviar imagem');
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  }, [onImageUpload, onImageChange, maxSize, acceptedTypes]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleRemoveImage = () => {
    setPreviewUrl(null);
    onImageChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    toast.success('Imagem removida');
  };

  const handleCropImage = () => {
    if (previewUrl) {
      setTempImageUrl(previewUrl);
      setShowCropper(true);
    }
  };

  const handleCropComplete = (croppedUrl: string) => {
    setPreviewUrl(croppedUrl);
    onImageChange(croppedUrl);
    setShowCropper(false);
  };

  const handleDownloadImage = () => {
    if (previewUrl) {
      const a = document.createElement('a');
      a.href = previewUrl;
      a.download = 'receita-imagem.jpg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      <Label>Imagem da Receita</Label>
      
      {/* Upload Area */}
      {!previewUrl && (
        <Card
          className={cn(
            "border-2 border-dashed transition-colors cursor-pointer",
            isDragging ? "border-brown-warm bg-brown-warm/5" : "border-muted-foreground/25",
            isUploading && "pointer-events-none opacity-50"
          )}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
        >
          <CardContent className="p-8">
            <div className="text-center space-y-4">
              <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                <Upload className="h-6 w-6 text-muted-foreground" />
              </div>
              
              <div>
                <p className="text-sm font-medium">
                  Clique para enviar ou arraste uma imagem
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  PNG, JPG, WEBP até {maxSize}MB
                </p>
              </div>

              {isUploading && (
                <div className="space-y-2">
                  <Progress value={uploadProgress} className="w-full" />
                  <p className="text-xs text-muted-foreground">
                    Enviando... {uploadProgress}%
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Image Preview */}
      {previewUrl && !isUploading && (
        <Card>
          <CardContent className="p-4">
            <div className="space-y-4">
              <div className="relative group">
                <img
                  src={previewUrl}
                  alt="Preview da receita"
                  className="w-full h-48 object-cover rounded-lg"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleCropImage}
                  >
                    <Crop className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleDownloadImage}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  Imagem carregada
                </div>
                
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Trocar
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleRemoveImage}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={acceptedTypes.join(',')}
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Image Cropper Modal */}
      {tempImageUrl && (
        <ImageCropper
          imageUrl={tempImageUrl}
          isOpen={showCropper}
          onClose={() => setShowCropper(false)}
          onCrop={handleCropComplete}
        />
      )}

      {/* Help Text */}
      <Alert>
        <ImageIcon className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-1 text-sm">
            <p>• Use imagens de alta qualidade para melhor apresentação</p>
            <p>• Recomendamos proporção 4:3 ou 16:9</p>
            <p>• A imagem será otimizada automaticamente</p>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
};