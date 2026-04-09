# 📚 PPD E-Book Management System

A production-ready **Library E-Book Management System** built with Next.js 14, Prisma, and PostgreSQL. Supports admin/librarian and student roles with complete book lifecycle management.

## Tech Stack

| Technology | Purpose |
|---|---|
| **Next.js 14** | Full-stack framework (App Router) |
| **TypeScript** | Type safety |
| **Prisma** | ORM + database migrations |
| **PostgreSQL** | Relational database |
| **NextAuth v5** | Authentication (JWT sessions) |
| **Zod** | Input validation |
| **bcryptjs** | Password hashing |

## Features

### Admin/Librarian
- 📖 **Book Management** — CRUD with search, filter, pagination
- 👥 **Member Management** — Create, update, suspend, deactivate students
- 🔄 **Transactions** — Issue, return, renew books with full validation
- 💰 **Fine Management** — Auto-calculation on overdue/damaged/lost returns
- 🛒 **Purchase Orders** — Suppliers, orders, receiving (auto stock update)
- 📦 **Inventory Tracking** — Full audit trail for all stock changes
- 📊 **Reports** — Issued books, overdue, inventory, purchases, fines
- 🔔 **Notifications** — Automated overdue alerts and due reminders

### Student
- 🔍 **Search Books** — By title, author, ISBN, category
- 📋 **Browse Catalog** — Check availability
- 📜 **Borrowing History** — View all past and active loans
- 💸 **View Fines** — See unpaid and paid fines
- 🔔 **Notifications** — Due reminders and overdue alerts

---

## Getting Started

### Prerequisites

- **Node.js** 18+ 
- **PostgreSQL** (local or cloud e.g. [Neon](https://neon.tech), [Supabase](https://supabase.com))
- **npm**

### 1. Clone and Install

```bash
cd PPD-Ebook
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and update values:

```bash
cp .env.example .env
```

Edit `.env`:
```env
# PostgreSQL connection string
DATABASE_URL="postgresql://postgres:password@localhost:5432/ppd_ebook"
DIRECT_URL="postgresql://postgres:password@localhost:5432/ppd_ebook"

# NextAuth secret (generate a random string)
NEXTAUTH_SECRET="your-secret-here"
NEXTAUTH_URL="http://localhost:3000"

# App configuration
FINE_RATE_PER_DAY="5"       # ₹5 per day
MAX_BORROWING_LIMIT="5"     # Max books per student
DEFAULT_LOAN_DAYS="14"      # Default loan period
CRON_SECRET="your-cron-secret"
```

### 3. Set Up Database

```bash
# Generate Prisma client
npx prisma generate

# Push schema to database (creates all tables)
npx prisma db push

# Seed with sample data (admin + students + books)
npm run db:seed
```

### 4. Run Development Server

```bash
npm run dev
```

The API will be available at **http://localhost:3000**.

### 5. Login Credentials (after seeding)

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@library.com` | `Admin@123` |
| Student | `aarav@student.com` | `Student@123` |
| Student | `priya@student.com` | `Student@123` |

---

## API Reference

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/auth/register` | Register new user | Public |
| `POST` | `/api/auth/[...nextauth]` | Login (via NextAuth) | Public |

### Books

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/books?search=&categoryId=&status=&page=&pageSize=` | List/search books | Public |
| `POST` | `/api/books` | Create book | Admin |
| `GET` | `/api/books/[id]` | Get book details | Public |
| `PUT` | `/api/books/[id]` | Update book | Admin |
| `DELETE` | `/api/books/[id]` | Delete book | Admin |
| `GET` | `/api/books/search?q=term` | Full-text search | Public |

### Categories

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/categories` | List categories | Public |
| `POST` | `/api/categories` | Create category | Admin |

### Members

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/members?search=&status=` | List members | Admin |
| `POST` | `/api/members` | Create member | Admin |
| `GET` | `/api/members/[id]` | Member details | Admin |
| `PUT` | `/api/members/[id]` | Update member | Admin |
| `DELETE` | `/api/members/[id]` | Deactivate member | Admin |

### Transactions

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/transactions?status=&type=&userId=&bookId=` | List transactions | Authenticated |
| `POST` | `/api/transactions/issue` | Issue book to member | Admin |
| `POST` | `/api/transactions/return` | Return book | Admin |
| `POST` | `/api/transactions/renew` | Renew book loan | Authenticated |

### Fines

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/fines?status=&userId=` | List fines | Authenticated |
| `PUT` | `/api/fines/[id]` | Pay or waive fine | Admin |

### Purchases

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/purchases/suppliers` | List suppliers | Admin |
| `POST` | `/api/purchases/suppliers` | Create supplier | Admin |
| `GET` | `/api/purchases/suppliers/[id]` | Supplier details | Admin |
| `PUT` | `/api/purchases/suppliers/[id]` | Update supplier | Admin |
| `DELETE` | `/api/purchases/suppliers/[id]` | Deactivate supplier | Admin |
| `GET` | `/api/purchases/orders` | List purchase orders | Admin |
| `POST` | `/api/purchases/orders` | Create purchase order | Admin |
| `GET` | `/api/purchases/orders/[id]` | Order details | Admin |
| `PUT` | `/api/purchases/orders/[id]` | Update/receive order | Admin |

### Inventory

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/inventory?bookId=&action=&startDate=&endDate=` | Inventory logs | Admin |
| `POST` | `/api/inventory` | Manual stock adjustment | Admin |

### Reports

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/reports?type=issued` | Currently issued books | Admin |
| `GET` | `/api/reports?type=overdue` | Overdue books | Admin |
| `GET` | `/api/reports?type=inventory` | Stock summary | Admin |
| `GET` | `/api/reports?type=purchases` | Purchase history | Admin |
| `GET` | `/api/reports?type=fines` | Fines summary | Admin |

### Notifications

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/notifications` | List notifications | Authenticated |
| `PUT` | `/api/notifications` | Mark as read | Authenticated |

### Cron

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/cron/overdue-check` | Daily overdue check | Bearer token |

---

## Database Schema

The system uses **12+ models** across the following domains:

### Core Models
- **User** — Admins and students with role-based access
- **Book** — Library catalog with stock tracking
- **Category** — Book classification system
- **Transaction** — Issue/return/renewal records
- **Fine** — Automatic fine calculation (overdue, lost, damaged)

### Purchase & Inventory
- **Supplier** — Book vendors
- **PurchaseOrder** — Procurement orders
- **PurchaseOrderItem** — Order line items
- **InventoryLog** — Full stock audit trail

### System
- **Notification** — In-app alerts
- **Account** / **Session** / **VerificationToken** — NextAuth models

Use `npx prisma studio` to visually explore the database.

---

## Business Logic

### Fine Calculation
```
fineRate = ₹5/day (configurable via FINE_RATE_PER_DAY)
gracePeriod = 1 day
fine = max(0, daysOverdue - gracePeriod) × fineRate

Lost book: fineRate × 50 (replacement cost)
Damaged book: fineRate × 20
```

### Book Issue Validation
1. ✅ Member is ACTIVE
2. ✅ No unpaid fines
3. ✅ Below borrowing limit
4. ✅ Book has available stock
5. ✅ Member doesn't already have this book

### Purchase Order Flow
```
DRAFT → ORDERED → RECEIVED (auto-updates book stock)
     └→ CANCELLED
```

---

## Project Structure

```
PPD-Ebook/
├── prisma/
│   ├── schema.prisma        # Database schema (12+ models, 11 enums)
│   └── seed.ts               # Sample data seeder
├── src/
│   ├── app/
│   │   ├── api/              # All REST API routes
│   │   │   ├── auth/         # Register + NextAuth
│   │   │   ├── books/        # Book CRUD + search
│   │   │   ├── categories/   # Category CRUD
│   │   │   ├── members/      # Member CRUD
│   │   │   ├── transactions/ # Issue/return/renew
│   │   │   ├── fines/        # Fine management
│   │   │   ├── purchases/    # Suppliers + orders
│   │   │   ├── inventory/    # Stock tracking
│   │   │   ├── reports/      # Analytics reports
│   │   │   ├── notifications/# Notification system
│   │   │   └── cron/         # Scheduled overdue checks
│   │   ├── layout.tsx        # Root layout
│   │   └── page.tsx          # API documentation page
│   ├── lib/
│   │   ├── auth.ts           # NextAuth config + RBAC helpers
│   │   ├── prisma.ts         # Prisma client singleton
│   │   ├── validations.ts    # Zod schemas for all entities
│   │   ├── constants.ts      # App config constants
│   │   └── utils.ts          # Shared utilities
│   └── middleware.ts         # Route protection + RBAC
├── .env.example              # Environment template
├── package.json
└── tsconfig.json
```

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run db:generate` | Regenerate Prisma client |
| `npm run db:push` | Push schema to database |
| `npm run db:migrate` | Run database migrations |
| `npm run db:seed` | Seed database with sample data |
| `npm run db:studio` | Open Prisma Studio (visual DB browser) |

---

## License

ISC
