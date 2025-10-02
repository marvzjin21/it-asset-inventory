import { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import CredentialsProvider from 'next-auth/providers/credentials'
import { prisma } from './prisma'
import { Role } from '@prisma/client'

export const authOptions: NextAuthOptions = {
  providers: [
    // Demo authentication provider - ONLY for development/testing
    // In production, use proper authentication with passwords or OAuth
    ...(process.env.NODE_ENV !== 'production' ? [
      CredentialsProvider({
        name: 'demo',
        credentials: {
          email: { label: 'Email', type: 'email' },
          role: { label: 'Role', type: 'text' }
        },
        async authorize(credentials) {
          // Demo login - allows any email to create/login as user
          // This is INSECURE and should NEVER be used in production
          if (credentials?.email) {
            let user = await prisma.user.findUnique({
              where: { email: credentials.email }
            })

            if (!user) {
              // Validate and cast role to proper enum type
              const validRoles: Role[] = ['USER', 'IT_STAFF', 'ADMIN']
              const requestedRole = credentials.role as Role
              const role: Role = validRoles.includes(requestedRole) ? requestedRole : 'USER'

              user = await prisma.user.create({
                data: {
                  email: credentials.email,
                  name: credentials.email.split('@')[0],
                  role
                }
              })
            }

            return {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role
            }
          }
          return null
        }
      })
    ] : []),
    ...(process.env.GOOGLE_CLIENT_ID ? [
      GoogleProvider({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      })
    ] : []),
  ],
  callbacks: {
    session: async ({ session, token }) => {
      if (token) {
        session.user.id = token.sub
        session.user.role = token.role
      }
      return session
    },
    jwt: async ({ token, user }) => {
      if (user) {
        token.role = user.role
        token.id = user.id
      }
      return token
    },
  },
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/auth/signin',
  },
}

export function isAdmin(userRole: string): boolean {
  return userRole === 'ADMIN'
}

export function isITStaff(userRole: string): boolean {
  return userRole === 'IT_STAFF' || userRole === 'ADMIN'
}

export function hasAccess(userRole: string): boolean {
  return ['USER', 'IT_STAFF', 'ADMIN'].includes(userRole)
}