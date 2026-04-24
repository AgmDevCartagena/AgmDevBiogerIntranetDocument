import { useState, useEffect } from 'react';
import {
  IconChevronLeft,
  IconChevronRight,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { apiUrl } from '@/lib/api';

interface ImageCarouselProps {
  images: any[];
}

export function ImageCarousel({ images }: ImageCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const nextSlide = () => {
    setCurrentIndex((prevIndex) =>
      prevIndex === images.length - 1 ? 0 : prevIndex + 1
    );
  };

  const prevSlide = () => {
    setCurrentIndex((prevIndex) =>
      prevIndex === 0 ? images.length - 1 : prevIndex - 1
    );
  };

  useEffect(() => {
    if (!images || images.length <= 1) return;
    const interval = setInterval(nextSlide, 5000);
    return () => clearInterval(interval);
  }, [images?.length]);

  if (!images || images.length === 0) return null;

  return (
    <div className="relative w-full overflow-hidden rounded-lg border bg-muted/30 mt-4 h-80">
      <div 
        className="flex h-full transition-transform duration-500 ease-in-out" 
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {images.map((image) => (
          <div key={image.id} className="w-full shrink-0 h-full flex items-center justify-center bg-black/5 ">
            <img
              src={apiUrl(`/images/${image.id}/view`)}
              alt={image.fileName}
              className="max-h-full max-w-full w-full h-full object-contain drop-shadow-md"
            />
          </div>
        ))}
      </div>

      {images.length > 1 && (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/50 hover:bg-background/80 rounded-full"
            onClick={prevSlide}
          >
            <IconChevronLeft size={24} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/50 hover:bg-background/80 rounded-full"
            onClick={nextSlide}
          >
            <IconChevronRight size={24} />
          </Button>
          
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
            {images.map((_, index) => (
              <button
                key={index}
                className={`h-2 w-2 rounded-full transition-all ${
                  index === currentIndex ? 'bg-primary w-4' : 'bg-primary/30'
                }`}
                onClick={() => setCurrentIndex(index)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
