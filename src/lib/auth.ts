import NextAuth, { CredentialsSignin } from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { compare } from "bcryptjs"
import { prisma } from "./prisma"
import { decrypt } from "./crypto"
import { verifyTOTP } from "./totp"

class TwoFactorRequired extends CredentialsSignin {
  code = "2fa_required"
}

class TwoFactorInvalid extends CredentialsSignin {
  code = "2fa_invalid"
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        twoFactorCode: { label: "Código 2FA", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null
        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
        })
        if (!user) return null
        const valid = await compare(credentials.password as string, user.password)
        if (!valid) return null
        if (user.twoFactorEnabled) {
          const code = credentials.twoFactorCode as string | undefined
          if (!code) throw new TwoFactorRequired()
          const secret = user.twoFactorSecret ? decrypt(user.twoFactorSecret) : null
          if (!secret || !verifyTOTP(secret, code)) throw new TwoFactorInvalid()
        }
        return { id: user.id, email: user.email, name: user.name, image: user.image }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
      }
      return session
    },
  },
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
})
