import type { ImgHTMLAttributes } from "react";

export interface AvatarProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src: string | null | undefined;
  alt: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClasses = {
  sm: "w-8 h-8",
  md: "w-12 h-12",
  lg: "w-20 h-20",
};

export function Avatar({ src, alt, size = "md", className = "", ...props }: AvatarProps) {
  const sizeClass = sizeClasses[size];
  if (!src) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-white/10 flex items-center justify-center text-white text-sm ${className}`}
        {...(props as Record<string, unknown>)}
      >
        {alt.slice(0, 1).toUpperCase()}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className={`${sizeClass} rounded-full object-cover ${className}`}
      {...props}
    />
  );
}
