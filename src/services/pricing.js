const ADDON_PRICES = {
  "Floral Entrance Arch": 8500,
  "Ambient Fairy Lighting": 5000,
  "Custom Welcome Signage": 3500,
  "Photo Booth Backdrop": 12000,
};

const GUEST_TIER_MULTIPLIER = {
  intimate: 1.0, // up to 50 guests
  standard: 1.15, // 50-150 guests
  grand: 1.35, // 150+ guests
};

function calculatePackageQuote({ basePrice, guestTier = "intimate", addons = [] }) {
  const safeBase = Number(basePrice) || 0;
  const multiplier = GUEST_TIER_MULTIPLIER[guestTier] ?? 1.0;
  const tieredBase = Math.round(safeBase * multiplier);
  const addonsTotal = (Array.isArray(addons) ? addons : []).reduce(
    (sum, name) => sum + (ADDON_PRICES[name] || 0),
    0
  );
  return tieredBase + addonsTotal;
}

module.exports = {
  ADDON_PRICES,
  GUEST_TIER_MULTIPLIER,
  calculatePackageQuote,
};
