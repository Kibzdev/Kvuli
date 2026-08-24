import React, { ReactNode } from 'react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'

const Layout = async({ children}: {children: ReactNode}) => {
  const session = await auth();
  if (!session) redirect("/sign-in")

  return (
    <main className='root-container'>
      <div className="mx-auto max-w-7xl">
           <Navbar session={session}/>
        <div>{children}</div>
            <Footer/>
      </div>

    </main>
  )
}

export default Layout