import { z } from "zod";
import { isValidObjectId } from "mongoose";

import { KirtanSaanjhContentSectionEnum } from "../lib/enums";

const sectionIdSchema = z.nativeEnum(KirtanSaanjhContentSectionEnum, {
  invalid_type_error: "Invalid section id",
});

const pillarSchema = z.object({
  icon: z.string(),
  label: z.string(),
});

const socialLinkSchema = z.object({
  name: z.string(),
  url: z.string().url(),
});

const involvementCardSchema = z.object({
  serial: z.string(),
  heading: z.string(),
  body: z.string(),
  ctaLabel: z.string(),
  ctaHref: z.string(),
  topOffset: z.string().optional(),
});

const benefitItemSchema = z.object({
  icon: z.string(),
  text: z.string(),
});

const sponsorItemSchema = z.object({
  src: z.string(),
  label: z.string(),
});

const eventInfoItemSchema = z.object({
  label: z.string(),
  value: z.string(),
});

const heroContent = z.object({
  welcomeText: z.string().optional(),
  title: z.string().optional(),
  subtitle: z.string().optional(),
  description: z.string().optional(),
  pillars: z.array(pillarSchema).optional(),
  ctaButtons: z
    .array(
      z.object({
        label: z.string(),
        href: z.string(),
        variant: z.enum(["primary", "secondary"]).optional(),
      })
    )
    .optional(),
  backgroundImage: z.string().optional(),
  instrumentsImage: z.string().optional(),
});

const eventInfoBarContent = z.object({
  badgeText: z.string().optional(),
  badgeSubText: z.string().optional(),
  items: z.array(eventInfoItemSchema).optional(),
});

const whyContent = z.object({
  whyLabel: z.string().optional(),
  whyHeading: z.string().optional(),
  whyDescription: z.string().optional(),
  whyBullets: z.array(z.string()).optional(),
  missionLabel: z.string().optional(),
  missionHeading: z.string().optional(),
  missionDescription: z.string().optional(),
  missionListItems: z.array(z.string()).optional(),
  backgroundImage: z.string().optional(),
  diyaImage: z.string().optional(),
});

const getInvolvedContent = z.object({
  label: z.string().optional(),
  heading: z.string().optional(),
  subtitle: z.string().optional(),
  socialLinks: z.array(socialLinkSchema).optional(),
  cards: z.array(involvementCardSchema).optional(),
  backgroundImage: z.string().optional(),
  connectorImages: z
    .object({
      left: z.string().optional(),
      center: z.string().optional(),
      right: z.string().optional(),
    })
    .optional(),
});

const volunteerContent = z.object({
  sideHeading: z.string().optional(),
  sideTitle: z.string().optional(),
  benefits: z.array(benefitItemSchema).optional(),
  formLabel: z.string().optional(),
  formTitle: z.string().optional(),
  formDescription: z.string().optional(),
  helpAreas: z.array(z.string()).optional(),
  buttonText: z.string().optional(),
});

const donationContent = z.object({
  label: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  presetAmounts: z.array(z.number()).optional(),
  horacShare: z.number().optional(),
  horacDescription: z.string().optional(),
  ctaText: z.string().optional(),
  currency: z.string().optional(),
  backgroundImage: z.string().optional(),
  horacLogoImage: z.string().optional(),
});

const communityContent = z.object({
  label: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  defaultImage: z.string().optional(),
});

const headerContent = z.object({
  logoImage: z.string().optional(),
  navLinks: z
    .array(z.object({ title: z.string(), href: z.string() }))
    .optional(),
});

const footerContent = z.object({
  sponsorLabel: z.string().optional(),
  sponsors: z.array(sponsorItemSchema).optional(),
  tagline: z.string().optional(),
  taglineSub: z.string().optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  copyright: z.string().optional(),
  logoImage: z.string().optional(),
  footerImage: z.string().optional(),
});

const sectionContentSchemas: Record<string, z.ZodTypeAny> = {
  [KirtanSaanjhContentSectionEnum.HERO]: heroContent,
  [KirtanSaanjhContentSectionEnum.WHY]: whyContent,
  [KirtanSaanjhContentSectionEnum.GET_INVOLVED]: getInvolvedContent,
  [KirtanSaanjhContentSectionEnum.VOLUNTEER]: volunteerContent,
  [KirtanSaanjhContentSectionEnum.CONTRIBUTION]: donationContent,
  [KirtanSaanjhContentSectionEnum.COMMUNITY]: communityContent,
  [KirtanSaanjhContentSectionEnum.HEADER]: headerContent,
  [KirtanSaanjhContentSectionEnum.FOOTER]: footerContent,
  [KirtanSaanjhContentSectionEnum.EVENT_INFO_BAR]: eventInfoBarContent,
};

const getKirtanSaanjhContentBySection = z.object({
  params: z.object({
    sectionId: sectionIdSchema,
  }),
});

type GetKirtanSaanjhContentBySectionRequest = z.infer<
  typeof getKirtanSaanjhContentBySection
>;

const updateKirtanSaanjhContent = z.object({
  params: z.object({
    sectionId: sectionIdSchema,
  }),
  body: z.object({
    data: z.record(z.unknown()),
  }),
});

type UpdateKirtanSaanjhContentRequest = z.infer<
  typeof updateKirtanSaanjhContent
>;

const getKirtanSaanjhContents = z.object({
  query: z.object({
    limit: z.coerce.number().optional(),
    page: z.coerce.number().optional(),
    sortBy: z.string().optional(),
  }),
});

type GetKirtanSaanjhContentsRequest = z.infer<
  typeof getKirtanSaanjhContents
>;

export {
  getKirtanSaanjhContentBySection,
  type GetKirtanSaanjhContentBySectionRequest,
  updateKirtanSaanjhContent,
  type UpdateKirtanSaanjhContentRequest,
  getKirtanSaanjhContents,
  type GetKirtanSaanjhContentsRequest,
  sectionContentSchemas,
};
