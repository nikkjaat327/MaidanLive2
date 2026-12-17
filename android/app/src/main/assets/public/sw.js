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
    "revision": "55874a08a7544c3057ebdf7b95675708"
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
    "url": "assets/youtube-DHhMsxfY.js",
    "revision": null
  }, {
    "url": "assets/web-Z2N7YB_-.js",
    "revision": null
  }, {
    "url": "assets/web-EcpMhGjr.js",
    "revision": null
  }, {
    "url": "assets/web-D9sG80Az.js",
    "revision": null
  }, {
    "url": "assets/web-Bfb6HU2C.js",
    "revision": null
  }, {
    "url": "assets/web-8J1Ig8Pc.js",
    "revision": null
  }, {
    "url": "assets/volleyballScoring-B7kDfhNt.js",
    "revision": null
  }, {
    "url": "assets/video-placeholder-CT4RaEJC.png",
    "revision": null
  }, {
    "url": "assets/useUserQueries-DYnoM0sw.js",
    "revision": null
  }, {
    "url": "assets/useQuery-BHe0UxAs.js",
    "revision": null
  }, {
    "url": "assets/usePlayerChangeFlash-Df8ice3A.js",
    "revision": null
  }, {
    "url": "assets/useObsStudio-C2-Nfqj_.js",
    "revision": null
  }, {
    "url": "assets/useObsOverlay-DtM-tFHq.js",
    "revision": null
  }, {
    "url": "assets/useFormDraft-9Oi-ixot.js",
    "revision": null
  }, {
    "url": "assets/useEnvAssets-C3tf3fD3.js",
    "revision": null
  }, {
    "url": "assets/useBroadcastEventQueue-LIUzF8jp.js",
    "revision": null
  }, {
    "url": "assets/useAuth-CUKov-t8.js",
    "revision": null
  }, {
    "url": "assets/useAdminQueries-BkLgjPoB.js",
    "revision": null
  }, {
    "url": "assets/useAdminPendingCounts-DKugINYJ.js",
    "revision": null
  }, {
    "url": "assets/ui-vendor-C90OpCPq.js",
    "revision": null
  }, {
    "url": "assets/tournamentWorkflowService-CkNbTpb4.js",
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
    "url": "assets/socketClient-CrGgPEdF.js",
    "revision": null
  }, {
    "url": "assets/skillsDrills-Bn0Fzhzc.js",
    "revision": null
  }, {
    "url": "assets/rolldown-runtime-Dd404Og2.js",
    "revision": null
  }, {
    "url": "assets/react-vendor-B6yqZZ-l.js",
    "revision": null
  }, {
    "url": "assets/queryKeys-H_jqNF7M.js",
    "revision": null
  }, {
    "url": "assets/query-BkCELCdm.js",
    "revision": null
  }, {
    "url": "assets/player-placeholder-na2uwItX.png",
    "revision": null
  }, {
    "url": "assets/platformOpsService-CsyNTX0Y.js",
    "revision": null
  }, {
    "url": "assets/permissionService-CVz1wKwc.js",
    "revision": null
  }, {
    "url": "assets/obsTransformGeometry-uGnLUEtT.js",
    "revision": null
  }, {
    "url": "assets/obsStudioService-BSqdrj6x.js",
    "revision": null
  }, {
    "url": "assets/obsLayoutGeometry-DjOdJ4qf.js",
    "revision": null
  }, {
    "url": "assets/media-vendor-2RMMhWJr.js",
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
    "url": "assets/maidanNativePlugin-CMgPv4sE.js",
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
    "url": "assets/liveStreamService-CzH3Y_XP.js",
    "revision": null
  }, {
    "url": "assets/liveMvp-ysibz0Eo.js",
    "revision": null
  }, {
    "url": "assets/index-D3coFxMt.js",
    "revision": null
  }, {
    "url": "assets/index-BVqAocGp.css",
    "revision": null
  }, {
    "url": "assets/imageOptimize-CfHB5qyM.js",
    "revision": null
  }, {
    "url": "assets/imageCache-CADjUeIS.js",
    "revision": null
  }, {
    "url": "assets/icons-vendor-CSNqTjn3.js",
    "revision": null
  }, {
    "url": "assets/icon-BFGTSFxx.png",
    "revision": null
  }, {
    "url": "assets/httpClient-B0lQ_8Il.js",
    "revision": null
  }, {
    "url": "assets/haptics-DjGtW0QS.js",
    "revision": null
  }, {
    "url": "assets/fileAndShareService-OpYFleKV.js",
    "revision": null
  }, {
    "url": "assets/entityService-_IRR2Vmk.js",
    "revision": null
  }, {
    "url": "assets/engagementService-CTVTdVvl.js",
    "revision": null
  }, {
    "url": "assets/dist-B4EQz5qx.js",
    "revision": null
  }, {
    "url": "assets/definitions-SkoswUOv.js",
    "revision": null
  }, {
    "url": "assets/dedupe-C76c43-t.js",
    "revision": null
  }, {
    "url": "assets/cricketScoring-NzbrfLuO.js",
    "revision": null
  }, {
    "url": "assets/communityService-BG72Xwtx.js",
    "revision": null
  }, {
    "url": "assets/cameraMediaService-Co0RR3Lc.js",
    "revision": null
  }, {
    "url": "assets/browser-CdDo0AMC.js",
    "revision": null
  }, {
    "url": "assets/broadcastWorkflow-Bmf8abkQ.js",
    "revision": null
  }, {
    "url": "assets/auth-vendor-DACR2ohq.js",
    "revision": null
  }, {
    "url": "assets/adminPendingEvents-C-7jDryX.js",
    "revision": null
  }, {
    "url": "assets/activeMatchSelection-CuE5b6aJ.js",
    "revision": null
  }, {
    "url": "assets/VideoTrimmerModal-CLRr27Fm.js",
    "revision": null
  }, {
    "url": "assets/VerifiedPlayerProfilePage-CL-ry8V7.js",
    "revision": null
  }, {
    "url": "assets/UserProfilePage-CzhiN7Rg.js",
    "revision": null
  }, {
    "url": "assets/UpdatesPage-BA9OmCmm.js",
    "revision": null
  }, {
    "url": "assets/UpdatedFieldsDiffPanel-Fl75kL7i.js",
    "revision": null
  }, {
    "url": "assets/TournamentsPage-CFpDQI6h.js",
    "revision": null
  }, {
    "url": "assets/TournamentGalleryUploadField-CYEoZoq9.js",
    "revision": null
  }, {
    "url": "assets/TournamentDetailPage-PQnXubFf.js",
    "revision": null
  }, {
    "url": "assets/TournamentBracket-3-BNKhiB.js",
    "revision": null
  }, {
    "url": "assets/TeamsPage-DynMElCq.js",
    "revision": null
  }, {
    "url": "assets/TeamInvitePreviewPage-Ddvsdr3Z.js",
    "revision": null
  }, {
    "url": "assets/TeamDetailPage-CGIJm3-J.js",
    "revision": null
  }, {
    "url": "assets/StreamStatusIndicator-qsUtUgZk.js",
    "revision": null
  }, {
    "url": "assets/SharePlayerProfileModal-BocwIlwI.js",
    "revision": null
  }, {
    "url": "assets/ShareContentModal-CY9_vWeu.js",
    "revision": null
  }, {
    "url": "assets/SearchPage-uvGyQOaO.js",
    "revision": null
  }, {
    "url": "assets/ScoreboardStyleSelector-DT5HPMOO.js",
    "revision": null
  }, {
    "url": "assets/ReportContentModal-CdhwRmsH.js",
    "revision": null
  }, {
    "url": "assets/ReplaysPage-BjHV-pKL.js",
    "revision": null
  }, {
    "url": "assets/ReelsPage-CNOlkb08.js",
    "revision": null
  }, {
    "url": "assets/RealtimeDiagnosticsDrawer-DmrguCt7.js",
    "revision": null
  }, {
    "url": "assets/ProfilePage-KhJx40a5.js",
    "revision": null
  }, {
    "url": "assets/PostViewerModal-BhX5b19w.js",
    "revision": null
  }, {
    "url": "assets/PostDetailPage-DON5NRHK.js",
    "revision": null
  }, {
    "url": "assets/PostCard-BjoS47ly.js",
    "revision": null
  }, {
    "url": "assets/PlayersPage-DOxpxscN.js",
    "revision": null
  }, {
    "url": "assets/PlayerRegistrationPage-e8VRF1Qg.js",
    "revision": null
  }, {
    "url": "assets/PlayerPhotoUploadField-DHPzn2K9.js",
    "revision": null
  }, {
    "url": "assets/PlayerDetailPage-CLhw3rgs.js",
    "revision": null
  }, {
    "url": "assets/PaymentProofViewerModal-DcyzX9W-.js",
    "revision": null
  }, {
    "url": "assets/ObsOverlayViewerPage-C8SoZW6I.js",
    "revision": null
  }, {
    "url": "assets/NotificationsPage-ZE81kBjq.js",
    "revision": null
  }, {
    "url": "assets/MyPlayerIdPage-Bpqn7xeq.js",
    "revision": null
  }, {
    "url": "assets/MyAcademyDashboardPage-BWjd3D1p.js",
    "revision": null
  }, {
    "url": "assets/MultiCamSplitBorders-DoJntKU-.js",
    "revision": null
  }, {
    "url": "assets/Modal-CgIg9DhS.js",
    "revision": null
  }, {
    "url": "assets/MessagesPage-CI50t7mg.js",
    "revision": null
  }, {
    "url": "assets/MediaLightboxModal-Dfnz9uGs.js",
    "revision": null
  }, {
    "url": "assets/MatchSetupFormModal-oSzN5oUI.js",
    "revision": null
  }, {
    "url": "assets/MatchHighlightsManager-DP4PRY-b.js",
    "revision": null
  }, {
    "url": "assets/MapPinPicker-vh-t_kPv.css",
    "revision": null
  }, {
    "url": "assets/MapPinPicker-C4yMF5S3.js",
    "revision": null
  }, {
    "url": "assets/LiveStreamsPage-DTuTEHs5.js",
    "revision": null
  }, {
    "url": "assets/LiveScoreboardView-FhvnqyyU.js",
    "revision": null
  }, {
    "url": "assets/LiveMvpBroadcastOverlay-CTEQebGp.js",
    "revision": null
  }, {
    "url": "assets/LiveMatchDetailPage-DpLmE2YD.js",
    "revision": null
  }, {
    "url": "assets/LeaderboardsPage-C9C40rtt.js",
    "revision": null
  }, {
    "url": "assets/LanguageContext-D7hlsqln.js",
    "revision": null
  }, {
    "url": "assets/KabaddiWinnerScreen-BPbTF2DZ.js",
    "revision": null
  }, {
    "url": "assets/KabaddiAnimations-DIuBwP4F.js",
    "revision": null
  }, {
    "url": "assets/InvitePlayerToTeamModal-BBFg4aTr.js",
    "revision": null
  }, {
    "url": "assets/ImageCropEditModal-RUlzxxoL.js",
    "revision": null
  }, {
    "url": "assets/HuddleViewerModal-4652iM4m.js",
    "revision": null
  }, {
    "url": "assets/GroupInvitePreviewPage-DjbjsSQR.js",
    "revision": null
  }, {
    "url": "assets/GraphicsStudioEditor-n9niLDVA.js",
    "revision": null
  }, {
    "url": "assets/GlobalSearchModal-DGk0xUgm.js",
    "revision": null
  }, {
    "url": "assets/FollowingPage-Dz7TWMOq.js",
    "revision": null
  }, {
    "url": "assets/EditAccountProfileModal-DGOOExP_.js",
    "revision": null
  }, {
    "url": "assets/CustomerRegisterPage-DRRwZfio.js",
    "revision": null
  }, {
    "url": "assets/CustomerLoginPage-CA-qzqzZ.js",
    "revision": null
  }, {
    "url": "assets/CreateReelModal-BslB5_vD.js",
    "revision": null
  }, {
    "url": "assets/CreatePostModal-CQYKY5TE.js",
    "revision": null
  }, {
    "url": "assets/CreateHuddleModal-DeBCjmbw.js",
    "revision": null
  }, {
    "url": "assets/ConfirmDialog-BB7DN73a.js",
    "revision": null
  }, {
    "url": "assets/CommentsSheetModal-Bmw40oD7.js",
    "revision": null
  }, {
    "url": "assets/ClearableNumberInput-DhHXVjeu.js",
    "revision": null
  }, {
    "url": "assets/CameraCompanionPage-B3N6az9z.js",
    "revision": null
  }, {
    "url": "assets/CalendarPage-BftvhQJS.js",
    "revision": null
  }, {
    "url": "assets/BroadcasterStudioPage-CHyVTHak.js",
    "revision": null
  }, {
    "url": "assets/BroadcasterDashboardPage-QtDHTFSf.js",
    "revision": null
  }, {
    "url": "assets/BroadcastOverlayConfigPage-CtTsfTu2.js",
    "revision": null
  }, {
    "url": "assets/BookTrialModal-cUcLsXqf.js",
    "revision": null
  }, {
    "url": "assets/AutoScrollPhotoGallery-KqOzbBN9.js",
    "revision": null
  }, {
    "url": "assets/AppPermissionsPanel-BtKmB54u.js",
    "revision": null
  }, {
    "url": "assets/AppImage-D3gZMfwL.js",
    "revision": null
  }, {
    "url": "assets/AdminVerificationAuditLogsPage-BXYw2f_0.js",
    "revision": null
  }, {
    "url": "assets/AdminVenuesPage-CBYYl7GV.js",
    "revision": null
  }, {
    "url": "assets/AdminUsersPage-CnFeWKS2.js",
    "revision": null
  }, {
    "url": "assets/AdminTournamentsPage-BvK6WbWt.js",
    "revision": null
  }, {
    "url": "assets/AdminTeamsPage-Br-4pHq-.js",
    "revision": null
  }, {
    "url": "assets/AdminSponsorsPage-DI18C_zQ.js",
    "revision": null
  }, {
    "url": "assets/AdminSettingsPage-JryK2Oj3.js",
    "revision": null
  }, {
    "url": "assets/AdminScoreboardPage-DlhE5cFv.js",
    "revision": null
  }, {
    "url": "assets/AdminReportsPage-DmYjCPi-.js",
    "revision": null
  }, {
    "url": "assets/AdminRegistrationsPage-Cns7Q-UT.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayersPage-DYGTHB53.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayerVerificationDetailPage-Ck3ow4S-.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayerRegistrationsPage-DNkvABUh.js",
    "revision": null
  }, {
    "url": "assets/AdminPermissionsPage-ekN73sEh.js",
    "revision": null
  }, {
    "url": "assets/AdminPaymentsPage-D8lkMHX6.js",
    "revision": null
  }, {
    "url": "assets/AdminOrganizerMonetizationPage-D1yGHdRK.js",
    "revision": null
  }, {
    "url": "assets/AdminObsBroadcastStudioPage-DrD6coQ3.js",
    "revision": null
  }, {
    "url": "assets/AdminNotificationsPage-BxI5bfre.js",
    "revision": null
  }, {
    "url": "assets/AdminModerationPage-SkPJEvfY.js",
    "revision": null
  }, {
    "url": "assets/AdminMatchHealthPage-DT-gLvgP.js",
    "revision": null
  }, {
    "url": "assets/AdminLoginPage-efIOMiNx.js",
    "revision": null
  }, {
    "url": "assets/AdminLiveStreamsPage-cTs95hcW.js",
    "revision": null
  }, {
    "url": "assets/AdminHighlightsPage-DklcrW_8.js",
    "revision": null
  }, {
    "url": "assets/AdminFixturesPage-DJCnVcE5.js",
    "revision": null
  }, {
    "url": "assets/AdminDashboardPage-DTyMJRYw.js",
    "revision": null
  }, {
    "url": "assets/AdminBroadcastersPage-DRwxXvDs.js",
    "revision": null
  }, {
    "url": "assets/AdminAuditLogsPage-BiBkFlLr.js",
    "revision": null
  }, {
    "url": "assets/AdminAnalyticsPage-DsFk8Boc.js",
    "revision": null
  }, {
    "url": "assets/AdminAchievementVerificationPage-DztdA6u3.js",
    "revision": null
  }, {
    "url": "assets/AdminAcademyVerificationDetailPage-CwdJjAwv.js",
    "revision": null
  }, {
    "url": "assets/AdminAcademyManagementPage-DJKJ2aAt.js",
    "revision": null
  }, {
    "url": "assets/AcademyRegistrationPage-C-jzkYhP.js",
    "revision": null
  }, {
    "url": "assets/AcademyDirectoryPage-WpoMm6wU.js",
    "revision": null
  }, {
    "url": "assets/AcademyDetailPage-2n6T3H4l.js",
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
    "url": "assets/aistudio/image_22de1cda.png",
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
