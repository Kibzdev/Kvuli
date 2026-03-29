import { Session } from 'next-auth'
import React from 'react'

const Header = ({session}: {session: Session}) => {
  return (
    <header className="admin-header">
    <div>
        <h2 className='text-2xl font-semibold text-primary/80'>{session?.user?.name}</h2>
        <p className='text base text-slate-500'>Manage the Kvuli Agency from Here</p>
    </div>
    <p>Search</p>
    </header>
  )
}

export default Header
