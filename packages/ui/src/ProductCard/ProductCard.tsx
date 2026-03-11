import type { HTMLAttributes } from "react";

export interface ProductCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  name: string;
  brandHandle?: string;
  priceUsd: number;
  imageUrl: string;
  accentColor?: string;
  className?: string;
}

export function ProductCard({
  name,
  brandHandle,
  priceUsd,
  imageUrl,
  accentColor,
  className = "",
  ...props
}: ProductCardProps) {
  return (
    <div
      className={`rounded-[16px] overflow-hidden bg-[#141414] border border-white/[0.08] ${className}`}
      {...props}
    >
      <div className="relative aspect-[4/5]">
        <img
          src={imageUrl}
          alt={name}
          className="absolute inset-0 w-full h-full object-cover"
        />
        {accentColor && (
          <div
            className="absolute bottom-0 left-0 right-0 h-1"
            style={{ backgroundColor: accentColor }}
          />
        )}
      </div>
      <div className="p-4">
        {brandHandle && (
          <p className="text-[#999] text-xs mb-0.5">@{brandHandle}</p>
        )}
        <h3 className="text-white font-bold text-lg mb-1 line-clamp-2">{name}</h3>
        <p
          className="text-[#FFD700] font-bold text-xl"
          style={accentColor ? { color: accentColor } : undefined}
        >
          ${priceUsd.toLocaleString()}
        </p>
      </div>
    </div>
  );
}
