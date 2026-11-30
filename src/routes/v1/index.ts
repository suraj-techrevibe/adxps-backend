import express from "express";

import healthRoute from "./health.route";
import assetRoute from "./asset.route";
import taxationRoute from "./taxation.route";
import travelRoute from "./travel.route";
import inquiryRoute from "./inquiry.route";
import consultRoute from "./consult.route";
import authRoute from "./auth.route";
import userRoute from "./user.route";
import remitRoute from "./remit.route";
import eventRoute from "./event.route";
import testimonialRoute from "./testimonial.route";
import careerRoute from "./career.route";
import loyaltyRoute from "./loyalty.route";
import referralRoute from "./referral.route";
import voucherRoute from "./voucher.route";
import analyticsRoute from "./analytics.route";
import roleRoute from "./role.route";
import organizerRequestRoute from "./organizerRequest.route";
import contactSubmissionRoute from "./contactSubmission.route";
import kirtanSaanjhRoute from "./kirtanSaanjh.route";
import siteContentRoute from "./siteContent.route";
import queueRoute from "./queue.route";
import auditActivityRoute from "./auditActivity.route";
import agentRoute from "./agent.route";
import agentActivityRoute from "./agentActivity.route";
import aiChatRoute from "./aiChat.route";
import faqRoute from "./faq.route";

const router = express.Router();

const routes = [
  {
    path: "/health",
    route: healthRoute,
  },
  {
    path: "/assets",
    route: assetRoute,
  },
  {
    path: "/taxation",
    route: taxationRoute,
  },
  {
    path: "/travel",
    route: travelRoute,
  },
  {
    path: "/inquiry",
    route: inquiryRoute,
  },
  {
    path: "/consult",
    route: consultRoute,
  },
  {
    path: "/auth",
    route: authRoute,
  },
  {
    path: "/users",
    route: userRoute,
  },
  {
    path: "/remit",
    route: remitRoute,
  },
  {
    path: "/events",
    route: eventRoute,
  },
  {
    path: "/testimonials",
    route: testimonialRoute,
  },
  {
    path: "/careers",
    route: careerRoute,
  },
  {
    path: "/loyalty",
    route: loyaltyRoute,
  },
  {
    path: "/referrals",
    route: referralRoute,
  },
  {
    path: "/vouchers",
    route: voucherRoute,
  },
  {
    path: "/analytics",
    route: analyticsRoute,
  },
  {
    path: "/roles",
    route: roleRoute,
  },
  {
    path: "/organizer-requests",
    route: organizerRequestRoute,
  },
  {
    path: "/contact-submissions",
    route: contactSubmissionRoute,
  },
  {
    path: "/kirtan-saanjh",
    route: kirtanSaanjhRoute,
  },
  {
    path: "/site-content",
    route: siteContentRoute,
  },
  {
    path: "/queues/admin",
    route: queueRoute,
  },
  {
    path: "/audit-activities",
    route: auditActivityRoute,
  },
  {
    path: "/agents",
    route: agentRoute,
  },
  {
    path: "/agent-activities",
    route: agentActivityRoute,
  },
  {
    path: "/ai",
    route: aiChatRoute,
  },
  {
    path: "/faqs",
    route: faqRoute,
  },
];

routes.forEach((route) => {
  router.use(route.path, route.route);
});

export default router;
