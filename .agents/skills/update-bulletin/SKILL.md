---
name: update-bulletin
description: >-
  Use this skill whenever updating or publishing the weekly High Prairie Church
  bulletin. It enforces the Prayer List security exclusion rule, parses the
  Daily Bible Reading Plan into src/data/reading-plan.json with bundled Bible
  passages (BSB, WEB, KJV), updates current-bulletin.md, and verifies the build.
---

# Update Weekly Church Bulletin & Daily Bible Reading Plan

Follow this exact workflow whenever updating the weekly church bulletin.

## Critical Security Rule

**NEVER** copy, save, commit, or publish the **Prayer List** page/image anywhere in `public/images/`, `src/`, or the repository. The Prayer List often contains names of active-duty or retired service members.

## Steps

1. **Inspect all source bulletin pages/scans** provided by the user.
   - Identify which page contains the **Prayer List & Daily Bible Reading** section.
   - Separate the **public pages** (Cover, Order of Worship, Upcoming Events & Announcements, Church Info & Schedule, Sermon Notes) from the **Prayer List** page.

2. **Extract and bundle the Daily Bible Reading Plan** (without saving the Prayer List image in the repo):
   - Run the reading-plan script against the source Prayer List / Daily Bible Reading page (still in its external/local source path, never copied into `public/`):
     ```powershell
     npm.cmd run update-reading-plan -- --image "<path-to-source-prayer-and-reading-page>" --week YYYY-MM-DD
     ```
   - Alternatively, if you already parsed the day/passage list manually, write a temporary JSON file in the scratch directory and run:
     ```powershell
     npm.cmd run update-reading-plan -- --plan "<path-to-plan.json>" --week YYYY-MM-DD
     ```
   - This updates `src/data/reading-plan.json` with the week's Daily Bible Reading Plan and bundles full Scripture text in **BSB**, **WEB**, and **KJV** directly into `/reading-plan/`.
   - **Verify** `src/data/reading-plan.json` contains ONLY Bible reading dates and Scripture passages — zero prayer requests or personal names.

3. **Publish ONLY the public bulletin pages:**
   - Copy ONLY the non-prayer-list pages to `public/images/bulletin-YYYY-MM-DD-page-<n>-<slug>.<ext>`.
   - Update `src/content/bulletins/current-bulletin.md` (`date`, `coverImage`, `insideImage`, `notesImage`, `announcements`, and `pages`).
   - Update the fallback `rawPages` array in `src/pages/bulletin.astro` if desired (keeping the prayer-list safety filter intact).

4. **Verify before finishing:**
   - Confirm no `*prayer*` files exist in `public/images/`.
   - Run `npm.cmd run build` and verify the build succeeds cleanly with zero prayer-list references in `dist/`.
