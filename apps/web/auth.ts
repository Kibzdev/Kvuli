import NextAuth, { User} from "next-auth"
import { compare } from "bcryptjs";
import CredentialsProvider from "next-auth/providers/credentials"
import { getDb, users } from "@kvuli/database";
import { eq } from "drizzle-orm";

const db = getDb();
 
export const { handlers, signIn, signOut, auth } = NextAuth({
  session : {
    strategy: "jwt",
  },
  providers: [CredentialsProvider  ({
    async authorize(credentials, req) {
      if (!credentials?.email || !credentials.password) {
      return null;
      }

      const user = await db
        .select()
        .from(users)
        .where(eq(users.email, credentials.email.toString()))
        .limit(1);
        
        if (user.length === 0) {
          return null;
        }
      
        const isPasswordValid = await compare(credentials.password.toString(), user[0].password);

        if (!isPasswordValid) {
          return null;
        }
    
        return {
          id: user[0].id.toString(),
          email: user[0].email,
          name: user[0].firstName,
          role: user[0].role,
        } as User;
    }
  })
],

pages: {
  signIn: "/auth/signin",
},
callbacks: {
  async jwt({token, user}) {
    if (user) {
      token.id = user.id;
      token.email = user.email;
      token.name = user.name;
      token.role = user.role;
    }

    return token;
  },
  async session({ session, token }) {
    if (session.user) {
      session.user.id = token.id as string;
      session.user.name = token.name as string;
      session.user.role = token.role as User["role"];
    }
    return session;
  }
}
})