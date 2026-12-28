
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

const claimDetails = {
  id: true,
  message: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  item: {
    select: {
      id: true,
      title: true,
      type: true,
      status: true,
      location: true,
      owner: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
  claimant: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
};

router.use(authenticate);

// POST /api/v1/claims
router.post('/', async (request, response) => {
  try {
    const { itemId, message } = request.body ?? {};

    if (
      typeof itemId !== 'string' ||
      typeof message !== 'string' ||
      message.trim().length < 10 ||
      message.trim().length > 1000
    ) {
      return response.status(400).json({
        message: 'A valid item ID and a message between 10 and 1000 characters are required.',
      });
    }

    const item = await prisma.item.findUnique({
      where: { id: itemId },
      select: {
        id: true,
        title: true,
        type: true,
        status: true,
        ownerId: true,
      },
    });

    if (!item) {
      return response.status(404).json({
        message: 'Item not found.',
      });
    }

    if (item.ownerId === request.auth.userId) {
      return response.status(403).json({
        message: 'You cannot claim your own item.',
      });
    }

    if (item.type !== 'FOUND' || item.status !== 'OPEN') {
      return response.status(400).json({
        message: 'Only open found items can be claimed.',
      });
    }

    const existingClaim = await prisma.claim.findFirst({
      where: {
        itemId,
        claimantId: request.auth.userId,
        status: 'PENDING',
      },
    });

    if (existingClaim) {
      return response.status(409).json({
        message: 'You already have a pending claim for this item.',
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const claim = await tx.claim.create({
        data: {
          itemId,
          claimantId: request.auth.userId,
          message: message.trim(),
        },
        select: claimDetails,
      });

      await tx.notification.create({
        data: {
          userId: item.ownerId,
          itemId,
          message: `Someone submitted a claim for "${item.title}".`,
        },
      });

      return claim;
    });

    return response.status(201).json({
      message: 'Claim submitted successfully.',
      claim: result,
    });
  } catch (error) {
    if (error.code === 'P2023') {
      return response.status(400).json({
        message: 'Invalid item ID.',
      });
    }

    console.error('Create claim error:', error);

    return response.status(500).json({
      message: 'Unable to submit your claim.',
    });
  }
});

// GET /api/v1/claims/my
router.get('/my', async (request, response) => {
  try {
    const claims = await prisma.claim.findMany({
      where: {
        claimantId: request.auth.userId,
      },
      select: claimDetails,
      orderBy: { createdAt: 'desc' },
    });

    return response.json({
      count: claims.length,
      claims,
    });
  } catch (error) {
    console.error('My claims error:', error);

    return response.status(500).json({
      message: 'Unable to retrieve your claims.',
    });
  }
});

// GET /api/v1/claims/received
router.get('/received', async (request, response) => {
  try {
    const claims = await prisma.claim.findMany({
      where: {
        item: {
          ownerId: request.auth.userId,
        },
      },
      select: claimDetails,
      orderBy: { createdAt: 'desc' },
    });

    return response.json({
      count: claims.length,
      claims,
    });
  } catch (error) {
    console.error('Received claims error:', error);

    return response.status(500).json({
      message: 'Unable to retrieve received claims.',
    });
  }
});

// PATCH /api/v1/claims/:id
router.patch('/:id', async (request, response) => {
  try {
    const { status } = request.body ?? {};

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return response.status(400).json({
        message: 'Status must be APPROVED or REJECTED.',
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const claim = await tx.claim.findUnique({
        where: { id: request.params.id },
        include: {
          item: true,
        },
      });

      if (!claim) {
        return { error: 'NOT_FOUND' };
      }

      if (claim.item.ownerId !== request.auth.userId) {
        return { error: 'FORBIDDEN' };
      }

      if (claim.status !== 'PENDING') {
        return { error: 'ALREADY_PROCESSED' };
      }

      if (claim.item.status !== 'OPEN') {
        return { error: 'ITEM_NOT_OPEN' };
      }

      if (status === 'APPROVED') {
        await tx.claim.update({
          where: { id: claim.id },
          data: { status: 'APPROVED' },
        });

        await tx.item.update({
          where: { id: claim.itemId },
          data: { status: 'CLAIMED' },
        });

        await tx.claim.updateMany({
          where: {
            itemId: claim.itemId,
            status: 'PENDING',
            id: { not: claim.id },
          },
          data: { status: 'REJECTED' },
        });
      } else {
        await tx.claim.update({
          where: { id: claim.id },
          data: { status: 'REJECTED' },
        });
      }

      await tx.notification.create({
        data: {
          userId: claim.claimantId,
          itemId: claim.itemId,
          message: status === 'APPROVED'
            ? `Your claim for "${claim.item.title}" was approved.`
            : `Your claim for "${claim.item.title}" was rejected.`,
        },
      });

      return { success: true };
    });

    if (result.error === 'NOT_FOUND') {
      return response.status(404).json({
        message: 'Claim not found.',
      });
    }

    if (result.error === 'FORBIDDEN') {
      return response.status(403).json({
        message: 'Only the item owner can process this claim.',
      });
    }

    if (result.error === 'ALREADY_PROCESSED') {
      return response.status(409).json({
        message: 'This claim has already been processed.',
      });
    }

    if (result.error === 'ITEM_NOT_OPEN') {
      return response.status(409).json({
        message: 'This item is no longer open for claims.',
      });
    }

    return response.json({
      message: `Claim ${status.toLowerCase()} successfully.`,
    });
  } catch (error) {
    if (error.code === 'P2023') {
      return response.status(400).json({
        message: 'Invalid claim ID.',
      });
    }

    console.error('Process claim error:', error);

    return response.status(500).json({
      message: 'Unable to process this claim.',
    });
  }
});

export default router;