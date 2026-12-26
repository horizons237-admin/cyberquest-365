package com.horizons237.cyberquest365.util

/**
 * Pure helpers for deep links (unit-testable without Android framework).
 * App scheme: cyberquest://lab/{labId}
 */
object DeepLinkParser {

    private val LAB_ID = Regex("^[A-Za-z0-9._-]{1,64}$")

    /**
     * @param uriString full URI e.g. cyberquest://lab/2026Q022-12
     * @return lab id if scheme/host match and path segment is safe, else null
     */
    fun labIdFromUriString(uriString: String?): String? {
        if (uriString.isNullOrBlank()) return null
        val trimmed = uriString.trim()
        val withoutScheme = when {
            trimmed.startsWith("cyberquest://", ignoreCase = true) ->
                trimmed.removePrefix("cyberquest://").removePrefix("CYBERQUEST://")
            else -> return null
        }
        val parts = withoutScheme.split('/').filter { it.isNotEmpty() }
        if (parts.isEmpty()) return null
        if (!parts[0].equals("lab", ignoreCase = true)) return null
        val id = parts.getOrNull(1) ?: return null
        // Drop query/fragment if present on last segment
        val clean = id.substringBefore('?').substringBefore('#')
        return clean.takeIf { LAB_ID.matches(it) }
    }
}
