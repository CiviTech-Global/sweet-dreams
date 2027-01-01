import Image from 'next/image';
import type { Photo } from '@/lib/types';
/** Every photograph goes through here: resized per screen, lazy unless it is the first thing seen. */
export function Pic({
  photo,
  sizes,
  first = false,
  className,
  quality = 75,
}: {
  photo: Photo | null | undefined;
  sizes: string;
  first?: boolean;
  className?: string;
  quality?: 75 | 85;
}) {
  if (!photo) return <span className={`pic empty ${className ?? ''}`} role="img" aria-label="Photo to come" />;
  return (
    <span className={`pic ${className ?? ''}`}>
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        sizes={sizes}
        quality={quality}
        preload={first}
        loading={first ? 'eager' : 'lazy'}
        fetchPriority={first ? 'high' : undefined}
      />
    </span>
  );
}
