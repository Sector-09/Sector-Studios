# Adding a department

1. Open `src/_data/departments.json`.
2. Add a new object to the JSON array. Keep the commas between objects valid.
3. Give the department a readable `name`, a unique lowercase `slug`, and a concise `description`.
4. In each relevant member profile, add that slug under `departmentSlugs` and the readable label under `disciplines`.
5. Commit the changes to `main`.

Example:

```json
{
  "name": "Color & Finishing",
  "slug": "color-finishing",
  "description": "Color grading, finishing and the final visual consistency of a production."
}
```

The department automatically appears on the Departments page. Member profiles assigned to it are listed under the department.
