'use client';
import { toastStyles } from "@/lib/toastStyles";
import Header from "@/app/header";
import CancelSubscriptionButton from "@/components/dashboard/manage-subscription/CancelSubscriptionButton";
import FooterInfo from "@/components/FooterInfo";
import { Loader } from "lucide-react";
import { useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";

type SubscriptionData = {
    amount: number,
    cardLast4: string,
    lastPaymentDate: string,
    nextPaymentDate: string, 
    productName: string,
    status: string,
    subscriptionId: string
}

export default function Page() {
    const [isFetchingData, setIsFetchingData] = useState(true);
    const [hasError, setHasError] = useState(false);
    const [subscriptionData, setSubscriptionData] = useState<SubscriptionData>({
        amount: 0,
        cardLast4: "",
        lastPaymentDate: "",
        nextPaymentDate: "",
        productName: "",
        status: "",
        subscriptionId: ""
    });

    useEffect(() => {
        const fetchData = async () => {
            const token = localStorage.getItem("token");
            const userPlan = localStorage.getItem("userPlan");
            if (!token || !userPlan) {
                toast.error("You need to be logged in to access this page.", {
                    duration: 10000,
                    position: "bottom-center",
                    style: toastStyles.error,
                });
                setTimeout(() => window.location.href = "/login", 2000);
            }

            const res = await fetch("/api/subscription/fetch-subscription-data", {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": token || "",
                    "userPlan": userPlan || ""
                }
            });

            if (!res.ok) {
                setHasError(true);
                toast.error("Failed to fetch subscription data. Please try again later.", {
                    duration: 10000,
                    position: "bottom-center",
                    style: toastStyles.error,
                });
                return;
            }

            const data = await res.json();
            setSubscriptionData(data);
            setIsFetchingData(false);
        }
        fetchData().catch(() => setHasError(true));
    }, [])

    return (
        <div className="page-shell">
            <Header />
            <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
                <div className="flex flex-col gap-2 items-center m-auto">
                    <h1
                    className="text-4xl font-bold">subscription</h1>
                    <p
                    className="text-zinc-400 text-md mx-2 text-wrap">
                        manage your subscription
                    </p>
                    {hasError ? (
                        <div role="alert" className="flex flex-col items-center gap-3 mt-4 text-center">
                            <span className="text-zinc-300">We couldn&apos;t load your subscription.</span>
                            <button
                                type="button"
                                onClick={() => window.location.reload()}
                                className="cursor-pointer rounded-full bg-lime-500 text-zinc-950 px-5 py-2 text-sm font-semibold">
                                try again
                            </button>
                        </div>
                    ) : isFetchingData ? (
                        <div
                        className="flex flex-col items-center">
                            <span className="text-zinc-400 text-md">Loading subscription data...</span>
                            <Loader className="animate-spin h-8 w-8 mt-4"/>
                        </div>
                    ) : (
                        <>
                            <div
                            className="flex flex-col gap-2 group items-center text-center">
                                <div className="flex flex-row gap-2">
                                    <span className="text-sm font-semibold">plan:</span>
                                    <span className="text-sm">{subscriptionData.productName}</span>
                                </div>
                                <div className="flex flex-row gap-2">
                                    <span className="text-sm font-semibold">price:</span>
                                    <span className="text-sm">${subscriptionData.amount.toFixed(2)}</span>
                                </div>
                                <div className="flex flex-row gap-2">
                                    <span className="text-sm font-semibold">last payment:</span>
                                    <span className="text-sm">{subscriptionData.lastPaymentDate == "never" ? "never" : new Date(subscriptionData.lastPaymentDate).toLocaleDateString()}</span>
                                </div>
                                <div className="flex flex-row gap-2">
                                    <span className="text-sm font-semibold">next payment date:</span>
                                    <span className="text-sm">{subscriptionData.nextPaymentDate == "never" ? "never" : new Date(subscriptionData.nextPaymentDate).toLocaleDateString()}</span>
                                </div>
                                <div className="flex flex-row gap-2">
                                    <span className="text-sm font-semibold">card used:</span>
                                    <span className="text-sm">{subscriptionData.cardLast4 == "" ? "none" : (<>**** **** **** {subscriptionData.cardLast4}</>)}</span>
                                </div>
                                <div className="flex flex-row gap-2">
                                    <span className="text-sm font-semibold">status:</span>
                                    <span className="text-sm">{subscriptionData.status}</span>
                                </div>
                            </div>
                            {subscriptionData.productName !== "free plan" && subscriptionData.status !== "canceled" && (
                                <CancelSubscriptionButton subscriptionId={subscriptionData.subscriptionId} />
                            )}
                        </>
                    )}
                </div>
                <Toaster />
            </main>
            <FooterInfo />
        </div>
    );
};