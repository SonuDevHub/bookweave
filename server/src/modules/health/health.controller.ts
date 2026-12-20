import type { Request, Response } from 'express'
import { isDBReady } from '../../config/db.js'

export function getHealth(_req: Request, res: Response) {
  res.status(200).json({
    success: true,
    service: 'bookweave-api',
    status: 'ok',
    timestamp: new Date().toISOString(),
  })
}

export function getReadiness(_req: Request, res: Response) {
  const ready = isDBReady()
  res.status(ready ? 200 : 503).json({
    success: ready,
    database: ready ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  })
}
