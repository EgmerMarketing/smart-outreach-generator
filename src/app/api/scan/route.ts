import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

interface ScanResult {
  url: string;
  businessName: string;
  issues: Issue[];
  totalIssues: number;
  accessibilityIssues: number;
  seoIssues: number;
  performanceIssues: number;
  emails: EmailVariation[];
}

interface Issue {
  category: 'accessibility' | 'seo' | 'performance' | 'security';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
}

interface EmailVariation {
  type: 'direct' | 'educational' | 'urgent';
  label: string;
  subject: string;
  body: string;
}

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    
    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    let targetUrl = url.trim();
    if (!targetUrl.startsWith('http')) {
      targetUrl = 'https://' + targetUrl;
    }

    // Fetch the page
    let html: string;
    let finalUrl: string;
    let isHttps: boolean;
    
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      
      const response = await fetch(targetUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; EgmerAudit/1.0)',
        },
        redirect: 'follow',
      });
      
      clearTimeout(timeout);
      html = await response.text();
      finalUrl = response.url;
      isHttps = finalUrl.startsWith('https://');
    } catch {
      return NextResponse.json({ 
        error: 'Could not reach this website. Please check the URL and try again.' 
      }, { status: 400 });
    }

    const $ = cheerio.load(html);
    const issues: Issue[] = [];

    // Extract business name
    const titleTag = $('title').text().trim();
    const ogTitle = $('meta[property="og:title"]').attr('content')?.trim();
    const businessName = ogTitle || titleTag || new URL(finalUrl).hostname;

    // === ACCESSIBILITY CHECKS ===
    
    // Images without alt text
    const totalImages = $('img').length;
    const missingAlt = $('img').filter((_, el) => {
      const alt = $(el).attr('alt');
      return alt === undefined || alt === '';
    }).length;
    
    if (missingAlt > 0) {
      issues.push({
        category: 'accessibility',
        severity: 'critical',
        title: `${missingAlt} image${missingAlt > 1 ? 's' : ''} missing alt text`,
        description: `Out of ${totalImages} images found, ${missingAlt} are missing descriptive alt text. This is the #1 most common accessibility violation and a primary target for ADA lawsuits.`
      });
    }

    // Form fields without labels
    const inputs = $('input:not([type="hidden"]):not([type="submit"]):not([type="button"]), textarea, select');
    let unlabeledFields = 0;
    inputs.each((_, el) => {
      const id = $(el).attr('id');
      const ariaLabel = $(el).attr('aria-label');
      const ariaLabelledby = $(el).attr('aria-labelledby');
      const title = $(el).attr('title');
      const hasLabel = id ? $(`label[for="${id}"]`).length > 0 : false;
      if (!hasLabel && !ariaLabel && !ariaLabelledby && !title) {
        unlabeledFields++;
      }
    });
    
    if (unlabeledFields > 0) {
      issues.push({
        category: 'accessibility',
        severity: 'critical',
        title: `${unlabeledFields} form field${unlabeledFields > 1 ? 's' : ''} without labels`,
        description: `Form fields without associated labels are inaccessible to screen reader users and violate WCAG 2.1 Success Criterion 1.3.1.`
      });
    }

    // Links with vague text
    const vagueLinks = $('a').filter((_, el) => {
      const text = $(el).text().trim().toLowerCase();
      return ['click here', 'read more', 'learn more', 'here', 'more', 'link'].includes(text);
    }).length;
    
    if (vagueLinks > 0) {
      issues.push({
        category: 'accessibility',
        severity: 'warning',
        title: `${vagueLinks} link${vagueLinks > 1 ? 's' : ''} with vague text`,
        description: `Links using text like "click here" or "read more" don't describe their destination, making navigation difficult for screen reader users.`
      });
    }

    // Heading hierarchy
    const h1Count = $('h1').length;
    if (h1Count === 0) {
      issues.push({
        category: 'accessibility',
        severity: 'warning',
        title: 'No H1 heading found',
        description: 'Every page should have exactly one H1 heading. Missing H1 hurts both accessibility and SEO.'
      });
    } else if (h1Count > 1) {
      issues.push({
        category: 'accessibility',
        severity: 'warning',
        title: `${h1Count} H1 headings found`,
        description: 'Best practice is one H1 per page. Multiple H1s can confuse screen readers and dilute SEO value.'
      });
    }

    // Check heading order
    const headings = $('h1, h2, h3, h4, h5, h6').map((_, el) => parseInt(el.tagName[1])).get();
    let skippedLevels = false;
    for (let i = 1; i < headings.length; i++) {
      if (headings[i] > headings[i-1] + 1) {
        skippedLevels = true;
        break;
      }
    }
    if (skippedLevels) {
      issues.push({
        category: 'accessibility',
        severity: 'warning',
        title: 'Heading levels are skipped',
        description: 'Headings jump levels (e.g., H1 to H3). Screen readers use heading hierarchy for navigation. Skipping levels creates a confusing structure.'
      });
    }

    // Missing lang attribute
    const langAttr = $('html').attr('lang');
    if (!langAttr) {
      issues.push({
        category: 'accessibility',
        severity: 'warning',
        title: 'Missing language attribute',
        description: 'The <html> element should have a lang attribute (e.g., lang="en"). This helps screen readers pronounce content correctly.'
      });
    }

    // === SEO CHECKS ===
    
    // Meta description
    const metaDesc = $('meta[name="description"]').attr('content');
    if (!metaDesc) {
      issues.push({
        category: 'seo',
        severity: 'critical',
        title: 'Missing meta description',
        description: 'No meta description found. This is the snippet Google shows in search results. Missing it means Google will pull random text from your page.'
      });
    } else if (metaDesc.length < 50) {
      issues.push({
        category: 'seo',
        severity: 'warning',
        title: 'Meta description too short',
        description: `Your meta description is only ${metaDesc.length} characters. Aim for 150-160 characters to maximize search result visibility.`
      });
    }

    // Open Graph tags
    const ogTags = ['og:title', 'og:description', 'og:image', 'og:url'];
    const missingOg = ogTags.filter(tag => !$(`meta[property="${tag}"]`).attr('content'));
    if (missingOg.length > 0) {
      issues.push({
        category: 'seo',
        severity: 'warning',
        title: `Missing ${missingOg.length} Open Graph tag${missingOg.length > 1 ? 's' : ''}`,
        description: `Missing: ${missingOg.join(', ')}. These control how your site appears when shared on social media.`
      });
    }

    // Schema/structured data
    const hasSchema = $('script[type="application/ld+json"]').length > 0;
    const hasMicrodata = $('[itemscope]').length > 0;
    if (!hasSchema && !hasMicrodata) {
      issues.push({
        category: 'seo',
        severity: 'warning',
        title: 'No structured data found',
        description: 'No Schema.org markup detected. Structured data helps Google understand your business and can earn rich search results (stars, hours, prices).'
      });
    }

    // Canonical tag
    const canonical = $('link[rel="canonical"]').attr('href');
    if (!canonical) {
      issues.push({
        category: 'seo',
        severity: 'info',
        title: 'Missing canonical tag',
        description: 'No canonical URL specified. This can lead to duplicate content issues if your site is accessible from multiple URLs.'
      });
    }

    // === PERFORMANCE / SECURITY ===
    
    // Viewport meta
    const viewport = $('meta[name="viewport"]').attr('content');
    if (!viewport) {
      issues.push({
        category: 'performance',
        severity: 'critical',
        title: 'Missing viewport meta tag',
        description: 'No viewport meta tag found. This means your site likely doesn\'t display properly on mobile devices. Google penalizes non-mobile-friendly sites.'
      });
    }

    // HTTPS
    if (!isHttps) {
      issues.push({
        category: 'security',
        severity: 'critical',
        title: 'Not using HTTPS',
        description: 'Your site is served over HTTP, not HTTPS. Google marks HTTP sites as "Not Secure" and ranks them lower. An SSL certificate is essential.'
      });
    }

    // Count by category
    const accessibilityIssues = issues.filter(i => i.category === 'accessibility').length;
    const seoIssues = issues.filter(i => i.category === 'seo').length;
    const performanceIssues = issues.filter(i => i.category === 'performance' || i.category === 'security').length;

    // Generate emails
    const topIssues = issues.filter(i => i.severity === 'critical').slice(0, 3);
    if (topIssues.length < 2) {
      topIssues.push(...issues.filter(i => i.severity === 'warning').slice(0, 3 - topIssues.length));
    }

    const issuesList = topIssues.map(i => `- ${i.title}`).join('\n');
    const shortName = businessName.split('|')[0].split('-')[0].trim();

    const emails: EmailVariation[] = [
      {
        type: 'direct',
        label: 'Direct',
        subject: `${shortName} — a few things I noticed on your website`,
        body: `Hi,

I was looking at ${shortName}'s website and noticed a few things that could be costing you customers:

${issuesList}

These are quick fixes that can meaningfully impact your search visibility and user experience. Most businesses don't realize these issues exist until they start losing traffic — or worse, receive a demand letter.

I run a small marketing agency that builds custom-coded websites with accessibility and SEO built in from day one. No templates, no page builders — just clean, fast, accessible code.

Would you be open to a quick call this week? I'd be happy to walk through what I found and show you what the fixes would look like. No pressure, no pitch — just a conversation.

Best,
Tyler O'Neal
Egmer Marketing
egmermarketing.com
tyler.oneal@outlook.com`
      },
      {
        type: 'educational',
        label: 'Educational',
        subject: `Quick heads-up about ${shortName}'s website`,
        body: `Hi,

I'm Tyler from Egmer Marketing. I spend a lot of time analyzing websites for local businesses, and I wanted to share something I noticed about ${shortName}'s site.

I ran a quick audit and found a few areas where small changes could make a real difference:

${issuesList}

Here's why this matters: 94.8% of the top million websites have accessibility issues, and law firms are now using automated tools to scan for these exact violations. Over 15,000 ADA website lawsuits have been filed in the last four years.

I'm not trying to scare you — just want to make sure you're aware. We build websites that are accessible and SEO-optimized from the ground up, so our clients never have to worry about this stuff.

If you'd like, I can put together a free, detailed audit of your site. No strings attached — just useful information you can act on.

Either way, hope this helps.

Tyler O'Neal
Egmer Marketing
egmermarketing.com
tyler.oneal@outlook.com`
      },
      {
        type: 'urgent',
        label: 'ADA Risk',
        subject: `${shortName} — your website may be at risk for an ADA lawsuit`,
        body: `Hi,

I'll keep this brief. I ran a quick accessibility scan on ${shortName}'s website and found several issues that could expose your business to an ADA website lawsuit:

${issuesList}

Here's the context: a single Florida lawyer filed 200+ ADA website lawsuits last year. In Gainesville, one person sued 49 businesses. Settlements typically range from $5,000 to $50,000.

90% of these lawsuits come from just 16 law firms using automated scanning tools — the same kind of scan I just ran on your site.

The good news: these issues are fixable, often in a matter of days. We build websites with WCAG 2.1 AA accessibility standards built into every line of code — not bolted on with a widget after the fact.

I'd love to show you exactly what needs to be fixed and how. No charge for the initial audit — I just want to make sure local businesses know about this before they get a demand letter.

Want to set up a quick 15-minute call?

Tyler O'Neal
Egmer Marketing
egmermarketing.com
tyler.oneal@outlook.com`
      }
    ];

    const result: ScanResult = {
      url: finalUrl,
      businessName: shortName,
      issues,
      totalIssues: issues.length,
      accessibilityIssues,
      seoIssues,
      performanceIssues,
      emails,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('Scan error:', error);
    return NextResponse.json({ error: 'An unexpected error occurred' }, { status: 500 });
  }
}
