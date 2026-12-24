"use client";
import { toastStyles } from "@/lib/toastStyles";
import { ArrowLeft, IdCardLanyard, Loader } from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";

import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import toast, { Toaster } from "react-hot-toast";
import FooterInfo from "@/components/FooterInfo";
import Header from "@/app/header";
import TwoFALoginModal from "@/components/TwoFALoginModal";

const formSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

type FormSchema = z.infer<typeof formSchema>;

export default function Page() {
  const {
    formState,
    handleSubmit,
    register,
    formState: { errors },
  } = useForm<FormSchema>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const [isLoggingIn, setIsLoggingIn] = React.useState(false);

  const onError = (errors: any) => {
    if (errors.email) {
      toast.error("Please enter a valid email", {
        duration: 3000,
        position: "bottom-center",
        style: toastStyles.error,
      });
    } else if (errors.password) {
      toast.error(errors.password.message || "Password is required", {
        duration: 3000,
        position: "bottom-center",
        style: toastStyles.error,
      });
    }
  };

  const [challenge, setChallenge] = useState("");
  const [isTwoFaModalOpen, setIsTwoFaModalOpen] = useState(false);

  const onSubmit = async (data: FormSchema) => {
    try {
      setIsLoggingIn(true);

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error);
      }
      if (result.twoFA) {
        setChallenge(result.challenge);
        setIsTwoFaModalOpen(true);
        return;
      } else {
        const { token, userPlan } = result;
        if (!token || !userPlan) {
          throw new Error("Invalid response from server");
        }

        localStorage.setItem("token", token);
        localStorage.setItem("userPlan", userPlan);

        toast.success("Login successful, redirecting...", {
          duration: 5000,
          position: "bottom-center",
          style: toastStyles.success,
        });

        setTimeout(() => {
          window.location.href = "/dashboard";
        }, 2000);
      }
    } catch (error: any) {
      setIsLoggingIn(false);
      console.error("Login error:", error);
      toast.error(error.message, {
        duration: 5000,
        position: "bottom-center",
        style: toastStyles.error,
      });
    }
  };

  return (
    <>
      <div className="page-shell">
        <Header />
        <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
          <TwoFALoginModal challenge={challenge} open={isTwoFaModalOpen} />
          <div className="flex flex-col gap-2 items-center">
            <h1
              className="text-4xl font-bold"
            >
              login
            </h1>
            <p
              className="text-zinc-400 text-md mx-2 text-wrap"
            >
              keep and manage your links with ease
            </p>
            <form
              onSubmit={handleSubmit(onSubmit, onError)}
              className="flex flex-col gap-3 w-full max-w-xs mt-6"
            >
              <Input
                type="email"
                placeholder="Email"
                aria-label="Email"
                {...register("email")}
              />
              <Input
                type="password"
                placeholder="Password"
                aria-label="Password"
                {...register("password")}
              />
              <Button
                className="mt-5 cursor-pointer"
                type="submit"
                disabled={isLoggingIn}
              >
                {isLoggingIn ? <Loader className="animate-spin" /> : "login"}
              </Button>
              <Link
                href="/forgot-password"
                className="text-sm text-zinc-400 text-center mt-3 hover:text-zinc-300"
              >
                forgot password?
              </Link>
            </form>
          </div>
          <div
            className="flex w-full justify-center"
          >
            <Link
              href="/register"
              className="flex flex-row m-auto gap-2 items-center"
            >
              <IdCardLanyard className="w-4 h-4" />
              <p>register</p>
            </Link>
          </div>
          <Toaster />
        </main>
        <footer className="row-start-3 flex flex-col gap-[24px] flex-wrap items-center justify-center">
          <Link href="/" className="flex flex-row gap-2 items-center">
            <ArrowLeft className="w-4 h-4" />
            <p>back to home</p>
          </Link>
          <FooterInfo />
        </footer>
      </div>
    </>
  );
}
