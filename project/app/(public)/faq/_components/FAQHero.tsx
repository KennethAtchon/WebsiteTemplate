import { HelpCircle, Search, Clock } from "lucide-react";
import { Badge } from '@/shared/components/ui/badge';

const HERO_CONTENT = {
  BADGE_TEXT: "Help Center",
  TITLE: "Frequently Asked Questions",
  DESCRIPTION: "Find answers to common questions about our IV therapy services, booking process, and what to expect during your appointment.",
} as const;

const FAQ_FEATURES = [
  { icon: Search, label: "Search FAQs" },
  { icon: Clock, label: "24/7 Support" },
  { icon: HelpCircle, label: "Expert Answers" },
] as const;

export default function FAQHero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-teal-50/90 via-white/80 to-blue-50/90 py-16 md:py-24">
      <div className="absolute inset-0 bg-white/60"></div>
      <div className="container relative">
        <div className="mx-auto max-w-4xl text-center">
          <Badge variant="secondary" className="bg-teal-100 text-teal-800 hover:bg-teal-200 px-4 py-2 mb-6">
            <HelpCircle className="w-4 h-4 mr-2" />
            {HERO_CONTENT.BADGE_TEXT}
          </Badge>

          <h1 className="text-5xl font-bold tracking-tight text-gray-900 md:text-6xl lg:text-7xl leading-tight">
            Frequently Asked{" "}
            <span className="bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
              Questions
            </span>
          </h1>

          <p className="mt-6 text-xl text-gray-700 max-w-2xl mx-auto leading-relaxed">
            {HERO_CONTENT.DESCRIPTION}
          </p>

          <div className="mt-8 flex items-center justify-center gap-8 text-sm text-gray-600">
            {FAQ_FEATURES.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2">
                <Icon className="w-5 h-5 text-teal-600" />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
