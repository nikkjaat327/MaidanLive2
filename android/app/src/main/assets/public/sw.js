/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-531d7615'], (function (workbox) { 'use strict';

  importScripts("/push-sw.js");
  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "8fd0ebe88c34f4f81c340306c31cfa49"
  }, {
    "url": "pwa-512x512.png",
    "revision": "16651672b5e5e32dad3fc62fc59d6e45"
  }, {
    "url": "pwa-192x192.png",
    "revision": "dee66629a0a6ea4d79e6fcce9cf02db8"
  }, {
    "url": "push-sw.js",
    "revision": "7b953050b95f925143fe140aa9d491fa"
  }, {
    "url": "index.html",
    "revision": "fadfb992082f8eebdbe3a292d318acc2"
  }, {
    "url": "icon.svg",
    "revision": "7f2c8d0d336c6e10f3aa90bd55be1edb"
  }, {
    "url": "favicon.png",
    "revision": "16651672b5e5e32dad3fc62fc59d6e45"
  }, {
    "url": "favicon.ico",
    "revision": "02a6a3f9d1fdbfcc40a66c0447f5a0b4"
  }, {
    "url": "favicon-64.png",
    "revision": "ee8dacf7ae530b8967dd85303637d774"
  }, {
    "url": "favicon-32.png",
    "revision": "5245012f8c3f34245b29a298454e628c"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "b1b09017619de2a2701c542edd2a47c3"
  }, {
    "url": "assets/youtube-BARNWtYe.js",
    "revision": null
  }, {
    "url": "assets/web-g0g_4Cbh.js",
    "revision": null
  }, {
    "url": "assets/web-DQgAehSx.js",
    "revision": null
  }, {
    "url": "assets/web-BarshH1L.js",
    "revision": null
  }, {
    "url": "assets/web-BW0U2c5x.js",
    "revision": null
  }, {
    "url": "assets/web-2DmtkZfH.js",
    "revision": null
  }, {
    "url": "assets/volleyballScoring-C-oaZaZx.js",
    "revision": null
  }, {
    "url": "assets/video-placeholder-CT4RaEJC.png",
    "revision": null
  }, {
    "url": "assets/useUserQueries-9Zdb3mNI.js",
    "revision": null
  }, {
    "url": "assets/useQuery-CxHLepAu.js",
    "revision": null
  }, {
    "url": "assets/usePlayerChangeFlash-62bQhLOQ.js",
    "revision": null
  }, {
    "url": "assets/useObsStudio-tt15uOaG.js",
    "revision": null
  }, {
    "url": "assets/useObsOverlay-BLU5omWC.js",
    "revision": null
  }, {
    "url": "assets/useFormDraft-EmnJBHVI.js",
    "revision": null
  }, {
    "url": "assets/useEnvAssets-Dkiz5Uy5.js",
    "revision": null
  }, {
    "url": "assets/useBroadcastEventQueue-C582Cqww.js",
    "revision": null
  }, {
    "url": "assets/useAuth-DPeVP19r.js",
    "revision": null
  }, {
    "url": "assets/useAdminQueries-B4XlpzPz.js",
    "revision": null
  }, {
    "url": "assets/useAdminPendingCounts-Duhvgout.js",
    "revision": null
  }, {
    "url": "assets/ui-vendor-CdyTUFRH.js",
    "revision": null
  }, {
    "url": "assets/tournamentWorkflowService-CyBSE67p.js",
    "revision": null
  }, {
    "url": "assets/tournament-placeholder-CWKrT9Yp.png",
    "revision": null
  }, {
    "url": "assets/team-placeholder-B0W2kN7N.png",
    "revision": null
  }, {
    "url": "assets/stadium_floodlight_hero_1795011087164-nDHWkojg.js",
    "revision": null
  }, {
    "url": "assets/sportPositions-BRqrXGgG.js",
    "revision": null
  }, {
    "url": "assets/splash-light-CP1VLH9e.png",
    "revision": null
  }, {
    "url": "assets/splash-Dt4c2RB7.png",
    "revision": null
  }, {
    "url": "assets/socketClient-WGzPX7ML.js",
    "revision": null
  }, {
    "url": "assets/skillsDrills-Bn0Fzhzc.js",
    "revision": null
  }, {
    "url": "assets/rolldown-runtime-DoHqwKmD.js",
    "revision": null
  }, {
    "url": "assets/react-vendor-BfWJExUa.js",
    "revision": null
  }, {
    "url": "assets/queryKeys-tAcPktWD.js",
    "revision": null
  }, {
    "url": "assets/query-fwfCAHu8.js",
    "revision": null
  }, {
    "url": "assets/player-placeholder-na2uwItX.png",
    "revision": null
  }, {
    "url": "assets/platformOpsService-B0ZAy7rZ.js",
    "revision": null
  }, {
    "url": "assets/permissionService-CQUaVsu0.js",
    "revision": null
  }, {
    "url": "assets/obsTransformGeometry-cAUDX91I.js",
    "revision": null
  }, {
    "url": "assets/obsStudioService-CqO38ROQ.js",
    "revision": null
  }, {
    "url": "assets/obsLayoutGeometry-KvmQW-KC.js",
    "revision": null
  }, {
    "url": "assets/media-vendor-GgeqaVvr.js",
    "revision": null
  }, {
    "url": "assets/matchStatus-C5P3_4CZ.js",
    "revision": null
  }, {
    "url": "assets/matchCompletionLock-BSFsgodR.js",
    "revision": null
  }, {
    "url": "assets/mapLink-B3lN5ptD.js",
    "revision": null
  }, {
    "url": "assets/maidanNativePlugin-Dr2Y4ZVC.js",
    "revision": null
  }, {
    "url": "assets/logo-white-BgbAzaWF.png",
    "revision": null
  }, {
    "url": "assets/logo-horizontal-9iuwNEqW.png",
    "revision": null
  }, {
    "url": "assets/logo-CU45AGyD.png",
    "revision": null
  }, {
    "url": "assets/liveStreamService-B0DhxhP9.js",
    "revision": null
  }, {
    "url": "assets/liveMvp-7Q692vHM.js",
    "revision": null
  }, {
    "url": "assets/index-tf3zbdG4.css",
    "revision": null
  }, {
    "url": "assets/index-Dhmj6zIf.js",
    "revision": null
  }, {
    "url": "assets/imageCache-BrwV_vLt.js",
    "revision": null
  }, {
    "url": "assets/icons-vendor-Q8tKhFdD.js",
    "revision": null
  }, {
    "url": "assets/icon-BFGTSFxx.png",
    "revision": null
  }, {
    "url": "assets/httpClient-D6jK6o90.js",
    "revision": null
  }, {
    "url": "assets/haptics-DjGtW0QS.js",
    "revision": null
  }, {
    "url": "assets/fileAndShareService-D9OAexfV.js",
    "revision": null
  }, {
    "url": "assets/entityService-RXhizZ87.js",
    "revision": null
  }, {
    "url": "assets/engagementService-23yghvIs.js",
    "revision": null
  }, {
    "url": "assets/dist-C1qkMJPE.js",
    "revision": null
  }, {
    "url": "assets/definitions-DlpntO5o.js",
    "revision": null
  }, {
    "url": "assets/dedupe-C76c43-t.js",
    "revision": null
  }, {
    "url": "assets/cricketScoring-Cs9llw_3.js",
    "revision": null
  }, {
    "url": "assets/communityService-BA5Qb5Ki.js",
    "revision": null
  }, {
    "url": "assets/cameraMediaService-CijJbu84.js",
    "revision": null
  }, {
    "url": "assets/browser-CVsqGZnQ.js",
    "revision": null
  }, {
    "url": "assets/broadcastWorkflow-Bmf8abkQ.js",
    "revision": null
  }, {
    "url": "assets/auth-vendor-BD6ngFO8.js",
    "revision": null
  }, {
    "url": "assets/adminPendingEvents-C-7jDryX.js",
    "revision": null
  }, {
    "url": "assets/activeMatchSelection-CuE5b6aJ.js",
    "revision": null
  }, {
    "url": "assets/VideoTrimmerModal-WGKPdIYi.js",
    "revision": null
  }, {
    "url": "assets/VerifiedPlayerProfilePage-CZzxvlU4.js",
    "revision": null
  }, {
    "url": "assets/UserProfilePage-BV_ijcjC.js",
    "revision": null
  }, {
    "url": "assets/UpdatesPage-YHxpebx-.js",
    "revision": null
  }, {
    "url": "assets/UpdatedFieldsDiffPanel-BqMa6znc.js",
    "revision": null
  }, {
    "url": "assets/TournamentsPage-CDmOAad3.js",
    "revision": null
  }, {
    "url": "assets/TournamentGalleryUploadField-B-mjJR55.js",
    "revision": null
  }, {
    "url": "assets/TournamentDetailPage-BgtlDJMX.js",
    "revision": null
  }, {
    "url": "assets/TournamentBracket-Bnln7-Vy.js",
    "revision": null
  }, {
    "url": "assets/TeamsPage-6AiUG0Ex.js",
    "revision": null
  }, {
    "url": "assets/TeamInvitePreviewPage-CTDILgNJ.js",
    "revision": null
  }, {
    "url": "assets/TeamDetailPage-Cd0uzxlh.js",
    "revision": null
  }, {
    "url": "assets/StreamStatusIndicator-d6p0-tKh.js",
    "revision": null
  }, {
    "url": "assets/SharePlayerProfileModal-ByZXYcCO.js",
    "revision": null
  }, {
    "url": "assets/ShareContentModal-DhPnlHLo.js",
    "revision": null
  }, {
    "url": "assets/SearchPage-B9hz5FXj.js",
    "revision": null
  }, {
    "url": "assets/ScoreboardStyleSelector-BngFvWeU.js",
    "revision": null
  }, {
    "url": "assets/ReportContentModal-DKFNJxrT.js",
    "revision": null
  }, {
    "url": "assets/ReplaysPage-C1YqUz7t.js",
    "revision": null
  }, {
    "url": "assets/ReelsPage-BaXdIXW1.js",
    "revision": null
  }, {
    "url": "assets/RealtimeDiagnosticsDrawer-CFZeGUYk.js",
    "revision": null
  }, {
    "url": "assets/ProfilePage-CyxdPmP3.js",
    "revision": null
  }, {
    "url": "assets/PostViewerModal-WRhQ2VNJ.js",
    "revision": null
  }, {
    "url": "assets/PostDetailPage-DcPUOwmo.js",
    "revision": null
  }, {
    "url": "assets/PostCard-gsJjy3KQ.js",
    "revision": null
  }, {
    "url": "assets/PlayersPage-BZVOYP5D.js",
    "revision": null
  }, {
    "url": "assets/PlayerRegistrationPage-C-P0u6v8.js",
    "revision": null
  }, {
    "url": "assets/PlayerPhotoUploadField-e9o284Ie.js",
    "revision": null
  }, {
    "url": "assets/PlayerDetailPage-BYy9m77N.js",
    "revision": null
  }, {
    "url": "assets/PaymentProofViewerModal-ByCnKcFB.js",
    "revision": null
  }, {
    "url": "assets/ObsOverlayViewerPage-DIKfT6Gn.js",
    "revision": null
  }, {
    "url": "assets/NotificationsPage-CN8IBSvm.js",
    "revision": null
  }, {
    "url": "assets/MyPlayerIdPage-CtJsGYTH.js",
    "revision": null
  }, {
    "url": "assets/MyAcademyDashboardPage-Ba6F4Kn-.js",
    "revision": null
  }, {
    "url": "assets/MultiCamSplitBorders-C7W3byV0.js",
    "revision": null
  }, {
    "url": "assets/Modal-DkxYgg01.js",
    "revision": null
  }, {
    "url": "assets/MessagesPage-4LECveB4.js",
    "revision": null
  }, {
    "url": "assets/MediaLightboxModal-CT9Q8iwL.js",
    "revision": null
  }, {
    "url": "assets/MatchSetupFormModal-DKrXwdIx.js",
    "revision": null
  }, {
    "url": "assets/MatchHighlightsManager-CSRtcEKd.js",
    "revision": null
  }, {
    "url": "assets/MapPinPicker-vh-t_kPv.css",
    "revision": null
  }, {
    "url": "assets/MapPinPicker-B1XCYcm_.js",
    "revision": null
  }, {
    "url": "assets/LiveStreamsPage-BH_X39MU.js",
    "revision": null
  }, {
    "url": "assets/LiveScoreboardView-DD16R1eY.js",
    "revision": null
  }, {
    "url": "assets/LiveMvpBroadcastOverlay-CNSOjP96.js",
    "revision": null
  }, {
    "url": "assets/LiveMatchDetailPage-DI_auxm9.js",
    "revision": null
  }, {
    "url": "assets/LeaderboardsPage-BVNMjS3M.js",
    "revision": null
  }, {
    "url": "assets/LanguageContext-BHzMmozw.js",
    "revision": null
  }, {
    "url": "assets/KabaddiWinnerScreen-D1be1lyS.js",
    "revision": null
  }, {
    "url": "assets/KabaddiAnimations-DXVRFJSE.js",
    "revision": null
  }, {
    "url": "assets/InvitePlayerToTeamModal-CqU2lDID.js",
    "revision": null
  }, {
    "url": "assets/ImageCropEditModal-DDwclWN9.js",
    "revision": null
  }, {
    "url": "assets/HuddleViewerModal-BCjyn_Qe.js",
    "revision": null
  }, {
    "url": "assets/GroupInvitePreviewPage--07PeBMy.js",
    "revision": null
  }, {
    "url": "assets/GraphicsStudioEditor-Bulb0ZK8.js",
    "revision": null
  }, {
    "url": "assets/GlobalSearchModal-BpshP8Mw.js",
    "revision": null
  }, {
    "url": "assets/FollowingPage-Do6LfhCj.js",
    "revision": null
  }, {
    "url": "assets/EditAccountProfileModal-CHfDQkQp.js",
    "revision": null
  }, {
    "url": "assets/CustomerRegisterPage-DzHa0lnm.js",
    "revision": null
  }, {
    "url": "assets/CustomerLoginPage-DrMH-K1a.js",
    "revision": null
  }, {
    "url": "assets/CreateReelModal-8-c6cJhO.js",
    "revision": null
  }, {
    "url": "assets/CreatePostModal-50eDjscd.js",
    "revision": null
  }, {
    "url": "assets/CreateHuddleModal-Cv_GSG5P.js",
    "revision": null
  }, {
    "url": "assets/ConfirmDialog-T8Q9FsF6.js",
    "revision": null
  }, {
    "url": "assets/CommentsSheetModal-tI6HJyTw.js",
    "revision": null
  }, {
    "url": "assets/ClearableNumberInput-LdvJkThM.js",
    "revision": null
  }, {
    "url": "assets/CameraCompanionPage-BEqfsLZE.js",
    "revision": null
  }, {
    "url": "assets/CalendarPage-Bs_PPFyq.js",
    "revision": null
  }, {
    "url": "assets/BroadcasterStudioPage-CKEJaSWI.js",
    "revision": null
  }, {
    "url": "assets/BroadcasterDashboardPage-BMnwgXnu.js",
    "revision": null
  }, {
    "url": "assets/BroadcastOverlayConfigPage-CO2yCj00.js",
    "revision": null
  }, {
    "url": "assets/BookTrialModal-DjUL-Ti1.js",
    "revision": null
  }, {
    "url": "assets/AutoScrollPhotoGallery-D674naRt.js",
    "revision": null
  }, {
    "url": "assets/AppPermissionsPanel-c__UG8az.js",
    "revision": null
  }, {
    "url": "assets/AppImage-DMTPdlhD.js",
    "revision": null
  }, {
    "url": "assets/AdminVerificationAuditLogsPage-BIIMJf8e.js",
    "revision": null
  }, {
    "url": "assets/AdminVenuesPage-BopvUhZo.js",
    "revision": null
  }, {
    "url": "assets/AdminUsersPage-COWpUyek.js",
    "revision": null
  }, {
    "url": "assets/AdminTournamentsPage-BJ5Jy9lQ.js",
    "revision": null
  }, {
    "url": "assets/AdminTeamsPage-DDrWwt6R.js",
    "revision": null
  }, {
    "url": "assets/AdminSponsorsPage-DYOIFAdv.js",
    "revision": null
  }, {
    "url": "assets/AdminSettingsPage-CW41bq6l.js",
    "revision": null
  }, {
    "url": "assets/AdminScoreboardPage-Fxdhk303.js",
    "revision": null
  }, {
    "url": "assets/AdminReportsPage-WD-ZsPmh.js",
    "revision": null
  }, {
    "url": "assets/AdminRegistrationsPage-Drzwsng9.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayersPage-Cn3OSySF.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayerVerificationDetailPage-BCPzIJq1.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayerRegistrationsPage-D4xmESra.js",
    "revision": null
  }, {
    "url": "assets/AdminPermissionsPage-DHMNb7sH.js",
    "revision": null
  }, {
    "url": "assets/AdminPaymentsPage-BP1ke32g.js",
    "revision": null
  }, {
    "url": "assets/AdminOrganizerMonetizationPage-CbQeGlei.js",
    "revision": null
  }, {
    "url": "assets/AdminObsBroadcastStudioPage-0VmA6668.js",
    "revision": null
  }, {
    "url": "assets/AdminNotificationsPage-BLWhruUH.js",
    "revision": null
  }, {
    "url": "assets/AdminModerationPage-Czw3WkLD.js",
    "revision": null
  }, {
    "url": "assets/AdminMatchHealthPage-BrbLcNjB.js",
    "revision": null
  }, {
    "url": "assets/AdminLoginPage-D6VwvlwS.js",
    "revision": null
  }, {
    "url": "assets/AdminLiveStreamsPage-C6JzWurY.js",
    "revision": null
  }, {
    "url": "assets/AdminHighlightsPage-Df33Z4tC.js",
    "revision": null
  }, {
    "url": "assets/AdminFixturesPage-B6SXwLhY.js",
    "revision": null
  }, {
    "url": "assets/AdminDashboardPage-D6zeM-eM.js",
    "revision": null
  }, {
    "url": "assets/AdminBroadcastersPage-7o8zuE0_.js",
    "revision": null
  }, {
    "url": "assets/AdminAuditLogsPage-RRXvNAPz.js",
    "revision": null
  }, {
    "url": "assets/AdminAnalyticsPage-DRlMjPVq.js",
    "revision": null
  }, {
    "url": "assets/AdminAchievementVerificationPage-CR5Lm4-_.js",
    "revision": null
  }, {
    "url": "assets/AdminAcademyVerificationDetailPage-gHRC-nQi.js",
    "revision": null
  }, {
    "url": "assets/AdminAcademyManagementPage-CtbEJPQh.js",
    "revision": null
  }, {
    "url": "assets/AcademyRegistrationPage-D4hnnreu.js",
    "revision": null
  }, {
    "url": "assets/AcademyDirectoryPage-C-TfWaqC.js",
    "revision": null
  }, {
    "url": "assets/AcademyDetailPage-Apb6wkzw.js",
    "revision": null
  }, {
    "url": "assets/aistudio/image_e355ecaf.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_e21ea173.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_e11154d1.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_e0e9bf0c.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_e03e059a.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_dc34f70e.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_d7e318f7.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_cd0b0b60.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_bff0fbc3.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_b80dc219.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_b1242181.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_acf6de82.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_aa52a8a6.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image__3__993f398c.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image__2__3394d568.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image__1__24a34a16.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_9f151e84.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_9e1d46ae.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_9a188f99.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_9a112116.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_9988b202.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_91493d2a.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_87a9eca7.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_829fc881.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_7916d735.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_6fff1f9f.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_6b69162e.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_67ac02ac.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_58049724.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_57a883eb.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_55549b61.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_54f6e3b6.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_53a0f3c3.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_4af41e68.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_41a57677.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_405b3024.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_37ecf69f.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_326c34f6.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_2f7ac2c5.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_1997f943.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_18e32a6c.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_16e9d671.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_1203ae68.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_0da21b15.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_0d452c51.png",
    "revision": null
  }, {
    "url": "assets/aistudio/file_000000003b4c8211b5bd8e213a87efda_c3dcb42c.png",
    "revision": null
  }, {
    "url": "assets/aistudio/MaidanLive_Sports_Streaming_Dashboard_7387dd96.png",
    "revision": null
  }, {
    "url": "assets/aistudio/MaidanLive_Dark_Sports_Chat_Interface_4b866259.png",
    "revision": null
  }, {
    "url": "assets/aistudio/MaidanLive_Create_Sports_Community_Sheet_980a66d3.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "b1b09017619de2a2701c542edd2a47c3"
  }, {
    "url": "favicon-32.png",
    "revision": "5245012f8c3f34245b29a298454e628c"
  }, {
    "url": "favicon-64.png",
    "revision": "ee8dacf7ae530b8967dd85303637d774"
  }, {
    "url": "favicon.ico",
    "revision": "02a6a3f9d1fdbfcc40a66c0447f5a0b4"
  }, {
    "url": "favicon.png",
    "revision": "16651672b5e5e32dad3fc62fc59d6e45"
  }, {
    "url": "push-sw.js",
    "revision": "7b953050b95f925143fe140aa9d491fa"
  }, {
    "url": "pwa-192x192.png",
    "revision": "dee66629a0a6ea4d79e6fcce9cf02db8"
  }, {
    "url": "pwa-512x512.png",
    "revision": "16651672b5e5e32dad3fc62fc59d6e45"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "8fd0ebe88c34f4f81c340306c31cfa49"
  }, {
    "url": "manifest.webmanifest",
    "revision": "6777af69be0c86424b57dc5c52f71303"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//, /^\/socket\.io\//, /^\/broadcast\/overlay\/view\//]
  }));
  workbox.registerRoute(/^https:\/\/res\.cloudinary\.com\/.*/i, new workbox.StaleWhileRevalidate({
    "cacheName": "cloudinary-images",
    plugins: [new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    }), new workbox.ExpirationPlugin({
      maxEntries: 150,
      maxAgeSeconds: 1209600
    })]
  }), 'GET');
  workbox.registerRoute(/\/api\/community\/media\/files\/.*/i, new workbox.CacheFirst({
    "cacheName": "community-media-files",
    plugins: [new workbox.CacheableResponsePlugin({
      statuses: [200]
    }), new workbox.ExpirationPlugin({
      maxEntries: 150,
      maxAgeSeconds: 2592000
    })]
  }), 'GET');
  workbox.registerRoute(/\/api\/media\/public\/.*/i, new workbox.StaleWhileRevalidate({
    "cacheName": "public-stored-media",
    plugins: [new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    }), new workbox.ExpirationPlugin({
      maxEntries: 100,
      maxAgeSeconds: 604800
    })]
  }), 'GET');
  workbox.registerRoute(/\/api\/.*/i, new workbox.NetworkOnly(), 'GET');
  workbox.registerRoute(/\/socket\.io\/.*/i, new workbox.NetworkOnly(), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-css",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-webfonts",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 30,
      maxAgeSeconds: 31536000
    })]
  }), 'GET');

}));
