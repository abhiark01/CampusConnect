
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

const ITEM_TYPES = ['LOST', 'FOUND'];
const ITEM_CATEGORIES = [
  'ELECTRONICS',
  'ACCESSORIES',
  'BOOKS',
  'CLOTHING',
  'ID_CARDS',
  'KEYS',
  'BAGS',
  'OTHER',
];

const publicItem = {
  id: true,
  title: true,
  description: true,
  type: true,
  category: true,
  location: true,
  eventDate: true,
  imageUrl: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  owner: {
    select: {
      id: true,
      name: true,
    },
  },
};

function validItemFields(body, partial = false) {
  const errors = [];

  const fields = [
    'title',
    'description',
    'type',
    'category',
    'location',
    'eventDate',
    'imageUrl',
  ];

  if (!partial) {
    for (const field of fields) {
      if (body[field] === undefined) {
        errors.push(`${field} is required.`);
      }
    }
  }

  if (body.title !== undefined &&
      (typeof body.title !== 'string' ||
       body.title.trim().length < 3 ||
       body.title.trim().length > 120)) {
    errors.push('Title must be between 3 and 120 characters.');
  }

  if (body.description !== undefined &&
      (typeof body.description !== 'string' ||
       body.description.trim().length < 10 ||
       body.description.trim().length > 3000)) {
    errors.push('Description must be between 10 and 3000 characters.');
  }

  if (body.type !== undefined && !ITEM_TYPES.includes(body.type)) {
    errors.push('Type must be LOST or FOUND.');
  }

  if (body.category !== undefined &&
      !ITEM_CATEGORIES.includes(body.category)) {
    errors.push('Invalid item category.');
  }

  if (body.location !== undefined &&
      (typeof body.location !== 'string' ||
       body.location.trim().length < 2 ||
       body.location.trim().length > 150)) {
    errors.push('Location must be between 2 and 150 characters.');
  }

  if (body.eventDate !== undefined) {
    const date = new Date(body.eventDate);

    if (typeof body.eventDate !== 'string' ||
        Number.isNaN(date.getTime())) {
      errors.push('A valid event date is required.');
    }
  }

  if (body.imageUrl !== undefined && body.imageUrl !== null &&
      body.imageUrl !== '') {
    try {
      const url = new URL(body.imageUrl);

      if (!['http:', 'https:'].includes(url.protocol)) {
        errors.push('Image URL must use HTTP or HTTPS.');
      }
    } catch {
      errors.push('Image URL must be a valid URL.');
    }
  }

  return errors;
}

router.use(authenticate);

// GET /api/v1/items
router.get('/', async (request, response) => {
  try {
    const { type, category, search, mine } = request.query;

    if (type && !ITEM_TYPES.includes(type)) {
      return response.status(400).json({
        message: 'Invalid item type.',
      });
    }

    if (category && !ITEM_CATEGORIES.includes(category)) {
      return response.status(400).json({
        message: 'Invalid item category.',
      });
    }

    const where = {
      status: 'OPEN',
      ...(type ? { type } : {}),
      ...(category ? { category } : {}),
      ...(mine === 'true' ? { ownerId: request.auth.userId } : {}),
      ...(typeof search === 'string' && search.trim()
        ? {
            OR: [
              { title: { contains: search.trim(), mode: 'insensitive' } },
              { description: { contains: search.trim(), mode: 'insensitive' } },
              { location: { contains: search.trim(), mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const items = await prisma.item.findMany({
      where,
      select: publicItem,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return response.json({
      count: items.length,
      items,
    });
  } catch (error) {
    console.error('List items error:', error);

    return response.status(500).json({
      message: 'Unable to retrieve items.',
    });
  }
});

// POST /api/v1/items
router.post('/', async (request, response) => {
  try {
    const body = request.body ?? {};
    const errors = validItemFields(body);

    if (errors.length) {
      return response.status(400).json({
        message: 'Please correct the item details.',
        errors,
      });
    }

    const item = await prisma.item.create({
      data: {
        title: body.title.trim(),
        description: body.description.trim(),
        type: body.type,
        category: body.category,
        location: body.location.trim(),
        eventDate: new Date(body.eventDate),
        imageUrl: body.imageUrl || null,
        ownerId: request.auth.userId,
      },
      select: publicItem,
    });

    return response.status(201).json({
      message: 'Item reported successfully.',
      item,
    });
  } catch (error) {
    console.error('Create item error:', error);

    return response.status(500).json({
      message: 'Unable to report this item.',
    });
  }
});

// GET /api/v1/items/:id
router.get('/:id', async (request, response) => {
  try {
    const item = await prisma.item.findUnique({
      where: { id: request.params.id },
      select: publicItem,
    });

    if (!item) {
      return response.status(404).json({
        message: 'Item not found.',
      });
    }

    return response.json({ item });
  } catch (error) {
    if (error.code === 'P2023') {
      return response.status(400).json({
        message: 'Invalid item ID.',
      });
    }

    console.error('Get item error:', error);

    return response.status(500).json({
      message: 'Unable to retrieve this item.',
    });
  }
});

// PATCH /api/v1/items/:id
router.patch('/:id', async (request, response) => {
  try {
    const body = request.body ?? {};
    const errors = validItemFields(body, true);

    if (errors.length) {
      return response.status(400).json({
        message: 'Please correct the item details.',
        errors,
      });
    }

    const allowedFields = [
      'title',
      'description',
      'type',
      'category',
      'location',
      'eventDate',
      'imageUrl',
    ];

    const data = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        data[field] = body[field];
      }
    }

    if (Object.keys(data).length === 0) {
      return response.status(400).json({
        message: 'Provide at least one field to update.',
      });
    }

    for (const field of ['title', 'description', 'location']) {
      if (typeof data[field] === 'string') {
        data[field] = data[field].trim();
      }
    }

    if (data.eventDate) {
      data.eventDate = new Date(data.eventDate);
    }

    if (data.imageUrl === '') {
      data.imageUrl = null;
    }

    const existing = await prisma.item.findUnique({
      where: { id: request.params.id },
      select: { ownerId: true },
    });

    if (!existing) {
      return response.status(404).json({
        message: 'Item not found.',
      });
    }

    if (existing.ownerId !== request.auth.userId) {
      return response.status(403).json({
        message: 'You can only edit your own items.',
      });
    }

    const item = await prisma.item.update({
      where: { id: request.params.id },
      data,
      select: publicItem,
    });

    return response.json({
      message: 'Item updated successfully.',
      item,
    });
  } catch (error) {
    if (error.code === 'P2023') {
      return response.status(400).json({
        message: 'Invalid item ID.',
      });
    }

    console.error('Update item error:', error);

    return response.status(500).json({
      message: 'Unable to update this item.',
    });
  }
});

// DELETE /api/v1/items/:id
router.delete('/:id', async (request, response) => {
  try {
    const item = await prisma.item.findUnique({
      where: { id: request.params.id },
      select: { ownerId: true },
    });

    if (!item) {
      return response.status(404).json({
        message: 'Item not found.',
      });
    }

    if (item.ownerId !== request.auth.userId) {
      return response.status(403).json({
        message: 'You can only delete your own items.',
      });
    }

    await prisma.item.delete({
      where: { id: request.params.id },
    });

    return response.json({
      message: 'Item deleted successfully.',
    });
  } catch (error) {
    if (error.code === 'P2023') {
      return response.status(400).json({
        message: 'Invalid item ID.',
      });
    }

    console.error('Delete item error:', error);

    return response.status(500).json({
      message: 'Unable to delete this item.',
    });
  }
});

export default router;