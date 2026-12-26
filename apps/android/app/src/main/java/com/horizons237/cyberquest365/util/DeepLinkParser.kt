package com.horizons237.cyberquest365.util

/**
 * Pure helpers for deep links (unit-testable without Android framework).
 * App scheme: cyberquest://lab/{labId}
 */
object DeepLinkParser {

    /** At least one letter/digit; dots/underscores/hyphens allowed but not ".." traversal. */
    private val LAB_ID = Regex("^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$")

    /**
     * @param uriString full URI e.g. cyberquest://lab/2026Q022-12
     * @return lab id if scheme/host match and path segment is safe, else null
     */
    fun labIdFromUriString(uriString: String?): String? {
        if (uriString.isNullOrBlank()) return null
        val trimmed = uriString.trim()
        val withoutScheme = when {
            trimmed.startsWith("cyberquest://", ignoreCase = true) ->
                trimmed.substring("cyberquest://".length)
            else -> return null
        }
        val parts = withoutScheme.split('/').filter { it.isNotEmpty() }
        if (parts.isEmpty()) return null
        if (!parts[0].equals("lab", ignoreCase = true)) return null
        val id = parts.getOrNull(1) ?: return null
        // Drop query/fragment if present on last segment
        val clean = id.substringBefore('?').substringBefore('#')
        if (clean.contains("..")) return null
        return clean.takeIf { LAB_ID.matches(it) }
    }
}
