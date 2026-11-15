import React, {type ReactNode} from 'react';
import BlogPostItemFooter from '@theme-original/BlogPostItem/Footer';
import {useBlogPost} from '@docusaurus/plugin-content-blog/client';
import Link from '@docusaurus/Link';

export default function BlogPostItemFooterWrapper(): ReactNode {
  const {metadata, isBlogPostPage} = useBlogPost();

  if (!metadata.source.startsWith('@site/daily/')) {
    return <BlogPostItemFooter />;
  }

  return (
    <footer className="daily-note-footer">
      <div className="daily-note-tags">
        {metadata.tags.map((tag) => (
          <Link key={tag.permalink} to={tag.permalink} rel="tag">#{tag.label}</Link>
        ))}
      </div>
      {!isBlogPostPage && metadata.hasTruncateMarker && (
        <Link to={metadata.permalink} aria-label={`Read more about ${metadata.title}`}>
          Read more <span aria-hidden="true">→</span>
        </Link>
      )}
    </footer>
  );
}
