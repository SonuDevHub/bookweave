import { z } from 'zod';
import { ENQUIRY_STATUSES } from '../../../constants/index.js';
export const updateEnquirySchema = z.object({
    status: z.enum(ENQUIRY_STATUSES).optional(),
    adminNotes: z.string().trim().max(3000).optional(),
});
//# sourceMappingURL=adminEnquiries.validator.js.map