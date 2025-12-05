/**
 * FAQ Data - SaaS Calculator App
 * 
 * Frequently asked questions about the calculator suite, subscriptions, and features.
 */

export interface FAQItem {
  question: string;
  answer: string;
}

export interface FAQCategory {
  title: string;
  items: FAQItem[];
}

export const faqCategories: FAQCategory[] = [
  {
    title: "General Questions",
    items: [
      {
        question: "What is CalcPro?",
        answer:
          "CalcPro is a professional calculator suite that provides accurate financial calculations for mortgages, loans, investments, and retirement planning. Our subscription-based platform offers powerful tools for businesses and individuals who need reliable financial calculations.",
      },
      {
        question: "How accurate are the calculations?",
        answer:
          "All our calculators use industry-standard formulas and are regularly tested for accuracy. We ensure precise results for mortgage payments, loan amortization, investment projections, and retirement planning calculations.",
      },
      {
        question: "Do I need to download any software?",
        answer:
          "No, CalcPro is a web-based application. You can access all calculators directly from your browser on any device - desktop, tablet, or mobile. No downloads or installations required.",
      },
      {
        question: "Can I use CalcPro on mobile devices?",
        answer:
          "Yes! CalcPro is fully responsive and works seamlessly on mobile devices, tablets, and desktops. You can access all calculators and features from anywhere.",
      },
    ],
  },
  {
    title: "Subscriptions & Pricing",
    items: [
      {
        question: "What subscription plans do you offer?",
        answer:
          "We offer three subscription tiers: Basic ($9.99/month), Pro ($29.99/month), and Enterprise ($99.99/month). Each plan includes different features, calculation limits, and export options. All plans include a 14-day free trial.",
      },
      {
        question: "Can I change my plan later?",
        answer:
          "Yes! You can upgrade or downgrade your subscription plan at any time. Changes will be reflected in your next billing cycle. Upgrades take effect immediately, while downgrades take effect at the end of your current billing period.",
      },
      {
        question: "What happens if I exceed my calculation limit?",
        answer:
          "If you exceed your monthly calculation limit, you'll need to wait until the next billing cycle or upgrade to a higher tier. Enterprise plans have unlimited calculations. We'll notify you when you're approaching your limit.",
      },
      {
        question: "Do you offer refunds?",
        answer:
          "We offer a 14-day money-back guarantee. If you're not satisfied with CalcPro, contact us within 14 days of your purchase for a full refund. After the trial period, refunds are handled on a case-by-case basis.",
      },
      {
        question: "Can I cancel anytime?",
        answer:
          "Yes, you can cancel your subscription at any time from your account settings. Your access will continue until the end of your current billing period. No cancellation fees apply.",
      },
      {
        question: "Is there a free trial?",
        answer:
          "Yes! All plans come with a 14-day free trial. No credit card required to start your trial. You'll have full access to all features during the trial period.",
      },
    ],
  },
  {
    title: "Features & Usage",
    items: [
      {
        question: "What calculator types are available?",
        answer:
          "CalcPro offers four main calculator types: Mortgage Calculator (free for all users), Loan Calculator (Basic tier and above), Investment Calculator (Pro tier and above), and Retirement Calculator (Enterprise tier only). Enterprise plans also include custom calculator capabilities.",
      },
      {
        question: "Can I export my calculations?",
        answer:
          "Yes! Basic plans can export to PDF. Pro plans support PDF, Excel, and CSV exports. Enterprise plans include all export formats plus API access for programmatic exports.",
      },
      {
        question: "Is my calculation data stored?",
        answer:
          "Yes, we store your calculation history so you can access it later. Your data is encrypted and secure. You can view your calculation history in your account dashboard and export it at any time.",
      },
      {
        question: "Can I share calculations with others?",
        answer:
          "Yes, you can export your calculations and share them via email or download. Enterprise plans also include API access for integrating calculations into your own applications.",
      },
      {
        question: "Do you offer API access?",
        answer:
          "API access is available for Pro and Enterprise plans. Our RESTful API allows you to integrate calculator functionality into your own applications and workflows. Check our API documentation for details.",
      },
    ],
  },
  {
    title: "Payment & Billing",
    items: [
      {
        question: "What payment methods do you accept?",
        answer:
          "We accept all major credit cards, debit cards, and ACH transfers through our secure payment processor (Stripe). All payments are processed securely and encrypted.",
      },
      {
        question: "How does billing work?",
        answer:
          "Subscriptions are billed monthly on the same date you signed up. You'll receive an email receipt for each payment. You can view your billing history and update your payment method in your account settings.",
      },
      {
        question: "What happens if my payment fails?",
        answer:
          "If a payment fails, we'll notify you via email. You'll have a grace period to update your payment method. If payment isn't updated, your subscription will be paused until payment is successful.",
      },
      {
        question: "Can I get an invoice for my subscription?",
        answer:
          "Yes, you can download invoices from your account dashboard. All payments are automatically documented, and you'll receive email receipts for each transaction.",
      },
    ],
  },
  {
    title: "Security & Privacy",
    items: [
      {
        question: "Is my data secure?",
        answer:
          "Yes, we take security seriously. All data is encrypted in transit and at rest. We use industry-standard security practices and regularly audit our systems. Your calculation data is private and never shared with third parties.",
      },
      {
        question: "What data do you collect?",
        answer:
          "We collect only the data necessary to provide our service: your account information, subscription details, and calculation history. We never sell your data to third parties. See our Privacy Policy for full details.",
      },
      {
        question: "Can I delete my account and data?",
        answer:
          "Yes, you can delete your account at any time from your account settings. This will permanently delete all your data, including calculation history. This action cannot be undone.",
      },
    ],
  },
  {
    title: "Support & Help",
    items: [
      {
        question: "What support options are available?",
        answer:
          "Basic plans include email support. Pro plans include priority email support with faster response times. Enterprise plans include dedicated support with direct access to our team.",
      },
      {
        question: "How do I contact support?",
        answer:
          "You can contact our support team via email at support@calcpro.com or through the contact form on our website. Pro and Enterprise customers can also access priority support channels.",
      },
      {
        question: "Do you offer training or documentation?",
        answer:
          "Yes, we provide comprehensive documentation and guides for all calculators. Enterprise customers also receive personalized training sessions to help your team get the most out of CalcPro.",
      },
    ],
  },
];
