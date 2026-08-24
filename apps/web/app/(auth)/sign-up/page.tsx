"use client"


import AuthForm from '@/components/AuthForm'
import { signUp } from '@/lib/actions/auth'
import { signupSchema } from '@/lib/validations'

import React from 'react'

const SignUp = () => {
  return (
 <AuthForm 
        type="SIGN_UP"
        schema={signupSchema}
        defaultValues={{ 
          firstName: "",
          email:"", 
          password:"",
          jobTitle: "",
         }}
       onSubmit={signUp}
    />
  )
}

export default SignUp