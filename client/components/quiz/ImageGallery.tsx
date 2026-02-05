import { useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

interface ImageGalleryProps {
  images: string[];
}

export function ImageGallery({ images }: ImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (!images || images.length === 0) {
    return null;
  }

  const currentImage = selectedIndex !== null ? images[selectedIndex] : null;

  return (
    <>
      {/* Thumbnail Grid */}
      <div className="flex flex-wrap gap-2 mb-4">
        {images.map((img, idx) => (
          <button
            key={idx}
            onClick={() => setSelectedIndex(idx)}
            className="h-16 w-16 rounded-lg border-2 border-muted-foreground/30 hover:border-primary overflow-hidden hover:shadow-lg transition-all"
          >
            <img
              src={img}
              alt={`Reference ${idx + 1}`}
              className="h-full w-full object-cover"
            />
          </button>
        ))}
      </div>

      {/* Fullscreen Lightbox Modal */}
      <AnimatePresence>
        {selectedIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedIndex(null)}
            className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl max-h-[90vh]"
            >
              {/* Close Button */}
              <button
                onClick={() => setSelectedIndex(null)}
                className="absolute -top-10 right-0 text-white hover:text-gray-300"
              >
                <X className="h-6 w-6" />
              </button>

              {/* Main Image */}
              <img
                src={currentImage}
                alt="Full view"
                className="max-w-full max-h-[80vh] object-contain rounded-lg"
              />

              {/* Navigation Buttons */}
              {images.length > 1 && (
                <>
                  <button
                    onClick={() =>
                      setSelectedIndex(
                        selectedIndex === 0
                          ? images.length - 1
                          : selectedIndex - 1,
                      )
                    }
                    className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-12 text-white hover:text-gray-300 transition-colors"
                  >
                    <ChevronLeft className="h-8 w-8" />
                  </button>
                  <button
                    onClick={() =>
                      setSelectedIndex(
                        selectedIndex === images.length - 1
                          ? 0
                          : selectedIndex + 1,
                      )
                    }
                    className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-12 text-white hover:text-gray-300 transition-colors"
                  >
                    <ChevronRight className="h-8 w-8" />
                  </button>

                  {/* Counter */}
                  <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-white text-sm">
                    {selectedIndex + 1} / {images.length}
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
