'use client';

import { useEffect, useRef } from 'react';
import { useFormContext } from 'react-hook-form';

export function resetTurnstile() {
  (window as any).turnstile?.reset();
}

export function Turnstile() {
  const { setValue } = useFormContext();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = window as any;
    // Define no escopo global para o Turnstile encontrar
    w.turnstileCallback = function (token: string) {
      setValue('turnstile', token);
    };

    if (!document.getElementById("cf-turnstile-script")) {
      const script = document.createElement("script");
      script.id = "cf-turnstile-script";
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
      script.async = true;
      document.body.appendChild(script);
    } else if (w.turnstile && ref.current && !ref.current.hasChildNodes()) {
      // O script já estava carregado: o widget novo precisa ser renderizado à mão.
      w.turnstile.render(ref.current);
    }
  }, [setValue]);

  return (
    <div
      ref={ref}
      className="cf-turnstile"
      data-sitekey={process.env.NEXT_PUBLIC_CF_SITEKEY}
      data-callback="turnstileCallback"
      data-theme="dark"
      data-appearance="interaction-only"
    />
  );
}
