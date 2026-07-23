// Non-negotiable privacy/legal rule (see Direct Instructions for CC):
// raw, unblurred images/video must NEVER leave the device. Face detection +
// blur runs here, on-device, before anything is handed to uploadSubmission().
//
// This is a stub. Wire an on-device face-detection library (e.g. a
// vision-camera frame processor or an ML Kit-backed Expo module) here.
// Do not replace this with a server-side blur call — that would mean
// transmitting raw biometric imagery, which is exactly the risk this
// pipeline exists to avoid.

export interface BlurResult {
  blurredUri: string;
  facesDetected: number;
  exifStripped: boolean;
}

export async function blurAndStripMedia(rawUri: string): Promise<BlurResult> {
  // TODO: real on-device face detection + blur + EXIF/GPS stripping.
  // GPS and timestamp are captured separately (see CaptureScreen) and stored
  // as structured DB fields — they should NOT remain embedded in the file's
  // own metadata once this pipeline is done with it.
  throw new Error("blurAndStripMedia: not yet implemented.");
}
