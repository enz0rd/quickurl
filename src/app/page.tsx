"use client";
import ShortenUrlForm from "@/app/shortenUrlForm";
import Link from "next/link";
import Header from "@/app/header";
import FooterInfo from "@/components/FooterInfo";
import UpdatesAndNews from "@/components/UpdatesAndNews";

const link = "text-zinc-400 transition-colors hover:text-zinc-50";

export default function Home() {
  return (
    <div className="page-shell">
      <Header />
      <main className="gap-10 sm:gap-14">
        <h1 id="home-title" className="home-title">make it short.</h1>
        <ShortenUrlForm />
      </main>
      <footer>
        <nav aria-label="more" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
          <Link className={link} href="/pricing">pricing</Link>
          <Link className={link} href="/documentation">public api</Link>
          <UpdatesAndNews />
          <a className={link} href="https://github.com/enz0rd/quickurl" target="_blank" rel="noopener noreferrer">repo</a>
          <a className={link} href="https://github.com/enz0rd" target="_blank" rel="noopener noreferrer">creator github</a>
          <Link className={link} href="/privacy-policy">privacy policy</Link>
        </nav>
        <FooterInfo />
      </footer>
    </div>
  );
}
