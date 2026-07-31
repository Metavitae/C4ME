import React, { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import SpeakerTag from "../components/SpeakerTag";
import EvidenceFrame from "../components/EvidenceFrame";
import { getSkinTheme } from "../theme/skinThemes";

type Props = NativeStackScreenProps<RootStackParamList, "Capture">;

export default function CaptureScreen({ navigation, route }: Props) {
  const { questId, targetHint, speaker, speakerPortrait, narrativeSkin } = route.params;
  const theme = getSkinTheme(narrativeSkin);
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const loc = await Location.getCurrentPositionAsync({});
      setCoords({ lat: loc.coords.latitude, lon: loc.coords.longitude });
    })();
  }, []);

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.permissionText}>
          C4ME needs camera access to complete this quest.
        </Text>
        <Pressable style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant camera access</Text>
        </Pressable>
      </View>
    );
  }

  const handleCapture = async () => {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePictureAsync();
    const deviceTimestamp = new Date().toISOString();

    // Raw photo.uri goes straight into blurAndStripMedia — never to Supabase
    // Storage or any AI call directly. See src/lib/blurPipeline.ts.
    navigation.navigate("ReviewBlur", {
      questId,
      rawUri: photo.uri,
      gpsLat: coords?.lat ?? null,
      gpsLon: coords?.lon ?? null,
      deviceTimestamp,
      narrativeSkin,
    });
  };

  return (
    <View style={styles.container}>
      <EvidenceFrame narrativeSkin={narrativeSkin}>
        <CameraView ref={cameraRef} style={styles.camera} facing="back" />
      </EvidenceFrame>
      <View style={styles.overlay}>
        <SpeakerTag speaker={speaker} portrait={speakerPortrait} light />
        <Text style={[styles.targetText, { color: theme.accentColor }]}>📸 Photograph: {targetHint}</Text>
        <Text style={styles.overlayText}>
          {coords ? `${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)}` : "Locating…"}
        </Text>
        <Text style={styles.overlayText}>{new Date().toLocaleString()}</Text>
      </View>
      <Pressable
        style={[styles.shutter, { bottom: 40 + insets.bottom, borderColor: theme.accentColor }]}
        onPress={handleCapture}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  camera: { flex: 1 },
  overlay: { position: "absolute", top: 48, left: 16, right: 16 },
  overlayText: { color: "#fff", fontSize: 13, opacity: 0.85 },
  targetText: { color: "#fff", fontSize: 15, fontWeight: "700", marginBottom: 4 },
  shutter: {
    position: "absolute",
    alignSelf: "center",
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#fff",
    borderWidth: 4,
    borderColor: "#ccc",
  },
  permissionText: { color: "#fff", textAlign: "center", marginTop: 100, paddingHorizontal: 24 },
  permissionButton: { marginTop: 24, alignSelf: "center", backgroundColor: "#fff", padding: 14, borderRadius: 10 },
  permissionButtonText: { fontWeight: "600" },
});
