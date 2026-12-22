
-- Import Jordan Blake's current public GitHub profile.
-- Source: src/members/jordan-blake.md

INSERT INTO members (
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
  status,
  is_public,
  sort_order
)
VALUES (
  'member-jordan-blake',
  'jordan-blake',
  'Jordan Blake',
  'Founder of Sector 09, working across direction, cinematography, producing, photography and acting.',
  'Founder / Director / Cinematographer',
  'Jordan Blake is an independent filmmaker working across directing, cinematography and producing. He founded Sector 09 as a collaborative space for close friends to bring their creative practices together and share their work with a wider audience. His work also includes photography and acting.',
  '/assets/images/members/jordan-blake-portrait.webp',
  'Jordan Blake holding a compact camera in a mirror portrait.',
  '',
  '',
  'https://www.instagram.com/jordinos_studio/',
  '',
  'active',
  1,
  1
);

-- Assign Jordan to his eight current departments.
INSERT INTO member_departments (
  member_id,
  department_slug,
  department_role,
  sort_order
)
VALUES
  ('member-jordan-blake', 'direction', '', 1),
  ('member-jordan-blake', 'cinematography', '', 2),
  ('member-jordan-blake', 'production', '', 3),
  ('member-jordan-blake', 'editing', '', 4),
  ('member-jordan-blake', 'writing', '', 5),
  ('member-jordan-blake', 'performance', '', 6),
  ('member-jordan-blake', 'photography', '', 7),
  ('member-jordan-blake', 'color-finishing', '', 8);
