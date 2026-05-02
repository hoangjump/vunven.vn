import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const MAINTENANCE_FLAG = path.join(process.cwd(), '.maintenance');
const MAINTENANCE_SECRET = process.env.MAINTENANCE_SECRET || process.env.DEPLOY_SECRET || 'vuvanhoang2004';

/**
 * GET /api/maintenance — Check maintenance status
 * POST /api/maintenance?secret=xxx&action=on|off — Toggle maintenance mode
 */
export async function GET() {
  const maintenance = fs.existsSync(MAINTENANCE_FLAG);
  return NextResponse.json({ maintenance });
}

export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get('secret');
  const action = searchParams.get('action');

  // Verify secret
  if (secret !== MAINTENANCE_SECRET) {
    return NextResponse.json({ error: 'Invalid secret' }, { status: 403 });
  }

  if (action === 'on') {
    fs.writeFileSync(MAINTENANCE_FLAG, new Date().toISOString());
    return NextResponse.json({ maintenance: true, message: 'Maintenance mode ON' });
  }

  if (action === 'off') {
    try { fs.unlinkSync(MAINTENANCE_FLAG); } catch { /* ignore */ }
    return NextResponse.json({ maintenance: false, message: 'Maintenance mode OFF' });
  }

  return NextResponse.json({ error: 'Invalid action. Use action=on or action=off' }, { status: 400 });
}
