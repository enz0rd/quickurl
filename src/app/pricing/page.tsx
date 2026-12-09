"use client";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import React from "react";
import Header from "@/app/header";
import FooterInfo from "@/components/FooterInfo";
import { PlanCard } from "@/components/pricing/PlanCard";

export default function Page() {
  return (
    <>
      <div className="page-shell">
        <Header />
        <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
          <div className="flex flex-col gap-2 items-center w-full">
            <h1
              className="text-4xl font-bold"
            >
              pricing
            </h1>
            <p
             className="text-zinc-400 text-md mx-2 text-wrap">
              keep and manage your links with ease
            </p>
          </div>
          <PlanCard />
          <footer className="row-start-3 flex flex-col gap-[24px] m-auto flex-wrap items-center justify-center">
            <div
              className="flex w-full justify-center"
            >
              <Link href="/" className="flex flex-row gap-2 items-center">
                <ArrowLeft className="w-4 h-4" />
                <p>back to home</p>
              </Link>
            </div>
            <FooterInfo />
          </footer>
        </main>
      </div>
    </>
  );
}
