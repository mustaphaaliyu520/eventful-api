import { Request, Response, NextFunction } from "express";
import * as ticketService from "./tickets.service";

export const book = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await ticketService.initiateTicketBooking(
      req.user!.userId,
      req.user!.email,
      req.body
    );
    res.status(201).json({
      success: true,
      message: result.authorizationUrl
        ? "Ticket reserved; complete payment via Paystack"
        : "Ticket confirmed",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

export const verify = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const reference = Array.isArray(req.params.reference)
      ? req.params.reference[0]
      : req.params.reference;
    const result = await ticketService.verifyPaystackPayment(reference);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

export const webhook = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const signature = req.headers["x-paystack-signature"] as string | undefined;
    const rawBody = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(JSON.stringify(req.body));

    await ticketService.handlePaystackWebhook(rawBody, signature);
    res.status(200).json({ received: true });
  } catch (err) {
    next(err);
  }
};

export const myTickets = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const tickets = await ticketService.getUserTickets(req.user!.userId);
    res.status(200).json({
      success: true,
      data: tickets,
    });
  } catch (err) {
    next(err);
  }
};
