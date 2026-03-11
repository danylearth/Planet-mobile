import type { HTMLAttributes } from "react";
import { Card } from "../Card";
import { CountdownTimer } from "../CountdownTimer";
import { Button } from "../Button";

export interface MissionCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  title: string;
  description?: string;
  countdown?: string;
  countdownVariant?: "default" | "urgent";
  dollarTarget: number;
  phase: number;
  maxPhase?: number;
  onYes?: () => void;
  onNo?: () => void;
  imageUrl?: string;
  className?: string;
}

export function MissionCard({
  title,
  description,
  countdown,
  countdownVariant = "urgent",
  dollarTarget,
  phase,
  maxPhase = 4,
  onYes,
  onNo,
  imageUrl,
  className = "",
  ...props
}: MissionCardProps) {
  return (
    <Card className={`overflow-hidden ${className}`} {...props}>
      {imageUrl && (
        <div className="relative h-40">
          <img
            src={imageUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>
      )}
      <div className="p-5">
        <h3 className="text-white font-bold text-xl mb-1">{title}</h3>
        {description && (
          <p className="text-[#999] text-sm mb-3 line-clamp-2">{description}</p>
        )}
        {countdown && (
          <CountdownTimer value={countdown} variant={countdownVariant} className="mb-3" />
        )}
        <p className="text-[#FFD700] font-bold text-2xl mb-4">
          ${dollarTarget.toLocaleString()}
        </p>
        <div className="flex gap-2 mb-4">
          {onYes && (
            <Button variant="accent" size="sm" onClick={onYes}>
              Yes
            </Button>
          )}
          {onNo && (
            <Button variant="secondary" size="sm" onClick={onNo}>
              No
            </Button>
          )}
        </div>
        <div className="flex gap-1">
          {Array.from({ length: maxPhase }, (_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full ${
                i + 1 <= phase ? "bg-[#FFD700]" : "bg-white/20"
              }`}
            />
          ))}
        </div>
      </div>
    </Card>
  );
}
