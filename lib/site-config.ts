export const SITE_CONFIG = {
  brandName: 'Pagio',
  tagline: 'Your documents stay on your device. No account. No document upload.',
  // Intentionally empty placeholders until confirmed by operator.
  domain: null as string | null,
  contactEmail: null as string | null,
  operatorName: null as string | null,
  hostingProvider: null as string | null,
  limits: {
    maxImages: 25,
    maxSingleFileBytes: 15_000_000, // 15 MB (decimal SI)
    maxTotalBytes: 75_000_000, // 75 MB (decimal SI)
    // Provisional safety guard to prevent OOM on extreme images.
    // Final decoded-pixel limit must be benchmarked on real mid-range Android devices.
    provisionalMaxDecodedPixels: 36_000_000,
    maxSingleDimensionPx: 12_000,
    pixelCapStatus: 'pending_device_benchmark' as const,
  },
  draftTtlHours: 24,
} as const;
