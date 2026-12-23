import { useState } from "react";
import { toast, Toaster } from "sonner";
import { createCheckoutSessionAPI } from "../../services/allAPI";
import PlanTable from "./premium/PlanTable";

const PRICE_INR = 199 // must match unit_amount 19900 in Langnest-backend/controllers/paymentController.js
const PRICE = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(PRICE_INR)

// A broken or missing saved profile counts as a Free user
const readIsPremium = () => {
  try {
    return Boolean(JSON.parse(sessionStorage.getItem("userDetails") || "{}")?.isPremium)
  } catch {
    return false
  }
}

function Premium() {
  const [isPremium] = useState(readIsPremium)
  const [busy, setBusy] = useState(false)

  const handleUpgrade = async () => {
    if (busy || isPremium) return
    setBusy(true)
    const reqHeader = { Authorization: `Bearer ${sessionStorage.getItem("token") || ''}` }
    // commonAPI returns the error instead of throwing it
    const response = await createCheckoutSessionAPI(reqHeader)
    const url = response?.status === 200 ? response.data?.session?.url : ''
    if (url) {
      window.location.href = url
      return
    }
    toast.error("Could not start checkout. Please try again.")
    setBusy(false)
  }

  return (
    <div className="w-full min-w-0 max-w-250 px-4 pt-8 pb-24 sm:pt-12 sm:pb-10 text-black dark:text-white">
      <div className="mb-10 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-[#fbbf24]">
          LangNest Premium
        </p>
        <h1 className="mt-2 text-4xl font-bold">Upgrade to Premium</h1>
        <p className="mx-auto mt-3 max-w-xl text-gray-600 dark:text-gray-400">
          Post without limits and show a PRO badge on your profile.
        </p>
      </div>

      <PlanTable isPremium={isPremium} price={PRICE} busy={busy} onUpgrade={handleUpgrade} />

      <p className="mt-4 text-center text-xs text-gray-600 dark:text-gray-400">
        Secure payments · Powered by Stripe
      </p>

      <Toaster position="top-center" richColors />
    </div>
  );
}

export default Premium;
