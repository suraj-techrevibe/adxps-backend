// type EventTicketBooking = {
//   _id: string; // MongoDB ObjectId as string
//   eventId: string; // reference to Event._id
//   userId: string; // reference to User._id
//   tickets: {
//     type: string; // e.g., "VIP", "General Admission"
//     quantity: number;
//     price: number; // price at booking time
//     currency: string; // e.g., "USD"
//   }[];
//   totalAmount: number; // sum of tickets
//   status: "pending" | "confirmed" | "cancelled" | "refunded";
//   payment: {
//     method: "card" | "paypal" | "wallet" | "bank_transfer";
//     transactionId?: string;
//     paidAt?: Date;
//   };
//   createdAt: Date;
//   updatedAt: Date;
// };
