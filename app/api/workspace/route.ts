import { NextRequest, NextResponse } from 'next/server';
import { readAgencyDb, writeAgencyDb } from '@/lib/db';
import { AgencyDatabase } from '@/lib/types';

export async function GET() {
  try {
    const db = await readAgencyDb();
    return NextResponse.json(db);
  } catch (error) {
    console.error('Error reading workspace DB:', error);
    return NextResponse.json(
      { error: 'Gagal memuat data workspace.' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as AgencyDatabase;
    if (!body || !Array.isArray(body.clients)) {
      return NextResponse.json(
        { error: 'Payload workspace tidak valid.' },
        { status: 400 }
      );
    }
    const saved = await writeAgencyDb(body);
    return NextResponse.json(saved);
  } catch (error) {
    console.error('Error saving workspace DB:', error);
    return NextResponse.json(
      { error: 'Gagal menyimpan perubahan workspace.' },
      { status: 500 }
    );
  }
}
