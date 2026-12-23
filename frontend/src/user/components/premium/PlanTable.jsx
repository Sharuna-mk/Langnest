import React from 'react'
import ProBadge from '../ui/ProBadge'

// Only differences the app really enforces (Langnest-backend/controllers/postController.js and router/route.js)
const ROWS = [
  { label: 'Posts', note: 'How many you can create', free: '3 posts', premium: 'No limit' },
  { label: 'Files per post', note: 'Images, video, PDF, DOCX and code', free: 'Up to 3', premium: 'Up to 20' },
  { label: 'PRO badge', note: 'Shown next to your name', free: 'Not included', premium: 'Included' },
]

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:focus-visible:outline-amber-300'
const muted = 'text-gray-600 dark:text-gray-400'
const line = 'border-gray-200 dark:border-[#1f2740]'
const premiumCell = 'bg-amber-50 dark:bg-[#14100a]'
const premiumText = 'font-bold text-amber-800 dark:text-[#fbbf24]'

function CurrentPill() {
  return (
    <span className="inline-block rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-[#1a2036] dark:text-gray-200">
      Current
    </span>
  )
}

function UpgradeButton({ isPremium, busy, onUpgrade }) {
  if (isPremium) {
    return (
      <button
        type="button"
        disabled
        className="mt-4 min-h-11 w-full cursor-not-allowed rounded-xl bg-gray-200 px-4 font-bold text-gray-600 dark:bg-[#2a230f] dark:text-amber-200/80"
      >
        You&apos;re on Premium
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={onUpgrade}
      disabled={busy}
      aria-busy={busy}
      className={`mt-4 min-h-11 w-full rounded-xl bg-[#fbbf24] px-4 font-bold text-[#1a1200] hover:bg-amber-300 disabled:cursor-wait disabled:opacity-70 ${focus}`}
    >
      {busy ? 'Redirecting…' : 'Upgrade'}
    </button>
  )
}

function PremiumHeading({ isPremium, price }) {
  return (
    <>
      <p className="flex items-center gap-2 text-lg font-bold text-amber-800 dark:text-[#fbbf24]">
        Premium
        <ProBadge size="lg" />
        {isPremium && <CurrentPill />}
      </p>
      <p className="mt-2 text-3xl font-extrabold tracking-tight">{price}</p>
      <p className={`text-sm ${muted}`}>One-time payment</p>
    </>
  )
}

/**
 * Free vs Premium comparison.
 * @param {boolean}  props.isPremium Whether the signed-in user already has Premium
 * @param {string}   props.price     The formatted price, for example "₹199"
 * @param {boolean}  props.busy      True while checkout is starting
 * @param {Function} props.onUpgrade Starts checkout
 */
function PlanTable({ isPremium, price, busy, onUpgrade }) {
  return (
    <section
      aria-labelledby="plans-title"
      className={`text-gray-900 dark:text-gray-100 sm:overflow-hidden sm:rounded-3xl sm:border sm:bg-white sm:dark:bg-[#0b1020] ${line}`}
    >
      <h2 id="plans-title" className="sr-only">Compare Free and Premium</h2>

      {/* 640px and up: one table */}
      <table className="hidden w-full table-fixed border-collapse text-left sm:table">
        <colgroup>
          <col className="w-[40%]" />
          <col className="w-[30%]" />
          <col className="w-[30%]" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className={`px-6 pb-6 pt-8 align-bottom text-sm font-normal ${muted}`}>Compare plans</th>
            <th scope="col" className="px-5 pb-6 pt-8 align-top font-normal">
              <p className="text-lg font-bold">Free</p>
              {!isPremium && (
                <>
                  <p className={`text-sm ${muted}`}>Your current plan</p>
                  <div className="mt-2"><CurrentPill /></div>
                </>
              )}
            </th>
            <th scope="col" className={`border-t-[3px] border-[#fbbf24] px-5 pb-6 pt-7 align-top font-normal ${premiumCell}`}>
              <PremiumHeading isPremium={isPremium} price={price} />
              <UpgradeButton isPremium={isPremium} busy={busy} onUpgrade={onUpgrade} />
            </th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.label} className={`border-t ${line}`}>
              <th scope="row" className="px-6 py-5 text-left font-normal">
                <span className="block font-semibold">{row.label}</span>
                <span className={`block text-sm ${muted}`}>{row.note}</span>
              </th>
              <td className="px-5 py-5">{row.free}</td>
              <td className={`px-5 py-5 ${premiumCell} ${premiumText}`}>{row.premium}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Below 640px: two cards, Free and Premium */}
      <div className="grid gap-4 sm:hidden">
        <div className={`overflow-hidden rounded-3xl border bg-white dark:bg-[#0b1020] ${line}`}>
          <div className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-lg font-bold">Free</p>
              {!isPremium && <CurrentPill />}
            </div>
            <p className="mt-2 text-3xl font-extrabold tracking-tight">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(0)}</p>
            <p className={`text-sm ${muted}`}>Your starter plan</p>
          </div>
          <ul className={`border-t px-5 py-2 ${line}`}>
            {ROWS.map((row) => (
              <li key={row.label} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                <span className={muted}>{row.label}</span>
                <span className="font-medium">{row.free}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={`overflow-hidden rounded-3xl border border-t-[3px] border-t-[#fbbf24] ${line} ${premiumCell}`}>
          <div className="p-5">
            <PremiumHeading isPremium={isPremium} price={price} />
            <UpgradeButton isPremium={isPremium} busy={busy} onUpgrade={onUpgrade} />
          </div>
          <ul className={`border-t px-5 py-2 ${line}`}>
            {ROWS.map((row) => (
              <li key={row.label} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                <span className={muted}>{row.label}</span>
                <span className={premiumText}>{row.premium}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default PlanTable
