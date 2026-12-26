package com.horizons237.cyberquest365.util

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class DeepLinkParserTest {

    @Test
    fun labId_fromValidUri() {
        assertEquals("2026Q022-12", DeepLinkParser.labIdFromUriString("cyberquest://lab/2026Q022-12"))
    }

    @Test
    fun labId_stripsQueryAndFragment() {
        assertEquals("Q001", DeepLinkParser.labIdFromUriString("cyberquest://lab/Q001?x=1"))
        assertEquals("Q001", DeepLinkParser.labIdFromUriString("cyberquest://lab/Q001#frag"))
    }

    @Test
    fun labId_rejectsWrongSchemeOrHost() {
        assertNull(DeepLinkParser.labIdFromUriString("https://lab/2026Q022-12"))
        assertNull(DeepLinkParser.labIdFromUriString("cyberquest://auth/token"))
        assertNull(DeepLinkParser.labIdFromUriString("cyberquest://lab/"))
        assertNull(DeepLinkParser.labIdFromUriString(null))
        assertNull(DeepLinkParser.labIdFromUriString(""))
    }

    @Test
    fun labId_rejectsUnsafePath() {
        assertNull(DeepLinkParser.labIdFromUriString("cyberquest://lab/../etc"))
        assertNull(DeepLinkParser.labIdFromUriString("cyberquest://lab/.."))
        assertNull(DeepLinkParser.labIdFromUriString("cyberquest://lab/a b"))
        assertNull(DeepLinkParser.labIdFromUriString("cyberquest://lab/.hidden"))
    }
}
