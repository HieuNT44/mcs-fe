import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="AuthLayout flex min-h-screen flex-col items-center justify-center bg-[var(--color-stone-01)] px-4 py-12">
      <div className="flex w-full max-w-[440px] flex-col items-center gap-8">
        <Link href="/" aria-label="MCS" className="inline-flex">
          <Image
            src="/logo_header.svg"
            alt="MCS"
            width={102}
            height={38}
            priority
          />
        </Link>
        <div className="w-full">{children}</div>
      </div>
    </div>
  );
}
