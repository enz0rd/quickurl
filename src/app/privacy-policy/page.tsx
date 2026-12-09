"use client";
import FooterInfo from "@/components/FooterInfo";
import Header from "@/app/header";
import { useEffect, useState } from "react";

export default function Page() {
    const [htmlContent, setHtmlContent] = useState("");

    useEffect(() => {
        fetch('/privacyPolicy.html')
            .then((response) => response.text())
            .then((html) => {
                const match = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
                setHtmlContent(match ? match[1] : html);
            });
    }, []);

  return (
    <div className="page-shell">
      <Header />
      <main
        className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start w-full mx-auto"
      >
        <div className="flex flex-col gap-4 items-center w-full min-w-0">
          <h1
            className="text-2xl font-bold"
          >
            Privacy Policy
          </h1>
          <div
            className="legal"
            dangerouslySetInnerHTML={{ __html: htmlContent}}
          />
        </div>
      </main>
      <FooterInfo />
    </div>
  );
}
