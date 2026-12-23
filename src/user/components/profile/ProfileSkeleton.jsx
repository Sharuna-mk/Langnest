import React from 'react'

const bar = 'rounded bg-gray-200 dark:bg-gray-800 motion-safe:animate-pulse'

// Same shape as the real header, so nothing jumps when the data arrives
function ProfileSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading profile"
      className="mx-auto mt-6 grid w-full max-w-5xl min-w-0 gap-4 sm:mt-10 lg:grid-cols-3"
    >
      <div className="min-w-0 space-y-4 lg:col-span-2">
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <div className={`h-30 sm:h-45 ${bar} rounded-none`} />
          <div className="px-4 pb-6 sm:px-7">
            <div className={`-mt-12 size-24 rounded-full border-4 border-white sm:-mt-18 sm:size-36 dark:border-gray-900 ${bar}`} />
            <div className={`mt-4 h-7 w-48 ${bar}`} />
            <div className={`mt-3 h-4 w-full max-w-md ${bar}`} />
            <div className={`mt-2 h-4 w-40 ${bar}`} />
            <div className={`mt-4 h-11 w-60 rounded-full ${bar}`} />
          </div>
        </div>
        <div className={`h-52 rounded-xl ${bar}`} />
      </div>
      <div className="space-y-4">
        <div className={`h-32 rounded-xl ${bar}`} />
        <div className={`h-40 rounded-xl ${bar}`} />
      </div>
    </section>
  )
}

export default ProfileSkeleton
