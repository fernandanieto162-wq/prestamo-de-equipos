import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
  crearPrestamo,
  getOrCreateUser,
  listarPrestamos,
  marcarPrestamoDevuelto,
} from './src/db/prestamos.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/prestamos', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      await getOrCreateUser(uid, email);

      const data = await listarPrestamos();
      res.json(data);
    } catch (error: unknown) {
      console.error('GET /api/prestamos error:', error);
      const message =
        error instanceof Error ? error.message : 'Error al consultar préstamos.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/prestamos', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const user = await getOrCreateUser(uid, email);

      const body = (req.body ?? {}) as Record<string, unknown>;
      const creado = await crearPrestamo({
        equipo: body.equipo,
        estudianteNombre: body.estudiante_nombre,
        estudianteDocumento: body.estudiante_documento,
        registradoPorId: user.id,
      });

      const { pendientesCount } = await listarPrestamos();
      res.status(201).json({ prestamo: creado, pendientesCount });
    } catch (error: unknown) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      console.error('POST /api/prestamos error:', error);
      const message =
        error instanceof Error ? error.message : 'Error al registrar préstamo.';
      res.status(500).json({ error: message });
    }
  });

  app.patch(
    '/api/prestamos/:id/devolver',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const rawId = Array.isArray(req.params.id)
          ? req.params.id[0]
          : req.params.id;
        const id = Number(rawId);
        if (!Number.isInteger(id) || id <= 0) {
          res.status(400).json({ error: 'Identificador de préstamo inválido.' });
          return;
        }

        const uid = req.user!.uid;
        const email = req.user!.email ?? '';
        await getOrCreateUser(uid, email);

        const actualizado = await marcarPrestamoDevuelto(id);
        const { pendientesCount } = await listarPrestamos();
        res.json({ prestamo: actualizado, pendientesCount });
      } catch (error: unknown) {
        if (error instanceof NotFoundError) {
          res.status(404).json({ error: error.message });
          return;
        }
        if (error instanceof ConflictError) {
          res.status(409).json({ error: error.message });
          return;
        }
        console.error('PATCH /api/prestamos/:id/devolver error:', error);
        const message =
          error instanceof Error
            ? error.message
            : 'Error al marcar el préstamo como devuelto.';
        res.status(500).json({ error: message });
      }
    },
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env['PORT']) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
