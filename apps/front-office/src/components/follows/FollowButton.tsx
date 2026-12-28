import { useToggleFollow } from '@/hooks/useToggleFollow';

export function FollowButton({ articleId, isFollowed }: { articleId: string; isFollowed: boolean }) {
  const toggle = useToggleFollow();
  return (
    <button
      disabled={toggle.isPending}
      onClick={() => toggle.mutate({ articleId, follow: !isFollowed })}
      aria-pressed={isFollowed}
    >
      {isFollowed ? 'Ne plus suivre' : 'Suivre'}
    </button>
  );
}
