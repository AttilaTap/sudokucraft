import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

// Optional comma-separated allowlist, e.g. "mama@gmail.com,me@gmail.com".
// Leave ALLOWED_EMAILS unset to let any Google account sign in.
const allowed = (process.env.ALLOWED_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const { handlers, auth } = NextAuth({
  providers: [Google],
  session: { strategy: "jwt", maxAge: 365 * 24 * 60 * 60 }, // stay signed in on her phone
  callbacks: {
    signIn({ user }) {
      if (!allowed.length) return true;
      return !!user.email && allowed.includes(user.email.toLowerCase());
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
