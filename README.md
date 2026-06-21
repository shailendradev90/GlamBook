# Salon Scheduler

A full-stack salon booking mobile application for iOS and Android with two user roles: customers and salon owners.

## Features

### For Customers
- Browse salon services by category
- Book appointments with date/time selection
- View and manage bookings
- Cancel appointments
- Pay via app or cash after service completion

### For Salon Owners
- Dashboard with booking statistics and live notifications
- Manage all bookings (confirm/complete/cancel)
- Manage services (add/edit/delete)
- Profile with revenue summary

## Tech Stack

- **Mobile**: React Native with Expo and expo-router
- **Package Manager**: pnpm workspaces
- **Language**: TypeScript 5.9
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: JWT (bcryptjs + jsonwebtoken)
- **Validation**: Zod
- **API**: Express 5 with OpenAPI spec
- **API Client**: Generated with Orval from OpenAPI spec

## Project Structure

```
├── lib/
│   ├── api-spec/          # OpenAPI specification
│   ├── api-client-react/  # Generated React Query hooks
│   ├── api-zod/           # Generated Zod schemas
│   └── db/                # Database schema and migrations
├── src/
│   └── mobile/            # Expo mobile app
└── scripts/               # Build and utility scripts
```

## Prerequisites

- Node.js 24+
- pnpm 9+
- PostgreSQL database
- Expo CLI (installed automatically)

## Getting Started

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Environment Setup

Create a `.env` file in the root directory:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/salon_scheduler
JWT_SECRET=your-secret-key-here
```

### 3. Database Setup

Push the database schema:

```bash
pnpm --filter @workspace/db run push
```

### 4. Run the Mobile App

Start the Expo development server:

```bash
pnpm mobile
```

Or use the convenience scripts:

```bash
# Start development server
pnpm mobile

# Run on Android
pnpm mobile:android

# Run on iOS
pnpm mobile:ios
```

### 5. API Development (if needed)

If you're also running the API server locally:

```bash
pnpm --filter @workspace/api-server run dev
```

## Development Workflow

### Type Checking

```bash
# Check all packages
pnpm run typecheck

# Check only libraries
pnpm run typecheck:libs
```

### Code Generation

After modifying the OpenAPI spec:

```bash
pnpm --filter @workspace/api-spec run codegen
```

### Database Migrations

After modifying the database schema:

```bash
pnpm --filter @workspace/db run push
```

## Mobile App Structure

```
src/mobile/
├── app/                    # Expo Router screens
│   ├── (owner-tabs)/      # Owner role screens
│   ├── (user-tabs)/       # Customer role screens
│   ├── auth/              # Authentication screens
│   ├── booking/           # Booking flow
│   └── payment/           # Payment screens
├── components/            # Reusable components
├── contexts/              # React contexts (Auth, etc.)
├── hooks/                 # Custom hooks
└── constants/             # App constants and theme
```

## Architecture Notes

- **Authentication**: JWT tokens stored in AsyncStorage
- **Role-based Navigation**: Users and owners have separate tab layouts
- **Notifications**: Owners receive notifications for bookings and cancellations
- **Payment**: Supports both in-app and cash payment methods
- **Service Management**: Services are owned by specific salon owners

## Security

- Minimum release age policy (1440 minutes) for npm packages to prevent supply-chain attacks
- JWT-based authentication with secure token storage
- Environment variables for sensitive configuration

## License

MIT