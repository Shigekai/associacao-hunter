import clsx from 'clsx';
import styles from './skeleton.module.css';

type PortraitSkeletonProps = {
  className: string;
};

export function PortraitSkeleton({ className }: PortraitSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={clsx('overflow-hidden skeleton', styles.pulse, className)}
    >
      <div
        className={clsx(
          'absolute inset-x-0 top-0 h-0.5 bg-ink/38 shadow-[0_1px_0_var(--color-white)] shadow-white/60 motion-reduce:hidden',
          styles.scan,
        )}
      />
    </div>
  );
}
