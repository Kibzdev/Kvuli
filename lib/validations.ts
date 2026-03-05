import {email, z } from 'zod';

export const signupSchema = z.object({
    firstName:z.string().min(3),
    companyName:z.string().min(3),
    email: z.string(),
    password:z.string().min(8),
});

export const signInSchema= z.object({
    email: z.string(),
    password: z.string().min(8),
})