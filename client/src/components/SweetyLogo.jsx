function SweetyLogo({ size = 'md', showSubtitle = false }) {
  const isLarge = size === 'lg';
  const iconSize = isLarge ? 'h-10 w-10' : 'h-8 w-8';

  return (
    <div className="flex items-center gap-2.5 select-none">
      {/* Custom droplet + heartbeat pulse mark matching the Sweety reference */}
      <svg
        viewBox="0 0 36 36"
        className={`${iconSize} shrink-0`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M18 3C18 3 6.5 15.1 6.5 22.8C6.5 29.15 11.65 34 18 34C24.35 34 29.5 29.15 29.5 22.8C29.5 15.1 18 3 18 3Z"
          fill="#007A66"
        />
        <path
          d="M10.8 23.2H14.1L16 18.6L18.8 27.2L21.1 21.4L22.6 23.2H25.2"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="leading-none">
        <span
          className={`font-display block font-extrabold tracking-tight text-[#0f2b29] ${
            isLarge ? 'text-2xl' : 'text-[20px]'
          }`}
        >
          Sweety
        </span>
        {showSubtitle && (
          <span className="mt-0.5 block text-[11px] font-medium text-[#627774]">
            Blood Glucose Tracker
          </span>
        )}
      </div>
    </div>
  );
}

export default SweetyLogo;
