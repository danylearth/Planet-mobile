import type { ImgHTMLAttributes } from "react";

export interface HeroImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  className?: string;
}

export function HeroImage({ src, alt, className = "", ...props }: HeroImageProps) {
  return (
    <img
      src={src}
      alt={alt}
      className={`absolute inset-0 w-full h-full object-cover ${className}`}
      {...props}
    />
  );
}
