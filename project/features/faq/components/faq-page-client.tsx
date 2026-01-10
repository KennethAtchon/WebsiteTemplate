"use client";

import { useState } from "react";
import { faqCategories, type FAQCategory } from "@/features/faq/data/faq-data";
import FAQCategories from "@/features/faq/components/faq-categories";
import FAQSearch from "@/features/faq/components/faq-search";

const filterFAQsBySearchTerm = (searchTerm: string): FAQCategory[] => {
  if (!searchTerm) {
    return faqCategories;
  }

  const lowerSearchTerm = searchTerm.toLowerCase();

  return faqCategories
    .map((category: FAQCategory) => ({
      ...category,
      items: category.items.filter(
        (item) =>
          item.question.toLowerCase().includes(lowerSearchTerm) ||
          item.answer.toLowerCase().includes(lowerSearchTerm)
      ),
    }))
    .filter((category: FAQCategory) => category.items.length > 0);
};

export default function FAQPageClient() {
  const [filteredFAQs, setFilteredFAQs] = useState(faqCategories);

  const handleSearch = (searchTerm: string) => {
    const filtered = filterFAQsBySearchTerm(searchTerm);
    setFilteredFAQs(filtered);
  };

  return (
    <section className="bg-gradient-to-br from-gray-50 to-white py-16 md:py-24">
      <div className="container">
        <FAQSearch onSearch={handleSearch} />
        <FAQCategories categories={filteredFAQs} />
      </div>
    </section>
  );
}
