import crypto from "crypto";
import { prisma } from "../../config/db";
import { env } from "../../config/env";
import { BookTicketInput } from "./ticket.schema";

interface PaystackInitializeResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data: {
    status: string;
    reference: string;
    amount: number;
    paid_at?: string;
  };
}

export const initiateTicketBooking = async (
  userId: string,
  userEmail: string,
  data: BookTicketInput
) => {
  const event = await prisma.event.findUnique({
    where: { id: data.eventId },
    include: {
      tickets: {
        where: { status: { in: ["CONFIRMED", "PENDING_PAYMENT"] } },
      },
    },
  });

  if (!event) {
    const err = new Error("Event not found") as Error & { statusCode: number };
    err.statusCode = 404;
    throw err;
  }

  const bookedCount = event.tickets.reduce((sum, ticket) => sum + ticket.quantity, 0);
  if (bookedCount + data.quantity > event.capacity) {
    const err = new Error("Not enough ticket capacity remaining for this event") as Error & {
      statusCode: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const totalAmount = event.priceMinor * data.quantity;
  const reference = `EVT_${crypto.randomBytes(8).toString("hex").toUpperCase()}`;

  // Free event flow: confirm ticket immediately without Paystack charge
  if (totalAmount <= 0) {
    const ticket = await prisma.ticket.create({
      data: {
        eventId: event.id,
        eventeeId: userId,
        quantity: data.quantity,
        status: "CONFIRMED",
      },
    });

    return {
      ticket,
      payment: null,
      authorizationUrl: null,
    };
  }

  // Paid event flow: create pending ticket & payment record, then initialize Paystack
  const amountInKobo = totalAmount;

  const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: userEmail,
      amount: amountInKobo,
      reference,
      metadata: {
        eventId: event.id,
        userId,
        quantity: data.quantity,
      },
    }),
  });

  const paystackData = (await paystackRes.json()) as PaystackInitializeResponse;
  if (!paystackRes.ok || !paystackData.status) {
    const err = new Error(paystackData.message || "Failed to initialize Paystack payment") as Error & {
      statusCode: number;
    };
    err.statusCode = 502;
    throw err;
  }

  const { ticket, payment } = await prisma.$transaction(async (tx) => {
    const createdTicket = await tx.ticket.create({
      data: {
        eventId: event.id,
        eventeeId: userId,
        quantity: data.quantity,
        status: "PENDING_PAYMENT",
      },
    });

    const createdPayment = await tx.payment.create({
      data: {
        eventId: event.id,
        eventeeId: userId,
        ticketId: createdTicket.id,
        amountMinor: totalAmount,
        reference,
        status: "INITIALIZED",
      },
    });

    return { ticket: createdTicket, payment: createdPayment };
  });

  return {
    ticket,
    payment,
    authorizationUrl: paystackData.data.authorization_url,
    accessCode: paystackData.data.access_code,
  };
};

export const verifyPaystackPayment = async (reference: string) => {
  const payment = await prisma.payment.findUnique({
    where: { reference },
    include: { ticket: true },
  });

  if (!payment) {
    const err = new Error("Payment reference not found") as Error & { statusCode: number };
    err.statusCode = 404;
    throw err;
  }

  if (payment.status === "SUCCESS") {
    return { payment, ticket: payment.ticket, alreadyVerified: true };
  }

  const res = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
      },
    }
  );

  const json = (await res.json()) as PaystackVerifyResponse;
  if (!res.ok || !json.status) {
    const err = new Error(json.message || "Unable to verify payment with Paystack") as Error & {
      statusCode: number;
    };
    err.statusCode = 502;
    throw err;
  }

  const isPaid = json.data.status === "success";
  const nextPaymentStatus = isPaid ? "SUCCESS" : "FAILED";
  const nextTicketStatus = isPaid ? "CONFIRMED" : "CANCELLED";

  const updated = await prisma.$transaction(async (tx) => {
    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: nextPaymentStatus,
        paidAt: isPaid ? new Date(json.data.paid_at || Date.now()) : null,
      },
    });

    const updatedTicket = payment.ticketId
      ? await tx.ticket.update({
          where: { id: payment.ticketId },
          data: { status: nextTicketStatus },
        })
      : null;

    return { payment: updatedPayment, ticket: updatedTicket, alreadyVerified: false };
  });

  return updated;
};

export const handlePaystackWebhook = async (rawBody: Buffer, signature?: string) => {
  if (!signature) {
    const err = new Error("Missing Paystack signature") as Error & { statusCode: number };
    err.statusCode = 401;
    throw err;
  }

  const expectedHash = crypto
    .createHmac("sha512", env.PAYSTACK_SECRET_KEY)
    .update(rawBody)
    .digest("hex");

  if (expectedHash !== signature) {
    const err = new Error("Invalid Paystack webhook signature") as Error & { statusCode: number };
    err.statusCode = 401;
    throw err;
  }

  const event = JSON.parse(rawBody.toString("utf8")) as {
    event?: string;
    data?: { reference?: string };
  };

  if (event.event === "charge.success" && event.data?.reference) {
    return verifyPaystackPayment(event.data.reference);
  }

  return { ignored: true, event: event.event };
};

export const getUserTickets = async (userId: string) => {
  return prisma.ticket.findMany({
    where: { eventeeId: userId },
    orderBy: { createdAt: "desc" },
    include: {
      event: {
        select: {
          id: true,
          title: true,
          venue: true,
          startAt: true,
          endAt: true,
        },
      },
      payments: {
        select: {
          id: true,
          reference: true,
          amountMinor: true,
          status: true,
          paidAt: true,
        },
      },
    },
  });
};
