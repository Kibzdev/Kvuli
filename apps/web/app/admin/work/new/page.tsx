import { Button } from '@/components/ui/button'
import Link from 'next/link'
import React from 'react'
import NewProjectForm from '../../forms/NewProjectForm'

const page = () => {
  return (
    <>
      <Button  variant={'secondary'}asChild  className="back-btn">
        <Link href="/admin/projects">
          Back to Projects
        </Link>
      </Button>
      <section className="w-full max-w-2xl">
      <div>
        <NewProjectForm/>
      </div>
      </section>
    </>
  )
}

export default page
