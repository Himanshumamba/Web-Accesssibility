# Blog publishing

Published articles live in `blog-posts.json`. The Netlify build creates one crawlable HTML page per article under `blog/`, paginates the archive into static pages with nine articles each, and adds article and archive-page URLs to `sitemap.xml`. New scheduled posts are sorted into the archive and pagination is regenerated automatically.

## Create a draft

Set `OPENAI_API_KEY`, then run:

```powershell
node scripts/generate-blog-post.mjs
```

The script saves a JSON file in `drafts/`. Review and edit the draft for accuracy, useful original examples, and client relevance before adding it to `blog-posts.json`. Generated drafts are not published automatically.

GitHub Actions is configured to generate and publish one post on the 3rd of each month at 09:00 UTC (2:30 PM India time), as defined in `.github/workflows/daily-blog.yml`. It adds the post to `blog-posts.json` and pushes the change; Netlify then builds the article page, archive, and sitemap. Scheduled runs can be delayed or missed, so verify the run in the repository's Actions tab. If no scheduled run appears, start **Monthly Auto Blog Post** manually with **Run workflow**. The workflow uses the `GEMINI_API_KEY` repository secret.

## Publish a reviewed post

Add the reviewed post to the top of `blog-posts.json`, then deploy the site. Netlify runs `scripts/netlify-build-blog.mjs` to generate its article page, update the archive, and update the sitemap.

Use distinct, useful article topics. Prefer original examples from accessibility reviews and practical fixes over short general summaries.
