import { z } from "zod";
import { isValidObjectId } from "mongoose";

import { EventCategoryEnum } from "../lib/enums";

const createEvent = z.object({
  body: z.object({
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
      .min(50, {
        message: "Description must be at least 50 characters long",
      }),
    category: z.nativeEnum(EventCategoryEnum, {
      required_error: "Category is required",
      invalid_type_error: "Category is invalid",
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
        address: z
          .string({
            required_error: "Venue address is required",
            invalid_type_error: "Venue address must be string",
          })
          .trim()
          .min(2, {
            message: "Venue address must be at least 2 characters long",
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
        country: z
          .string({
            required_error: "Venue country is required",
            invalid_type_error: "Venue country must be string",
          })
          .trim()
          .min(2, {
            message: "Venue country must be at least 2 characters long",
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
        start: z.object(
          {
            date: z
              .string({
                required_error: "Start date is required",
                invalid_type_error: "Start date must be string",
              })
              .trim()
              .refine(
                (val) => {
                  const date = new Date(val);
                  return !isNaN(date.getTime());
                },
                { message: "Start date is invalid" }
              ),
            time: z
              .string({
                required_error: "Start time is required",
                invalid_type_error: "Start time must be string",
              })
              .trim()
              .time({
                message: "Start time is invalid",
              }),
          },
          {
            required_error: "Start date info is required",
            invalid_type_error: "Start date info must be object",
          }
        ),
        end: z.object(
          {
            date: z
              .string({
                required_error: "End date is required",
                invalid_type_error: "End date must be string",
              })
              .trim()
              .refine(
                (val) => {
                  const date = new Date(val);
                  return !isNaN(date.getTime());
                },
                { message: "End date is invalid" }
              ),
            time: z
              .string({
                required_error: "End time is required",
                invalid_type_error: "End time must be string",
              })
              .trim()
              .time({
                message: "End time is invalid",
              }),
          },
          {
            required_error: "End date info is required",
            invalid_type_error: "End date info must be object",
          }
        ),
        entry: z
          .string({
            required_error: "Entry time is required",
            invalid_type_error: "Entry time must be string",
          })
          .trim()
          .time({
            message: "Entry time must be date string",
          }),
        timezone: z
          .string({
            required_error: "Timezone is required",
            invalid_type_error: "Timezone must be string",
          })
          .trim()
          .nonempty({
            message: "Timezone must not be empty",
          }),
      },
      {
        required_error: "Schedule info is required",
        invalid_type_error: "Schedule info must be object",
      }
    ),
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
            }),
          currency: z
            .string({
              required_error: "Ticket currency is required",
              invalid_type_error: "Ticket currency must be string",
            })
            .trim()
            .length(3, {
              message: "Ticket currency must be of 3 characters long",
            }),
          quantity: z
            .number({
              required_error: "Ticket quantity is required",
              invalid_type_error: "Ticket quantity must be string",
            })
            .gte(0, {
              message: "Ticket quantity must not be less than 0",
            }),
        }),
        {
          required_error: "Tickets are required",
          invalid_type_error: "Tickets must be array",
        }
      )
      .min(1, {
        message: "Tickets must contain at least one item",
      }),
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
      },
      {
        required_error: "Organizer info is required",
        invalid_type_error: "Organizer info must be object",
      }
    ),
    refundPolicy: z
      .string({
        required_error: "Refund policy is required",
        invalid_type_error: "Refund policy must be string",
      })
      .trim()
      .min(25, {
        message: "Refund policy must be at least 25 characters long",
      }),
    minimumAge: z
      .number({
        required_error: "Minimum age is required",
        invalid_type_error: "Minimum age must be number",
      })
      .gte(0, {
        message: "Minimum age must not less than 0",
      })
      .optional(),
    isTransferable: z.boolean({
      required_error: "IsTransferable is required",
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
  body: z.object({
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
      .min(50, {
        message: "Description must be at least 50 characters long",
      })
      .optional(),
    category: z
      .nativeEnum(EventCategoryEnum, {
        invalid_type_error: "Category is invalid",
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
          address: z
            .string({
              required_error: "Venue address is required",
              invalid_type_error: "Venue address must be string",
            })
            .trim()
            .min(2, {
              message: "Venue address must be at least 2 characters long",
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
          country: z
            .string({
              required_error: "Venue country is required",
              invalid_type_error: "Venue country must be string",
            })
            .trim()
            .min(2, {
              message: "Venue country must be at least 2 characters long",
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
          start: z.object(
            {
              date: z
                .string({
                  required_error: "Start date is required",
                  invalid_type_error: "Start date must be string",
                })
                .trim()
                .refine(
                  (val) => {
                    const date = new Date(val);
                    return !isNaN(date.getTime());
                  },
                  { message: "Start date is invalid" }
                ),
              time: z
                .string({
                  required_error: "Start time is required",
                  invalid_type_error: "Start time must be string",
                })
                .trim()
                .time({
                  message: "Start time is invalid",
                }),
            },
            {
              required_error: "Start date info is required",
              invalid_type_error: "Start date info must be object",
            }
          ),
          end: z.object(
            {
              date: z
                .string({
                  required_error: "End date is required",
                  invalid_type_error: "End date must be string",
                })
                .trim()
                .refine(
                  (val) => {
                    const date = new Date(val);
                    return !isNaN(date.getTime());
                  },
                  { message: "End date is invalid" }
                ),
              time: z
                .string({
                  required_error: "End time is required",
                  invalid_type_error: "End time must be string",
                })
                .trim()
                .time({
                  message: "End time is invalid",
                }),
            },
            {
              required_error: "End date info is required",
              invalid_type_error: "End date info must be object",
            }
          ),
          entry: z
            .string({
              required_error: "Entry time is required",
              invalid_type_error: "Entry time must be string",
            })
            .trim()
            .time({
              message: "Entry time must be date string",
            }),
          timezone: z
            .string({
              required_error: "Timezone is required",
              invalid_type_error: "Timezone must be string",
            })
            .trim()
            .nonempty({
              message: "Timezone must not be empty",
            }),
        },
        {
          invalid_type_error: "Schedule info must be object",
        }
      )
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
            }),
          currency: z
            .string({
              required_error: "Ticket currency is required",
              invalid_type_error: "Ticket currency must be string",
            })
            .trim()
            .length(3, {
              message: "Ticket currency must be of 3 characters long",
            }),
          quantity: z
            .number({
              required_error: "Ticket quantity is required",
              invalid_type_error: "Ticket quantity must be string",
            })
            .gte(0, {
              message: "Ticket quantity must not be less than 0",
            }),
        }),
        {
          invalid_type_error: "Tickets must be array",
        }
      )
      .min(1, {
        message: "Tickets must contain at least one item",
      })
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
        },
        {
          invalid_type_error: "Organizer info must be object",
        }
      )
      .optional(),
    refundPolicy: z
      .string({
        invalid_type_error: "Refund policy must be string",
      })
      .trim()
      .min(25, {
        message: "Refund policy must be at least 25 characters long",
      })
      .optional(),
    minimumAge: z
      .number({
        invalid_type_error: "Minimum age must be number",
      })
      .gte(0, {
        message: "Minimum age must not less than 0",
      })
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
  }),
});

type UpdateEventByIdRequest = z.infer<typeof updateEventById>;

const getPublishedEvents = z.object({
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
  }),
});

type GetPublishedEventsRequest = z.infer<typeof getPublishedEvents>;

const getPublishedEventBySlug = z.object({
  params: z.object({
    eventSlug: z.string(),
  }),
});

type GetPublishedEventBySlugRequest = z.infer<typeof getPublishedEventBySlug>;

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
    isHidden: z.boolean({
      required_error: "IsHidden is required",
      invalid_type_error: "IsHidden must be boolean",
    }),
  }),
});

type ChangeEventStatusByIdRequest = z.infer<typeof changeEventStatusById>;

export {
  createEvent,
  type CreateEventRequest,
  getEvents,
  type GetEventsRequest,
  getEventById,
  type GetEventByIdRequest,
  updateEventById,
  type UpdateEventByIdRequest,
  getPublishedEvents,
  type GetPublishedEventsRequest,
  getPublishedEventBySlug,
  type GetPublishedEventBySlugRequest,
  changeEventStatusById,
  type ChangeEventStatusByIdRequest,
};
