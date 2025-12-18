/**
 * NAVSO Health - Infrastructure Health Check API
 * GET /api/health
 */

import { NextResponse } from 'next/server';
import { redisHealthCheck } from '@/lib/redis';
import { twilioHealthCheck } from '@/lib/twilio';

export async function GET() {
    const [redis, twilio] = await Promise.all([
        redisHealthCheck(),
        twilioHealthCheck(),
    ]);

    const status = {
        status: redis && twilio ? 'healthy' : 'degraded',
        timestamp: new Date().toISOString(),
        services: {
            redis: redis ? 'connected' : 'disconnected',
            twilio: twilio ? 'connected' : 'disconnected',
        },
    };

    return NextResponse.json(status, {
        status: redis && twilio ? 200 : 503,
    });
}
