// Tailwind classes shared by the notification page
export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--action)'
export const card = 'overflow-hidden rounded-[18px] border border-(--line) bg-(--card) shadow-xs'
export const avatar = 'block size-11 shrink-0 rounded-full bg-(--soft) object-cover'
export const avatarFallback = `${avatar} flex items-center justify-center text-[17px] font-bold text-(--mute)`
export const button = `inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${focusRing}`
export const primaryButton = `${button} border-transparent bg-(--action) text-(--on-action) hover:enabled:bg-(--action-hover)`
export const secondaryButton = `${button} border-(--line) bg-(--card) text-(--ink) hover:enabled:bg-(--soft)`
export const textButton = `min-h-10 cursor-pointer rounded-lg px-2.5 text-[13px] font-bold text-(--ink) hover:bg-(--soft) ${focusRing}`
export const iconButton = `inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-(--mute) transition-colors hover:enabled:bg-(--soft) disabled:cursor-not-allowed disabled:opacity-55 ${focusRing}`
export const skeleton = 'block animate-pulse bg-(--soft) motion-reduce:animate-none'
