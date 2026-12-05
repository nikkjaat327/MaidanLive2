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
    "revision": "6de64b574c912a86e30cb25078d692dd"
  }, {
    "url": "index.html",
    "revision": "e5549d616a391c1d0dfedaef7018e46e"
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
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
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
    "url": "assets/useUserQueries-p9xMX5ig.js",
    "revision": null
  }, {
    "url": "assets/useTeamsQueries-EcWfWjX_.js",
    "revision": null
  }, {
    "url": "assets/usePlayerChangeFlash-BpV6arIC.js",
    "revision": null
  }, {
    "url": "assets/useObsStudio-BNvhn1GN.js",
    "revision": null
  }, {
    "url": "assets/useObsOverlay-Bym2H-6I.js",
    "revision": null
  }, {
    "url": "assets/useFormDraft-C_GgXr5H.js",
    "revision": null
  }, {
    "url": "assets/useEnvAssets-C9CMy-rj.js",
    "revision": null
  }, {
    "url": "assets/useBroadcastEventQueue-DAgm_kLM.js",
    "revision": null
  }, {
    "url": "assets/useAuth-ClHRryVb.js",
    "revision": null
  }, {
    "url": "assets/useAdminQueries-D2TTkoi4.js",
    "revision": null
  }, {
    "url": "assets/useAdminPendingCounts-Y1y13hNW.js",
    "revision": null
  }, {
    "url": "assets/ui-vendor-CvEwU5JV.js",
    "revision": null
  }, {
    "url": "assets/tournamentWorkflowService-CqJquTLe.js",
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
    "url": "assets/socketClient-BKrWNNy-.js",
    "revision": null
  }, {
    "url": "assets/rolldown-runtime-DoHqwKmD.js",
    "revision": null
  }, {
    "url": "assets/react-vendor-BH17kO5G.js",
    "revision": null
  }, {
    "url": "assets/player-placeholder-na2uwItX.png",
    "revision": null
  }, {
    "url": "assets/platformOpsService-B8HMnOt3.js",
    "revision": null
  }, {
    "url": "assets/permissionService-DwbrrIuw.js",
    "revision": null
  }, {
    "url": "assets/obsTransformGeometry-cAUDX91I.js",
    "revision": null
  }, {
    "url": "assets/obsStudioService-D7fgWX_o.js",
    "revision": null
  }, {
    "url": "assets/obsLayoutGeometry-DHiBM44J.js",
    "revision": null
  }, {
    "url": "assets/mediaProcessing--a2t76gr.js",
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
    "url": "assets/liveStreamService-CHlx2OGY.js",
    "revision": null
  }, {
    "url": "assets/liveMvp-uc5rs-I9.js",
    "revision": null
  }, {
    "url": "assets/index-CLMxV3l-.js",
    "revision": null
  }, {
    "url": "assets/index-BhK2XT0W.css",
    "revision": null
  }, {
    "url": "assets/imageCache-gt2azsIO.js",
    "revision": null
  }, {
    "url": "assets/icons-vendor-D2SivDtu.js",
    "revision": null
  }, {
    "url": "assets/icon-BFGTSFxx.png",
    "revision": null
  }, {
    "url": "assets/httpClient-PdCVESR6.js",
    "revision": null
  }, {
    "url": "assets/haptics-DjGtW0QS.js",
    "revision": null
  }, {
    "url": "assets/fileAndShareService-CWlo7bOu.js",
    "revision": null
  }, {
    "url": "assets/entityService-6yS-MpQH.js",
    "revision": null
  }, {
    "url": "assets/engagementService-lwearrFw.js",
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
    "url": "assets/communityService-xwZ9CJfb.js",
    "revision": null
  }, {
    "url": "assets/cameraMediaService-BdLcjdqm.js",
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
    "url": "assets/appOrigin-DxqWwSAr.js",
    "revision": null
  }, {
    "url": "assets/adminPendingEvents-C-7jDryX.js",
    "revision": null
  }, {
    "url": "assets/activeMatchSelection-CuE5b6aJ.js",
    "revision": null
  }, {
    "url": "assets/VideoTrimmerModal-CSU5yVOA.js",
    "revision": null
  }, {
    "url": "assets/VerifiedPlayerProfilePage-zmt_yp4U.js",
    "revision": null
  }, {
    "url": "assets/UserProfilePage-hd29frnt.js",
    "revision": null
  }, {
    "url": "assets/UpdatesPage-DXtnfpX4.js",
    "revision": null
  }, {
    "url": "assets/UpdatedFieldsDiffPanel-Bhz3CgXs.js",
    "revision": null
  }, {
    "url": "assets/TournamentsPage-BifGEcZc.js",
    "revision": null
  }, {
    "url": "assets/TournamentGalleryUploadField-CDcxS1xQ.js",
    "revision": null
  }, {
    "url": "assets/TournamentDetailPage-C-AJmogi.js",
    "revision": null
  }, {
    "url": "assets/TournamentBracket-BsdcaGHF.js",
    "revision": null
  }, {
    "url": "assets/TeamsPage-PIBYHsDr.js",
    "revision": null
  }, {
    "url": "assets/TeamInvitePreviewPage-BFPGOPDn.js",
    "revision": null
  }, {
    "url": "assets/TeamDetailPage-SGXSLw8Z.js",
    "revision": null
  }, {
    "url": "assets/StreamStatusIndicator-4j06OXMI.js",
    "revision": null
  }, {
    "url": "assets/SharePlayerProfileModal-l2goVbtS.js",
    "revision": null
  }, {
    "url": "assets/ShareContentModal-affk5jGb.js",
    "revision": null
  }, {
    "url": "assets/SearchPage-M8IbCiSD.js",
    "revision": null
  }, {
    "url": "assets/ScoreboardStyleSelector-_6wfXDbn.js",
    "revision": null
  }, {
    "url": "assets/ReportContentModal-y9nDnTAE.js",
    "revision": null
  }, {
    "url": "assets/ReplaysPage-CAbKcERA.js",
    "revision": null
  }, {
    "url": "assets/RealtimeDiagnosticsDrawer-D36GOcHA.js",
    "revision": null
  }, {
    "url": "assets/ProfilePage-BEkM492z.js",
    "revision": null
  }, {
    "url": "assets/PostViewerModal-CHUzbKbv.js",
    "revision": null
  }, {
    "url": "assets/PostDetailPage-B69tsR7X.js",
    "revision": null
  }, {
    "url": "assets/PostCard-BbMRmvdD.js",
    "revision": null
  }, {
    "url": "assets/PlayersPage-CYJF7vmn.js",
    "revision": null
  }, {
    "url": "assets/PlayerRegistrationPage-BIm8YQNm.js",
    "revision": null
  }, {
    "url": "assets/PlayerPhotoUploadField-DfmPih0X.js",
    "revision": null
  }, {
    "url": "assets/PlayerDetailPage-DuYN19ja.js",
    "revision": null
  }, {
    "url": "assets/PaymentProofViewerModal-D-bJzIyW.js",
    "revision": null
  }, {
    "url": "assets/ObsOverlayViewerPage--4P4L4wA.js",
    "revision": null
  }, {
    "url": "assets/NotificationsPage-D7O4IVR5.js",
    "revision": null
  }, {
    "url": "assets/MyPlayerIdPage-CLBoG8wJ.js",
    "revision": null
  }, {
    "url": "assets/MyAcademyDashboardPage-BISoHB0y.js",
    "revision": null
  }, {
    "url": "assets/MultiCamSplitBorders-CcITke9K.js",
    "revision": null
  }, {
    "url": "assets/Modal-6tD3jSs6.js",
    "revision": null
  }, {
    "url": "assets/MessagesPage-D16O9eBL.js",
    "revision": null
  }, {
    "url": "assets/MediaLightboxModal-BO7PDPHT.js",
    "revision": null
  }, {
    "url": "assets/MatchSetupFormModal-UmLGm8jI.js",
    "revision": null
  }, {
    "url": "assets/MatchHighlightsManager-BXOAykSu.js",
    "revision": null
  }, {
    "url": "assets/MapPinPicker-vh-t_kPv.css",
    "revision": null
  }, {
    "url": "assets/MapPinPicker-Co-hBJVr.js",
    "revision": null
  }, {
    "url": "assets/LiveStreamsPage-BB4xiG0y.js",
    "revision": null
  }, {
    "url": "assets/LiveScoreboardView-DOD65aQ0.js",
    "revision": null
  }, {
    "url": "assets/LiveMvpBroadcastOverlay-DvXJcWK6.js",
    "revision": null
  }, {
    "url": "assets/LiveMatchDetailPage-DYHIJon8.js",
    "revision": null
  }, {
    "url": "assets/LeaderboardsPage-DqOpLvxJ.js",
    "revision": null
  }, {
    "url": "assets/LanguageContext-C4VRDr_a.js",
    "revision": null
  }, {
    "url": "assets/KabaddiWinnerScreen-CYvYSrxN.js",
    "revision": null
  }, {
    "url": "assets/KabaddiAnimations-B2YpRdvG.js",
    "revision": null
  }, {
    "url": "assets/ImageCropEditModal-twAdWS1B.js",
    "revision": null
  }, {
    "url": "assets/HuddleViewerModal-Dwq2W-is.js",
    "revision": null
  }, {
    "url": "assets/GroupInvitePreviewPage-K9gVJ4f5.js",
    "revision": null
  }, {
    "url": "assets/GraphicsStudioEditor-CLzJED9-.js",
    "revision": null
  }, {
    "url": "assets/GlobalSearchModal-BDVxNJrd.js",
    "revision": null
  }, {
    "url": "assets/FollowingPage-Bh0rQxW_.js",
    "revision": null
  }, {
    "url": "assets/EditAccountProfileModal-Bo8jFGGQ.js",
    "revision": null
  }, {
    "url": "assets/CustomerRegisterPage-CllEUTjd.js",
    "revision": null
  }, {
    "url": "assets/CustomerLoginPage-2eP7tjfG.js",
    "revision": null
  }, {
    "url": "assets/CreatePostModal-D-6PArXk.js",
    "revision": null
  }, {
    "url": "assets/CreateHuddleModal-BD7JBgoM.js",
    "revision": null
  }, {
    "url": "assets/ConfirmDialog-D93ccnW8.js",
    "revision": null
  }, {
    "url": "assets/ClearableNumberInput-Byt-QqCG.js",
    "revision": null
  }, {
    "url": "assets/CameraCompanionPage-BpFwLR4Z.js",
    "revision": null
  }, {
    "url": "assets/CalendarPage-DIZqvead.js",
    "revision": null
  }, {
    "url": "assets/BroadcasterStudioPage-e17dN2jB.js",
    "revision": null
  }, {
    "url": "assets/BroadcasterDashboardPage-GRaST-rw.js",
    "revision": null
  }, {
    "url": "assets/BroadcastOverlayConfigPage-Dc7Spt9F.js",
    "revision": null
  }, {
    "url": "assets/AutoScrollPhotoGallery-o26Pvi_N.js",
    "revision": null
  }, {
    "url": "assets/AppPermissionsPanel-DK0tIVmc.js",
    "revision": null
  }, {
    "url": "assets/AppImage-BB8yKkff.js",
    "revision": null
  }, {
    "url": "assets/AdminVerificationAuditLogsPage-BOn32tzQ.js",
    "revision": null
  }, {
    "url": "assets/AdminVenuesPage-BYUQ1FOp.js",
    "revision": null
  }, {
    "url": "assets/AdminUsersPage-s8cReIUv.js",
    "revision": null
  }, {
    "url": "assets/AdminTournamentsPage-CWpYYYjj.js",
    "revision": null
  }, {
    "url": "assets/AdminTeamsPage-UZSYqnAM.js",
    "revision": null
  }, {
    "url": "assets/AdminSponsorsPage-CLqA52Mc.js",
    "revision": null
  }, {
    "url": "assets/AdminSettingsPage-DmZgLJBC.js",
    "revision": null
  }, {
    "url": "assets/AdminScoreboardPage-C4BqHyWA.js",
    "revision": null
  }, {
    "url": "assets/AdminReportsPage-DJb2YeUq.js",
    "revision": null
  }, {
    "url": "assets/AdminRegistrationsPage-Rx3LRHa_.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayersPage-B5XkbG8o.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayerVerificationDetailPage-BLLhO3t3.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayerRegistrationsPage-BuvDb7mJ.js",
    "revision": null
  }, {
    "url": "assets/AdminPermissionsPage-BIctqOYo.js",
    "revision": null
  }, {
    "url": "assets/AdminPaymentsPage-CvMtxlDG.js",
    "revision": null
  }, {
    "url": "assets/AdminOrganizerMonetizationPage-2LCSVTQa.js",
    "revision": null
  }, {
    "url": "assets/AdminObsBroadcastStudioPage-YjfuXHR0.js",
    "revision": null
  }, {
    "url": "assets/AdminNotificationsPage-Dw9sD3PY.js",
    "revision": null
  }, {
    "url": "assets/AdminModerationPage-_0qU9m_i.js",
    "revision": null
  }, {
    "url": "assets/AdminMatchHealthPage-DBRkSdQr.js",
    "revision": null
  }, {
    "url": "assets/AdminLoginPage-LIqgq1xC.js",
    "revision": null
  }, {
    "url": "assets/AdminLiveStreamsPage-DA4N95wz.js",
    "revision": null
  }, {
    "url": "assets/AdminHighlightsPage-C4ODqaS2.js",
    "revision": null
  }, {
    "url": "assets/AdminFixturesPage-DkVMojM0.js",
    "revision": null
  }, {
    "url": "assets/AdminDashboardPage-tNzP-dfH.js",
    "revision": null
  }, {
    "url": "assets/AdminBroadcastersPage-D3RtwBoM.js",
    "revision": null
  }, {
    "url": "assets/AdminAuditLogsPage-ncxURbf6.js",
    "revision": null
  }, {
    "url": "assets/AdminAnalyticsPage-BGlLLZfT.js",
    "revision": null
  }, {
    "url": "assets/AdminAchievementVerificationPage-Cf1DGjK3.js",
    "revision": null
  }, {
    "url": "assets/AdminAcademyVerificationDetailPage-BevjOf6r.js",
    "revision": null
  }, {
    "url": "assets/AdminAcademyManagementPage-Cdv805QA.js",
    "revision": null
  }, {
    "url": "assets/AcademyRegistrationPage-BbBXVNJO.js",
    "revision": null
  }, {
    "url": "assets/AcademyDirectoryPage-DhytUqjO.js",
    "revision": null
  }, {
    "url": "assets/AcademyDetailPage-CYHU0aMC.js",
    "revision": null
  }, {
    "url": "assets/aistudio/image_e355ecaf.png",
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
    "url": "assets/aistudio/image_55549b61.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_4af41e68.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_41a57677.png",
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
    "url": "assets/aistudio/image_0da21b15.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_0d452c51.png",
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
    "revision": "6de64b574c912a86e30cb25078d692dd"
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
