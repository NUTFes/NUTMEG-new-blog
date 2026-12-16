export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const articleId = '43241f19-2063-801b-9f0a-c22f32b2454e';
const thumbnailUrl = 'https://prod-files-secure.s3.us-west-2.amazonaws.com/a21ae404-4eac-4eed-b6b5-833928f03f50/0cd92cb2-64fe-46f6-9f26-0b338da7a267/image.png';

export async function GET() {
  const url = `https://www.notion.so/image/${encodeURIComponent(thumbnailUrl)}?table=block&id=${articleId}&width=1200&cache=v2`;
  try {
    const response = await fetch(url);
    const contentType = response.headers.get('content-type');
    if (!response.ok || !contentType?.startsWith('image/')) {
      return new Response(`Notion response: ${response.status} ${contentType}`, { status: 502 });
    }
    return new Response(response.body, { headers: { 'content-type': contentType } });
  } catch (error) {
    return new Response(String(error), { status: 502 });
  }
}
