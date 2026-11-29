import { z } from "zod";
import { isValidObjectId } from "mongoose";
import { isAfter, isBefore } from "date-fns";

import {
  EventBookingTicketStatusEnum,
  EventCategoryEnum,
  EventStatusEnum,
  EventBookingPaymentStatusEnum,
} from "../lib/enums";
import { eventRoles } from "../constants/eventRbac";

const createEvent = z.object({
  body: z
    .object({
      title: z
        .string({
          required_error: "Title is required",
          invalid_type_error: "Title must be string",
        })
        .trim()
        .min(10, {
          message: "Title must be at least 10 characters long",
        }),
      description: z
        .string({
          required_error: "Description is required",
          invalid_type_error: "Description must be string",
        })
        .trim()
        .min(25, {
          message: "Description must be at least 25 characters long",
        }),
      categories: z
        .array(
          z.nativeEnum(EventCategoryEnum, {
            invalid_type_error: "Category is invalid",
          }),
          {
            required_error: "Categories is required",
            invalid_type_error: "Categories must be array",
          }
        )
        .min(1, {
          message: "Categories must contain at least one item",
        }),
      cover: z
        .string({
          required_error: "Cover is required",
          invalid_type_error: "Cover must be string",
        })
        .trim()
        .url({
          message: "Cover must be url",
        }),
      images: z
        .array(
          z
            .string({ invalid_type_error: "Image must be string" })
            .trim()
            .url({ message: "Image must be url" }),
          { invalid_type_error: "Images must be array" }
        )
        .optional(),
      venue: z.object(
        {
          name: z
            .string({
              required_error: "Venue name is required",
              invalid_type_error: "Venue name must be string",
            })
            .trim()
            .min(2, {
              message: "Venue name must be at least 2 characters long",
            }),
          streetAddress: z
            .string({
              required_error: "Venue street address is required",
              invalid_type_error: "Venue street address must be string",
            })
            .trim()
            .min(2, {
              message:
                "Venue street address must be at least 2 characters long",
            }),
          city: z
            .string({
              required_error: "Venue city is required",
              invalid_type_error: "Venue city must be string",
            })
            .trim()
            .min(2, {
              message: "Venue city must be at least 2 characters long",
            }),
          state: z
            .string({
              required_error: "Venue state is required",
              invalid_type_error: "Venue state must be string",
            })
            .trim()
            .min(2, {
              message: "Venue state must be at least 2 characters long",
            }),
          country: z
            .string({
              required_error: "Venue country is required",
              invalid_type_error: "Venue country must be string",
            })
            .trim()
            .min(2, {
              message: "Venue country must be at least 2 characters long",
            }),
          postalCode: z
            .string({
              required_error: "Venue postal code is required",
              invalid_type_error: "Venue postal code must be string",
            })
            .trim()
            .nonempty({
              message: "Venue postal code must not be empty",
            }),
          coordinates: z
            .object({
              lat: z.number({
                required_error: "Latitude is required",
                invalid_type_error: "Latitude must be number",
              }),
              lng: z.number({
                required_error: "Longitude is required",
                invalid_type_error: "Longitude must be number",
              }),
            })
            .nullable()
            .optional(),
        },
        {
          required_error: "Venue info is required",
          invalid_type_error: "Venue info must be object",
        }
      ),
      schedule: z.object(
        {
          timezone: z
            .string({
              required_error: "Timezone is required",
              invalid_type_error: "Timezone must be string",
            })
            .trim()
            .nonempty({
              message: "Timezone must not be empty",
            }),
          occurrences: z
            .array(
              z
                .object({
                  start: z
                    .string({
                      required_error: "Start date is required",
                      invalid_type_error: "Start date must be string",
                    })
                    .trim()
                    .datetime({
                      message: "Start date is invalid",
                    }),
                  end: z
                    .string({
                      required_error: "End date is required",
                      invalid_type_error: "End date must be string",
                    })
                    .trim()
                    .datetime({
                      message: "End date is invalid",
                    }),
                  entry: z
                    .string({
                      required_error: "Entry date is required",
                      invalid_type_error: "Entry date must be string",
                    })
                    .trim()
                    .datetime({
                      message: "Entry date is invalid",
                    }),
                })
                .superRefine((values, ctx) => {
                  if (!isAfter(values.end, values.start)) {
                    ctx.addIssue({
                      code: z.ZodIssueCode.custom,
                      message: "End date must be after start date.",
                      path: ["end"],
                    });
                  }

                  if (!isBefore(values.entry, values.start)) {
                    ctx.addIssue({
                      code: z.ZodIssueCode.custom,
                      message: "Entry date must be before start date.",
                      path: ["entry"],
                    });
                  }
                }),
              {
                required_error: "Occurences are required",
                invalid_type_error: "Occurences must be array",
              }
            )
            .min(1, {
              message: "Schedule must have at least one occurrence",
            }),
        },
        {
          required_error: "Schedule info is required",
          invalid_type_error: "Schedule info must be object",
        }
      ),
      isFree: z.boolean({
        required_error: "IsFree is required",
        invalid_type_error: "IsFree must be boolean",
      }),
      currency: z
        .string({
          invalid_type_error: "Currency must be string",
        })
        .trim()
        .length(3, {
          message: "Currency must be of 3 characters long",
        })
        .nullable()
        .optional(),
      tickets: z
        .array(
          z.object({
            variant: z
              .string({
                required_error: "Ticket variant is required",
                invalid_type_error: "Ticket variant must be string",
              })
              .trim()
              .min(2, {
                message: "Ticket variant must be at least 2 charcters long",
              }),
            price: z
              .number({
                required_error: "Ticket price is required",
                invalid_type_error: "Ticket price must be number",
              })
              .gte(0, {
                message: "Ticket price must not be less than 0",
              })
              .optional(),
            bookingFee: z
              .number({
                invalid_type_error: "Ticket booking fee must be number",
              })
              .gte(0, {
                message: "Ticket booking fee must not be less than 0",
              })
              .optional(),
            isLimited: z.boolean({
              required_error: "Is limited is required",
              invalid_type_error: "Is limited must be boolean",
            }),
            total: z
              .number({
                invalid_type_error: "Ticket total must be number",
              })
              .gte(0, {
                message: "Ticket total must not be less than 0",
              })
              .optional(),
          }),
          {
            required_error: "Tickets are required",
            invalid_type_error: "Tickets must be array",
          }
        )
        .min(1, {
          message: "Tickets must have at least one item",
        }),
      partnersAndCommunities: z
        .array(
          z.object({
            name: z
              .string({
                required_error: "Partner/community name is required",
                invalid_type_error: "Partner/community name must be string",
              })
              .trim()
              .nonempty({
                message: "Partner/community name must not be empty",
              }),
            role: z
              .string({
                required_error: "Partner/community role is required",
                invalid_type_error: "Partner/community role must be string",
              })
              .trim()
              .nonempty({
                message: "Partner/community role must not be empty",
              }),
            phone: z
              .string({
                invalid_type_error: "Partner/community phone must be string",
              })
              .trim()
              .optional(),
            avatar: z
              .string({
                invalid_type_error: "Partner/community avatar must be string",
              })
              .trim()
              .optional(),
          }),
          {
            invalid_type_error: "Partners and communities must be array",
          }
        )
        .optional(),
      organizer: z.object(
        {
          name: z
            .string({
              required_error: "Organizer name is required",
              invalid_type_error: "Organizer name must be string",
            })
            .trim()
            .min(2, {
              message: "Organizer name must be at least 2 characters long",
            }),
          email: z
            .string({
              required_error: "Organizer email is required",
              invalid_type_error: "Organizer email must be string",
            })
            .trim()
            .email({
              message: "Organizer email is invalid",
            }),
          avatar: z
            .string({
              invalid_type_error: "Organizer avatar must be string",
            })
            .trim()
            .optional(),
        },
        {
          required_error: "Organizer info is required",
          invalid_type_error: "Organizer info must be object",
        }
      ),
      policy: z
        .string({
          required_error: "Policy description is required",
          invalid_type_error: "Policy description must be string",
        })
        .trim()
        .nullable()
        .optional(),
      minimumAge: z
        .number({
          invalid_type_error: "Minimum age must be number",
        })
        .gte(0, {
          message: "Minimum age must not less than 0",
        })
        .nullable()
        .optional(),
      isTransferable: z.boolean({
        required_error: "Is Transferable is required",
        invalid_type_error: "IsTransferable must be boolean",
      }),
      tags: z
        .array(
          z
            .string({
              invalid_type_error: "Tag must be string",
            })
            .trim()
            .nonempty({
              message: "Tag must not be empty",
            }),
          {
            invalid_type_error: "Tags must be array",
          }
        )
        .optional(),
      isExternalEvent: z
        .boolean({
          invalid_type_error: "IsExternalEvent must be boolean",
        })
        .optional(),
      redirectLink: z
        .string({
          invalid_type_error: "Redirect link must be string",
        })
        .url({
          message: "Redirect link must be url",
        })
        .nullable()
        .optional(),
      hightlightText: z
        .string({
          invalid_type_error: "Hightlight text must be string",
        })
        .nullable()
        .optional(),
      allowCustomPrice: z
        .boolean({
          invalid_type_error: "Allow custom price must be boolean",
        })
        .optional(),
      customPriceAmounts: z
        .array(
          z.number({
            invalid_type_error: "Custom price amount must be number",
          })
        )
        .optional(),
      customPriceNote: z
        .string({
          invalid_type_error: "Custom price note must be string",
        })
        .optional(),
      platformFeePercent: z
        .number({ invalid_type_error: "Platform fee must be number" })
        .min(0)
        .max(100)
        .optional(),
    })
    .superRefine((values, ctx) => {
      const seen = new Map<string, number>();

      values.tickets.forEach((ticket, index) => {
        const key = ticket.variant.trim().toLowerCase();

        if (seen.has(key)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Ticket variant must be unique",
            path: ["tickets", index, "variant"],
          });
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Duplicate of this ticket name exists",
            path: ["tickets", seen.get(key)!, "variant"],
          });
        } else {
          seen.set(key, index);
        }

        if (ticket.isLimited) {
          if (!ticket.total) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: "Ticket total is required.",
              path: ["tickets", index, "total"],
            });
          }
        }

        if (!values.isFree) {
          if (!ticket.price) {
            ctx.addIssue({
              code: "custom",
              message: "Please enter ticket price.",
              path: ["tickets", index, "price"],
            });
          }

          if (!ticket.bookingFee) {
            ctx.addIssue({
              code: "custom",
              message: "Please enter ticket booking fee.",
              path: ["tickets", index, "bookingFee"],
            });
          }
        }
      });

      if (!values.isFree) {
        if (!values.currency) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Currency is required",
            path: ["currency"],
          });
        }
      }

      if (values.isExternalEvent) {
        if (!values.redirectLink) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Redirect link is required",
            path: ["redirectLink"],
          });
        }
      }
    }),
});

type CreateEventRequest = z.infer<typeof createEvent>;

const getEvents = z.object({
  query: z.object({
    limit: z.coerce
      .number({
        message: "Limit must be number",
      })
      .optional(),
    page: z.coerce
      .number({
        message: "Page must be number",
      })
      .optional(),
    sortBy: z.string().optional(),
    keywords: z.string().optional(),
    categories: z
      .union([
        z.nativeEnum(EventCategoryEnum, {
          invalid_type_error: "Category is invalid",
        }),
        z.array(
          z.nativeEnum(EventCategoryEnum, {
            invalid_type_error: "Category is invalid",
          })
        ),
      ])
      .optional(),
    isFeatured: z
      .enum(["true", "false"], {
        invalid_type_error: "IsFeatured must be boolean",
      })
      .transform((val) => val === "true")
      .optional(),
    status: z
      .union([
        z.nativeEnum(EventStatusEnum, {
          invalid_type_error: "Status is invalid",
        }),
        z.array(
          z.nativeEnum(EventStatusEnum, {
            invalid_type_error: "Status is invalid",
          })
        ),
      ])
      .optional(),
    isFree: z
      .union([
        z
          .enum(["true", "false"], {
            invalid_type_error: "IsFree must be boolean",
          })
          .transform((val) => val === "true"),
        z.array(
          z
            .enum(["true", "false"], {
              invalid_type_error: "IsFree must be boolean",
            })
            .transform((val) => val === "true")
        ),
      ])
      .optional(),
    isExternalEvent: z
      .union([
        z
          .enum(["true", "false"], {
            invalid_type_error: "IsExternalEvent must be boolean",
          })
          .transform((val) => val === "true"),
        z.array(
          z
            .enum(["true", "false"], {
              invalid_type_error: "IsExternalEvent must be boolean",
            })
            .transform((val) => val === "true")
        ),
      ])
      .optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetEventsRequest = z.infer<typeof getEvents>;

const getEventById = z.object({
  params: z.object({
    eventId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "EventId is invalid",
      }
    ),
  }),
});

type GetEventByIdRequest = z.infer<typeof getEventById>;

const updateEventById = z.object({
  params: z.object({
    eventId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "EventId is invalid",
      }
    ),
  }),
  body: z
    .object({
      title: z
        .string({
          invalid_type_error: "Title must be string",
        })
        .trim()
        .min(10, {
          message: "Title must be at least 10 characters long",
        })
        .optional(),
      description: z
        .string({
          invalid_type_error: "Description must be string",
        })
        .trim()
        .min(25, {
          message: "Description must be at least 25 characters long",
        })
        .optional(),
      categories: z
        .array(
          z.nativeEnum(EventCategoryEnum, {
            invalid_type_error: "Category is invalid",
          }),
          {
            invalid_type_error: "Categories must be array",
          }
        )
        .min(1, {
          message: "Categories must contain at least one item",
        })
        .optional(),
      cover: z
        .string({
          invalid_type_error: "Cover must be string",
        })
        .trim()
        .url({
          message: "Cover must be url",
        })
        .optional(),
      images: z
        .array(
          z
            .string({ invalid_type_error: "Image must be string" })
            .trim()
            .url({ message: "Image must be url" }),
          { invalid_type_error: "Images must be array" }
        )
        .optional(),
      venue: z
        .object(
          {
            name: z
              .string({
                required_error: "Venue name is required",
                invalid_type_error: "Venue name must be string",
              })
              .trim()
              .min(2, {
                message: "Venue name must be at least 2 characters long",
              }),
            streetAddress: z
              .string({
                required_error: "Venue street address is required",
                invalid_type_error: "Venue street address must be string",
              })
              .trim()
              .min(2, {
                message:
                  "Venue street address must be at least 2 characters long",
              }),
            city: z
              .string({
                required_error: "Venue city is required",
                invalid_type_error: "Venue city must be string",
              })
              .trim()
              .min(2, {
                message: "Venue city must be at least 2 characters long",
              }),
            state: z
              .string({
                required_error: "Venue state is required",
                invalid_type_error: "Venue state must be string",
              })
              .trim()
              .min(2, {
                message: "Venue state must be at least 2 characters long",
              }),
            country: z
              .string({
                required_error: "Venue country is required",
                invalid_type_error: "Venue country must be string",
              })
              .trim()
              .min(2, {
                message: "Venue country must be at least 2 characters long",
              }),
            postalCode: z
              .string({
                required_error: "Venue postal code is required",
                invalid_type_error: "Venue postal code must be string",
              })
              .trim()
              .nonempty({
                message: "Venue postal code must not be empty",
              }),
            coordinates: z
              .object({
                lat: z.number({
                  required_error: "Latitude is required",
                  invalid_type_error: "Latitude must be number",
                }),
                lng: z.number({
                  required_error: "Longitude is required",
                  invalid_type_error: "Longitude must be number",
                }),
              })
              .nullable()
              .optional(),
          },
          {
            invalid_type_error: "Venue info must be object",
          }
        )
        .optional(),
      schedule: z
        .object(
          {
            timezone: z
              .string({
                required_error: "Timezone is required",
                invalid_type_error: "Timezone must be string",
              })
              .trim()
              .nonempty({
                message: "Timezone must not be empty",
              }),
            occurrences: z
              .array(
                z
                  .object({
                    start: z
                      .string({
                        required_error: "Start date is required",
                        invalid_type_error: "Start date must be string",
                      })
                      .trim()
                      .datetime({
                        message: "Start date is invalid",
                      }),
                    end: z
                      .string({
                        required_error: "End date is required",
                        invalid_type_error: "End date must be string",
                      })
                      .trim()
                      .datetime({
                        message: "End date is invalid",
                      }),
                    entry: z
                      .string({
                        required_error: "Entry date is required",
                        invalid_type_error: "Entry date must be string",
                      })
                      .trim()
                      .datetime({
                        message: "Entry date is invalid",
                      }),
                  })
                  .superRefine((values, ctx) => {
                    if (!isAfter(values.end, values.start)) {
                      ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        message: "End date must be after start date.",
                        path: ["end"],
                      });
                    }

                    if (!isBefore(values.entry, values.start)) {
                      ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        message: "Entry date must be before start date.",
                        path: ["entry"],
                      });
                    }
                  }),
                {
                  required_error: "Occurences are required",
                  invalid_type_error: "Occurences must be array",
                }
              )
              .min(1, {
                message: "Schedule must have at least one occurrence",
              }),
          },
          {
            invalid_type_error: "Schedule info must be object",
          }
        )
        .optional(),
      isFree: z
        .boolean({
          invalid_type_error: "IsFree must be boolean",
        })
        .optional(),
      currency: z
        .string({
          invalid_type_error: "Ticket currency must be string",
        })
        .trim()
        .length(3, {
          message: "Ticket currency must be of 3 characters long",
        })
        .nullable()
        .optional(),
      tickets: z
        .array(
          z.object({
            variant: z
              .string({
                required_error: "Ticket variant is required",
                invalid_type_error: "Ticket variant must be string",
              })
              .trim()
              .min(2, {
                message: "Ticket variant must be at least 2 charcters long",
              }),
            price: z
              .number({
                required_error: "Ticket price is required",
                invalid_type_error: "Ticket price must be number",
              })
              .gte(0, {
                message: "Ticket price must not be less than 0",
              })
              .optional(),
            bookingFee: z
              .number({
                invalid_type_error: "Ticket booking fee must be number",
              })
              .gte(0, {
                message: "Ticket booking fee must not be less than 0",
              })
              .optional(),
            isLimited: z.boolean({
              required_error: "Is limited is required",
              invalid_type_error: "Is limited must be boolean",
            }),
            total: z
              .number({
                invalid_type_error: "Ticket total must be number",
              })
              .gte(0, {
                message: "Ticket total must not be less than 0",
              })
              .optional(),
          }),
          {
            invalid_type_error: "Tickets must be array",
          }
        )
        .min(1, {
          message: "Tickets must have at least one item",
        })
        .optional(),
      partnersAndCommunities: z
        .array(
          z.object({
            name: z
              .string({
                required_error: "Partner/community name is required",
                invalid_type_error: "Partner/community name must be string",
              })
              .trim()
              .nonempty({
                message: "Partner/community name must not be empty",
              }),
            role: z
              .string({
                required_error: "Partner/community role is required",
                invalid_type_error: "Partner/community role must be string",
              })
              .trim()
              .nonempty({
                message: "Partner/community role must not be empty",
              }),
            phone: z
              .string({
                invalid_type_error: "Partner/community phone must be string",
              })
              .trim()
              .optional(),
            avatar: z
              .string({
                invalid_type_error: "Partner/community avatar must be string",
              })
              .trim()
              .optional(),
          }),
          {
            invalid_type_error: "Partners and communities must be array",
          }
        )
        .optional(),
      organizer: z
        .object(
          {
            name: z
              .string({
                invalid_type_error: "Organizer name must be string",
              })
              .trim()
              .min(2, {
                message: "Organizer name must be at least 2 characters long",
              }),
            email: z
              .string({
                required_error: "Organizer email is required",
                invalid_type_error: "Organizer email must be string",
              })
              .trim()
              .email({
                message: "Organizer email is invalid",
              }),
            avatar: z
              .string({
                invalid_type_error: "Organizer avatar must be string",
              })
              .trim()
              .optional(),
          },
          {
            invalid_type_error: "Organizer info must be object",
          }
        )
        .optional(),
      policy: z
        .string({
          required_error: "Policy description is required",
          invalid_type_error: "Policy description must be string",
        })
        .trim()
        .nullable()
        .optional(),
      minimumAge: z
        .number({
          invalid_type_error: "Minimum age must be number",
        })
        .gte(0, {
          message: "Minimum age must not less than 0",
        })
        .nullable()
        .optional(),
      isTransferable: z
        .boolean({
          invalid_type_error: "IsTransferable must be boolean",
        })
        .optional(),
      tags: z
        .array(
          z
            .string({
              invalid_type_error: "Tag must be string",
            })
            .trim()
            .nonempty({
              message: "Tage must not be empty",
            }),
          {
            invalid_type_error: "Tags must be array",
          }
        )
        .optional(),
      isExternalEvent: z
        .boolean({
          invalid_type_error: "IsExternalEvent must be boolean",
        })
        .optional(),
      redirectLink: z
        .string({
          invalid_type_error: "Redirect link must be string",
        })
        .url({
          message: "Redirect link must be url",
        })
        .nullable()
        .optional(),
      hightlightText: z
        .string({
          invalid_type_error: "Hightlight text must be string",
        })
        .nullable()
        .optional(),
      allowCustomPrice: z
        .boolean({
          invalid_type_error: "Allow custom price must be boolean",
        })
        .optional(),
      customPriceAmounts: z
        .array(
          z.number({
            invalid_type_error: "Custom price amount must be number",
          })
        )
        .optional(),
      customPriceNote: z
        .string({
          invalid_type_error: "Custom price note must be string",
        })
        .optional(),
      platformFeePercent: z
        .number({ invalid_type_error: "Platform fee must be number" })
        .min(0)
        .max(100)
        .optional(),
    })
    .superRefine((values, ctx) => {
      const seen = new Map<string, number>();

      if (values.tickets) {
        values.tickets.forEach((ticket, index) => {
          const key = ticket.variant.trim().toLowerCase();

          if (seen.has(key)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: "Ticket variant must be unique",
              path: ["tickets", index, "variant"],
            });
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: "Duplicate of this ticket name exists",
              path: ["tickets", seen.get(key)!, "variant"],
            });
          } else {
            seen.set(key, index);
          }

          if (ticket.isLimited) {
            if (!ticket.total) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Ticket total is required",
                path: ["tickets", index, "total"],
              });
            }
          }

          if (!values.isFree) {
            if (!ticket.price) {
              ctx.addIssue({
                code: "custom",
                message: "Ticket price is required",
                path: ["tickets", index, "price"],
              });
            }

            if (!ticket.bookingFee) {
              ctx.addIssue({
                code: "custom",
                message: "Ticket booking fee is required",
                path: ["tickets", index, "bookingFee"],
              });
            }
          }
        });
      }

      if (values.isFree === false) {
        if (!values.currency) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Currency is required",
            path: ["currency"],
          });
        }
      }

      if (values.isExternalEvent) {
        if (!values.redirectLink) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Redirect link is required",
            path: ["redirectLink"],
          });
        }
      }
    }),
});

type UpdateEventByIdRequest = z.infer<typeof updateEventById>;

const getPublicEvents = z.object({
  query: z.object({
    limit: z.coerce
      .number({
        message: "Limit must be number",
      })
      .optional(),
    page: z.coerce
      .number({
        message: "Page must be number",
      })
      .optional(),
    sortBy: z.string().optional(),
    keywords: z.string().optional(),
    category: z.string().optional(),
    location: z.string().optional(),
    date: z
      .string()
      .optional()
      .refine(
        (val) => {
          if (!val) return true;
          const date = new Date(val);
          return !isNaN(date.getTime());
        },
        { message: "Date is invalid" }
      ),
    isFeatured: z
      .enum(["true", "false"], {
        invalid_type_error: "IsFeatured must be boolean",
      })
      .transform((val) => val === "true")
      .optional(),
    status: z.enum(["upcoming", "past"]).optional(),
    month: z
      .string()
      .optional()
      .transform((val) => {
        if (val === "") {
          const now = new Date();
          return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
        }
        return val;
      }),
    states: z.string().optional(),
    dateFrom: z
      .string()
      .optional()
      .refine(
        (val) => {
          if (!val) return true;
          return !isNaN(new Date(val).getTime());
        },
        { message: "dateFrom is invalid" }
      ),
    dateTo: z
      .string()
      .optional()
      .refine(
        (val) => {
          if (!val) return true;
          return !isNaN(new Date(val).getTime());
        },
        { message: "dateTo is invalid" }
      ),
    priceSort: z
      .enum(["asc", "desc"])
      .optional()
      .refine((val) => (val ? ["asc", "desc"].includes(val) : true), {
        message: "Price sort must be 'asc' or 'desc'",
      }),
  }),
});

type GetPublicEventsRequest = z.infer<typeof getPublicEvents>;

const getPublicEventBySlug = z.object({
  params: z.object({
    eventSlug: z.string(),
  }),
});

type GetPublicEventBySlugRequest = z.infer<typeof getPublicEventBySlug>;

const changeEventStatusById = z.object({
  params: z.object({
    eventId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "EventId is invalid",
      }
    ),
  }),
  body: z.object({
    status: z.nativeEnum(EventStatusEnum, {
      message: "Status is invalid",
    }),
  }),
});

type ChangeEventStatusByIdRequest = z.infer<typeof changeEventStatusById>;

const featureEventById = z.object({
  params: z.object({
    eventId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "EventId is invalid",
      }
    ),
  }),
  body: z.object({
    isFeatured: z
      .boolean({
        invalid_type_error: "IsFeatured must be boolean",
      })
      .optional(),
    isEOM: z
      .boolean({
        invalid_type_error: "IsEOM must be boolean",
      })
      .optional(),
  }),
});

type FeatureEventByIdRequest = z.infer<typeof featureEventById>;

const checkoutEventTickets = z.object({
  params: z.object({
    eventSlug: z.string(),
  }),
  body: z.object({
    promoCode: z.string().trim().min(1).max(40).optional(),
    tickets: z
      .array(
        z.object({
          variant: z
            .string({
              required_error: "Ticket variant is required",
              invalid_type_error: "Ticket variant must be string",
            })
            .trim()
            .nonempty({
              message: "Ticket variant must not be empty",
            }),
          quantity: z
            .number({
              required_error: "Ticket quantity is required",
              invalid_type_error: "Ticket quantity must be number",
            })
            .gt(0, {
              message: "Ticket quantity must be greater than 0",
            }),
        })
      )
      .min(1, {
        message: "Tickets must contain at least one item",
      }),
  }),
});

type CheckoutEventTicketsRequest = z.infer<typeof checkoutEventTickets>;

const reserveFreeEvent = z.object({
  params: z.object({
    eventSlug: z.string(),
  }),
  body: z.object({
    ticketVariant: z
      .string({
        required_error: "Ticket variant is required",
        invalid_type_error: "Ticket variant must be string",
      })
      .nonempty({
        message: "Ticket variant must not be empty",
      }),
    customer: z.object({
      name: z
        .string({
          required_error: "Customer name is required",
          invalid_type_error: "Customer name must be string",
        })
        .trim()
        .nonempty({
          message: "Customer name must not be empty",
        }),
      email: z
        .string({
          required_error: "Customer email is required",
          invalid_type_error: "Customer email must be string",
        })
        .trim()
        .email({
          message: "Customer email is invalid",
        }),
      phone: z
        .string({
          required_error: "Customer phone is required",
          invalid_type_error: "Customer phone must be string",
        })
        .trim()
        .nonempty({
          message: "Customer phone must not be empty",
        }),
    }),
  }),
});

type ReserveFreeEventRequest = z.infer<typeof reserveFreeEvent>;

const createEventBookingByAdmin = z.object({
  params: z.object({
    eventId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Event Id is invalid",
      }
    ),
  }),
  body: z.object({
    tickets: z
      .array(
        z.object({
          variant: z
            .string({
              required_error: "Ticket variant is required",
              invalid_type_error: "Ticket variant must be string",
            })
            .trim()
            .nonempty({
              message: "Ticket variant must not be empty",
            }),
          quantity: z
            .number({
              required_error: "Ticket quantity is required",
              invalid_type_error: "Ticket quantity must be number",
            })
            .gt(0, {
              message: "Ticket quantity must be greater than 0",
            }),
        })
      )
      .min(1, {
        message: "Tickets must contain at least one item",
      }),
    customer: z.object({
      name: z
        .string({
          required_error: "Customer name is required",
          invalid_type_error: "Customer name must be string",
        })
        .trim()
        .nonempty({
          message: "Customer name must not be empty",
        }),
      email: z
        .string({
          required_error: "Customer email is required",
          invalid_type_error: "Customer email must be string",
        })
        .trim()
        .email({
          message: "Customer email is invalid",
        }),
      phone: z
        .string({
          required_error: "Customer phone is required",
          invalid_type_error: "Customer phone must be string",
        })
        .trim()
        .nonempty({
          message: "Customer phone must not be empty",
        }),
    }),
    paymentMethod: z
      .string({
        required_error: "Paymethod method is required",
        invalid_type_error: "Paymethod method must be string",
      })
      .trim()
      .nonempty({
        message: "Payment method must not be empty",
      }),
  }),
});

type CreateEventBookingByAdminRequest = z.infer<
  typeof createEventBookingByAdmin
>;

const inviteGuest = z.object({
  params: z.object({
    eventId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Event Id is invalid",
      }
    ),
  }),
  body: z.object({
    email: z
      .string({
        required_error: "Guest email is required",
        invalid_type_error: "Guest email must be string",
      })
      .trim()
      .email({
        message: "Guest email is invalid",
      }),
    name: z
      .string({
        invalid_type_error: "Guest name must be string",
      })
      .trim()
      .optional(),
    phone: z
      .string({
        invalid_type_error: "Guest phone must be string",
      })
      .trim()
      .optional(),
  }),
});

type InviteGuestRequest = z.infer<typeof inviteGuest>;

const getEventBookings = z.object({
  query: z.object({
    limit: z.coerce
      .number({
        message: "Limit must be number",
      })
      .optional(),
    page: z.coerce
      .number({
        message: "Page must be number",
      })
      .optional(),
    sortBy: z.string().optional(),
    keywords: z.string().optional(),
    eventId: z
      .string()
      .refine(
        (val) => {
          return isValidObjectId(val);
        },
        {
          message: "Event id is invalid",
        }
      )
      .optional(),
    ticketVariant: z.union([z.string(), z.array(z.string())]).optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
    isFree: z
      .union([
        z
          .enum(["true", "false"], {
            invalid_type_error: "IsFree must be boolean",
          })
          .transform((val) => val === "true"),
        z.array(
          z
            .enum(["true", "false"], {
              invalid_type_error: "IsFree must be boolean",
            })
            .transform((val) => val === "true")
        ),
      ])
      .optional(),
    paymentStatus: z.string().optional(),
    ticketStatus: z.string().optional(),
  }),
});

type GetEventBookingsRequest = z.infer<typeof getEventBookings>;

const getEventBookingById = z.object({
  params: z.object({
    eventBookingId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Event Booking Id is invalid",
      }
    ),
  }),
});

type GetEventBookingByIdRequest = z.infer<typeof getEventBookingById>;

const changeEventBookingPaymentById = z.object({
  params: z.object({
    eventBookingId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Event Booking Id is invalid",
      }
    ),
  }),
  body: z.object({
    method: z
      .string({
        invalid_type_error: "Payment method must be string",
      })
      .trim()
      .nonempty({
        message: "Payment method must not be empty",
      })
      .optional(),
    status: z
      .nativeEnum(EventBookingPaymentStatusEnum, {
        invalid_type_error: "Payment status is invalid",
      })
      .optional(),
  }),
});

type ChangeEventBookingPaymentByIdRequest = z.infer<
  typeof changeEventBookingPaymentById
>;

const changeEventTicketStatusById = z.object({
  params: z.object({
    eventTicketId: z.string(),
  }),
  body: z.object({
    status: z.nativeEnum(EventBookingTicketStatusEnum, {
      required_error: "Status is required",
      invalid_type_error: "Status is invalid",
    }),
  }),
});

type ChangeEventTicketStatusByIdRequest = z.infer<
  typeof changeEventTicketStatusById
>;

const verifyEventTicketById = z.object({
  body: z.object({
    ticketId: z.string(),
    // ticketToken: z.string(),
  }),
});

type VerifyEventTicketByIdRequest = z.infer<typeof verifyEventTicketById>;

// Event User Management
const getEventManagementUsers = z.object({
  params: z.object({
    eventId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "EventId is invalid",
      }
    ),
  }),
});

type GetEventManagementUsersRequest = z.infer<typeof getEventManagementUsers>;

const assignUserToEvent = z.object({
  params: z.object({
    eventId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "EventId is invalid",
      }
    ),
  }),
  body: z.object({
    userId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "UserId is invalid",
      }
    ),
    role: z.enum(Object.values(eventRoles) as [string, ...string[]], {
      required_error: "Role is required",
      invalid_type_error: "Role is invalid",
    }),
  }),
});

const inviteUserToEvent = z.object({
  params: z.object({
    eventId: z
      .string()
      .refine((val) => isValidObjectId(val), { message: "EventId is invalid" }),
  }),
  body: z.object({
    email: z.string().trim().email("Email is invalid"),
    role: z.enum(Object.values(eventRoles) as [string, ...string[]], {
      required_error: "Role is required",
      invalid_type_error: "Role is invalid",
    }),
  }),
});

type InviteUserToEventRequest = z.infer<typeof inviteUserToEvent>;

type AssignUserToEventRequest = z.infer<typeof assignUserToEvent>;

const removeUserFromEvent = z.object({
  params: z.object({
    eventId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "EventId is invalid",
      }
    ),
    userId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "UserId is invalid",
      }
    ),
  }),
});

type RemoveUserFromEventRequest = z.infer<typeof removeUserFromEvent>;

// Event Gallery Image
const addEventGalleryImage = z.object({
  body: z.object({
    url: z
      .string({
        required_error: "Image URL is required",
        invalid_type_error: "Image URL must be string",
      })
      .trim()
      .url({ message: "Image URL must be a valid URL" }),
    rank: z
      .number({ invalid_type_error: "Rank must be number" })
      .int({ message: "Rank must be an integer" })
      .gte(1, { message: "Rank must be 1 or greater" })
      .optional(),
    isActive: z
      .boolean({ invalid_type_error: "IsActive must be boolean" })
      .optional(),
  }),
});

type AddEventGalleryImageRequest = z.infer<typeof addEventGalleryImage>;

const getEventGalleryImages = z.object({
  query: z.object({
    limit: z.coerce.number({ message: "Limit must be number" }).optional(),
    page: z.coerce.number({ message: "Page must be number" }).optional(),
    sortBy: z.string().optional(),
    isActive: z
      .enum(["true", "false"], {
        invalid_type_error: "IsActive must be true or false",
      })
      .transform((val) => val === "true")
      .optional(),
  }),
});

type GetEventGalleryImagesRequest = z.infer<typeof getEventGalleryImages>;

const getPublicEventGalleryImages = z.object({});

type GetPublicEventGalleryImagesRequest = z.infer<
  typeof getPublicEventGalleryImages
>;

const updateEventGalleryImageById = z.object({
  params: z.object({
    imageId: z.string().refine((val) => isValidObjectId(val), {
      message: "ImageId is invalid",
    }),
  }),
  body: z
    .object({
      url: z
        .string({ invalid_type_error: "Image URL must be string" })
        .trim()
        .url({ message: "Image URL must be a valid URL" })
        .optional(),
      isActive: z
        .boolean({ invalid_type_error: "IsActive must be boolean" })
        .optional(),
    })
    .refine((data) => data.url !== undefined || data.isActive !== undefined, {
      message: "At least one field must be provided for update",
    }),
});

type UpdateEventGalleryImageByIdRequest = z.infer<
  typeof updateEventGalleryImageById
>;

const reorderEventGalleryImageById = z.object({
  params: z.object({
    imageId: z.string().refine((val) => isValidObjectId(val), {
      message: "ImageId is invalid",
    }),
  }),
  body: z.object({
    rank: z
      .number({
        required_error: "Rank is required",
        invalid_type_error: "Rank must be number",
      })
      .int({ message: "Rank must be an integer" })
      .gte(1, { message: "Rank must be 1 or greater" }),
  }),
});

type ReorderEventGalleryImageByIdRequest = z.infer<
  typeof reorderEventGalleryImageById
>;

const reorderEventGalleryImages = z.object({
  body: z.object({
    ids: z
      .array(
        z.string().refine((val) => isValidObjectId(val), {
          message: "ImageId is invalid",
        }),
        {
          required_error: "Ids are required",
          invalid_type_error: "Ids must be an array",
        }
      )
      .min(1, { message: "At least one image id is required" })
      .refine((ids) => new Set(ids).size === ids.length, {
        message: "Ids must be unique",
      }),
  }),
});

type ReorderEventGalleryImagesRequest = z.infer<
  typeof reorderEventGalleryImages
>;

const deleteEventGalleryImageById = z.object({
  params: z.object({
    imageId: z.string().refine((val) => isValidObjectId(val), {
      message: "ImageId is invalid",
    }),
  }),
});

type DeleteEventGalleryImageByIdRequest = z.infer<
  typeof deleteEventGalleryImageById
>;

const CreateContactMessageSchema = z.object({
  body: z.object({
    firstName: z
      .string({
        required_error: "First name is required",
        invalid_type_error: "First name must be string",
      })
      .trim()
      .nonempty({
        message: "First name must not be empty",
      }),
    lastName: z
      .string({
        required_error: "Last name is required",
        invalid_type_error: "Last name must be string",
      })
      .trim()
      .nonempty({
        message: "Last name must not be empty",
      }),
    email: z
      .string({
        required_error: "Email is required",
        invalid_type_error: "Email must be string",
      })
      .trim()
      .email({
        message: "Email is invalid",
      }),
    phone: z
      .string({
        required_error: "Phone number is required",
        invalid_type_error: "Phone number must be string",
      })
      .trim()
      .nonempty({
        message: "Phone number must not be empty",
      }),
    message: z
      .string({
        required_error: "Message is required",
        invalid_type_error: "Message must be string",
      })
      .trim()
      .min(10, {
        message: "Message must be at least 10 characters long",
      }),
    helpType: z
      .string({
        invalid_type_error: "Help type must be string",
      })
      .trim()
      .optional(),
  }),
});

type CreateContactMessageRequest = z.infer<typeof CreateContactMessageSchema>;

const getContactMessages = z.object({
  query: z.object({
    limit: z.coerce.number({ message: "Limit must be number" }).optional(),
    page: z.coerce.number({ message: "Page must be number" }).optional(),
    sortBy: z.string().optional(),
    keywords: z.string().optional(),
  }),
});

type GetContactMessagesRequest = z.infer<typeof getContactMessages>;

const createCustomPriceCheckout = z.object({
  params: z.object({
    eventSlug: z.string(),
  }),
  body: z.object({
    amount: z
      .number({
        required_error: "Amount is required",
        invalid_type_error: "Amount must be a number",
      })
      .min(0, {
        message: "Amount must be 0 or greater",
      }),
    currency: z
      .string({
        required_error: "Currency is required",
        invalid_type_error: "Currency must be string",
      })
      .trim()
      .length(3, {
        message: "Currency must be of 3 characters long",
      }),
    donor: z
      .object({
        name: z
          .string({
            invalid_type_error: "Donor name must be string",
          })
          .trim()
          .optional(),
        email: z
          .string({
            invalid_type_error: "Donor email must be string",
          })
          .trim()
          .email({
            message: "Donor email is invalid",
          })
          .optional(),
        phone: z
          .string({
            invalid_type_error: "Donor phone must be string",
          })
          .trim()
          .optional(),
      })
      .optional(),
    ticketVariant: z
      .string({
        required_error: "Ticket variant is required",
        invalid_type_error: "Ticket variant must be string",
      })
      .trim(),
  }),
});

type CreateCustomPriceCheckoutRequest = z.infer<
  typeof createCustomPriceCheckout
>;

const deleteEventById = z.object({
  params: z.object({
    eventId: z.string().refine((val) => isValidObjectId(val), {
      message: "EventId is invalid",
    }),
  }),
});

type DeleteEventByIdRequest = z.infer<typeof deleteEventById>;

const deleteEventBookingById = z.object({
  params: z.object({
    eventBookingId: z.string().refine((val) => isValidObjectId(val), {
      message: "EventBookingId is invalid",
    }),
  }),
});

type DeleteEventBookingByIdRequest = z.infer<typeof deleteEventBookingById>;

const deleteEventContactMessageById = z.object({
  params: z.object({
    contactMessageId: z.string().refine((val) => isValidObjectId(val), {
      message: "ContactMessageId is invalid",
    }),
  }),
});

type DeleteEventContactMessageByIdRequest = z.infer<
  typeof deleteEventContactMessageById
>;

export {
  createEvent,
  type CreateEventRequest,
  getEvents,
  type GetEventsRequest,
  getEventById,
  type GetEventByIdRequest,
  updateEventById,
  type UpdateEventByIdRequest,
  getPublicEvents,
  type GetPublicEventsRequest,
  getPublicEventBySlug,
  type GetPublicEventBySlugRequest,
  changeEventStatusById,
  type ChangeEventStatusByIdRequest,
  featureEventById,
  type FeatureEventByIdRequest,
  checkoutEventTickets,
  type CheckoutEventTicketsRequest,
  reserveFreeEvent,
  type ReserveFreeEventRequest,
  getEventBookings,
  createEventBookingByAdmin,
  type CreateEventBookingByAdminRequest,
  inviteGuest,
  type InviteGuestRequest,
  type GetEventBookingsRequest,
  getEventBookingById,
  type GetEventBookingByIdRequest,
  changeEventBookingPaymentById,
  type ChangeEventBookingPaymentByIdRequest,
  changeEventTicketStatusById,
  type ChangeEventTicketStatusByIdRequest,
  verifyEventTicketById,
  type VerifyEventTicketByIdRequest,
  getEventManagementUsers,
  type GetEventManagementUsersRequest,
  assignUserToEvent,
  inviteUserToEvent,
  type AssignUserToEventRequest,
  removeUserFromEvent,
  type RemoveUserFromEventRequest,
  addEventGalleryImage,
  type AddEventGalleryImageRequest,
  getEventGalleryImages,
  type GetEventGalleryImagesRequest,
  getPublicEventGalleryImages,
  type GetPublicEventGalleryImagesRequest,
  updateEventGalleryImageById,
  type UpdateEventGalleryImageByIdRequest,
  reorderEventGalleryImageById,
  type ReorderEventGalleryImageByIdRequest,
  reorderEventGalleryImages,
  type ReorderEventGalleryImagesRequest,
  deleteEventGalleryImageById,
  type DeleteEventGalleryImageByIdRequest,
  CreateContactMessageSchema,
  type CreateContactMessageRequest,
  getContactMessages,
  type GetContactMessagesRequest,
  createCustomPriceCheckout,
  type CreateCustomPriceCheckoutRequest,
  deleteEventById,
  type DeleteEventByIdRequest,
  deleteEventBookingById,
  type DeleteEventBookingByIdRequest,
  deleteEventContactMessageById,
  type DeleteEventContactMessageByIdRequest,
};
