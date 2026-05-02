const association = {
  applinks: {
    apps: [],
    details: [
      {
        appID: '7VAZBV4966.byvanhoang.com.vunven',
        paths: ['/s/*', '/connect/telegram*', '/s/post/*'],
      },
    ],
  },
};

export const dynamic = 'force-static';

export async function GET() {
  return Response.json(association, {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
