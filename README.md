# LangNest

**A collaborative platform where developers share, discover, and discuss the programming languages and tech stacks they love.**

LangNest is a full-stack MERN application with real-time messaging, image-backed posts, Stripe-powered subscriptions, and an admin dashboard for moderation and analytics.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [License](#license)

---

## Features

### Users
- Create, update, search, and delete posts, with up to 3 images per post
- Real-time one-to-one messaging via Socket.IO
- Report inappropriate posts
- Full profile management (create, view, update, delete)
- Light and dark theme toggle
- Stripe subscriptions: free accounts are limited to 3 posts, and subscribers can post without that limit

### Admins
- View and manage all users
- Moderate and remove reported posts, and configure post limits
- Review billing and subscription data
- Analytics dashboard with charts
- Pagination across all data views

---

## Tech Stack

| Layer    | Technologies                                                                  |
| -------- | ----------------------------------------------------------------------------- |
| Frontend | React, Vite, Tailwind CSS, React Router, Flowbite, React Icons, Context API, Axios, Socket.IO Client |
| Backend  | Node.js, Express, MongoDB (Mongoose), Socket.IO, JWT, Bcrypt.js               |
| Services | Cloudinary (image storage), Stripe (payments), Nodemailer (email)             |

---

## Project Structure

This is a monorepo containing both applications:

```
Langnest/
├── backend/     # Express API, Socket.IO server, Mongoose models
├── frontend/    # React + Vite client
└── README.md
```

- See [`backend/`](backend) for the API and server code.
- See [`frontend/`](frontend) for the client application.

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- A [MongoDB](https://www.mongodb.com/) database (local or Atlas)
- Accounts for Cloudinary and Stripe (for image uploads and payments)

### Installation

```bash
# Clone the repository
git clone https://github.com/Sharuna-mk/Langnest.git
cd Langnest

# Install dependencies for both apps
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

### Configuration

Create the environment files described in [Environment Variables](#environment-variables):

- `backend/.env`
- `frontend/.env.local`

### Run in development

Start the backend and frontend in separate terminals:

```bash
# Terminal 1: API server on http://localhost:3000
cd backend && npm run dev

# Terminal 2: Vite dev server
cd frontend && npm run dev
```

### Production build

```bash
cd frontend && npm run build
```

---

## Environment Variables

Environment files are git-ignored. Never commit real credentials.

### Backend: `backend/.env`

| Variable                | Description                                    |
| ----------------------- | ---------------------------------------------- |
| `DBCONNECTIONSTRING`    | MongoDB connection string                      |
| `JWTKEY`                | Secret used to sign JSON Web Tokens            |
| `CLIENT_URL`            | Frontend origin allowed by CORS                |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name                          |
| `CLOUDINARY_API_KEY`    | Cloudinary API key                             |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret                          |
| `PAYMENT_KEY`           | Stripe secret key                              |
| `PAYMENT_WEBHOOK`       | Stripe webhook signing secret                  |
| `EMAIL_USER`            | Sender email account                           |
| `EMAIL_PASS`            | Sender email password or app password          |
| `GOOGLE_CLIENT_ID`      | Google OAuth client ID                         |

### Frontend: `frontend/.env.local`

| Variable        | Description                                                      |
| --------------- | ---------------------------------------------------------------- |
| `VITE_BASE_URL` | Base URL of the backend API (restart the dev server after changes) |

---

---

