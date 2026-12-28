import jwt from 'jsonwebtoken';

export function authenticate(request, response, next) {
  const authorization = request.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    return response.status(401).json({
      message: 'Authentication required.',
    });
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return response.status(401).json({
      message: 'Authentication required.',
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    if (typeof payload !== 'object' || typeof payload.sub !== 'string') {
      return response.status(401).json({
        message: 'Invalid or expired token.',
      });
    }

    request.auth = { userId: payload.sub };
    next();
  } catch {
    return response.status(401).json({
      message: 'Invalid or expired token.',
    });
  }
}
