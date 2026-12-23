let io = null
const onlineUsers = new Map() // userId → Set of socketIds

function setIO(ioInstance) {
  io = ioInstance
}

function getIO() {
  return io
}

function getUserSocketIds(userId) {
  const key = userId.toString()
  return [...(onlineUsers.get(key) || new Set())]
}

function isUserOnline(userId) {
  const key = userId.toString()
  return onlineUsers.has(key) && onlineUsers.get(key).size > 0
}

function addUserSocket(userId, socketId) {
  const key = userId.toString()
  if (!onlineUsers.has(key)) onlineUsers.set(key, new Set())
  onlineUsers.get(key).add(socketId)
}

function removeUserSocket(userId, socketId) {
  const key = userId.toString()
  if (!onlineUsers.has(key)) return
  onlineUsers.get(key).delete(socketId)
  if (onlineUsers.get(key).size === 0) onlineUsers.delete(key)
}

function emitToUser(userId, event, data) {
  if (!io) return
  getUserSocketIds(userId).forEach((socketId) => io.to(socketId).emit(event, data))
}

function emitToUsers(userIds, event, data) {
  userIds.forEach((id) => emitToUser(id, event, data))
}

module.exports = {
  io: null, // direct reference kept for compat; use getIO() for live value
  onlineUsers,
  setIO,
  getIO,
  getUserSocketIds,
  isUserOnline,
  addUserSocket,
  removeUserSocket,
  emitToUser,
  emitToUsers,
}
