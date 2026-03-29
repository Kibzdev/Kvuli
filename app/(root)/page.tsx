import React from 'react'
import Hero from '../../components/hero/Hero'
import WorkShowcase from '../../components/work/WorkShowcase'
import { db } from '@/database/drizzle'
import { users } from '@/database/schema'

const Home = async() => {
  const result = await db.select().from(users);

  console.log(JSON.stringify(result, null, 2))
  return (
    <div>
      <Hero/>
      <WorkShowcase/>
    </div>
  )
}

export default Home