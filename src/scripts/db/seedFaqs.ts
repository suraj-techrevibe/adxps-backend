import mongoose from "mongoose";

import { config } from "../../constants/config";
import { ContentScopeEnum } from "../../lib/enums";
import { faqModel } from "../../models";

const FAQ_SEEDS = [
  {
    scope: ContentScopeEnum.CORE,
    items: [
      [
        "1",
        "How do I get started with your services?",
        "You can reach out to us via phone, email, or visit our office. Our team will assess your needs and recommend the best service options.",
      ],
      [
        "2",
        "Are your services available online?",
        "Yes! Many of our services, including consultancy, travel bookings, IT support, and tax filing, can be accessed remotely. We use digital tools to ensure convenience and efficiency, no matter where you're located.",
      ],
      [
        "3",
        "Do you offer packages or discounts for combined services?",
        "Yes, we offer customized packages and discounted rates for clients who use multiple services. Contact us for a personalized quote.",
      ],
      [
        "4",
        "What are your service charges?",
        "Our pricing varies depending on the service. Some consultations (like initial study/work abroad advice) are free, while others have a fixed or project-based fee. For remittance, we charge a small service fee depending on the amount and destination. Contact us for a transparent, no-obligation quote.",
      ],
      [
        "5",
        "How do I stay updated about your offers and new services?",
        "You can follow us on social media, subscribe to our newsletter, or visit our website for the latest updates. We regularly share news, promotions, updates, and special discounts for our valued clients.",
      ],
    ],
  },
  {
    scope: ContentScopeEnum.TRAVEL,
    items: [
      [
        "1",
        "How do I book a flight through your website?",
        "Simply fill out our online booking request form with your travel details. Our expert agents will review your request and contact you with the best flight options.",
      ],
      [
        "2",
        "How will I receive my flight ticket?",
        "After you confirm your booking with our agent, we will issue your flight ticket and email it to you along with your itinerary.",
      ],
      [
        "3",
        "How do I request a travel package?",
        "Browse our sample packages or describe your desired destination and preferences in our booking form. Our team will customize a package for you and follow up with options and pricing.",
      ],
      [
        "4",
        "Do I need to create an account to book?",
        "No account is needed. Just fill out our form — one of our travel experts will contact you directly to finalize your booking.",
      ],
      [
        "5",
        "When do I make payment?",
        "Payment is made only after you approve the travel options we send you. We will provide payment instructions once your booking is confirmed.",
      ],
    ],
  },
  {
    scope: ContentScopeEnum.CONSULT,
    items: [
      [
        "1",
        "What services do you offer?",
        "We offer a wide range of services including university and college admissions, education and migration counselling, Professional Year programs, and PTE preparation. We also assist with student and work visas, as well as health cover.",
      ],
      [
        "2",
        "How much do your consultancy services cost?",
        "Many of our services, including education counselling, are offered free of charge. Costs may apply for visa processing, test prep classes, or specific documentation support. We'll always be transparent about any fees involved.",
      ],
      [
        "3",
        "What are our work process?",
        "With our strong network and social media presence, we effectively connect with students, sharing updates on education and migration. We organize seminars and meet programs with educational providers, facilitating valuable connections.",
      ],
      [
        "4",
        "Can you help me choose the right university or course?",
        "Absolutely. Our education counsellors work closely with you to understand your goals, interests, and budget to recommend the best-suited universities and courses in Australia or other countries.",
      ],
      [
        "5",
        "Do you provide PTE preparation classes?",
        "Yes, we offer tailored PTE preparation classes with expert trainers to help you improve your scores and meet visa or admission requirements.",
      ],
    ],
  },
  {
    scope: ContentScopeEnum.EVENT,
    items: [
      [
        "1",
        "How can I book tickets for an event?",
        "Simply browse through our events, select your preferred one and proceed to fill the ticket booking form.",
      ],
      [
        "2",
        "Can I cancel or refund my ticket?",
        "Refund and cancellation policies vary depending on the event organizer. Please check the event’s terms before booking.",
      ],
      [
        "3",
        "Can I transfer my ticket to someone else?",
        "Some event organizers allow ticket transfers, while others don’t. Please check the event policy before booking.",
      ],
      [
        "4",
        "Do I need to carry an ID proof to the event?",
        "Yes, for security reasons, some events may require you to carry a valid photo ID along with your ticket.",
      ],
      [
        "5",
        "What happens if the event is postponed or canceled?",
        "In case of postponement, your ticket remains valid for the new date. If the event is canceled, you will receive a full refund as per the organizer’s refund policy.",
      ],
    ],
  },
  {
    scope: ContentScopeEnum.TAXATION,
    items: [
      [
        "1",
        "Who can use your tax-return service?",
        "Our services are available for individuals, freelancers, small business owners, and anyone who needs help filing their taxes. Whether your tax situation is simple or complex, we’re here to assist.",
      ],
      [
        "2",
        "How much do your services cost?",
        "Pricing depends on the complexity of your tax return. We offer transparent, upfront pricing with no hidden fees—contact us for a free consultation or quote.",
      ],
      [
        "3",
        "What documents do I need to get started?",
        "You’ll typically need identification, income statements (like W-2 or 1099 forms), and any documents related to deductions or credits (like expenses, tuition, or mortgage interest). We’ll provide a checklist to make it easy.",
      ],
      [
        "4",
        "How long does it take to process my tax return?",
        "Most returns are completed within 2–5 business days after receiving all necessary documents. Complex cases may take slightly longer, but we’ll keep you updated every step of the way.",
      ],
      [
        "5",
        "Is my personal information safe with you?",
        "Yes, your information is handled with strict confidentiality. We follow professional standards to protect your privacy and ensure your data is only used for preparing your return.",
      ],
    ],
  },
] as const;

async function seedFaqs() {
  await mongoose.connect(config.mongoose.url);
  for (const group of FAQ_SEEDS) {
    for (const [index, [legacyId, question, answer]] of group.items.entries()) {
      await faqModel.findOneAndUpdate(
        { scope: group.scope, legacyId, isDeleted: { $ne: true } },
        {
          $set: {
            scope: group.scope,
            legacyId,
            question,
            answer,
            sortOrder: index,
            isPublished: true,
          },
          $setOnInsert: { isDeleted: false },
        },
        { upsert: true, new: true }
      );
    }
  }
  console.log(
    `Seeded ${FAQ_SEEDS.reduce((total, group) => total + group.items.length, 0)} FAQs.`
  );
  await mongoose.connection.close();
}

seedFaqs().catch(async (error) => {
  console.error("FAQ seeding failed:", error);
  await mongoose.connection.close();
  process.exitCode = 1;
});
