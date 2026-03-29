"use server"
import { signIn } from "@/auth";
import { db } from "@/database/drizzle";
import { users } from "@/database/schema";
import { AuthCredentials } from "@/types"
import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";



export const signInWithCredentials = async (params: Pick<AuthCredentials, "email" | "password">) => {
    const { email, password } = params;

    try {
        const result = await signIn("credentials", {
            email,
            password,
            redirect: false,
        });
        if(result?.error) {
            return {success: false, error: result.error};
           }
           return {success: true};

    }catch(error){
        console.log(error, "SignIn Error");
        return {success: false, error: "SignIn Error"};
    }
}

export const  signUp = async (params: AuthCredentials) => {
  const { email, password, firstName,jobTitle } = params;


//check if user already exists

const existingUser = await db
  .select()
  .from(users)
  .where(eq(users.email, email))
  .limit(1);
if (existingUser.length > 0) {
  return {success: false, error: "User already exists"};    
}

const hashedPassword = await hash(password, 10);

try {
    await db.insert(users).values({
        email,
        password: hashedPassword,
        firstName,
        jobTitle,
    })
    // Optionally, you could auto-login the user after signup by calling signIn here
    await signInWithCredentials({email, password});
    return {success: true};
} catch(error){
    console.log(error, "Signup Error");
    return {success: false, error: "Signup Error"};

}

}