/**
 * Centralized mock/demo video URLs — served from Firebase Storage in prod.
 *
 * All paths below were uploaded once via scripts/upload-mock-videos.js.
 * Local files in public/ are kept as source material; they are excluded
 * from the production build (see vite.config.js excludedPublicPatterns).
 *
 * Firebase Storage bucket: vuvio-bf328.firebasestorage.app
 */

// GCS public URL — bypasses Firebase Security Rules, uses object-level publicRead ACL set at upload
const STORAGE_BASE = 'https://storage.googleapis.com/vuvio-bf328.firebasestorage.app/';
const LOCAL_VIDEO_ASSETS = [
  'biking.mp4',
  'chef-paris.mp4',
  '11963745-uhd_2160_3840_60fps.mp4',
  '12339859_2160_3840_60fps.mp4',
  '15794531_1440_2560_24fps.mp4',
  '8678453-hd_1080_1920_30fps.mp4',
];
const LOCAL_IMAGE_ASSETS = [
  'biking-cover.jpg',
  '11963745-uhd_2160_3840_60fps-cover.jpg',
  '12130364_2160_3840_30fps-cover.jpg',
  '12339859_2160_3840_60fps-cover.jpg',
  '15794531_1440_2560_24fps-cover.jpg',
  '16232606_2160_3840_30fps-cover.jpg',
  '16317498_2160_3840_30fps-cover.jpg',
  '20667540-uhd_2160_3840_60fps-cover.jpg',
  '8678453-hd_1080_1920_30fps-cover.jpg',
];

function fb(path) {
  if (import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true') {
    const assets = /\.(mp4|mov|webm)$/i.test(path) ? LOCAL_VIDEO_ASSETS : LOCAL_IMAGE_ASSETS;
    let hash = 0;
    for (const char of path) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return `/assets/videos/${assets[hash % assets.length]}`;
  }
  return `${STORAGE_BASE}${path}`;
}

// ── live-mockup loops (16 short clips used on the globe / explore feed) ──────
export const MOCK_VIDEO_URLS = {
  liveLoop1:  fb('mock-videos/live-mockups/mockup_1.mp4'),
  liveLoop2:  fb('mock-videos/live-mockups/mockup_2.mp4'),
  liveLoop3:  fb('mock-videos/live-mockups/mockup_3.mp4'),
  liveLoop4:  fb('mock-videos/live-mockups/mockup_4.mp4'),
  liveLoop5:  fb('mock-videos/live-mockups/mockup_5.mp4'),
  liveLoop6:  fb('mock-videos/live-mockups/mockup_6.mp4'),
  liveLoop7:  fb('mock-videos/live-mockups/mockup_7.mp4'),
  liveLoop8:  fb('mock-videos/live-mockups/mockup_8.mp4'),
  liveLoop9:  fb('mock-videos/live-mockups/mockup_9.mp4'),
  liveLoop10: fb('mock-videos/live-mockups/mockup_10.mp4'),
  liveLoop11: fb('mock-videos/live-mockups/mockup_11.mp4'),
  liveLoop12: fb('mock-videos/live-mockups/mockup_12.mp4'),
  liveLoop13: fb('mock-videos/live-mockups/mockup_13.mp4'),
  liveLoop14: fb('mock-videos/live-mockups/mockup_14.mp4'),
  liveLoop15: fb('mock-videos/live-mockups/mockup_15.mp4'),
  liveLoop16: fb('mock-videos/live-mockups/mockup_16.mp4'),
  safaBrianRoad: fb('mock-videos/live-mockups/SAFA_Brian__The_Best_Road_to_Ride_Near_L.A.__ho_lrPU7dPU.mp4'),
  fallowHeadChef: fb('mock-videos/live-mockups/Fallow__POV_-_Head_Chef_at_a_Top_London_Restaurant__Ipe9xJCfuTM__clip.mp4'),
  goproClimbingWall: fb('mock-videos/live-mockups/GoPro__GoPro_Awards_Worlds_Highest_Rock_Climbing_Wall__Ssjp6Wiu3TA.mp4'),
  goproFirefighters: fb('mock-videos/live-mockups/gopro-firefighters.mp4'),
  haileyEquestrian:  fb('mock-videos/live-mockups/hailey-equestrian.mp4'),
  mrtBurgerbar:      fb('mock-videos/live-mockups/mrt-burgerbar.mp4'),
  boxThaiTraining:   fb('mock-videos/live-mockups/boxthaitraining.mp4'),
  f16Cockpit:        fb('mock-videos/live-mockups/f16-cockpit.mp4'),
  fallowHeadChefFull: fb('mock-videos/live-mockups/fallow-head-chef-full.mp4'),
  wingsuitTaschhorn:  fb('mock-videos/live-mockups/wingsuit-taschhorn-full.mp4'),
  wingsuitNew:        fb('mock-videos/live-mockups/wingsuit.mp4'),
  chefCooking:        fb('mock-videos/live-mockups/chef-cooking.mp4'),
  busyFridayChef:     fb('mock-videos/live-mockups/busy-friday-chef.mp4'),
  cetaitChaudWeekend: fb('mock-videos/live-mockups/cetait-chaud-weekend.mp4'),
  gogginsmentality:   fb('mock-videos/live-mockups/goggins-mentality.mp4'),
  povStreetFood:      fb('mock-videos/live-mockups/pov-streetfood.mp4'),
  povKitchen:         fb('mock-videos/live-mockups/pov-kitchen.mp4'),
  povWatercolor:      fb('mock-videos/live-mockups/pov-watercolor.mp4'),

  // ── full-length demo streams ────────────────────────────────────────────────
  biking:      fb('mock-videos/videos/biking.mp4'),
  chefParis:   fb('mock-videos/videos/chef-paris.mp4'),
  pexels1:     fb('mock-videos/videos/11963745-uhd_2160_3840_60fps.mp4'),
  pexels2:     fb('mock-videos/videos/12130364_2160_3840_30fps.mp4'),
  pexels3:     fb('mock-videos/videos/12339859_2160_3840_60fps.mp4'),
  pexels4:     fb('mock-videos/videos/15794531_1440_2560_24fps.mp4'),
  pexels5:     fb('mock-videos/videos/16232606_2160_3840_30fps.mp4'),
  pexels6:     fb('mock-videos/videos/16317498_2160_3840_30fps.mp4'),
  pexels7:     fb('mock-videos/videos/16352747_1080_1920_30fps.mp4'),
  pexels8:     fb('mock-videos/videos/20667540-uhd_2160_3840_60fps.mp4'),
  pexels9:     fb('mock-videos/videos/8678453-hd_1080_1920_30fps.mp4'),
  wingsuit:    fb('mock-videos/videos/mockups/JoHannes_Wingsuit__My_Most_Brutal_Wingsuit_Flight_Ever_Taschhorn_4491m_Swiss__QKMkhCsgsas__clip.mp4'),
  serrasolses: fb('mock-videos/videos/mockups/Serrasolses_Brothers__Rio_Claro_100%_GoPro_2022__HDs84SRy7i0__clip.mp4'),

  // ── music POV streams ─────────────────────────────────────────────────────
  guitar:        fb('mock-videos/videos/guitar.mp4'),
  drummer:       fb('mock-videos/videos/drummer.mp4'),
  piano:         fb('mock-videos/videos/piano.mp4'),
  feuchaterton:       fb('mock-videos/videos/feuchaterton.mp4'),
  feuchaterton2:      fb('mock-videos/live-mockups/feuchaterton2.mp4'),
  feuchaterton2Thumb: fb('mock-videos/videos/feuchaterton2-thumb.jpg'),
  pianoDubai:         fb('mock-videos/live-mockups/piano-dubai.mp4'),
  mockupDubai:        fb('mock-videos/live-mockups/mockup-dubai.mp4'),
  mockupDubaiThumb:   fb('mock-videos/live-mockups/mockup-dubai-thumb.jpg'),
  dubaiThumb:         fb('mock-videos/videos/dubai-thumb.jpg'),
  guitarThumb:        fb('mock-videos/videos/guitar-thumb.jpg'),
  drummerThumb:       fb('mock-videos/videos/drummer-thumb.jpg'),
  pianoThumb:         fb('mock-videos/videos/piano-thumb.jpg'),
  feuchatertonThumb:  fb('mock-videos/videos/feuchaterton-thumb.jpg'),
};

// ── thumbnails / cover images ──────────────────────────────────────────────────
export const MOCK_THUMBNAILS = {
  liveLoop1:  fb('mock-videos/live-mockups/mockup_1-thumb.jpg'),
  liveLoop2:  fb('mock-videos/live-mockups/mockup_2-thumb.jpg'),
  liveLoop3:  fb('mock-videos/live-mockups/mockup_3-thumb.jpg'),
  liveLoop4:  fb('mock-videos/live-mockups/mockup_4-thumb.jpg'),
  liveLoop5:  fb('mock-videos/live-mockups/mockup_5-thumb.jpg'),
  liveLoop6:  fb('mock-videos/live-mockups/mockup_6-thumb.jpg'),
  liveLoop7:  fb('mock-videos/live-mockups/mockup_7-thumb.jpg'),
  liveLoop8:  fb('mock-videos/live-mockups/mockup_8-thumb.jpg'),
  liveLoop9:  fb('mock-videos/live-mockups/mockup_9-thumb.jpg'),
  liveLoop10: fb('mock-videos/live-mockups/mockup_10-thumb.jpg'),
  liveLoop11: fb('mock-videos/live-mockups/mockup_11-thumb.jpg'),
  liveLoop12: fb('mock-videos/live-mockups/mockup_12-thumb.jpg'),
  liveLoop13: fb('mock-videos/live-mockups/mockup_13-thumb.jpg'),
  liveLoop14: fb('mock-videos/live-mockups/mockup_14-thumb.jpg'),
  liveLoop15: fb('mock-videos/live-mockups/mockup_15-thumb.jpg'),
  liveLoop16: fb('mock-videos/live-mockups/mockup_16-thumb.jpg'),
  safaBrianRoad: fb('mock-videos/live-mockups/SAFA_Brian__The_Best_Road_to_Ride_Near_L.A.__ho_lrPU7dPU.jpg'),
  fallowHeadChef: fb('mock-videos/live-mockups/Fallow__POV_-_Head_Chef_at_a_Top_London_Restaurant__Ipe9xJCfuTM__clip.jpg'),
  goproClimbingWall: fb('mock-videos/live-mockups/GoPro__GoPro_Awards_Worlds_Highest_Rock_Climbing_Wall__Ssjp6Wiu3TA.jpg'),
  goproFirefighters: fb('mock-videos/live-mockups/gopro-firefighters-thumb.jpg'),
  haileyEquestrian:  fb('mock-videos/live-mockups/hailey-equestrian-thumb.jpg'),
  mrtBurgerbar:      fb('mock-videos/live-mockups/mrt-burgerbar-thumb.jpg'),
  boxThaiTraining:   fb('mock-videos/live-mockups/boxthaitraining-thumb.jpg'),
  f16Cockpit:        fb('mock-videos/live-mockups/f16-cockpit-thumb.jpg'),
  fallowHeadChefFull: fb('mock-videos/live-mockups/fallow-head-chef-full-thumb.jpg'),
  wingsuitTaschhorn:  fb('mock-videos/live-mockups/wingsuit-taschhorn-full-thumb.jpg'),
  wingsuitNew:        fb('mock-videos/live-mockups/wingsuit-thumb.jpg'),
  chefCooking:        fb('mock-videos/live-mockups/chef-cooking-thumb.jpg'),
  busyFridayChef:     fb('mock-videos/live-mockups/busy-friday-chef-thumb.jpg'),
  cetaitChaudWeekend: fb('mock-videos/live-mockups/cetait-chaud-thumb.jpg'),
  gogginsmentality:   fb('mock-videos/live-mockups/goggins-mentality-thumb.jpg'),
  povStreetFood:      fb('mock-videos/live-mockups/pov-streetfood-thumb.jpg'),
  povKitchen:         fb('mock-videos/live-mockups/pov-kitchen-thumb.jpg'),
  povWatercolor:      fb('mock-videos/live-mockups/pov-watercolor-thumb.jpg'),

  biking:    fb('mock-videos/videos/biking-cover.jpg'),
  pexels1:   fb('mock-videos/videos/11963745-uhd_2160_3840_60fps-cover.jpg'),
  pexels2:   fb('mock-videos/videos/12130364_2160_3840_30fps-cover.jpg'),
  pexels3:   fb('mock-videos/videos/12339859_2160_3840_60fps-cover.jpg'),
  pexels4:   fb('mock-videos/videos/15794531_1440_2560_24fps-cover.jpg'),
  pexels5:   fb('mock-videos/videos/16232606_2160_3840_30fps-cover.jpg'),
  pexels6:   fb('mock-videos/videos/16317498_2160_3840_30fps-cover.jpg'),
  pexels7:   fb('mock-videos/videos/16352747_1080_1920_30fps-cover.jpg'),
  pexels8:   fb('mock-videos/videos/20667540-uhd_2160_3840_60fps-cover.jpg'),
  pexels9:   fb('mock-videos/videos/8678453-hd_1080_1920_30fps-cover.jpg'),
};
