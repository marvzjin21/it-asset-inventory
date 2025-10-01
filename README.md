# IT Asset Inventory System

A modern web application for managing IT assets, built with Next.js, TypeScript, Prisma, and SQLite.

## Features

- **Asset Management**: Create, update, and track IT assets
- **User Authentication**: Secure login with NextAuth.js
- **Role-based Access**: Different permissions for Users, IT Staff, and Admins
- **Assignment Tracking**: Assign assets to users and track assignments
- **Disposal Management**: Handle asset disposal with proper documentation
- **Audit Logging**: Track all system activities
- **Accountability Forms**: Digital forms for asset assignments and returns

## Technology Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: SQLite with Prisma ORM
- **Authentication**: NextAuth.js with Google OAuth
- **Deployment**: Optimized for Vercel deployment

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd it-asset-inventory
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env` file in the root directory:
```env
# Database
DATABASE_URL="file:./dev.db"

# NextAuth.js
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"

# Google OAuth (optional)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

4. Set up the database:
```bash
npx prisma migrate dev
```

5. Start the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Schema

The system uses the following main entities:

- **User**: System users with roles (USER, IT_STAFF, ADMIN)
- **Asset**: IT assets with detailed information
- **Assignment**: Asset assignments to users
- **AccountabilityForm**: Digital forms for asset handovers
- **DisposalRecord**: Asset disposal tracking
- **AuditLog**: System activity logging

## API Endpoints

- `GET /api/assets` - List all assets
- `POST /api/assets` - Create new asset
- `GET /api/assets/[id]` - Get asset details
- `PUT /api/assets/[id]` - Update asset
- `DELETE /api/assets/[id]` - Delete asset

## User Roles

1. **USER**: View assigned assets, submit accountability forms
2. **IT_STAFF**: All USER permissions + create/edit assets, manage assignments
3. **ADMIN**: All permissions + user management, system configuration

## Deployment

The application is optimized for deployment on Vercel:

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Configure environment variables in Vercel dashboard
4. Deploy automatically on push to main branch

For production, consider using a managed database like PlanetScale or Railway instead of SQLite.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.
