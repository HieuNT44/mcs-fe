"use client";

import Image from "next/image";

import styles from "./role-avatar-display.module.scss";

type RoleAvatarDisplayProps = {
  src: string;
  alt: string;
  /** Circle diameter in px (header default 32; panel uses larger). */
  displaySizePx?: number;
};

/** Outer height/width of the ring (content-box): image + 8px padding + 4px border. */
export function roleAvatarRingOuterPx(displaySizePx: number): number {
  return displaySizePx + 12;
}

/**
 * Role avatar: circle, 4px padding, 2px gray ring (DESIGN.md Border).
 * Larger intrinsic bitmap + next/image for crisp HiDPI scaling.
 */
export function RoleAvatarDisplay({ src, alt, displaySizePx = 32 }: RoleAvatarDisplayProps) {
  const intrinsicPx = Math.min(384, Math.round(displaySizePx * 4));

  return (
    <span className={styles["role-avatar-display"]}>
      <span className={styles["role-avatar-display__ring"]}>
        <Image
          src={src}
          alt={alt}
          width={intrinsicPx}
          height={intrinsicPx}
          quality={92}
          sizes={`${displaySizePx}px`}
          draggable={false}
          className={styles["role-avatar-display__img"]}
          style={{
            width: displaySizePx,
            height: displaySizePx,
            objectFit: "cover",
            objectPosition: "center 22%",
          }}
        />
      </span>
    </span>
  );
}
