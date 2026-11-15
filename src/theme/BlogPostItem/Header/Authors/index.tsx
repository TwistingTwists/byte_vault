import React, {type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import {useBlogPost} from '@docusaurus/plugin-content-blog/client';
import BlogPostItemHeaderAuthors from '@theme-original/BlogPostItem/Header/Authors';
import type {Props} from '@theme/BlogPostItem/Header/Authors';
import clsx from 'clsx';
import styles from './styles.module.css';

export default function BlogPostItemHeaderAuthorsWrapper(props: Props): ReactNode {
  const {metadata} = useBlogPost();

  if (!metadata.source.startsWith('@site/daily/')) {
    return <BlogPostItemHeaderAuthors {...props} />;
  }

  if (metadata.authors.length === 0) {
    return null;
  }

  return (
    <div className={clsx(styles.byline, props.className)}>
      {metadata.authors.map((author, index) => (
        <React.Fragment key={index}>
          {index > 0 && ', '}
          {author.url ? <Link href={author.url}>{author.name}</Link> : author.name}
        </React.Fragment>
      ))}
    </div>
  );
}
