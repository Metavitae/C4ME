import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import OnboardingScreen from "../screens/OnboardingScreen";
import QuestFeedScreen from "../screens/QuestFeedScreen";
import CaptureScreen from "../screens/CaptureScreen";
import ReviewBlurScreen from "../screens/ReviewBlurScreen";
import SubmissionResultScreen from "../screens/SubmissionResultScreen";
import ProfileScreen from "../screens/ProfileScreen";
import IdentifySubmissionScreen from "../screens/IdentifySubmissionScreen";
import ArchivalBeatScreen from "../screens/ArchivalBeatScreen";
import type { SubmissionStatus } from "../types/models";

export type RootStackParamList = {
  Onboarding: undefined;
  QuestFeed: undefined;
  Capture: { questId: string; targetHint: string; speaker: string };
  ReviewBlur: {
    questId: string;
    rawUri: string;
    gpsLat: number | null;
    gpsLon: number | null;
    deviceTimestamp: string;
  };
  Identify: { questId: string };
  ArchivalBeat: { beatId: string };
  SubmissionResult: {
    questId: string;
    status: SubmissionStatus;
    pointsAwarded: number;
    afterSubmitText?: string;
  };
  Profile: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Onboarding" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="QuestFeed" component={QuestFeedScreen} />
        <Stack.Screen name="Capture" component={CaptureScreen} />
        <Stack.Screen name="ReviewBlur" component={ReviewBlurScreen} />
        <Stack.Screen name="Identify" component={IdentifySubmissionScreen} />
        <Stack.Screen name="ArchivalBeat" component={ArchivalBeatScreen} />
        <Stack.Screen name="SubmissionResult" component={SubmissionResultScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: true, title: "Profile" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
