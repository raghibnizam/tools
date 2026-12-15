
type AdSlotProps = {
  position: 'top' | 'left' | 'right';
};

export default function AdSlot({ position }: AdSlotProps) {
  return (
    <div
      className="
        flex min-h-[250px] w-full items-center justify-center
        overflow-hidden rounded-xl
        border border-slate-200
        bg-[#f7f8fc]
        dark:border-white/10
        dark:bg-[#090d18]
      "
      data-ad-position={position}
    >
      <span className="text-xs text-slate-400 dark:text-slate-500">
        Advertisement
      </span>
    </div>
  );
}
