import { useState } from "react";
import { Image as ImageIcon, X } from "lucide-react";

interface MediaAsset {
  id: string;
  url: string;
  mimeType: string | null;
  createdAt: string;
}

interface Props {
  items: MediaAsset[];
}

export default function Gallery({ items }: Props) {
  const [preview, setPreview] = useState<MediaAsset | null>(null);

  if (items.length === 0) return null;

  return (
    <section id="gallery" className="py-20 sm:py-24" data-reveal>
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3 flex items-center justify-center gap-3">
            <ImageIcon className="w-7 h-7 text-primary" /> Gallery
          </h2>
          <p className="text-text-muted">Screenshots and moments from the server.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map(asset => (
            <button
              key={asset.id}
              onClick={() => setPreview(asset)}
              className="group relative aspect-square overflow-hidden rounded-xl bg-surface border border-border hover:border-primary/50 transition-colors"
            >
              <img
                src={asset.url}
                alt=""
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      </div>
      {preview && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setPreview(null)}
        >
          <button
            onClick={() => setPreview(null)}
            className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-black/60 hover:bg-black/80 text-white"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={preview.url}
            alt=""
            className="max-w-full max-h-[90vh] object-contain rounded-xl"
            onClick={e => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}