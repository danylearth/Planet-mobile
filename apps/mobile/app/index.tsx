import { useState, useCallback } from "react";
import { View, Text, Image, Pressable, Platform, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Animated, { useSharedValue, useAnimatedStyle, withTiming, runOnJS } from "react-native-reanimated";
import { usePlayer, useNotifications, inventoryMock } from "@planet-earth/shared";
import { BlurView } from "expo-blur";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { Notification } from "@planet-earth/shared";
import { MicButton } from "../components/MicButton";
import { InventoryGrid, type InventoryGridItem } from "../components/InventoryGrid";

const PANEL_SLIDE_OFFSET = 420;
const SLIDE_DURATION = 280;

type ExpandedPanel = "notifications" | "inventory" | null;

/** Placeholder images until assets/images/inventory has files */
const INVENTORY_PLACEHOLDERS = [
  require("../assets/images/planet.png"),
  require("../assets/images/profile-default.png"),
  require("../assets/images/home.png"),
  require("../assets/images/photos/jampersant_a_20-something_ginger_guy_waving_at_the_camera_--v_7_e42db0d4-9784-489e-9330-99e5a2063f83.png"),
  require("../assets/images/photos/johndaggy_Attractive_red_head_man_professional_selfie_--v_7_f51a0f49-bc94-40d6-b420-112a462658a7.png"),
  require("../assets/images/photos/pliselonpli_Beautiful_young_tearful_fair_skinned_french_girl_lo_ea77b466-6543-4300-adb1-f79a6ce723e7.png"),
  require("../assets/images/planet.png"),
  require("../assets/images/profile-default.png"),
];

const styles = StyleSheet.create({
  liquidGlassCard: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  actionButtonContainer: {
    padding: 6,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 200,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.02)",
  },
  actionButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.02)",
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonInner: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
});

const TASKS_COUNT = 12;
const MAILS_COUNT = 23;

function formatTimeShort() {
  const d = new Date();
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function formatRelativeTime(createdAt: string): string {
  const date = new Date(createdAt);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

function dayOfWeekShort(): string {
  return new Date().toLocaleDateString("en-US", { weekday: "short" }).toUpperCase().slice(0, 3);
}

function dayOfMonth(): number {
  return new Date().getDate();
}

const NOTIFICATION_PHOTOS = [
  require("../assets/images/photos/jampersant_a_20-something_ginger_guy_waving_at_the_camera_--v_7_e42db0d4-9784-489e-9330-99e5a2063f83.png"),
  require("../assets/images/photos/johndaggy_Attractive_red_head_man_professional_selfie_--v_7_f51a0f49-bc94-40d6-b420-112a462658a7.png"),
  require("../assets/images/photos/pliselonpli_Beautiful_young_tearful_fair_skinned_french_girl_lo_ea77b466-6543-4300-adb1-f79a6ce723e7.png"),
];

function NotificationRow({ item, index, badgeCount }: { item: Notification; index: number; badgeCount?: number }) {
  const photoSource = NOTIFICATION_PHOTOS[index % NOTIFICATION_PHOTOS.length];
  const timeStr = formatRelativeTime(item.createdAt);
  return (
    <View nativeID={`notification-row-${item.id}`} className="flex-row items-center gap-3 py-3">
      <View nativeID={`notification-row-${item.id}-avatar`} style={{ width: 52, height: 52, position: "relative" }}>
        <View style={{ width: 52, height: 52, borderRadius: 16, overflow: "hidden" }}>
          <Image source={photoSource} style={{ width: 52, height: 52, borderRadius: 16 }} resizeMode="cover" />
        </View>
        {badgeCount != null && (
          <View nativeID={`notification-row-${item.id}-badge`} style={{ position: "absolute", bottom: 0, right: 0, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}>
            <Text style={{ fontFamily: "NeueHaasDisplay-Bold", fontSize: 12, color: "#000" }}>{badgeCount}</Text>
          </View>
        )}
      </View>
      <View nativeID={`notification-row-${item.id}-content`} className="flex-1 min-w-0">
        <View className="flex-row items-center gap-1 flex-wrap">
          <Text nativeID={`notification-row-${item.id}-title`} style={{ fontFamily: "NeueHaasDisplay-Bold", fontSize: 16, color: "#fff" }} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={{ fontFamily: "NeueHaasDisplay-Roman", color: "rgba(255,255,255,0.17)", fontSize: 12 }}>•</Text>
          <Text nativeID={`notification-row-${item.id}-time`} style={{ fontFamily: "NeueHaasDisplay-Roman", color: "rgba(255,255,255,0.40)", fontSize: 12 }}>{timeStr}</Text>
        </View>
        <Text nativeID={`notification-row-${item.id}-body`} style={{ fontFamily: "NeueHaasDisplay-Roman", color: "rgba(255,255,255,0.60)", fontSize: 14 }} className="mt-0.5" numberOfLines={2}>
          {item.body}
        </Text>
      </View>
    </View>
  );
}

export default function MissionControlScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { notifications } = useNotifications();
  const displayNotifications = notifications.slice(0, 2);
  const countLabel = notifications.length;
  const dayLabel = dayOfWeekShort();
  const dayNum = dayOfMonth();

  const [expandedPanel, setExpandedPanel] = useState<ExpandedPanel>("notifications");
  const panelTranslateY = useSharedValue(0);

  const openInventory = useCallback(() => {
    setExpandedPanel("inventory");
    panelTranslateY.value = withTiming(0, { duration: SLIDE_DURATION });
  }, [panelTranslateY]);

  const collapsePanel = useCallback(() => {
    panelTranslateY.value = withTiming(PANEL_SLIDE_OFFSET, { duration: SLIDE_DURATION }, (finished) => {
      if (finished) runOnJS(setExpandedPanel)(null);
    });
  }, [panelTranslateY]);

  const openNotifications = useCallback(() => {
    setExpandedPanel("notifications");
    panelTranslateY.value = PANEL_SLIDE_OFFSET;
    panelTranslateY.value = withTiming(0, { duration: SLIDE_DURATION });
  }, [panelTranslateY]);

  const handleSendPress = useCallback(() => {
    if (expandedPanel === "notifications") {
      panelTranslateY.value = withTiming(PANEL_SLIDE_OFFSET, { duration: SLIDE_DURATION }, (finished) => {
        if (finished) runOnJS(openInventory)();
      });
    } else if (expandedPanel === "inventory") {
      collapsePanel();
    } else {
      openNotifications();
    }
  }, [expandedPanel, panelTranslateY, openInventory, openNotifications, collapsePanel]);

  /** Left button: notifications icon opens notifications dropdown only; chevron (only when notifications open) collapses it. */
  const handleLeftButtonPress = useCallback(() => {
    if (expandedPanel === "notifications") {
      collapsePanel();
    } else {
      openNotifications();
    }
  }, [expandedPanel, collapsePanel, openNotifications]);

  const panelAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: panelTranslateY.value }],
  }));

  const inventoryItems: InventoryGridItem[] = inventoryMock.map((item, i) => ({
    id: item.id,
    baseColor: item.baseColor,
    image: INVENTORY_PLACEHOLDERS[i % INVENTORY_PLACEHOLDERS.length],
  }));

  return (
    <View nativeID="screen-container" className="flex-1 bg-surface">
      <Image
        nativeID="screen-background"
        source={require("../assets/images/home.png")}
        className="absolute inset-0 w-full h-full"
        resizeMode="contain"
        style={
          Platform.OS === "web"
            ? { width: "100%", height: "100%", objectFit: "contain" as const }
            : undefined
        }
      />

      {/* Top margin to simulate device top bar */}
      <View nativeID="top-bar-spacer" style={{ height: insets.top || 44 }} />
      <View nativeID="main-content" className="flex-1 px-5" style={{ paddingTop: 8 }}>
        {/* Layer 1 & 2: Header + Hero – Neue Haas Grotesk Bold 32, kerning -1.19, line 34 */}
        <View nativeID="header-hero" className="flex-row justify-between items-start">
          <View nativeID="hero-heading-block" className="flex-1" dataSet={{ heroHeading: "true" }}>
            <Text
              nativeID="hero-today"
              style={{
                fontFamily: "NeueHaasDisplay-Bold",
                fontSize: 32,
                letterSpacing: -1.19,
                lineHeight: 34,
                color: "#ffffff",
              }}
            >
              Today {formatTimeShort()}
            </Text>
            <Text
              nativeID="hero-tasks"
              style={{
                fontFamily: "NeueHaasDisplay-Bold",
                fontSize: 32,
                letterSpacing: -1.19,
                lineHeight: 34,
                color: "#ffffff",
              }}
            >
              <Text style={{ fontFamily: "NeueHaasDisplay-Bold", color: "rgba(255,255,255,0.5)", fontSize: 32, letterSpacing: -1.19, lineHeight: 34 }}>You have </Text>
              <Text style={{ fontFamily: "NeueHaasDisplay-Bold", fontSize: 32, letterSpacing: -1.19, lineHeight: 34, color: "#ffffff" }}>{TASKS_COUNT} Tasks</Text>
            </Text>
            <Text
              nativeID="hero-mails"
              style={{
                fontFamily: "NeueHaasDisplay-Bold",
                fontSize: 32,
                letterSpacing: -1.19,
                lineHeight: 34,
                color: "#ffffff",
              }}
            >
              <Text style={{ fontFamily: "NeueHaasDisplay-Bold", color: "rgba(255,255,255,0.5)", fontSize: 32, letterSpacing: -1.19, lineHeight: 34 }}>and </Text>
              <Text style={{ fontFamily: "NeueHaasDisplay-Bold", fontSize: 32, letterSpacing: -1.19, lineHeight: 34, color: "#ffffff" }}>{MAILS_COUNT} Mails</Text>
            </Text>
          </View>
          <View nativeID="header-actions" className="flex-row items-center gap-3">
            <Pressable nativeID="btn-search" hitSlop={12}>
              <Ionicons name="search-outline" size={24} color="white" />
            </Pressable>
            <Pressable nativeID="btn-profile" onPress={() => router.push("/profile")}>
              <Image
                nativeID="profile-avatar"
                source={require("../assets/images/profile-default.png")}
                style={{ width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: "rgba(255, 255, 255, 0.1)" }}
              />
            </Pressable>
          </View>
        </View>

        {/* Layer 3: Glass Panel (Notifications or Inventory) + actions */}
        <View nativeID="section-notifications" className="mt-6 flex-1" style={{ justifyContent: "flex-end" }}>
          <View className="mb-2">
          {expandedPanel !== null && (
            <Animated.View style={[{ marginBottom: 0 }, panelAnimatedStyle]}>
              {expandedPanel === "notifications" && (
                <View nativeID="notification-card" className="liquid-glass rounded-[24px] overflow-hidden" style={styles.liquidGlassCard}>
                  <BlurView
                    intensity={40}
                    tint="dark"
                    style={[StyleSheet.absoluteFillObject, { borderRadius: 24, overflow: "hidden" }]}
                  />
                  <View style={[StyleSheet.absoluteFillObject, { borderRadius: 24 }]} pointerEvents="none" />
                  <View nativeID="notification-card-inner" style={{ backgroundColor: "transparent" }}>
                    <View nativeID="notification-card-header" className="flex-row justify-between items-start" style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
                      <View>
                        <Text nativeID="notification-card-title-main" style={{ fontFamily: "NeueHaasDisplay-Bold", fontSize: 21, lineHeight: 21, color: "#fff" }}>Main</Text>
                        <Text nativeID="notification-card-title-label" style={{ fontFamily: "NeueHaasDisplay-Bold", fontSize: 21, lineHeight: 21, color: "rgba(255,255,255,0.30)" }}>Notification</Text>
                      </View>
                      <View nativeID="notification-card-date" className="flex-row items-baseline gap-1">
                        <Text nativeID="notification-card-day-label" style={{ fontFamily: "NeueHaasDisplay-Roman", color: "rgba(255,255,255,0.20)", fontSize: 12 }}>{dayLabel}</Text>
                        <Text nativeID="notification-card-day-num" style={{ fontFamily: "NeueHaasDisplay-Bold", fontSize: 52, color: "#fff" }}>{dayNum}</Text>
                      </View>
                    </View>
                    <View nativeID="notification-list" className="border-t border-white/10" style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 }}>
                      {displayNotifications.length > 0 ? (
                        displayNotifications.map((item, idx) => (
                          <NotificationRow key={item.id} item={item} index={idx} badgeCount={idx + 1} />
                        ))
                      ) : (
                        <View nativeID="notification-empty" style={{ paddingVertical: 16 }}>
                          <Text style={{ fontFamily: "NeueHaasDisplay-Roman", color: "#999", fontSize: 14 }}>No notifications</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              )}
              {expandedPanel === "inventory" && (
                <View nativeID="inventory-card" className="liquid-glass rounded-[24px] overflow-hidden" style={styles.liquidGlassCard} accessibilityLabel="Inventory">
                  <BlurView
                    intensity={40}
                    tint="dark"
                    style={[StyleSheet.absoluteFillObject, { borderRadius: 24, overflow: "hidden" }]}
                  />
                  <View style={[StyleSheet.absoluteFillObject, { borderRadius: 24 }]} pointerEvents="none" />
                  <View nativeID="inventory-card-inner" style={{ backgroundColor: "transparent" }}>
                    <View nativeID="inventory-card-header" className="flex-row justify-between items-center" style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
                      <Text nativeID="inventory-card-title" style={{ fontFamily: "NeueHaasDisplay-Bold", fontSize: 21, lineHeight: 21, color: "#fff" }}>Inventory</Text>
                      <View nativeID="inventory-header-send-badge" style={{ position: "relative", width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" }} accessibilityLabel={`${countLabel} notifications`}>
                        <Ionicons name="paper-plane-outline" size={24} color="white" />
                        <View style={{ position: "absolute", bottom: -2, right: -2, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}>
                          <Text style={{ fontFamily: "NeueHaasDisplay-Bold", fontSize: 12, color: "#000" }}>{countLabel}</Text>
                        </View>
                      </View>
                    </View>
                    <View nativeID="inventory-content" className="border-t border-white/10">
                      <InventoryGrid items={inventoryItems} />
                    </View>
                  </View>
                </View>
              )}
            </Animated.View>
          )}

          {/* Actions: chevron/notifications (left) | 3 icons | planet (centered) */}
          <View nativeID="section-actions" className="mt-4 flex-row items-center justify-center" style={{ gap: 40 }}>
            <Pressable
              nativeID="btn-collapse"
              onPress={handleLeftButtonPress}
              accessibilityLabel={expandedPanel === "notifications" ? "Collapse notifications" : "Open notifications"}
              className="w-12 h-12 rounded-full bg-black/40 border border-white/20 items-center justify-center"
            >
              <Ionicons name={expandedPanel === "notifications" ? "chevron-down" : "notifications-outline"} size={24} color="white" />
            </Pressable>
            <View nativeID="actions-buttons" style={styles.actionButtonContainer}>
              <Pressable
                nativeID="btn-action-send"
                onPress={handleSendPress}
                accessibilityLabel={expandedPanel === "inventory" ? "Collapse inventory" : "Open inventory"}
                style={[styles.actionButton, { marginLeft: 0 }, Platform.OS === "web" ? { backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" } : null]}
              >
                {Platform.OS !== "web" && (
                  <BlurView intensity={10} tint="dark" style={[StyleSheet.absoluteFillObject, { borderRadius: 24, overflow: "hidden" }]} />
                )}
                <View style={styles.actionButtonInner}>
                  <Ionicons name={expandedPanel === "inventory" ? "chevron-down" : "paper-plane-outline"} size={24} color="white" />
                </View>
              </Pressable>
              <Pressable
                nativeID="btn-action-bag"
                onPress={() => router.push("/moves")}
                style={[styles.actionButton, { marginLeft: -12 }, Platform.OS === "web" ? { backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" } : null]}
              >
                {Platform.OS !== "web" && (
                  <BlurView intensity={10} tint="dark" style={[StyleSheet.absoluteFillObject, { borderRadius: 24, overflow: "hidden" }]} />
                )}
                <View style={styles.actionButtonInner}>
                  <Ionicons name="bag-outline" size={24} color="white" />
                </View>
              </Pressable>
              <Pressable
                nativeID="btn-action-docs"
                onPress={() => router.push("/missions")}
                style={[styles.actionButton, { marginLeft: -12 }, Platform.OS === "web" ? { backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" } : null]}
              >
                {Platform.OS !== "web" && (
                  <BlurView intensity={10} tint="dark" style={[StyleSheet.absoluteFillObject, { borderRadius: 24, overflow: "hidden" }]} />
                )}
                <View style={styles.actionButtonInner}>
                  <Ionicons name="document-text-outline" size={24} color="white" />
                </View>
              </Pressable>
            </View>
            <View nativeID="action-planet" className="w-14 h-14 rounded-full overflow-hidden">
              <Image source={require("../assets/images/planet.png")} style={{ width: 56, height: 56 }} resizeMode="cover" />
            </View>
          </View>
          </View>
        </View>

        {/* Layer 4: Bottom - Mic + action buttons + globe */}
        <View nativeID="bottom-bar" className="flex-row justify-between items-end pt-6" style={{ paddingBottom: insets.bottom + 24 }}>
          <Pressable nativeID="btn-add" className="w-14 h-14 rounded-full bg-white items-center justify-center">
            <Ionicons name="add" size={28} color="#0a0a0a" />
          </Pressable>

          <View nativeID="mic-button-wrapper" className="flex-1 items-center justify-center">
            <MicButton />
          </View>

          <Pressable nativeID="btn-keyboard" className="w-14 h-14 rounded-full bg-white items-center justify-center">
            <Ionicons name="keypad-outline" size={24} color="#0a0a0a" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
