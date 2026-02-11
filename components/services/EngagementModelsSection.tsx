import React from "react";
import type { EngagementModel } from "@/types";

interface EngagementModelsSectionProps {
  engagementModels: EngagementModel[];
}

const EngagementModelsSection: React.FC<EngagementModelsSectionProps> = ({ engagementModels }) => {
  return (
    <section className="py-16 px-6 md:px-12 lg:px-24 bg-gray-50">
      <h2 className="text-2xl font-semibold mb-8 text-center">Engagement Models</h2>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {engagementModels.map((model) => (
          <div key={model.id} className="border rounded-lg p-6 bg-white shadow hover:shadow-lg transition">
            <h3 className="font-medium text-lg mb-2">{model.title}</h3>
            <p className="text-gray-600">{model.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default EngagementModelsSection;
