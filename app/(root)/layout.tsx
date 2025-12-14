import React, { ReactNode } from 'react'

const Layout = ({ children}: {children: ReactNode}) => {
  return (
    <main>
      <div>
        <div>{children}</div>
      </div>

    </main>
  )
}

export default Layout