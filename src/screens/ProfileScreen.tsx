import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from "react-native";
import type { PointsLedgerEntry } from "../types/models";
import { supabase } from "../lib/supabaseClient";
import { getCurrentUserRow } from "../lib/session";
import { errorMessage } from "../lib/errors";

export default function ProfileScreen() {
  const [balance, setBalance] = useState(0);
  const [history, setHistory] = useState<PointsLedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const user = await getCurrentUserRow();
        setBalance(user?.points_balance ?? 0);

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
    <View style={styles.container}>
      <Text style={styles.balanceLabel}>Points balance</Text>
      <Text style={styles.balance}>{balance}</Text>

      <Text style={styles.historyLabel}>History</Text>
      {loading && <ActivityIndicator />}
      {error && <Text style={styles.error}>{error}</Text>}
      {!loading && !error && history.length === 0 && (
        <Text style={styles.empty}>No activity yet.</Text>
      )}
      <FlatList
        data={history}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text>{item.reason}</Text>
            <Text style={item.delta >= 0 ? styles.positive : styles.negative}>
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
