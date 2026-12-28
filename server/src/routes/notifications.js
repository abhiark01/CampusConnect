
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.use(authenticate);

// GET /api/v1/notifications
router.get('/', async (request, response) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: {
        userId: request.auth.userId,
      },
      select: {
        id: true,
        message: true,
        isRead: true,
        itemId: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 50,
    });

    const unreadCount = notifications.filter(
      (notification) => !notification.isRead
    ).length;

    return response.json({
      count: notifications.length,
      unreadCount,
      notifications,
    });
  } catch (error) {
    console.error('Get notifications error:', error);

    return response.status(500).json({
      message: 'Unable to retrieve notifications.',
    });
  }
});

// PATCH /api/v1/notifications/:id/read
router.patch('/:id/read', async (request, response) => {
  try {
    const result = await prisma.notification.updateMany({
      where: {
        id: request.params.id,
        userId: request.auth.userId,
      },
      data: {
        isRead: true,
      },
    });

    if (result.count === 0) {
      return response.status(404).json({
        message: 'Notification not found.',
      });
    }

    return response.json({
      message: 'Notification marked as read.',
    });
  } catch (error) {
    if (error.code === 'P2023') {
      return response.status(400).json({
        message: 'Invalid notification ID.',
      });
    }

    console.error('Mark notification read error:', error);

    return response.status(500).json({
      message: 'Unable to update notification.',
    });
  }
});

// PATCH /api/v1/notifications/read-all
router.patch('/read-all', async (request, response) => {
  try {
    const result = await prisma.notification.updateMany({
      where: {
        userId: request.auth.userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });

    return response.json({
      message: 'All notifications marked as read.',
      updatedCount: result.count,
    });
  } catch (error) {
    console.error('Mark all notifications read error:', error);

    return response.status(500).json({
      message: 'Unable to update notifications.',
    });
  }
});

export default router;
