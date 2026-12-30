import type { ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";
import { COLORS } from "../lib/colors";

export function WoodBackground({ children }: { children: ReactNode }) {
  return (
    <View style={styles.background}>
      <Image accessible={false} source={require("../../assets/wood.jpg")} resizeMode="repeat" fadeDuration={0} style={styles.wood} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: COLORS.bar },
  wood: { position: "absolute", width: "100%", height: "100%" },
});
