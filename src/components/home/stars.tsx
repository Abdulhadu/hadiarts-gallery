const STAR = "M8 1.2l2.1 4.3 4.7.7-3.4 3.3.8 4.7L8 12l-4.2 2.2.8-4.7L1.2 6.2l4.7-.7z";

export function Stars({ value }: { value: number }) {
  const percent = `${Math.max(0, Math.min(5, value)) * 20}%`;
  return (
    <span role="img" aria-label={`Rated ${value} out of 5`} className="review-stars">
      <span className="review-stars__row" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <svg key={i} viewBox="0 0 16 16">
            <path d={STAR} />
          </svg>
        ))}
      </span>
      <span className="review-stars__row review-stars__fill" style={{ width: percent }} aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <svg key={i} viewBox="0 0 16 16">
            <path d={STAR} />
          </svg>
        ))}
      </span>
    </span>
  );
}
