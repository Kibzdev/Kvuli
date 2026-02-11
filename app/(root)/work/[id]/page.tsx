import React from 'react'
import WorkHero from '../../../../components/work/WorkHero'
import WorkHeaders from '../../../../components/work/WorkHeaders'
import ProblemStatement from '../../../../components/work/ProblemStatement'
import UiDesigns from '../../../../components/work/UiDesigns'
import Features from '../../../../components/work/FeaturesValue'
import Userflow from '../../../../components/work/Userflow'
import InformationArchitecture from '../../../../components/work/InformationArchitecture'
import KeyFeatures from '../../../../components/work/KeyFeatures'
import CtaForm from '../../../../components/work/CtaForm'
import ProjectFaq from '../../../../components/work/ProjectFaq'



const WorkDetails = () => {
  return (
    <div>
      <WorkHero/>
      <WorkHeaders/>
      <UiDesigns/>
      <ProblemStatement/>
      <Features/>
      <KeyFeatures/>
      <InformationArchitecture/>
      <Userflow/>
      <ProjectFaq/>
      <CtaForm/>
      
    </div>
  )
}

export default WorkDetails