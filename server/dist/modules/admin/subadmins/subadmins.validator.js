import { z } from 'zod';
export const resetSubadminPasswordSchema = z.object({
    password: z.string().min(8).max(128),
});
//# sourceMappingURL=subadmins.validator.js.map