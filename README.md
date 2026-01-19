# 🛠️ E-Commerce Backend API

A scalable **RESTful API** built with **Node.js & Express** to power a full-stack E-Commerce platform.  
This backend handles authentication, products, orders, payments, emails, and media uploads.

Built with real-world production use in mind, focusing on **security, scalability, and clean architecture**.

---

## 🌐 Live Application

This backend powers a live E-Commerce frontend application:

👉 https://ecommerce-frontend-alpha-gray.vercel.app/

---

## 🚀 Features

- User authentication & authorization (JWT)
- Role-based access control (Admin / User)
- Product & category management
- Shopping cart & order processing
- Secure payment integration
- Email notifications
- Image upload & management
- Environment-based configuration
- CORS & security middleware

---

## 🧰 Tech Stack

- **Node.js**
- **Express.js**
- **MongoDB**
- **JWT Authentication**
- **Cloudinary** (Image Storage)
- **Stripe** (Payments)
- **SendGrid** (Emails)

---

## 🔌 API Overview

High-level overview of the main API endpoints exposed by this backend.

### 🔐 Authentication
| Method | Endpoint | Description |
|------|---------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | User login & token generation |
| POST | `/api/auth/refresh` | Refresh access token |

---

### 👤 Users
| Method | Endpoint | Description |
|------|---------|-------------|
| GET | `/api/users/profile` | Get authenticated user profile |
| PUT | `/api/users/profile` | Update user profile |

---

### 🛍️ Products
| Method | Endpoint | Description |
|------|---------|-------------|
| GET | `/api/products` | Get all products |
| GET | `/api/products/:id` | Get product details |
| POST | `/api/products` | Create product (Admin) |
| PUT | `/api/products/:id` | Update product (Admin) |
| DELETE | `/api/products/:id` | Delete product (Admin) |

---

### 🛒 Orders
| Method | Endpoint | Description |
|------|---------|-------------|
| POST | `/api/orders` | Create new order |
| GET | `/api/orders/my-orders` | Get user orders |
| GET | `/api/orders/:id` | Get order details |

---

### 💳 Payments
| Method | Endpoint | Description |
|------|---------|-------------|
| POST | `/api/payments/stripe` | Process Stripe payment |

---

## ⚙️ Environment Variables

This project uses a **`.env`** file for configuration.

### 📄 `.env` example

Create a file named `.env` in the project root:

```env
PORT=5000
NODE_ENV=development

MONGO_URI=your_mongodb_connection_string

ACCESS_TOKEN_SECRET=your_access_token_secret
REFRESH_TOKEN_SECRET=your_refresh_token_secret

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key

SENDGRID_API_KEY=your_sendgrid_api_key
EMAIL_FROM=no-reply@yourdomain.com

CORS_ALLOWED_ORIGINS=http://localhost:3000
