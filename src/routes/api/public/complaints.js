import { createFileRoute } from "@tanstack/react-router";

// Complaint submission endpoint for the resident website / mobile app.
// The signed-in resident is the creator, so the complaint shows up in the
// admin complaint dashboard with a generated reference number.
export const Route = createFileRoute("/api/public/complaints")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const base44 = context.getBase44();
        const user = await base44.auth.me().catch(() => null);
        if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

        const body = await request.json().catch(() => ({}));
        const { category, description, ward_id, location_text, latitude, longitude, photo_urls } = body || {};
        if (!category || !description || String(description).trim().length < 10) {
          return Response.json(
            { error: "A category and a description of at least 10 characters are required." },
            { status: 400 },
          );
        }

        let wardName = "";
        if (ward_id) {
          const ward = await base44.entities.Ward.get(ward_id).catch(() => null);
          if (ward) wardName = `Ward ${ward.ward_number} · ${ward.name}`;
        }

        const count = await base44.entities.Complaint.count({});
        const complaint = await base44.entities.Complaint.create({
          complaint_code: `CMP-${String(count + 1001).padStart(4, "0")}`,
          resident_id: user.id,
          resident_name: user.full_name || "Resident",
          resident_phone: user.phone || "",
          category,
          description: String(description).trim(),
          ward_id: ward_id || "",
          ward_name: wardName,
          location_text: location_text || "",
          latitude: latitude || null,
          longitude: longitude || null,
          photo_urls: Array.isArray(photo_urls) ? photo_urls.slice(0, 5) : [],
          priority: "medium",
          status: "submitted",
          submitted_at: new Date().toISOString(),
        });
        return Response.json({ complaint_code: complaint.complaint_code, id: complaint.id }, { status: 201 });
      },
    },
  },
});