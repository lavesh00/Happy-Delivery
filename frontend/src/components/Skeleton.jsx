const shimmer = 'animate-pulse bg-gray-200 rounded';

export const SkeletonCard = () => (
  <div className="bg-white rounded-3xl shadow-medium p-6 space-y-4">
    <div className={`${shimmer} h-6 w-1/3`} />
    <div className={`${shimmer} h-4 w-2/3`} />
    <div className={`${shimmer} h-4 w-1/2`} />
    <div className="flex gap-4">
      <div className={`${shimmer} h-10 flex-1`} />
      <div className={`${shimmer} h-10 flex-1`} />
    </div>
  </div>
);

export const SkeletonMap = ({ height = '400px' }) => (
  <div
    className={`${shimmer} w-full`}
    style={{ height, borderRadius: '1rem' }}
  />
);

export const SkeletonListItem = () => (
  <div className="flex items-center justify-between p-5 bg-white border-l-4 border-gray-200">
    <div className="flex-1 space-y-2">
      <div className={`${shimmer} h-5 w-1/3`} />
      <div className={`${shimmer} h-4 w-1/2`} />
    </div>
    <div className={`${shimmer} h-10 w-20`} />
  </div>
);

export const SkeletonList = ({ count = 3 }) => (
  <div className="space-y-4">
    {Array.from({ length: count }).map((_, i) => (
      <SkeletonListItem key={i} />
    ))}
  </div>
);
