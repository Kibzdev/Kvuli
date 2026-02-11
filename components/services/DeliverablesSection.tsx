import React from "react";
import type { Deliverable } from "@/types";

interface DeliverablesSectionProps {
  deliverables: Deliverable[];
}

const DeliverablesSection: React.FC<DeliverablesSectionProps> = ({ deliverables }) => {
  return (
    <section className="py-16 px-6 md:px-12 lg:px-24">
      <h2 className="text-2xl font-semibold mb-8 text-center">Service Deliverables</h2>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {deliverables.map((item) => (
          <div key={item.id} className="border rounded-lg p-6 bg-white shadow hover:shadow-lg transition">
            <h3 className="font-medium text-lg mb-2">{item.title}</h3>
            <p className="text-gray-600">{item.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default DeliverablesSection;
