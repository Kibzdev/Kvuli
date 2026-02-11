import React, { ReactNode } from 'react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'

const Layout = ({ children}: {children: ReactNode}) => {
  return (
    <main>
      <div>
           <Navbar/>
        <div>{children}</div>
            <Footer/>
      </div>

    </main>
  )
}

export default Layout