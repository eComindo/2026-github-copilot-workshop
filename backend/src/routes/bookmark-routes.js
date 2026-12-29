import { addBookmark, listBookmarks, removeBookmark } from '../services/bookmark-service.js';

const handleError = (reply, error) => {
  if (!error.statusCode) throw error;
  reply.code(error.statusCode);
  return { message: error.message };
};

export default async function bookmarkRoutes(fastify) {
  fastify.get('/api/bookmarks', async (request, reply) => {
    try {
      return { items: await listBookmarks(fastify.db, request.query) };
    } catch (error) {
      return handleError(reply, error);
    }
  });

  fastify.post('/api/bookmarks', async (request, reply) => {
    try {
      const bookmark = await addBookmark(fastify.db, request.body);
      reply.code(201);
      return bookmark;
    } catch (error) {
      return handleError(reply, error);
    }
  });

  fastify.delete('/api/bookmarks/:docType/:docId', async (request, reply) => {
    try {
      const { docType, docId } = request.params;
      if (!(await removeBookmark(fastify.db, docType, docId))) {
        reply.code(404);
        return { message: 'Bookmark not found' };
      }

      return reply.code(204).send();
    } catch (error) {
      return handleError(reply, error);
    }
  });
}
