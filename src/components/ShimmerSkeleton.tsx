import { cn } from '@/lib/utils';

interface ShimmerSkeletonProps {
  className?: string;
}

const ShimmerSkeleton = ({ className }: ShimmerSkeletonProps) => (
  <div className={cn('animate-shimmer rounded-lg', className)} />
);

export default ShimmerSkeleton;
