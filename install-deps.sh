#!/bin/bash
# Langnest Backend - Dependency Installation
#
# All required packages are already declared in package.json.
# Existing dependencies cover all backend features:
#   - express         (HTTP server)
#   - socket.io       (real-time communication)
#   - mongoose        (MongoDB ODM)
#   - cloudinary      (file/image uploads)
#   - multer          (multipart form handling)
#   - jsonwebtoken    (JWT auth)
#   - bcryptjs        (password hashing)
#   - nodemailer      (email sending)
#   - stripe          (payment processing)
#   - cors, dotenv, morgan, etc.
#
# No new packages are required beyond what is already present.

npm install
