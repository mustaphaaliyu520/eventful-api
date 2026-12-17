import { Request, Response, NextFunction } from "express";
import * as reminderService from "./reminder.service";

export const create = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const reminder = await reminderService.createReminder(req.user!.userId, req.body);
    res.status(201).json({
      success: true,
      message: "Reminder scheduled successfully",
      data: reminder,
    });
  } catch (err) {
    next(err);
  }
};

export const index = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const reminders = await reminderService.getUserReminders(req.user!.userId);
    res.status(200).json({
      success: true,
      data: reminders,
    });
  } catch (err) {
    next(err);
  }
};

export const remove = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const reminderId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    await reminderService.deleteReminder(reminderId, req.user!.userId);
    res.status(200).json({
      success: true,
      message: "Reminder deleted successfully",
    });
  } catch (err) {
    next(err);
  }
};
