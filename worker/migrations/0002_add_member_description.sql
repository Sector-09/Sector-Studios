-- Add the profile description from Eleventy front matter.
ALTER TABLE members
ADD COLUMN description TEXT NOT NULL DEFAULT '';