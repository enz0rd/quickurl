"use client";
import { useState } from "react";
import { Loader, X } from "lucide-react";
import toast from "react-hot-toast";
import { toastStyles } from "@/lib/toastStyles";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function DisableTwoFAModal({ onDisabled }: { onDisabled: () => void }) {
    const [isOpen, setIsOpen] = useState(false);
    const [password, setPassword] = useState("");
    const [code, setCode] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const fail = (message: string) =>
        toast.error(message, { duration: 3000, position: "bottom-center", style: toastStyles.error });

    const onSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setIsLoading(true);
        try {
            const res = await fetch("/api/auth/2fa/deactivate", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: localStorage.getItem("token") || "",
                },
                body: JSON.stringify({ password, code }),
            });
            if (res.status === 401) {
                window.location.href = "/login";
                return;
            }
            if (!res.ok) {
                const data = await res.json();
                fail(data.error || "Failed to disable 2FA. Please try again later.");
                return;
            }
            setIsOpen(false);
            onDisabled();
        } catch {
            fail("Failed to disable 2FA. Please try again later.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AlertDialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); setPassword(""); setCode(""); }}>
            <AlertDialogTrigger asChild>
                <Button variant="destructive" className="hover:bg-red-500/60 cursor-pointer w-24">deactivate</Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-zinc-900 border-zinc-500 w-[300px] flex flex-col gap-4 justify-center">
                <AlertDialogHeader className="flex flex-row justify-between items-start">
                    <div className="flex flex-col gap-2">
                        <AlertDialogTitle>Disable 2FA</AlertDialogTitle>
                        <p className="text-zinc-400 text-sm">Confirm your password and a code from your authenticator app.</p>
                    </div>
                    <X onClick={() => setIsOpen(false)} className="h-10 w-10 text-zinc-400 cursor-pointer" />
                </AlertDialogHeader>
                <form onSubmit={onSubmit} className="flex flex-col gap-2">
                    <Input type="password" placeholder="Password" aria-label="Password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
                    <Input type="text" inputMode="numeric" placeholder="Enter OTP code" aria-label="OTP code" value={code} onChange={(e) => setCode(e.target.value)} />
                    <Button type="submit" variant="destructive" className="w-full cursor-pointer mt-2" disabled={isLoading || !password || !code}>
                        {isLoading ? <Loader className="h-5 w-5 animate-spin" /> : "Disable"}
                    </Button>
                </form>
            </AlertDialogContent>
        </AlertDialog>
    );
}
