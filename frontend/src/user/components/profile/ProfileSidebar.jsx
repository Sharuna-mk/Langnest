import React from 'react'
import { Link } from 'react-router-dom'
import { FiGlobe } from 'react-icons/fi'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-300'

/** Right-hand card: the profile language, with a link to the Language row in Settings. */
function ProfileSidebar({ language }) {
  return (
    <aside aria-label="Profile shortcuts" className="min-w-0 space-y-4 lg:sticky lg:top-4 lg:self-start">
      <section className="rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-sm sm:p-5 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100">
        <h2 className="text-base font-semibold">Profile language</h2>
        <p className="mt-3 flex items-center gap-3">
          <span aria-hidden="true" className="grid size-11 flex-none place-items-center rounded-lg bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200">
            <FiGlobe className="size-5" />
          </span>
          <span className="min-w-0 break-words text-base font-semibold capitalize">
            {language || 'No language selected'}
          </span>
        </p>
        <Link
          to="/user/setting?section=language"
          className={`mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-blue-700 underline-offset-2 hover:underline dark:text-sky-300 ${focus}`}
        >
          Change language
        </Link>
      </section>
    </aside>
  )
}

export default ProfileSidebar
