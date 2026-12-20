import { z } from 'zod';
export const createRoleSchema = z.object({
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(300).optional().default(''),
    isActive: z.boolean().optional().default(true),
    permissions: z.record(z.string(), z.array(z.string())).optional().default({}),
});
export const updateRoleSchema = createRoleSchema.partial();
//# sourceMappingURL=roles.validator.js.map