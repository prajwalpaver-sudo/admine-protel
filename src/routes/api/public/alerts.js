import { createFileRoute } from "@tanstack/react-router";

// Public read API for the resident website / mobile app.
// Only published alerts are exposed; drafts stay inside the admin portal.
export const Route = createFileRoute("/api/public/alerts")({
  server: {
    handlers: {
      GET: async ({ request, context }) => {
        const url = new URL(request.url);
        const wardId = url.searchParams.get("ward_id");
        const base44 = context.getBase44();
        const query = { status: "published" };
        if (wardId) query.ward_ids = { $in: [wardId] };
        const page = await base44.entities.Alert.list({ ...query, sort: "-published_at", limit: 100 });
        const alerts = (page?.items || page || []).map((alert) => ({
          id: alert.id,
          title: alert.title,
          description: alert.description,
          category: alert.category,
          severity: alert.severity,
          ward_ids: alert.ward_ids || [],
          ward_names: alert.ward_names || [],
          start_date: alert.start_date,
          end_date: alert.end_date,
          image_urls: alert.image_urls || [],
          published_at: alert.published_at,
        }));
        return Response.json(
          { count: alerts.length, alerts },
          { headers: { "cache-control": "public, max-age=60" } },
        );
      },
    },
  },
});