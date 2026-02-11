"use client"
import React, { useState } from "react";
import type { FAQ } from "@/types";

interface FAQsSectionProps {
  faqs: FAQ[];
}

const FAQsSection: React.FC<FAQsSectionProps> = ({ faqs }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="py-16 px-6 md:px-12 lg:px-24">
      <h2 className="text-2xl font-semibold mb-8 text-center">FAQs</h2>
      <div className="space-y-4 max-w-3xl mx-auto">
        {faqs.map((faq, index) => (
          <div key={index} className="border rounded-lg bg-white shadow">
            <button
              className="w-full text-left p-4 flex justify-between items-center focus:outline-none"
              onClick={() => setOpenIndex(openIndex === index ? null : index)}
            >
              <span className="font-medium">{faq.question}</span>
              <span>{openIndex === index ? "−" : "+"}</span>
            </button>
            {openIndex === index && (
              <p className="p-4 text-gray-600 border-t">{faq.answer}</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export default FAQsSection;
