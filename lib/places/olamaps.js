/**
 * OlaMaps Places API — server-side helper.
 *
 * Wraps the OlaMaps Autocomplete + Place Details endpoints so that the API
 * key never touches the browser. All calls go through /api/places/*
 * which then calls this module.
 *
 * Docs (public): https://maps.olakrutrim.com/docs/places
 */

const BASE = 'https://api.olamaps.io/places/v1'
const KEY = () => process.env.OLAMAPS_API_KEY

/**
 * Autocomplete predictions for a user query.
 * Falls back to empty predictions on any error so the UI stays usable.
 */
export async function autocomplete(input, { location, radius = 20000 } = {}) {
  const key = KEY()
  if (!key || !input || input.trim().length < 2) return { predictions: [] }

  const params = new URLSearchParams({
    input: input.trim(),
    api_key: key,
  })
  if (location) params.set('location', location)          // "lat,lng"
  if (radius)   params.set('radius', String(radius))

  const origin = process.env.NEXT_PUBLIC_BASE_URL || 'https://procur.in'
  try {
    const res = await fetch(`${BASE}/autocomplete?${params.toString()}`, {
      headers: {
        'X-Request-Id': `procur-${Date.now()}`,
        'Origin': origin,
        'Referer': origin,
      },
      // OlaMaps API can be slow — 6s cap.
      signal: AbortSignal.timeout(6000),
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      return { predictions: [], error: `OlaMaps ${res.status}: ${text.slice(0, 200)}` }
    }
    const data = await res.json()
    const list = Array.isArray(data?.predictions) ? data.predictions : []
    // Normalise the shape for the frontend
    return {
      predictions: list.map((p) => ({
        placeId: p.place_id,
        description: p.description || p.terms?.map((t) => t.value).join(', ') || '',
        mainText: p.structured_formatting?.main_text || p.description || '',
        secondaryText: p.structured_formatting?.secondary_text || '',
        types: p.types || [],
      })),
    }
  } catch (err) {
    return { predictions: [], error: err?.message || 'network' }
  }
}

/**
 * Fetch the full details for a place chosen from the autocomplete list.
 * Extracts the components we care about (city, state, pincode).
 */
export async function placeDetails(placeId) {
  const key = KEY()
  if (!key || !placeId) return { ok: false, error: 'missing_key_or_placeId' }

  const params = new URLSearchParams({ place_id: placeId, api_key: key })
  const origin = process.env.NEXT_PUBLIC_BASE_URL || 'https://procur.in'
  try {
    const res = await fetch(`${BASE}/details?${params.toString()}`, {
      headers: {
        'X-Request-Id': `procur-${Date.now()}`,
        'Origin': origin,
        'Referer': origin,
      },
      signal: AbortSignal.timeout(6000),
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      return { ok: false, error: `OlaMaps ${res.status}: ${text.slice(0, 200)}` }
    }
    const data = await res.json()
    const result = data?.result || data?.results?.[0] || {}
    const comps = result.address_components || []
    const pick = (type) => comps.find((c) => (c.types || []).includes(type))?.long_name || ''

    return {
      ok: true,
      place: {
        placeId,
        formattedAddress: result.formatted_address || result.name || '',
        name: result.name || '',
        city:    pick('locality') || pick('administrative_area_level_2') || pick('sublocality_level_1') || '',
        state:   pick('administrative_area_level_1') || '',
        pincode: pick('postal_code') || '',
        country: pick('country') || 'India',
        location: {
          lat: result.geometry?.location?.lat ?? null,
          lng: result.geometry?.location?.lng ?? null,
        },
      },
    }
  } catch (err) {
    return { ok: false, error: err?.message || 'network' }
  }
}
