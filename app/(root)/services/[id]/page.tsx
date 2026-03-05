import { notFound } from "next/navigation";
import ServiceHero from "@/components/services/ServiceHero";
import CapabilitiesSection from "@/components/services/CapabilitiesSection";
import DeliverablesSection from "@/components/services/DeliverablesSection";
import EngagementModelsSection from "@/components/services/EngagementModelsSection";
import FAQsSection from "@/components/services/FAQsSection";
import { SERVICE_SPECS } from '../../../../constants/services';


interface ServicePageProps {
  params: { id: string };
}

export default function ServicePage({ params }: ServicePageProps) {
  const service = SERVICE_SPECS.find((s) => s.id === params.id);
  if (!service) notFound();

  return (
    <main>
      <ServiceHero
        title={service.title}
        positioning={service.positioning}
        ctaLabel={service.cta.label}
        ctaHref={service.cta.href}
        backgroundImage={`/images/services/${service.id}.jpg`}
      />

      <CapabilitiesSection capabilities={service.capabilities} />
      <DeliverablesSection deliverables={service.deliverables} />
      <EngagementModelsSection engagementModels={service.engagementModels} />
      <FAQsSection faqs={service.faqs} />
    </main>
  );
}
