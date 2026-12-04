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
    "revision": "a9fd36c25616630c091fc7eb739c37d5"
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
    "url": "assets/web-DXSVAc1J.js",
    "revision": null
  }, {
    "url": "assets/volleyballScoring-C1TslMfE.js",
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
    "url": "assets/useObsOverlay-CxMFzSI0.js",
    "revision": null
  }, {
    "url": "assets/useEnvAssets-DVDya7jg.js",
    "revision": null
  }, {
    "url": "assets/useBroadcastEventQueue-B4KEep2W.js",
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
    "url": "assets/socketClient-B9nJqeDJ.js",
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
    "url": "assets/obsTransformGeometry-cAUDX91I.js",
    "revision": null
  }, {
    "url": "assets/obsStudioService-BZDSGXmc.js",
    "revision": null
  }, {
    "url": "assets/obsLayoutGeometry-Ci4my72x.js",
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
    "url": "assets/index-DBkJ2Vgt.js",
    "revision": null
  }, {
    "url": "assets/index-COPB9Em0.css",
    "revision": null
  }, {
    "url": "assets/icons-vendor-BFmahG9D.js",
    "revision": null
  }, {
    "url": "assets/icon-BFGTSFxx.png",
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
    "url": "assets/auth-vendor-BD6ngFO8.js",
    "revision": null
  }, {
    "url": "assets/appOrigin-DxqWwSAr.js",
    "revision": null
  }, {
    "url": "assets/activeMatchSelection-CuE5b6aJ.js",
    "revision": null
  }, {
    "url": "assets/VerifiedPlayerProfilePage-DIDE3dOO.js",
    "revision": null
  }, {
    "url": "assets/UserProfilePage-BikyNHTU.js",
    "revision": null
  }, {
    "url": "assets/UpdatesPage-DrDxws2H.js",
    "revision": null
  }, {
    "url": "assets/UpdatedFieldsDiffPanel-CCpR2HQ3.js",
    "revision": null
  }, {
    "url": "assets/TournamentsPage-vTVo9yFi.js",
    "revision": null
  }, {
    "url": "assets/TournamentDetailPage-cjEIPfi5.js",
    "revision": null
  }, {
    "url": "assets/TournamentBracket-C95W-N-U.js",
    "revision": null
  }, {
    "url": "assets/TeamsPage-qHXeCZpY.js",
    "revision": null
  }, {
    "url": "assets/TeamInvitePreviewPage-BLBiuQvN.js",
    "revision": null
  }, {
    "url": "assets/TeamDetailPage-CT81BO4m.js",
    "revision": null
  }, {
    "url": "assets/StreamStatusIndicator-CVMLcALN.js",
    "revision": null
  }, {
    "url": "assets/SharePlayerProfileModal-C7WzRyNX.js",
    "revision": null
  }, {
    "url": "assets/SearchPage-V5vP-0gf.js",
    "revision": null
  }, {
    "url": "assets/ScoreboardStyleSelector-WdMNz1y3.js",
    "revision": null
  }, {
    "url": "assets/ReportContentModal-COQpSFBp.js",
    "revision": null
  }, {
    "url": "assets/ReplaysPage-BcUO93MD.js",
    "revision": null
  }, {
    "url": "assets/RealtimeDiagnosticsDrawer-KLWWDo0M.js",
    "revision": null
  }, {
    "url": "assets/ProfilePage-cafKQKiN.js",
    "revision": null
  }, {
    "url": "assets/PostViewerModal-DraWQT_5.js",
    "revision": null
  }, {
    "url": "assets/PostDetailPage-DUMw3_Dp.js",
    "revision": null
  }, {
    "url": "assets/PlayersPage-DZIacPE0.js",
    "revision": null
  }, {
    "url": "assets/PlayerRegistrationPage-Dw9QLj-z.js",
    "revision": null
  }, {
    "url": "assets/PlayerPhotoUploadField-B4fiOuuJ.js",
    "revision": null
  }, {
    "url": "assets/PlayerDetailPage-BuCQwrrQ.js",
    "revision": null
  }, {
    "url": "assets/PaymentProofViewerModal-oJ_9hKal.js",
    "revision": null
  }, {
    "url": "assets/ObsOverlayViewerPage-Dh6xhtVn.js",
    "revision": null
  }, {
    "url": "assets/NotificationsPage-BepJMl5j.js",
    "revision": null
  }, {
    "url": "assets/MyPlayerIdPage-Dx4U4ZK5.js",
    "revision": null
  }, {
    "url": "assets/MyAcademyDashboardPage-rE1Mb0Ra.js",
    "revision": null
  }, {
    "url": "assets/MultiCamSplitBorders-DR3BonAg.js",
    "revision": null
  }, {
    "url": "assets/Modal-CPluTnSV.js",
    "revision": null
  }, {
    "url": "assets/MessagesPage-1R1oK0gm.js",
    "revision": null
  }, {
    "url": "assets/MatchSetupFormModal-Dj8JUZHa.js",
    "revision": null
  }, {
    "url": "assets/MatchHighlightsManager-b3PE-awO.js",
    "revision": null
  }, {
    "url": "assets/LiveStreamsPage-CvOd1mPC.js",
    "revision": null
  }, {
    "url": "assets/LiveScoreboardView-Gvs-NU6z.js",
    "revision": null
  }, {
    "url": "assets/LiveMvpBroadcastOverlay-o2Mxk-2Y.js",
    "revision": null
  }, {
    "url": "assets/LiveMatchDetailPage-BTZCmVos.js",
    "revision": null
  }, {
    "url": "assets/LeaderboardsPage-D3nozzjO.js",
    "revision": null
  }, {
    "url": "assets/KabaddiWinnerScreen-5sLLIOHI.js",
    "revision": null
  }, {
    "url": "assets/KabaddiAnimations-mJ4eSlYq.js",
    "revision": null
  }, {
    "url": "assets/HuddleViewerModal-DRImCpm6.js",
    "revision": null
  }, {
    "url": "assets/GroupInvitePreviewPage-tnikXqav.js",
    "revision": null
  }, {
    "url": "assets/GraphicsStudioEditor-CcZe3NKy.js",
    "revision": null
  }, {
    "url": "assets/FollowingPage-D_-8pVjG.js",
    "revision": null
  }, {
    "url": "assets/EditAccountProfileModal-DxyGQaoX.js",
    "revision": null
  }, {
    "url": "assets/DocumentUploadField-BeK3anu4.js",
    "revision": null
  }, {
    "url": "assets/CustomerRegisterPage-Bs8a-Jvn.js",
    "revision": null
  }, {
    "url": "assets/CustomerLoginPage-DD244-uQ.js",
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
    "url": "assets/CalendarPage-CEFuU-Qd.js",
    "revision": null
  }, {
    "url": "assets/BroadcasterStudioPage-B_y-PnGY.js",
    "revision": null
  }, {
    "url": "assets/BroadcasterDashboardPage-Bn0PdnxH.js",
    "revision": null
  }, {
    "url": "assets/BroadcastOverlayConfigPage-UkxFt4tk.js",
    "revision": null
  }, {
    "url": "assets/AdminVerificationAuditLogsPage-DbHhGXzn.js",
    "revision": null
  }, {
    "url": "assets/AdminVenuesPage-L6uWKbNZ.js",
    "revision": null
  }, {
    "url": "assets/AdminUsersPage-CJdrx53C.js",
    "revision": null
  }, {
    "url": "assets/AdminTournamentsPage-BKXKDcD8.js",
    "revision": null
  }, {
    "url": "assets/AdminTeamsPage-B9kAt0TC.js",
    "revision": null
  }, {
    "url": "assets/AdminSponsorsPage-CWvLfKju.js",
    "revision": null
  }, {
    "url": "assets/AdminSettingsPage-w9Jeb9bw.js",
    "revision": null
  }, {
    "url": "assets/AdminScoreboardPage-CU5fhT1p.js",
    "revision": null
  }, {
    "url": "assets/AdminReportsPage-CsWog4CE.js",
    "revision": null
  }, {
    "url": "assets/AdminRegistrationsPage-CFYtQEoj.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayersPage-agkYL-oA.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayerVerificationDetailPage-DXxsXGEe.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayerRegistrationsPage-Bnd0ZAcm.js",
    "revision": null
  }, {
    "url": "assets/AdminPermissionsPage-D8tR9B-X.js",
    "revision": null
  }, {
    "url": "assets/AdminPaymentsPage-CjqzMV-2.js",
    "revision": null
  }, {
    "url": "assets/AdminOrganizerMonetizationPage-QBIe3kbp.js",
    "revision": null
  }, {
    "url": "assets/AdminObsBroadcastStudioPage-DxslAFim.js",
    "revision": null
  }, {
    "url": "assets/AdminNotificationsPage-pRkK2oDM.js",
    "revision": null
  }, {
    "url": "assets/AdminModerationPage-Nkbnw2yd.js",
    "revision": null
  }, {
    "url": "assets/AdminMatchHealthPage-j6B5z_Fq.js",
    "revision": null
  }, {
    "url": "assets/AdminLoginPage-pw-zSjzg.js",
    "revision": null
  }, {
    "url": "assets/AdminLiveStreamsPage-CLF5lWUJ.js",
    "revision": null
  }, {
    "url": "assets/AdminHighlightsPage-BCvSZWK8.js",
    "revision": null
  }, {
    "url": "assets/AdminFixturesPage-Kmu6ia4R.js",
    "revision": null
  }, {
    "url": "assets/AdminDashboardPage-BDZibdIK.js",
    "revision": null
  }, {
    "url": "assets/AdminBroadcastersPage-BOMxQujS.js",
    "revision": null
  }, {
    "url": "assets/AdminAuditLogsPage-fW00IhrA.js",
    "revision": null
  }, {
    "url": "assets/AdminAnalyticsPage-Xv-_tRWd.js",
    "revision": null
  }, {
    "url": "assets/AdminAchievementVerificationPage-CL3OzcV5.js",
    "revision": null
  }, {
    "url": "assets/AdminAcademyVerificationDetailPage-CyOsA0tW.js",
    "revision": null
  }, {
    "url": "assets/AdminAcademyManagementPage-BWr0RJNq.js",
    "revision": null
  }, {
    "url": "assets/AcademyRegistrationPage-BfsAk3rD.js",
    "revision": null
  }, {
    "url": "assets/AcademyDirectoryPage-BL_Kq02Q.js",
    "revision": null
  }, {
    "url": "assets/AcademyDetailPage-ClXMJbQw.js",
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
