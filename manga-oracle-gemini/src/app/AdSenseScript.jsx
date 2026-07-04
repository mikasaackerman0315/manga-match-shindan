"use client";

import { usePathname } from "next/navigation";

export default function AdSenseScript({ clientId }) {
  const pathname = usePathname();

  if (pathname?.startsWith("/adult")) {
    return null;
  }

  return <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${clientId}`} crossOrigin="anonymous" />;
}
