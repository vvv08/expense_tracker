import type { ReactNode } from "react";

/** A user's first letter in a coloured circle. */
export function UserInitial({ username }: { username: string }) {
  return (
    <span
      aria-hidden
      className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-full text-base font-semibold uppercase"
    >
      {username.charAt(0)}
    </span>
  );
}

type PersonRowProps = {
  username: string;
  children?: ReactNode;
};

/** One user in a list: initial, username and action buttons. */
export function PersonRow({ username, children }: PersonRowProps) {
  return (
    <li className="flex min-h-16 items-center gap-3 py-2">
      <UserInitial username={username} />
      <span className="min-w-0 flex-1 truncate font-medium">{username}</span>
      {children ? (
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      ) : null}
    </li>
  );
}
