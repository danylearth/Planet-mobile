import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  useWindowDimensions,
  StyleSheet,
  Platform,
  type ViewStyle,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePlayer } from "@planet-earth/shared";
import { BlurView } from "expo-blur";
import Ionicons from "@expo/vector-icons/Ionicons";

const PLANET_IMAGE = require("../assets/images/planet.png");

const PROFILE_BG = require("../assets/images/profile-page/bg.png");
const COMPANY_LOGOS = [
  require("../assets/images/profile-page/companies/frame-3.png"),
  require("../assets/images/profile-page/companies/frame-4.png"),
  require("../assets/images/profile-page/companies/frame-5.png"),
  require("../assets/images/profile-page/companies/frame-6.png"),
];
const GRID_IMAGES = [
  require("../assets/images/profile-page/grid/grid-1.png"),
  require("../assets/images/profile-page/grid/grid-2.png"),
  require("../assets/images/profile-page/grid/grid-3.png"),
  require("../assets/images/profile-page/grid/grid-4.png"),
  require("../assets/images/profile-page/grid/grid-5.png"),
  require("../assets/images/profile-page/grid/grid-6.png"),
  require("../assets/images/profile-page/grid/grid-7.png"),
];

type ProfileTab = "purchases" | "portfolio" | "media";

function parseDisplayName(displayName: string): [string, string] {
  const parts = (displayName ?? "Player").trim().split(/\s+/);
  if (parts.length <= 1) return [parts[0] ?? "Player", ""];
  return [parts[0] ?? "Player", parts.slice(1).join(" ")];
}

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { player, isLoading } = usePlayer();
  const [activeTab, setActiveTab] = useState<ProfileTab>("purchases");

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text
          style={{
            fontFamily: "NeueHaasDisplay-Roman",
            color: "#999999",
            fontSize: 14,
          }}
        >
          Loading...
        </Text>
      </View>
    );
  }

  const [firstName, lastName] = parseDisplayName(player?.displayName ?? "Player");
  const handle = player?.handle?.startsWith("@") ? player.handle : `@${player?.handle ?? "player"}`;
  const position = player?.role ?? "Player";
  const supporterValue = player?.supporterValueUsd != null ? player.supporterValueUsd.toLocaleString() : "0";

  const topBarHeight = insets.top || 44;
  const nameTop = 390;

  return (
    <View nativeID="profile-page" style={styles.screen}>
      {/* Background: single layer so CSS can target #profile-page .profile-page-bg */}
      <Image
        nativeID="profile-page-bg"
        source={PROFILE_BG}
        style={styles.backgroundImage}
        resizeMode="cover"
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: topBarHeight,
            paddingBottom: 32 + 56 + 24 + (insets.bottom || 0),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header: Profile on the left, bookmark + more on the right */}
        <View nativeID="profile-header" style={styles.header}>
          <Text nativeID="profile-screen-title" style={styles.title}>
            Profile
          </Text>
          <View style={styles.headerIcons}>
            <Pressable nativeID="profile-btn-bookmark" hitSlop={12} onPress={() => router.push("/bookmark")}>
              <Ionicons name="bookmark-outline" size={24} color="#ffffff" />
            </Pressable>
            <Pressable nativeID="profile-btn-more" hitSlop={12} style={{ marginLeft: 16 }}>
              <Ionicons name="ellipsis-horizontal" size={24} color="#ffffff" />
            </Pressable>
          </View>
        </View>

          {/* Name at 390px from top of screen */}
          <View nativeID="profile-name-block" style={[styles.nameBlock, { marginTop: nameTop - topBarHeight - 40 }]}>
            <Text
              nativeID="profile-user-name"
              style={styles.userName}
            >
              {firstName}
              {lastName ? `\n${lastName}` : ""}
            </Text>
            <View nativeID="profile-user-handle" style={styles.handleLineWrap}>
              <Text style={styles.handleLine}>{handle}</Text>
              <Text style={styles.handleDot}> · </Text>
              <Text style={styles.handleLine}>{position}</Text>
            </View>
          </View>

          {/* Details: left (logos + value) | right (buttons) */}
          <View nativeID="profile-details" style={styles.details}>
            <View style={styles.detailsLeft}>
              <View nativeID="profile-company-logos" style={styles.logosGrid}>
                {COMPANY_LOGOS.map((src, i) => (
                  <Image
                    key={i}
                    source={src}
                    style={styles.companyLogo}
                    resizeMode="cover"
                  />
                ))}
              </View>
              <View style={styles.supportersColumn}>
                <Text nativeID="profile-supporters-value" style={styles.supportersValue}>
                  ${supporterValue}
                </Text>
                <Text nativeID="profile-supporters-label" style={styles.supportersLabel}>
                  Supporters
                </Text>
              </View>
            </View>
            <View style={styles.detailsRight}>
              <Pressable
                nativeID="profile-btn-support"
                style={styles.btnSupport}
              >
                <Text style={styles.btnSupportText}>Support</Text>
              </Pressable>
              <Pressable
                nativeID="profile-btn-chat"
                onPress={() => router.push("/dot")}
                style={styles.btnChat}
              >
                <Text style={styles.btnChatText}>Chat</Text>
              </Pressable>
            </View>
          </View>

          {/* Tabs: pill, icons only */}
          <View nativeID="profile-tabs" style={styles.tabs}>
            <Pressable
              nativeID="profile-tab-purchases"
              onPress={() => setActiveTab("purchases")}
              style={[styles.tab, activeTab === "purchases" && styles.tabActive]}
            >
              <Ionicons
                name="bag-outline"
                size={22}
                color={activeTab === "purchases" ? "#0a0a0a" : "#ffffff"}
              />
            </Pressable>
            <Pressable
              nativeID="profile-tab-portfolio"
              onPress={() => setActiveTab("portfolio")}
              style={[styles.tab, activeTab === "portfolio" && styles.tabActive]}
            >
              <Ionicons
                name="document-text-outline"
                size={22}
                color={activeTab === "portfolio" ? "#0a0a0a" : "#ffffff"}
              />
            </Pressable>
            <Pressable
              nativeID="profile-tab-media"
              onPress={() => setActiveTab("media")}
              style={[styles.tab, activeTab === "media" && styles.tabActive]}
            >
              <Ionicons
                name="play-outline"
                size={22}
                color={activeTab === "media" ? "#0a0a0a" : "#ffffff"}
              />
            </Pressable>
          </View>

          {/* Grid 3 columns, square 1:1 */}
          <View nativeID="profile-content-grid" style={styles.grid}>
            {GRID_IMAGES.map((src, i) => {
              const cellSize = (width - 40 - 16) / 3;
              return (
                <Image
                  key={i}
                  source={src}
                  style={[styles.gridItem, { width: cellSize, height: cellSize }]}
                  resizeMode="cover"
                />
              );
            })}
          </View>
      </ScrollView>

      {/* Fixed bottom bar: back (glass) on the left, globe on the right */}
      <View nativeID="profile-bottom-bar" style={[styles.bottomBar, { paddingBottom: (insets.bottom || 0) + 24 }]}>
        <Pressable
          nativeID="profile-btn-back"
          onPress={() => router.back()}
          style={[styles.bottomBarButton, Platform.OS === "web" ? styles.bottomBarButtonGlassWeb : null]}
        >
          {Platform.OS !== "web" && (
            <BlurView
              pointerEvents="none"
              intensity={40}
              tint="dark"
              style={[StyleSheet.absoluteFillObject, { borderRadius: 28, overflow: "hidden" }]}
            />
          )}
          <View style={styles.bottomBarButtonInner} pointerEvents="none">
            <Ionicons name="chevron-back" size={28} color="#ffffff" />
          </View>
        </Pressable>
        <View nativeID="profile-bottom-planet" style={styles.bottomBarPlanet}>
          <Image source={PLANET_IMAGE} style={{ width: 56, height: 56 }} resizeMode="cover" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#0a0a0a",
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  title: {
    fontFamily: "NeueHaasDisplay-Bold",
    fontSize: 32,
    letterSpacing: -0.5,
    color: "#ffffff",
  },
  headerIcons: {
    flexDirection: "row",
    alignItems: "center",
  },
  nameBlock: {
    alignItems: "center",
    marginBottom: 16,
  },
  userName: {
    fontFamily: "NeueHaasDisplay-Bold",
    fontSize: 94,
    letterSpacing: 0.89,
    lineHeight: 80,
    color: "#ffffff",
    textAlign: "center",
  },
  handleLineWrap: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    gap: 6,
  },
  handleLine: {
    fontFamily: "NeueHaasDisplay-Roman",
    fontSize: 14,
    letterSpacing: 0.22,
    color: "rgba(255,255,255,0.5)",
  },
  handleDot: {
    fontFamily: "NeueHaasDisplay-Roman",
    fontSize: 14,
    color: "rgba(255,255,255,0.5)",
  },
  details: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  detailsLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logosGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    width: 56,
    gap: 2,
  },
  companyLogo: {
    width: 27,
    height: 27,
    borderRadius: 14,
  },
  supportersColumn: {
    justifyContent: "center",
  },
  supportersValue: {
    fontFamily: "NeueHaasDisplay-Bold",
    fontSize: 21,
    letterSpacing: -0.33,
    color: "#ffffff",
  },
  supportersLabel: {
    fontFamily: "NeueHaasDisplay-Roman",
    fontSize: 12,
    color: "rgba(255,255,255,0.5)",
    marginTop: 2,
  },
  detailsRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  btnSupport: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  btnSupportText: {
    fontFamily: "NeueHaasDisplay-Roman",
    fontSize: 12,
    color: "#0a0a0a",
  },
  btnChat: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  btnChatText: {
    fontFamily: "NeueHaasDisplay-Roman",
    fontSize: 12,
    color: "#ffffff",
  },
  tabs: {
    flexDirection: "row",
    alignSelf: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 999,
    padding: 4,
    gap: 4,
    marginBottom: 20,
  },
  tab: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  tabActive: {
    backgroundColor: "#ffffff",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  gridItem: {
    borderRadius: 12,
  },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  bottomBarButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  bottomBarButtonGlassWeb: {
    backdropFilter: "blur(40px) saturate(1.2)",
    WebkitBackdropFilter: "blur(40px) saturate(1.2)",
  } as ViewStyle,
  bottomBarButtonInner: {
    alignItems: "center",
    justifyContent: "center",
  },
  bottomBarPlanet: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: "hidden",
  },
});
