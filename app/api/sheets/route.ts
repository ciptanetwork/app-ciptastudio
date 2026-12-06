import { NextRequest, NextResponse } from 'next/server';

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

export async function GET(req: NextRequest) {
  const token = req.headers.get('Authorization');
  if (!token || !token.startsWith('Bearer ')) {
    return NextResponse.json(
      { error: 'Autentikasi Google diperlukan untuk mengakses Google Sheets.' },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action') || 'metadata';
  const spreadsheetId = searchParams.get('spreadsheetId');

  if (!spreadsheetId) {
    return NextResponse.json(
      { error: 'Spreadsheet ID wajib diisi.' },
      { status: 400 }
    );
  }

  try {
    if (action === 'metadata') {
      const res = await fetch(
        `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}?fields=properties.title,spreadsheetUrl,sheets(properties(sheetId,title,gridProperties))`,
        { headers: { Authorization: token } }
      );
      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.error?.message || 'Gagal membaca metadata spreadsheet.' },
          { status: res.status }
        );
      }
      return NextResponse.json(data);
    }

    if (action === 'values') {
      const sheetName = searchParams.get('sheetName');
      if (!sheetName) {
        return NextResponse.json(
          { error: 'Nama tab sheet wajib dipilih.' },
          { status: 400 }
        );
      }
      const range = `'${sheetName.replace(/'/g, "''")}'!A1:AD500`;
      const res = await fetch(
        `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`,
        { headers: { Authorization: token } }
      );
      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.error?.message || 'Gagal membaca isi spreadsheet.' },
          { status: res.status }
        );
      }
      return NextResponse.json(data);
    }

    return NextResponse.json({ error: 'Aksi tidak dikenali.' }, { status: 400 });
  } catch (error) {
    console.error('Google Sheets GET error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat menghubungi Google Sheets API.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const token = req.headers.get('Authorization');
  if (!token || !token.startsWith('Bearer ')) {
    return NextResponse.json(
      { error: 'Autentikasi Google diperlukan untuk memperbarui Google Sheets.' },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const action = body?.action;

    if (action === 'create') {
      const title = body?.title || 'Daftar Client CiptaPostStudio';
      const rows = (body?.rows as string[][]) || [];

      const createRes = await fetch(SHEETS_BASE, {
        method: 'POST',
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          properties: { title },
          sheets: [{ properties: { title: 'Daftar Client' } }],
        }),
      });
      const created = await createRes.json();
      if (!createRes.ok) {
        return NextResponse.json(
          { error: created?.error?.message || 'Gagal membuat spreadsheet baru.' },
          { status: createRes.status }
        );
      }

      const spreadsheetId = created.spreadsheetId;
      if (rows.length > 0) {
        const writeRes = await fetch(
          `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent("'Daftar Client'!A1")}?valueInputOption=USER_ENTERED`,
          {
            method: 'PUT',
            headers: {
              Authorization: token,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ values: rows }),
          }
        );
        if (!writeRes.ok) {
          const writeErr = await writeRes.json();
          return NextResponse.json(
            { error: writeErr?.error?.message || 'Spreadsheet dibuat, namun gagal mengisi baris awal.' },
            { status: writeRes.status }
          );
        }
      }

      return NextResponse.json({
        spreadsheetId: created.spreadsheetId,
        spreadsheetUrl: created.spreadsheetUrl,
        title: created.properties?.title || title,
        sheetTabName: 'Daftar Client',
      });
    }

    if (action === 'update') {
      const spreadsheetId = body?.spreadsheetId;
      const sheetName = body?.sheetName;
      const rows = (body?.rows as string[][]) || [];

      if (!spreadsheetId || !sheetName) {
        return NextResponse.json(
          { error: 'Spreadsheet ID dan nama tab sheet wajib diisi.' },
          { status: 400 }
        );
      }

      const safeTab = `'${String(sheetName).replace(/'/g, "''")}'`;

      // Clear existing content first so deleted clients don't leave stale rows
      await fetch(
        `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${safeTab}!A1:AD500`)}:clear`,
        {
          method: 'POST',
          headers: { Authorization: token },
        }
      );

      const updateRes = await fetch(
        `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${safeTab}!A1`)}?valueInputOption=USER_ENTERED`,
        {
          method: 'PUT',
          headers: {
            Authorization: token,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ values: rows }),
        }
      );
      const updated = await updateRes.json();
      if (!updateRes.ok) {
        return NextResponse.json(
          { error: updated?.error?.message || 'Gagal menulis data ke Google Sheets.' },
          { status: updateRes.status }
        );
      }

      return NextResponse.json({
        updatedRows: updated.updatedRows || rows.length,
        updatedRange: updated.updatedRange,
      });
    }

    return NextResponse.json({ error: 'Aksi tidak valid.' }, { status: 400 });
  } catch (error) {
    console.error('Google Sheets POST error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat menyinkronkan ke Google Sheets.' },
      { status: 500 }
    );
  }
}
