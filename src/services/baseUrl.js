// Single source for the backend URLs. Production builds must set them at build time.
const clean = (url) => String(url).trim().replace(/\/$/, '')

const resolveUrl = (name, ...values) => {
	const value = values.find(Boolean)
	if (value) return clean(value)
	if (import.meta.env.DEV) return 'http://localhost:3000'
	throw new Error(`${name} is not set. Add it to the environment before running "npm run build".`)
}

// REST API. VITE_API_BASE_URL is still read so older setups keep working.
export const baseURL = resolveUrl('VITE_BASE_URL', import.meta.env.VITE_BASE_URL, import.meta.env.VITE_API_BASE_URL)

// Socket.IO is served by the same backend, so it falls back to the API URL when not set.
export const socketURL = import.meta.env.VITE_SOCKET_URL ? clean(import.meta.env.VITE_SOCKET_URL) : baseURL
