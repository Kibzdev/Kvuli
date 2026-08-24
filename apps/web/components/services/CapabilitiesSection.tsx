import React from "react";
import type { Capability } from "@/types";

interface CapabilitiesSectionProps {
  capabilities: Capability[];
}

const CapabilitiesSection: React.FC<CapabilitiesSectionProps> = ({ capabilities }) => {
  return (
    <section className="py-16 px-6 md:px-12 lg:px-24 bg-gray-50">
      <h2 className="text-2xl font-semibold mb-8 text-center">Capabilities</h2>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {capabilities.map((cap) => (
          <div key={cap.id} className="border rounded-lg p-6 bg-white shadow">
            <h3 className="font-medium text-lg mb-2">{cap.title}</h3>
            <p className="text-gray-600">{cap.scope}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default CapabilitiesSection;
