import Link from "next/link";
import { FaEye } from "react-icons/fa6";
import type { PostListItem } from "../client";
import { formatFullTime, formatListTime } from "../postTime";
import { PostMarks, RoleBadge, TypeBadge } from "./PostBadges";

// One post in the sidebar. The whole row is the link.
export default function PostRow({
  post,
  href,
  selected,
  folderNames,
  now,
}: {
  post: PostListItem;
  href: string;
  selected: boolean;
  folderNames: string[];
  now: number;
}) {
  const unread = !post.isRead;
  const views = `${post.viewCount} ${post.viewCount === 1 ? "view" : "views"}`;
  return (
    <li>
      <Link
        href={href}
        id={`wd-pazza-post-row-${post._id}`}
        aria-current={selected ? "page" : undefined}
        className={
          "block border-0 border-l-4 border-solid py-2 pr-3 pl-2 text-neutral-800 no-underline " +
          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-600 " +
          (selected
            ? "border-red-600 bg-red-50"
            : unread
              ? "border-blue-500 bg-blue-50/50 hover:bg-blue-50"
              : "border-transparent hover:bg-neutral-50")
        }
      >
        <span className="flex items-start gap-2">
          <span
            aria-hidden
            className={"mt-1.5 h-2 w-2 shrink-0 rounded-full " + (unread ? "bg-red-600" : "bg-transparent")}
          />
          <span
            className={
              "line-clamp-2 min-w-0 flex-1 text-sm font-bold break-words " +
              (unread ? "text-neutral-900" : "text-neutral-800")
            }
          >
            {unread && <span className="sr-only">Unread: </span>}
            {post.summary}
          </span>
          <time
            dateTime={post.createdAt}
            title={formatFullTime(post.createdAt)}
            className="shrink-0 pt-px text-xs whitespace-nowrap text-neutral-500"
          >
            {formatListTime(post.createdAt, now)}
          </time>
        </span>
        {/* Plain text only: the server strips markup, and React escapes it anyway. */}
        {post.snippet && (
          <span className="mt-0.5 line-clamp-2 block pl-4 text-xs break-words text-neutral-600">{post.snippet}</span>
        )}
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 pl-4 text-xs text-neutral-600">
          <TypeBadge type={post.type} />
          <PostMarks post={post} />
          <span className="min-w-0 break-words">{post.authorName}</span>
          {post.authorRole && <RoleBadge role={undefined} kind={post.authorRole} />}
          <span className="inline-flex items-center gap-1" title={views}>
            <FaEye aria-hidden />
            {post.viewCount}
            <span className="sr-only">{post.viewCount === 1 ? " view" : " views"}</span>
          </span>
        </span>
        {folderNames.length > 0 && (
          <span className="mt-1 flex flex-wrap gap-1 pl-4">
            <span className="sr-only">Folders:</span>
            {folderNames.map((name) => (
              <span key={name} className="rounded bg-neutral-100 px-1.5 text-xs leading-5 break-words text-neutral-700">
                {name}
              </span>
            ))}
          </span>
        )}
      </Link>
    </li>
  );
}
