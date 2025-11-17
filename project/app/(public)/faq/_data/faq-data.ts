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
        question: "What is IV therapy?",
        answer:
          "IV therapy is a medical treatment that delivers fluids, vitamins, minerals, and medications directly into the bloodstream through an intravenous line. This method bypasses the digestive system, allowing for 100% absorption of nutrients and immediate availability to the body's cells.",
      },
      {
        question: "Is IV therapy safe?",
        answer:
          "Yes, IV therapy is safe when administered by qualified medical professionals. At ACME, all our treatments are provided by licensed nurses and physicians who follow strict medical protocols. We use sterile equipment and pharmaceutical-grade nutrients to ensure your safety and comfort.",
      },
      {
        question: "How long does an IV therapy session take?",
        answer:
          "Most IV therapy sessions at ACME take between 45-60 minutes, depending on the specific treatment. Your first visit may take a bit longer as it includes an initial consultation with our medical staff to discuss your health history and wellness goals.",
      },
      {
        question: "How often should I receive IV therapy?",
        answer:
          "The frequency of IV therapy depends on your individual health needs and wellness goals. Some clients benefit from weekly sessions, while others may only need monthly treatments. During your consultation, our medical team will recommend a treatment schedule tailored to your specific situation.",
      },
    ],
  },
  {
    title: "Medical Concerns",
    items: [
      {
        question: "Are there any side effects of IV therapy?",
        answer:
          "Most people experience minimal to no side effects from IV therapy. Some individuals may experience slight discomfort at the injection site, a cooling sensation during the infusion, or rarely, minor bruising. Serious side effects are extremely rare when administered by qualified professionals like our team at ACME.",
      },
      {
        question: "Can anyone receive IV therapy?",
        answer:
          "While IV therapy is safe for most people, it may not be suitable for everyone. Individuals with certain medical conditions such as heart failure, kidney disease, or specific allergies may not be candidates for IV therapy. During your initial consultation, our medical team will review your health history to determine if IV therapy is appropriate for you.",
      },
      {
        question: "Will IV therapy interact with my medications?",
        answer:
          "Some medications may interact with certain components in IV therapies. It's important to provide our medical team with a complete list of all medications, supplements, and herbs you&apos;re taking during your consultation. Our physicians will review this information to ensure there are no potential interactions with your IV therapy.",
      },
      {
        question: "Do I need a doctor's referral for IV therapy?",
        answer:
          "No, you do not need a doctor's referral to receive IV therapy at ACME. However, all new clients must complete a health assessment and consultation with our medical team before beginning treatment to ensure IV therapy is appropriate for your health needs.",
      },
    ],
  },
  {
    title: "Treatment Options",
    items: [
      {
        question: "What types of IV therapies do you offer?",
        answer:
          "ACME offers a variety of IV therapy options including Energy Boost, Hydration Therapy, Immunity Boost, Recovery Plus, Beauty Glow, and more. Each therapy contains a specific blend of vitamins, minerals, and other nutrients designed to address different wellness goals. We also offer custom formulations based on your specific needs.",
      },
      {
        question: "Which IV therapy is right for me?",
        answer:
          "The best IV therapy for you depends on your specific health concerns and wellness goals. During your consultation, our medical team will discuss your needs and recommend the most appropriate treatment. For example, if you&apos;re feeling fatigued, our Energy Boost might be ideal, while our Immunity Boost is perfect for those looking to strengthen their immune system.",
      },
      {
        question: "Can I customize my IV therapy?",
        answer:
          "Yes, we offer customized IV therapies based on your specific health needs and wellness goals. Our medical team can adjust the components of your IV therapy or create a completely custom formulation. Additional add-ons such as extra vitamin C, B-complex vitamins, or glutathione are also available for most of our standard therapies.",
      },
      {
        question: "How quickly will I feel the effects of IV therapy?",
        answer:
          "Many clients report feeling the effects of IV therapy immediately or within a few hours of treatment. However, the timeline can vary depending on the specific therapy and your individual body chemistry. Some benefits, such as improved hydration, are often felt right away, while others, like enhanced immunity or increased energy, may develop over the next 24-48 hours.",
      },
    ],
  },
  {
    title: "Booking & Payment",
    items: [
      {
        question: "How do I book an appointment?",
        answer:
          "You can book an appointment through our website using our online booking system, by calling our clinic at (219) 213-9100, or by emailing support@acme.com. We recommend booking in advance to ensure availability, especially for weekend appointments.",
      },
      {
        question: "What should I do to prepare for my IV therapy session?",
        answer:
          "We recommend being well-hydrated before your appointment. Try to drink plenty of water in the hours leading up to your session. Eat a light meal or snack before coming in, and wear comfortable clothing with easy access to your arms. Please bring a list of any medications or supplements you&apos;re currently taking to your first appointment.",
      },
      {
        question: "Does insurance cover IV therapy?",
        answer:
          "Most health insurance plans do not cover elective IV therapy treatments. However, we recommend checking with your insurance provider as coverage can vary. ACME offers competitive pricing and package options to make our services more affordable. We accept HSA and FSA payments for eligible services.",
      },
      {
        question: "Do you offer package deals or memberships?",
        answer:
          "Yes, ACME offers several package options and membership plans that provide discounted rates on our IV therapies. Our packages typically include 5 or 10 sessions of your chosen therapy at a reduced rate. Memberships provide monthly treatments at a significant discount plus additional perks such as priority booking and complimentary add-ons.",
      },
    ],
  },
  {
    title: "Glutathione: The Body’s Master Antioxidant",
    items: [
      {
        question: "What is Glutathione and why is it important?",
        answer:
          "Glutathione is a powerful antioxidant made by your body that protects your cells, supports your immune system, and helps detoxify harmful substances. Often called the “master antioxidant,” it plays a major role in keeping you healthy and resilient.",
      },
      {
        question: "What are the benefits of Glutathione?",
        answer:
          "Fights Free Radicals: Glutathione helps neutralize free radicals that can damage cells and speed up aging or disease.\n\nBoosts Detox: It helps the liver remove toxins, heavy metals, and pollutants, making it essential for daily detox.\n\nSupports Immunity: Glutathione keeps your immune cells strong and ready to fight off infections and even cancer cells.\n\nPromotes Longevity: By protecting cells and supporting repair, glutathione plays a key role in aging well.",
      },
    ],
  },
  {
    title: "IV Vitamin Infusions vs. Oral Vitamins: What’s the Difference?",
    items: [
      {
        question: "Why choose IV vitamin infusions over oral vitamins?",
        answer:
          "Better Absorption: IV vitamins go straight into your bloodstream, bypassing the digestive system. That means your body can absorb more of them, more quickly.",
      },
      {
        question:
          "How quickly do IV vitamin infusions work compared to oral vitamins?",
        answer:
          "Fast Results: Because nutrients are delivered directly, you may feel the effects faster — especially helpful for people with digestive issues or nutrient deficiencies.",
      },
      {
        question: "Can IV vitamin infusions be customized?",
        answer:
          "Custom Dosing: IV therapy can be tailored to your exact needs, allowing for higher doses than you might tolerate orally.",
      },
      {
        question: "What benefits do people report from IV vitamin infusions?",
        answer:
          "Energy Boost: Many users report increased energy, mental clarity, and improved mood after infusions, thanks to key vitamins like B-complex and C.",
      },
      {
        question: "Do IV vitamin infusions support the immune system?",
        answer:
          "Immune Support: High-dose vitamin C infusions, in particular, may help strengthen the immune system.",
      },
      {
        question: "Are IV vitamin infusions used therapeutically?",
        answer:
          "Therapeutic Use: Some people use IV therapy to help manage chronic conditions like fatigue, fibromyalgia, or autoimmune issues.",
      },
    ],
  },
];
