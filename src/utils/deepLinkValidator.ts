/**
 * Deep Link Validation Utility
 * 
 * Validates and sanitizes deep link URLs to prevent injection attacks.
 * Used for campusconnect:// and https://campusconnect.app links.
 */

// Allowed screens that can be accessed via deep links
const ALLOWED_DEEP_LINK_SCREENS = [
  'welcome',
  'login',
  'auth/verify',
  'home',
  'item',
] as const;

// Valid UUID v4 pattern
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Alphanumeric with limited special chars (for general string params)
const SAFE_STRING_REGEX = /^[a-zA-Z0-9_\-@.]{1,100}$/;

interface DeepLinkValidationResult {
  isValid: boolean;
  sanitizedUrl?: string;
  error?: string;
  screen?: string;
  params?: Record<string, string>;
}

/**
 * Validates a deep link URL and extracts safe parameters
 */
export function validateDeepLink(url: string): DeepLinkValidationResult {
  try {
    // Remove the scheme prefix
    let path = url
      .replace('campusconnect://', '')
      .replace('https://campusconnect.app/', '')
      .replace('http://campusconnect.app/', '');

    // Split path and query string
    const [pathname, queryString] = path.split('?');
    
    // Validate the screen/path
    const screen = (pathname ?? '').toLowerCase().trim();
    
    // Check against allowlist
    const isAllowedScreen = ALLOWED_DEEP_LINK_SCREENS.some(
      allowed => screen === allowed || screen.startsWith(`${allowed}/`)
    );

    if (!isAllowedScreen) {
      console.warn(`[DeepLink] Blocked unauthorized screen: ${screen}`);
      return {
        isValid: false,
        error: `Unauthorized deep link path: ${screen}`,
      };
    }

    // Parse and validate query parameters
    const params: Record<string, string> = {};
    
    if (queryString) {
      const searchParams = new URLSearchParams(queryString);
      
      for (const [key, value] of searchParams.entries()) {
        // Validate parameter keys (alphanumeric only)
        if (!SAFE_STRING_REGEX.test(key)) {
          console.warn(`[DeepLink] Blocked invalid param key: ${key}`);
          continue;
        }

        // Validate parameter values based on expected types
        const sanitizedValue = sanitizeParam(key, value);
        if (sanitizedValue !== null) {
          params[key] = sanitizedValue;
        }
      }
    }

    // Extract ID from path if present (e.g., item/123-456)
    const pathParts = screen.split('/');
    if (pathParts.length > 1 && pathParts[1]) {
      const potentialId = pathParts[1];
      if (UUID_REGEX.test(potentialId)) {
        params.id = potentialId;
      } else {
        console.warn(`[DeepLink] Invalid ID format in path: ${potentialId}`);
        return {
          isValid: false,
          error: 'Invalid ID format in deep link',
        };
      }
    }

    console.log(`[DeepLink] ✅ Validated: ${screen}`, params);

    return {
      isValid: true,
      sanitizedUrl: buildSanitizedUrl(screen, params),
      screen: pathParts[0],
      params,
    };
  } catch (error) {
    console.error('[DeepLink] Validation error:', error);
    return {
      isValid: false,
      error: 'Failed to parse deep link',
    };
  }
}

/**
 * Sanitize individual parameters based on expected types
 */
function sanitizeParam(key: string, value: string): string | null {
  // Known parameter types and their validation
  const paramValidators: Record<string, (v: string) => boolean> = {
    itemId: (v) => UUID_REGEX.test(v),
    chatId: (v) => UUID_REGEX.test(v),
    userId: (v) => UUID_REGEX.test(v),
    token: (v) => /^[a-zA-Z0-9_\-]{10,500}$/.test(v),
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length < 255,
    type: (v) => ['lost', 'found'].includes(v.toLowerCase()),
    screen: (v) => SAFE_STRING_REGEX.test(v),
  };

  // If we have a specific validator, use it
  if (paramValidators[key]) {
    if (paramValidators[key](value)) {
      return value;
    }
    console.warn(`[DeepLink] Invalid value for ${key}: ${value.substring(0, 20)}...`);
    return null;
  }

  // Default validation for unknown params
  if (SAFE_STRING_REGEX.test(value)) {
    return value;
  }

  console.warn(`[DeepLink] Blocked unsafe param value for ${key}`);
  return null;
}

/**
 * Rebuild a sanitized URL from validated components
 */
function buildSanitizedUrl(screen: string, params: Record<string, string>): string {
  const queryParts = Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');

  return queryParts ? `${screen}?${queryParts}` : screen;
}

/**
 * Hook-friendly function to get validated deep link state
 */
export function getDeepLinkState(url: string | null): {
  screen: string | null;
  params: Record<string, string>;
} {
  if (!url) {
    return { screen: null, params: {} };
  }

  const result = validateDeepLink(url);
  
  if (!result.isValid) {
    return { screen: null, params: {} };
  }

  return {
    screen: result.screen || null,
    params: result.params || {},
  };
}
