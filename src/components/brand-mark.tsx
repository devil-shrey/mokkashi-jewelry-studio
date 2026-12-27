import logoAsset from "@/assets/mokkashi-logo.png.asset.json";

/**
 * Mokkashi's brand lockup — the golden lotus, the "Mokkashi" wordmark and the
 * jhumka rule — cropped from the owner's "Mokkashi Golden Lotus Emblem.png"
 * and served from the CDN through the asset pointer in src/assets.
 */
export function MokkashiLogo({ className, alt = "Mokkashi" }: { className?: string; alt?: string }) {
  return (
    <img
      className={className}
      src={logoAsset.url}
      alt={alt}
      width={1000}
      height={527}
      draggable={false}
    />
  );
}
