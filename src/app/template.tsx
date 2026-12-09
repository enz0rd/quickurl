"use client";
import React from "react";
import { usePathname } from "next/navigation";

// Transição entre páginas: a chave por rota faz a animação repetir a cada navegação.
export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <React.Fragment key={pathname}>
      <div aria-hidden="true" className="route-sweep" />
      <div className="route">{children}</div>
    </React.Fragment>
  );
}
