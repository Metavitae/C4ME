// Non-negotiable privacy/legal rule (see Direct Instructions for CC):
// raw, unblurred images/video must NEVER leave the device. Face detection +
// blur runs here, on-device, before anything is handed to uploadSubmission().
// Do not replace this with a server-side blur call — that would mean
// transmitting raw biometric imagery, which is exactly the risk this
// pipeline exists to avoid.
//
// Covers still photos only (CaptureScreen's current capture path). Video and
// audio_ambient quests will need a separate pipeline — per-frame blur for
// video, and this one doesn't apply to audio at all.
//
// Requires a custom dev client build, NOT Expo Go — both
// @react-native-ml-kit/face-detection and @shopify/react-native-skia are
// native modules. Untested on a real device as of this writing (no device
// access in this environment) — verify the actual blur/detection behavior
// on-device before relying on it.

import { Skia, ClipOp, TileMode } from "@shopify/react-native-skia";
import { File, Paths } from "expo-file-system";
import FaceDetection from "@react-native-ml-kit/face-detection";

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

export async function blurAndStripMedia(rawUri: string): Promise<BlurResult> {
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
