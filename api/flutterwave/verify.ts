import { createClient } from "@supabase/supabase-js";
import type { IncomingMessage, ServerResponse } from "node:http";

type VerifyRequest = IncomingMessage & {
  body?: unknown;
};

function respond(response: ServerResponse, status: number, payload: Record<string, unknown>) {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify(payload));
}

function amountToKobo(value: unknown): number | null {
  const amountText =
    typeof value === "number" && Number.isFinite(value)
      ? String(value)
      : typeof value === "string"
        ? value
        : "";
  if (!/^\d+(?:\.\d{1,2})?$/.test(amountText)) return null;
  const [whole, fraction = ""] = amountText.split(".");
  const amountKobo = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(amountKobo) ? amountKobo : null;
}

// Self healing verification for a signed in user's own checkout.
//
// The webhook is the primary activation path, but a paid payment must not
// depend on a single external delivery. When the browser returns from
// Flutterwave, the app calls this endpoint with the transaction reference
// from the return URL. The server verifies the transaction with
// Flutterwave by reference and runs the same activation RPC the webhook
// uses. Activation is idempotent: the RPC returns already_processed for
// a payment that is already paid, and it rechecks the verified amount
// against the stored checkout row before writing the subscription.
export default async function handler(request: VerifyRequest, response: ServerResponse) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return respond(response, 405, { error: "Method not allowed." });
  }

  const authorization = request.headers.authorization;
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return respond(response, 401, { error: "Sign in to check a payment." });

  const body =
    request.body && typeof request.body === "object"
      ? (request.body as Record<string, unknown>)
      : null;
  const transactionRef = typeof body?.transactionRef === "string" ? body.transactionRef : "";
  if (!/^rimbly_[a-f0-9]{32}$/.test(transactionRef)) {
    return respond(response, 400, { error: "That payment reference is not valid." });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const secretKey = process.env.FLW_SECRET_KEY;
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !secretKey) {
    return respond(response, 503, { error: "Billing is not configured yet." });
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return respond(response, 401, { error: "Your session is invalid. Sign in again." });
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: payment, error: paymentError } = await serviceClient
    .from("rimbly_billing_payments")
    .select("user_id, amount_kobo, status")
    .eq("transaction_ref", transactionRef)
    .maybeSingle();
  if (paymentError) {
    console.error("Could not load Rimbly Pro payment for verification:", paymentError.message);
    return respond(response, 500, { error: "Could not check that payment." });
  }
  if (!payment) return respond(response, 404, { error: "That payment was not found." });
  if (payment.user_id !== authData.user.id) {
    return respond(response, 403, { error: "That payment belongs to another account." });
  }
  if (payment.status === "paid") return respond(response, 200, { status: "paid" });
  if (payment.status === "failed") return respond(response, 200, { status: "failed" });
  if (payment.status !== "pending") return respond(response, 200, { status: "pending" });

  let verificationResponse: Response;
  try {
    verificationResponse = await fetch(
      `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(transactionRef)}`,
      { headers: { Authorization: `Bearer ${secretKey}` } },
    );
  } catch (verifyError) {
    const message = verifyError instanceof Error ? verifyError.message : "Network error";
    console.error("Flutterwave reference verification failed:", message);
    return respond(response, 200, { status: "pending" });
  }

  const verification = (await verificationResponse.json().catch(() => null)) as {
    status?: unknown;
    data?: Record<string, unknown>;
  } | null;
  if (!verificationResponse.ok || verification?.status !== "success" || !verification.data) {
    console.error("Flutterwave reference verification returned an invalid response.");
    return respond(response, 200, { status: "pending" });
  }

  const verified = verification.data;
  if (verified.tx_ref !== transactionRef) {
    console.error("Verified transaction reference does not match the checkout.");
    return respond(response, 200, { status: "pending" });
  }

  const flwStatus = typeof verified.status === "string" ? verified.status.toLowerCase() : "";
  if (flwStatus !== "successful") {
    // A pending or failed attempt on the hosted checkout can still be
    // retried by the payer, so the checkout row stays pending, exactly
    // as the webhook treats it.
    return respond(response, 200, { status: "pending" });
  }

  const amountKobo = amountToKobo(verified.amount);
  const currency = typeof verified.currency === "string" ? verified.currency.toUpperCase() : "";
  if (amountKobo === null || amountKobo !== payment.amount_kobo || currency !== "NGN") {
    console.error("Verified payment amount or currency does not match the checkout row.");
    return respond(response, 200, { status: "pending" });
  }

  const { error: activationError } = await serviceClient.rpc("activate_rimbly_pro_payment", {
    p_transaction_ref: transactionRef,
    p_amount_kobo: amountKobo,
    p_currency: currency,
  });
  if (activationError) {
    console.error(
      "Could not activate Rimbly Pro after reference verification:",
      activationError.message,
    );
    return respond(response, 500, { status: "pending", error: "Could not activate the payment." });
  }
  return respond(response, 200, { status: "paid" });
}
