import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

export const createChamaAction = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ name: z.string().min(3) }))
  .handler(async ({ data }) => {
    const { createChama } = await import('./chama.server');
    return createChama({ name: data.name });
  });

export const joinChamaAction = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ joinCode: z.string().min(3) }))
  .handler(async ({ data }) => {
    const { joinChama } = await import('./chama.server');
    return joinChama({ joinCode: data.joinCode });
  });

export const leaveChamaAction = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ chamaId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { leaveChama } = await import('./chama.server');
    return leaveChama({ chamaId: data.chamaId });
  });

export const getChamaDetailsAction = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ joinCode: z.string().min(3) }))
  .handler(async ({ data }) => {
    const { getChamaDetails } = await import('./chama.server');
    return getChamaDetails({ joinCode: data.joinCode });
  });

export const getMyChamasAction = createServerFn({ method: 'GET' }).handler(async () => {
  const { getMyChamas } = await import('./chama.server');
  return getMyChamas();
});

export const recordChamaContributionAction = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ chamaId: z.string().uuid(), amount: z.number().positive() }))
  .handler(async ({ data }) => {
    const { recordChamaContribution } = await import('./chama.server');
    return recordChamaContribution({ chamaId: data.chamaId, amount: data.amount });
  });

export const removeChamaMemberAction = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ chamaId: z.string().uuid(), memberUserId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { removeChamaMember } = await import('./chama.server');
    return removeChamaMember({ chamaId: data.chamaId, memberUserId: data.memberUserId });
  });
