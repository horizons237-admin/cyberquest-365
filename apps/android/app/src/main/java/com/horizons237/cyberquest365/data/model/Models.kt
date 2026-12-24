package com.horizons237.cyberquest365.data.model

import com.google.gson.annotations.SerializedName

data class GoogleEnabledResponse(val enabled: Boolean = false)

data class LoginRequest(val email: String, val password: String)
data class RegisterRequest(val email: String, @SerializedName("pseudo") val username: String, val password: String)
data class AuthResponse(val accessToken: String? = null, val user: User? = null, val message: String? = null, val error: String? = null)
data class User(val id: String = "", val email: String = "", @SerializedName(value = "username", alternate = ["pseudo"]) val username: String = "", val role: String = "USER", val xp: Int = 0, val grade: String? = null, val avatarUrl: String? = null, @SerializedName(value = "certificateName", alternate = ["certificate_name"]) val certificateName: String? = null, @SerializedName(value = "emailReminders", alternate = ["email_reminders"]) val emailReminders: Boolean? = null, val createdAt: String? = null)
data class TodayResponse(val now: String, val season: Season, val today: Lab?, val next: NextLab?)
data class Season(val start: String, val resetAt: String, val testPhase: Boolean = false)
data class LabDetailResponse(val lab: Lab)
data class LabChallenge(
    val sandboxUrl: String? = null,
    val hintsTotal: Int = 0,
    val hintsUsed: Int = 0,
    val hints: List<String> = emptyList(),
    val hintPenalty: Int = 0,
    val sameDayBonus: Double? = null,
    val sameDayUntil: String? = null,
    val solution: String? = null
)
data class Lab(val id: String, val dayOfYear: Int, val month: Int, val dayOfMonth: Int, val title: String, val category: String, val difficulty: Int, val xp: Int, val unlockAt: String, val maxScore: Int = 100, val playable: Boolean = false, val state: String = "locked", val score: Int? = null, val xpEarned: Int? = null, val submittedAt: String? = null, val hintsUsed: Int? = null, val sameDay: Boolean? = null, val description: String? = null, val isToday: Boolean = false, val content: String? = null, val flagFormat: String? = null, val theory: String? = null, val challenge: LabChallenge? = null)
data class NextLab(val id: String, val dayOfYear: Int, val title: String, val category: String, val unlockAt: String)
data class LabListResponse(val labs: List<LabSummary> = emptyList(), val total: Int = 0)
data class LabSummary(val id: String, val dayOfYear: Int, val month: Int, val dayOfMonth: Int, val title: String, val category: String, val difficulty: Int, val xp: Int, val state: String = "locked", val score: Int? = null, val playable: Boolean = false)
data class SubmitFlagRequest(val flag: String)
data class SubmitFlagResponse(val success: Boolean, val message: String? = null, val score: Int? = null, val xpEarned: Int? = null, val correct: Boolean = false)
data class HintResponse(val hints: List<String> = emptyList(), val remaining: Int = 0)
data class LeaderboardResponse(val entries: List<LeaderboardEntry> = emptyList(), val period: String = "all", val me: LeaderboardEntry? = null)
data class LeaderboardEntry(val rank: Int, @SerializedName(value = "username", alternate = ["pseudo"]) val username: String = "", val xp: Int = 0, val grade: String? = null, val avatarUrl: String? = null, @SerializedName(value = "solved", alternate = ["labsDone"]) val solved: Int = 0)
data class GradesResponse(val grades: List<Grade> = emptyList())
data class Grade(val id: String, val month: Int, val minXp: Int, val maxXp: Int, val labelKey: String)
data class MeResponse(val user: User? = null, val stats: UserStats? = null)
data class UserStats(val totalSolved: Int = 0, val totalXp: Int = 0, val currentStreak: Int = 0, val bestStreak: Int = 0, val rank: Int? = null)
data class FcmTokenRequest(val token: String, val platform: String = "android")
data class FcmTokenResponse(val success: Boolean = false, val message: String? = null)

data class PatchMeRequest(
    val pseudo: String? = null,
    val certificateName: String? = null,
    val emailReminders: Boolean? = null,
    val avatarUrl: String? = null,
)

data class DeleteAccountRequest(val confirmPseudo: String)
data class CertificateInfo(
    val code: String? = null,
    val recipientName: String? = null,
    val issuedAt: String? = null,
)

data class CertificateResponse(val certificate: CertificateInfo? = null)

data class FriendEntry(
    val friendshipId: String = "",
    val pseudo: String = "",
    val xp: Int = 0,
    val solvedCount: Int = 0,
)

data class FriendsResponse(
    val friends: List<FriendEntry> = emptyList(),
    val incoming: List<FriendEntry> = emptyList(),
    val outgoing: List<FriendEntry> = emptyList(),
)

data class InviteFriendRequest(val pseudo: String)
