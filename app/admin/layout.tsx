import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import React from 'react'
import '@/styles/admin.css'
import Sidebar from '@/components/admin/Sidebar';
import Header from '@/components/admin/Header';

const Layout = async ({children}: {children: React.ReactNode}) => {
    const session = await auth();

    if(!session) redirect("/sign-in")


  return (
    <main className="flex min-h-screen w-full flex-row">
     <Sidebar session={session}/>
      <div className="admin-container xs:p-10 bg-surface">
       <Header session={session}/>
        {children}
      </div>
    </main>
  )
}

export default Layout
