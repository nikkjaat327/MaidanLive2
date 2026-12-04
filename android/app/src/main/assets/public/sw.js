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
define(['./workbox-63ab604a'], (function (workbox) { 'use strict';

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
    "url": "index.html",
    "revision": "a3ddbd581dbc78d6444de429c59fef07"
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
    "url": "assets/web-vXAIemdj.js",
    "revision": null
  }, {
    "url": "assets/volleyballScoring-C1TslMfE.js",
    "revision": null
  }, {
    "url": "assets/viewerPreferences-CMmoB_gt.js",
    "revision": null
  }, {
    "url": "assets/video-placeholder-CT4RaEJC.png",
    "revision": null
  }, {
    "url": "assets/usePlayerChangeFlash-C7TDlS8Y.js",
    "revision": null
  }, {
    "url": "assets/useObsStudio-BtDyuRxV.js",
    "revision": null
  }, {
    "url": "assets/useObsOverlay-BnXDTgAV.js",
    "revision": null
  }, {
    "url": "assets/useEnvBrandLogo-DosnkcB4.js",
    "revision": null
  }, {
    "url": "assets/useBroadcastEventQueue-24aadrET.js",
    "revision": null
  }, {
    "url": "assets/useAuth-CTQDWJqH.js",
    "revision": null
  }, {
    "url": "assets/ui-vendor-DRvIkgmW.js",
    "revision": null
  }, {
    "url": "assets/tournamentWorkflowService-BeGRhxom.js",
    "revision": null
  }, {
    "url": "assets/tournamentStatus-DdHTqXcE.js",
    "revision": null
  }, {
    "url": "assets/tournament-placeholder-CWKrT9Yp.png",
    "revision": null
  }, {
    "url": "assets/team-placeholder-B0W2kN7N.png",
    "revision": null
  }, {
    "url": "assets/sports-BUkE3JUW.js",
    "revision": null
  }, {
    "url": "assets/sportPositions-BRqrXGgG.js",
    "revision": null
  }, {
    "url": "assets/socketClient-B9nJqeDJ.js",
    "revision": null
  }, {
    "url": "assets/shareUrl-DzTU7UW8.js",
    "revision": null
  }, {
    "url": "assets/scoreboardService-9jGBJg4M.js",
    "revision": null
  }, {
    "url": "assets/safeUrl-DOqcMrQM.js",
    "revision": null
  }, {
    "url": "assets/rolldown-runtime-DoHqwKmD.js",
    "revision": null
  }, {
    "url": "assets/react-vendor-BuNAp9ke.js",
    "revision": null
  }, {
    "url": "assets/player-placeholder-na2uwItX.png",
    "revision": null
  }, {
    "url": "assets/platformOpsService-Cn0ddBjy.js",
    "revision": null
  }, {
    "url": "assets/offlineScoreQueue-CogzWhm7.js",
    "revision": null
  }, {
    "url": "assets/obsTransformGeometry-cAUDX91I.js",
    "revision": null
  }, {
    "url": "assets/obsStudioService-BZDSGXmc.js",
    "revision": null
  }, {
    "url": "assets/obsLayoutGeometry-Ci4my72x.js",
    "revision": null
  }, {
    "url": "assets/mediaProcessing--a2t76gr.js",
    "revision": null
  }, {
    "url": "assets/media-vendor-GgeqaVvr.js",
    "revision": null
  }, {
    "url": "assets/matchTimeout-CBwDr-OZ.js",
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
    "url": "assets/logo-white-BgbAzaWF.png",
    "revision": null
  }, {
    "url": "assets/logo-horizontal-9iuwNEqW.png",
    "revision": null
  }, {
    "url": "assets/logo-CU45AGyD.png",
    "revision": null
  }, {
    "url": "assets/liveStreamService-BXHGnChC.js",
    "revision": null
  }, {
    "url": "assets/liveMvp-DIb2cwBP.js",
    "revision": null
  }, {
    "url": "assets/index-COPB9Em0.css",
    "revision": null
  }, {
    "url": "assets/index-BR7WXcNz.js",
    "revision": null
  }, {
    "url": "assets/icons-vendor-BFmahG9D.js",
    "revision": null
  }, {
    "url": "assets/httpClient-6LsOcsm6.js",
    "revision": null
  }, {
    "url": "assets/entityService-DCCWPtSG.js",
    "revision": null
  }, {
    "url": "assets/dedupe-C76c43-t.js",
    "revision": null
  }, {
    "url": "assets/cricketScoring-Cs9llw_3.js",
    "revision": null
  }, {
    "url": "assets/communityService-3saXwdQB.js",
    "revision": null
  }, {
    "url": "assets/browser-CVsqGZnQ.js",
    "revision": null
  }, {
    "url": "assets/broadcastWorkflow-Bmf8abkQ.js",
    "revision": null
  }, {
    "url": "assets/branding-CARqbxg3.js",
    "revision": null
  }, {
    "url": "assets/auth-vendor-BD6ngFO8.js",
    "revision": null
  }, {
    "url": "assets/appOrigin-DxqWwSAr.js",
    "revision": null
  }, {
    "url": "assets/activeMatchSelection-CuE5b6aJ.js",
    "revision": null
  }, {
    "url": "assets/VideoTrimmerModal-CSzSB7UB.js",
    "revision": null
  }, {
    "url": "assets/VerifiedPlayerProfilePage-CvNxYQNQ.js",
    "revision": null
  }, {
    "url": "assets/UserProfilePage-Bf0FQtIj.js",
    "revision": null
  }, {
    "url": "assets/UpdatesPage-DzYJz87w.js",
    "revision": null
  }, {
    "url": "assets/UpdatedFieldsDiffPanel-CCpR2HQ3.js",
    "revision": null
  }, {
    "url": "assets/TournamentsPage-5qPaobge.js",
    "revision": null
  }, {
    "url": "assets/TournamentDetailPage-C16nNgwA.js",
    "revision": null
  }, {
    "url": "assets/TournamentBracket-C95W-N-U.js",
    "revision": null
  }, {
    "url": "assets/TeamsPage-NE3QboPY.js",
    "revision": null
  }, {
    "url": "assets/TeamInvitePreviewPage-A-_EIEDv.js",
    "revision": null
  }, {
    "url": "assets/TeamDetailPage-DxGsWlFj.js",
    "revision": null
  }, {
    "url": "assets/TeamAvatar-lNrzCiFe.js",
    "revision": null
  }, {
    "url": "assets/StreamStatusIndicator-aa1NijNa.js",
    "revision": null
  }, {
    "url": "assets/SharePlayerProfileModal-ChgBtaUo.js",
    "revision": null
  }, {
    "url": "assets/ShareButton-BGcs9Ec1.js",
    "revision": null
  }, {
    "url": "assets/SearchPage-p7GKREpF.js",
    "revision": null
  }, {
    "url": "assets/ScoreboardStyleSelector-C-FY6zCg.js",
    "revision": null
  }, {
    "url": "assets/ReportContentModal-COQpSFBp.js",
    "revision": null
  }, {
    "url": "assets/ReplaysPage-CVpsOs8M.js",
    "revision": null
  }, {
    "url": "assets/RealtimeDiagnosticsDrawer-Dt1mFW4n.js",
    "revision": null
  }, {
    "url": "assets/ProfilePage-D6hyuS3O.js",
    "revision": null
  }, {
    "url": "assets/PostViewerModal-QggUcFty.js",
    "revision": null
  }, {
    "url": "assets/PostDetailPage-Bz-FapvS.js",
    "revision": null
  }, {
    "url": "assets/PlayersPage-BJ4RENLq.js",
    "revision": null
  }, {
    "url": "assets/PlayerRegistrationPage-DNZQwZwn.js",
    "revision": null
  }, {
    "url": "assets/PlayerPhotoUploadField-B4fiOuuJ.js",
    "revision": null
  }, {
    "url": "assets/PlayerDetailPage-D4OG6RLP.js",
    "revision": null
  }, {
    "url": "assets/PaymentProofViewerModal-oJ_9hKal.js",
    "revision": null
  }, {
    "url": "assets/ObsOverlayViewerPage-BWQ4K_b-.js",
    "revision": null
  }, {
    "url": "assets/NotificationsPage-B2k8RUP5.js",
    "revision": null
  }, {
    "url": "assets/MyPlayerIdPage-D18jvHY6.js",
    "revision": null
  }, {
    "url": "assets/MyAcademyDashboardPage-DnIMU9Jl.js",
    "revision": null
  }, {
    "url": "assets/MultiCamSplitBorders-DR3BonAg.js",
    "revision": null
  }, {
    "url": "assets/Modal-CPluTnSV.js",
    "revision": null
  }, {
    "url": "assets/MessagesPage-B6gFPwk_.js",
    "revision": null
  }, {
    "url": "assets/MatchStatusBadge-DVypoV0l.js",
    "revision": null
  }, {
    "url": "assets/MatchSetupFormModal-3QY-02G4.js",
    "revision": null
  }, {
    "url": "assets/MatchHighlightsManager-zb0j4tzw.js",
    "revision": null
  }, {
    "url": "assets/LiveStreamsPage-Bb6MvLFa.js",
    "revision": null
  }, {
    "url": "assets/LiveScoreboardView-RjIMPlXq.js",
    "revision": null
  }, {
    "url": "assets/LiveMvpBroadcastOverlay-o2Mxk-2Y.js",
    "revision": null
  }, {
    "url": "assets/LiveMonitorContext-CWIRIS6F.js",
    "revision": null
  }, {
    "url": "assets/LiveMatchDetailPage-N0Bt16cR.js",
    "revision": null
  }, {
    "url": "assets/LeaderboardsPage-D7JMw7La.js",
    "revision": null
  }, {
    "url": "assets/LanguageContext-CiX3lgDM.js",
    "revision": null
  }, {
    "url": "assets/KabaddiWinnerScreen-Q9i4J5RV.js",
    "revision": null
  }, {
    "url": "assets/KabaddiAnimations-mJ4eSlYq.js",
    "revision": null
  }, {
    "url": "assets/ImagePlaceholder-Cyz6Q9aP.js",
    "revision": null
  }, {
    "url": "assets/ImageCropEditModal-xFtwtSH0.js",
    "revision": null
  }, {
    "url": "assets/HuddleViewerModal-BCmDQaxd.js",
    "revision": null
  }, {
    "url": "assets/GroupInvitePreviewPage-tnikXqav.js",
    "revision": null
  }, {
    "url": "assets/GraphicsStudioEditor-CzsNmpAM.js",
    "revision": null
  }, {
    "url": "assets/FollowingPage-C7dfqD2S.js",
    "revision": null
  }, {
    "url": "assets/EditAccountProfileModal-BustFlFk.js",
    "revision": null
  }, {
    "url": "assets/DocumentUploadField-BeK3anu4.js",
    "revision": null
  }, {
    "url": "assets/CustomerRegisterPage-0kgeFz0F.js",
    "revision": null
  }, {
    "url": "assets/CustomerLoginPage-w2JIH2-O.js",
    "revision": null
  }, {
    "url": "assets/ConfirmDialog-BsRTiJsG.js",
    "revision": null
  }, {
    "url": "assets/ClearableNumberInput-QHYre1M1.js",
    "revision": null
  }, {
    "url": "assets/CameraCompanionPage-6xAGOm44.js",
    "revision": null
  }, {
    "url": "assets/CalendarPage-3DjuixBg.js",
    "revision": null
  }, {
    "url": "assets/BroadcasterStudioPage-iTQwwzYQ.js",
    "revision": null
  }, {
    "url": "assets/BroadcasterDashboardPage-BJSuSmIV.js",
    "revision": null
  }, {
    "url": "assets/BroadcastPreviewContext-DSUWFE82.js",
    "revision": null
  }, {
    "url": "assets/BroadcastOverlayConfigPage-DjQbXj_n.js",
    "revision": null
  }, {
    "url": "assets/AdminVerificationAuditLogsPage-Dha8oEKk.js",
    "revision": null
  }, {
    "url": "assets/AdminVenuesPage-CadsFztY.js",
    "revision": null
  }, {
    "url": "assets/AdminUsersPage-BR0bqIOh.js",
    "revision": null
  }, {
    "url": "assets/AdminTournamentsPage--ICwRiU4.js",
    "revision": null
  }, {
    "url": "assets/AdminTeamsPage-DSE581uw.js",
    "revision": null
  }, {
    "url": "assets/AdminSponsorsPage-DtrShXRS.js",
    "revision": null
  }, {
    "url": "assets/AdminSettingsPage-ClvUpX8Q.js",
    "revision": null
  }, {
    "url": "assets/AdminScoreboardPage-mIonmz70.js",
    "revision": null
  }, {
    "url": "assets/AdminReportsPage-nxTQ_5-i.js",
    "revision": null
  }, {
    "url": "assets/AdminRegistrationsPage-g6vKHWjH.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayersPage-BMjpm5F4.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayerVerificationDetailPage-B1okAanb.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayerRegistrationsPage-DBP_hHZV.js",
    "revision": null
  }, {
    "url": "assets/AdminPermissionsPage-Bft_Jfom.js",
    "revision": null
  }, {
    "url": "assets/AdminPaymentsPage-CoczSl4S.js",
    "revision": null
  }, {
    "url": "assets/AdminOrganizerMonetizationPage-iAu4BHqB.js",
    "revision": null
  }, {
    "url": "assets/AdminObsBroadcastStudioPage-eyydXrwc.js",
    "revision": null
  }, {
    "url": "assets/AdminNotificationsPage-BPI7GpqI.js",
    "revision": null
  }, {
    "url": "assets/AdminModerationPage-DyIdBi7z.js",
    "revision": null
  }, {
    "url": "assets/AdminMatchHealthPage-qydtYWwP.js",
    "revision": null
  }, {
    "url": "assets/AdminLoginPage-j8jkwtak.js",
    "revision": null
  }, {
    "url": "assets/AdminLiveStreamsPage-Y8bHZ4hl.js",
    "revision": null
  }, {
    "url": "assets/AdminHighlightsPage-CrChFKlN.js",
    "revision": null
  }, {
    "url": "assets/AdminFixturesPage-DzT4VBqS.js",
    "revision": null
  }, {
    "url": "assets/AdminDashboardPage-BVk259Dy.js",
    "revision": null
  }, {
    "url": "assets/AdminBroadcastersPage-BKGU51F-.js",
    "revision": null
  }, {
    "url": "assets/AdminAuditLogsPage-DQ2nkWAt.js",
    "revision": null
  }, {
    "url": "assets/AdminAnalyticsPage-CDGPh62E.js",
    "revision": null
  }, {
    "url": "assets/AdminAchievementVerificationPage-ChSaWOwI.js",
    "revision": null
  }, {
    "url": "assets/AdminAcademyVerificationDetailPage-Cx0nvFE3.js",
    "revision": null
  }, {
    "url": "assets/AdminAcademyManagementPage-FNo5ZKD1.js",
    "revision": null
  }, {
    "url": "assets/AcademyRegistrationPage-ul__OAQD.js",
    "revision": null
  }, {
    "url": "assets/AcademyDirectoryPage-DOFwDVr8.js",
    "revision": null
  }, {
    "url": "assets/AcademyDetailPage-Dptcbv6k.js",
    "revision": null
  }, {
    "url": "assets/aistudio/image_e355ecaf.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_e0e9bf0c.png",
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
