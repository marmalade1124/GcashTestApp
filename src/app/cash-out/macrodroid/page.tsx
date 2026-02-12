"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function MacroDroidCashOut() {
    const router = useRouter();
    const [dots, setDots] = useState(".");
    const [elapsed, setElapsed] = useState(0);

    // Animated dots
    useEffect(() => {
        const interval = setInterval(() => {
            setDots((prev) => (prev.length >= 3 ? "." : prev + "."));
        }, 500);
        return () => clearInterval(interval);
    }, []);

    // Poll the payment status endpoint every 2 seconds
    useEffect(() => {
        const checkStatus = async () => {
            try {
                const res = await fetch("/api/payment-status");
                const data = await res.json();

                if (data && data.status === "received" && data.amount) {
                    // Pass amount and sender to success page
                    const sender = data.sender ? encodeURIComponent(data.sender) : "";
                    router.push(`/cash-out/success?amount=${data.amount}&sender=${sender}`);
                }
            } catch (err) {
                console.error("Polling error", err);
            }
        };

        // Check immediately
        checkStatus();

        // Then poll every 2 seconds
        const interval = setInterval(() => {
            setElapsed(prev => prev + 1);
            checkStatus();
        }, 2000);

        return () => clearInterval(interval);
    }, [router]);

    return (
        <div className="flex flex-col h-full animate-fadeIn bg-gray-50">
            <header className="bg-gradient-to-r from-green-600 to-green-700 text-white p-6 shadow-md">
                <h1 className="text-xl font-bold">GCash Cash Out</h1>
                <p className="text-xs opacity-80 mt-1">Scan QR to send payment</p>
            </header>

            <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-6">

                {/* QR Code Container */}
                <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100 flex flex-col items-center space-y-4 w-full max-w-sm">
                    <div className="w-64 h-64 bg-gray-200 rounded-lg flex items-center justify-center relative overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src="/mystaticQR.png"
                            alt="GCash QR Code"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                                (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                            }}
                        />
                        <div className="absolute inset-0 flex-col items-center justify-center text-gray-400 hidden bg-gray-100 w-full h-full">
                            <span className="text-5xl mb-2">📱</span>
                            <p className="text-sm font-mono">QR Image Not Found</p>
                            <p className="text-xs mt-2 px-8 text-center text-gray-400">Place your GCash QR as `mystaticQR.png` in `/public`</p>
                        </div>
                    </div>

                    <div className="text-center">
                        <p className="font-bold text-gray-800 text-lg">Send any amount</p>
                        <p className="text-sm text-gray-500">Scan this QR with your GCash App</p>
                        <div className="mt-3 bg-orange-50 border border-orange-200 rounded-lg px-4 py-2">
                            <p className="text-orange-700 text-sm font-semibold">₱5.00 transaction fee applies</p>
                            <p className="text-orange-500 text-xs">Fee will be deducted from the cash dispensed</p>
                        </div>
                    </div>
                </div>

                {/* Status Indicator */}
                <div className="bg-green-50 border border-green-100 rounded-xl p-4 w-full max-w-sm flex items-center justify-center gap-3">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <p className="text-green-800 font-medium">
                        Waiting for payment{dots}
                    </p>
                </div>

                <div className="text-xs text-gray-400 text-center max-w-xs">
                    <p>Once you send the payment, it will be detected automatically.</p>
                </div>

                {/* Timeout / Manual Help */}
                {elapsed > 30 && (
                    <div className="animate-fadeIn w-full max-w-sm bg-white p-4 rounded-xl border border-orange-200 shadow-sm">
                        <p className="text-orange-600 font-bold text-sm mb-1">Taking longer than expected?</p>
                        <p className="text-xs text-gray-600">
                            Make sure MacroDroid is running on the operator&apos;s phone and both devices are on the same Wi-Fi network.
                        </p>
                    </div>
                )}
            </div>

            <div className="p-4 bg-white border-t border-gray-200">
                <Link href="/select-transaction" className="block w-full text-center text-gray-500 hover:text-gray-800 py-3">
                    Cancel Transaction
                </Link>
            </div>
        </div>
    );
}
