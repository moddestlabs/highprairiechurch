# High Prairie Church Website – Agent Rules

## Bulletin Updates: Never Include the Prayer List

**CRITICAL SECURITY RULE:** Whenever updating or publishing church bulletins, **NEVER** include the **Prayer List** page/section anywhere in the repository or on the website.

- **Why:** The printed bulletin's Prayer List often contains names and details of active-duty or retired service members, which presents a security risk if posted publicly online.
- **Required actions whenever updating bulletins:**
  1. **Inspect all bulletin pages/scans** before copying or referencing them.
  2. **Exclude any page containing the Prayer List** (e.g., "Prayer List", "Prayer List & Daily Bible Reading", or any scan/image of prayer requests).
  3. **Do NOT save or commit Prayer List images** to `public/images/` or any other directory published to the website.
  4. **Do NOT reference Prayer List pages** in `src/content/bulletins/current-bulletin.md`, `src/pages/bulletin.astro`, or any other site file.
  5. **Extract ONLY the Daily Bible Reading Plan** from the Prayer List & Daily Bible Reading page by running `npm run update-reading-plan -- --image "<source-file>" --week YYYY-MM-DD` (never copying the source image into the repository). This updates `src/data/reading-plan.json` and bundles BSB, WEB, and KJV Scripture text directly into `/reading-plan/`.
  6. Publish only the remaining public bulletin pages (e.g., Cover, Order of Worship, Announcements, Schedule, Sermon Notes). See `.agents/skills/update-bulletin/SKILL.md` for the full step-by-step bulletin update workflow.
