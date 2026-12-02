import React from 'react'
import Hero from '../../components/hero/Hero'
import WorkShowcase from '../../components/work/WorkShowcase'
import { getDb, users } from '@kvuli/database'

const Home = async() => {
  const result = await getDb().select().from(users);

  console.log(JSON.stringify(result, null, 2))
  return (
    <div>
      <Hero/>
      <WorkShowcase/>
    </div>
  )
}

export default Home