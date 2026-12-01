export const ADDON_OPTIONS = [
  { name: "Floral Entrance Arch", price: 8500, desc: "Fresh seasonal floral arch framing the main entrance" },
  { name: "Ambient Fairy Lighting", price: 5000, desc: "Warm dimmable canopy & perimeter string lighting" },
  { name: "Custom Welcome Signage", price: 3500, desc: "Laser-cut acrylic welcome easel with calligraphy" },
  { name: "Photo Booth Backdrop", price: 12000, desc: "Themed 10x8 ft photo backdrop with prop stand" },
];

export const GUEST_TIERS = [
  { id: "intimate", label: "Intimate (Up to 50 Guests)", multiplier: 1.0 },
  { id: "standard", label: "Standard (50–150 Guests)", multiplier: 1.15 },
  { id: "grand", label: "Grand (150+ Guests)", multiplier: 1.35 },
];

export function calculatePackageQuote({ basePrice, guestTier = "intimate", addons = [] }) {
  const safeBase = Number(basePrice) || 0;
  const tier = GUEST_TIERS.find((t) => t.id === guestTier);
  const multiplier = tier ? tier.multiplier : 1.0;
  const tieredBase = Math.round(safeBase * multiplier);
  const addonsTotal = (Array.isArray(addons) ? addons : []).reduce((sum, name) => {
    const found = ADDON_OPTIONS.find((a) => a.name === name);
    return sum + (found ? found.price : 0);
  }, 0);
  return tieredBase + addonsTotal;
}
