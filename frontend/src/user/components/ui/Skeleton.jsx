import React from 'react'

// Primitive shimmer block.
export function Skeleton({ className = '' }) {
  return <div className={`ln-skeleton rounded-md ${className}`} />
}

// Feed post placeholder, matching PostCard's anatomy so the swap is seamless.
export function PostCardSkeleton() {
  return (
    <div className="ln-card w-full max-w-2xl mb-6 bg-white dark:bg-surface-dark p-5">
      <div className="flex items-center gap-3">
        <Skeleton className="w-11 h-11 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
      </div>
      <Skeleton className="mt-4 h-48 w-full rounded-xl" />
      <div className="mt-4 flex gap-6">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-16" />
      </div>
    </div>
  )
}

export function FeedSkeleton({ count = 3 }) {
  return (
    <div className="flex flex-col items-center">
      {Array.from({ length: count }).map((_, i) => <PostCardSkeleton key={i} />)}
    </div>
  )
}

export default Skeleton
