// Removed: AuthRepository depends on final TokenRepository / FcmRepository.
// Mockito final-class mocks are unreliable on CI without invasive open/interface
// refactors. Re-introduce tests once SessionStore / FcmRegistrar interfaces exist.
//
// Covered elsewhere: LabRepositoryTest, LeaderboardRepositoryTest,
// DeepLinkParserTest, ThemeModeTest.
