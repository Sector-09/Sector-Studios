
const ALLOWED_ORIGINS = new Set([
  "https://sector09studios.com",
  "https://www.sector09studios.com"
]);

function corsHeaders(origin) {
  const headers = new Headers({
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400"
  });

  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }

  return headers;
}

function json(data, status, origin) {
  const headers = corsHeaders(origin);

  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(JSON.stringify(data), {
    status,
    headers
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const url = new URL(request.url);

    // Handle browser CORS preflight requests.
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(origin)
      });
    }

    // Only allow requests from our website origins.
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "Origin not allowed" }, 403, null);
    }

    // Check whether the API is running.
    if (request.method === "GET" && url.pathname === "/health") {
      return json({
        ok: true,
        service: "sector09-api",
        message: "Sector 09 API is online."
      }, 200, origin);
    }

    // Retrieve active departments from D1.
    if (request.method === "GET" && url.pathname === "/departments") {
      if (!env.DB) {
        return json({
          error: "Database is not configured"
        }, 503, origin);
      }

      try {
        const { results } = await env.DB.prepare(`
          SELECT slug, name, description, sort_order
          FROM departments
          WHERE is_active = 1
          ORDER BY sort_order ASC
        `).all();

        return json({
          ok: true,
          count: results.length,
          departments: results
        }, 200, origin);

      } catch (error) {
        console.error("Department query failed:", error);

        return json({
          error: "Unable to retrieve departments"
        }, 500, origin);
      }
    }

    // Retrieve publicly visible collective members.
    if (request.method === "GET" && url.pathname === "/members") {
      if (!env.DB) {
        return json({
          error: "Database is not configured"
        }, 503, origin);
      }

      try {
        // Retrieve active, publicly visible members.
        const { results: memberRows } = await env.DB.prepare(`
          SELECT
            id,
            slug,
            display_name,
            description,
            public_role,
            bio,
            portrait_url,
            portrait_alt,
            location,
            website_url,
            instagram_url,
            vimeo_url,
            sort_order
          FROM members
          WHERE status = 'active'
            AND is_public = 1
          ORDER BY sort_order ASC, display_name ASC
        `).all();

        const memberMap = new Map(
          memberRows.map(member => [
            member.id,
            {
              ...member,
              departments: [],
              credits: []
            }
          ])
        );

        // Retrieve each member's active departments.
        if (memberMap.size > 0) {
          const [
            { results: departmentRows },
            { results: creditRows }
          ] = await Promise.all([
            env.DB.prepare(`
              SELECT
                md.member_id,
                d.slug,
                d.name,
                md.department_role AS role
              FROM member_departments md
              JOIN departments d
                ON d.slug = md.department_slug
              JOIN members m
                ON m.id = md.member_id
              WHERE d.is_active = 1
                AND m.status = 'active'
                AND m.is_public = 1
              ORDER BY m.sort_order, md.sort_order, d.sort_order
            `).all(),

            // Retrieve publicly visible project credits.
            env.DB.prepare(`
              SELECT
                mc.member_id,
                mc.project_slug,
                mc.project_title,
                mc.credit_role,
                mc.project_year,
                mc.project_url
              FROM member_credits mc
              JOIN members m
                ON m.id = mc.member_id
              WHERE mc.is_public = 1
                AND m.status = 'active'
                AND m.is_public = 1
              ORDER BY m.sort_order, mc.sort_order
            `).all()
          ]);

          for (const department of departmentRows) {
            const member = memberMap.get(department.member_id);

            if (member) {
              member.departments.push({
                slug: department.slug,
                name: department.name,
                role: department.role
              });
            }
          }

          for (const credit of creditRows) {
            const member = memberMap.get(credit.member_id);

            if (member) {
              member.credits.push({
                project_slug: credit.project_slug,
                project_title: credit.project_title,
                credit_role: credit.credit_role,
                project_year: credit.project_year,
                project_url: credit.project_url
              });
            }
          }
        }

        const members = Array.from(memberMap.values());

        return json({
          ok: true,
          count: members.length,
          members
        }, 200, origin);

      } catch (error) {
        console.error("Member query failed:", error);

        return json({
          error: "Unable to retrieve members"
        }, 500, origin);
      }
    }

    // Unknown routes.
    return json({
      error: "Not found"
    }, 404, origin);
  }
};
