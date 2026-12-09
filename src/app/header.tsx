"use client";
import { Logo } from "@/components/Logo";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Menu } from "lucide-react";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export default function Header() {
  const [hasToken, setHasToken] = useState(false);
  const [permissions, setPermissions] = useState<string[]>([]);
  const pathname = usePathname();

  useEffect(() => {
    const checkToken = async () => {
      const token = localStorage.getItem("token");
      if (token) {
        await validateToken(token);
      } else {
        setHasToken(false);
      }
    };
    checkToken();
  }, []);

  async function validateToken(token: string) {
    const response = await fetch(`/api/auth/validate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token,
        userPlan: localStorage.getItem("userPlan") || "",
      },
    });
    if (response.ok) {
      setHasToken(true);
      const data = await response.json();
      setPermissions(data.permissions);
    } else {
      if (window.location.pathname !== "/login") {
        setTimeout(() => (window.location.href = "/login"), 2000);
      }
      setHasToken(false);
      setPermissions([]);
      localStorage.removeItem("token");
    }
  }

  const canAnalyse = permissions.includes("data-analysis");
  const navLink = (href: string, label: string) => (
    <Link
      key={href}
      href={href}
      aria-current={pathname === href ? "page" : undefined}
      className="text-zinc-400 transition-colors hover:text-zinc-50 aria-[current=page]:text-zinc-50"
    >
      {label}
    </Link>
  );
  const links = [
    navLink("/", "home"),
    ...(hasToken
      ? [navLink("/dashboard", "dashboard"), ...(canAnalyse ? [navLink("/data-analysis", "analysis")] : []), navLink("/logout", "log out")]
      : [navLink("/pricing", "pricing"), navLink("/documentation", "api")]),
  ];
  const cta = "rounded-full bg-lime-500 px-5 py-2 font-semibold text-zinc-950 transition-colors hover:bg-lime-400";
  const primary = !hasToken ? (
    <Link href="/login" className={cta}>log in</Link>
  ) : !canAnalyse ? (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link href="/pricing" className={cta}>go premium</Link>
      </TooltipTrigger>
      <TooltipContent side="bottom">analytics is a premium feature</TooltipContent>
    </Tooltip>
  ) : null;

  const brand = (
    <Link href="/" className="flex items-center gap-2">
      <Logo type="dark" bg={false} size={32} />
      <span className="text-xl font-bold tracking-tight">quickurl</span>
    </Link>
  );

  return (
    <header className="flex w-full max-w-6xl items-center justify-between gap-4 py-6">
      {brand}
      <nav aria-label="main" className="hidden items-center gap-8 md:flex">
        {links}
        {primary}
      </nav>
      <Sheet>
        <SheetTrigger asChild>
          <button type="button" aria-label="open menu" className="cursor-pointer rounded-full bg-zinc-800 p-2.5 md:hidden">
            <Menu className="h-5 w-5" />
          </button>
        </SheetTrigger>
        <SheetContent className="border-none bg-zinc-900 px-8 pt-16">
          <SheetTitle>{brand}</SheetTitle>
          <nav aria-label="menu" className="flex flex-col items-start gap-6 text-2xl">
            {links}
            {primary}
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
