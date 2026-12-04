<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
<xsl:output method="html" encoding="UTF-8" indent="yes"/>

<xsl:template match="/rss">
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title><xsl:value-of select="channel/title"/> · RSS</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
                 "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    background: #fafafa;
    color: #1a1a1a;
    line-height: 1.6;
    max-width: 720px;
    margin: 0 auto;
    padding: 48px 24px;
  }
  .site-header { margin-bottom: 40px; }
  .site-header h1 { font-size: 1.5rem; margin-bottom: 8px; }
  .site-header h1 a { color: #1a1a1a; text-decoration: none; }
  .site-header h1 a:hover { color: #6366f1; }
  .site-header .desc { color: #6b7280; font-size: 0.95rem; }
  .site-header .meta {
    margin-top: 12px; font-size: 0.8rem; color: #9ca3af;
  }
  .site-header .rss-badge {
    display: inline-block; background: #f59e0b; color: #fff;
    padding: 2px 8px; border-radius: 4px; font-size: 0.7rem;
    font-weight: 600; letter-spacing: 0.05em;
  }
  .article {
    padding: 24px 0;
    border-bottom: 1px solid #e5e7eb;
  }
  .article:last-child { border-bottom: none; }
  .article h2 { font-size: 1.15rem; margin-bottom: 8px; }
  .article h2 a { color: #1a1a1a; text-decoration: none; }
  .article h2 a:hover { color: #6366f1; text-decoration: underline; }
  .article .pubdate {
    font-size: 0.8rem; color: #9ca3af; margin-bottom: 10px;
  }
  .article .desc {
    color: #4b5563; font-size: 0.92rem;
    display: -webkit-box; -webkit-line-clamp: 3;
    -webkit-box-orient: vertical; overflow: hidden;
  }
  .article .desc a { color: #6366f1; }
  footer {
    margin-top: 48px; padding-top: 24px;
    border-top: 1px solid #e5e7eb;
    font-size: 0.8rem; color: #9ca3af; text-align: center;
  }
  footer a { color: #6366f1; text-decoration: none; }
</style>
</head>
<body>

<div class="site-header">
  <h1><a href="{channel/link}" target="_blank"><xsl:value-of select="channel/title"/></a></h1>
  <div class="desc"><xsl:value-of select="channel/description"/></div>
  <div class="meta">
    <span class="rss-badge">RSS</span>
    共 <xsl:value-of select="count(channel/item)"/> 篇文章
  </div>
</div>

<xsl:for-each select="channel/item">
<div class="article">
  <h2><a href="{link}" target="_blank"><xsl:value-of select="title"/></a></h2>
  <div class="pubdate"><xsl:value-of select="pubDate"/></div>
  <div class="desc"><xsl:value-of select="description" disable-output-escaping="yes"/></div>
</div>
</xsl:for-each>

<footer>
  这是 RSS 订阅源，在 RSS 阅读器（Feedly / Inoreader / NetNewsWire 等）里用更好看。
</footer>

</body>
</html>
</xsl:template>
</xsl:stylesheet>
