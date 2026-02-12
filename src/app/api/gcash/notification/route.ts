import { NextResponse } from "next/server";
import { savePaymentStatus } from "@/lib/payment-store";
import { supabase } from "@/lib/supabase";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        console.log("Received Webhook:", body);

        const notificationText = body.notification || "";

        // Regex to extract amount - supports:
        // "You received 500.00 from Juan Dela Cruz via GCash"
        // "You received PHP 1,000.00 from Juan"
        // "You sent PHP 100.00 to Juan"
        const amountMatch = notificationText.match(/(?:received|sent)\s+(?:PHP|P)?\s*([\d,]+\.?\d*)/i);

        let amount = 0;
        if (amountMatch && amountMatch[1]) {
            amount = parseFloat(amountMatch[1].replace(/,/g, ''));
        } else {
            // Fallback: find any currency amount in the text
            const fallbackMatch = notificationText.match(/(?:PHP|P|₱)\s*([\d,]+\.?\d*)/i);
            if (fallbackMatch && fallbackMatch[1]) {
                amount = parseFloat(fallbackMatch[1].replace(/,/g, ''));
            }
        }

        // Extract sender name/number from notification
        // Patterns: "from Juan Dela Cruz", "from 09171234567", "from Juan Dela Cruz via GCash"
        let sender = "Unknown";
        const senderMatch = notificationText.match(/from\s+(.+?)(?:\s+via\s+|\s*$)/i);
        if (senderMatch && senderMatch[1]) {
            sender = senderMatch[1].trim();
        }

        console.log(`Parsed Amount: ${amount}, Sender: ${sender}`);

        if (amount > 0) {
            const fee = 5;
            const total = amount + fee;

            // 1. Save to temp file for real-time polling (includes sender info)
            savePaymentStatus({
                status: "received",
                amount: amount,
                sender: sender,
                raw_text: notificationText,
                timestamp: Date.now()
            });

            // 2. Save to Supabase with full transaction details
            const { data, error } = await supabase
                .from("transactions")
                .insert({
                    phone_number: sender,
                    amount: amount,
                    fee: fee,
                    total: total,
                    type: "MACRODROID_CASHOUT",
                    status: "received",
                    notification_text: notificationText,
                })
                .select()
                .single();

            if (error) {
                console.error("Supabase Insert Error:", error);
                return NextResponse.json({ success: true, amount, sender, db_error: error.message });
            }

            console.log("Transaction saved to DB:", data);
            return NextResponse.json({ success: true, amount, sender, transaction_id: data.id });
        } else {
            console.warn("Could not parse amount from notification");
            return NextResponse.json({ success: false, error: "Could not parse amount" }, { status: 400 });
        }

    } catch (error) {
        console.error("Webhook Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
