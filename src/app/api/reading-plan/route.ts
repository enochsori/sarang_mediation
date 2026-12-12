
import { qtDb } from '@/lib/qt-server';
import { isValidDate } from '@/lib/date-policy';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const start = params.get('start') ?? '';
  const end = params.get('end') ?? '';

  if (
    !isValidDate(start) ||
    !isValidDate(end) ||
    start > end ||
    start.slice(0, 7) !== end.slice(0, 7)
  ) {
    return Response.json(
      { error: 'Invalid range' },
      { status: 400 }
    );
  }

  const headers = {
    'Cache-Control': 'private, no-store',
  };

  const { data, error } = await qtDb(true)
    .from('meditations')
    .select('publish_date, book, chapter_range')
    .gte('publish_date', start)
    .lte('publish_date', end);

  if (error) {
    return Response.json(
      { error: 'Unavailable' },
      { status: 500, headers }
    );
  }

  return Response.json(data ?? [], { headers });
}
