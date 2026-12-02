import NextAuth, { CredentialsSignin } from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { compare } from "bcryptjs"
import { prisma } from "./prisma"
import { decrypt } from "./crypto"
import { verifyTOTP } from "./totp"
import { isTOTPReplay } from "./totp-guard"
import { rateLimit } from "./rate-limit"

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
        const email = (credentials.email as string).trim().toLowerCase().slice(0, 160)
        // Throttle credential/2FA attempts per account (shared store in production).
        if (!(await rateLimit(`login:${email}`, 10, 15 * 60 * 1000)).ok) return null
        const user = await prisma.user.findFirst({
          where: { email: { equals: email, mode: "insensitive" } },
        })
        if (!user) return null
        const valid = await compare(credentials.password as string, user.password)
        if (!valid) return null
        if (user.twoFactorEnabled) {
          const code = credentials.twoFactorCode as string | undefined
          if (!code) throw new TwoFactorRequired()
          const secret = user.twoFactorSecret ? decrypt(user.twoFactorSecret) : null
          if (!secret || !verifyTOTP(secret, code) || (await isTOTPReplay(user.id, code))) throw new TwoFactorInvalid()
        }
        return { id: user.id, email: user.email, name: user.name, image: user.image, tokenVersion: user.tokenVersion }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.version = user.tokenVersion ?? 0
        return token
      }
      // Reject tokens whose version predates a password, 2FA or membership change.
      // Returning null invalidates the session.
      if (token.id) {
        const current = await prisma.user.findUnique({
          where: { id: token.id },
          select: { tokenVersion: true },
        })
        if (!current || current.tokenVersion !== (token.version ?? 0)) return null
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.tokenVersion = token.version ?? 0
      }
      return session
    },
  },
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
})
