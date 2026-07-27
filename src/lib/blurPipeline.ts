// Non-negotiable privacy/legal rule (see Direct Instructions for CC):
// raw, unblurred images/video must NEVER leave the device. Face detection +
// blur runs here, on-device, before anything is handed to uploadSubmission().
// Do not replace this with a server-side blur call — that would mean
// transmitting raw biometric imagery, which is exactly the risk this
// pipeline exists to avoid.
//
// Requires a custom dev client build, NOT Expo Go — both
// @react-native-ml-kit/face-detection and @shopify/react-native-skia are
// native modules. Untested on a real device as of this writing (no device
// access in this environment) — verify the actual blur/detection behavior
// on-device before relying on it.

import { Skia, ClipOp, TileMode } from "@shopify/react-native-skia";
import { File, Paths } from "expo-file-system";
import FaceDetection from "@react-native-ml-kit/face-detection";
import type { CaptureType } from "../types/models";
import { isIsoBmffContainer, stripUdtaBoxes } from "./isoBmff";

export interface BlurResult {
  blurredUri: string;
  facesDetected: number;
  exifStripped: boolean;
}

// Gaussian sigma for the blur pass — high enough that no face is recoverable.
const FACE_BLUR_SIGMA = 25;
// Pad each detected face box so blur covers hairline/chin/ears, not just the
// tight ML Kit bounding box.
const FACE_PADDING_RATIO = 0.25;

export async function blurAndStripMedia(
  rawUri: string,
  captureType: CaptureType = "photo"
): Promise<BlurResult> {
  if (captureType === "audio_ambient") return stripAudioMetadata(rawUri);
  if (captureType === "video") return blurAndStripVideo(rawUri);
  return blurAndStripPhoto(rawUri);
}

async function blurAndStripPhoto(rawUri: string): Promise<BlurResult> {
  const faces = await FaceDetection.detect(rawUri, {
    performanceMode: "accurate",
  });

  const data = await Skia.Data.fromURI(rawUri);
  const image = Skia.Image.MakeImageFromEncoded(data);
  if (!image) {
    throw new Error("blurAndStripMedia: could not decode the captured image.");
  }

  const width = image.width();
  const height = image.height();
  const surface = Skia.Surface.Make(width, height);
  if (!surface) {
    throw new Error("blurAndStripMedia: could not allocate an offscreen surface.");
  }
  const canvas = surface.getCanvas();

  // Base pass: the untouched capture.
  canvas.drawImage(image, 0, 0);

  // Blur pass: redraw the full image through a blur filter, clipped to each
  // detected face's padded box, so nothing outside a face is ever touched —
  // and nothing inside one reaches the exported file unblurred.
  if (faces.length > 0) {
    const blurPaint = Skia.Paint();
    blurPaint.setImageFilter(Skia.ImageFilter.MakeBlur(FACE_BLUR_SIGMA, FACE_BLUR_SIGMA, TileMode.Clamp));

    for (const face of faces) {
      const { left, top, width: fw, height: fh } = face.frame;
      const padX = fw * FACE_PADDING_RATIO;
      const padY = fh * FACE_PADDING_RATIO;
      const rect = Skia.XYWHRect(left - padX, top - padY, fw + padX * 2, fh + padY * 2);

      canvas.save();
      canvas.clipRect(rect, ClipOp.Intersect, true);
      canvas.drawImage(image, 0, 0, blurPaint);
      canvas.restore();
    }
  }

  const snapshot = surface.makeImageSnapshot();
  // PNG re-encode of freshly rendered canvas pixels — no source EXIF/GPS
  // block exists to carry over, so this both blurs and strips in one pass.
  const bytes = snapshot.encodeToBytes();

  const blurredFile = new File(Paths.cache, `c4me-blurred-${Date.now()}.png`);
  blurredFile.create();
  blurredFile.write(bytes);

  // The raw, unblurred capture must not persist on-device any longer than
  // it takes to produce its replacement.
  new File(rawUri).delete();

  return {
    blurredUri: blurredFile.uri,
    facesDetected: faces.length,
    exifStripped: true,
  };
}

// VIDEO — intentionally NOT implemented yet. Blocked on purpose, not stubbed.
//
// The non-negotiable rule above is that raw, unblurred media must never
// leave the device. For video that means every frame containing a face has
// to be blurred before upload — not just a sampled subset. A "blur every
// Nth frame" middle ground was considered for this pass and rejected: any
// frame that ISN'T sampled would still carry an unblurred face into
// uploadSubmission(), which is exactly the exposure this pipeline exists to
// prevent. A partial fix that looks like it works is worse than an explicit
// block.
//
// Two real paths forward, neither built yet:
//   1. Full per-frame re-encode (extract every frame, run the same ML Kit +
//      Skia blur pass used above, re-encode a fresh video). Needs a native
//      video encoder. The obvious library, ffmpeg-kit-react-native, was
//      discontinued by its maintainer in Jan 2025 (Google Play policy /
//      licensing dispute; repo archived, builds pulled) — re-check its
//      status before reaching for it rather than assuming it's installable.
//   2. Live frame-processor blur during capture via
//      react-native-vision-camera's frame processor API, blurring each
//      frame as it's captured. Real and maintained, but it replaces
//      expo-camera as the capture mechanism — a capture-screen architecture
//      change, not a blurPipeline-only change.
//
// Do not offer video quests to players until one of these is built.
async function blurAndStripVideo(_rawUri: string): Promise<BlurResult> {
  throw new Error(
    "blurAndStripMedia: video capture_type is not yet supported. Per-frame " +
      "face blur needs either a native video re-encoder (ffmpeg-kit-react-native " +
      "is discontinued — re-check before using it) or migrating capture to " +
      "react-native-vision-camera frame processors. See the comment above " +
      "blurAndStripVideo() in blurPipeline.ts before building around this."
  );
}

// AUDIO — metadata stripping only; no face-blur equivalent applies to audio.
//
// Expo audio recordings (expo-audio / expo-av) are typically .m4a — AAC in
// an ISO-BMFF (MP4-family) container. Unlike a camera app, audio recorders
// don't automatically geotag the way EXIF does, but the ISO-BMFF container
// CAN carry a 'udta' (user data) box with location/author metadata at the
// movie or track level, so it's stripped defensively rather than assumed
// absent. See isoBmff.ts for the box-tree filter and its own test coverage.
//
// Formats outside ISO-BMFF (e.g. a raw .caf on iOS, which uses a completely
// different chunk format) are explicitly NOT handled — passed through as a
// straight copy rather than guessed at. If .caf turns out to be the real
// recording format on-device, this needs its own stripping pass before it
// can be trusted the same way.
async function stripAudioMetadata(rawUri: string): Promise<BlurResult> {
  const file = new File(rawUri);
  const bytes = await file.bytes();

  const isKnownContainer = isIsoBmffContainer(bytes);
  const outBytes = isKnownContainer ? stripUdtaBoxes(bytes) : bytes;

  const extMatch = rawUri.match(/\.[a-zA-Z0-9]+$/);
  const ext = extMatch ? extMatch[0] : "";
  const strippedFile = new File(Paths.cache, `c4me-audio-${Date.now()}${ext}`);
  strippedFile.create();
  strippedFile.write(outBytes);

  file.delete();

  return {
    blurredUri: strippedFile.uri,
    facesDetected: 0,
    exifStripped: isKnownContainer,
  };
}
