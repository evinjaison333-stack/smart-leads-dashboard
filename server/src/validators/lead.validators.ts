import { z } from 'zod';
import { LeadSource, LeadStatus } from '../types/lead.types';

export const createLeadSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email'),
  status: z.nativeEnum(LeadStatus),
  source: z.nativeEnum(LeadSource),
});

export const updateLeadSchema = createLeadSchema.partial();
