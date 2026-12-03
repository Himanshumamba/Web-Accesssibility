import fs from 'node:fs';

function wordCountFromBody(body) {
  if (!Array.isArray(body)) return 0;
  return body
    .map((block) => {
      if (typeof block === 'string') return block;
      if (block && Array.isArray(block.items)) return block.items.join(' ');
      if (block && typeof block.text === 'string') return block.text;
      return '';
    })
    .join(' ')
    .replace(/<[^>]+>/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

async function generateBlogPost() {
  const API_KEY = process.env.GEMINI_API_KEY;
  if (!API_KEY) {
    console.error('No API key found. Please set the GEMINI_API_KEY secret in GitHub.');
    process.exit(1);
  }

  const posts = JSON.parse(fs.readFileSync('blog-posts.json', 'utf8'));
  const existingTitles = posts.map((p) => p.title).filter(Boolean);
  const existingSlugs = new Set(posts.map((p) => p.slug).filter(Boolean));

  let topicHints = [];
  try {
    const topicsData = JSON.parse(fs.readFileSync('blog-topics.json', 'utf8'));
    if (Array.isArray(topicsData.topics)) {
      topicHints = topicsData.topics;
    }
  } catch {
    // Optional topic hints file
  }

  const prompt = `You are a senior Web Accessibility Consultant (WCAG 2.2 AA, ADA Title III, Section 508, AODA) writing for US and Canadian business owners, ecommerce teams, and web developers.

Existing article titles already on the site (DO NOT repeat or closely paraphrase any of these topics, especially generic alt-text, link-text, keyboard-checklist, or form-label basics):
${existingTitles.map((t) => `- ${t}`).join('\n')}

Suggested fresh topic angles to consider (pick one not yet covered, or a similar high-intent US/Canada accessibility topic):
${topicHints.map((t) => `- ${t}`).join('\n')}

Write ONE comprehensive, practical, 900-1,200 word guide with real developer and business value.
Include natural internal links using relative HTML filenames like <a href="wcag-accessibility-audit.html">WCAG accessibility audit</a>, <a href="ada-website-compliance.html">ADA website compliance</a>, <a href="aoda-website-compliance.html">AODA website compliance</a>, <a href="wordpress-accessibility-fixes.html">WordPress accessibility fixes</a>, or <a href="contact.html">request a free review</a>.

Output strictly in this JSON format:
{
  "title": "Specific, non-duplicate, high-intent title",
  "excerpt": "A concise 2-sentence summary (130-160 characters)",
  "body": [
    { "type": "h2", "text": "Section Heading 1" },
    "Detailed paragraph...",
    { "type": "h2", "text": "Section Heading 2" },
    { "type": "ul", "items": ["Actionable point 1", "Actionable point 2", "Actionable point 3"] },
    { "type": "h2", "text": "Practical Code or Implementation Example" },
    { "type": "code", "text": "<!-- Clean HTML/CSS/ARIA example -->" },
    { "type": "h2", "text": "Next Steps" },
    "Closing paragraph with internal link to <a href=\"wcag-accessibility-audit.html\">WCAG accessibility audit</a> or <a href=\"contact.html\">contact page</a>."
  ],
  "tags": ["WCAG 2.2", "ADA Compliance", "Accessibility Audit"]
}`;

  try {
    console.log('Generating long-form blog post via Gemini API...');
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { response_mime_type: 'application/json' }
        })
      }
    );

    const data = await response.json();
    if (!response.ok || !data.candidates || data.candidates.length === 0) {
      console.error(`API failed (HTTP ${response.status}). Full response:`);
      console.error(JSON.stringify(data, null, 2));
      process.exit(1);
    }

    const contentText = data.candidates[0].content.parts[0].text;
    const newPostData = JSON.parse(contentText);

    const today = new Date();
    const dateString = today.toISOString().split('T')[0];
    let slug = String(newPostData.title || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    if (!slug) {
      throw new Error('Generated post is missing a valid title/slug.');
    }
    if (existingSlugs.has(slug)) {
      slug = `${slug}-${dateString}`;
    }

    const words = wordCountFromBody(newPostData.body);
    const readMinutes = Math.max(4, Math.ceil(words / 200));

    const newPost = {
      id: `${slug}-${dateString}`,
      slug,
      title: newPostData.title,
      date: dateString,
      excerpt: newPostData.excerpt,
      readTime: `${readMinutes} min read`,
      tags: Array.isArray(newPostData.tags) ? newPostData.tags : ['WCAG', 'Web Accessibility'],
      body: newPostData.body
    };

    posts.unshift(newPost);
    fs.writeFileSync('blog-posts.json', JSON.stringify(posts, null, 2) + '\n', 'utf8');
    console.log(`Successfully generated (${words} words): "${newPost.title}"`);
  } catch (error) {
    console.error('Error generating blog post:', error);
    process.exit(1);
  }
}

generateBlogPost();
