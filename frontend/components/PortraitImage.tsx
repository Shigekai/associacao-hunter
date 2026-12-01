'use client';

import clsx from 'clsx';
import { ImageOff } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { PortraitSkeleton } from '@/components/PortraitSkeleton';

type PortraitImageProps = {
  src: string | null;
  alt: string;
  sizes: string;
  loading?: 'eager' | 'lazy';
  className?: string;
};

type PortraitUnavailableProps = {
  alt: string;
};

function PortraitUnavailable({ alt }: PortraitUnavailableProps) {
  return (
    <div
      role={alt ? 'img' : undefined}
      aria-label={alt ? `${alt}: imagem indisponível` : undefined}
      aria-hidden={alt ? undefined : true}
      className="absolute inset-0 flex flex-col items-center justify-center gap-2 halftone p-2.5 text-center text-ink-muted"
    >
      <ImageOff size={24} strokeWidth={1.75} />
      <span className="bg-field-faint px-1.5 py-0.5 text-note font-bold text-ink">
        Imagem indisponível
      </span>
    </div>
  );
}

export function PortraitImage({
  src,
  alt,
  sizes,
  loading,
  className,
}: PortraitImageProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>(
    src ? 'loading' : 'failed',
  );

  return (
    <div
      aria-busy={status === 'loading' ? true : undefined}
      className={clsx('relative overflow-hidden', className)}
    >
      {status === 'failed' || !src ? (
        <PortraitUnavailable alt={alt} />
      ) : (
        <>
          {status === 'loading' && (
            <PortraitSkeleton className="absolute inset-0" />
          )}
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            quality={85}
            loading={loading}
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('failed')}
            className="object-cover object-top"
          />
        </>
      )}
    </div>
  );
}
