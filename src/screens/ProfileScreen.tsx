import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from "react-native";
import type { NarrativeSkin, PointsLedgerEntry } from "../types/models";
import { supabase } from "../lib/supabaseClient";
import { getCurrentUserRow } from "../lib/session";
import { errorMessage } from "../lib/errors";
import { getSkinTheme } from "../theme/skinThemes";

export default function ProfileScreen() {
  const [balance, setBalance] = useState(0);
  const [skin, setSkin] = useState<NarrativeSkin | null>(null);
  const [history, setHistory] = useState<PointsLedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const theme = getSkinTheme(skin);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const user = await getCurrentUserRow();
        setBalance(user?.points_balance ?? 0);
        setSkin(user?.narrative_skin_pref ?? null);

        if (user) {
          const { data, error: historyError } = await supabase
            .from("points_ledger")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false });
          if (historyError) throw historyError;
          setHistory(data ?? []);
        }
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.balanceLabel, { color: theme.textColor }]}>Points balance</Text>
      <Text
        style={[
          styles.balance,
          {
            color: theme.textColor,
            fontFamily: theme.headerFontFamily,
            fontWeight: theme.headerFontWeight,
            fontStyle: theme.headerFontStyle ?? "normal",
          },
        ]}
      >
        {balance}
      </Text>

      <Text style={[styles.historyLabel, { color: theme.textColor }]}>History</Text>
      {loading && <ActivityIndicator color={theme.accentColor} />}
      {error && <Text style={styles.error}>{error}</Text>}
      {!loading && !error && history.length === 0 && (
        <Text style={[styles.empty, { color: theme.textColor }]}>No activity yet.</Text>
      )}
      <FlatList
        data={history}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.row, { borderColor: theme.cardBorderColor }]}>
            <Text style={{ color: theme.textColor }}>{item.reason}</Text>
            <Text style={item.delta >= 0 ? [styles.positive, { color: theme.accentColor }] : styles.negative}>
              {item.delta >= 0 ? "+" : ""}
              {item.delta}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  balanceLabel: { fontSize: 14, opacity: 0.6, marginTop: 12 },
  balance: { fontSize: 48, fontWeight: "800", marginBottom: 24 },
  historyLabel: { fontSize: 18, fontWeight: "600", marginBottom: 8 },
  empty: { opacity: 0.6 },
  error: { color: "#b00020", marginBottom: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderColor: "#eee" },
  positive: { color: "#0a7d32", fontWeight: "600" },
  negative: { color: "#b00020", fontWeight: "600" },
});
