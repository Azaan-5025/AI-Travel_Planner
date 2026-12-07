export default function DestinationImage({
  src,
  alt,
  className = "",
  imgClassName = "",
  children,
  eager = false,
}) {
  return (
    <div
      className={`relative isolate overflow-hidden bg-gradient-to-br from-pine-deep via-ink-soft to-ink ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        onError={(event) => {
          // Keep the gradient backdrop if a remote photo is unavailable.
          event.currentTarget.style.opacity = "0";
        }}
        className={`absolute inset-0 h-full w-full object-cover ${imgClassName}`}
      />
      {children}
    </div>
  );
}
