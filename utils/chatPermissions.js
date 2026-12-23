// Pure helpers for block rules. `blocks` is a list of { blocker, blocked } user ids.

const same = (left, right) => String(left) === String(right)

const hasBlock = (blocks, blocker, blocked) =>
  (blocks || []).some((block) => same(block.blocker, blocker) && same(block.blocked, blocked))

// Two people can message each other only when neither has blocked the other
const canMessage = (blocks, a, b) => !hasBlock(blocks, a, b) && !hasBlock(blocks, b, a)

// Flags for a 1:1 chat as seen by `me`. isBlocked is true when either side blocked.
const blockFlags = (blocks, me, other) => ({
  blockedByMe: hasBlock(blocks, me, other),
  isBlocked: !canMessage(blocks, me, other)
})

// Edits are allowed for 15 minutes after sending
const EDIT_WINDOW_MS = 15 * 60 * 1000
const MAX_EDIT_LENGTH = 4000

const canEditMessage = (message, userId, now = Date.now()) => {
  if (!message) return { ok: false, status: 404, message: 'Message not found' }
  if (!same(message.senderId, userId)) return { ok: false, status: 403, message: 'Only the sender can edit this message' }
  if (message.deletedForEveryone) return { ok: false, status: 400, message: 'This message was unsent' }
  if (message.image || message.audio) return { ok: false, status: 400, message: 'Only text messages can be edited' }
  if (now - new Date(message.createdAt).getTime() > EDIT_WINDOW_MS) {
    return { ok: false, status: 400, message: 'Messages can only be edited for 15 minutes after sending' }
  }
  return { ok: true }
}

module.exports = { hasBlock, canMessage, blockFlags, canEditMessage, EDIT_WINDOW_MS, MAX_EDIT_LENGTH }
