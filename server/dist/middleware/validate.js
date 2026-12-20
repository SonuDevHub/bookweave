import { z } from 'zod';
import { AppError } from '../utils/AppError.js';
export function validate(schema, source = 'body') {
    return (req, _res, next) => {
        const raw = req[source];
        const result = schema.safeParse(raw);
        if (!result.success) {
            const firstIssue = result.error.issues[0];
            const message = firstIssue
                ? `${firstIssue.path.length ? firstIssue.path.join('.') + ': ' : ''}${firstIssue.message}`
                : 'Validation failed';
            return next(AppError.badRequest(message, result.error.flatten()));
        }
        if (source === 'body') {
            req.body = result.data;
            req.validatedBody = result.data;
        }
        else if (source === 'query') {
            req.validatedQuery = result.data;
        }
        else {
            req.validatedParams = result.data;
        }
        return next();
    };
}
export const objectIdSchema = z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{24}$/, 'Invalid identifier');
export const idParamSchema = (label = 'id') => z.object({
    [label]: objectIdSchema,
});
//# sourceMappingURL=validate.js.map