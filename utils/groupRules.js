// Pure rules for removing members from a group and handing over the admin role.

const same = (left, right) => String(left?._id || left) === String(right?._id || right)

const isMember = (group, userId) => (group?.users || []).some((user) => same(user, userId))

// Only the admin can remove someone, and only another current member
const canRemoveMember = ({ group, actorId, targetId }) => {
  if (!group || !group.isGroupChat) return { ok: false, status: 404, message: 'Group not found' }
  if (!same(group.groupAdmin, actorId)) {
    return { ok: false, status: 403, message: 'Only the group admin can remove members' }
  }
  if (same(targetId, actorId)) return { ok: false, status: 400, message: 'Use Leave group to leave' }
  if (!isMember(group, targetId)) return { ok: false, status: 404, message: 'That user is not in this group' }
  return { ok: true }
}

// users[] keeps the order people joined in (creator first), so the first one left is the longest member
const pickNextAdmin = (group, leavingId) => {
  const next = (group?.users || []).find((user) => !same(user, leavingId))
  return next ? String(next._id || next) : null
}

module.exports = { canRemoveMember, pickNextAdmin, isMember }
