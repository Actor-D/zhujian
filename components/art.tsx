import artwork from "@/docs/prototypes/v2/01-overview.png";
// The approved artwork is a sprite sheet. Clip just the illustration regions, never UI or text.
export function Art({
  box,
  className = "",
}: {
  box: [number, number, number, number];
  className?: string;
}) {
  const [x, y, w, h] = box;
  return (
    <span
      aria-hidden
      className={"art " + className}
      style={{
        aspectRatio: w + "/" + h,
        backgroundImage: "url(" + artwork.src + ")",
        backgroundSize:
          (artwork.width / w) * 100 + "% " + (artwork.height / h) * 100 + "%",
        backgroundPosition:
          (x / (artwork.width - w)) * 100 +
          "% " +
          (y / (artwork.height - h)) * 100 +
          "%",
      }}
    />
  );
}
export function Lake() {
  return (
    <div className="lake">
      <Art box={[276, 187, 861, 131]} />
    </div>
  );
}
export function Rov() {
  return <Art className="rov" box={[598, 394, 366, 160]} />;
}
