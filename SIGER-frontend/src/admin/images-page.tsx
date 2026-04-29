import { useState, useEffect } from 'react';
import { apiFetch, apiUrl } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { IconLoader2, IconPlus, IconTrash, IconPhoto } from '@tabler/icons-react';

export default function AdminImagesPage() {
  const [allProcesses, setAllProcesses] = useState<any[]>([]);
  const [selectedProcessSlug, setSelectedProcessSlug] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [currentProcessImages, setCurrentProcessImages] = useState<any[]>([]);
  const [isLoadingImages, setIsLoadingImages] = useState(false);

  useEffect(() => {
    apiFetch<any[]>('/processes')
      .then(setAllProcesses)
      .catch((err) => console.error('Error cargando procesos:', err));
  }, []);

  const loadCurrentProcessImages = (slug: string) => {
    if (!slug) {
      setCurrentProcessImages([]);
      return;
    }
    setIsLoadingImages(true);
    apiFetch<any[]>(`/images/processes/${slug}`)
      .then(setCurrentProcessImages)
      .catch((err) => console.error('Error cargando imágenes del proceso:', err))
      .finally(() => setIsLoadingImages(false));
  };

  useEffect(() => {
    loadCurrentProcessImages(selectedProcessSlug);
  }, [selectedProcessSlug]);

  const handleUploadImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProcessSlug || !selectedImage) {
      alert('Por favor selecciona un proceso y una imagen');
      return;
    }

    setIsUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedImage);
      
      await apiFetch(`/images/processes/${selectedProcessSlug}`, {
        method: 'POST',
        body: formData,
      });
      setSelectedImage(null);
      
      // Reset input file value
      const fileInput = document.getElementById('image-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      
      // Reload images
      loadCurrentProcessImages(selectedProcessSlug);
    } catch (err) {
      alert('Error al subir la imagen');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleDeleteImage = async (id: string) => {
    if (!window.confirm('¿Estás seguro de eliminar esta imagen?')) return;
    try {
      await apiFetch(`/images/${id}`, { method: 'DELETE' });
      // Reload images
      loadCurrentProcessImages(selectedProcessSlug);
    } catch (err) {
      alert('Error al eliminar la imagen');
    }
  };

  return (
    <section className="mx-auto w-full max-w-7xl space-y-4">
      <Card className="border-border/70 bg-card">
        <CardHeader>
          <div className="flex items-center gap-2">
            <IconPhoto className="text-primary" size={28} />
            <CardTitle className="text-2xl md:text-3xl">Carrusel de Imágenes</CardTitle>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-6">
            <div className="grid gap-2 max-w-xl">
              <Label htmlFor="process" className="text-base font-semibold">Proceso seleccionado</Label>
              <p className="text-sm text-muted-foreground mb-2">Selecciona un proceso para ver sus imágenes actuales o añadir una nueva al carrusel.</p>
              <select
                id="process"
                value={selectedProcessSlug}
                onChange={(e) => setSelectedProcessSlug(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                required
              >
                <option value="">Selecciona un proceso</option>
                {allProcesses.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedProcessSlug && (
              <div className="space-y-6 border-t pt-6">
                <div>
                  <Label className="text-lg font-semibold block mb-4">Imágenes actuales en proceso</Label>
                  {isLoadingImages ? (
                    <div className="flex justify-center py-12">
                      <IconLoader2 className="animate-spin text-muted-foreground" size={40} />
                    </div>
                  ) : currentProcessImages.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                      {currentProcessImages.map((img) => (
                        <div key={img.id} className="group relative aspect-video overflow-hidden rounded-xl border bg-muted shadow-sm hover:shadow-md transition-shadow">
                          <img 
                            src={apiUrl(`/images/${img.id}/view`)} 
                            alt={img.fileName}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/60 opacity-0 transition-opacity group-hover:opacity-100 flex items-center justify-center backdrop-blur-[1px]">
                            <Button 
                              variant="destructive" 
                              onClick={() => handleDeleteImage(img.id)}
                              className="gap-2"
                            >
                              <IconTrash size={16} />
                              Eliminar
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-sm text-muted-foreground border-2 border-dashed rounded-xl bg-muted/20">
                      No hay imágenes subidas para este proceso por el momento.
                    </div>
                  )}
                </div>

                <div className="pt-6 border-t">
                  <form onSubmit={handleUploadImage} className="grid gap-4 max-w-xl">
                    <div className="grid gap-2">
                      <Label htmlFor="image-upload" className="text-base font-semibold">Añadir nueva imagen</Label>
                      <div className="flex flex-col sm:flex-row gap-3 mt-1">
                        <Input
                          id="image-upload"
                          type="file"
                          accept="image/*"
                          onChange={(e) => setSelectedImage(e.target.files?.[0] || null)}
                          required
                          className="flex-1 cursor-pointer"
                        />
                        <Button type="submit" disabled={isUploadingImage || !selectedImage} className="sm:w-32">
                          {isUploadingImage ? <IconLoader2 className="animate-spin" size={18} /> : <IconPlus size={18} />}
                          <span className="ml-2">Subir imagen</span>
                        </Button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
