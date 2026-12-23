// Roles are stored as the strings below. Compare through these helpers, never with ad hoc string checks.
const ROLES = ['user', 'Admin']

const isAdmin = (role) => role === 'Admin'

module.exports = { ROLES, isAdmin }
