export interface DetectedCurrentLocation {
  latitude: number;
  longitude: number;
  label: string;
}

function joinUniqueParts(
  parts: Array<string | undefined | null>,
  max = 3,
): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of parts) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= max) break;
  }
  return out.join(', ');
}

export async function reverseGeocodeCoords(lat: number, lng: number): Promise<string> {
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        String(lat),
      )}&lon=${encodeURIComponent(String(lng))}&zoom=18&addressdetails=1`,
      { headers: { Accept: 'application/json' } },
    );
    if (resp.ok) {
      const data = (await resp.json()) as {
        display_name?: string;
        address?: Record<string, string | undefined>;
      };
      const addr = data?.address || {};
      const area =
        addr.village ||
        addr.hamlet ||
        addr.neighbourhood ||
        addr.suburb ||
        addr.quarter ||
        addr.residential ||
        addr.locality ||
        addr.amenity ||
        '';
      const cityPart =
        addr.town ||
        addr.city ||
        addr.city_district ||
        addr.state_district ||
        addr.county ||
        '';
      const joined = joinUniqueParts([area, cityPart, addr.state], 3);
      if (joined) return joined;
      if (data?.display_name) {
        const cleaned = data.display_name
          .split(',')
          .map((s) => s.trim())
          .filter((s) => s && !/^\d{5,6}$/.test(s))
          .slice(0, 3);
        if (cleaned.length) return joinUniqueParts(cleaned, 3);
      }
    }
  } catch {
    // Fallback below
  }

  try {
    const resp = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
        String(lat),
      )}&longitude=${encodeURIComponent(String(lng))}&localityLanguage=en`,
      { headers: { Accept: 'application/json' } },
    );
    if (resp.ok) {
      const bdc = (await resp.json()) as {
        locality?: string;
        city?: string;
        principalSubdivision?: string;
      };
      const joined = joinUniqueParts(
        [bdc.locality, bdc.city, bdc.principalSubdivision],
        3,
      );
      if (joined) return joined;
    }
  } catch {
    // Fallback to coordinates below
  }

  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

export async function getCurrentDeviceCoords(): Promise<{
  latitude: number;
  longitude: number;
}> {
  return new Promise((resolve, reject) => {
    const geo =
      typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
    if (!geo || typeof geo.getCurrentPosition !== 'function') {
      reject(
        new Error(
          'GPS is not available on this device. Please enter city or ground name.',
        ),
      );
      return;
    }
    geo.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      (err) => {
        reject(
          new Error(
            err?.code === 1
              ? 'Location permission denied. Enable location access or enter city/ground name.'
              : 'Unable to detect current location. Please try again or enter city/ground name.',
          ),
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 },
    );
  });
}

export async function detectCurrentLocation(): Promise<DetectedCurrentLocation> {
  const { latitude, longitude } = await getCurrentDeviceCoords();
  const label = await reverseGeocodeCoords(latitude, longitude);
  return { latitude, longitude, label };
}
