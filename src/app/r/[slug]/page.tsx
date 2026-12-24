"use client";
import { toastStyles } from "@/lib/toastStyles";
import { Logo } from "@/components/Logo";
import { Loader, Lock } from "lucide-react";
import React, { useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { isHttpUrl } from "@/lib/schema";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const formSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

type FormValues = z.infer<typeof formSchema>;

// Última barreira no cliente: nunca navegar para javascript:, data: etc.
function redirectTo(url: string) {
  if (isHttpUrl(url)) window.location.href = url;
}

export default function Page() {
  const [isCheckingUrl, setCheckingUrl] = useState(false);
  const [hasPassword, setHasPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      password: "",
    },
  });

  useEffect(() => {
    const fetchData = async () => {
      setCheckingUrl(true);

      const slug = window.location.pathname.split("/")[2];
      const req = await fetch(
        `/api/redirect?slug=${encodeURIComponent(slug)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (!req.ok) {
        if (req.status == 404) {
          toast.error("Shortened link not found", {
            duration: 10000,
            position: "bottom-center",
            style: toastStyles.error,
          });
          return;
        }
        if (req.status == 400) {
          toast.error("Missing slug", {
            duration: 10000,
            position: "bottom-center",
            style: toastStyles.error,
          });
        }
        if (req.status == 403) {
          setIsLoading(false);
          const body = await req.json();
          toast.error(body.error, {
            duration: 10000,
            position: "bottom-center",
            style: toastStyles.error,
          });
          setTimeout(() => {
            window.location.href = "/";
          }, 3000);
          return;
        }

        toast.error(req.status == 429 ? "Too many requests, please wait a moment" : "Something went wrong, please try again later", {
          duration: 10000,
          position: "bottom-center",
          style: toastStyles.error,
        });
      } else {
        const response = await req.json();
        if (response.hasPassword) {
          setHasPassword(true);
          setCheckingUrl(false);
          // window.location.href = `/p/${slug}`;
          return;
        }

        redirectTo(response.urlToRedirect);
      }
    };
    if (!isCheckingUrl) {
      fetchData();
    }
  }, []);

  const [isLoading, setIsLoading] = useState(false);

  const handleSubmitPassword = async (data: FormValues) => {
    setIsLoading(true);
    setCheckingUrl(true);

    const slug = window.location.pathname.split("/")[2];
    const req = await fetch(
      `/api/redirect/auth?slug=${encodeURIComponent(slug)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password: data.password }),
      },
    );

    if (!req.ok) {
      if (req.status == 401) {
        setIsLoading(false);
        toast.error("Invalid password", {
          duration: 10000,
          position: "bottom-center",
          style: toastStyles.error,
        });
        return;
      }
      if (req.status == 404) {
        setIsLoading(false);
        toast.error("Shortened link not found", {
          duration: 10000,
          position: "bottom-center",
          style: toastStyles.error,
        });
        return;
      }
      if (req.status == 400) {
        setIsLoading(false);
        toast.error("Missing slug", {
          duration: 10000,
          position: "bottom-center",
          style: toastStyles.error,
        });
      }
      if (req.status == 403) {
        setIsLoading(false);
        const body = await req.json();
        toast.error(body.error, {
          duration: 10000,
          position: "bottom-center",
          style: toastStyles.error,
        });
        setTimeout(() => {
          window.location.href = "/";
        }, 3000);
        return;
      }

      setIsLoading(false);
      toast.error(req.status == 429 ? "Too many attempts, please try again later" : "Something went wrong, please try again later", {
        duration: 10000,
        position: "bottom-center",
        style: toastStyles.error,
      });
    } else {
      const response = await req.json();

      redirectTo(response.urlToRedirect);
    }
  };

  return (
    <>
      <div className="page-shell">
        <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
          <div className="flex flex-col gap-2 items-center">
            <a
              href={"/"}
              className="flex flex-row gap-3 items-center "
            >
              <Logo size={24} />
              <h1 className="text-md font-bold my-auto">quickurl</h1>
            </a>
            <div
              className="flex flex-row gap-3 items-center "
            >
              <Loader className="h-10 w-10 animate-spin my-auto" />
              <h1 className="text-4xl font-bold my-auto">redirecting</h1>
            </div>
            <p
              className="text-zinc-400 text-md mx-2 text-wrap"
            >
              please wait till we redirect you
            </p>
            <AlertDialog open={hasPassword}>
              <AlertDialogContent className="max-w-[300px] bg-zinc-900 rounded-xl border-none p-0">
                <div className="panel">
                  <div className="p-6">
                    <AlertDialogTitle>This link is protected</AlertDialogTitle>
                    <AlertDialogDescription className="text-zinc-400">
                      Please enter the password to continue
                    </AlertDialogDescription>
                    <form
                      onSubmit={handleSubmit(handleSubmitPassword)}
                      className="flex flex-col gap-1"
                    >
                      <div className=" flex flex-row gap-1 items-center">
                        <Lock className="h-4 w-4 text-zinc-400 pb-1" />
                        <label
                          htmlFor="password"
                          className=" text-zinc-400 text-sm mb-2"
                        >
                          Password
                        </label>
                      </div>
                      <Input
                        type="password"
                        placeholder="Enter password"
                        {...register("password")}
                        className="min-w-0"
                      />
                      <Button
                        disabled={isLoading}
                        type="submit"
                        className="bg-lime-500 text-zinc-900 hover:bg-lime-500/60 cursor-pointer mt-2"
                      >
                        {isLoading ? (
                          <Loader className="h-5 w-5 animate-spin" />
                        ) : (
                          "Submit"
                        )}
                      </Button>
                    </form>
                  </div>
                </div>
              </AlertDialogContent>
            </AlertDialog>
            <Toaster />
          </div>
        </main>
      </div>
    </>
  );
}
