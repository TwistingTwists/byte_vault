import React, {type ReactNode} from 'react';
import BlogLayout from '@theme-original/BlogLayout';
import type {Props} from '@theme/BlogLayout';
import {HtmlClassNameProvider} from '@docusaurus/theme-common';
import {useLocation} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Link from '@docusaurus/Link';

export default function BlogLayoutWrapper(props: Props): ReactNode {
  const dailyPath = useBaseUrl('/daily');
  const {pathname} = useLocation();

  if (pathname !== dailyPath && !pathname.startsWith(`${dailyPath}/`)) {
    return <BlogLayout {...props} />;
  }

  return (
    <HtmlClassNameProvider className="daily-notes-page">
      <BlogLayout {...props} sidebar={{items: []}}>
        {pathname === dailyPath && (
          <header className="daily-notes-heading">
            <div>
              <h1>Daily notes</h1>
              <p>Things learned, links worth keeping, thoughts in progress.</p>
            </div>
            <Link to="pathname:///daily/rss.xml">RSS ↗</Link>
          </header>
        )}
        {props.children}
      </BlogLayout>
    </HtmlClassNameProvider>
  );
}
