"use client";
import React, { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, FormProvider, FieldErrors } from "react-hook-form";
import { Toaster } from "react-hot-toast";
import { Turnstile } from "@/app/Turnstile";
import { urlShortenerFormSchema } from "@/lib/schema";
import { Check, Copy, Loader } from "lucide-react";
import GroupCombobox from "@/components/GroupCombobox";

type FormSchema = z.infer<typeof urlShortenerFormSchema>;

export default function ShortenUrlForm() {
  const methods = useForm<FormSchema>({
    resolver: zodResolver(urlShortenerFormSchema),
    defaultValues: { url: "", turnstile: "", groupId: "" },
  });
  const { handleSubmit, register, setValue } = methods;

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ long: string; short: string } | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  // O token do captcha é de uso único: remonta o widget a cada novo link.
  const [round, setRound] = useState(0);
  const copyRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setIsLoggedIn(Boolean(localStorage.getItem("token")));
  }, []);

  useEffect(() => {
    if (result) copyRef.current?.focus({ preventScroll: true });
  }, [result]);

  const onSubmit = async (data: FormSchema) => {
    setError("");
    const last = JSON.parse(localStorage.getItem("lastUrlShortened") || "null");
    const now = Date.now();

    if (last && data.url === last.url && now - last.time < 5 * 60 * 1000) {
      setError("please wait 5 minutes to shorten this url again");
      return;
    }
    if (data.url.includes("quickurl.com.br")) {
      setError("quickurl.com.br links can't be shortened again");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/short", {
        method: "POST",
        body: JSON.stringify(data),
        headers: {
          "Content-type": "application/json",
          Authorization: localStorage.getItem("token") || "",
        },
      });
      const json = await res.json();

      if (!res.ok) {
        setError(
          res.status === 429
            ? json.error || "monthly link creation limit reached"
            : "something went wrong, please try again",
        );
        return;
      }

      localStorage.setItem("lastUrlShortened", JSON.stringify({ url: data.url, time: now }));
      setResult({ long: data.url, short: json.shortenedUrl });
      methods.reset();
    } catch {
      setError("couldn't reach quickurl, check your connection");
    } finally {
      setSending(false);
    }
  };

  const onError = (errors: FieldErrors<FormSchema>) => {
    if (errors.url) setError("that doesn't look like a valid url");
    else if (errors.turnstile) setError("one moment, we're still checking that you're human");
  };

  const copyLink = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.short);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("couldn't copy, select the link and copy it manually");
    }
  };

  const startOver = () => {
    setResult(null);
    setCopied(false);
    setError("");
    setValue("turnstile", "");
    setRound((r) => r + 1);
  };

  const shortLabel = result?.short.replace(/^https?:\/\//, "");

  return (
    <FormProvider {...methods}>
      <form
        onSubmit={handleSubmit(onSubmit, onError)}
        noValidate
        className="flex w-full flex-col items-center gap-5"
      >
        <div id="shorten-pill" className="pill" data-done={Boolean(result)}>
          {result ? (
            <div className="relative h-full min-w-0 flex-1">
              <span aria-hidden="true" className="pill-long">
                {result.long}
              </span>
              <a href={result.short} target="_blank" rel="noopener noreferrer" className="pill-short">
                <span className="truncate">{shortLabel}</span>
              </a>
            </div>
          ) : (
            <input
              type="url"
              inputMode="url"
              autoComplete="off"
              aria-label="URL to shorten"
              aria-invalid={Boolean(error)}
              placeholder="paste your link"
              className="h-full min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-zinc-400 sm:text-2xl"
              {...register("url")}
            />
          )}
          {result ? (
            <button key="copy" ref={copyRef} type="button" onClick={copyLink} aria-label="copy short link" className="pill-action">
              {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
              <span className="hidden sm:inline">{copied ? "copied" : "copy"}</span>
            </button>
          ) : (
            <button key="shorten" id="shorten-action" type="submit" disabled={sending} aria-label="shorten" className="pill-action">
              {sending ? <Loader className="h-5 w-5 animate-spin" /> : "shorten"}
            </button>
          )}
        </div>

        <p aria-live="polite" className="sr-only">
          {result ? `your short link is ${shortLabel}` : ""}
        </p>

        {error ? (
          <p role="alert" className="text-center text-[#ff8a75]">
            {error}
          </p>
        ) : result ? (
          <button type="button" onClick={startOver} className="cursor-pointer text-zinc-400 underline-offset-4 hover:text-zinc-50 hover:underline">
            shorten another link
          </button>
        ) : (
          <p className="text-zinc-400">free, no account needed</p>
        )}

        <input type="hidden" {...register("turnstile")} />
        {!result && (
          <>
            {isLoggedIn && (
              <div className="w-full max-w-xs">
                <GroupCombobox
                  variant="default"
                  onSelectValue={(value) => setValue("groupId", typeof value === "string" ? value : value?.id)}
                />
              </div>
            )}
            <Turnstile key={round} />
          </>
        )}
        <Toaster />
      </form>
    </FormProvider>
  );
}
