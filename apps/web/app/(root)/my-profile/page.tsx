import { Button } from '@/components/ui/button';
import { signOut } from 'next-auth/react';
import React from 'react'

const Page = () => {
  return (
    <>
    <form action={async ()=>{
      'use server';

       await signOut()
    }}>
      <Button>Logout</Button>
    </form>
    </>
      
    
  )
}

export default Page;
