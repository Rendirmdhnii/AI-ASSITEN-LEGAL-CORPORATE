"use client";

import React, { useState } from "react";
import type { LawyerAvailabilityStatus } from "@/lib/partner-lawyers";

interface PartnerAvatarProps {
  src?: string;
  alt: string;
  initials: string;
  variant?: "person" | "firm";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  status?: LawyerAvailabilityStatus;
  showStatusDot?: boolean;
  avatarBg?: string;
  avatarText?: string;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PartnerAvatarProps["size"]>, string> = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-16 w-16 text-lg",
};

const DOT_SIZES: Record<NonNullable<PartnerAvatarProps["size"]>, string> = {
  xs: "h-2 w-2 border",
  sm: "h-2.5 w-2.5 border-[1.5px]",
  md: "h-3 w-3 border-2",
  lg: "h-3.5 w-3.5 border-2",
  xl: "h-4 w-4 border-2",
};

export function PartnerAvatar({
  src,
  alt,
  initials,
  variant = "person",
  size = "md",
  status,
  showStatusDot = false,
  avatarBg = "bg-[#0B2545]",
  avatarText = "text-white",
  className = "",
}: PartnerAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const shapeClass = variant === "firm" ? "rounded-xl" : "rounded-full";
  const ringClass =
    variant === "firm"
      ? "border border-[#DCE4EF] bg-[#0B2545]"
      : "border border-[#CBD5E1] bg-[#E2E8F0]";

  const statusColor =
    status === "online"
      ? "bg-[#10B981]"
      : status === "sibuk"
        ? "bg-[#F59E0B]"
        : "bg-[#94A3B8]";

  const showImg = Boolean(src && !imgError);

  return (
    <div
      className={`relative inline-flex shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      <div
        className={`flex h-full w-full items-center justify-center overflow-hidden ${shapeClass} ${
          showImg ? ringClass : `${avatarBg} ${avatarText}`
        }`}
      >
        {showImg ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setImgError(true)}
            className={
              variant === "firm"
                ? "h-full w-full object-cover"
                : "h-full w-full object-cover object-top"
            }
          />
        ) : (
          <span className="font-bold tracking-wide">{initials}</span>
        )}
      </div>

      {showStatusDot && status && (
        <span
          title={
            status === "online"
              ? "Tersedia Sekarang"
              : status === "sibuk"
                ? "Sedang Menangani Sesi"
                : "Tersedia Sesuai Jadwal"
          }
          className={`absolute -bottom-0.5 -right-0.5 block rounded-full border-white ${DOT_SIZES[size]} ${statusColor}`}
        />
      )}
    </div>
  );
}
