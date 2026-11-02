import mongoose from "mongoose";

import { config } from "../../constants/config";
import { siteContentModel } from "../../models";
import { ContentScopeEnum, SiteContentTypeEnum } from "../../lib/enums";

const phone = "0290598258";
const mobile = "+61451618045";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function a(href: string, text: string): string {
  return `<a href="${esc(href)}">${esc(text)}</a>`;
}

function p(s: string): string {
  return `<p>${s}</p>`;
}

function h1(s: string): string {
  return `<h1>${s}</h1>`;
}

function h3(s: string): string {
  return `<h3>${s}</h3>`;
}

function h4(s: string): string {
  return `<h4>${s}</h4>`;
}

function hr(): string {
  return `<hr/>`;
}

function sectionHeading(n: string, title: string): string {
  return `${h3(n + ". " + title)} ${hr()}`;
}

function ul(items: string[]): string {
  return `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
}

function ol(items: string[]): string {
  return `<ol>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`.replace(
    "<ul>",
    "<ol>"
  );
}

function table(headers: string[], rows: string[][]): string {
  return `<table><thead><tr>${headers
    .map((h) => `<th>${esc(h)}</th>`)
    .join(
      ""
    )}</tr></thead><tbody>${rows
    .map(
      (r) =>
        `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`
    )
    .join("")}</tbody></table>`;
}

function contactBlock(email: string, phoneLabel = phone, mobileLabel = mobile, extra?: string): string {
  const items = [
    `<li>Phone: ${a("tel:" + phoneLabel, phoneLabel)}</li>`,
    `<li>Mobile: ${a("tel:" + mobileLabel, mobileLabel)}</li>`,
    `<li>Email: ${a("mailto:" + email, email)}</li>`,
  ];
  if (extra) items.push(...extra);
  return ul(items);
}

// =============================================================
// CORE (adxps.com.au) policies
// =============================================================

function corePrivacy(): string {
  const brands = table(
    ["Core brands (controllers)", "Trading names", "Key activities"],
    [
      ["AD Travels and Tours", "AD Travels", "Travel agency, ticketing, tours"],
      ["AD Consult Services", "AD Consult", "Education, migration &amp; career advice"],
      ["AD Taxation", "AD Tax", "Tax return preparation &amp; bookkeeping"],
      ["AD Entertainments", "AD Events", "Event management &amp; media production"],
    ]
  );
  return `
${h1("Privacy Policy")}
${p("We use your personal data to provide and improve the service. By using the service, you agree to the collection and use of information in accordance with this privacy policy.")}
${p("Effective Date: January 01, 2023")}
<div class="section">
${sectionHeading("1", "Who We Are")}
${p("AD Express operates a group of Australian businesses and websites under the primary domain adxps.com.au, including:")}
${brands}
${p(`We also partner with AD Remit, TechRevibe Solutions, Global Consult Parramatta, Delighted Tours &amp; Travels, Expert Business &amp; Taxation Advisory and English Firm Parramatta (collectively 'Partner Businesses').`)}
${p(`All references to 'Services' in this policy include any product, consultation, booking, event or digital content delivered by the brands or Partner Businesses through ${a("https://www.adxps.com.au", "adxps.com.au")}.`)}
</div>
<div class="section">
${sectionHeading("2", "The Personal Information We Collect")}
${p("We may collect the following personal information depending on your use of our services:")}
${ul([
  "Identity &amp; contact",
  "Travel documents",
  "Financial &amp; tax",
  "Remittance / AML-CTF data",
  "Education &amp; employment",
  "Event &amp; media",
  "Technical",
  "Sensitive information (with consent or where permitted by law).",
])}
</div>
<div class="section">
${sectionHeading("3", "How We Collect It")}
${p("We collect information through:")}
${ul([
  "Online forms and bookings",
  "Phone, email, chat, social media",
  "In-person visits",
  "Third-party referrals",
  "Public records and verification services",
  "Website analytics",
])}
</div>
<div class="section">
${sectionHeading("4", "Why We Collect &amp; Use Information")}
${p("We use your data to:")}
${ul([
  "Provide and manage bookings and consultations",
  "Verify identity and comply with laws",
  "Process payments and prevent fraud",
  "Conduct marketing (with opt-out)",
  "Improve website performance",
])}
</div>
<div class="section">
${sectionHeading("5", "Disclosure To Third Parties")}
${p("We share information with service providers, government bodies, Partner Businesses, payment processors, IT vendors, advisers, and legal entities as required. We do not sell or rent personal data.")}
</div>
<div class="section">
${sectionHeading("6", "Overseas Transfers")}
${p("Some data may be processed in countries including Nepal, New Zealand, Singapore, the US, and EU. We use legal and security measures to ensure compliance.")}
</div>
<div class="section">
${sectionHeading("7", "Direct Marketing &amp; Analytics")}
${p("We may send you relevant marketing with an opt-out option. Analytics tools like Google Analytics and Meta Pixels are used.")}
</div>
<div class="section">
${sectionHeading("8", "Data Security &amp; Retention")}
${p("We use encryption, secure storage, and staff training. Retention periods vary:")}
${ul([
  "Tax files: 7 years",
  "Travel records: 3 years",
  "Remittance: 7 years",
  "Event media: 2 years or upon request",
])}
</div>
<div class="section">
${sectionHeading("9", "Access, Correction &amp; Portability")}
${p("You can request access or correction of your data by emailing " + a("mailto:info@adxps.com.au", "info@adxps.com.au") + ". We respond within 30 days.")}
</div>
<div class="section">
${sectionHeading("10", "Complaints Handling")}
${p(`For any inquiries or concerns, please contact us at ${a("mailto:info@adxps.com.au", "info@adxps.com.au")} or reach out to our office directly. If your matter remains unresolved, you may escalate it to the Office of the Australian Information Commissioner (OAIC) by visiting ${a("https://oaic.gov.au", "oaic.gov.au")}.`)}
</div>
<div class="section">
${sectionHeading("11", "Children's Information")}
${p("We require parental consent to collect data from children under 15.")}
</div>
<div class="section">
${sectionHeading("12", "Changes To This Policy")}
${p(`We review this policy annually. Updates are published on ${a("https://www.adxps.com.au/privacy-policy", "adxps.com.au/privacy-policy")}.`)}
</div>
<div class="section">
${sectionHeading("13", "Contact Us")}
${p("If you have any questions regarding these privacy polices, please contact us:")}
${contactBlock("info@adxps.com.au")}
</div>
`;
}

function coreTerms(): string {
  const brands = table(
    ["Core brands", "Trading names", "Key activities"],
    [
      ["AD Travels and Tours", "AD Travels", "Travel agency, ticketing, tours"],
      ["AD Consult Services", "AD Consult", "Education, migration &amp; career advice"],
      ["AD Taxation", "AD Tax", "Tax return preparation &amp; bookkeeping"],
      ["AD Entertainments", "AD Events", "Event management &amp; media production"],
    ]
  );
  return `
${h1("Terms of Service")}
${p("Our terms of service outline the rules and guidelines for using AD Express Services. By accessing or using our platform, you agree to comply with these terms, which govern your relationship with us and ensure a safe and fair experience for all users.")}
<div class="section">
${sectionHeading("1", "Overview")}
${p("These terms of services govern your access to and use of the services, bookings, consultations, and content provided by AD EXPRESS SERVICES PTY LTD and its related brands via adxps.com.au or at our physical locations. By using our services, you agree to these terms and our privacy policy.")}
</div>
<div class="section">
${sectionHeading("2", "Our Brands and Services")}
${p("AD Express operates through the following brands and services:")}
${brands}
${p("We also work with Partner Businesses, including AD Remit, TechRevibe Solutions, Global Consult Parramatta, Delighted Tours &amp; Travels, Expert Business and Taxation Advisory, and English Firm Parramatta.")}
</div>
<div class="section">
${sectionHeading("3", "Eligibility")}
${p("To use our services, you must:")}
${ul([
  "Be at least 18 years of age (or have guardian consent where applicable)",
  "Provide accurate, complete and lawful information",
  "Not use our services for any illegal or unauthorized purpose",
])}
</div>
<div class="section">
${sectionHeading("4", "Booking, Payment and Cancellations")}
${h4("Travel &amp; Tours")}
${ul([
  "Prices are subject to change based on airline or third-party rates.",
  "Full payment or a non-refundable deposit may be required to confirm bookings.",
  "Cancellation fees may apply as per airline and tour operator policies.",
])}
${h4("Taxation Services")}
${ul([
  "All tax return lodgements are subject to ATO verification.",
  "Clients are responsible for the accuracy of the financial documents they submit.",
  "Refunds are not guaranteed and depend on ATO assessment.",
])}
${h4("Education &amp; Migration")}
${ul([
  "Visa advice is based on current Australian migration laws and regulations, which are subject to change.",
  "We are not responsible for decisions made by immigration authorities",
])}
${h4("Events &amp; Media")}
${ul([
  "A 50% deposit may be required to secure event services.",
  "Content created (photos, videos) may be used in our portfolio or social channels, unless you opt out in writing.",
])}
</div>
<div class="section">
${sectionHeading("5", "Use of Website")}
${p("You agree not to:")}
${ul([
  "Attempt to gain unauthorized access to our systems",
  "Post or transmit any harmful code, viruses or unlawful content",
  "Use the website for fraudulent or misleading purposes",
])}
${p("We may block access or take legal action in the event of misuse.")}
</div>
<div class="section">
${sectionHeading("6", "Intellectual Property")}
${p("All content, branding, designs, media and documents on adxps.com.au are the intellectual property of AD Express or our licensors, unless stated otherwise. You may not reproduce, copy or use our materials without written consent.")}
</div>
<div class="section">
${sectionHeading("7", "Limitation of Liability")}
${p("To the maximum extent permitted by law:")}
${ul([
  "We do not guarantee uninterrupted access to our services or website.",
  "AD Express is not liable for any indirect, incidental, or consequential damages, including missed flights, declined visas, delayed tax refunds, or event cancellations caused by third parties.",
])}
${p("Our liability is limited to the resupply of services or refund of fees paid.")}
</div>
<div class="section">
${sectionHeading("8", "Third Party Services")}
${p("We are not responsible for services provided by airlines, visa offices, the ATO, educational institutions, venues, or payment providers. Any disputes should be directed to the relevant provider.")}
</div>
<div class="section">
${sectionHeading("9", "Privacy")}
${p("Your use of our services is also governed by our Privacy Policy, which outlines how we collect, use, and protect your data. Visit adxps.com.au/privacy-policy to learn more.")}
</div>
<div class="section">
${sectionHeading("10", "Termination")}
${p("We reserve the right to suspend or terminate your access to services if:")}
${ul([
  "You breach these Terms",
  "We suspect fraud or illegal activity",
  "Required by law or government directive",
])}
${p("Our liability is limited to the resupply of services or refund of fees paid.")}
</div>
<div class="section">
${sectionHeading("11", "Amendments")}
${p("We reserve the right to update these terms of services at any time without prior notice. By continuing to use this site after any changes are made, you agree to be bound by the revised terms of services.")}
</div>
<div class="section">
${sectionHeading("12", "Governing Law")}
${p("These terms are governed by the laws of New South Wales, Australia. Any disputes will be handled in courts located in NSW.")}
</div>
<div class="section">
${sectionHeading("13", "Contact Us")}
${p("If you have any questions regarding these terms of services, please contact us:")}
${contactBlock("info@adxps.com.au")}
</div>
`;
}

// =============================================================
// TRAVEL (travel.adxps.com.au) policies
// =============================================================

function travelPrivacy(): string {
  return `
${h1("Privacy Policy")}
${p("We use your personal data to provide and improve the service. By using the service, you agree to the collection and use of information in accordance with this privacy policy.")}
${p("Effective Date: January 01, 2023")}
<div class="section">
${sectionHeading("1", "Introduction")}
${p(`AD Travel and Tours ('we', 'our', or 'us') is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your information when you visit our website (https://travel.adxps.com.au) and engage with our travel services. By accessing our website, you agree to the collection and use of information in accordance with this Privacy Policy.`)}
</div>
<div class="section">
${sectionHeading("2", "Information We Collect")}
${p("We may collect the following types of personal information:")}
${ul([
  "Name, email address, phone number",
  "Passport and travel-related identification",
  "Payment and billing information",
  "Travel preferences and history",
  "Usage data from our website including cookies and IP address",
])}
</div>
${p("We collect personal information through various means, including:")}
${ul(["Booking forms on our website", "Direct communication with our staffs", "Inquiry forms", "Cookies and analytics tools"])}
</div>
<div class="section">
${sectionHeading("4", "Use of Information")}
${p("We use personal information for:")}
${ul([
  "Process travel bookings",
  "Respond to inquiries",
  "Improve customer service",
  "Send promotional offers (only with your consent)",
  "Comply with legal obligations.",
])}
${p("We will not use or share your data for other purposes without consent or legal obligation.")}
</div>
<div class="section">
${sectionHeading("5", "Disclosure to Third Parties")}
${p("We may share your information with:")}
${ul([
  "Travel partners and service providers (e.g. airlines, hotels)",
  "IT and data processing services",
  "Legal authorities if required by law",
])}
${p("We ensure that all third parties comply with relevant privacy standards.")}
</div>
<div class="section">${sectionHeading("6", "Data Security")}
${p("We take reasonable steps to protect your personal information from misuse, interference, loss, unauthorized access, modification or disclosure using secure systems and procedures.")}
</div>
<div class="section">${sectionHeading("7", "International Data Transfer")}
${p("In some cases, your information may be disclosed to travel service providers located overseas. We ensure that such providers are subject to privacy obligations consistent with Australian standards.")}
</div>
<div class="section">${sectionHeading("8", "Your Rights")}
${p("You have the right to:")}
${ul([
  "Access your personal information",
  "Request corrections",
  "Withdraw consent (where applicable)",
  "Lodge a complaint if you feel your privacy has been violated",
])}
</div>
<div class="section">${sectionHeading("9", "Cookies")}
${p("We use cookies to enhance your user experience, analyze site usage, and assist with our marketing efforts. You can choose to accept or decline cookies via your browser settings.")}
</div>
<div class="section">${sectionHeading("10", "Changes to This Policy")}
${p("We may update this Privacy Policy from time to time. Changes will be posted on our website. Continued use of our website after changes indicates your agreement with the updated policy.")}
</div>
<div class="section">${sectionHeading("11", "Contact Us")}
${p("If you have any questions regarding these privacy polices, please contact us:")}
${contactBlock("travel@adxps.com.au")}
</div>
`;
}

function travelTerms(): string {
  return `
${h1("Terms of Service")}
${p("Our terms of service outline the rules and guidelines for using AD Travel &amp; Tours. By accessing or using our platform, you agree to comply with these terms, which govern your relationship with us and ensure a safe and fair experience for all users.")}
${p("Effective Date: January 01, 2023")}
<div class="section">
${sectionHeading("1", "Booking &amp; Payment")}
${p("Review the following terms applicable to all reservations.")}
${ul([
  "All bookings are subject to availability at the time of reservation.",
  "A deposit (or full payment, where applicable) is required to confirm your booking.",
  "Final payment must be completed by the due date specified on your invoice.",
  "Prices may change until full payment is received.",
  "Payment methods accepted will be outlined on your invoice.",
])}
</div>
<div class="section">${sectionHeading("2", "Flights")}
${p("The following terms apply to all flight reservations made through AD Travels.")}
${ul([
  "AD Travels acts solely as an agent for airlines. All flight bookings are governed by the airline's terms and conditions, including rules on baggage, check-in, and flight changes.",
  "Once airline tickets are issued, name changes are not permitted. Please ensure your name exactly matches your passport.",
  "Airlines may change flight schedules. AD Travels is not responsible for flight delays, cancellations, or missed connections caused by airlines.",
])}
</div>
<div class="section">${sectionHeading("3", "Tour Packages")}
${p("The following terms govern all tour package bookings with AD Travels.")}
${ul([
  "Details of tour inclusions (such as accommodation, transport, meals, and activities) will be clearly outlined in your itinerary.",
  "Any modifications after booking confirmation may incur additional fees or price adjustments.",
  "Certain tours may require a minimum number of participants. If a tour is cancelled due to insufficient numbers, we will offer a full refund or an alternative package.",
])}
</div>
<div class="section">${sectionHeading("4", "Cancellations &amp; Refunds")}
${p("The following conditions apply to all cancellations and refund requests.")}
${ul([
  "Cancellation fees apply and vary depending on the service and proximity to the departure date.",
  "Refunds are subject to third-party supplier terms and may exclude non-refundable components (such as visa fees, airline penalties, and administrative costs).",
  "No refunds will be issued for no-shows or unused services.",
])}
</div>
<div class="section">${sectionHeading("5", "Changes by AD Travels")}
${p("While we make every effort to deliver services as booked, we may need to modify itineraries due to circumstances beyond our control (e.g. weather, natural disasters, strikes, or government actions). If a significant change occurs, we will inform you as soon as possible and provide suitable alternatives of equal value.")}
</div>
<div class="section">${sectionHeading("6", "Travel Documents &amp; Insurance")}
${p("You are responsible for ensuring you have valid passports, visas, and any necessary travel documentation. We strongly recommend purchasing comprehensive travel insurance covering medical emergencies, cancellations, delays, and baggage loss.")}
</div>
<div class="section">${sectionHeading("7", "Liability")}
${p("AD Travels' liability is limited as set out below and excludes events beyond our control.")}
${ul([
  "AD Travels is not liable for injury, loss, damage, accident, or delay resulting from acts of God, government regulations, or actions of third-party service providers.",
  "We are not responsible for the conduct, negligence, or errors of airlines, hotels, or tour operators.",
  "Our maximum liability is limited to the total amount paid for the specific service in question.",
])}
</div>
<div class="section">${sectionHeading("8", "Health &amp; Safety")}
${p("You are responsible for understanding and meeting the health and vaccination requirements of your travel destination, including any COVID-19 regulations. Please inform us of any pre-existing medical conditions or special assistance requirements prior to booking.")}
</div>
<div class="section">${sectionHeading("9", "Privacy Policy")}
${p("AD Travels values your privacy. Your personal information will be collected solely for booking purposes and will not be shared with third parties without your consent, except as necessary to fulfill your booking.")}
</div>
<div class="section">${sectionHeading("10", "Contact Us")}
${p("If you have any questions regarding these terms of services, please contact us:")}
${contactBlock("travel@adxps.com.au")}
</div>
`;
}

// =============================================================
// CONSULT (consult.adxps.com.au) policies
// ============================================================= 

function consultPrivacy(): string {
  return `
${h1("Privacy Policy")}
${p("We use your personal data to provide and improve the service. By using the service, you agree to the collection and use of information in accordance with this privacy policy.")}
${p("Effective Date: January 01, 2023")}
<div class="section">
${sectionHeading("1", "Introduction")}
${p("At AD Consult Services (trading as AD Consult), we value your privacy and are committed to protecting your personal information in accordance with the Privacy Act 1988 (Cth) and other relevant laws.")}
</div>
<div class="section">${sectionHeading("2", "What Personal Information We Collect")}
${ul([
  "Identity Information: full name, date of birth, gender and identification documents.",
  "Contact Information: address, phone numbers, and email.",
  "Education records (transcripts, certificates)",
  "Employment and financial history",
  "Sensitive information with your consent",
  "Digital Interaction Information: IP address, cookies, website usage.",
])}
</div>
<div class="section">${sectionHeading("3", "How We Collect Your Information")}
${ul([
  "When you fill out our contact forms, book consultations, or request services",
  "Through phone, email, or in-person conversations",
  "Via social media (e.g., Facebook, Instagram, TikTok)",
  "Through our partners or affiliates (with your permission)",
])}
</div>
<div class="section">${sectionHeading("4", "Why We Collect &amp; Use Your Information")}
${ul([
  "Deliver services you requested (e.g., visa, education, or migration advice)",
  "Contact you about your enquiries or service updates",
  "Process applications or lodge documents with government or educational bodies",
  "Improve our services, marketing, and website performance",
  "Send marketing or promotional material (with opt-out option)",
  "Comply with legal obligations and resolve disputes",
])}
</div>
<div class="section">${sectionHeading("5", "Disclosure of Personal Information")}
${ul([
  "Australian Government agencies (e.g., Department of Home Affairs)",
  "Educational institutions, testing bodies, or migration professionals",
  "Our employees, partners, or consultants",
  "IT service providers and marketing platforms",
  "Related businesses or affiliates",
  "Overseas partners in countries like Nepal and others where necessary.",
])}
${p("We ensure these parties are bound by confidentiality obligations or privacy standards.")}
</div>
<div class="section">${sectionHeading("6", "Overseas Disclosure")}
${p("Some of your information may be transferred overseas for service delivery. We take reasonable steps to ensure these overseas recipients do not breach Australian privacy laws in handling your data.")}
</div>
<div class="section">${sectionHeading("7", "Security of Personal Information")}
${ul(["Firewalls and anti-virus systems", "Secure storage (digital and physical)", "Access restrictions for authorized personnel only"])}
${p("However, no system is entirely secure. You provide information at your own risk.")}
</div>
<div class="section">${sectionHeading("8", "Access and Correction")}
${p("You have the right to access or correct your personal information by contacting us. We may require proof of identity. If we cannot fulfil your request, we will explain why.")}
</div>
<div class="section">${sectionHeading("9", "Marketing and Opt-Out")}
${p("We may send you updates via email, SMS, or social media. You can unsubscribe at any time by:")}
${ul(["Clicking the unsubscribe link in our emails", `Emailing us at: consult@adxps.com.au`])}
</div>
<div class="section">${sectionHeading("10", "Cookies and Website Tracking")}
${ul(["Remember your preferences", "Track usage statistics", "Improve site performance"])}
${p("You can disable cookies in your browser settings, but this may limit functionality.")}
</div>
<div class="section">${sectionHeading("11", "Third-Party Websites")}
${p("Our website may link to other websites we do not control. We are not responsible for their privacy practices and recommend reviewing their privacy policies.")}
</div>
<div class="section">${sectionHeading("12", "Complaints and Contact")}
${p(`If you believe we've breached your privacy rights, please contact us directly.`), ul(["Your name and contact details", "Details of the complaint"])}
${p("We'll respond within a reasonable timeframe."), p(`If you're unsatisfied with our response, you may contact the Office of the Australian Information Commissioner (OAIC) via ${a("https://www.oaic.gov.au", "www.oaic.gov.au")}.`)}
</div>
<div class="section">${sectionHeading("13", "Contact Us")}
${p("If you have any questions regarding these privacy polices, please contact us:")}
${contactBlock("consult@adxps.com.au")}
</div>
`;
}

function consultTerms(): string {
  return `
${h1("Terms of Service")}
${p("Our terms of service outline the rules and guidelines for using AD Consult. By accessing or using our platform, you agree to comply with these terms, which govern your relationship with us and ensure a safe and fair experience for all users.")}
${p("Effective Date: January 01, 2023")}
<div class="section">${sectionHeading("1", "About us")}
${ul([
  "Education counselling and student visa guidance",
  "Migration advice and visa application support",
  "PTE, NAATI, and general english training",
  "Referrals to associated services through trusted partners",
])}
</div>
<div class="section">${sectionHeading("2", "Use of the Website")}
${p("You agree to use the website and any services offered in accordance with:")}
${ul([
  "These Terms and Conditions",
  "Our Privacy Policy",
  "Any additional terms on specific service or course pages",
  "Applicable Australian laws and regulations",
])}
${p("You must not misuse our website for any unlawful purpose or submit false or misleading information.")}
</div>
<div class="section">${sectionHeading("3", "Booking Appointments and Courses")}
${p("When you submit your details via our booking forms for: Education or migration consultations, or PTE, NAATI, or English language courses, you acknowledge that:")}
${ul([
  "The information you provide is accurate, complete, and current",
  "Submitting a form does not guarantee a confirmed appointment or enrolment until we follow up with a confirmation via email, phone, or SMS",
  "We may request additional documents or details to process your request or provide suitable advice",
])}
${p("We reserve the right to cancel or reschedule appointments or course sessions with prior notice due to staff availability or unforeseen circumstances.")}
</div>
<div class="section">${sectionHeading("4", "Fees and Payments")}
${p("Some of our services or courses may require payment. When applicable:")}
${ul([
  "You will be informed of any costs in advance",
  "Payments must be made by the method stated (e.g. bank transfer, card, or online payment gateway)",
  "Refunds are subject to our cancellation or refund policy (see below)",
])}
${p("For consultation services that are free, you agree to use the appointment for genuine advisory needs only.")}
</div>
<div class="section">${sectionHeading("5", "Cancellation and Refunds")}
${p("Consultations:")}
${ul([
  "You may cancel or reschedule at least 24 hours before your scheduled appointment by contacting us.",
  "No-shows or last-minute cancellations may limit your ability to rebook in the future.",
])}
${p("Courses (PTE/NAATI/English):")}
${ul([
  "Refunds may be available for cancellations made at least 3 business days before the course start date.",
  "After the course has commenced, no refund will be issued unless required under Australian Consumer Law.",
  "In case of trainer unavailability or minimum class size not being met, we reserve the right to reschedule or offer a refund.",
])}
</div>
<div class="section">${sectionHeading("6", "Accuracy of Information")}
${p("While we strive to provide accurate and up-to-date information, AD Consult does not guarantee the completeness, accuracy, or suitability of all information provided, especially where it relies on third-party institutions, immigration authorities, or testing bodies. Final decisions regarding visa approvals or exam results are beyond our control.")}
</div>
<div class="section">${sectionHeading("7", "Privacy")}
${p("All personal information collected via our website, forms, emails, or social platforms is handled according to our Privacy Policy. You consent to us using your data to contact you, provide services, and refer you to relevant third-party providers where necessary.")}
</div>
<div class="section">${sectionHeading("8", "Intellectual Property")}
${p("All content on our website—including text, logos, designs, and graphics—is the intellectual property of AD Consult Services or its licensors. You may not copy, reproduce, or distribute our content without prior written permission.")}
</div>
<div class="section">${sectionHeading("9", "Third-Party Services and Links")}
${p("Our website or advisors may refer you to external websites or third-party service providers (e.g., universities, testing bodies, migration agents). While we may assist in referrals, we are not responsible for the services or privacy practices of these third parties.")}
</div>
<div class="section">${sectionHeading("10", "Limitation of Liability")}
${ul([
  "Any loss, damage, or cost arising from the use of our services or website",
  "Reliance on advice or referrals provided during consultations",
  "Errors caused by incorrect or incomplete information supplied by you",
])}
${p("Our liability is limited to resupplying the relevant service or refunding applicable fees paid.")}
</div>
<div class="section">${sectionHeading("11", "Amendments")}
${p("We reserve the right to amend these Terms and Conditions at any time. Updated terms will be posted on our website. Continued use of the site or services indicates your acceptance of the revised terms.")}
</div>
<div class="section">${sectionHeading("12", "Contact Us")}
${p("If you have any questions regarding these terms of services, please contact us:")}
${contactBlock("consult@adxps.com.au")}
</div>
`;
}

// =============================================================
// EVENT (event.adxps.com.au) policies
// =============================================================

function eventPrivacy(): string {
  return `
${h1("Privacy Policy")}
${p("We use your personal data to provide and improve our service. By using our service, you agree to the collection and use of information in accordance with this Privacy Policy.")}
${p("Effective Date: January 01, 2023")}
<div class="section">${sectionHeading("1", "Introduction")}
${p("AD Event, operating under AD Express Services, provides secure and efficient event ticket booking services to individuals and organizations. We are committed to protecting your personal information in accordance with the Australian Privacy Principles (APPs) under the Privacy Act 1988 (Cth). This Privacy Policy explains how AD Event collects, holds, uses, and discloses your personal information in connection with our services and website.")}
</div>
<div class="section">${sectionHeading("2", "Scope")}
${p("This policy applies to all personal information collected by AD Event from customers, event organizers, employees, contractors, and other individuals. It governs how we handle information collected in person, online, via telephone, email, or through our website: https://event.adxps.com.au .")}
</div>
<div class="section">${sectionHeading("3", "Personal Information We Collect")}
${ul([
  "Identity Information: Full name, date of birth, and identification details.",
  "Contact Information: Address, phone numbers, and email.",
  "Payment Information: Credit/debit card details, billing address, and payment history.",
  "Event Preferences: Event categories, booking history, and attendance interests.",
  "Digital Interaction Information: IP address, cookies, device information, and website usage data.",
  "Sensitive Information: Accessibility or health-related requirements (only where necessary and with your consent).",
])}
</div>
<div class="section">${sectionHeading("4", "How We Collect Personal Information")}
${ul([
  "Directly from you when you create an account, book tickets, or communicate with us.",
  "From event organizers or promoters when they list events or manage bookings.",
  "Automatically through our website and online booking system (e.g., via cookies and analytics tools).",
  "From third-party payment processors (for transaction verification).",
])}
</div>
<div class="section">${sectionHeading("5", "Why We Collect, Use, Hold and Disclose Your Information")}
${p("We use personal information for:")}
${ul([
  "Process event ticket purchases and issue confirmations.",
  "Manage event registrations and access.",
  "Communicate about bookings, changes, and event updates.",
  "Provide customer support and resolve inquiries.",
  "Improve our services, website, and user experience.",
  "Comply with legal and regulatory obligations.",
])}
${p("We will not use or share your personal information for other purposes without your consent or a lawful reason.")}
</div>
<div class="section">${sectionHeading("6", "Disclosure of Personal Information")}
${ul([
  "Event organizers or promoters (to manage event logistics).",
  "Payment service providers and banks (for transaction processing).",
  "IT and support providers (for system management and maintenance).",
  "Government agencies or regulators, if legally required.",
  "With your express consent, to other parties when necessary.",
])}
${p("All disclosures comply with applicable privacy laws.")}
</div>
<div class="section">${sectionHeading("7", "Storage and Security")}
${ul([
  "Secure digital systems with encryption and firewalls.",
  "Restricted access and confidentiality agreements.",
  "Secure payment gateways and fraud protection measures.",
  "Regular cybersecurity assessments and updates.",
])}
</div>
<div class="section">${sectionHeading("8", "Access and Correction")}
${p("You can request access or corrections to your data under APP 12 and 13 by contacting us via the details provided.")}
</div>
<div class="section">${sectionHeading("9", "Complaints and Enquiries")}
${p("If you have concerns or complaints about how we handle your personal information, please contact us directly. We will respond promptly. If you are not satisfied with our response, you may contact the Office of the Australian Information Commissioner (OAIC):")}
${p(`Website: ${a("https://www.oaic.gov.au", "https://www.oaic.gov.au")}`)}
${p(`Phone: ${a("tel:1300363992", "1300 363 992")}`)}
</div>
<div class="section">${sectionHeading("10", "Cross-Border Disclosure")}
${p("We generally do not send personal information overseas. If cross-border transfer becomes necessary (e.g., cloud storage or third-party service providers), we will take reasonable steps to ensure compliance with APP 8.")}
</div>
<div class="section">${sectionHeading("11", "Anonymity and Pseudonymity")}
${p("Where lawful and practicable, you may interact with us anonymously or using a pseudonym. However, full identity details may be required to process bookings and verify tickets.")}
</div>
<div class="section">${sectionHeading("12", "Updates to This Policy")}
${p(`We may update this Privacy Policy from time to time. The most current version will always be available at ${a("https://event.adxps.com.au/privacy-policy", "https://event.adxps.com.au/privacy-policy")}.`)}
</div>
<div class="section">${sectionHeading("13", "Contact Us")}
${p("If you have any questions regarding this Privacy Policy or how we manage your personal information, please contact us:")}
${contactBlock("events@adxps.com.au")}
</div>
`;
}

function eventTerms(): string {
  return `
${h1("Terms of Service")}
${p("Our Terms of Service outline the rules and guidelines for using AD Event. By accessing or using our platform, you agree to comply with these terms, which govern your relationship with us and ensure a safe, secure, and fair experience for all users.")}
${p("Effective Date: January 01, 2023")}
<div class="section">${sectionHeading("1", "Use of the Website")}
${p("The content and services provided on this website are for general informational and booking purposes only. While we strive to ensure accuracy, we do not guarantee that all event listings, availability, or details are error-free. You must not use this website for any unlawful, fraudulent, or harmful activities, including attempts to disrupt or misuse our systems.")}
</div>
<div class="section">${sectionHeading("2", "Personal Information &amp; Privacy")}
${p("When booking tickets, you may be required to provide personal and payment information (e.g., name, email, and billing details). We handle all personal data in accordance with the Australian Privacy Principles (APPs) and our Privacy Policy. You are responsible for ensuring the accuracy of all information you provide to us at the time of booking.")}
</div>
<div class="section">${sectionHeading("3", "Ticket Purchase and Booking Policy")}
${p("By purchasing a ticket through AD Event, you agree to the following:")}
${ul([
  "All ticket sales are subject to event availability and confirmation.",
  "Please review event details carefully before making a purchase, as all sales are considered final unless otherwise stated.",
  "Tickets are issued electronically to the email address provided during checkout.",
  "You are responsible for ensuring your email address and payment information are entered correctly.",
])}
${p("AD Event acts as a booking intermediary between customers and event organizers.")}
</div>
<div class="section">${sectionHeading("4", "Refunds, Cancellations, and Event Changes")}
${p("Refunds and cancellations are subject to the event organizer's policy and applicable Australian Consumer Law.")}
${ul([
  "Event Cancellation: If an event is cancelled, a refund or credit will be issued as directed by the organizer.",
  "Event Rescheduling: If an event is rescheduled, your ticket remains valid for the new date unless otherwise advised.",
  "Customer Cancellations: Refunds for change-of-mind or personal reasons are not guaranteed unless permitted by the organizer.",
])}
${p("AD Event is not responsible for refunds or changes beyond what the event organizer authorizes.")}
</div>
<div class="section">${sectionHeading("5", "Intellectual Property")}
${p("All content on this site—including logos, text, graphics, images, and layout—is the property of AD Event, AD Express Services, or our partners. You may not copy, reproduce, distribute, or exploit any content without prior written permission.")}
</div>
<div class="section">${sectionHeading("6", "Disclaimer of Liability")}
${p("AD Event provides event information and booking services 'as is.' We make no warranties regarding the availability, reliability, or accuracy of event listings or services. To the maximum extent permitted by law, AD Event is not liable for:")}
${ul([
  "Losses or damages arising from the use or inability to use our website or services.",
  "Inaccurate information provided by event organizers.",
  "Cancellations, postponements, or changes to events.",
  "Personal injury, property loss, or damages incurred at events.",
])}
${p("Your attendance at events is at your own risk.")}
</div>
<div class="section">${sectionHeading("7", "Third-Party Links and Services")}
${p("Our website may include links to third-party websites for your convenience. We do not control or endorse these third-party sites and are not responsible for their content, services, or privacy practices.")}
</div>
<div class="section">${sectionHeading("8", "Data Security")}
${p("We use secure servers, encryption, and restricted access measures to protect your data. However, no online system is completely secure. By using our services, you acknowledge that internet transmissions carry inherent risks, and AD Event is not responsible for unauthorized access beyond our reasonable control.")}
</div>
<div class="section">${sectionHeading("9", "Prohibited Conduct")}
${p("When using our website, you agree not to:")}
${ul([
  "Engage in fraudulent, abusive, or deceptive behavior.",
  "Use bots, scripts, or automation tools to purchase tickets.",
  "Attempt to disrupt or compromise the security of the platform.",
  "Resell tickets in violation of event organizer or legal restrictions.",
])}
${p("We reserve the right to cancel any ticket or transaction that violates these terms.")}
</div>
<div class="section">${sectionHeading("10", "Service Modifications and Availability")}
${p("We may modify, suspend, or discontinue any part of our website or services at any time without prior notice. While we aim to ensure continuous service, we do not guarantee uninterrupted access or that our website will always be error-free.")}
</div>
<div class="section">${sectionHeading("11", "Changes to These Terms")}
${p("We may update these Terms of Service periodically. The most recent version will always be available at https://event.adxps.com.au/terms-of-service . By continuing to use our website after updates, you agree to the revised terms.")}
</div>
<div class="section">${sectionHeading("12", "Contact Us")}
${p("If you have any questions or concerns about these Terms of Service, please contact us:")}
${contactBlock("events@adxps.com.au")}
</div>
`;
}

// =============================================================
// TAXATION (tax.adxps.com.au) policies
// =============================================================

function taxationPrivacy(): string {
  return `
${h1("Privacy Policy")}
${p("We use your personal data to provide and improve the service. By using the service, you agree to the collection and use of information in accordance with this privacy policy.")}
${p("Effective Date: January 01, 2023")}
<div class="section">${sectionHeading("1", "Introduction")}
${p("AD TAX, operating under AD Express Services, provides reliable and client-focused tax services to individuals and businesses. AD TAX works in partnership with Expert Business and Tax Advisory (EBTA), a registered Australian Tax Agent (Tax Agent Registration No. 25220559) and CPA Public Practice, to deliver professional taxation and advisory services. We are committed to protecting your personal information in accordance with the Australian Privacy Principles (APPs) under the Privacy Act 1988 (Cth). This Privacy Policy explains how AD TAX collects, holds, uses, and discloses your personal information.")}
</div>
<div class="section">${sectionHeading("2", "Scope")}
${p("This policy applies to all personal information collected by AD TAX from clients, employees, contractors, and other individuals. It governs how we manage personal information collected in person, online, via telephone, email, or through our website: https://tax.adxps.com.au.")}
</div>
<div class="section">${sectionHeading("3", "Personal Information We Collect")}
${ul([
  "Identity Information: Full name, date of birth, gender, Tax File Number (TFN), and identification documents.",
  "Contact Information: Address, phone numbers, and email.",
  "Financial Information: Bank details, income and expense records, investment and superannuation info.",
  "Employment Information: Employer name, occupation, PAYG summaries, salary.",
  "Sensitive Information: Health-related or other sensitive data with consent.",
  "Digital Interaction Information: IP address, cookies, website usage.",
])}
</div>
<div class="section">${sectionHeading("4", "How We Collect Personal Information")}
${ul([
  "Directly through consultations, calls, emails, and forms.",
  "From third parties such as employers or banks (with consent).",
  "From government agencies like the ATO.",
  "From public or referral sources with consent.",
])}
</div>
<div class="section">${sectionHeading("5", "Why We Collect, Use, Hold and Disclose Your Information")}
${ul([
  "Tax returns, BAS/IAS preparation and lodgement.",
  "Tax and business advisory services.",
  "Communicating about financial matters.",
  "Legal compliance and internal operations.",
])}
${p("We will not use or share your data for other purposes without consent or legal obligation.")}
</div>
<div class="section">${sectionHeading("6", "Disclosure of Personal Information")}
${ul(["ATO and government authorities.", "Financial institutions.", "Trusted service providers and consultants.", "With your express consent."])}
${p("All disclosures comply with privacy legislation.")}
</div>
<div class="section">${sectionHeading("7", "Storage and Security")}
${ul([
  "Secure digital systems with encryption.",
  "Confidentiality agreements.",
  "Secure data destruction.",
  "Cybersecurity reviews and updates.",
])}
</div>
<div class="section">${sectionHeading("8", "Access and Correction")}
${p("You can request access or corrections to your data under APP 12 and 13 by contacting us via the details provided.")}
</div>
<div class="section">${sectionHeading("9", "Complaints and Enquiries")}
${p("To report concerns or complaints, contact us directly. If unresolved, you may contact the OAIC.")}
${p(`Website: ${a("https://www.oaic.gov.au", "https://www.oaic.gov.au")}`)}
${p(`Phone: ${a("tel:1300363992", "1300 363 992")}`)}
</div>
<div class="section">${sectionHeading("10", "Cross-Border Disclosure")}
${p("We generally do not send data overseas. If needed (e.g., cloud storage), we comply with APP 8.")}
</div>
<div class="section">${sectionHeading("11", "Anonymity and Pseudonymity")}
${p("You may engage with us anonymously where lawful, though full identity is needed for tax services.")}
</div>
<div class="section">${sectionHeading("12", "Updates to This Policy")}
${p(`We may revise this policy. The latest version will be at ${a("https://tax.adxps.com.au/privacy-policy", "https://tax.adxps.com.au/privacy-policy")}.`)}
</div>
<div class="section">${sectionHeading("13", "Contact Us")}
${p("If you have any questions regarding these privacy polices, please contact us:")}
${contactBlock("tax@adxps.com.au")}
</div>
`;
}

function taxationTerms(): string {
  return `
${h1("Terms of Service")}
${p("Our terms of service outline the rules and guidelines for using AD Tax. By accessing or using our platform, you agree to comply with these terms, which govern your relationship with us and ensure a safe and fair experience for all users.")}
${p("Effective Date: January 01, 2023")}
<div class="section">${sectionHeading("1", "Use of the Website")}
${p("AD TAX, operating under AD Express Services, provides reliable and client-focused tax services to individuals and businesses. AD TAX works in partnership with Expert Business and Tax Advisory (EBTA), a registered Australian Tax Agent (Tax Agent Registration No. 25220559) and CPA Public Practice, to deliver professional taxation and advisory services. We are committed to protecting your personal information in accordance with the Australian Privacy Principles (APPs) under the Privacy Act 1988 (Cth). This Privacy Policy explains how AD TAX collects, holds, uses, and discloses your personal information.")}
</div>
<div class="section">${sectionHeading("2", "Personal Information &amp; Privacy")}
${p("When using our services, you may be required to provide personal information. We handle all personal information in accordance with the Australian Privacy Principles and our Privacy Policy. You are responsible for ensuring the accuracy of the information you provide.")}
</div>
<div class="section">${sectionHeading("3", "Intellectual Property")}
${p("All content on this site (including logos, text, graphics, and layout) is the property of AD TAX or our partners. You may not reproduce, distribute, or exploit our content without written permission.")}
</div>
<div class="section">${sectionHeading("4", "Disclaimer of Liability")}
${p("AD TAX makes no warranties regarding the operation or availability of the website or the accuracy of content. We are not liable for any direct or indirect damages resulting from the use or inability to use this site or our services.")}
</div>
<div class="section">${sectionHeading("5", "Third-Party Links")}
${p("Our website may contain links to external websites for your convenience, including the website of our partner, Expert Business and Tax Advisory (EBTA) (ebta.com.au), a registered Australian Tax Agent (Tax Agent Registration No. 25220559). While we work in partnership with EBTA to provide taxation and advisory services, each website maintains its own terms, privacy practices, and policies. We do not control or endorse the content of any third-party websites and are not responsible for their privacy practices, security, or content. We encourage you to review the privacy policy and terms of use of any external website you visit.")}
</div>
<div class="section">${sectionHeading("6", "Data Security")}
${p("We take reasonable steps to protect your personal data using encryption, secure servers, and internal procedures. However, we cannot guarantee 100% security when transmitting data over the internet.")}
</div>
<div class="section">${sectionHeading("7", "Service Availability")}
${p("Tax services are subject to eligibility and compliance requirements under Australian law. We reserve the right to refuse service where necessary (e.g., due to non-compliance or legal constraints).")}
</div>
<div class="section">${sectionHeading("8", "Service Fee Policy")}
${p("Once AD TAX has completed the preparation of your tax return, a service fee will apply even if you choose not to proceed with lodging through us. In such cases, 60% of the agreed service fee shall remain payable.")}
</div>
<div class="section">${sectionHeading("9", "Changes to These Terms")}
${p("We reserve the right to update these terms of services at any time without prior notice. By continuing to use this site after any changes are made, you agree to be bound by the revised terms of services.")}
</div>
<div class="section">${sectionHeading("10", "Contact Us")}
${p("If you have any questions regarding these terms of services, please contact us:")}
${contactBlock("tax@adxps.com.au")}
</div>
`;
}

// =============================================================
// KIRTAN SAANJH (kirtan.adxps.com.au) policies
// =============================================================

function kirtanPrivacy(): string {
  return `
${h1("Privacy Policy")}
${p("Kirtan Saanjh (\"we\", \"our\", or \"us\") respects your privacy and is committed to protecting your personal information.")}
${p("This Privacy Policy explains how we collect, use, disclose, store and protect your personal information when you visit our website, purchase tickets, make donations, register for events, apply as a volunteer, become a program partner, sponsor an event, perform as an artist, or otherwise interact with Kirtan Saanjh.")}
${p("This Privacy Policy has been prepared in accordance with the Privacy Act 1988 (Cth) and the Australian Privacy Principles (APPs).")}
${p("By using our website or participating in any Kirtan Saanjh activity, you consent to the collection and handling of your information as described in this Privacy Policy.")}
<div class="section">
${sectionHeading("2", "Who We Are")}
${p("Kirtan Saanjh is a community-driven initiative dedicated to promoting devotional music, spiritual wellbeing, cultural harmony, community service and charitable impact.")}
${p("Our official website is: https://kirtan.adxps.com.au")}
${p("Our official ticketing partner is AD Events.")}
</div>
<div class="section">${sectionHeading("3", "Information We Collect")}
${p("We only collect personal information that is reasonably necessary for the operation of Kirtan Saanjh.")}
${p("Depending on your interaction with us, we may collect:")}
${ul([
  "Full Name",
  "Mobile Number",
  "Email Address",
  "Residential or Postal Address",
  "Date of Birth (where required)",
  "Emergency Contact Details",
  "Volunteer Application Information",
  "Program Partner Information",
  "Sponsor Information",
  "Artist or Musician Information",
  "Contribution Records",
  "Ticket Purchase Records",
  "Participation History",
])}
${p("Technical Information")}
${p("When you visit our website, we may automatically collect:")}
${ul([
  "IP Address",
  "Browser Type",
  "Device Information",
  "Operating System",
  "Website Usage Statistics",
  "Pages Visited",
  "Date and Time of Access",
  "Cookies and Similar Technologies",
])}
</div>
<div class="section">${sectionHeading("4", "How We Collect Information")}
${ul([
  "Purchase event tickets.",
  "Register for Kirtan Saanjh programs.",
  "Submit a volunteer application.",
  "Apply as a program partner.",
  "Make a contribution.",
  "Subscribe to newsletters.",
  "Contact us through our website.",
  "Complete online forms.",
  "Participate in surveys.",
  "Interact with our social media pages.",
  "Attend Kirtan Saanjh events.",
])}
</div>
<div class="section">${sectionHeading("5", "Why We Collect Your Information")}
${ul([
  "Event registration and administration.",
  "Ticket management.",
  "Volunteer recruitment and coordination.",
  "Program partner management.",
  "Sponsor management.",
  "Artist and performer coordination.",
  "Contribution processing.",
  "Customer support.",
  "Responding to enquiries.",
  "Event communication.",
  "Emergency contact where required.",
  "Security and fraud prevention.",
  "Website improvement.",
  "Legal and regulatory compliance.",
  "Charitable reporting.",
  "Internal administration.",
])}
</div>
<div class="section">${sectionHeading("6", "Communications")}
${p("By providing your contact information, you agree that Kirtan Saanjh may contact you regarding:")}
${ul([
  "Event registrations.",
  "Ticket confirmations.",
  "Event reminders.",
  "Volunteer opportunities.",
  "Partnership opportunities.",
  "Future Kirtan Saanjh programs.",
  "Community announcements.",
  "Charity updates.",
  "Newsletters.",
  "Promotional campaigns.",
  "Important operational updates.",
])}
${p("You may unsubscribe from marketing communications at any time by using the unsubscribe link provided or by contacting us directly.")}
${p("Operational communications relating to your registrations or participation may still be sent where necessary.")}
</div>
<div class="section">${sectionHeading("7", "Sharing Your Information")}
${p("Kirtan Saanjh respects your privacy.")}
${p("We do not sell, rent or trade your personal information to third parties.")}
${p("However, your information may be shared where reasonably necessary with trusted organisations involved in delivering our services, including:")}
${ul([
  "AD Events (Official Ticketing Partner)",
  "Website Hosting Providers",
  "Payment Processing Providers",
  "Email Communication Platforms",
  "Technology Service Providers",
  "Government Authorities where legally required",
  "Professional advisers where required by law",
])}
${p("Information will only be shared where necessary to operate Kirtan Saanjh or comply with legal obligations.")}
</div>
<div class="section">${sectionHeading("8", "Donations")}
${p("Where you make a contribution through our website, we may collect information necessary to process your contribution.")}
${p("Donation records may be maintained for:")}
${ul([
  "Accounting purposes",
  "Financial reporting",
  "Compliance requirements",
  "Internal auditing",
  "Charitable reporting",
])}
${p("As outlined in our Terms &amp; Conditions:")}
${ul([
  "10% of ticket sale revenue, and",
  "10% of donations received through our website",
])}
${p("will be contributed to our nominated charitable foundation supporting underprivileged children.")}
</div>
<div class="section">${sectionHeading("9", "Cookies")}
${p("Our website may use cookies and similar technologies to:")}
${ul([
  "Improve website performance.",
  "Remember user preferences.",
  "Understand website traffic.",
  "Analyse visitor behaviour.",
  "Improve user experience.",
])}
${p("You may disable cookies through your browser settings; however, some website features may not function correctly.")}
</div>
<div class="section">${sectionHeading("10", "Data Security")}
${p("Kirtan Saanjh takes reasonable steps to protect your personal information from:")}
${ul([
  "Unauthorised access.",
  "Loss.",
  "Misuse.",
  "Interference.",
  "Modification.",
  "Disclosure.",
])}
${p("While we implement appropriate security measures, no online system can guarantee absolute security.")}
</div>
<div class="section">${sectionHeading("11", "Data Retention")}
${p("We retain personal information only for as long as reasonably necessary to:")}
${ul([
  "Provide our services.",
  "Meet legal obligations.",
  "Resolve disputes.",
  "Maintain organisational records.",
  "Support charitable and financial reporting.",
])}
${p("When information is no longer required, we will take reasonable steps to securely destroy or de-identify it where appropriate.")}
</div>
<div class="section">${sectionHeading("12", "Access and Correction")}
${p("You may request access to the personal information we hold about you.")}
${p("If you believe any information is inaccurate, incomplete or out of date, you may request that it be corrected.")}
${p("Reasonable requests will be handled in accordance with applicable Australian privacy laws.")}
</div>
<div class="section">${sectionHeading("13", "Third-Party Websites")}
${p("Our website may contain links to external websites operated by third parties.")}
${p("Kirtan Saanjh is not responsible for the privacy practices or content of external websites.")}
${p("Users should review the privacy policies of those websites independently.")}
</div>
<div class="section">${sectionHeading("14", "Children's Privacy")}
${p("Where personal information relating to minors is collected, it will generally be provided by or with the consent of a parent or legal guardian where required by law.")}
${p("Kirtan Saanjh takes reasonable care when handling information relating to children and families participating in our events.")}
</div>
<div class="section">${sectionHeading("15", "Changes to This Privacy Policy")}
${p("Kirtan Saanjh may update this Privacy Policy from time to time to reflect changes in our practices or legal obligations.")}
${p("The latest version published on our website will replace all previous versions and will become effective from the date of publication.")}
${p("Your continued use of our website or participation in our activities constitutes acceptance of the updated Privacy Policy.")}
</div>
<div class="section">${sectionHeading("16", "Contact Us")}
${p("If you have any questions regarding this Privacy Policy, your personal information, or wish to request access, correction or removal of your personal information, please contact:")}
${p("Kirtan Saanjh Management Team")}
${p("Website: https://kirtan.adxps.com.au")}
${p("Official Ticketing Partner: AD Events")}
${p("All privacy-related enquiries will be handled confidentially and in accordance with applicable Australian privacy legislation.")}
</div>
`;
}

function kirtanTerms(): string {
  return `
${h1("Terms &amp; Conditions")}
${p("Welcome to Kirtan Saanjh (\"we\", \"our\", \"us\").")}
${p("These Terms &amp; Conditions govern your access to and use of the Kirtan Saanjh website, participation in any Kirtan Saanjh event, ticket purchases, donations, volunteer registrations, program partner applications, sponsorships, artist participation, and any other services offered by Kirtan Saanjh.")}
${p("By accessing our website, registering for an event, purchasing tickets, making donations, volunteering, becoming a program partner, performing as an artist, sponsoring an event, or otherwise participating in any Kirtan Saanjh activity, you acknowledge that you have read, understood and agree to be bound by these Terms &amp; Conditions.")}
<div class="section">${sectionHeading("2", "About Kirtan Saanjh")}
${p("Kirtan Saanjh is a community-driven initiative dedicated to promoting devotional music, spiritual wellbeing, cultural harmony, community service and charitable impact.")}
${p("Kirtan Saanjh is operated by its organising committee in collaboration with AD Events and other approved partners.")}
${p("The official ticketing partner for Kirtan Saanjh is AD Events.")}
</div>
<div class="section">${sectionHeading("3", "Acceptance of Terms")}
${p("By participating in any Kirtan Saanjh program or using this website, you confirm that:")}
${ul([
  "You have read these Terms &amp; Conditions.",
  "You agree to comply with these Terms.",
  "You understand your rights and responsibilities.",
  "You voluntarily participate in all activities associated with Kirtan Saanjh.",
])}
${p("If you do not agree with these Terms, you should not use this website or participate in any Kirtan Saanjh activities.")}
</div>
<div class="section">${sectionHeading("4", "Scope")}
${ul([
  "Website Visitors",
  "Ticket Holders",
  "Audience Members",
  "Donors",
  "Volunteers",
  "Program Partners",
  "Sponsors",
  "Artists",
  "Musicians",
  "Performers",
  "Speakers",
  "Organising Committee Members",
  "Contractors",
  "Vendors",
  "Service Providers",
  "Media Representatives",
  "Any individual or organisation participating in Kirtan Saanjh programs or events.",
])}
</div>
<div class="section">${sectionHeading("5", "Purpose")}
${ul([
  "Promote devotional music and spiritual wellbeing.",
  "Preserve and celebrate cultural traditions.",
  "Build a peaceful and spiritually enriching community.",
  "Encourage volunteerism and community service.",
  "Support charitable initiatives benefiting underprivileged children.",
])}
</div>
<div class="section">${sectionHeading("6", "Charitable Commitment")}
${p("Kirtan Saanjh is committed to supporting underprivileged children through recognised charitable organisations.")}
${p("Our commitment includes donating:")}
${ul([
  "10% of all ticket sale revenue, and",
  "10% of all donations received through the Kirtan Saanjh website",
])}
${p("to our nominated charitable foundation supporting children's:")}
${ul([
  "Education",
  "Shelter",
  "Food",
  "Wellbeing",
  "Personal development",
  "Essential living support",
])}
${p("The supported organisation aims to care for children until they become capable of living independently through education, personal development and life skills.")}
${p("Where operationally necessary, Kirtan Saanjh reserves the right to nominate another charitable organisation with substantially similar objectives while maintaining this commitment.")}
</div>
<div class="section">${sectionHeading("7", "Donations")}
${p("All donations made through the Kirtan Saanjh website are voluntary.")}
${p("Unless required under Australian law:")}
${ul([
  "Donations are non-refundable.",
  "Donations do not provide ownership, membership or voting rights within Kirtan Saanjh.",
  "Donations may be used to support current and future Kirtan Saanjh programs, operational expenses, charitable commitments and community initiatives.",
])}
</div>
<div class="section">${sectionHeading("8", "Ticketing")}
${p("Event registrations and ticket sales are managed through AD Events.")}
${p("By purchasing a ticket, you agree to comply with the ticketing terms applicable to each individual event, including any published refund, cancellation, postponement or ticket transfer policies.")}
${p("Kirtan Saanjh reserves the right to refuse admission where required for safety, security or operational reasons.")}
</div>
<div class="section">${sectionHeading("9", "Program Partners, Sponsors &amp; Participants")}
${ul([
  "Support the vision and objectives of Kirtan Saanjh.",
  "Maintain respectful and professional conduct.",
  "Follow directions provided by event coordinators.",
  "Protect confidential information obtained through participation.",
  "Comply with applicable laws and venue requirements.",
])}
${p("Participation in Kirtan Saanjh does not create any employment relationship unless expressly agreed in writing.")}
</div>
<div class="section">${sectionHeading("10", "Code of Conduct")}
${ul([
  "Respect all individuals regardless of age, gender, ethnicity, religion or background.",
  "Maintain a peaceful atmosphere.",
  "Follow organiser and venue instructions.",
  "Refrain from harassment, discrimination, intimidation or abusive behaviour.",
  "Avoid disruptive conduct that affects the experience of others.",
  "Respect event venues, equipment and facilities.",
  "Cooperate with volunteers and organising committee members.",
])}
${p("The organising committee reserves the right to refuse entry or remove any individual whose behaviour threatens the safety, wellbeing or enjoyment of others.")}
</div>
<div class="section">${sectionHeading("11", "Event Changes")}
${ul([
  "Change venues.",
  "Modify event schedules.",
  "Substitute speakers, musicians or performers.",
  "Postpone events.",
  "Cancel events.",
  "Reschedule programs where reasonably necessary.",
])}
${p("Where possible, participants will be notified of significant changes through the contact information provided during registration.")}
</div>
<div class="section">${sectionHeading("12", "Intellectual Property")}
${p("Unless otherwise agreed in writing, all event-related intellectual property remains the property of Kirtan Saanjh and/or its authorised partners.")}
${p("This includes, but is not limited to:")}
${ul([
  "Event branding",
  "Logos",
  "Photographs",
  "Videos",
  "Livestreams",
  "Audio recordings",
  "Artwork",
  "Event graphics",
  "Stage design",
  "Promotional materials",
  "Presentations",
  "Publications",
  "Website content",
])}
${p("Artists retain ownership of their original creative works; however, by participating in Kirtan Saanjh they grant Kirtan Saanjh and AD Events a perpetual, worldwide, non-exclusive, royalty-free licence to record, reproduce, publish, distribute and promote performances captured during the event for organisational, educational, promotional and archival purposes unless otherwise agreed in writing.")}
</div>
<div class="section">${sectionHeading("13", "Website Usage")}
${ul([
  "Misuse the website.",
  "Upload malicious software.",
  "Attempt unauthorised access.",
  "Infringe intellectual property rights.",
  "Interfere with the operation or security of the website.",
  "Use the website for unlawful purposes.",
])}
</div>
<div class="section">${sectionHeading("14", "Limitation of Liability")}
${p("To the maximum extent permitted by Australian law, Kirtan Saanjh, AD Events, its organisers, volunteers, sponsors, partners and service providers are not liable for any indirect, incidental or consequential loss arising from participation in Kirtan Saanjh programs or use of this website.")}
${p("Nothing in these Terms excludes or limits any rights or guarantees that cannot lawfully be excluded under the Australian Consumer Law.")}
</div>
<div class="section">${sectionHeading("15", "Governing Law")}
${p("These Terms &amp; Conditions are governed by the laws of New South Wales, Australia.")}
${p("Any disputes arising from these Terms or participation in Kirtan Saanjh activities shall be subject to the exclusive jurisdiction of the courts of New South Wales.")}
</div>
<div class="section">${sectionHeading("16", "Contact Information")}
${p("Kirtan Saanjh")}
${p("Website: https://kirtan.adxps.com.au")}
${p("Official Ticketing Partner: AD Events")}
${p("For enquiries relating to these Terms &amp; Conditions, event participation, sponsorship, partnerships or general information, please contact the Kirtan Saanjh Management Team through the contact details published on our website.")}
</div>
<div class="section">${sectionHeading("17", "Amendments")}
${p("Kirtan Saanjh may update these Terms &amp; Conditions from time to time.")}
${p("The latest version published on the official website will replace all previous versions and become effective from the date of publication.")}
${p("Continued use of the website or participation in Kirtan Saanjh activities constitutes acceptance of the updated Terms &amp; Conditions.")}
</div>
`;
}

// =============================================================

interface SeedDoc {
  scope: ContentScopeEnum;
  type: SiteContentTypeEnum;
  title: string;
  slug: string;
  body: string;
  effectiveDate: string;
}

const SEED_DOCS: SeedDoc[] = [
  {
    scope: ContentScopeEnum.CORE,
    type: SiteContentTypeEnum.TERMS_OF_SERVICE,
    title: "Terms of Service - AD Express Services",
    slug: "terms-of-service",
    body: coreTerms(),
    effectiveDate: "2023-01-01",
  },
  {
    scope: ContentScopeEnum.CORE,
    type: SiteContentTypeEnum.PRIVACY_POLICY,
    title: "Privacy Policy - AD Express Services",
    slug: "privacy-policy",
    body: corePrivacy(),
    effectiveDate: "2023-01-01",
  },
  {
    scope: ContentScopeEnum.TRAVEL,
    type: SiteContentTypeEnum.TERMS_OF_SERVICE,
    title: "Terms of Service - AD Travel",
    slug: "terms-of-service",
    body: travelTerms(),
    effectiveDate: "2023-01-01",
  },
  {
    scope: ContentScopeEnum.TRAVEL,
    type: SiteContentTypeEnum.PRIVACY_POLICY,
    title: "Privacy Policy | AD Travel",
    slug: "privacy-policy",
    body: travelPrivacy(),
    effectiveDate: "2023-01-01",
  },
  {
    scope: ContentScopeEnum.CONSULT,
    type: SiteContentTypeEnum.TERMS_OF_SERVICE,
    title: "Terms of Service - AD Consult",
    slug: "terms-of-service",
    body: consultTerms(),
    effectiveDate: "2023-01-01",
  },
  {
    scope: ContentScopeEnum.CONSULT,
    type: SiteContentTypeEnum.PRIVACY_POLICY,
    title: "Privacy Policy - AD Consult",
    slug: "privacy-policy",
    body: consultPrivacy(),
    effectiveDate: "2023-01-01",
  },
  {
    scope: ContentScopeEnum.EVENT,
    type: SiteContentTypeEnum.TERMS_OF_SERVICE,
    title: "Terms of Service - AD Event",
    slug: "terms-of-service",
    body: eventTerms(),
    effectiveDate: "2023-01-01",
  },
  {
    scope: ContentScopeEnum.EVENT,
    type: SiteContentTypeEnum.PRIVACY_POLICY,
    title: "Privacy Policy - AD Event",
    slug: "privacy-policy",
    body: eventPrivacy(),
    effectiveDate: "2023-01-01",
  },
  {
    scope: ContentScopeEnum.TAXATION,
    type: SiteContentTypeEnum.TERMS_OF_SERVICE,
    title: "Terms of Service - AD Tax",
    slug: "terms-of-service",
    body: taxationTerms(),
    effectiveDate: "2023-01-01",
  },
  {
    scope: ContentScopeEnum.TAXATION,
    type: SiteContentTypeEnum.PRIVACY_POLICY,
    title: "Privacy Policy - AD Tax",
    slug: "privacy-policy",
    body: taxationPrivacy(),
    effectiveDate: "2023-01-01",
  },
  {
    scope: ContentScopeEnum.KIRTAN_SAANJH,
    type: SiteContentTypeEnum.TERMS_OF_SERVICE,
    title: "Terms & Conditions | Kirtan Saanjh",
    slug: "terms-of-service",
    body: kirtanTerms(),
    effectiveDate: "2026-07-01",
  },
  {
    scope: ContentScopeEnum.KIRTAN_SAANJH,
    type: SiteContentTypeEnum.PRIVACY_POLICY,
    title: "Privacy Policy | Kirtan Saanjh",
    slug: "privacy-policy",
    body: kirtanPrivacy(),
    effectiveDate: "2026-07-01",
  },
];

async function seedSiteContent() {
  try {
    await mongoose.connect(config.mongoose.url);
    console.log("Connected to MongoDB");

    for (const doc of SEED_DOCS) {
      await siteContentModel.findOneAndUpdate(
        {
          scope: doc.scope,
          type: doc.type,
          isDeleted: { $ne: true },
        },
        {
          $set: {
            title: doc.title,
            slug: doc.slug,
            body: doc.body,
            effectiveDate: doc.effectiveDate,
            isPublished: true,
          },
          $setOnInsert: {
            scope: doc.scope,
            type: doc.type,
            isDeleted: false,
          },
        },
        { upsert: true, new: true }
      );
      console.log(
        `Seeded ${doc.scope}/${doc.type}`
      );
    }

    console.log(`Seeding completed. ${SEED_DOCS.length} site contents processed.`);
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  } finally {
    mongoose.connection.close();
  }
}

seedSiteContent();
