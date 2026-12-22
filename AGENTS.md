# High Prairie Church Website – Agent Rules

## Bulletin Updates: Never Include the Prayer List

**CRITICAL SECURITY RULE:** Whenever updating or publishing church bulletins, **NEVER** include the **Prayer List** page/section anywhere in the repository or on the website.

- **Why:** The printed bulletin's Prayer List often contains names and details of active-duty or retired service members, which presents a security risk if posted publicly online.
- **Required actions whenever updating bulletins:**
  1. **Inspect all bulletin pages/scans** before copying or referencing them.
  2. **Exclude any page containing the Prayer List** (e.g., "Prayer List", "Prayer List & Daily Bible Reading", or any scan/image of prayer requests).
  3. **Do NOT save or commit Prayer List images** to `public/images/` or any other directory published to the website.
  4. **Do NOT reference Prayer List pages** in `src/content/bulletins/current-bulletin.md`, `src/pages/bulletin.astro`, or any other site file.
  5. If a source bulletin PDF or set of scans includes a Prayer List page, skip that page completely and only publish the remaining public pages (e.g., Cover, Order of Worship, Announcements, Schedule, Sermon Notes).
