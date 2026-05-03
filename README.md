#  LangNest

LangNest brings developers together around programming languages and tech stacks. Users can create posts, share code, and collaborate in real time — with a subscription model that unlocks full platform access via Stripe, admin tooling for user management, and a live messaging system powered by Socket.IO.

##  Backend
 
Built with **Node.js**, **Express.js**, **MongoDB**, **Mongoose**, **JWT**, **bcryptjs**, **Socket.IO**, **Stripe**, **Multer**, and **Cloudinary**.
 
### Features
 
**Authentication & Security**
- JWT-based stateless authentication with bcryptjs password hashing
- Secure protected routes with role-based middleware for User and Admin
- Token refresh and session management
  
**Posts API**
- Full CRUD — create, read, update, delete posts with validation
- Report post endpoint with status tracking and admin review queue
- Per-user post and image count enforcement based on subscription tier
  
**File Uploads**
- Multer middleware handles multipart form data for image uploads
- Cloudinary integration for cloud storage of user avatars and post images
- File type and size validation before upload
  
**Real-Time Messaging**
- Socket.IO server for bidirectional real-time messaging
- Room-based messaging between users with event broadcasting
- Online/offline presence tracking via socket connection state
  
**Subscription & Billing**
- Stripe subscription management — free and paid plan creation
- Stripe webhook handling for subscription lifecycle events (created, updated, cancelled)
- Usage tracking per user — post count and image count gated by plan tier
- Billing records stored and queryable per user
  
**Admin API**
- Fetch all users with pagination and filters
- Remove or suspend a user account
- Fetch billing summary and per-user subscription data
- Aggregated analytics — user signups over time, post activity, subscription conversion rates
