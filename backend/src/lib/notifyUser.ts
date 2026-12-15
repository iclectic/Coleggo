import { NotificationPriority, NotificationType } from '@prisma/client';
import { prisma } from './prisma';
import { isInQuietHours } from './quietHours';
import { getPushDeliveryProvider } from './pushDelivery';

export async function notifyUser(input: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  priority?: NotificationPriority;
  contextRoute?: string | null;
}) {
  const priority = input.priority ?? NotificationPriority.normal;
  const contextRoute = input.contextRoute?.trim() || null;
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      contextRoute,
      priority,
    },
  });

  const profile = await prisma.profile.findUnique({ where: { userId: input.userId } });
  const quiet = profile
    ? isInQuietHours(new Date(), profile.quietHoursStart, profile.quietHoursEnd)
    : false;

  if (!quiet) {
    await getPushDeliveryProvider().enqueue({
      userId: input.userId,
      title: input.title,
      body: input.body,
      type: input.type,
      contextRoute,
    });
  } else {
    await getPushDeliveryProvider().enqueue({
      userId: input.userId,
      title: input.title,
      body: input.body,
      type: input.type,
      contextRoute,
      quietHoursDeferred: true,
    });
  }

  return notification;
}
