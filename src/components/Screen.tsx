import { useHeaderHeight } from "expo-router/react-navigation";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet } from "react-native";
import { Text } from "./AppText";
import { SafeAreaView } from "react-native-safe-area-context";
import { WoodBackground } from "./WoodBackground";

export function Screen({ title, hasNavigationBar = false, children }: { title: string; hasNavigationBar?: boolean; children: ReactNode }) {
  const headerHeight = useHeaderHeight();
  return (
    <WoodBackground>
      <SafeAreaView edges={hasNavigationBar ? ["left", "right", "bottom"] : ["top", "left", "right"]} style={styles.safeArea}>
        <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={styles.keyboard}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </WoodBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  keyboard: { flex: 1 },
  content: { padding: 24, gap: 12 },
  title: { fontSize: 28, fontWeight: "700", color: "#111" },
});
