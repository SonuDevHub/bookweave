import type { NextFunction, Request, Response } from 'express'
import { z, type ZodSchema } from 'zod'
import { AppError } from '../utils/AppError.js'

export function validate<T extends ZodSchema>(
  schema: T,
  source: 'body' | 'query' | 'params' = 'body'
) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const raw = req[source]
    const result = schema.safeParse(raw)

    if (!result.success) {
      const firstIssue = result.error.issues[0]
      const message = firstIssue
        ? `${firstIssue.path.length ? firstIssue.path.join('.') + ': ' : ''}${firstIssue.message}`
        : 'Validation failed'
      return next(AppError.badRequest(message, result.error.flatten()))
    }

    if (source === 'body') {
      req.body = result.data
      req.validatedBody = result.data
    } else if (source === 'query') {
      req.validatedQuery = result.data
    } else {
      req.validatedParams = result.data
    }

    return next()
  }
}

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid identifier')

export const idParamSchema = (label = 'id') =>
  z.object({
    [label]: objectIdSchema,
  })
