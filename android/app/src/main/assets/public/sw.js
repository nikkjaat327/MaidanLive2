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
    "revision": "b971ee49687eec2f49835fa012b902b9"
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
    "url": "assets/useUserQueries-Cr3Z38w4.js",
    "revision": null
  }, {
    "url": "assets/useQuery-PIU5SnEh.js",
    "revision": null
  }, {
    "url": "assets/usePlayerChangeFlash-DQWFNDx7.js",
    "revision": null
  }, {
    "url": "assets/useObsStudio-B737MsOj.js",
    "revision": null
  }, {
    "url": "assets/useObsOverlay-DGQO8b9S.js",
    "revision": null
  }, {
    "url": "assets/useFormDraft-D3NLvYjB.js",
    "revision": null
  }, {
    "url": "assets/useEnvAssets-CUOAiVL3.js",
    "revision": null
  }, {
    "url": "assets/useBroadcastEventQueue-DieAOjfW.js",
    "revision": null
  }, {
    "url": "assets/useAuth-DyT4lO67.js",
    "revision": null
  }, {
    "url": "assets/useAdminQueries-iYLzd32l.js",
    "revision": null
  }, {
    "url": "assets/useAdminPendingCounts-CNron_Dc.js",
    "revision": null
  }, {
    "url": "assets/ui-vendor-DJLQ0K4V.js",
    "revision": null
  }, {
    "url": "assets/tournamentWorkflowService-CNuaFPpC.js",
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
    "url": "assets/socketClient-DvhvPzYU.js",
    "revision": null
  }, {
    "url": "assets/skillsDrills-Bn0Fzhzc.js",
    "revision": null
  }, {
    "url": "assets/rolldown-runtime-Dd404Og2.js",
    "revision": null
  }, {
    "url": "assets/react-vendor-CTZBwzTw.js",
    "revision": null
  }, {
    "url": "assets/queryKeys-BgIlUsgz.js",
    "revision": null
  }, {
    "url": "assets/query-fwfCAHu8.js",
    "revision": null
  }, {
    "url": "assets/playerIdGate-UPUQCLsl.js",
    "revision": null
  }, {
    "url": "assets/player-placeholder-na2uwItX.png",
    "revision": null
  }, {
    "url": "assets/platformOpsService-BVSUMcVA.js",
    "revision": null
  }, {
    "url": "assets/permissionService-CQUaVsu0.js",
    "revision": null
  }, {
    "url": "assets/obsTransformGeometry-cAUDX91I.js",
    "revision": null
  }, {
    "url": "assets/obsStudioService-B9zdkQZj.js",
    "revision": null
  }, {
    "url": "assets/obsLayoutGeometry-D1Os-JCf.js",
    "revision": null
  }, {
    "url": "assets/media-vendor-6DiEq6g5.js",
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
    "url": "assets/liveStreamService-BoKy_fdI.js",
    "revision": null
  }, {
    "url": "assets/liveMvp-DXC6h4KA.js",
    "revision": null
  }, {
    "url": "assets/index-MJ691Jpm.css",
    "revision": null
  }, {
    "url": "assets/index-CuavGi_D.js",
    "revision": null
  }, {
    "url": "assets/imageCache-emqKzucD.js",
    "revision": null
  }, {
    "url": "assets/icons-vendor-BDpShe4X.js",
    "revision": null
  }, {
    "url": "assets/icon-BFGTSFxx.png",
    "revision": null
  }, {
    "url": "assets/httpClient-vl0X8jRL.js",
    "revision": null
  }, {
    "url": "assets/haptics-DjGtW0QS.js",
    "revision": null
  }, {
    "url": "assets/fileAndShareService-zf_q72M9.js",
    "revision": null
  }, {
    "url": "assets/entityService-BfwK7bGG.js",
    "revision": null
  }, {
    "url": "assets/engagementService-fP6V_xaq.js",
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
    "url": "assets/communityService-DFnNRc_Y.js",
    "revision": null
  }, {
    "url": "assets/cameraMediaService-CijJbu84.js",
    "revision": null
  }, {
    "url": "assets/browser-DLEQS76t.js",
    "revision": null
  }, {
    "url": "assets/broadcastWorkflow-Bmf8abkQ.js",
    "revision": null
  }, {
    "url": "assets/auth-vendor-Bf-7vG7v.js",
    "revision": null
  }, {
    "url": "assets/appOrigin-CWfD7xcg.js",
    "revision": null
  }, {
    "url": "assets/adminPendingEvents-C-7jDryX.js",
    "revision": null
  }, {
    "url": "assets/activeMatchSelection-CuE5b6aJ.js",
    "revision": null
  }, {
    "url": "assets/VideoTrimmerModal-C_iOW4hv.js",
    "revision": null
  }, {
    "url": "assets/VerifiedPlayerProfilePage-DwD_mh4v.js",
    "revision": null
  }, {
    "url": "assets/UserProfilePage-uFIfB6dH.js",
    "revision": null
  }, {
    "url": "assets/UpdatesPage-DvZ-pvK_.js",
    "revision": null
  }, {
    "url": "assets/UpdatedFieldsDiffPanel-ByJJiINs.js",
    "revision": null
  }, {
    "url": "assets/TournamentsPage-CXpyykc3.js",
    "revision": null
  }, {
    "url": "assets/TournamentGalleryUploadField-C26mPwDS.js",
    "revision": null
  }, {
    "url": "assets/TournamentDetailPage-B1zdEj0T.js",
    "revision": null
  }, {
    "url": "assets/TournamentBracket-DzcQD0N-.js",
    "revision": null
  }, {
    "url": "assets/TeamsPage-MbKbachI.js",
    "revision": null
  }, {
    "url": "assets/TeamInvitePreviewPage-BJ4C0l6-.js",
    "revision": null
  }, {
    "url": "assets/TeamDetailPage-Ch08L-wa.js",
    "revision": null
  }, {
    "url": "assets/StreamStatusIndicator-CMvSEfA5.js",
    "revision": null
  }, {
    "url": "assets/SharePlayerProfileModal-C_2NLIMr.js",
    "revision": null
  }, {
    "url": "assets/ShareContentModal-JKj2OLrR.js",
    "revision": null
  }, {
    "url": "assets/SearchPage-BTKhH-2e.js",
    "revision": null
  }, {
    "url": "assets/ScoreboardStyleSelector-BxLyNfoc.js",
    "revision": null
  }, {
    "url": "assets/ReportContentModal-DhTSe7wo.js",
    "revision": null
  }, {
    "url": "assets/ReplaysPage-CatlE2ye.js",
    "revision": null
  }, {
    "url": "assets/ReelsPage-DgLs684W.js",
    "revision": null
  }, {
    "url": "assets/RealtimeDiagnosticsDrawer-DEpn5HSI.js",
    "revision": null
  }, {
    "url": "assets/ProfilePage-DBUwrW74.js",
    "revision": null
  }, {
    "url": "assets/PostViewerModal-D-ZqMYon.js",
    "revision": null
  }, {
    "url": "assets/PostDetailPage-CrpVoeLc.js",
    "revision": null
  }, {
    "url": "assets/PostCard-Cs2Omdmy.js",
    "revision": null
  }, {
    "url": "assets/PlayersPage-BASA1vHp.js",
    "revision": null
  }, {
    "url": "assets/PlayerRegistrationPage-noXWfKom.js",
    "revision": null
  }, {
    "url": "assets/PlayerPhotoUploadField-nuNUzy3z.js",
    "revision": null
  }, {
    "url": "assets/PlayerDetailPage-DHYKiZ4y.js",
    "revision": null
  }, {
    "url": "assets/PaymentProofViewerModal-DLPkbes7.js",
    "revision": null
  }, {
    "url": "assets/ObsOverlayViewerPage-C8KBzeu7.js",
    "revision": null
  }, {
    "url": "assets/NotificationsPage-B9aS7AtI.js",
    "revision": null
  }, {
    "url": "assets/MyPlayerIdPage-BL2sMZ4w.js",
    "revision": null
  }, {
    "url": "assets/MyAcademyDashboardPage-E7hdEH1Y.js",
    "revision": null
  }, {
    "url": "assets/MultiCamSplitBorders-Pt9dMU8s.js",
    "revision": null
  }, {
    "url": "assets/Modal-CboxVrr_.js",
    "revision": null
  }, {
    "url": "assets/MessagesPage-d7Vvht1J.js",
    "revision": null
  }, {
    "url": "assets/MediaLightboxModal-pU1RtlHK.js",
    "revision": null
  }, {
    "url": "assets/MatchSetupFormModal-87omjsyP.js",
    "revision": null
  }, {
    "url": "assets/MatchHighlightsManager-Dz5oP3uD.js",
    "revision": null
  }, {
    "url": "assets/MapPinPicker-vh-t_kPv.css",
    "revision": null
  }, {
    "url": "assets/MapPinPicker-B8eTehRn.js",
    "revision": null
  }, {
    "url": "assets/LiveStreamsPage-B79brvTH.js",
    "revision": null
  }, {
    "url": "assets/LiveScoreboardView-D7kNuJmp.js",
    "revision": null
  }, {
    "url": "assets/LiveMvpBroadcastOverlay-DaSqYxhw.js",
    "revision": null
  }, {
    "url": "assets/LiveMatchDetailPage-CI6G8mBZ.js",
    "revision": null
  }, {
    "url": "assets/LeaderboardsPage-CnHlX6R4.js",
    "revision": null
  }, {
    "url": "assets/LanguageContext-H3YEn6dc.js",
    "revision": null
  }, {
    "url": "assets/KabaddiWinnerScreen-BdTuL9rA.js",
    "revision": null
  }, {
    "url": "assets/KabaddiAnimations-BgduL_E2.js",
    "revision": null
  }, {
    "url": "assets/InvitePlayerToTeamModal-CVBUn4iT.js",
    "revision": null
  }, {
    "url": "assets/ImageCropEditModal-Bs7yth_F.js",
    "revision": null
  }, {
    "url": "assets/HuddleViewerModal-DahYpaYx.js",
    "revision": null
  }, {
    "url": "assets/GroupInvitePreviewPage-B9FrrAKW.js",
    "revision": null
  }, {
    "url": "assets/GraphicsStudioEditor-51CrDPhq.js",
    "revision": null
  }, {
    "url": "assets/GlobalSearchModal-Bv4S5e-V.js",
    "revision": null
  }, {
    "url": "assets/FollowingPage-BTshNHAd.js",
    "revision": null
  }, {
    "url": "assets/EditAccountProfileModal-C5mCTgfv.js",
    "revision": null
  }, {
    "url": "assets/CustomerRegisterPage-DYkCZONm.js",
    "revision": null
  }, {
    "url": "assets/CustomerLoginPage-Dq7i0KbJ.js",
    "revision": null
  }, {
    "url": "assets/CreateReelModal-DU6iTOim.js",
    "revision": null
  }, {
    "url": "assets/CreatePostModal-DwP0x4Ao.js",
    "revision": null
  }, {
    "url": "assets/CreateHuddleModal-Ci_-6f7C.js",
    "revision": null
  }, {
    "url": "assets/ConfirmDialog-CIA9RY6Q.js",
    "revision": null
  }, {
    "url": "assets/ClearableNumberInput-CglqhGkx.js",
    "revision": null
  }, {
    "url": "assets/CameraCompanionPage-D9vAxnq2.js",
    "revision": null
  }, {
    "url": "assets/CalendarPage-CY0TGlZf.js",
    "revision": null
  }, {
    "url": "assets/BroadcasterStudioPage-BwDEnhcV.js",
    "revision": null
  }, {
    "url": "assets/BroadcasterDashboardPage-DeaS2Byd.js",
    "revision": null
  }, {
    "url": "assets/BroadcastOverlayConfigPage-BHizY1Mb.js",
    "revision": null
  }, {
    "url": "assets/BookTrialModal-0hwA3Pox.js",
    "revision": null
  }, {
    "url": "assets/AutoScrollPhotoGallery-B7XB88C1.js",
    "revision": null
  }, {
    "url": "assets/AppPermissionsPanel-CzcCN2T4.js",
    "revision": null
  }, {
    "url": "assets/AppImage-BOlJf0Pa.js",
    "revision": null
  }, {
    "url": "assets/AdminVerificationAuditLogsPage-DnB9CuNF.js",
    "revision": null
  }, {
    "url": "assets/AdminVenuesPage-DyAAk-DJ.js",
    "revision": null
  }, {
    "url": "assets/AdminUsersPage-DdyKszvO.js",
    "revision": null
  }, {
    "url": "assets/AdminTournamentsPage-DV_whYta.js",
    "revision": null
  }, {
    "url": "assets/AdminTeamsPage-BT_HMvv4.js",
    "revision": null
  }, {
    "url": "assets/AdminSponsorsPage-DZDdo6Ek.js",
    "revision": null
  }, {
    "url": "assets/AdminSettingsPage-BkJdbvhw.js",
    "revision": null
  }, {
    "url": "assets/AdminScoreboardPage-B96Y4K94.js",
    "revision": null
  }, {
    "url": "assets/AdminReportsPage-CejIRI0o.js",
    "revision": null
  }, {
    "url": "assets/AdminRegistrationsPage-QeqEERrG.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayersPage-BZD-EU5X.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayerVerificationDetailPage-C-2zarQZ.js",
    "revision": null
  }, {
    "url": "assets/AdminPlayerRegistrationsPage-BgQzYgTV.js",
    "revision": null
  }, {
    "url": "assets/AdminPermissionsPage-m7KPrIpQ.js",
    "revision": null
  }, {
    "url": "assets/AdminPaymentsPage-DUH8zIZe.js",
    "revision": null
  }, {
    "url": "assets/AdminOrganizerMonetizationPage-Bws7bwdZ.js",
    "revision": null
  }, {
    "url": "assets/AdminObsBroadcastStudioPage-CIgm6Pf3.js",
    "revision": null
  }, {
    "url": "assets/AdminNotificationsPage-Nih-6lfS.js",
    "revision": null
  }, {
    "url": "assets/AdminModerationPage-yasn7rny.js",
    "revision": null
  }, {
    "url": "assets/AdminMatchHealthPage-gkBd-LRJ.js",
    "revision": null
  }, {
    "url": "assets/AdminLoginPage-qT8zKlnK.js",
    "revision": null
  }, {
    "url": "assets/AdminLiveStreamsPage-rstKCvMm.js",
    "revision": null
  }, {
    "url": "assets/AdminHighlightsPage-BPQYsGR0.js",
    "revision": null
  }, {
    "url": "assets/AdminFixturesPage-us9tG8z1.js",
    "revision": null
  }, {
    "url": "assets/AdminDashboardPage-DfFxzvu9.js",
    "revision": null
  }, {
    "url": "assets/AdminBroadcastersPage-B2lDpPkD.js",
    "revision": null
  }, {
    "url": "assets/AdminAuditLogsPage-BsrzF_fF.js",
    "revision": null
  }, {
    "url": "assets/AdminAnalyticsPage-DVKsjAGe.js",
    "revision": null
  }, {
    "url": "assets/AdminAchievementVerificationPage-CqxJCoZU.js",
    "revision": null
  }, {
    "url": "assets/AdminAcademyVerificationDetailPage-DcBBug-T.js",
    "revision": null
  }, {
    "url": "assets/AdminAcademyManagementPage-LpGNcQPb.js",
    "revision": null
  }, {
    "url": "assets/AcademyRegistrationPage-Btbf-wFi.js",
    "revision": null
  }, {
    "url": "assets/AcademyDirectoryPage-CvTJzIPl.js",
    "revision": null
  }, {
    "url": "assets/AcademyDetailPage-BPIrXGN0.js",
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
    "url": "assets/aistudio/file_000000003b4c8211b5bd8e213a87efda_c3dcb42c.png",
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
