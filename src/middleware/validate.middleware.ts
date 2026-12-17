import { NextFunction, Request, Response } from "express";
import { z } from "zod";

export const validate = (schema: z.ZodType) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    });

    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: result.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    if (result.data && typeof result.data === "object" && "body" in result.data) {
      req.body = result.data.body;
    }
    next();
  };
